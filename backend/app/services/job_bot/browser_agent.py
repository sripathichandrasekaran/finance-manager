"""Self-hosted job-application browser agent built on Playwright.

There is no third-party agent API here: the bot launches a real Edge/Chrome/
Chromium window itself, opens the vacancy, finds the application form, fills
the fields it can answer from the saved profile, attaches the resume and either
stops at the review step or submits the form.

Runs happen in a daemon thread so the HTTP request returns immediately. Progress
is written to `job_applications` (agent_status / status) and screenshots are
kept under `backend/data/agent_runs/<run_id>/`.
"""

from __future__ import annotations

import json
import logging
import re
import threading
import uuid
from pathlib import Path
from typing import Callable, Optional

from app.core.timezone import utcnow_aware
from app.db.session import SessionLocal
from app.models.notification import NotificationType
from app.repositories.job_bot_repository import (
    JobApplicationRepository,
    JobBotSettingsRepository,
)
from app.services.notification_service import notify

logger = logging.getLogger(__name__)

_PROJECT_ROOT = Path(__file__).resolve().parents[3]
_RUN_ROOT = _PROJECT_ROOT / "data" / "agent_runs"

_SUPPORTED_BROWSERS = {"msedge", "chrome", "chromium"}

_FIELD_SELECTOR = (
    "input:not([type=hidden]):not([type=submit]):not([type=button])"
    ":not([type=reset]):not([type=checkbox]):not([type=radio])"
    ":not([type=file]):not([type=image]):not([type=search]), textarea, select"
)

_APPLY_RE = re.compile(
    r"\b(apply(?:\s+(?:now|here|online|to\s+this\s+(?:job|role|position)|for\s+this\s+(?:job|role|position)))?"
    r"|start(?:\s+your)?\s+application|begin\s+application|submit\s+(?:your\s+)?application"
    r"|i(?:'|’)?m\s+interested)\b",
    re.I,
)
_BAD_APPLY_RE = re.compile(r"linkedin|indeed|glassdoor|ziprecruiter|talent\.com", re.I)

_SUBMIT_RE = re.compile(
    r"submit(?:\s+(?:application|your\s+application))?|send\s+(?:application|my\s+application)"
    r"|finish\s+application|complete\s+application|apply(?: now)?",
    re.I,
)
_BAD_SUBMIT_RE = re.compile(
    r"linkedin|indeed|glassdoor|sign\s*in|log\s*in|login|google|facebook|apple|back|cancel",
    re.I,
)

_QUESTION_KEYS = {
    "first_name", "last_name", "full_name", "email", "phone", "location",
    "country", "linkedin", "github", "portfolio", "years_experience",
    "cover_letter",
}

_DESCRIBE_JS = r"""
(selector) => {
  const clean = (value) => (value || '').replace(/\s+/g, ' ').trim().slice(0, 240);
  const labelFor = (el) => {
    if (!el.id) return '';
    const node = document.querySelector(`label[for="${CSS.escape ? CSS.escape(el.id) : el.id}"]`);
    return node ? clean(node.innerText) : '';
  };
  return Array.from(document.querySelectorAll(selector)).map((el, index) => {
    let label = labelFor(el);
    if (!label) {
      const wrap = el.closest('label');
      if (wrap) label = clean(wrap.innerText);
    }
    if (!label && el.getAttribute('aria-labelledby')) {
      label = el.getAttribute('aria-labelledby').split(/\s+/)
        .map((id) => {
          const node = document.getElementById(id);
          return node ? clean(node.innerText) : '';
        })
        .filter(Boolean)
        .join(' ');
    }
    const style = window.getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return {
      index,
      tag: el.tagName.toLowerCase(),
      type: (el.getAttribute('type') || '').toLowerCase(),
      name: clean(el.getAttribute('name')),
      id: clean(el.id),
      autocomplete: clean(el.getAttribute('autocomplete')).toLowerCase(),
      placeholder: clean(el.getAttribute('placeholder')),
      aria: clean(el.getAttribute('aria-label')),
      label,
      value: clean(el.value),
      maxlength: Number(el.getAttribute('maxlength')) || 0,
      required: !!el.required || el.getAttribute('aria-required') === 'true',
      disabled: !!el.disabled || el.readOnly,
      in_form: !!el.closest('form'),
      visible: style.display !== 'none' && style.visibility !== 'hidden'
        && rect.width > 0 && rect.height > 0,
    };
  });
}
"""


