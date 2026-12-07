"""Deterministic matching, email extraction and local cover-letter templates.

No AI is required for the bot to work end to end. Claude is only used (when
configured) to make the cover letter more specific; matching, filtering and
the fallback letter are pure functions so they are predictable and free.
"""

from __future__ import annotations

import re
from datetime import datetime, timedelta
from typing import Optional

_EMAIL_RE = re.compile(r"[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}")
_SHORT_TERMS = {"ui", "ux", "qa", "web", "css", "html", "js", "ts", "api"}

_BAD_EMAIL_PREFIXES = (
    "noreply", "no-reply", "donotreply", "do-not-reply", "privacy",
    "abuse", "security", "postmaster", "webmaster", "bounce",
)
_BAD_EMAIL_DOMAINS = (
    "example.com", "example.org", "sentry.io", "wixpress.com",
    "domain.com", "email.com", "yourcompany.com",
)
_GOOD_EMAIL_PREFIXES = (
    "apply", "jobs", "job", "careers", "career", "hiring", "hr",
    "talent", "recruit", "people", "team", "hello", "contact", "info",
)

_PLATFORMS = (
    ("greenhouse", "Greenhouse"),
    ("lever.co", "Lever"),
    ("workable", "Workable"),
    ("ashbyhq", "Ashby"),
    ("bamboohr", "BambooHR"),
    ("smartrecruiters", "SmartRecruiters"),
    ("linkedin", "LinkedIn"),
    ("indeed", "Indeed"),
    ("wellfound", "Wellfound"),
    ("ycombinator", "Work at a Startup"),
    ("workday", "Workday"),
    ("icims", "iCIMS"),
    ("taleo", "Taleo"),
)


def split_terms(value: str | None) -> list[str]:
    if not value:
        return []
    return [t.strip().lower() for t in re.split(r"[,;\n|]+", value) if t.strip()]


def _has(term: str, text: str) -> bool:
    if term in _SHORT_TERMS:
        return re.search(rf"(?<![a-z0-9]){re.escape(term)}(?![a-z0-9])", text) is not None
    return term in text


def _hits(terms: list[str], text: str) -> list[str]:
    return [t for t in terms if _has(t, text)]


def match_job(job: dict, settings) -> Optional[dict]:
    """Return the job enriched with score/match_reason, or None to drop it."""
    title = (job.get("title") or "").lower()
    description = (job.get("description") or "")
    desc_low = description[:4000].lower()
    tags = (job.get("tags") or "").lower()
    location = (job.get("location") or "").lower()
    corpus = f"{title}\n{tags}\n{desc_low}"

    excludes = split_terms(getattr(settings, "exclude_keywords", ""))
    blocked = [t for t in excludes if _has(t, corpus)]
    if blocked:
        return None

    targets = split_terms(getattr(settings, "target_titles", ""))
    keywords = split_terms(getattr(settings, "keywords", ""))
    target_hits = _hits(targets, corpus)
    keyword_hits = _hits(keywords, corpus)
    if not target_hits and not keyword_hits:
        return None

    remote = bool(job.get("remote"))
    if not remote and "remote" in (location + " " + desc_low[:1200]):
        remote = True
    if getattr(settings, "remote_only", False) and not remote:
        return None

    wanted_locations = split_terms(getattr(settings, "locations", ""))
    if wanted_locations:
        loc_blob = f"{location} {title} {desc_low[:1200]}"
        if not remote and not any(_has(loc, loc_blob) for loc in wanted_locations):
            return None
        if remote and not any(_has(loc, loc_blob) for loc in wanted_locations) and "remote" not in loc_blob:
            return None

    min_salary = float(getattr(settings, "min_salary", 0) or 0)
    salary_max = job.get("salary_max")
    salary_min = job.get("salary_min")
    if min_salary and salary_max is not None and salary_max < min_salary:
        return None

    score = 15
    if target_hits:
        score += min(len(target_hits) * 14, 42)
    if keyword_hits:
        score += min(len(keyword_hits) * 7, 28)
    title_hits = [t for t in (targets + keywords) if _has(t, title)]
    if title_hits:
        score += min(len(title_hits) * 4, 12)
    if salary_max or salary_min:
        score += 5
    if remote:
        score += 5
    posted = job.get("posted_at")
    if isinstance(posted, datetime):
        age = datetime.now() - posted
        if age <= timedelta(days=2):
            score += 5
        elif age <= timedelta(days=7):
            score += 3
    score = max(0, min(score, 100))

    if score < int(getattr(settings, "min_score", 0) or 0):
        return None

    score_bits = []
    if title_hits:
        score_bits.append("title: " + ", ".join(dict.fromkeys(title_hits))[:120])
    if target_hits:
        score_bits.append("matches: " + ", ".join(dict.fromkeys(target_hits))[:120])
    if keyword_hits and not target_hits:
        score_bits.append("skills: " + ", ".join(dict.fromkeys(keyword_hits))[:120])
    if remote:
        score_bits.append("remote")
    if salary_min or salary_max:
        score_bits.append("salary listed")

    enriched = dict(job)
    enriched["remote"] = remote
    enriched["score"] = score
    enriched["match_reason"] = " · ".join(score_bits) or "Matched your keyword profile."
    enriched["apply_email"] = extract_apply_email(description)
    enriched["recipient_email"] = enriched["apply_email"]
    return enriched


