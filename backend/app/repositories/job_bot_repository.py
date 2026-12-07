from datetime import date, datetime, time
from typing import Optional

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.job_bot import JobApplication, JobBotSettings
from app.core.timezone import utcnow_aware

_SETTINGS_ID = 1

_ACTIVE_STATUSES = ("sent", "applied", "interview", "offer")


class JobBotSettingsRepository:
    """Data-access layer for the single-row Job Bot configuration."""

    def __init__(self, db: Session):
        self.db = db

    def get(self) -> Optional[JobBotSettings]:
        return (
            self.db.query(JobBotSettings)
            .filter(JobBotSettings.id == _SETTINGS_ID)
            .first()
        )

    def get_or_create(self) -> JobBotSettings:
        settings = self.get()
        if not settings:
            settings = JobBotSettings(id=_SETTINGS_ID)
            self.db.add(settings)
            self.db.commit()
            self.db.refresh(settings)
        return settings

    def update(self, fields: dict) -> JobBotSettings:
        settings = self.get_or_create()
        for key, value in fields.items():
            if key in ("id", "last_run_at", "last_run_result"):
                continue
            if hasattr(settings, key):
                setattr(settings, key, value)
        self.db.commit()
        self.db.refresh(settings)
        return settings

    def set_run_result(self, result: str) -> None:
        settings = self.get_or_create()
        settings.last_run_at = utcnow_aware()
        settings.last_run_result = result[:4000]
        self.db.commit()


class JobApplicationRepository:
    """Data-access layer for discovered vacancies and application state."""

    def __init__(self, db: Session):
        self.db = db

    def get_by_source_key(self, source_key: str) -> Optional[JobApplication]:
        return (
            self.db.query(JobApplication)
            .filter(JobApplication.source_key == source_key)
            .first()
        )

    def get(self, application_id: int) -> Optional[JobApplication]:
        return (
            self.db.query(JobApplication)
            .filter(JobApplication.id == application_id)
            .first()
        )

    def create(self, **fields) -> JobApplication:
        app = JobApplication(**fields)
        self.db.add(app)
        self.db.commit()
        self.db.refresh(app)
        return app

    def update(self, application_id: int, fields: dict) -> Optional[JobApplication]:
        app = self.get(application_id)
        if not app:
            return None
        for key, value in fields.items():
            if key in ("id", "source_key", "source") or not hasattr(app, key):
                continue
            setattr(app, key, value)
        self.db.commit()
        self.db.refresh(app)
        return app

    def delete(self, application_id: int) -> bool:
        app = self.get(application_id)
        if not app:
            return False
        self.db.delete(app)
        self.db.commit()
        return True

    def list(
        self,
        status: Optional[str] = None,
        q: Optional[str] = None,
        page: int = 1,
        page_size: int = 100,
    ) -> list[JobApplication]:
        query = self.db.query(JobApplication)
        if status and status != "all":
            query = query.filter(JobApplication.status == status)
        if q:
            needle = f"%{q}%"
            query = query.filter(
                (JobApplication.title.ilike(needle))
                | (JobApplication.company.ilike(needle))
                | (JobApplication.location.ilike(needle))
            )
        query = query.order_by(
            JobApplication.score.desc(), JobApplication.id.desc()
        )
        return query.offset((page - 1) * page_size).limit(page_size).all()

    def count(self, status: Optional[str] = None, q: Optional[str] = None) -> int:
        query = self.db.query(JobApplication)
        if status and status != "all":
            query = query.filter(JobApplication.status == status)
        if q:
            needle = f"%{q}%"
            query = query.filter(
                (JobApplication.title.ilike(needle))
                | (JobApplication.company.ilike(needle))
                | (JobApplication.location.ilike(needle))
            )
        return query.count()

    def queued(self, limit: int = 10) -> list[JobApplication]:
        return (
            self.db.query(JobApplication)
            .filter(JobApplication.status == "queued")
            .order_by(JobApplication.score.desc(), JobApplication.id.asc())
            .limit(limit)
            .all()
        )

    def agent_running(self) -> list[JobApplication]:
        return (
            self.db.query(JobApplication)
            .filter(JobApplication.status.in_(("agent_queued", "agent_running")))
            .order_by(JobApplication.id.asc())
            .all()
        )

    def count_sent_today(self, day: date) -> int:
        start = datetime.combine(day, time.min)
        return (
            self.db.query(func.count(JobApplication.id))
            .filter(
                JobApplication.status.in_(("sent", "applied", "interview", "offer")),
                JobApplication.applied_at >= start,
            )
            .scalar()
            or 0
        )

    def due_for_follow_up(self, cutoff: datetime) -> list[JobApplication]:
        return (
            self.db.query(JobApplication)
            .filter(
                JobApplication.status.in_(_ACTIVE_STATUSES),
                JobApplication.applied_at.isnot(None),
                JobApplication.applied_at <= cutoff,
                JobApplication.follow_up_at.is_(None),
            )
            .order_by(JobApplication.applied_at.asc())
            .all()
        )

    def stats(self) -> dict:
        rows = (
            self.db.query(JobApplication.status, func.count(JobApplication.id))
            .group_by(JobApplication.status)
            .all()
        )
        counts = {status: count for status, count in rows}
        total = sum(counts.values())
        sent = sum(counts.get(s, 0) for s in ("sent", "applied", "interview", "offer"))
        interviews = counts.get("interview", 0) + counts.get("offer", 0)
        return {
            "total": total,
            "filtered": counts.get("filtered", 0),
            "queued": counts.get("queued", 0),
            "ready": counts.get("ready", 0),
            "agent_running": counts.get("agent_queued", 0) + counts.get("agent_running", 0),
            "sent": counts.get("sent", 0),
            "applied": counts.get("applied", 0),
            "interview": counts.get("interview", 0),
            "offer": counts.get("offer", 0),
            "rejected": counts.get("rejected", 0),
            "skipped": counts.get("skipped", 0),
            "failed": counts.get("failed", 0),
            "response_rate": round((interviews / sent) * 100) if sent else 0,
        }

    def apply_email_candidates(self) -> dict[int, str]:
        return {
            row.id: row.apply_email
            for row in self.db.query(JobApplication)
            .filter(JobApplication.apply_email.isnot(None))
            .all()
        }
