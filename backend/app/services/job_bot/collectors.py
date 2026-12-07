"""Vacancy collectors for the Job Bot.

Each collector is stateless and returns a list of normalized job dicts:

    source, source_key, source_label, company, title, description, url,
    apply_url, location, remote, tags, salary_min, salary_max, currency,
    posted_at

Sources are deliberately free/no-key job boards. The bot's matcher applies
the user's own role/location/salary filters afterwards, so collectors stay
dumb and broad.
"""

from __future__ import annotations

import html as html_mod
import json
import logging
import re
import time
from datetime import datetime, timezone
from typing import Optional

logger = logging.getLogger(__name__)

_TIMEOUT = 25
_UA = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                  "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "Accept": "application/json,text/xml,text/*,*/*",
    "Accept-Language": "en-US,en;q=0.9",
}


def _json(url: str) -> dict | list | None:
    import urllib.request

    req = urllib.request.Request(url, headers=_UA)
    with urllib.request.urlopen(req, timeout=_TIMEOUT) as resp:
        return json.loads(resp.read().decode("utf-8", "replace"))


def _text(url: str) -> str:
    import urllib.request

    req = urllib.request.Request(url, headers=_UA)
    with urllib.request.urlopen(req, timeout=_TIMEOUT) as resp:
        return resp.read().decode("utf-8", "replace")