# --------------------------------------------------------------------------- #
# Availability
# --------------------------------------------------------------------------- #

def check_availability(browser: str = "msedge") -> dict:
    """Launch and close the chosen browser to prove the agent can run."""
    channel = (browser or "msedge").strip().lower()
    if channel not in _SUPPORTED_BROWSERS:
        channel = "msedge"

    try:
        from playwright.sync_api import sync_playwright
    except Exception as exc:  # noqa: BLE001
        return {
            "available": False,
            "browser": channel,
            "error": "Playwright is not installed. Run: pip install playwright",
            "detail": str(exc)[:400],
        }

    try:
        with sync_playwright() as pw:
            kwargs: dict = {"headless": True}
            if channel != "chromium":
                kwargs["channel"] = channel
            instance = pw.chromium.launch(**kwargs)
            instance.close()
        return {"available": True, "browser": channel, "error": "", "detail": None}
    except Exception as exc:  # noqa: BLE001
        message = str(exc)
        if "Executable doesn't exist" in message or "playwright install" in message:
            error = (
                f"Playwright has no {channel} build. Run "
                "`python -m playwright install chromium` or pick Edge/Chrome."
            )
        else:
            error = f"Could not launch {channel}. Check the browser install or choose another channel."
        return {
            "available": False,
            "browser": channel,
            "error": error,
            "detail": message[:400],
        }


# --------------------------------------------------------------------------- #
# Public entry point
# --------------------------------------------------------------------------- #

def start_application(application_id: int, run_id: str, auto_submit: bool = False) -> None:
    """Start the agent in a background thread."""
    thread = threading.Thread(
        target=_worker,
        args=(application_id, run_id, bool(auto_submit)),
        name=f"jobbot-agent-{run_id[:8]}",
        daemon=True,
    )
    thread.start()


def new_run_id() -> str:
    return uuid.uuid4().hex


# --------------------------------------------------------------------------- #
# Worker
# --------------------------------------------------------------------------- #

def _worker(application_id: int, run_id: str, auto_submit: bool) -> None:
    db = SessionLocal()
    try:
        repo = JobApplicationRepository(db)
        app = repo.get(application_id)
        if not app:
            return
        settings = JobBotSettingsRepository(db).get_or_create()
        repo.update(app.id, {
            "status": "agent_running",
            "agent_status": "STARTING",
            "agent_run_id": run_id,
            "via": "browser",
            "last_error": None,
        })

        def progress(status: str) -> None:
            try:
                current = repo.get(application_id)
                if current and current.agent_run_id and current.agent_run_id != run_id:
                    return
                repo.update(application_id, {
                    "status": "agent_running",
                    "agent_status": status,
                })
            except Exception:  # noqa: BLE001
                logger.debug("JobBot agent: progress update failed", exc_info=True)

        outcome = _run_browser(app, settings, run_id, auto_submit, progress)
        _finish(db, repo, application_id, run_id, outcome)
    except Exception as exc:  # noqa: BLE001
        logger.exception("JobBot agent worker crashed")
        try:
            current = JobApplicationRepository(db).get(application_id)
            if not current or not current.agent_run_id or current.agent_run_id == run_id:
                JobApplicationRepository(db).update(application_id, {
                    "status": "failed",
                    "agent_status": "FAILED",
                    "last_error": str(exc)[:1000],
                })
        except Exception:  # noqa: BLE001
            logger.debug("JobBot agent: could not record crash", exc_info=True)
    finally:
        db.close()


