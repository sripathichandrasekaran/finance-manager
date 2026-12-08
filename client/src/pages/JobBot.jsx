import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Grid from "@mui/material/Grid";
import CircularProgress from "@mui/material/CircularProgress";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import Switch from "@mui/material/Switch";
import FormControlLabel from "@mui/material/FormControlLabel";
import Divider from "@mui/material/Divider";
import Menu from "@mui/material/Menu";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";
import RefreshIcon from "@mui/icons-material/Refresh";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import SendIcon from "@mui/icons-material/Send";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import AddLinkIcon from "@mui/icons-material/AddLink";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import EmptyState from "../components/EmptyState.jsx";
import PageHeader from "../components/PageHeader.jsx";
import StatCard from "../components/StatCard.jsx";
import SectionCard from "../components/SectionCard.jsx";
import FilterBar from "../components/FilterBar.jsx";
import DataCard from "../components/DataCard.jsx";
import api from "../services/api.js";
import {
  fetchJobBotSettings,
  updateJobBotSettings,
  uploadJobBotResume,
  fetchJobApplications,
  fetchJobBotStats,
  runJobBot,
  createJobApplication,
  draftJobApplication,
  updateJobApplication,
  markJobApplied,
  sendJobApplicationEmail,
  startJobAgent,
  pollJobApplication,
  deleteJobApplication,
} from "../store/slices/jobBotSlice.js";

const STATUSES = [
  "filtered", "queued", "ready", "agent_queued", "agent_running",
  "sent", "applied", "interview", "offer", "rejected", "skipped", "failed",
];

const STATUS_LABELS = {
  filtered: "Filtered out",
  queued: "Queued",
  ready: "Ready to review",
  agent_queued: "Agent queued",
  agent_running: "Agent applying",
  sent: "Submitted",
  applied: "Applied",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
  skipped: "Skipped",
  failed: "Failed",
};

const STATUS_COLORS = {
  filtered: "default",
  queued: "info",
  ready: "warning",
  agent_queued: "info",
  agent_running: "info",
  sent: "success",
  applied: "success",
  interview: "secondary",
  offer: "success",
  rejected: "error",
  skipped: "default",
  failed: "error",
};

function scoreColor(score) {
  if (score >= 70) return "success";
  if (score >= 45) return "warning";
  return "default";
}