# --------------------------------------------------------------------------- #
# Application email extraction
# --------------------------------------------------------------------------- #

def extract_apply_email(text: str | None) -> Optional[str]:
    """Find the most plausible application email in a job description."""
    if not text:
        return None
    cleaned = re.sub(r"\s*(?:\[at\]|\(at\))\s*", "@", text, flags=re.I)
    cleaned = re.sub(r"\s*(?:\[dot\]|\(dot\))\s*", ".", cleaned, flags=re.I)
    candidates: list[str] = []
    for raw in _EMAIL_RE.findall(cleaned):
        email = raw.strip(".,;:()<>[]\"'").lower()
        local, _, domain = email.partition("@")
        if not local or not domain:
            continue
        if any(domain == d or domain.endswith("." + d) for d in _BAD_EMAIL_DOMAINS):
            continue
        if any(local.startswith(p) or local == p for p in _BAD_EMAIL_PREFIXES):
            continue
        if email.endswith((".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg")):
            continue
        if email not in candidates:
            candidates.append(email)
    if not candidates:
        return None
    for email in candidates:
        local = email.split("@", 1)[0]
        if any(local.startswith(p) or local == p for p in _GOOD_EMAIL_PREFIXES):
            return email
    return candidates[0]


def detect_platform(url: str | None) -> str:
    if not url:
        return "Company site"
    low = url.lower()
    for token, label in _PLATFORMS:
        if token in low:
            return label
    return "Company site"


def salary_label(app) -> str:
    lo, hi = app.salary_min, app.salary_max
    if not lo and not hi:
        return "—"
    cur = app.currency or ""
    if lo and hi and lo != hi:
        return f"{lo:,.0f}–{hi:,.0f} {cur}".strip()
    value = hi or lo
    return f"{value:,.0f} {cur}".strip()


# --------------------------------------------------------------------------- #
# Local cover letter (zero AI credits required)
# --------------------------------------------------------------------------- #

def _profile_line(settings) -> str:
    name = (settings.full_name or "").strip() or "a frontend developer"
    years = int(settings.years_experience or 0)
    skills = (settings.skills or "").strip()
    if years and skills:
        return f"{name}, a developer with {years}+ years of experience in {skills}"
    if years:
        return f"{name}, a developer with {years}+ years of experience"
    if skills:
        return f"{name}, a developer working with {skills}"
    return name


def local_cover_letter(app, settings) -> str:
    """A ready-to-send cover letter built from the user's profile + this job."""
    company = (app.company or "").strip() or "your team"
    title = (app.title or "this role").strip()
    profile = _profile_line(settings)
    summary = (settings.summary or "").strip()
    skills = (settings.skills or "").strip()
    location = (settings.location or "").strip()
    years = int(settings.years_experience or 0)
    links = [
        ("Portfolio", (settings.portfolio_url or "").strip()),
        ("LinkedIn", (settings.linkedin_url or "").strip()),
        ("GitHub", (settings.github_url or "").strip()),
    ]
    links = [f"{label}: {url}" for label, url in links if url]

    reasons = []
    if skills:
        reasons.append(
            f"My day-to-day work is in {skills}, which maps directly to what "
            f"this role asks for."
        )
    else:
        reasons.append(
            "I build responsive, production-ready frontends and care about "
            "shipping clean, fast interfaces."
        )
    if app.remote:
        reasons.append(
            "I have worked remotely with distributed teams and am comfortable "
            "owning work across time zones."
        )
    if years:
        reasons.append(
            f"Across {years}+ years I have taken features from idea to launch, "
            "including the maintenance and iteration after release."
        )
    if location:
        reasons.append(f"I am based in {location}.")

    signature = [
        (settings.full_name or "").strip(),
        (settings.email or "").strip(),
        (settings.phone or "").strip(),
        (settings.location or "").strip(),
        *links,
    ]
    signature = "\n".join(s for s in signature if s)

    body = (
        f"Dear {company} hiring team,\n\n"
        f"I am applying for the {title} role. I am {profile}.\n\n"
        f"{summary}\n\n" if summary else
        f"Dear {company} hiring team,\n\n"
        f"I am applying for the {title} role. I am {profile}.\n\n"
    )
    body += " ".join(reasons) + "\n\n"
    body += (
        "I would be glad to walk through relevant work and can start "
        "quickly. Thank you for your time and consideration.\n\n"
    )
    body += f"Best regards,\n{signature}" if signature else "Best regards."
    return body.strip()


def local_role_summary(job: dict) -> str:
    """Short, human-readable fit note used in notifications."""
    title = (job.get("title") or "this role").strip()
    company = (job.get("company") or "").strip()
    where = f" at {company}" if company else ""
    return f"{title}{where}"
