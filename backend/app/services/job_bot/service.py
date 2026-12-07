"""Job Bot orchestration.

One cycle does four things:

1. Discover vacancies from free job feeds.
2. Filter/score them against the user's saved profile.
3. Write a tailored cover letter for each match.
4. Submit through a safe channel:
   - email (SMTP) when the posting includes an application address;
   - the built-in Playwright browser agent for ATS/career-site forms;
   - otherwise leave it "ready" for one-click review.

Everything is capped by `daily_limit` / `max_per_run`, deduped by
`source_key`, and tracked in `job_applications` so the scheduler can be
restarted without re-applying to the same vacancy.
"""

from __future__ import annotations

import asyncio
import html
import logging
import mimetypes
import os
import threading
from datetime import timedelta
from pathlib import Path
from typing import Optional

from sqlalchemy.orm import Session

from app.core.config import settings as app_settings
from app.core.timezone import now as ist_now, today as ist_today, utcnow_aware
from app.db.session import SessionLocal
from app.models.notification import NotificationType
from app.repositories.job_bot_repository import (
    JobApplicationRepository,
    JobBotSettingsRepository,
)
from app.services.email_service import email_service
from app.services.job_bot import browser_agent, collectors, matcher
from app.services.notification_service import notify

logger = logging.getLogger(__name__)

_run_lock = threading.Lock()

_FIELD_KEYS = (
    "source", "source_key", "source_label", "company", "title", "url",
    "apply_url", "apply_email", "location", "remote", "description", "tags",
    "salary_min", "salary_max", "currency", "posted_at",
)


# --------------------------------------------------------------------------- #
# Settings
# --------------------------------------------------------------------------- #

def get_settings(db: Session):
    return JobBotSettingsRepository(db).get_or_create()


def update_settings(db: Session, fields: dict):
    repo = JobBotSettingsRepository(db)
    fields = dict(fields)
    if fields.pop("clear_resume", False):
        fields["resume_path"] = ""
        fields["resume_filename"] = ""
    return repo.update(fields)


# --------------------------------------------------------------------------- #
# Discovery
# --------------------------------------------------------------------------- #

def _job_to_fields(job: dict) -> dict:
    fields = {key: job.get(key) for key in _FIELD_KEYS}
    fields["recipient_email"] = job.get("apply_email")
    fields["remote"] = bool(job.get("remote"))
    return fields


def _collect_and_queue(db: Session, bot_settings, result: dict) -> None:
    jobs, errors = collectors.collect_all()
    result["errors"].extend(errors)
    repo = JobApplicationRepository(db)

    for job in jobs:
        source_key = job.get("source_key")
        if not source_key or source_key.endswith(":") or not job.get("title"):
            continue
        existing = repo.get_by_source_key(source_key)
        matched = matcher.match_job(job, bot_settings)

        if existing is None:
            try:
                if matched:
                    repo.create(
                        **_job_to_fields(matched),
                        score=matched["score"],
                        match_reason=matched["match_reason"],
                        status="queued",
                    )
                    result["matched"] += 1
                else:
                    repo.create(
                        **_job_to_fields(job),
                        score=0,
                        match_reason="Below your filters.",
                        status="filtered",
                    )
                result["added"] += 1
            except Exception as exc:  # noqa: BLE001
                db.rollback()
                result["errors"].append(f"{source_key}: {exc}")
            continue

        # Keep untouched rows fresh when the user edits their filters or the
        # posting is updated upstream. Applied/ready rows are user-owned.
        if existing.status not in ("filtered", "queued"):
            continue
        if matched:
            fields = _job_to_fields(matched)
            fields["score"] = matched["score"]
            fields["match_reason"] = matched["match_reason"]
            fields["status"] = "queued"
            repo.update(existing.id, fields)
        elif existing.status == "queued":
            repo.update(existing.id, {
                "status": "filtered",
                "score": 0,
                "match_reason": "No longer matches your filters.",
            })