def _finish(
    db,
    repo: JobApplicationRepository,
    application_id: int,
    run_id: str,
    outcome: dict,
) -> None:
    app = repo.get(application_id)
    if not app:
        return
    if app.agent_run_id and app.agent_run_id != run_id:
        return

    status = (outcome.get("status") or "failed").lower()
    shots = outcome.get("screenshots") or []
    payload = {
        "status": status,
        "submitted": bool(outcome.get("submitted")),
        "reason": outcome.get("reason") or "",
        "fields_filled": outcome.get("fields_filled") or [],
        "questions_unanswered": outcome.get("questions_unanswered") or [],
        "confirmation": outcome.get("confirmation") or "",
        "resume_attached": bool(outcome.get("resume_attached")),
        "screenshots": [Path(p).name for p in shots],
    }
    fields = {
        "agent_status": status.upper(),
        "agent_result": json.dumps(payload, ensure_ascii=False)[:6000],
        "agent_screenshot": shots[-1] if shots else app.agent_screenshot,
        "attempts": (app.attempts or 0) + 1,
    }

    if outcome.get("submitted"):
        fields.update({
            "status": "sent",
            "applied_at": utcnow_aware(),
            "last_error": None,
        })
        notify(
            db,
            title=f"Application submitted: {app.title[:60]}",
            message=(
                f"The browser agent submitted the application for "
                f"{app.company or 'the company'}."
            ),
            type_=NotificationType.SYSTEM,
            link="/job-bot",
        )
    elif outcome.get("fatal"):
        reason = (outcome.get("reason") or "The browser run failed.")[:1000]
        fields.update({"status": "failed", "last_error": reason})
        notify(
            db,
            title=f"Browser agent failed: {app.title[:55]}",
            message=reason[:400],
            type_=NotificationType.SYSTEM,
            link="/job-bot",
        )
    elif status == "ready_for_review":
        fields.update({"status": "ready", "last_error": None})
        notify(
            db,
            title=f"Application ready to review: {app.title[:55]}",
            message=(
                outcome.get("reason")
                or "The form is filled. Open the screenshot, review it and submit."
            )[:400],
            type_=NotificationType.SYSTEM,
            link="/job-bot",
        )
    else:
        reason = (outcome.get("reason") or "The browser agent could not finish.")[:1000]
        fields.update({"status": "ready", "last_error": reason})
        notify(
            db,
            title=f"Browser agent needs attention: {app.title[:55]}",
            message=reason[:400],
            type_=NotificationType.SYSTEM,
            link="/job-bot",
        )

    repo.update(application_id, fields)


# --------------------------------------------------------------------------- #
# Browser flow
# --------------------------------------------------------------------------- #

