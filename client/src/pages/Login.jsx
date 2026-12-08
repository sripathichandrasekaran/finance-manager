import React from "react";
import { useDispatch, useSelector } from "react-redux";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import LockIcon from "@mui/icons-material/Lock";
import { login } from "../store/slices/authSlice.js";

function BrandMark({ size = 34 }) {
  return (
    <Box
      sx={{
        width: size,
        height: size,
        borderRadius: "11px",
        display: "grid",
        placeItems: "center",
        color: "var(--fm-on-primary)",
        background: "var(--fm-gradient)",
        flexShrink: 0,
        boxShadow: "0 8px 22px rgba(124,147,255,0.28)",
      }}
    >
      <svg width={size * 0.53} height={size * 0.53} viewBox="0 0 24 24" fill="none">
        <rect x="3" y="14" width="4" height="7" rx="1.5" fill="currentColor" opacity="0.55" />
        <rect x="10" y="9" width="4" height="12" rx="1.5" fill="currentColor" opacity="0.78" />
        <rect x="17" y="3" width="4" height="18" rx="1.5" fill="currentColor" />
        <path d="M4.5 13L11.5 8L17.5 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.4" />
      </svg>
    </Box>
  );
}

function Wordmark({ onDark = false }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
      <BrandMark />
      <Box>
        <Typography
          sx={{
            fontWeight: 800,
            fontSize: 15,
            lineHeight: 1.05,
            letterSpacing: "-0.03em",
            color: onDark ? "#F4F6FA" : "var(--fm-text-primary)",
          }}
        >
          Finance{" "}
          <Box component="span" className="fm-serif" sx={{ fontSize: 17 }}>
            Manager
          </Box>
          <Box component="span" sx={{ color: "var(--fm-accent-2)" }}>
            .
          </Box>
        </Typography>
        <Typography
          sx={{
            fontSize: "8.5px",
            fontWeight: 700,
            letterSpacing: "0.24em",
            color: onDark ? "rgba(233,236,243,0.4)" : "var(--fm-text-soft)",
            textTransform: "uppercase",
            mt: 0.4,
          }}
        >
          Money, in focus
        </Typography>
      </Box>
    </Box>
  );
}

export default function Login() {
  const dispatch = useDispatch();
  const { status, error } = useSelector((s) => s.auth);
  const [password, setPassword] = React.useState("");
  const busy = status === "loading";

  const submit = (e) => {
    e.preventDefault();
    dispatch(login({ password }));
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        p: { xs: 2, sm: 3 },
      }}
    >
      <Box
        sx={{
          width: "100%",
          maxWidth: 960,
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1.05fr 1fr" },
          border: "1px solid var(--fm-card-border)",
          borderRadius: "var(--fm-radius-xl)",
          overflow: "hidden",
          background: "var(--fm-surface)",
          boxShadow: "0 40px 100px var(--fm-shadow-soft)",
        }}
      >
        {/* Editorial panel */}
        <Box
          sx={{
            display: { xs: "none", md: "flex" },
            flexDirection: "column",
            justifyContent: "space-between",
            position: "relative",
            p: 4.5,
            minHeight: 520,
            background: "var(--fm-sidebar-bg)",
            overflow: "hidden",
            "&::before": {
              content: '""',
              position: "absolute",
              inset: 0,
              background:
                "radial-gradient(520px 300px at 10% 0%, rgba(124,147,255,0.22), transparent 60%), radial-gradient(420px 280px at 96% 100%, rgba(94,234,212,0.16), transparent 62%)",
              pointerEvents: "none",
            },
          }}
        >
          <Box sx={{ position: "relative" }}>
            <Wordmark onDark />
          </Box>

          <Box sx={{ position: "relative", py: 4 }}>
            <Typography
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                fontSize: "9.5px",
                fontWeight: 700,
                letterSpacing: "0.22em",
                textTransform: "uppercase",
                color: "rgba(233,236,243,0.5)",
                mb: 2.5,
                "&::before": {
                  content: '""',
                  width: 5,
                  height: 5,
                  borderRadius: "50%",
                  background: "var(--fm-accent-2)",
                },
              }}
            >
              Private workspace
            </Typography>
            <Typography
              sx={{
                fontWeight: 800,
                fontSize: "clamp(2.2rem, 3.6vw, 2.9rem)",
                lineHeight: 1.02,
                letterSpacing: "-0.045em",
                color: "#F4F6FA",
              }}
            >
              Every rupee,
              <br />
              <Box component="span" className="fm-serif" sx={{ color: "#E9ECF3" }}>
                in focus.
              </Box>
            </Typography>
            <Typography
              sx={{
                fontFamily: "var(--fm-font-serif)",
                fontStyle: "italic",
                fontSize: "16px",
                lineHeight: 1.55,
                color: "rgba(233,236,243,0.55)",
                mt: 2.5,
                maxWidth: 320,
              }}
            >
              Invoices, budgets, subscriptions and freelance work — one quiet
              place to see where the money actually goes.
            </Typography>
          </Box>

          <Box
            sx={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              gap: 1,
              pt: 2,
              borderTop: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            {["Invoices", "Budgets", "Freelancing"].map((label, i) => (
              <React.Fragment key={label}>
                {i > 0 && (
                  <Box sx={{ width: 3, height: 3, borderRadius: "50%", bgcolor: "rgba(255,255,255,0.2)" }} />
                )}
                <Typography
                  sx={{
                    fontSize: "9px",
                    fontWeight: 700,
                    letterSpacing: "0.16em",
                    textTransform: "uppercase",
                    color: "rgba(233,236,243,0.4)",
                  }}
                >
                  {label}
                </Typography>
              </React.Fragment>
            ))}
          </Box>
        </Box>

        {/* Form panel */}
        <Box
          component="form"
          onSubmit={submit}
          sx={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            px: { xs: 3, sm: 5 },
            py: { xs: 5, md: 6 },
          }}
        >
          <Box sx={{ display: { xs: "block", md: "none" }, mb: 4 }}>
            <Wordmark />
          </Box>

          <Typography
            sx={{
              fontSize: "9.5px",
              fontWeight: 700,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: "var(--fm-text-soft)",
              mb: 1.25,
            }}
          >
            Sign in
          </Typography>
          <Typography
            sx={{
              fontWeight: 800,
              fontSize: "1.7rem",
              letterSpacing: "-0.035em",
              lineHeight: 1.1,
              color: "var(--fm-text-primary)",
            }}
          >
            Welcome{" "}
            <Box component="span" className="fm-serif">
              back.
            </Box>
          </Typography>
          <Typography
            variant="body2"
            sx={{ color: "var(--fm-text-secondary)", mt: 0.75, mb: 3.5 }}
          >
            Enter your workspace password to continue.
          </Typography>

          <TextField
            fullWidth
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
            sx={{ mb: 2 }}
            inputProps={{ "aria-label": "password" }}
          />

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Button
            type="submit"
            variant="contained"
            fullWidth
            size="large"
            disabled={busy}
            startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <LockIcon sx={{ fontSize: 17 }} />}
            sx={{ mt: 0.5 }}
          >
            {busy ? "Signing in…" : "Sign in"}
          </Button>

          <Typography
            sx={{
              fontFamily: "var(--fm-font-serif)",
              fontStyle: "italic",
              fontSize: "12.5px",
              color: "var(--fm-text-faint)",
              mt: 3,
              textAlign: "center",
            }}
          >
            Your data stays on your own server.
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
