from sqlalchemy import Boolean, Column, DateTime, Float, Integer, String, Text

from app.db.session import Base
from app.models.base import TimestampMixin


class JobBotSettings(Base, TimestampMixin):
    """Single-row configuration for the Job Bot.

    The bot is a scheduled job-hunting agent: it collects vacancies, scores
    them against this profile, writes a tailored cover letter and (when the
    right switches are on) submits the application by email or through the
    built-in Playwright browser agent. Everything is stored in one row (id=1)
    so it can be edited from the UI without env changes.
    """

    __tablename__ = "job_bot_settings"

    id = Column(Integer, primary_key=True)

    # --- Scheduling / safety ------------------------------------------------
    enabled = Column(Boolean, default=False, nullable=False)
    # "review" -> prepare every application and wait for approval.
    # "auto"   -> submit when a safe channel is enabled (email/browser agent).
    mode = Column(String(20), default="review", nullable=False)
    run_interval_minutes = Column(Integer, default=60, nullable=False)
    daily_limit = Column(Integer, default=10, nullable=False)
    max_per_run = Column(Integer, default=3, nullable=False)
    min_score = Column(Integer, default=45, nullable=False)
    follow_up_days = Column(Integer, default=5, nullable=False)

    # --- Job targeting ------------------------------------------------------
    target_titles = Column(
        Text,
        default="frontend developer, react developer, web developer, ui developer",
    )
    keywords = Column(
        Text,
        default="react, javascript, typescript, next.js, frontend, wordpress, web",
    )
    exclude_keywords = Column(Text, default="unpaid, commission only")
    locations = Column(Text, default="")
    remote_only = Column(Boolean, default=True, nullable=False)
    min_salary = Column(Float, default=0.0, nullable=False)
    currency = Column(String(10), default="USD")

    # --- Applicant profile --------------------------------------------------
    full_name = Column(String(120), default="")
    email = Column(String(160), default="")
    phone = Column(String(40), default="")
    location = Column(String(160), default="")
    years_experience = Column(Integer, default=0, nullable=False)
    skills = Column(Text, default="")
    summary = Column(Text, default="")
    portfolio_url = Column(String(300), default="")
    linkedin_url = Column(String(300), default="")
    github_url = Column(String(300), default="")
    resume_path = Column(String(500), default="")
    resume_filename = Column(String(200), default="")
    resume_url = Column(String(500), default="")
    email_subject = Column(String(300), default="Application for {title} at {company}")

    # --- Submission channels ------------------------------------------------
    auto_send_email = Column(Boolean, default=False, nullable=False)

    # Local browser agent (Playwright driving a real Chromium/Edge/Chrome).
    agent_enabled = Column(Boolean, default=False, nullable=False)
    agent_auto_submit = Column(Boolean, default=False, nullable=False)
    agent_headless = Column(Boolean, default=True, nullable=False)
    agent_browser = Column(String(20), default="msedge", nullable=False)
    agent_profile_dir = Column(String(500), default="")
    agent_timeout_seconds = Column(Integer, default=120, nullable=False)

    # --- Run bookkeeping ----------------------------------------------------
    last_run_at = Column(DateTime, nullable=True)
    last_run_result = Column(Text, nullable=True)


class JobApplication(Base, TimestampMixin):
    """One discovered vacancy and its application state.

    Statuses:
      filtered  - collected but did not match the current filters
      queued    - matched, waiting for a cover letter / submission
      ready     - cover letter ready, waiting for the user's review
      sent      - submitted by email or by the built-in browser agent
      applied   - marked as applied manually (user filled the form)
      interview - progressed to an interview
      offer     - offer received
      rejected  - rejected by the employer
      skipped   - user chose not to apply
      failed    - submission attempted and failed
      agent_queued / agent_running - the browser agent is working on it
    """

    __tablename__ = "job_applications"

    id = Column(Integer, primary_key=True)
    source = Column(String(40), nullable=False)
    source_key = Column(String(200), nullable=False, unique=True)
    source_label = Column(String(120), nullable=True)
    company = Column(String(200), nullable=True)
    title = Column(String(300), nullable=False)
    url = Column(String(700), nullable=True)
    apply_url = Column(String(700), nullable=True)
    apply_email = Column(String(200), nullable=True)
    location = Column(String(200), nullable=True)
    remote = Column(Boolean, default=False, nullable=False)
    description = Column(Text, nullable=True)
    tags = Column(String(500), nullable=True)
    salary_min = Column(Float, nullable=True)
    salary_max = Column(Float, nullable=True)
    currency = Column(String(10), nullable=True)
    posted_at = Column(DateTime, nullable=True)

    score = Column(Integer, default=0, nullable=False)
    match_reason = Column(Text, nullable=True)
    status = Column(String(20), default="queued", nullable=False)

    cover_letter = Column(Text, nullable=True)
    recipient_email = Column(String(200), nullable=True)
    via = Column(String(30), nullable=True)
    applied_at = Column(DateTime, nullable=True)
    attempts = Column(Integer, default=0, nullable=False)
    last_error = Column(Text, nullable=True)

    # Built-in browser-agent state
    agent_run_id = Column(String(80), nullable=True)
    agent_status = Column(String(30), nullable=True)
    agent_stream_url = Column(String(700), nullable=True)
    agent_screenshot = Column(String(700), nullable=True)
    agent_result = Column(Text, nullable=True)

    follow_up_at = Column(DateTime, nullable=True)
    notes = Column(Text, nullable=True)