def _clean_filtered(repo: JobApplicationRepository) -> int:
    """Drop old filtered rows so the table does not grow forever."""
    from datetime import datetime
    cutoff = utcnow_aware() - timedelta(days=30)
    removed = 0
    for app in repo.list(status="filtered", page=1, page_size=5000):
        if app.created_at and app.created_at < cutoff:
            repo.db.delete(app)
            removed += 1
    if removed:
        repo.db.commit()
    return removed


# --------------------------------------------------------------------------- #
# Cover letter
# --------------------------------------------------------------------------- #

def _ai_cover_letter(app, bot_settings) -> Optional[str]:
    if not app_settings.ANTHROPIC_API_KEY:
        return None
    # With no real profile the model tends to write meta-commentary about the
    # missing details. The deterministic letter is better in that case.
    if not (bot_settings.full_name or "").strip():
        return None
    if not (
        (bot_settings.skills or "").strip()
        or (bot_settings.summary or "").strip()
    ):
        return None
    try:
        from anthropic import Anthropic

        client = Anthropic(api_key=app_settings.ANTHROPIC_API_KEY)
        links = "\n".join(
            line for line in [
                f"Portfolio: {bot_settings.portfolio_url}" if bot_settings.portfolio_url else "",
                f"LinkedIn: {bot_settings.linkedin_url}" if bot_settings.linkedin_url else "",
                f"GitHub: {bot_settings.github_url}" if bot_settings.github_url else "",
            ] if line
        )
        prompt = (
            "Write a tailored job-application cover letter for this vacancy. "
            "Keep it under 220 words, plain text, no placeholders, no markdown, "
            "no invented employers or metrics. Sound human and specific.\n\n"
            "CANDIDATE\n"
            f"Name: {bot_settings.full_name or 'the candidate'}\n"
            f"Location: {bot_settings.location or 'not specified'}\n"
            f"Years of experience: {bot_settings.years_experience or 'not specified'}\n"
            f"Skills: {bot_settings.skills or 'not specified'}\n"
            f"Summary: {bot_settings.summary or 'not specified'}\n"
            f"Links:\n{links or 'none'}\n\n"
            "VACANCY\n"
            f"Title: {app.title}\n"
            f"Company: {app.company or 'not specified'}\n"
            f"Location: {app.location or 'not specified'}\n"
            f"Description:\n{(app.description or '')[:3500]}"
        )
        resp = client.messages.create(
            model=app_settings.ANTHROPIC_MODEL,
            max_tokens=700,
            system=(
                "You write concise, honest cover letters for a software "
                "developer. Never invent experience, employers, or numbers. "
                "Match the skills the posting actually asks for."
            ),
            messages=[{"role": "user", "content": prompt}],
        )
        text = "".join(
            block.text for block in resp.content
            if getattr(block, "type", "") == "text"
        ).strip()
        if not text:
            return None
        if (bot_settings.email or "").strip() and bot_settings.email not in text:
            signature = "\n".join(
                part for part in [
                    (bot_settings.full_name or "").strip(),
                    (bot_settings.email or "").strip(),
                    (bot_settings.phone or "").strip(),
                    (bot_settings.location or "").strip(),
                    f"Portfolio: {bot_settings.portfolio_url}" if bot_settings.portfolio_url else "",
                    f"LinkedIn: {bot_settings.linkedin_url}" if bot_settings.linkedin_url else "",
                    f"GitHub: {bot_settings.github_url}" if bot_settings.github_url else "",
                ] if part
            )
            text = f"{text}\n\nBest regards,\n{signature}"
        return text
    except Exception:  # noqa: BLE001
        logger.exception("JobBot: AI cover letter failed")
        return None