def _run_browser(app, settings, run_id: str, auto_submit: bool, progress: Callable[[str], None]) -> dict:
    run_dir = _RUN_ROOT / run_id
    run_dir.mkdir(parents=True, exist_ok=True)
    shots: list[str] = []

    target_url = (app.apply_url or app.url or "").strip()
    if not target_url:
        return _outcome("incomplete", "This vacancy has no application URL.", shots=shots)
    if not (settings.full_name or "").strip() or not (settings.email or "").strip():
        return _outcome(
            "incomplete",
            "Add your full name and email in the Profile tab before running the browser agent.",
            shots=shots,
        )

    try:
        from playwright.sync_api import sync_playwright
    except Exception as exc:  # noqa: BLE001
        return _outcome(
            "failed",
            "Playwright is not installed. Run `pip install playwright` in the backend venv.",
            shots=shots,
            fatal=True,
            detail=str(exc),
        )

    channel = (settings.agent_browser or "msedge").strip().lower()
    if channel not in _SUPPORTED_BROWSERS:
        channel = "msedge"
    timeout_ms = max(30, int(settings.agent_timeout_seconds or 120)) * 1000
    profile_dir = (settings.agent_profile_dir or "").strip()

    context = None
    browser = None
    progress("STARTING")

    try:
        with sync_playwright() as pw:
            launch_kwargs: dict = {"headless": bool(settings.agent_headless)}
            if channel != "chromium":
                launch_kwargs["channel"] = channel

            if profile_dir:
                profile_path = Path(profile_dir).expanduser()
                profile_path.mkdir(parents=True, exist_ok=True)
                context = pw.chromium.launch_persistent_context(str(profile_path), **launch_kwargs)
            else:
                browser = pw.chromium.launch(**launch_kwargs)
                context = browser.new_context(
                    viewport={"width": 1366, "height": 900},
                    locale="en-US",
                )

            page = context.pages[0] if context.pages else context.new_page()
            page.set_default_timeout(min(timeout_ms, 15000))

            progress("NAVIGATING")
            page.goto(target_url, wait_until="domcontentloaded", timeout=timeout_ms)
            _settle(page, timeout_ms)
            _screenshot(page, run_dir, "job-page", shots)

            blocker = _detect_blocker(page)
            if blocker:
                status, reason = blocker
                _screenshot(page, run_dir, "blocked", shots)
                return _outcome(status, reason, shots=shots)

            forms = _scan_page(page)
            if not forms:
                progress("FINDING_FORM")
                page, click_error = _click_apply(page)
                _settle(page, timeout_ms)
                blocker = _detect_blocker(page)
                if blocker:
                    status, reason = blocker
                    _screenshot(page, run_dir, "blocked", shots)
                    return _outcome(status, reason, shots=shots)
                forms = _scan_page(page)
                if not forms:
                    _screenshot(page, run_dir, "no-form", shots)
                    return _outcome(
                        "incomplete",
                        click_error or "Could not find an application form on this page.",
                        shots=shots,
                    )
                _screenshot(page, run_dir, "application-form", shots)

            progress("FILLING")
            filled = _fill_form(forms, settings, app.cover_letter or "")
            resume_attached = _attach_resume(forms, settings)
            page.wait_for_timeout(800)
            _screenshot(page, run_dir, "form-filled", shots)

            primary_frame = forms[0]["frame"]
            missing = _required_missing([primary_frame])

            if not auto_submit:
                progress("READY_FOR_REVIEW")
                return _outcome(
                    "ready_for_review",
                    f"Filled {len(filled)} field(s) and stopped before submit for review.",
                    filled=filled,
                    missing=missing,
                    confirmation="Review step reached",
                    shots=shots,
                    resume_attached=resume_attached,
                )

            progress("SUBMITTING")
            clicked, label = _submit_form(page, forms)
            if not clicked:
                _screenshot(page, run_dir, "no-submit", shots)
                return _outcome(
                    "incomplete",
                    "Filled the form but could not find the final Submit button.",
                    filled=filled,
                    missing=missing,
                    shots=shots,
                    resume_attached=resume_attached,
                )

            _settle(page, timeout_ms)
            _screenshot(page, run_dir, "after-submit", shots)
            body = _page_text(page)
            if _looks_submitted(page, body):
                progress("SUBMITTED")
                return _outcome(
                    "submitted",
                    "The site showed an application confirmation.",
                    filled=filled,
                    missing=missing,
                    confirmation=_confirmation_snippet(body),
                    shots=shots,
                    resume_attached=resume_attached,
                    submitted=True,
                )

            progress("UNCONFIRMED")
            return _outcome(
                "unconfirmed",
                f'Clicked "{label or "Submit"}" but no confirmation was detected. '
                "Open the screenshot to check for validation errors.",
                filled=filled,
                missing=missing,
                shots=shots,
                resume_attached=resume_attached,
            )
    except Exception as exc:  # noqa: BLE001
        logger.exception("JobBot browser agent failed")
        try:
            _screenshot(page, run_dir, "error", shots)  # type: ignore[name-defined]
        except Exception:  # noqa: BLE001
            pass
        return _outcome("failed", str(exc)[:700], shots=shots, fatal=True)
    finally:
        try:
            if browser is not None:
                browser.close()
            elif context is not None:
                context.close()
        except Exception:  # noqa: BLE001
            logger.debug("JobBot agent: could not close the browser", exc_info=True)


# --------------------------------------------------------------------------- #
# Page helpers
# --------------------------------------------------------------------------- #

def _outcome(
    status: str,
    reason: str,
    *,
    filled: Optional[list[str]] = None,
    missing: Optional[list[str]] = None,
    confirmation: str = "",
    shots: Optional[list[str]] = None,
    resume_attached: bool = False,
    submitted: bool = False,
    fatal: bool = False,
    detail: str = "",
) -> dict:
    return {
        "status": status,
        "submitted": bool(submitted),
        "reason": reason,
        "fields_filled": filled or [],
        "questions_unanswered": missing or [],
        "confirmation": confirmation,
        "screenshots": shots or [],
        "resume_attached": bool(resume_attached),
        "fatal": bool(fatal),
        "detail": detail,
    }


def _settle(page, timeout_ms: int) -> None:
    for state, budget in (
        ("domcontentloaded", timeout_ms),
        ("networkidle", min(timeout_ms, 8000)),
    ):
        try:
            page.wait_for_load_state(state, timeout=budget)
        except Exception:  # noqa: BLE001
            pass
    try:
        page.wait_for_timeout(700)
    except Exception:  # noqa: BLE001
        pass


def _page_text(page) -> str:
    try:
        return page.inner_text("body", timeout=4000)[:12000]
    except Exception:  # noqa: BLE001
        return ""


