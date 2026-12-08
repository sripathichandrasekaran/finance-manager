import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Avatar from "@mui/material/Avatar";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TablePagination from "@mui/material/TablePagination";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import TextField from "@mui/material/TextField";
import Alert from "@mui/material/Alert";
import LogoutIcon from "@mui/icons-material/Logout";
import DevicesIcon from "@mui/icons-material/Devices";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import EmptyState from "../components/EmptyState.jsx";
import PageHeader from "../components/PageHeader.jsx";
import SectionCard from "../components/SectionCard.jsx";
import DataCard from "../components/DataCard.jsx";
import TableSkeleton from "../components/TableSkeleton.jsx";
import { fetchSessions, revokeSession, revokeAllSessions } from "../store/slices/authSlice.js";
import { formatDateTime } from "../utils/timezone.js";
import api from "../services/api.js";

const PROFILE_FIELDS = [
  ["business_name", "Business name (shown as your brand on invoices)"],
  ["owner_name", "Your / owner name"],
  ["address", "Billing address (street, building, area)"],
  ["city", "City"],
  ["state", "State"],
  ["state_code", "State code (GST)"],
  ["pincode", "PIN"],
  ["gstin", "Your GSTIN (leave blank if not registered)"],
  ["phone", "Phone"],
  ["email", "Email"],
];

