import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import { styled } from "@mui/material/styles";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import MenuIcon from "@mui/icons-material/Menu";
import { NAV_ITEMS } from "../constants/navigation.js";
import { useThemeMode } from "../theme/ThemeModeContext.jsx";
import NotificationBell from "./NotificationBell.jsx";
import ProfileMenu from "./ProfileMenu.jsx";
import FloatingAIChat from "./FloatingAIChat.jsx";
import { useRealtimeNotifications } from "../services/realtime.js";

const SIDEBAR_WIDTH = 268;
const MOBILE_DRAWER_WIDTH = 264;
const TOPBAR_HEIGHT = 64;

const NAV_GROUPS = [
  {
    title: "Overview",
    ids: ["dashboard", "companies", "projects", "invoices", "profit", "transactions", "subscriptions"],
  },
  {
    title: "Finance",
    ids: ["bankAccounts"],
  },
  {
    title: "Freelancer tools",
    ids: ["time", "budget", "reports", "radar", "jobBot", "messages"],
  },
  {
    title: "Assistant",
    ids: ["ai", "reminders"],
  },
];

const NAV_TEXT = "rgba(233,236,243,0.62)";
const NAV_TEXT_HOVER = "rgba(255,255,255,0.94)";
const NAV_ICON = "rgba(233,236,243,0.38)";

const StyledNavLink = styled(NavLink)(() => ({
  textDecoration: "none",
  display: "block",
  "& .MuiListItemButton-root": {
    height: 38,
    minHeight: 38,
    borderRadius: 10,
    marginBottom: 2,
    padding: "0 12px",
    color: NAV_TEXT,
    transition: "color 0.18s, background-color 0.18s, transform 0.18s",
    position: "relative",
    "&:hover": {
      backgroundColor: "rgba(255,255,255,0.05)",
      color: NAV_TEXT_HOVER,
      "& .MuiListItemIcon-root": { color: "rgba(255,255,255,0.75)" },
    },
    "& .MuiListItemIcon-root": {
      color: NAV_ICON,
      minWidth: 30,
      transition: "color 0.18s",
    },
    "& .MuiSvgIcon-root": { fontSize: 18 },
  },
  "&.active .MuiListItemButton-root": {
    backgroundColor: "rgba(124,147,255,0.12)",
    color: "#FFFFFF",
    "& .MuiListItemIcon-root": { color: "#9AAEFF" },
    "& .MuiListItemText-primary": { fontWeight: 700 },
    "&::before": {
      content: '""',
      position: "absolute",
      left: 0,
      top: "50%",
      transform: "translateY(-50%)",
      width: 2,
      height: 18,
      borderRadius: 999,
      background: "linear-gradient(180deg, #7C93FF 0%, #5EEAD4 100%)",
    },
  },
}));

function NavGroup({ title, ids, onNavigate }) {
  const items = NAV_ITEMS.filter((it) => ids.includes(it.id));
  return (
    <Box sx={{ mb: 1 }}>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          px: 2,
          mb: 0.75,
          mt: 2,
        }}
      >
        <Box sx={{ width: 4, height: 4, borderRadius: "50%", bgcolor: "rgba(124,147,255,0.65)" }} />
        <Typography
          sx={{
            fontSize: "9px",
            fontWeight: 700,
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            color: "rgba(233,236,243,0.34)",
          }}
        >
          {title}
        </Typography>
      </Box>
      <List disablePadding sx={{ px: 1.25 }}>
        {items.map(({ id, label, Icon, path }) => (
          <StyledNavLink key={id} to={path} end={path === "/"} onClick={onNavigate}>
            <ListItem disablePadding>
              <ListItemButton>
                <ListItemIcon>
                  <Icon />
                </ListItemIcon>
                <ListItemText
                  primary={label}
                  sx={{
                    "& .MuiListItemText-primary": {
                      fontSize: "12.5px",
                      fontWeight: 550,
                      letterSpacing: "-0.005em",
                    },
                  }}
                />
              </ListItemButton>
            </ListItem>
          </StyledNavLink>
        ))}
      </List>
    </Box>
  );
}