def _screenshot(page, run_dir: Path, name: str, bucket: list[str]) -> Optional[str]:
    try:
        path = run_dir / f"{len(bucket) + 1:02d}-{name}.png"
        page.screenshot(path=str(path))
        bucket.append(str(path))
        return str(path)
    except Exception:  # noqa: BLE001
        return None


def _detect_blocker(page) -> Optional[tuple[str, str]]:
    body = _page_text(page).lower()
    current = (page.url or "").lower()

    if "just a moment" in body or "checking your browser" in body or "cf-chl" in current:
        return (
            "blocked",
            "The site is showing a bot-protection challenge. Turn off headless mode "
            "and try again, or apply manually.",
        )

    has_password = False
    try:
        has_password = page.locator('input[type="password"]').count() > 0
    except Exception:  # noqa: BLE001
        pass

    login_words = ("login", "log in", "sign in", "signin", "auth", "accounts.google", "sso")
    if has_password and any(word in current or word in body for word in login_words):
        return (
            "requires_login",
            "The application form is behind a login. Add a persistent browser "
            "profile, sign in once, and run again.",
        )
    return None


def _scan_page(page) -> list[dict]:
    """Return frames that look like a real application form."""
    found: list[dict] = []
    for frame in page.frames:
        try:
            descs = frame.evaluate(_DESCRIBE_JS, _FIELD_SELECTOR) or []
        except Exception:  # noqa: BLE001
            continue
        actionable = [
            d for d in descs
            if d.get("visible") and not d.get("disabled") and d.get("type") != "password"
        ]
        if not actionable:
            continue
        try:
            files = frame.locator('input[type="file"]').count()
        except Exception:  # noqa: BLE001
            files = 0
        if not _frame_is_form(actionable, files):
            continue
        found.append({"frame": frame, "descs": actionable, "files": files})

    found.sort(key=lambda item: len(item["descs"]), reverse=True)
    return found


def _frame_is_form(descs: list[dict], file_count: int) -> bool:
    keys = {_classify(d) for d in descs}
    keys.discard(None)
    has_identity = bool(keys & {"email", "full_name", "first_name", "last_name"})
    if not has_identity:
        return False
    if file_count or "cover_letter" in keys or len(keys) >= 3 or len(descs) >= 3:
        return True
    return "email" in keys and len(descs) >= 2


def _click_apply(page):
    """Click an Apply/Start application control, handling popups."""
    candidates = []
    for frame in page.frames:
        for selector in ("a", "button", '[role="button"]'):
            try:
                locator = frame.locator(selector)
                total = min(locator.count(), 150)
            except Exception:  # noqa: BLE001
                continue
            for i in range(total):
                element = locator.nth(i)
                try:
                    if not element.is_visible():
                        continue
                    text = (element.inner_text(timeout=400) or "").strip()
                    if not text or len(text) > 80:
                        continue
                    if _APPLY_RE.search(text) and not _BAD_APPLY_RE.search(text):
                        candidates.append(element)
                except Exception:  # noqa: BLE001
                    continue
                if len(candidates) >= 4:
                    break
            if len(candidates) >= 4:
                break
        if len(candidates) >= 4:
            break

    for candidate in candidates:
        try:
            context = page.context
            before = len(context.pages)
            try:
                candidate.click(timeout=5000)
            except Exception:  # noqa: BLE001
                pass
            try:
                page.wait_for_timeout(1200)
            except Exception:  # noqa: BLE001
                pass
            pages = context.pages
            target = pages[-1] if len(pages) > before else page
            try:
                target.wait_for_load_state("domcontentloaded", timeout=12000)
            except Exception:  # noqa: BLE001
                pass
            if _scan_page(target):
                return target, ""
        except Exception:  # noqa: BLE001
            continue

    return page, "No application form was found on the page or after clicking Apply."


def _submit_form(page, forms: list[dict]) -> tuple[bool, str]:
    for form in forms:
        frame = form["frame"]
        locators = [
            frame.locator('button[type="submit"]'),
            frame.locator('input[type="submit"]'),
            frame.get_by_role("button", name=_SUBMIT_RE),
        ]
        for locator in locators:
            try:
                total = min(locator.count(), 12)
            except Exception:  # noqa: BLE001
                continue
            for i in range(total):
                element = locator.nth(i)
                try:
                    if not element.is_visible() or not element.is_enabled():
                        continue
                    text = (
                        (element.inner_text(timeout=500) or "").strip()
                        or (element.get_attribute("value") or "").strip()
                    )
                    if _BAD_SUBMIT_RE.search(text):
                        continue
                    element.click(timeout=6000)
                    return True, text
                except Exception:  # noqa: BLE001
                    continue
    return False, ""


