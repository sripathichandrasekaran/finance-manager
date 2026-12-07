from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class JobBotSettingsUpdate(BaseModel):
    enabled: Optional[bool] = None
    mode: Optional[str] = Field(default=None, pattern="^(review|auto)$")
    run_interval_minutes: Optional[int] = Field(default=None, ge=5, le=1440)
    daily_limit: Optional[int] = Field(default=None, ge=0, le=100)
    max_per_run: Optional[int] = Field(default=None, ge=1, le=25)
    min_score: Optional[int] = Field(default=None, ge=0, le=100)
    follow_up_days: Optional[int] = Field(default=None, ge=1, le=60)

    target_titles: Optional[str] = None
    keywords: Optional[str] = None
    exclude_keywords: Optional[str] = None
    locations: Optional[str] = None
    remote_only: Optional[bool] = None
    min_salary: Optional[float] = Field(default=None, ge=0)
    currency: Optional[str] = None

    full_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    years_experience: Optional[int] = Field(default=None, ge=0, le=60)
    skills: Optional[str] = None
    summary: Optional[str] = None
    portfolio_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    resume_path: Optional[str] = None
    resume_filename: Optional[str] = None
    resume_url: Optional[str] = None
    clear_resume: Optional[bool] = None
    email_subject: Optional[str] = None

    auto_send_email: Optional[bool] = None
    agent_enabled: Optional[bool] = None
    agent_auto_submit: Optional[bool] = None
    agent_headless: Optional[bool] = None
    agent_browser: Optional[str] = Field(
        default=None, pattern="^(msedge|chrome|chromium)$"
    )
    agent_profile_dir: Optional[str] = None
    agent_timeout_seconds: Optional[int] = Field(default=None, ge=30, le=900)


class JobBotSettingsRead(BaseModel):
    id: int = 1
    enabled: bool = False
    mode: str = "review"
    run_interval_minutes: int = 60
    daily_limit: int = 10
    max_per_run: int = 3
    min_score: int = 45
    follow_up_days: int = 5

    target_titles: Optional[str] = None
    keywords: Optional[str] = None
    exclude_keywords: Optional[str] = None
    locations: Optional[str] = None
    remote_only: bool = True
    min_salary: float = 0
    currency: Optional[str] = "USD"

    full_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    years_experience: int = 0
    skills: Optional[str] = None
    summary: Optional[str] = None
    portfolio_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    resume_path: Optional[str] = None
    resume_filename: Optional[str] = None
    resume_url: Optional[str] = None
    email_subject: Optional[str] = None

    auto_send_email: bool = False
    agent_enabled: bool = False
    agent_auto_submit: bool = False
    agent_headless: bool = True
    agent_browser: str = "msedge"
    agent_profile_dir: Optional[str] = None
    agent_timeout_seconds: int = 120

    last_run_at: Optional[datetime] = None
    last_run_result: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class JobApplicationRead(BaseModel):
    id: int
    source: str
    source_label: Optional[str] = None
    company: Optional[str] = None
    title: str
    url: Optional[str] = None
    apply_url: Optional[str] = None
    apply_email: Optional[str] = None
    location: Optional[str] = None
    remote: bool = False
    description: Optional[str] = None
    tags: Optional[str] = None
    salary_min: Optional[float] = None
    salary_max: Optional[float] = None
    currency: Optional[str] = None
    posted_at: Optional[datetime] = None

    score: int = 0
    match_reason: Optional[str] = None
    status: str = "queued"

    cover_letter: Optional[str] = None
    recipient_email: Optional[str] = None
    via: Optional[str] = None
    applied_at: Optional[datetime] = None
    attempts: int = 0
    last_error: Optional[str] = None

    agent_run_id: Optional[str] = None
    agent_status: Optional[str] = None
    agent_stream_url: Optional[str] = None
    agent_screenshot: Optional[str] = None
    agent_result: Optional[str] = None

    follow_up_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class JobApplicationCreate(BaseModel):
    url: str = Field(min_length=4, max_length=700)
    title: Optional[str] = None
    company: Optional[str] = None
    location: Optional[str] = None
    description: Optional[str] = None
    apply_email: Optional[str] = None


class JobApplicationUpdate(BaseModel):
    status: Optional[str] = None
    notes: Optional[str] = None
    cover_letter: Optional[str] = None
    recipient_email: Optional[str] = None
    apply_email: Optional[str] = None


class ResumeUpload(BaseModel):
    filename: str = Field(min_length=1, max_length=200)
    content_base64: str = Field(min_length=1)


class JobBotRunRequest(BaseModel):
    discover: bool = True
    prepare: bool = True
    send: bool = True


class JobBotRunResult(BaseModel):
    added: int = 0
    matched: int = 0
    prepared: int = 0
    sent_email: int = 0
    started_agent: int = 0
    agent_updated: int = 0
    errors: list[str] = Field(default_factory=list)


class BrowserAgentStatus(BaseModel):
    available: bool = False
    browser: str = "msedge"
    error: str = ""
    detail: Optional[str] = None


class JobBotStats(BaseModel):
    total: int = 0
    filtered: int = 0
    queued: int = 0
    ready: int = 0
    agent_running: int = 0
    sent: int = 0
    applied: int = 0
    interview: int = 0
    offer: int = 0
    rejected: int = 0
    skipped: int = 0
    failed: int = 0
    response_rate: int = 0
    sent_today: int = 0