export default function AccountSettings() {
  const dispatch = useDispatch();
  const { username, authEnabled, sessions, sessionsTotal, loading } = useSelector((s) => s.auth);
  const [profile, setProfile] = useState({});
  const [profileLoading, setProfileLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [page, setPage] = useState(0);

  useEffect(() => {
    dispatch(fetchSessions(page + 1));
    api.get("/business-profile")
      .then(({ data }) => setProfile(data || {}))
      .catch(() => {})
      .finally(() => setProfileLoading(false));
  }, [dispatch, page]);

  useEffect(() => {
    if (!loading && sessions.length === 0 && sessionsTotal > 0) setPage(0);
  }, [sessions.length, sessionsTotal, loading]);

  const setField = (key) => (e) => setProfile((p) => ({ ...p, [key]: e.target.value }));
  const profileReady = Boolean(profile.business_name || profile.address || profile.gstin);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const payload = {};
      Object.entries(profile).forEach(([k, v]) => {
        const val = typeof v === "string" ? v.trim() : v;
        payload[k] = val === "" ? (PROFILE_FIELDS.some(([f]) => f === k) ? null : val) : val;
      });
      const { data } = await api.put("/business-profile", payload);
      setProfile(data || {});
      setSaved(true);
    } catch (err) {
      setSaved(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box>
      <PageHeader title="Account settings" description="Profile, active login sessions, and your invoice details" />

      <Card sx={{ mb: 2 }}>
        <CardContent sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Avatar
            sx={{
              width: 54,
              height: 54,
              fontSize: 22,
              fontWeight: 800,
              background: "var(--fm-gradient)",
              color: "var(--fm-on-primary)",
            }}
          >
            {(username || "A").charAt(0).toUpperCase()}
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontWeight: 750, fontSize: 18, letterSpacing: "-0.02em" }}>
              {username || "Admin"}
            </Typography>
            <Typography sx={{ color: "var(--fm-text-secondary)", fontSize: 13 }}>
              Single-user account · signed in
            </Typography>
          </Box>
          <Chip
            size="small"
            color={authEnabled ? "success" : "default"}
            label={authEnabled ? "Password protected" : "Auth disabled"}
          />
        </CardContent>
      </Card>

      <SectionCard
        title="Business & invoice details"
        sx={{ mb: 2 }}
        contentSx={{ p: { xs: "18px 20px", sm: "18px 20px" } }}
        action={profileReady ? <Chip size="small" color="success" label="Configured" /> : undefined}
      >
        <Typography sx={{ color: "var(--fm-text-secondary)", fontSize: 13, mb: 2.5, maxWidth: 720 }}>
          Your billing address, GSTIN and contact details. These appear as the “From” block on every
          invoice — nothing is shown if you leave it blank.
        </Typography>
        {profileLoading ? (
          <Typography sx={{ color: "var(--fm-text-secondary)", fontSize: 13 }}>Loading…</Typography>
        ) : (
          <Box component="form" onSubmit={saveProfile}>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
              {PROFILE_FIELDS.map(([key, label]) => (
                <TextField
                  key={key}
                  label={label}
                  fullWidth
                  multiline={key === "address"}
                  minRows={key === "address" ? 2 : undefined}
                  value={profile[key] ?? ""}
                  onChange={setField(key)}
                  inputProps={key === "state_code" ? { maxLength: 2 } : key === "pincode" ? { maxLength: 6 } : key === "gstin" ? { maxLength: 15 } : undefined}
                  sx={key === "address" ? { gridColumn: { sm: "1 / -1" } } : undefined}
                />
              ))}
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 2, mt: 2.5, flexWrap: "wrap" }}>
              <Button
                type="submit"
                variant="contained"
                startIcon={<SaveOutlinedIcon />}
                disabled={saving}
              >
                {saving ? "Saving…" : "Save business details"}
              </Button>
              {saved && <Alert severity="success" sx={{ py: 0, flex: 1, minWidth: 220 }}>Saved — will appear on new invoices.</Alert>}
            </Box>
          </Box>
        )}
      </SectionCard>

      <DataCard
        title="Login sessions"
        subtitle={sessionsTotal ? `${sessionsTotal} recorded` : undefined}
        action={
          <Button
            variant="outlined"
            color="error"
            size="small"
            startIcon={<LogoutIcon />}
            onClick={() => dispatch(revokeAllSessions())}
          >
            Log out everywhere
          </Button>
        }
      >
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>When</TableCell>
                <TableCell>Device / Browser</TableCell>
                <TableCell sx={{ display: { xs: "none", lg: "table-cell" } }}>IP address</TableCell>
                <TableCell sx={{ display: { xs: "none", lg: "table-cell" } }}>Expires</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && sessions.length === 0 ? (
                <TableSkeleton columns={6} rows={4} />
              ) : sessions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <EmptyState dense icon={<DevicesIcon />} title="No sessions recorded" subtitle="Your login sessions will appear here." />
                  </TableCell>
                </TableRow>
              ) : (
                sessions.map((s) => (
                  <TableRow key={s.id} hover>
                    <TableCell sx={{ whiteSpace: "nowrap", color: "var(--fm-text-secondary)", display: { xs: "none", md: "table-cell" } }}>{formatDateTime(s.created_at)}</TableCell>
                    <TableCell sx={{ maxWidth: { xs: 150, sm: 260 }, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {s.user_agent || "\u2014"}
                    </TableCell>
                    <TableCell sx={{ color: "var(--fm-text-secondary)", display: { xs: "none", lg: "table-cell" } }}>{s.ip_address || "\u2014"}</TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap", color: "var(--fm-text-secondary)", display: { xs: "none", lg: "table-cell" } }}>{formatDateTime(s.expires_at)}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        color={s.current ? "primary" : s.active ? "success" : "default"}
                        label={s.current ? "Current" : s.active ? "Active" : "Revoked"}
                      />
                    </TableCell>
                    <TableCell align="right">
                      {s.active && !s.current && (
                        <Tooltip title="Revoke session">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() =>
                              dispatch(revokeSession(s.id)).then(() => dispatch(fetchSessions(page + 1)))
                            }
                          >
                            <LogoutIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        {sessionsTotal > 50 && (
          <TablePagination
            component="div"
            count={sessionsTotal}
            page={page}
            onPageChange={(e, p) => setPage(p)}
            rowsPerPage={50}
            rowsPerPageOptions={[50]}
            onRowsPerPageChange={() => {}}
          />
        )}
      </DataCard>
    </Box>
  );
}