function timeAgo(iso) {
  if (!iso) return "\u2014";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "\u2014";
  const mins = Math.max(0, Math.floor((Date.now() - d.getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString();
}

function salaryLabel(app) {
  const lo = app?.salary_min ?? null;
  const hi = app?.salary_max ?? null;
  if (lo == null && hi == null) return "\u2014";
  const cur = app?.currency || "";
  const fmt = (v) => Number(v).toLocaleString();
  if (lo != null && hi != null && lo !== hi) return `${fmt(lo)}\u2013${fmt(hi)} ${cur}`.trim();
  return `${fmt(hi ?? lo)} ${cur}`.trim();
}

function copyText(text) {
  try {
    navigator.clipboard.writeText(text || "");
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text || "";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }
}

function num(value, fallback) {
  if (value === "" || value === null || value === undefined) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseAgentResult(raw) {
  if (!raw) return null;
  if (typeof raw === "object") return raw;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

const emptySettings = {
  enabled: false,
  mode: "review",
  run_interval_minutes: 60,
  daily_limit: 10,
  max_per_run: 3,
  min_score: 45,
  follow_up_days: 5,
  target_titles: "",
  keywords: "",
  exclude_keywords: "",
  locations: "",
  remote_only: true,
  min_salary: 0,
  currency: "USD",
  full_name: "",
  email: "",
  phone: "",
  location: "",
  years_experience: 0,
  skills: "",
  summary: "",
  portfolio_url: "",
  linkedin_url: "",
  github_url: "",
  resume_filename: "",
  resume_path: "",
  email_subject: "Application for {title} at {company}",
  auto_send_email: false,
  agent_enabled: false,
  agent_auto_submit: false,
  agent_headless: true,
  agent_browser: "msedge",
  agent_profile_dir: "",
  agent_timeout_seconds: 120,
  last_run_at: null,
  last_run_result: null,
};

function Field({ label, value, onChange, ...rest }) {
  return (
    <TextField
      size="small"
      fullWidth
      label={label}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      {...rest}
    />
  );
}

export default function JobBot() {
  const dispatch = useDispatch();
  const {
    settings, items, total, stats, loading, running, draftingId, saving,
  } = useSelector((s) => s.jobBot);

  const [form, setForm] = useState(null);
  const [settingsTab, setSettingsTab] = useState(0);
  const [browserCheck, setBrowserCheck] = useState(null);
  const [checkingBrowser, setCheckingBrowser] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [detail, setDetail] = useState(null);
  const [letter, setLetter] = useState("");
  const [recipient, setRecipient] = useState("");
  const [snack, setSnack] = useState(null);
  const [savingResume, setSavingResume] = useState(false);
  const [applyMenu, setApplyMenu] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addForm, setAddForm] = useState({ url: "", title: "", company: "", apply_email: "", description: "" });
  const fileRef = useRef(null);

  const s = form || settings || emptySettings;
  const set = (key, value) => setForm((prev) => ({ ...(prev || settings || emptySettings), [key]: value }));
  const toast = (severity, message) => setSnack({ severity, message });
  const errorText = (value, fallback) => (typeof value === "string" ? value : fallback);

  useEffect(() => {
    dispatch(fetchJobBotSettings());
    dispatch(fetchJobBotStats());
  }, [dispatch]);

  useEffect(() => {
    if (settings && form === null) setForm(settings);
  }, [settings, form]);

  const reload = (extra = {}) => {
    dispatch(fetchJobApplications({
      status: statusFilter,
      q: query || undefined,
      page: page + 1,
      page_size: rowsPerPage,
      ...extra,
    }));
    dispatch(fetchJobBotStats());
  };

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, query, page, rowsPerPage]);

  const visibleRows = items;

  const saveSettings = async (extra = {}) => {
    const payload = {
      enabled: s.enabled,
      mode: s.mode,
      run_interval_minutes: num(s.run_interval_minutes, 60),
      daily_limit: num(s.daily_limit, 10),
      max_per_run: num(s.max_per_run, 3),
      min_score: num(s.min_score, 45),
      follow_up_days: num(s.follow_up_days, 5),
      target_titles: s.target_titles || "",
      keywords: s.keywords || "",
      exclude_keywords: s.exclude_keywords || "",
      locations: s.locations || "",
      remote_only: Boolean(s.remote_only),
      min_salary: num(s.min_salary, 0),
      currency: s.currency || "USD",
      full_name: s.full_name || "",
      email: s.email || "",
      phone: s.phone || "",
      location: s.location || "",
      years_experience: num(s.years_experience, 0),
      skills: s.skills || "",
      summary: s.summary || "",
      portfolio_url: s.portfolio_url || "",
      linkedin_url: s.linkedin_url || "",
      github_url: s.github_url || "",
      resume_url: s.resume_url || "",
      email_subject: s.email_subject || "",
      auto_send_email: Boolean(s.auto_send_email),
      agent_enabled: Boolean(s.agent_enabled),
      agent_auto_submit: Boolean(s.agent_auto_submit),
      agent_headless: Boolean(s.agent_headless),
      agent_browser: s.agent_browser || "msedge",
      agent_profile_dir: s.agent_profile_dir || "",
      agent_timeout_seconds: num(s.agent_timeout_seconds, 120),
      ...extra,
    };

    const result = await dispatch(updateJobBotSettings(payload)).unwrap().catch((e) => e);
    if (result && result.id) {
      setForm(result);
      toast("success", "Job Bot settings saved.");
    } else {
      toast("error", errorText(result, "Could not save settings."));
    }
  };

  const toggleEnabled = async (enabled) => {
    set("enabled", enabled);
    await saveSettings({ enabled });
    if (enabled) toast("success", "Job Bot is on \u2014 it will run on its schedule.");
  };

  const checkBrowser = async () => {
    setCheckingBrowser(true);
    try {
      const { data } = await api.get("/job-bot/agent/status");
      setBrowserCheck(data);
      toast(
        data.available ? "success" : "error",
        data.available
          ? `${data.browser} is ready for browser applications.`
          : data.error || "The browser agent is not available."
      );
    } catch (e) {
      setBrowserCheck({ available: false, browser: s.agent_browser, error: "Could not check the browser." });
      toast("error", "Could not check the browser agent.");
    } finally {
      setCheckingBrowser(false);
    }
  };

  const doRun = async () => {
    const result = await dispatch(runJobBot({ discover: true, prepare: true, send: true }))
      .unwrap()
      .catch((e) => e);
    if (result && result.added !== undefined) {
      const errs = result.errors?.length ? ` (${result.errors.length} warning${result.errors.length === 1 ? "" : "s"})` : "";
      toast(
        "success",
        `Run complete \u2014 ${result.added} collected, ${result.matched} matched, ${result.prepared} prepared, ${result.sent_email} emailed, ${result.started_agent} browser runs${errs}.`
      );
      dispatch(fetchJobBotSettings());
      reload();
    } else {
      toast("error", errorText(result, "Job Bot run failed."));
    }
  };

  const uploadResume = async (file) => {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      toast("error", "Resume must be smaller than 8 MB.");
      return;
    }
    setSavingResume(true);
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    }).catch(() => null);
    setSavingResume(false);
    if (!base64) {
      toast("error", "Could not read that file.");
      return;
    }
    const result = await dispatch(uploadJobBotResume({ filename: file.name, content_base64: base64 }))
      .unwrap()
      .catch((e) => e);
    if (result && result.id) {
      setForm(result);
      toast("success", `Resume saved: ${result.resume_filename}`);
    } else {
      toast("error", errorText(result, "Resume upload failed."));
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const openDetail = (app) => {
    setDetail(app);
    setLetter(app.cover_letter || "");
    setRecipient(app.recipient_email || app.apply_email || "");
  };

  const syncDetail = (next) => {
    if (next && detail && next.id === detail.id) {
      setDetail(next);
      setLetter(next.cover_letter || "");
      setRecipient(next.recipient_email || next.apply_email || "");
    }
  };

  useEffect(() => {
    if (!detail || !["agent_queued", "agent_running"].includes(detail.status)) {
      return undefined;
    }
    const timer = setInterval(async () => {
      const next = await dispatch(pollJobApplication(detail.id)).unwrap().catch(() => null);
      if (next && next.id) {
        setDetail(next);
        setLetter(next.cover_letter || "");
        setRecipient(next.recipient_email || next.apply_email || "");
      }
    }, 4000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail?.id, detail?.status, dispatch]);

  const viewScreenshot = async () => {
    if (!detail?.id) return;
    try {
      const response = await api.get(
        `/job-bot/applications/${detail.id}/agent-screenshot`,
        { responseType: "blob" }
      );
      const url = URL.createObjectURL(response.data);
      window.open(url, "_blank", "noopener");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) {
      toast("error", "No screenshot is available for this run yet.");
    }
  };

  const doDraft = async (app, force = false) => {
    const result = await dispatch(draftJobApplication({ id: app.id, force })).unwrap().catch((e) => e);
    if (result && result.id) {
      syncDetail(result);
      toast("success", "Cover letter ready.");
    } else {
      toast("error", errorText(result, "Could not write a cover letter."));
    }
  };

  const saveLetter = async () => {
    const result = await dispatch(updateJobApplication({
      id: detail.id,
      cover_letter: letter,
      recipient_email: recipient || undefined,
      apply_email: recipient || undefined,
    })).unwrap().catch((e) => e);
    if (result && result.id) {
      syncDetail(result);
      toast("success", "Cover letter saved.");
    } else {
      toast("error", errorText(result, "Could not save the cover letter."));
    }
  };

  const doSendEmail = async () => {
    if (!recipient.trim()) {
      toast("error", "Add the employer's application email first.");
      return;
    }
    if (!window.confirm(`Send this application to ${recipient}?`)) return;
    const saved = await dispatch(updateJobApplication({
      id: detail.id,
      cover_letter: letter,
      recipient_email: recipient,
      apply_email: recipient,
    })).unwrap().catch((e) => e);
    if (!saved || !saved.id) {
      toast("error", errorText(saved, "Could not save the application first."));
      return;
    }
    const result = await dispatch(sendJobApplicationEmail(detail.id)).unwrap().catch((e) => e);
    if (result && result.id) {
      syncDetail(result);
      reload();
      toast("success", `Application emailed to ${recipient}.`);
    } else {
      toast("error", errorText(result, "Email send failed."));
    }
  };

  const doAgent = async (autoSubmit) => {
    setApplyMenu(null);
    if (autoSubmit && !window.confirm("The agent will submit the form without your review. Continue?")) {
      return;
    }
    if (letter.trim() && letter !== (detail.cover_letter || "")) {
      const saved = await dispatch(updateJobApplication({
        id: detail.id,
        cover_letter: letter,
        recipient_email: recipient || undefined,
      })).unwrap().catch((e) => e);
      if (!saved || !saved.id) {
        toast("error", errorText(saved, "Could not save the cover letter first."));
        return;
      }
      syncDetail(saved);
    } else if (!detail.cover_letter && !letter.trim()) {
      await doDraft(detail);
    }
    const result = await dispatch(startJobAgent({ id: detail.id, autoSubmit }))
      .unwrap()
      .catch((e) => e);
    if (result && result.id) {
      syncDetail(result);
      reload();
      toast("success", autoSubmit ? "Browser agent started \u2014 it will submit when done." : "Browser agent started \u2014 it will stop at the review step.");
    } else {
      toast("error", errorText(result, "Could not start the browser agent."));
    }
  };

  const doMarkApplied = async () => {
    const result = await dispatch(markJobApplied(detail.id)).unwrap().catch((e) => e);
    if (result && result.id) {
      syncDetail(result);
      reload();
      toast("success", "Marked as applied.");
    } else {
      toast("error", errorText(result, "Could not mark as applied."));
    }
  };

  const doPoll = async () => {
    const result = await dispatch(pollJobApplication(detail.id)).unwrap().catch((e) => e);
    if (result && result.id) {
      syncDetail(result);
      reload();
      toast("info", `Agent status: ${result.agent_status || result.status}.`);
    } else {
      toast("error", errorText(result, "Could not refresh the run."));
    }
  };

  const changeStatus = async (app, status) => {
    const result = await dispatch(updateJobApplication({ id: app.id, status })).unwrap().catch((e) => e);
    if (result && result.id) {
      syncDetail(result);
      reload();
    } else {
      toast("error", errorText(result, "Status update failed."));
    }
  };

  const remove = async (app) => {
    if (!window.confirm(`Delete "${app.title}"?`)) return;
    await dispatch(deleteJobApplication(app.id));
    if (detail?.id === app.id) setDetail(null);
    reload();
  };

  const openJob = (app) => {
    const url = app?.apply_url || app?.url;
    if (url) window.open(url, "_blank", "noopener");
  };

  const addJob = async () => {
    if (!addForm.url.trim()) {
      toast("error", "Paste the job link first.");
      return;
    }
    setAdding(true);
    const result = await dispatch(createJobApplication(addForm)).unwrap().catch((e) => e);
    setAdding(false);
    if (result && result.id) {
      setAddOpen(false);
      setAddForm({ url: "", title: "", company: "", apply_email: "", description: "" });
      setStatusFilter("all");
      setPage(0);
      reload({ status: "all", page: 1 });
      openDetail(result);
      toast("success", "Job added \u2014 write the cover letter or send it to the browser agent.");
    } else {
      toast("error", errorText(result, "Could not add that job."));
    }
  };

  const dirty = form && settings && JSON.stringify(form) !== JSON.stringify(settings);

  return (
    <Box>
      <PageHeader
        title="Job Bot"
        description="Finds matching vacancies on a schedule, writes a tailored cover letter, and applies by email or with a browser agent"
        actions={
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
            <FormControlLabel
              sx={{ mr: 1 }}
              control={<Switch checked={Boolean(s.enabled)} onChange={(e) => toggleEnabled(e.target.checked)} />}
              label={<Typography sx={{ fontSize: 13, fontWeight: 600 }}>{s.enabled ? "Bot on" : "Bot off"}</Typography>}
            />
            <Button
              variant="contained"
              startIcon={running ? <CircularProgress size={16} color="inherit" /> : <RocketLaunchIcon />}
              onClick={doRun}
              disabled={running}
            >
              {running ? "Running\u2026" : "Run now"}
            </Button>
          </Box>
        }
      />

      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        <Grid item xs={6} sm={3}>
          <StatCard
            title="Ready to review"
            value={(stats.queued || 0) + (stats.ready || 0)}
            currency={false}
            color="var(--fm-primary)"
            icon={<RocketLaunchIcon />}
            loading={loading}
          />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatCard
            title="Submitted"
            value={(stats.sent || 0) + (stats.applied || 0)}
            currency={false}
            color="var(--fm-success)"
            icon={<CheckCircleIcon />}
            loading={loading}
            sub={`${stats.sent_today || 0} today`}
          />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatCard
            title="Interviews / offers"
            value={(stats.interview || 0) + (stats.offer || 0)}
            currency={false}
            color="var(--fm-success)"
            icon={<EmojiEventsIcon />}
            loading={loading}
            sub={`${stats.response_rate || 0}% response`}
          />
        </Grid>
        <Grid item xs={6} sm={3}>
          <StatCard
            title="Vacancies tracked"
            value={stats.total || 0}
            currency={false}
            icon={<SmartToyIcon />}
            loading={loading}
            sub={`${stats.filtered || 0} filtered out`}
          />
        </Grid>
      </Grid>

      {settings?.last_run_at && (
        <Alert severity={s.last_run_result?.includes("0 matched") ? "info" : "success"} sx={{ mb: 2 }}>
          Last run {timeAgo(settings.last_run_at)} {"\u2014"} {settings.last_run_result || "no summary"}
        </Alert>
      )}

      <SectionCard
        title="Bot settings"
        action={
          <Button size="small" variant="contained" onClick={() => saveSettings()} disabled={saving || !dirty}>
            {saving ? "Saving…" : "Save settings"}
          </Button>
        }
        sx={{ mb: 2 }}
      >
        <Typography sx={{ fontSize: 12, color: "var(--fm-text-secondary)", mt: -0.5, mb: 1.5 }}>
          Review-first by default. Nothing is submitted until a safe channel is enabled.
        </Typography>

        <Tabs
          value={settingsTab}
          onChange={(_, value) => setSettingsTab(value)}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          sx={{ borderBottom: "1px solid var(--fm-card-border)" }}
        >
          <Tab label="Behavior" />
          <Tab label="Targeting" />
          <Tab label="Profile" />
          <Tab label="Submission" />
        </Tabs>

        <Box sx={{ pt: 2 }}>
            {settingsTab === 0 && (
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    select
                    size="small"
                    fullWidth
                    label="Mode"
                    value={s.mode || "review"}
                    onChange={(e) => set("mode", e.target.value)}
                    helperText={s.mode === "auto" ? "Auto-submits via enabled channels" : "Prepares everything for approval"}
                  >
                    <MenuItem value="review">Review first</MenuItem>
                    <MenuItem value="auto">Auto-apply</MenuItem>
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Field label="Run every (minutes)" type="number" value={s.run_interval_minutes} onChange={(v) => set("run_interval_minutes", v)} />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Field label="Daily application limit" type="number" value={s.daily_limit} onChange={(v) => set("daily_limit", v)} />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Field label="Max per run" type="number" value={s.max_per_run} onChange={(v) => set("max_per_run", v)} />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Field label="Minimum match score" type="number" value={s.min_score} onChange={(v) => set("min_score", v)} />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Field label="Follow up after (days)" type="number" value={s.follow_up_days} onChange={(v) => set("follow_up_days", v)} />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <FormControlLabel
                    control={<Switch checked={Boolean(s.remote_only)} onChange={(e) => set("remote_only", e.target.checked)} />}
                    label={<Typography sx={{ fontSize: 13 }}>Remote roles only</Typography>}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <FormControlLabel
                    control={<Switch checked={Boolean(s.enabled)} onChange={(e) => set("enabled", e.target.checked)} />}
                    label={<Typography sx={{ fontSize: 13 }}>Run on schedule</Typography>}
                  />
                </Grid>
              </Grid>
            )}

            {settingsTab === 1 && (
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Field
                    label="Target job titles (comma separated)"
                    value={s.target_titles}
                    onChange={(v) => set("target_titles", v)}
                    multiline
                    minRows={2}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <Field
                    label="Keywords / skills (comma separated)"
                    value={s.keywords}
                    onChange={(v) => set("keywords", v)}
                    multiline
                    minRows={2}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <Field
                    label="Exclude keywords"
                    value={s.exclude_keywords}
                    onChange={(v) => set("exclude_keywords", v)}
                    multiline
                    minRows={2}
                    helperText="Any match drops the vacancy (e.g. unpaid, commission only)"
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <Field
                    label="Preferred locations"
                    value={s.locations}
                    onChange={(v) => set("locations", v)}
                    helperText="Leave blank for anywhere. Comma separated."
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Field label="Minimum salary" type="number" value={s.min_salary} onChange={(v) => set("min_salary", v)} />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Field label="Currency" value={s.currency} onChange={(v) => set("currency", v)} />
                </Grid>
              </Grid>
            )}

            {settingsTab === 2 && (
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={4}>
                  <Field label="Full name" value={s.full_name} onChange={(v) => set("full_name", v)} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <Field label="Email" value={s.email} onChange={(v) => set("email", v)} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <Field label="Phone" value={s.phone} onChange={(v) => set("phone", v)} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <Field label="Location" value={s.location} onChange={(v) => set("location", v)} />
                </Grid>
                <Grid item xs={12} sm={6} md={2}>
                  <Field label="Years experience" type="number" value={s.years_experience} onChange={(v) => set("years_experience", v)} />
                </Grid>
                <Grid item xs={12} sm={6} md={6}>
                  <Field label="Skills" value={s.skills} onChange={(v) => set("skills", v)} helperText="e.g. React, TypeScript, Node.js" />
                </Grid>
                <Grid item xs={12}>
                  <Field
                    label="Professional summary"
                    value={s.summary}
                    onChange={(v) => set("summary", v)}
                    multiline
                    minRows={3}
                    helperText="Used in the cover letter. Keep it honest and specific."
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <Field label="Portfolio URL" value={s.portfolio_url} onChange={(v) => set("portfolio_url", v)} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <Field label="LinkedIn URL" value={s.linkedin_url} onChange={(v) => set("linkedin_url", v)} />
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <Field label="GitHub URL" value={s.github_url} onChange={(v) => set("github_url", v)} />
                </Grid>
                <Grid item xs={12}>
                  <Divider sx={{ mb: 1.5 }} />
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".pdf,.doc,.docx"
                      hidden
                      onChange={(e) => uploadResume(e.target.files?.[0])}
                    />
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={savingResume ? <CircularProgress size={14} color="inherit" /> : <UploadFileIcon />}
                      onClick={() => fileRef.current?.click()}
                      disabled={savingResume}
                    >
                      {s.resume_filename ? "Replace resume" : "Upload resume"}
                    </Button>
                    {s.resume_filename ? (
                      <>
                        <Chip size="small" color="success" variant="outlined" label={s.resume_filename} />
                        <Button size="small" color="error" onClick={() => saveSettings({ clear_resume: true })}>
                          Remove
                        </Button>
                      </>
                    ) : (
                      <Typography sx={{ fontSize: 12, color: "var(--fm-text-secondary)" }}>
                        PDF or Word, up to 8 MB. Attached to email applications.
                      </Typography>
                    )}
                  </Box>
                </Grid>
              </Grid>
            )}

            {settingsTab === 3 && (
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Card variant="outlined" sx={{ height: "100%" }}>
                    <CardContent>
                      <Typography sx={{ fontWeight: 700, fontSize: 14, mb: 0.5 }}>Email applications</Typography>
                      <Typography sx={{ fontSize: 12, color: "var(--fm-text-secondary)", mb: 1.5 }}>
                        The bot scans postings for a real application address and emails your letter plus resume.
                        Requires SMTP in the app's .env.
                      </Typography>
                      <FormControlLabel
                        control={<Switch checked={Boolean(s.auto_send_email)} onChange={(e) => set("auto_send_email", e.target.checked)} />}
                        label={<Typography sx={{ fontSize: 13 }}>Allow email submissions</Typography>}
                      />
                      <Field
                        label="Email subject"
                        value={s.email_subject}
                        onChange={(v) => set("email_subject", v)}
                        helperText="Placeholders: {title}, {company}, {name}"
                        sx={{ mt: 1 }}
                      />
                    </CardContent>
                  </Card>
                </Grid>

                <Grid item xs={12} md={6}>
                  <Card variant="outlined" sx={{ height: "100%" }}>
                    <CardContent>
                      <Typography sx={{ fontWeight: 700, fontSize: 14, mb: 0.5 }}>Browser agent (local Playwright)</Typography>
                      <Typography sx={{ fontSize: 12, color: "var(--fm-text-secondary)", mb: 1.5 }}>
                        Launches a real Edge/Chrome window on this machine, fills ATS and career-site forms from your
                        profile, uploads your resume and optionally submits. Review-first by default.
                      </Typography>
                      <FormControlLabel
                        control={<Switch checked={Boolean(s.agent_enabled)} onChange={(e) => set("agent_enabled", e.target.checked)} />}
                        label={<Typography sx={{ fontSize: 13 }}>Enable browser agent</Typography>}
                      />
                      <Grid container spacing={1.5} sx={{ mt: 0.5 }}>
                        <Grid item xs={12} sm={6}>
                          <TextField
                            select
                            size="small"
                            fullWidth
                            label="Browser"
                            value={s.agent_browser || "msedge"}
                            onChange={(e) => set("agent_browser", e.target.value)}
                          >
                            <MenuItem value="msedge">Microsoft Edge</MenuItem>
                            <MenuItem value="chrome">Google Chrome</MenuItem>
                            <MenuItem value="chromium">Chromium (Playwright build)</MenuItem>
                          </TextField>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <Field
                            label="Page timeout (seconds)"
                            type="number"
                            value={s.agent_timeout_seconds}
                            onChange={(v) => set("agent_timeout_seconds", v)}
                          />
                        </Grid>
                        <Grid item xs={12}>
                          <Field
                            label="Persistent profile folder (optional)"
                            value={s.agent_profile_dir}
                            onChange={(v) => set("agent_profile_dir", v)}
                            placeholder="C:\\Users\\you\\AppData\\Local\\JobBotProfile"
                            helperText="Keeps you signed in to career sites between runs."
                          />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <FormControlLabel
                            control={<Switch checked={Boolean(s.agent_headless)} onChange={(e) => set("agent_headless", e.target.checked)} />}
                            label={<Typography sx={{ fontSize: 13 }}>Run without showing the window</Typography>}
                          />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <FormControlLabel
                            control={<Switch checked={Boolean(s.agent_auto_submit)} onChange={(e) => set("agent_auto_submit", e.target.checked)} />}
                            label={<Typography sx={{ fontSize: 13 }}>May submit without review</Typography>}
                          />
                        </Grid>
                        <Grid item xs={12}>
                          <Box sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={checkBrowser}
                              disabled={checkingBrowser}
                              startIcon={checkingBrowser ? <CircularProgress size={14} color="inherit" /> : <SmartToyIcon />}
                            >
                              Check browser
                            </Button>
                            {browserCheck && (
                              <Typography
                                sx={{
                                  fontSize: 12,
                                  color: browserCheck.available ? "var(--fm-success)" : "var(--fm-danger)",
                                }}
                              >
                                {browserCheck.available ? `${browserCheck.browser} is ready.` : browserCheck.error}
                              </Typography>
                            )}
                          </Box>
                          {browserCheck?.detail && (
                            <Typography sx={{ fontSize: 11, color: "var(--fm-text-secondary)", mt: 0.5, wordBreak: "break-word" }}>
                              {browserCheck.detail}
                            </Typography>
                          )}
                        </Grid>
                      </Grid>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            )}
          </Box>
      </SectionCard>

      <FilterBar
        label="Filter"
        onClear={
          statusFilter !== "all" || query
            ? () => {
                setStatusFilter("all");
                setQuery("");
                setPage(0);
              }
            : undefined
        }
        action={
          <>
            <Button size="small" startIcon={<AddLinkIcon />} onClick={() => setAddOpen(true)}>
              Add job link
            </Button>
            <Button size="small" startIcon={<RefreshIcon />} onClick={() => reload()} disabled={loading}>
              Refresh
            </Button>
          </>
        }
      >
        <TextField
          select
          size="small"
          label="Status"
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
          sx={{ minWidth: 170 }}
        >
          <MenuItem value="all">All vacancies</MenuItem>
          {STATUSES.map((status) => (
            <MenuItem key={status} value={status}>{STATUS_LABELS[status]}</MenuItem>
          ))}
        </TextField>
        <TextField
          size="small"
          placeholder="Search role, company, location…"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setPage(0); }}
          InputProps={{
            startAdornment: <SearchIcon fontSize="small" sx={{ mr: 0.5, color: "var(--fm-text-faint)" }} />,
          }}
          sx={{ minWidth: 240, flex: { xs: "1 1 100%", sm: "0 1 auto" } }}
        />
      </FilterBar>

      <DataCard
        title="Vacancies"
        subtitle={total ? `${total} result${total === 1 ? "" : "s"}` : undefined}
      >
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Role</TableCell>
                  <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>Source</TableCell>
                  <TableCell>Score</TableCell>
                  <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>Salary</TableCell>
                  <TableCell sx={{ display: { xs: "none", lg: "table-cell" } }}>Posted</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {visibleRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7}>
                      <EmptyState
                        icon={<RocketLaunchIcon />}
                        title={loading ? "Loading vacancies\u2026" : "No vacancies here yet"}
                        subtitle={
                          loading
                            ? "Reading your applications\u2026"
                            : "Turn the bot on or hit Run now. It scans free job feeds, scores matches against your profile, and prepares applications for you."
                        }
                      />
                    </TableCell>
                  </TableRow>
                ) : (
                  visibleRows.map((app) => (
                    <TableRow key={app.id} hover sx={{ cursor: "pointer" }} onClick={() => openDetail(app)}>
                      <TableCell sx={{ maxWidth: 380 }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                          <Typography
                            sx={{
                              fontWeight: app.status === "ready" ? 700 : 500,
                              fontSize: "13px",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {app.title}
                          </Typography>
                          {(app.apply_url || app.url) && (
                            <OpenInNewIcon
                              onClick={(e) => { e.stopPropagation(); openJob(app); }}
                              sx={{ fontSize: 14, color: "var(--fm-text-faint)", cursor: "pointer" }}
                            />
                          )}
                        </Box>
                        <Typography sx={{ fontSize: 11, color: "var(--fm-text-secondary)", mt: 0.25 }}>
                          {[app.company, app.location].filter(Boolean).join(" \u00b7 ") || "\u2014"}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>
                        <Chip size="small" variant="outlined" label={app.source_label || app.source} />
                      </TableCell>
                      <TableCell>
                        <Chip size="small" color={scoreColor(app.score)} label={app.score} />
                      </TableCell>
                      <TableCell sx={{ display: { xs: "none", sm: "table-cell" }, fontSize: 12, whiteSpace: "nowrap", color: "var(--fm-text-secondary)" }}>{salaryLabel(app)}</TableCell>
                      <TableCell sx={{ display: { xs: "none", lg: "table-cell" }, fontSize: 12, whiteSpace: "nowrap", color: "var(--fm-text-secondary)" }}>{timeAgo(app.posted_at)}</TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <TextField
                          select
                          size="small"
                          value={app.status}
                          onChange={(e) => changeStatus(app, e.target.value)}
                          sx={{ minWidth: 132 }}
                        >
                          {STATUSES.map((status) => (
                            <MenuItem key={status} value={status}>{STATUS_LABELS[status]}</MenuItem>
                          ))}
                        </TextField>
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: "nowrap" }} onClick={(e) => e.stopPropagation()}>
                        <Tooltip title="Write / refresh cover letter">
                          <span>
                            <IconButton size="small" onClick={() => doDraft(app)} disabled={draftingId === app.id}>
                              {draftingId === app.id ? <CircularProgress size={16} /> : <AutoAwesomeIcon fontSize="small" />}
                            </IconButton>
                          </span>
                        </Tooltip>
                        <Tooltip title="Copy letter and open job">
                          <IconButton size="small" onClick={() => { copyText(app.cover_letter || ""); openJob(app); }}>
                            <ContentCopyIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton size="small" color="error" onClick={() => remove(app)}>
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>

          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "flex-end", px: 2.5, py: 1.5, gap: 2 }}>
            <Typography className="fm-micro" sx={{ color: "var(--fm-text-soft)" }}>
              {total} result{total === 1 ? "" : "s"}
            </Typography>
            <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
              <Button size="small" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Prev</Button>
              <Typography sx={{ fontSize: 12, color: "var(--fm-text-secondary)" }}>Page {page + 1}</Typography>
              <Button size="small" disabled={(page + 1) * rowsPerPage >= total} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </Box>
          </Box>
      </DataCard>

      <Dialog open={Boolean(detail)} onClose={() => setDetail(null)} maxWidth="md" fullWidth PaperProps={{ sx: { maxHeight: "90vh" } }}>
        <DialogTitle sx={{ pr: 7 }}>
          <Typography sx={{ fontWeight: 700, fontSize: 16, lineHeight: 1.35 }}>{detail?.title}</Typography>
          <Box sx={{ display: "flex", gap: 1, mt: 1, flexWrap: "wrap", alignItems: "center" }}>
            <Chip size="small" variant="outlined" label={detail?.source_label || detail?.source} />
            <Chip size="small" color={scoreColor(detail?.score || 0)} label={`Score ${detail?.score ?? 0}`} />
            <Chip size="small" color={STATUS_COLORS[detail?.status] || "default"} label={STATUS_LABELS[detail?.status] || detail?.status} />
            <Typography sx={{ fontSize: 11, color: "var(--fm-text-secondary)" }}>
              {[detail?.company, detail?.location, timeAgo(detail?.posted_at)].filter(Boolean).join(" \u00b7 ")}
            </Typography>
          </Box>
          <IconButton
            size="small"
            onClick={() => setDetail(null)}
            sx={{ position: "absolute", top: 8, right: 8 }}
            aria-label="Close"
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {detail?.match_reason && (
              <Typography sx={{ fontSize: 13, color: "var(--fm-text-secondary)" }}>
                <b>Why it matched:</b> {detail.match_reason}
              </Typography>
            )}

            {detail?.agent_run_id && (
              <Alert severity={detail.status === "failed" ? "error" : "info"}>
                Browser agent: <b>{detail.agent_status || detail.status}</b>
                {detail.last_error ? ` \u2014 ${detail.last_error}` : ""}
                <Box sx={{ mt: 0.75, display: "flex", gap: 1, flexWrap: "wrap" }}>
                  <Button size="small" onClick={doPoll}>Refresh run</Button>
                  {detail.agent_screenshot && (
                    <Button size="small" onClick={viewScreenshot}>View screenshot</Button>
                  )}
                </Box>
                {(() => {
                  const run = parseAgentResult(detail.agent_result);
                  if (!run) return null;
                  return (
                    <Box sx={{ mt: 1, fontSize: 12, color: "var(--fm-text-secondary)" }}>
                      {run.confirmation && <div><b>Site said:</b> {run.confirmation}</div>}
                      {run.fields_filled?.length > 0 && <div><b>Filled:</b> {run.fields_filled.join(", ")}</div>}
                      {run.questions_unanswered?.length > 0 && (
                        <div><b>Needs you:</b> {run.questions_unanswered.join(", ")}</div>
                      )}
                      {run.resume_attached && <div>Resume attached.</div>}
                    </Box>
                  );
                })()}
              </Alert>
            )}

            <Box>
              <Typography sx={{ fontWeight: 600, fontSize: 13, mb: 0.5 }}>Job description</Typography>
              <Typography
                sx={{
                  fontSize: 13,
                  lineHeight: 1.6,
                  whiteSpace: "pre-wrap",
                  maxHeight: 200,
                  overflowY: "auto",
                  bgcolor: "var(--fm-bg-soft)",
                  borderRadius: "var(--fm-radius-md)",
                  p: 1.75,
                }}
              >
                {detail?.description || "No description available."}
              </Typography>
            </Box>

            <Box>
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 0.5 }}>
                <Typography sx={{ fontWeight: 600, fontSize: 13 }}>Cover letter</Typography>
                <Box sx={{ display: "flex", gap: 1 }}>
                  <Button
                    size="small"
                    startIcon={draftingId === detail?.id ? <CircularProgress size={14} color="inherit" /> : <AutoAwesomeIcon />}
                    onClick={() => doDraft(detail, Boolean(detail?.cover_letter))}
                    disabled={draftingId === detail?.id}
                  >
                    {detail?.cover_letter ? "Regenerate" : "Write with AI"}
                  </Button>
                  <Button size="small" startIcon={<ContentCopyIcon />} onClick={() => { copyText(letter); toast("success", "Cover letter copied."); }}>
                    Copy
                  </Button>
                </Box>
              </Box>
              <TextField
                multiline
                minRows={6}
                fullWidth
                value={letter}
                onChange={(e) => setLetter(e.target.value)}
                sx={{
                  "& .MuiInputBase-root": { alignItems: "flex-start", minHeight: 120 },
                  "& textarea": { p: "12px 14px", maxHeight: 320, overflowY: "auto", boxSizing: "border-box" },
                }}
              />
              <Grid container spacing={1.5} sx={{ mt: 0.5 }}>
                <Grid item xs={12} sm={7}>
                  <Field
                    label="Send to email"
                    value={recipient}
                    onChange={setRecipient}
                    helperText={detail?.apply_email ? "Detected from the posting \u2014 edit if needed" : "No application email was detected; add one to email this"}
                  />
                </Grid>
                <Grid item xs={12} sm={5} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <Button size="small" onClick={saveLetter} disabled={!letter.trim()}>
                    Save letter
                  </Button>
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={<SendIcon />}
                    onClick={doSendEmail}
                    disabled={!recipient.trim() || !letter.trim()}
                  >
                    Email application
                  </Button>
                </Grid>
              </Grid>
            </Box>

            {detail?.last_error && !detail?.agent_run_id && (
              <Alert severity="error">{detail.last_error}</Alert>
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, flexWrap: "wrap", gap: 0.5 }}>
          <Button
            size="small"
            variant="contained"
            color="secondary"
            startIcon={<SmartToyIcon />}
            onClick={(e) => setApplyMenu(e.currentTarget)}
            disabled={!settings?.agent_enabled}
          >
            Browser agent
          </Button>
          <Menu anchorEl={applyMenu} open={Boolean(applyMenu)} onClose={() => setApplyMenu(null)}>
            <MenuItem onClick={() => doAgent(false)}>Fill form, stop before submit</MenuItem>
            <MenuItem onClick={() => doAgent(true)}>Fill and submit</MenuItem>
          </Menu>
          <Button size="small" variant="contained" color="success" startIcon={<CheckCircleIcon />} onClick={doMarkApplied}>
            Mark applied
          </Button>
          <Box sx={{ flex: 1 }} />
          {(detail?.apply_url || detail?.url) && (
            <Button size="small" endIcon={<OpenInNewIcon />} onClick={() => openJob(detail)}>
              Open job
            </Button>
          )}
          {detail?.status === "interview" ? (
            <Button size="small" color="success" startIcon={<EmojiEventsIcon />} onClick={() => changeStatus(detail, "offer")}>
              Got offer
            </Button>
          ) : (
            <Button size="small" onClick={() => changeStatus(detail, "interview")}>Interview</Button>
          )}
          <Button size="small" color="error" onClick={() => changeStatus(detail, "rejected")}>Rejected</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={addOpen} onClose={() => setAddOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add a job link</DialogTitle>
        <DialogContent dividers>
          <Typography sx={{ fontSize: 12, color: "var(--fm-text-secondary)", mb: 2 }}>
            Paste any vacancy URL. The bot writes a cover letter from your profile and the browser
            agent can fill the application form on that page.
          </Typography>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
            <Box sx={{ gridColumn: { sm: "1 / -1" } }}>
              <Field
                label="Job URL"
                value={addForm.url}
                onChange={(v) => setAddForm({ ...addForm, url: v })}
                placeholder="https://company.com/careers/frontend-developer"
                autoFocus
              />
            </Box>
            <Field label="Job title (optional)" value={addForm.title} onChange={(v) => setAddForm({ ...addForm, title: v })} />
            <Field label="Company (optional)" value={addForm.company} onChange={(v) => setAddForm({ ...addForm, company: v })} />
            <Box sx={{ gridColumn: { sm: "1 / -1" } }}>
              <Field
                label="Application email (optional)"
                value={addForm.apply_email}
                onChange={(v) => setAddForm({ ...addForm, apply_email: v })}
                helperText="Add this if you want the bot to email the application instead of filling a form"
              />
            </Box>
            <Box sx={{ gridColumn: { sm: "1 / -1" } }}>
              <Field
                label="Job description (optional)"
                value={addForm.description}
                onChange={(v) => setAddForm({ ...addForm, description: v })}
                multiline
                minRows={4}
                helperText="Paste the posting text so the cover letter can be more specific"
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={addJob} disabled={adding}>
            {adding ? "Adding…" : "Add job"}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={Boolean(snack)}
        autoHideDuration={5000}
        onClose={() => setSnack(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity={snack?.severity || "info"} onClose={() => setSnack(null)} variant="filled">
          {snack?.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