function ThemeToggle({ dark }) {
  const { isDark, toggleTheme } = useThemeMode();
  return (
    <Tooltip title={isDark ? "Switch to light" : "Switch to dark"}>
      <IconButton
        onClick={toggleTheme}
        aria-label="Toggle theme mode"
        size="small"
        sx={{
          color: dark ? "rgba(233,236,243,0.45)" : "var(--fm-text-soft)",
          width: 30,
          height: 30,
          border: dark ? "1px solid rgba(255,255,255,0.08)" : "1px solid var(--fm-card-border)",
          "&:hover": {
            color: dark ? "#FFFFFF" : "var(--fm-text-primary)",
            backgroundColor: dark ? "rgba(255,255,255,0.06)" : "var(--fm-bg-hover)",
          },
        }}
      >
        {isDark ? <LightModeIcon sx={{ fontSize: 15 }} /> : <DarkModeIcon sx={{ fontSize: 15 }} />}
      </IconButton>
    </Tooltip>
  );
}

function Brand() {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
      <Box
        sx={{
          width: 34,
          height: 34,
          borderRadius: "11px",
          display: "grid",
          placeItems: "center",
          color: "var(--fm-on-primary)",
          background: "var(--fm-gradient)",
          flexShrink: 0,
          boxShadow: "0 6px 18px rgba(124,147,255,0.28)",
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="14" width="4" height="7" rx="1.5" fill="currentColor" opacity="0.55" />
          <rect x="10" y="9" width="4" height="12" rx="1.5" fill="currentColor" opacity="0.78" />
          <rect x="17" y="3" width="4" height="18" rx="1.5" fill="currentColor" />
          <path d="M4.5 13L11.5 8L17.5 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.4" />
        </svg>
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography
          sx={{
            fontFamily: "var(--fm-font-sans)",
            fontWeight: 800,
            fontSize: 15,
            lineHeight: 1.05,
            letterSpacing: "-0.03em",
            color: "#F4F6FA",
            whiteSpace: "nowrap",
          }}
        >
          Finance{" "}
          <Box component="span" className="fm-serif" sx={{ fontSize: 17, color: "#E9ECF3" }}>
            Manager
          </Box>
          <Box component="span" sx={{ color: "#5EEAD4" }}>
            .
          </Box>
        </Typography>
        <Typography
          sx={{
            fontSize: "8.5px",
            fontWeight: 700,
            letterSpacing: "0.24em",
            color: "rgba(233,236,243,0.34)",
            textTransform: "uppercase",
            mt: 0.35,
          }}
        >
          Money, in focus
        </Typography>
      </Box>
    </Box>
  );
}

function SidebarContent({ onNavigate }) {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        bgcolor: "var(--fm-sidebar-bg)",
        position: "relative",
        overflow: "hidden",
        "&::before": {
          content: '""',
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(420px 220px at 20% -4%, rgba(124,147,255,0.14), transparent 62%), radial-gradient(320px 200px at 100% 8%, rgba(94,234,212,0.08), transparent 60%)",
          pointerEvents: "none",
        },
      }}
    >
      <Box sx={{ px: 2.25, pt: 2.75, pb: 2.25, position: "relative" }}>
        <Brand />
      </Box>
      <Box
        sx={{
          mx: 2.25,
          height: "1px",
          background:
            "linear-gradient(90deg, rgba(255,255,255,0.10), rgba(255,255,255,0.02))",
        }}
      />
      <Box sx={{ overflowY: "auto", flex: 1, pb: 2, position: "relative" }}>
        {NAV_GROUPS.map((g) => (
          <NavGroup key={g.title} title={g.title} ids={g.ids} onNavigate={onNavigate} />
        ))}
      </Box>
      <Box
        sx={{
          position: "relative",
          px: 2.5,
          py: 1.75,
          borderTop: "1px solid rgba(255,255,255,0.07)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
          <Box sx={{ width: 5, height: 5, borderRadius: "50%", bgcolor: "#5EEAD4" }} />
          <Typography
            sx={{
              fontSize: "9px",
              fontWeight: 700,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              color: "rgba(233,236,243,0.34)",
            }}
          >
            v1.0.0
          </Typography>
        </Box>
        <ThemeToggle dark />
      </Box>
    </Box>
  );
}