def _looks_submitted(page, body: str) -> bool:
    if re.search(
        r"thank\s*you|application\s+(?:was\s+|has\s+been\s+)?(?:received|submitted)"
        r"|we(?:'|’)?ve\s+received|successfully\s+(?:submitted|applied)"
        r"|we(?:'|’)?ll\s+be\s+in\s+touch|your\s+application\s+is\s+(?:in|under|being)",
        body,
        re.I,
    ):
        return True
    current = (page.url or "").lower()
    return bool(re.search(r"thank|confirm|success|submitted|applied|complete", current))


def _confirmation_snippet(body: str) -> str:
    for line in body.splitlines():
        text = line.strip()
        if text and re.search(
            r"thank|received|submitted|success|in touch|application", text, re.I
        ):
            return text[:300]
    return ""


# --------------------------------------------------------------------------- #
# Field filling
# --------------------------------------------------------------------------- #

def _fill_form(forms: list[dict], settings, cover_letter: str) -> list[str]:
    values = _values(settings, cover_letter)
    filled: list[str] = []

    for form in forms:
        frame = form["frame"]
        for desc in form["descs"]:
            if desc.get("value"):
                continue
            key = _classify(desc)
            if not key:
                continue
            value = values.get(key)
            if value in (None, ""):
                continue
            try:
                locator = frame.locator(_FIELD_SELECTOR).nth(desc["index"])
                if desc.get("tag") == "select":
                    if not _select_option(locator, key, settings):
                        continue
                else:
                    text = str(value)
                    maxlength = int(desc.get("maxlength") or 0)
                    if maxlength and len(text) > maxlength:
                        text = text[:maxlength]
                    locator.fill(text, timeout=4000)
                filled.append(_question_label(desc) or key.replace("_", " "))
            except Exception as exc:  # noqa: BLE001
                logger.debug(
                    "JobBot agent: could not fill %s: %s",
                    desc.get("name") or desc.get("id"),
                    exc,
                )
    return _dedupe(filled)


def _required_missing(frames: list) -> list[str]:
    missing: list[str] = []
    for frame in frames:
        try:
            descs = frame.evaluate(_DESCRIBE_JS, _FIELD_SELECTOR) or []
        except Exception:  # noqa: BLE001
            continue
        for desc in descs:
            if not desc.get("visible") or desc.get("disabled") or desc.get("value"):
                continue
            if not desc.get("required") or desc.get("type") == "password":
                continue
            key = _classify(desc)
            if key and key not in _QUESTION_KEYS:
                continue
            missing.append(_question_label(desc) or (key or "Required field"))
    return _dedupe(missing)


def _attach_resume(forms: list[dict], settings) -> bool:
    raw_path = (settings.resume_path or "").strip()
    if not raw_path:
        return False
    path = Path(raw_path).expanduser()
    if not path.is_file():
        logger.warning("JobBot agent: resume not found at %s", path)
        return False

    for form in forms:
        if not form.get("files"):
            continue
        frame = form["frame"]
        try:
            inputs = frame.locator('input[type="file"]')
            total = min(inputs.count(), 6)
        except Exception:  # noqa: BLE001
            continue
        for i in range(total):
            try:
                inputs.nth(i).set_input_files(str(path), timeout=5000)
                return True
            except Exception:  # noqa: BLE001
                continue
    return False


def _values(settings, cover_letter: str) -> dict[str, str]:
    full = (settings.full_name or "").strip()
    parts = full.split()
    first = parts[0] if parts else ""
    last = " ".join(parts[1:]) if len(parts) > 1 else ""
    years = int(settings.years_experience or 0)
    return {
        "first_name": first,
        "last_name": last,
        "full_name": full,
        "email": (settings.email or "").strip(),
        "phone": (settings.phone or "").strip(),
        "location": (settings.location or "").strip(),
        "linkedin": (settings.linkedin_url or "").strip(),
        "github": (settings.github_url or "").strip(),
        "portfolio": (settings.portfolio_url or "").strip(),
        "years_experience": str(years) if years > 0 else "",
        "cover_letter": (cover_letter or "").strip(),
    }


