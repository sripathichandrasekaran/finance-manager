# 💰 Personal Finance Manager

A single-user personal finance tracker — FastAPI + SQLAlchemy backend with a React + MUI v5 frontend. Tracks daily credits/debits, recurring subscriptions, AI-powered transaction parsing (Claude), and automatic reminders.

Built to match the ReplyPilot project standard (FastAPI + repositories/services, React + MUI + Redux Toolkit + axios).

## 🚀 Quick Start

### Prerequisites
- Python 3.14+ (`python`)
- Node.js 18+ (`npm`)

### 1. Backend (FastAPI)
```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
# or: source venv/bin/activate  (macOS/Linux)
pip install -r requirements.txt
copy .env.example .env         # then add your ANTHROPIC_API_KEY
uvicorn app.main:app --host 127.0.0.1 --port 8001
```
Runs on **http://localhost:8001** (health check at `/health`).

Tables are created automatically on startup (SQLite), and the 12 default categories are seeded.

### 2. Frontend (React + Vite)
```bash
cd client
npm install
npm run dev        # runs on http://localhost:5173
```

Open **http://localhost:5173** in your browser. The Vite dev server proxies `/api` → `http://localhost:8001`.

## ⚙️ AI Setup (Optional)
1. Get a **Claude API key** at [console.anthropic.com](https://console.anthropic.com)
2. Add it to `backend/.env`:
   ```
   ANTHROPIC_API_KEY=your-key-here
   ```
3. Restart the backend.

Without a key, AI features degrade gracefully (the AI page shows a setup notice), but basic transaction/subscription/reminder tracking still works.

## 🚀 Job Bot Setup (Optional)
The Job Bot works with no configuration beyond your profile and a target list:

1. Open **Job Bot → Profile** and fill in your name, email, skills and summary.
2. Set **Targeting** (job titles, keywords, locations, salary) and save.
3. Go to **Submission**:
   - **Email applications** — turn on "Allow email submissions" and add SMTP to
     the root `.env` (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, ...). The bot
     emails your letter with the resume attached to application addresses
     detected in the posting.
   - **Browser agent** — enable the built-in agent and pick Edge, Chrome or
     Chromium. It launches a real browser on this machine, fills ATS/career
     forms from your profile, uploads your resume and (optionally) submits.
     Review-first stays the default.
4. Keep the mode on **Review first** and press **Run now**, or flip the bot on
   to run it on its schedule.

Without SMTP or the browser agent the bot still collects, scores and writes
cover letters — it just waits for you to submit.

The browser agent needs Playwright (`pip install -r requirements.txt`, then
`python -m playwright install chromium`). The Edge and Chrome channels reuse
the browsers already installed on this machine.

## 🧭 Features

### 📊 Dashboard
- This month's balance, spent, received, and subscription total
- 14-day spending/income chart (Recharts)
- Spending breakdown by category (donut chart)
- Pending reminders and upcoming subscriptions

### 🏢 Companies (freelance clients)
- Manage the companies you freelance for (industry, contact, notes, active)
- Link transactions and subscriptions to a company
- See which client paid what

### 📈 Profit
- Per-company income, expenses, subscription cost, and profit for any month
- Overall profit = income − all expenses − subscription costs
- Income vs expenses bar chart per company

### 💸 Transactions
- Add credit (income) / debit (expense)
- 12 default categories (auto-seeded)
- Optionally link each transaction to a company/client
- AI auto-categorization indicator
- Delete transactions

### 🔁 Subscriptions
- Track recurring payments with billing cycles (daily, weekly, monthly, yearly)
- Optionally link each subscription to a company
- Pause/activate and delete
- Shows total monthly subscription cost

### 🤖 AI Assistant (Claude)
- **Natural language input**: "spent $45 on groceries yesterday" → auto-parses amount/type/category/date
- **Review-before-save**: AI result previews, then you approve to create the transaction

### 🔔 Reminders
- Background scheduler (every 60 seconds) generates reminders for upcoming subscription payments and a daily summary
- Dismiss or delete reminders

### 🚀 Job Bot
- Scans free job feeds (Remotive, RemoteOK, WeWorkRemotely, Arbeitnow, Jobicy) on a schedule
- Scores each vacancy against your saved roles, skills, location, salary and remote preferences
- Writes a tailored cover letter from your profile (Claude when configured, deterministic template otherwise)
- Applies through the safest available channel: email with resume attached, or the built-in Playwright browser agent (Edge/Chrome/Chromium)
- Review-first by default — nothing is submitted until you approve or opt into auto-apply
- Daily application cap, per-run cap, duplicate detection, status pipeline and automatic follow-up nudges
- Add any job link manually to draft and submit it through the same flow

## 🗂️ Project Structure

```
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, lifespan (create tables, seed, scheduler)
│   │   ├── core/config.py       # pydantic-settings (env, DB, AI)
│   │   ├── db/session.py        # SQLite engine + get_db
│   │   ├── models/              # Transaction, Category, Subscription, Reminder
│   │   ├── schemas/             # Pydantic request/response models
│   │   ├── repositories/        # DB access layer
│   │   ├── services/
│   │   │   ├── ai_service.py    # Claude integration (parse + insights)
│   │   │   └── scheduler_service.py  # 15-min reminder thread
│   │   └── api/routes/          # transactions, subscriptions, reminders, ai, dashboard
│   ├── requirements.txt
│   └── data/finance.db          # SQLite (created at runtime)
└── client/
    ├── src/
    │   ├── theme/tokens.js      # --fm-* design tokens (light/dark)
    │   ├── theme/theme.js       # MUI getTheme(mode)
    │   ├── store/               # Redux Toolkit slices
    │   ├── services/api.js      # axios instance
    │   ├── constants/navigation.js
    │   ├── components/          # Layout, StatCard
    │   └── pages/               # Dashboard, Transactions, Subscriptions, AIAssistant, Reminders
    └── vite.config.js
```

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/api/dashboard/stats` | Dashboard stats (balance, series, categories) |
| GET | `/api/transactions` | List transactions |
| POST | `/api/transactions` | Add transaction |
| DELETE | `/api/transactions/:id` | Delete transaction |
| GET | `/api/subscriptions` | List subscriptions |
| POST | `/api/subscriptions` | Add subscription |
| PATCH | `/api/subscriptions/:id` | Update subscription (pause/activate) |
| DELETE | `/api/subscriptions/:id` | Delete subscription |
| GET | `/api/companies` | List companies/clients |
| POST | `/api/companies` | Add company |
| PATCH | `/api/companies/:id` | Update company |
| DELETE | `/api/companies/:id` | Delete company |
| GET | `/api/companies/summary/profit` | Per-company profit summary |
| GET | `/api/reminders/all` | List reminders |
| GET | `/api/reminders` | Pending/due reminders |
| PATCH | `/api/reminders/:id/status` | Dismiss reminder |
| DELETE | `/api/reminders/:id` | Delete reminder |
| GET | `/api/ai/status` | AI configured status |
| POST | `/api/ai/parse-transaction` | AI: parse natural language → transaction |
| POST | `/api/ai/insights` | AI: spending insights |
| GET | `/api/job-bot/settings` | Job Bot configuration |
| PUT | `/api/job-bot/settings` | Update Job Bot configuration |
| POST | `/api/job-bot/resume` | Upload a resume (base64 JSON) |
| GET | `/api/job-bot/applications` | List discovered vacancies/applications |
| POST | `/api/job-bot/applications` | Add a job from a link |
| PATCH | `/api/job-bot/applications/:id` | Update status, letter or email |
| POST | `/api/job-bot/applications/:id/draft` | Write a tailored cover letter |
| POST | `/api/job-bot/applications/:id/send-email` | Email the application |
| POST | `/api/job-bot/applications/:id/apply` | Start a local browser-agent run |
| POST | `/api/job-bot/applications/:id/poll` | Get the latest agent run state |
| GET | `/api/job-bot/applications/:id/agent-screenshot` | Last agent screenshot |
| GET | `/api/job-bot/agent/status` | Check the Playwright browser is available |
| POST | `/api/job-bot/applications/:id/mark-applied` | Mark as applied manually |
| POST | `/api/job-bot/run` | Run one bot cycle now |
| GET | `/api/job-bot/stats` | Application pipeline stats |

## 📝 Notes
- Data is stored locally in `backend/data/finance.db` (SQLite)
- Tables auto-create + categories seed on startup; no Alembic migrations
- The scheduler runs every 60 seconds; each collector is throttled by its own interval
- Job Bot resumes are stored under `backend/data/resumes/`
- Job Bot agent screenshots are stored under `backend/data/agent_runs/<run-id>/`
- Frontend uses `--fm-*` CSS variables defined in `client/src/theme/tokens.js`