function TopBar({ onMenu, pageTitle, groupTitle }) {
  const { isDark } = useThemeMode();
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        px: { xs: 2, sm: 3, md: 4.5 },
        height: TOPBAR_HEIGHT,
        borderBottom: "1px solid var(--fm-card-border)",
        backgroundColor: isDark ? "rgba(10,12,16,0.72)" : "rgba(245,244,239,0.75)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        position: "sticky",
        top: 0,
        zIndex: 1200,
      }}
    >
      <IconButton
        onClick={onMenu}
        aria-label="open menu"
        sx={{
          display: { md: "none" },
          color: "var(--fm-text-primary)",
          width: 36,
          height: 36,
          border: "1px solid var(--fm-card-border)",
        }}
      >
        <MenuIcon sx={{ fontSize: 20 }} />
      </IconButton>

      <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
        <Typography
          sx={{
            fontSize: "9.5px",
            fontWeight: 700,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            color: "var(--fm-text-soft)",
            whiteSpace: "nowrap",
          }}
        >
          {groupTitle}
        </Typography>
        <Box sx={{ width: 3, height: 3, borderRadius: "50%", bgcolor: "var(--fm-text-faint)" }} />
        <Typography
          sx={{
            className: "fm-serif",
            fontFamily: "var(--fm-font-serif)",
            fontStyle: "italic",
            fontSize: 15,
            color: "var(--fm-text-primary)",
            whiteSpace: "nowrap",
          }}
        >
          {pageTitle}
        </Typography>
      </Box>

      <Box sx={{ flex: 1 }} />

      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <NotificationBell />
        <Box sx={{ width: 1, height: 18, bgcolor: "var(--fm-card-border)", mx: 0.25 }} />
        <ProfileMenu />
      </Box>
    </Box>
  );
}

export default function Layout({ children }) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  useRealtimeNotifications();
  const location = useLocation();

  const closeMobile = () => setMobileOpen(false);

  const navItem = NAV_ITEMS.find((n) => n.path === location.pathname);
  const pageTitle = navItem ? navItem.label : "Account";
  const groupTitle =
    NAV_GROUPS.find((g) => (navItem ? g.ids.includes(navItem.id) : false))?.title || "Workspace";

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "transparent" }}>
      <Drawer
        variant="permanent"
        sx={{
          width: { md: SIDEBAR_WIDTH },
          flexShrink: 0,
          display: { xs: "none", md: "block" },
          "& .MuiDrawer-paper": {
            width: SIDEBAR_WIDTH,
            boxSizing: "border-box",
            borderRight: "1px solid rgba(255,255,255,0.06)",
            borderRadius: "0 !important",
            backgroundColor: "var(--fm-sidebar-bg)",
            backgroundImage: "none",
            top: 0,
            height: "100vh",
          },
        }}
        open
      >
        <SidebarContent />
      </Drawer>

      <Drawer
        variant="temporary"
        anchor="left"
        open={mobileOpen}
        onClose={closeMobile}
        ModalProps={{ keepMounted: true, sx: { zIndex: 1300 } }}
        PaperProps={{
          sx: {
            width: `${MOBILE_DRAWER_WIDTH}px !important`,
            minWidth: `${MOBILE_DRAWER_WIDTH}px !important`,
            maxWidth: `${MOBILE_DRAWER_WIDTH}px !important`,
            boxSizing: "border-box",
            borderRadius: "0 !important",
            height: "100vh !important",
            maxHeight: "100vh",
            left: 0,
            top: 0,
            backgroundColor: "var(--fm-sidebar-bg)",
            backgroundImage: "none",
            borderRight: "1px solid rgba(255,255,255,0.08)",
            boxShadow: "8px 0 40px rgba(0,0,0,0.35)",
          },
        }}
        BackdropProps={{ sx: { backgroundColor: "rgba(6,8,12,0.6)", backdropFilter: "blur(4px)" } }}
      >
        <SidebarContent onNavigate={closeMobile} />
      </Drawer>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          width: { md: `calc(100% - ${SIDEBAR_WIDTH}px)` },
        }}
      >
        <TopBar onMenu={() => setMobileOpen(true)} pageTitle={pageTitle} groupTitle={groupTitle} />

        <Box
          sx={{
            px: { xs: 2, sm: 3, md: 4.5 },
            pt: { xs: 3, md: 4 },
            pb: { xs: 4, md: 6 },
            width: "100%",
            maxWidth: 1480,
            mx: "auto",
          }}
        >
          {children}
        </Box>
      </Box>

      <FloatingAIChat />
    </Box>
  );
}