def draft_cover_letter(db: Session, app, bot_settings, force: bool = False) -> str:
    if app.cover_letter and not force:
        return app.cover_letter
    text = _ai_cover_letter(app, bot_settings)
    if not text:
        text = matcher.local_cover_letter(app, bot_settings)
    JobApplicationRepository(db).update(app.id, {
        "cover_letter": text,
        "recipient_email": app.recipient_email or app.apply_email,
        "status": "ready" if app.status in ("queued", "filtered") else app.status,
    })
    db.refresh(app)
    return text


# --------------------------------------------------------------------------- #
# Email submission
# --------------------------------------------------------------------------- #

def _send_email_sync(to_email: str, subject: str, body: str,
                     attachments: list[tuple[str, bytes, str]] | None = None) -> bool:
    html_body = html.escape(body).replace("\n", "<br>\n")

    async def _send():
        return await email_service.send(
            to_email=to_email,
            subject=subject,
            html_body=html_body,
            text_body=body,
            attachments=attachments,
        )

    try:
        return asyncio.run(_send())
    except Exception:  # noqa: BLE001
        logger.exception("JobBot: email send failed")
        return False


def _resume_attachment(bot_settings) -> list[tuple[str, bytes, str]]:
    path = (bot_settings.resume_path or "").strip()
    if not path:
        return []
    try:
        file_path = Path(path).expanduser()
        if not file_path.is_file():
            return []
        content = file_path.read_bytes()
        mime = mimetypes.guess_type(file_path.name)[0] or "application/pdf"
        filename = (bot_settings.resume_filename or file_path.name).strip()
        return [(filename, content, mime)]
    except Exception:  # noqa: BLE001
        logger.exception("JobBot: could not read resume at %s", path)
        return []


def _subject_for(app, bot_settings) -> str:
    template = (bot_settings.email_subject or "Application for {title} at {company}").strip()
    try:
        return template.format(
            title=app.title or "the role",
            company=app.company or "your team",
            name=bot_settings.full_name or "",
        )[:250]
    except Exception:  # noqa: BLE001
        return f"Application for {app.title or 'the role'}"


def send_email_application(db: Session, app, bot_settings) -> tuple[bool, str]:
    """Email one application. Returns (ok, error message)."""
    recipient = (app.recipient_email or app.apply_email or "").strip()
    if not recipient:
        return False, "No application email was found for this vacancy."
    if not email_service.is_configured():
        return False, "SMTP is not configured. Set SMTP_HOST/SMTP_USER/SMTP_PASSWORD in .env."
    if not app.cover_letter:
        draft_cover_letter(db, app, bot_settings)

    subject = _subject_for(app, bot_settings)
    body = app.cover_letter or matcher.local_cover_letter(app, bot_settings)
    attachments = _resume_attachment(bot_settings)

    ok = _send_email_sync(recipient, subject, body, attachments)
    repo = JobApplicationRepository(db)
    if ok:
        repo.update(app.id, {
            "status": "sent",
            "via": "email",
            "recipient_email": recipient,
            "applied_at": utcnow_aware(),
            "attempts": (app.attempts or 0) + 1,
            "last_error": None,
        })
        notify(
            db,
            title=f"Application sent: {app.title[:70]}",
            message=(
                f"Emailed {recipient} for {app.company or 'the company'}"
                f"{' with your resume attached' if attachments else ''}."
            ),
            type_=NotificationType.SYSTEM,
            link="/job-bot",
        )
        return True, ""

    attempts = (app.attempts or 0) + 1
    repo.update(app.id, {
        "attempts": attempts,
        "last_error": "Email send failed. Check SMTP settings.",
        "status": "failed" if attempts >= 3 else app.status,
    })
    notify(
        db,
        title=f"Job Bot email failed: {app.title[:60]}",
        message=f"Could not email {recipient}. Check SMTP settings and try again.",
        type_=NotificationType.SYSTEM,
        link="/job-bot",
    )
    return False, "Email send failed. Check SMTP settings."


# --------------------------------------------------------------------------- #
# Browser submission
# --------------------------------------------------------------------------- #

