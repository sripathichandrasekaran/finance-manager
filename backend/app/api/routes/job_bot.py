"""Job Bot API — settings, discovered vacancies, drafting and submission."""

from __future__ import annotations

import base64
import binascii
import re
import uuid
from pathlib import Path
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.pagination import set_pagination_headers
from app.core.timezone import utcnow_aware
from app.db.session import get_db
from app.models.job_bot import JobApplication
from app.repositories.job_bot_repository import (
    JobApplicationRepository,
    JobBotSettingsRepository,
)
from app.schemas.job_bot import (
    BrowserAgentStatus,
    JobApplicationCreate,
    JobApplicationRead,
    JobApplicationUpdate,
    JobBotRunRequest,
    JobBotRunResult,
    JobBotSettingsRead,
    JobBotSettingsUpdate,
    JobBotStats,
    ResumeUpload,
)
from app.services.job_bot import browser_agent
from app.services.job_bot import service as bot

router = APIRouter()

VALID_STATUSES = {
    "filtered", "queued", "ready", "sent", "applied", "interview", "offer",
    "rejected", "skipped", "failed", "agent_queued", "agent_running",
}

_RESUME_DIR = Path(__file__).resolve().parents[3] / "data" / "resumes"
_MAX_RESUME_BYTES = 8 * 1024 * 1024


def _settings_read(settings) -> JobBotSettingsRead:
    return JobBotSettingsRead.model_validate(settings)


def _to_read(app: JobApplication) -> JobApplicationRead:
    return JobApplicationRead.model_validate(app)


@router.get("/settings", response_model=JobBotSettingsRead)
def get_settings(db: Session = Depends(get_db)):
    return _settings_read(JobBotSettingsRepository(db).get_or_create())


@router.put("/settings", response_model=JobBotSettingsRead)
def update_settings(payload: JobBotSettingsUpdate, db: Session = Depends(get_db)):
    fields = payload.model_dump(exclude_unset=True)
    settings = bot.update_settings(db, fields)
    return _settings_read(settings)


@router.post("/resume", response_model=JobBotSettingsRead)
def upload_resume(payload: ResumeUpload, db: Session = Depends(get_db)):
    """Store a resume sent as base64 JSON (no multipart dependency needed)."""
    raw = payload.content_base64
    if "," in raw and raw.strip().lower().startswith("data:"):
        raw = raw.split(",", 1)[1]
    try:
        content = base64.b64decode(raw, validate=True)
    except (binascii.Error, ValueError):
        raise HTTPException(422, "Could not decode the resume file.")

    if not content:
        raise HTTPException(422, "The resume file is empty.")
    if len(content) > _MAX_RESUME_BYTES:
        raise HTTPException(413, "Resume is larger than 8 MB.")

    safe_name = re.sub(r"[^A-Za-z0-9._-]+", "_", payload.filename).strip("._") or "resume.pdf"
    if not Path(safe_name).suffix:
        safe_name += ".pdf"
    _RESUME_DIR.mkdir(parents=True, exist_ok=True)
    target = _RESUME_DIR / safe_name
    target.write_bytes(content)

    settings = bot.update_settings(db, {
        "resume_path": str(target),
        "resume_filename": safe_name,
    })
    return _settings_read(settings)


@router.get("/stats", response_model=JobBotStats)
def stats(db: Session = Depends(get_db)):
    return bot.stats(db)


@router.get("/agent/status", response_model=BrowserAgentStatus)
def agent_status(db: Session = Depends(get_db)):
    """Check that Playwright can launch the configured browser."""
    settings = JobBotSettingsRepository(db).get_or_create()
    return browser_agent.check_availability(settings.agent_browser or "msedge")


@router.get("/applications", response_model=list[JobApplicationRead])
def list_applications(
    status: str | None = Query(None),
    q: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(100, ge=1, le=500),
    response: Response = None,
    db: Session = Depends(get_db),
):
    repo = JobApplicationRepository(db)
    rows = repo.list(status=status, q=q, page=page, page_size=page_size)
    total = repo.count(status=status, q=q)
    set_pagination_headers(response, total, page, page_size)
    return [_to_read(row) for row in rows]


@router.post("/applications", response_model=JobApplicationRead, status_code=201)
def create_application(payload: JobApplicationCreate, db: Session = Depends(get_db)):
    """Add a vacancy manually from a job link (the browser-agent flow)."""
    url = payload.url.strip()
    if not url.lower().startswith(("http://", "https://")):
        url = "https://" + url
    parsed = urlparse(url)
    if not parsed.netloc:
        raise HTTPException(422, "Enter a valid job URL.")

    slug = parsed.path.rstrip("/").split("/")[-1]
    title = (payload.title or "").strip()
    if not title:
        title = slug.replace("-", " ").replace("_", " ").strip().title() or parsed.netloc
    location = (payload.location or "").strip()
    remote = "remote" in f"{location} {url}".lower()

    app = JobApplicationRepository(db).create(
        source="manual",
        source_key=f"manual:{uuid.uuid4().hex}",
        source_label="Added manually",
        company=(payload.company or "").strip() or None,
        title=title[:300],
        url=url,
        apply_url=url,
        apply_email=(payload.apply_email or "").strip() or None,
        recipient_email=(payload.apply_email or "").strip() or None,
        location=location or None,
        remote=remote,
        description=(payload.description or "").strip() or None,
        score=100,
        match_reason="Added manually from a job link.",
        status="queued",
    )
    return _to_read(app)