def _select_option(locator, key: str, settings) -> bool:
    if key != "years_experience":
        return False
    years = int(settings.years_experience or 0)
    if years <= 0:
        return False
    try:
        options = locator.locator("option")
        total = min(options.count(), 60)
    except Exception:  # noqa: BLE001
        return False

    best_label = ""
    best_value = -1
    for i in range(total):
        option = options.nth(i)
        try:
            text = (option.inner_text(timeout=400) or "").strip()
            value = (option.get_attribute("value") or "").strip()
        except Exception:  # noqa: BLE001
            continue
        match = re.search(r"\d+", text or value)
        if not match:
            continue
        number = int(match.group(0))
        if number <= years and number > best_value:
            best_value = number
            best_label = text or value
    if not best_label:
        return False
    try:
        locator.select_option(label=best_label, timeout=3000)
        return True
    except Exception:  # noqa: BLE001
        return False


def _classify(desc: dict) -> Optional[str]:
    if desc.get("type") in ("password", "hidden", "submit", "button", "file",
                            "checkbox", "radio", "search", "date"):
        return None
    if desc.get("tag") == "select" and desc.get("type") not in ("", "select-one"):
        return None

    autocomplete = (desc.get("autocomplete") or "").lower()
    if "given-name" in autocomplete:
        return "first_name"
    if "family-name" in autocomplete:
        return "last_name"
    if autocomplete in ("name", "full-name"):
        return "full_name"
    if "email" in autocomplete:
        return "email"
    if "tel" in autocomplete:
        return "phone"
    if "address-level2" in autocomplete:
        return "location"
    if "country" in autocomplete:
        return "country"

    blob = " ".join(
        str(desc.get(field) or "")
        for field in ("label", "placeholder", "aria", "name", "id")
    ).lower()
    blob = re.sub(r"[\s_\-\.\[\]\(\)/\\]+", " ", blob).strip()
    if not blob:
        return None

    if re.search(r"\b(first|given|forename)\b|\bfname\b", blob):
        return "first_name"
    if re.search(r"\b(last|family|surname|sur name)\b|\blname\b", blob):
        return "last_name"
    if re.search(r"\bmiddle\b", blob):
        return None
    if re.search(r"\be ?mail\b", blob):
        return "email"
    if re.search(r"\b(phone|mobile|telephone|tel|cell|contact number)\b", blob):
        return "phone"
    if re.search(r"\blinked ?in\b", blob):
        return "linkedin"
    if re.search(r"\bgit ?hub\b", blob):
        return "github"
    if re.search(
        r"\b(portfolio|personal (?:web ?site|site)|website|web site|homepage|blog"
        r"|dribbble|behance|work samples?)\b",
        blob,
    ):
        return "portfolio"
    if re.search(r"\byears?\b.*\bexperience\b|\bexperience\b.*\byears?\b", blob):
        return "years_experience"
    if re.search(
        r"\bcover ?letter\b|\bmessage\b|\bmotivation\b"
        r"|\bwhy (?:do you|are you|should|you)\b"
        r"|\badditional (?:information|info)\b|\bcomments?\b|\bnotes?\b"
        r"|\babout (?:yourself|you)\b|\bintroduction\b|\bpitch\b|\btell us\b",
        blob,
    ):
        return "cover_letter"
    if re.search(r"\bsalary\b|\bcompensation\b|\bexpected (?:pay|rate)\b", blob):
        return None
    if re.search(r"\bcountry\b", blob):
        return "country"
    if re.search(r"\b(location|city|town|where .* based|current city)\b", blob):
        return "location"
    if re.search(
        r"\b(company|employer|organization|organisation|business|school|university"
        r"|college|reference|username|user name|file|filename|search|job title"
        r"|posting|middle)\b",
        blob,
    ):
        return None
    if re.search(r"\b(full|your|applicant|candidate)? ?name\b", blob):
        return "full_name"
    return None


def _question_label(desc: dict) -> str:
    for field in ("label", "placeholder", "aria", "name", "id"):
        value = str(desc.get(field) or "").strip()
        if value:
            return value[:90]
    return ""


def _dedupe(items: list[str]) -> list[str]:
    seen = set()
    result = []
    for item in items:
        key = item.strip().lower()
        if not key or key in seen:
            continue
        seen.add(key)
        result.append(item.strip())
    return result