def _strip_html(value: str | None, limit: int = 5000) -> str:
    if not value:
        return ""
    text = re.sub(r"<script[\s\S]*?</script>", " ", value, flags=re.I)
    text = re.sub(r"<style[\s\S]*?</style>", " ", text, flags=re.I)
    text = re.sub(r"<(br|/p|/li|/h[1-6]|/div)[^>]*>", "\n", text, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    text = html_mod.unescape(text)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()[:limit]


def _naive(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is not None:
        dt = dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


def _parse_iso(value) -> datetime | None:
    if not isinstance(value, str) or not value.strip():
        return None
    try:
        return _naive(datetime.fromisoformat(value.strip().replace("Z", "+00:00")))
    except Exception:  # noqa: BLE001
        return None


def _parse_epoch(value) -> datetime | None:
    if isinstance(value, (int, float)) and value:
        seconds = value / 1000 if value > 1e12 else value
        try:
            return datetime.fromtimestamp(seconds, tz=timezone.utc).replace(tzinfo=None)
        except Exception:  # noqa: BLE001
            return None
    return None


def _parse_money(value) -> float | None:
    """Parse 85000, '85000', '$85k', '$85,000 - $110,000' into a number."""
    if value is None or value == "":
        return None
    if isinstance(value, (int, float)):
        return float(value) if value else None
    text = str(value)
    match = re.search(r"(\d+(?:[.,]\d+)?)\s*k", text, re.I)
    if match:
        return float(match.group(1).replace(",", ".")) * 1000
    match = re.search(r"(\d[\d,]{2,})", text)
    if match:
        try:
            return float(match.group(1).replace(",", ""))
        except ValueError:
            return None
    return None


def _money_range(value) -> tuple[float | None, float | None]:
    if value is None or value == "":
        return None, None
    if isinstance(value, (int, float)):
        return _parse_money(value), _parse_money(value)
    text = str(value)
    amounts = []
    for raw in re.findall(r"[$€£₹]?\s*\d[\d,.]*\s*k?", text, re.I):
        parsed = _parse_money(raw)
        if parsed:
            amounts.append(parsed)
    if not amounts:
        return None, None
    if len(amounts) == 1:
        return None, amounts[0]
    return min(amounts), max(amounts)


def _currency_from(value: str | None) -> str | None:
    if not value:
        return None
    token = str(value)
    if "$" in token or "usd" in token.lower():
        return "USD"
    if "€" in token or "eur" in token.lower():
        return "EUR"
    if "£" in token or "gbp" in token.lower():
        return "GBP"
    if "₹" in token or "inr" in token.lower():
        return "INR"
    return None


# --------------------------------------------------------------------------- #
# Remotive — free remote-job JSON API
# --------------------------------------------------------------------------- #

def collect_remotive() -> list[dict]:
    try:
        payload = _json("https://remotive.com/api/remote-jobs")
    except Exception as exc:  # noqa: BLE001
        logger.warning("JobBot: Remotive failed: %s", exc)
        return []

    out: list[dict] = []
    for job in (payload or {}).get("jobs", []) or []:
        title = job.get("title") or ""
        company = job.get("company_name") or ""
        tags = job.get("tags") or []
        tags_txt = ", ".join(tags) if isinstance(tags, list) else str(tags or "")
        salary_min, salary_max = _money_range(job.get("salary"))
        out.append({
            "source": "remotive",
            "source_key": f"remotive:{job.get('id', '')}",
            "source_label": "Remotive",
            "company": company,
            "title": title,
            "description": _strip_html(job.get("description")),
            "url": job.get("url") or "",
            "apply_url": job.get("url") or "",
            "location": job.get("candidate_required_location") or "Remote",
            "remote": True,
            "tags": ", ".join(filter(None, [job.get("category"), tags_txt])),
            "salary_min": salary_min,
            "salary_max": salary_max,
            "currency": _currency_from(job.get("salary")) or "USD",
            "posted_at": _parse_iso(job.get("publication_date")),
        })
    return out


# --------------------------------------------------------------------------- #
# RemoteOK — free JSON API
# --------------------------------------------------------------------------- #

def collect_remoteok() -> list[dict]:
    try:
        payload = _json("https://remoteok.com/api")
    except Exception as exc:  # noqa: BLE001
        logger.warning("JobBot: RemoteOK failed: %s", exc)
        return []

    jobs = payload if isinstance(payload, list) else []
    out: list[dict] = []
    for job in jobs[1:]:
        if not isinstance(job, dict):
            continue
        title = job.get("position") or ""
        company = job.get("company") or ""
        if not title:
            continue
        location = job.get("location") or "Remote"
        if not isinstance(location, str):
            location = ", ".join(str(x) for x in location)
        tags = job.get("tags") or []
        tags_txt = ", ".join(tags) if isinstance(tags, list) else str(tags or "")
        salary_min = _parse_money(job.get("salary_min"))
        salary_max = _parse_money(job.get("salary_max"))
        out.append({
            "source": "remoteok",
            "source_key": f"remoteok:{job.get('id', '')}",
            "source_label": "RemoteOK",
            "company": company,
            "title": title,
            "description": _strip_html(job.get("description")),
            "url": job.get("url") or "",
            "apply_url": job.get("apply_url") or job.get("url") or "",
            "location": location,
            "remote": True,
            "tags": tags_txt,
            "salary_min": salary_min,
            "salary_max": salary_max,
            "currency": "USD" if (salary_min or salary_max) else None,
            "posted_at": _parse_iso(job.get("date")) or _parse_epoch(job.get("epoch")),
        })
    return out


# --------------------------------------------------------------------------- #
# WeWorkRemotely — public RSS feed
# --------------------------------------------------------------------------- #

def collect_weworkremotely() -> list[dict]:
    import email.utils
    import xml.etree.ElementTree as ET

    try:
        raw = _text("https://weworkremotely.com/remote-jobs.rss")
        root = ET.fromstring(raw)
    except Exception as exc:  # noqa: BLE001
        logger.warning("JobBot: WeWorkRemotely failed: %s", exc)
        return []

    out: list[dict] = []
    for item in root.findall(".//item"):
        def field(name: str) -> str:
            el = item.find(name)
            return (el.text or "").strip() if el is not None and el.text else ""

        title = field("title")
        if not title:
            continue
        company = ""
        if ":" in title:
            head, tail = title.split(":", 1)
            if len(head) <= 60:
                company, title = head.strip(), tail.strip()
        region = field("region") or "Remote"
        posted_at = None
        if field("pubDate"):
            try:
                posted_at = _naive(email.utils.parsedate_to_datetime(field("pubDate")))
            except Exception:  # noqa: BLE001
                posted_at = None
        out.append({
            "source": "weworkremotely",
            "source_key": f"wwr:{field('guid') or field('link') or title}",
            "source_label": "WeWorkRemotely",
            "company": company,
            "title": title,
            "description": _strip_html(field("description")),
            "url": field("link") or field("guid") or "",
            "apply_url": field("link") or field("guid") or "",
            "location": region,
            "remote": True,
            "tags": ", ".join(filter(None, [field("category"), field("type"), field("skills")])),
            "salary_min": None,
            "salary_max": None,
            "currency": None,
            "posted_at": posted_at,
        })
    return out


# --------------------------------------------------------------------------- #
# Arbeitnow — free European/remote job-board API
# --------------------------------------------------------------------------- #

def collect_arbeitnow() -> list[dict]:
    try:
        payload = _json("https://www.arbeitnow.com/api/job-board-api")
    except Exception as exc:  # noqa: BLE001
        logger.warning("JobBot: Arbeitnow failed: %s", exc)
        return []

    out: list[dict] = []
    for job in (payload or {}).get("data", []) or []:
        title = job.get("title") or ""
        if not title:
            continue
        location = job.get("location") or ""
        remote = bool(job.get("remote")) or "remote" in location.lower()
        tags = list(job.get("tags") or []) + list(job.get("job_types") or [])
        out.append({
            "source": "arbeitnow",
            "source_key": f"arbeitnow:{job.get('slug', '')}",
            "source_label": "Arbeitnow",
            "company": job.get("company_name") or "",
            "title": title,
            "description": _strip_html(job.get("description")),
            "url": job.get("url") or "",
            "apply_url": job.get("url") or "",
            "location": location or ("Remote" if remote else ""),
            "remote": remote,
            "tags": ", ".join(str(t) for t in tags if t),
            "salary_min": None,
            "salary_max": None,
            "currency": None,
            "posted_at": _parse_epoch(job.get("created_at")),
        })
    return out


# --------------------------------------------------------------------------- #
# Jobicy — free remote-job API
# --------------------------------------------------------------------------- #

def collect_jobicy() -> list[dict]:
    try:
        payload = _json("https://jobicy.com/api/v2/remote-jobs?count=50")
    except Exception as exc:  # noqa: BLE001
        logger.warning("JobBot: Jobicy failed: %s", exc)
        return []

    # Jobicy returns {"jobs": [...]} on success.
    jobs = (payload or {}).get("jobs", []) if isinstance(payload, dict) else []
    out: list[dict] = []
    for job in jobs or []:
        title = job.get("jobTitle") or ""
        if not title:
            continue
        company = job.get("companyName") or ""
        salary_min = _parse_money(job.get("annualSalaryMin"))
        salary_max = _parse_money(job.get("annualSalaryMax"))
        out.append({
            "source": "jobicy",
            "source_key": f"jobicy:{job.get('id', '')}",
            "source_label": "Jobicy",
            "company": company,
            "title": title,
            "description": _strip_html(
                job.get("jobDescription") or job.get("jobExcerpt")
            ),
            "url": job.get("url") or "",
            "apply_url": job.get("url") or "",
            "location": job.get("jobGeo") or "Remote",
            "remote": True,
            "tags": ", ".join(
                str(t) for t in [
                    job.get("jobIndustry"),
                    job.get("jobType"),
                    job.get("jobLevel"),
                ] if t
            ),
            "salary_min": salary_min,
            "salary_max": salary_max,
            "currency": job.get("salaryCurrency") or ("USD" if salary_min else None),
            "posted_at": _parse_iso(job.get("pubDate")),
        })
    return out


# --------------------------------------------------------------------------- #
# Orchestration
# --------------------------------------------------------------------------- #

COLLECTORS = (
    ("remotive", collect_remotive),
    ("remoteok", collect_remoteok),
    ("weworkremotely", collect_weworkremotely),
    ("arbeitnow", collect_arbeitnow),
    ("jobicy", collect_jobicy),
)


def collect_all() -> tuple[list[dict], list[str]]:
    """Run every collector. A failing source never stops the rest."""
    jobs: list[dict] = []
    errors: list[str] = []
    for name, collector in COLLECTORS:
        try:
            jobs.extend(collector())
        except Exception as exc:  # noqa: BLE001
            logger.exception("JobBot: %s collection failed", name)
            errors.append(f"{name}: {exc}")
        time.sleep(0.4)
    return jobs, errors