def _profile_ready(bot_settings) -> Optional[str]:
    if not (bot_settings.full_name or "").strip():
        return "Add your full name in the Profile tab first."
    if not (bot_settings.email or "").strip():
        return "Add your email in the Profile tab first."
    return None


def start_browser_application(
    db: Session,
    app,
    bot_settings,
    auto_submit: bool = False,
) -> tuple[bool, str]:
    """Queue a local Playwright run that fills (and optionally submits) the form."""
    if app.status in ("agent_queued", "agent_running"):
        return False, "A browser run is already in progress for this vacancy."
    target_url = (app.apply_url or app.url or "").strip()
    if not target_url:
        return False, "This vacancy has no application URL."
    problem = _profile_ready(bot_settings)
    if problem:
        return False, problem

    run_id = browser_agent.new_run_id()
    JobApplicationRepository(db).update(app.id, {
        "status": "agent_queued",
        "via": "browser",
        "agent_run_id": run_id,
        "agent_status": "QUEUED",
        "agent_result": None,
        "agent_screenshot": None,
        "last_error": None,
    })
    try:
        browser_agent.start_application(app.id, run_id, auto_submit=auto_submit)
    except Exception as exc:  # noqa: BLE001
        JobApplicationRepository(db).update(app.id, {
            "status": "failed",
            "agent_status": "FAILED",
            "last_error": str(exc)[:1000],
        })
        return False, str(exc)

    notify(
        db,
        title=f"Browser agent is applying: {app.title[:60]}",
        message=(
            f"Started a local browser run for {app.company or 'the company'}. "
            f"Mode: {'auto-submit' if auto_submit else 'review before submit'}."
        ),
        type_=NotificationType.SYSTEM,
        link="/job-bot",
    )
    return True, ""


def refresh_agent_runs(db: Session, bot_settings) -> int:
    """Recover runs that died with the process (there is no remote run to poll)."""
    repo = JobApplicationRepository(db)
    timeout = max(int(bot_settings.agent_timeout_seconds or 120), 30) + 180
    cutoff = utcnow_aware() - timedelta(seconds=timeout)
    updated = 0
    for app in repo.agent_running():
        if app.updated_at and app.updated_at < cutoff:
            repo.update(app.id, {
                "status": "failed",
                "agent_status": "TIMEOUT",
                "last_error": (
                    "The browser run stopped responding. Try again or apply manually."
                ),
            })
            updated += 1
    return updated


# --------------------------------------------------------------------------- #
# Cycle
# --------------------------------------------------------------------------- #

def _prepare_and_submit(db: Session, bot_settings, result: dict, allow_send: bool) -> None:
    repo = JobApplicationRepository(db)
    queue = repo.queued(limit=max(1, int(bot_settings.max_per_run or 3)))

    sent_today = repo.count_sent_today(ist_today())
    for app in queue:
        draft_cover_letter(db, app, bot_settings)
        result["prepared"] += 1
        db.refresh(app)

        if not allow_send or bot_settings.mode != "auto":
            repo.update(app.id, {"status": "ready"})
            continue

        email_ready = bool(
            bot_settings.auto_send_email and (app.recipient_email or app.apply_email)
        )
        agent_ready = bool(bot_settings.agent_enabled)
        if (email_ready or agent_ready) and sent_today >= int(bot_settings.daily_limit or 0):
            repo.update(app.id, {"status": "ready"})
            result["errors"].append("Daily application limit reached; nothing else was sent.")
            break

        if email_ready:
            ok, error = send_email_application(db, app, bot_settings)
            if ok:
                result["sent_email"] += 1
                sent_today += 1
            else:
                result["errors"].append(f"{app.title[:60]}: {error}")
                repo.update(app.id, {"status": "ready"})
            continue

        if bot_settings.agent_enabled:
            ok, error = start_browser_application(
                db, app, bot_settings,
                auto_submit=bool(bot_settings.agent_auto_submit),
            )
            if ok:
                result["started_agent"] += 1
            else:
                result["errors"].append(f"{app.title[:60]}: {error}")
                repo.update(app.id, {"status": "ready"})
            continue

        repo.update(app.id, {"status": "ready"})