@router.post("/run", response_model=JobBotRunResult)
def run_now(payload: JobBotRunRequest | None = None):
    """Trigger one full cycle: discover → match → draft → submit."""
    options = payload or JobBotRunRequest()
    from app.db.session import SessionLocal

    db = SessionLocal()
    try:
        return bot.run_bot(
            db,
            discover=options.discover,
            prepare=options.prepare,
            send=options.send,
        )
    finally:
        db.close()


@router.get("/applications/{application_id}", response_model=JobApplicationRead)
def get_application(application_id: int, db: Session = Depends(get_db)):
    app = JobApplicationRepository(db).get(application_id)
    if not app:
        raise HTTPException(404, "Application not found")
    return _to_read(app)


@router.patch("/applications/{application_id}", response_model=JobApplicationRead)
def update_application(
    application_id: int,
    payload: JobApplicationUpdate,
    db: Session = Depends(get_db),
):
    fields = payload.model_dump(exclude_unset=True)
    if "status" in fields and fields["status"] not in VALID_STATUSES:
        raise HTTPException(422, f"Invalid status '{fields['status']}'.")
    app = JobApplicationRepository(db).update(application_id, fields)
    if not app:
        raise HTTPException(404, "Application not found")
    return _to_read(app)


@router.delete("/applications/{application_id}")
def delete_application(application_id: int, db: Session = Depends(get_db)):
    if not JobApplicationRepository(db).delete(application_id):
        raise HTTPException(404, "Application not found")
    return {"success": True}


@router.post("/applications/{application_id}/draft", response_model=JobApplicationRead)
def generate_draft(
    application_id: int,
    force: bool = Query(False),
    db: Session = Depends(get_db),
):
    repo = JobApplicationRepository(db)
    app = repo.get(application_id)
    if not app:
        raise HTTPException(404, "Application not found")
    settings = bot.get_settings(db)
    bot.draft_cover_letter(db, app, settings, force=force)
    return _to_read(repo.get(application_id))


@router.post("/applications/{application_id}/send-email", response_model=JobApplicationRead)
def send_email(application_id: int, db: Session = Depends(get_db)):
    repo = JobApplicationRepository(db)
    app = repo.get(application_id)
    if not app:
        raise HTTPException(404, "Application not found")
    settings = bot.get_settings(db)
    ok, error = bot.send_email_application(db, app, settings)
    if not ok:
        raise HTTPException(400, error)
    return _to_read(repo.get(application_id))


@router.post("/applications/{application_id}/apply", response_model=JobApplicationRead)
def apply_with_agent(
    application_id: int,
    auto_submit: bool = Query(False),
    db: Session = Depends(get_db),
):
    """Start the local browser agent to fill (and optionally submit) the form."""
    repo = JobApplicationRepository(db)
    app = repo.get(application_id)
    if not app:
        raise HTTPException(404, "Application not found")
    settings = bot.get_settings(db)
    if not app.cover_letter:
        bot.draft_cover_letter(db, app, settings)
    ok, error = bot.start_browser_application(
        db, app, settings, auto_submit=auto_submit
    )
    if not ok:
        raise HTTPException(400, error)
    return _to_read(repo.get(application_id))


@router.post("/applications/{application_id}/mark-applied", response_model=JobApplicationRead)
def mark_applied(application_id: int, db: Session = Depends(get_db)):
    repo = JobApplicationRepository(db)
    app = repo.get(application_id)
    if not app:
        raise HTTPException(404, "Application not found")
    app = repo.update(application_id, {
        "status": "applied",
        "applied_at": utcnow_aware(),
        "follow_up_at": None,
        "via": "manual",
    })
    return _to_read(app)


@router.post("/applications/{application_id}/poll", response_model=JobApplicationRead)
def poll_application(application_id: int, db: Session = Depends(get_db)):
    """Return the latest local run state (the agent writes progress directly)."""
    repo = JobApplicationRepository(db)
    app = repo.get(application_id)
    if not app:
        raise HTTPException(404, "Application not found")
    settings = bot.get_settings(db)
    if app.agent_run_id:
        bot.refresh_agent_runs(db, settings)
    return _to_read(repo.get(application_id))


@router.get("/applications/{application_id}/agent-screenshot")
def agent_screenshot(application_id: int, db: Session = Depends(get_db)):
    """Serve the last screenshot captured by the browser agent."""
    app = JobApplicationRepository(db).get(application_id)
    if not app or not app.agent_screenshot:
        raise HTTPException(404, "No screenshot for this run")
    path = Path(app.agent_screenshot)
    if not path.is_file():
        raise HTTPException(404, "Screenshot file is missing")
    return FileResponse(path, media_type="image/png", filename=path.name)