def run_bot(
    db: Session,
    *,
    discover: bool = True,
    prepare: bool = True,
    send: bool = True,
) -> dict:
    """Run one full Job Bot cycle. Safe to call from the API or scheduler."""
    with _run_lock:
        bot_settings = get_settings(db)
        result = {
            "added": 0, "matched": 0, "prepared": 0,
            "sent_email": 0, "started_agent": 0, "agent_updated": 0,
            "errors": [],
        }
        try:
            if discover:
                _collect_and_queue(db, bot_settings, result)
                _clean_filtered(JobApplicationRepository(db))
            if prepare:
                _prepare_and_submit(db, bot_settings, result, allow_send=send)
            if send:
                result["agent_updated"] = refresh_agent_runs(db, bot_settings)
        except Exception as exc:  # noqa: BLE001
            logger.exception("JobBot: run failed")
            result["errors"].append(str(exc))
        finally:
            summary = (
                f"{result['added']} collected, {result['matched']} matched, "
                f"{result['prepared']} prepared, {result['sent_email']} emailed, "
                f"{result['started_agent']} browser runs started."
            )
            try:
                JobBotSettingsRepository(db).set_run_result(summary)
            except Exception:  # noqa: BLE001
                logger.exception("JobBot: could not save run summary")

        if result["matched"] or result["sent_email"]:
            notify(
                db,
                title=f"Job Bot: {result['matched']} new match"
                      f"{'es' if result['matched'] != 1 else ''}",
                message=(
                    f"{result['prepared']} application(s) prepared"
                    f"{f', {result['sent_email']} sent by email' if result['sent_email'] else ''}."
                ),
                type_=NotificationType.SYSTEM,
                link="/job-bot",
            )
        return result


def maybe_run() -> Optional[dict]:
    """Scheduler hook — only runs when enabled and the interval has elapsed."""
    db = SessionLocal()
    try:
        bot_settings = get_settings(db)
        if not bot_settings.enabled:
            return None
        now = ist_now().replace(tzinfo=None)
        if bot_settings.last_run_at is not None:
            elapsed = (now - bot_settings.last_run_at).total_seconds() / 60
            if elapsed < max(int(bot_settings.run_interval_minutes or 60), 5):
                return None
        result = run_bot(db)
        logger.info("JobBot: scheduler run complete — %s", result)
        return result
    finally:
        db.close()


# --------------------------------------------------------------------------- #
# Follow-ups / stats
# --------------------------------------------------------------------------- #

def create_follow_up_notifications(db: Session, bot_settings) -> int:
    """Nudge the user when an application has been silent for N days."""
    days = max(int(bot_settings.follow_up_days or 5), 1)
    cutoff = utcnow_aware() - timedelta(days=days)
    repo = JobApplicationRepository(db)
    created = 0
    for app in repo.due_for_follow_up(cutoff):
        repo.update(app.id, {"follow_up_at": utcnow_aware()})
        company = app.company or "the company"
        notify(
            db,
            title=f"Follow up: {app.title[:55]}",
            message=(
                f"Your application to {company} has been silent for "
                f"{days}+ days.\n\n"
                "A short follow-up works well:\n"
                f"\"Hi, I applied for {app.title} on "
                f"{app.applied_at.date() if app.applied_at else 'recently'} "
                "and wanted to reiterate my interest. I am happy to share more "
                "work or adjust to your timeline. Thanks!\"\n\n"
                f"{app.url or ''}"
            ),
            type_=NotificationType.SYSTEM,
            link="/job-bot",
        )
        created += 1
    return created


def stats(db: Session) -> dict:
    repo = JobApplicationRepository(db)
    data = repo.stats()
    data["sent_today"] = repo.count_sent_today(ist_today())
    return data
