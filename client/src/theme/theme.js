import { createTheme } from "@mui/material/styles";
import { colorTokens, cssVars, darkColorTokens, darkCssVars } from "./tokens";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const SANS = '"Manrope", "Inter", system-ui, -apple-system, sans-serif';
const SERIF = '"Instrument Serif", Georgia, "Times New Roman", serif';

// Editorial accents reused across the app (sidebar wordmark, page titles,
// empty states, login). Keeping them here means one source of truth.
export const serifSx = {
  fontFamily: SERIF,
  fontStyle: "italic",
  fontWeight: 400,
  letterSpacing: 0,
  textTransform: "none",
};

export const microSx = {
  fontFamily: SANS,
  fontSize: "10px",
  fontWeight: 700,
  letterSpacing: "0.18em",
  textTransform: "uppercase",
  color: "var(--fm-text-soft)",
  lineHeight: 1.4,
};

export const pageTitle = {
  fontFamily: SANS,
  fontWeight: 800,
  fontSize: "clamp(1.6rem, 2.4vw, 2rem)",
  letterSpacing: "-0.035em",
  lineHeight: 1.05,
};

function buildPalette(mode, tokens) {
  return {
    mode,
    primary: {
      main: tokens.primary,
      dark: tokens["primary-deep"],
      light: tokens["primary-hover"],
      contrastText: tokens["on-primary"],
    },
    secondary: {
      main: tokens["text-muted"],
      contrastText: tokens["bg-paper"],
    },
    error: { main: tokens.danger, contrastText: "#FFFFFF" },
    warning: { main: tokens.warning },
    success: { main: tokens.success },
    info: { main: tokens.primary },
    background: {
      default: tokens.bg,
      paper: tokens["bg-paper"],
    },
    text: {
      primary: tokens["text-primary"],
      secondary: tokens["text-soft"],
      disabled: tokens["text-disabled"],
    },
    divider: tokens["black-08"],
  };
}

const typographyScale = {
  fontFamily: SANS,
  fontSize: 14,
  h1: { fontWeight: 800, fontSize: "2rem", letterSpacing: "-0.035em", lineHeight: 1.05 },
  h2: { fontWeight: 800, fontSize: "1.5rem", letterSpacing: "-0.03em", lineHeight: 1.1 },
  h3: { fontWeight: 750, fontSize: "1.25rem", letterSpacing: "-0.02em", lineHeight: 1.2 },
  h4: { fontWeight: 750, fontSize: "1.125rem", letterSpacing: "-0.02em", lineHeight: 1.2 },
  h5: { fontWeight: 700, fontSize: "1rem", letterSpacing: "-0.015em" },
  h6: { fontWeight: 700, fontSize: "0.9375rem", letterSpacing: "-0.01em" },
  subtitle1: { fontWeight: 650, fontSize: "0.9375rem" },
  subtitle2: { fontWeight: 650, fontSize: "0.875rem" },
  body1: { fontSize: "0.875rem", lineHeight: 1.6 },
  body2: { fontSize: "0.8125rem", lineHeight: 1.55 },
  caption: { fontSize: "0.6875rem", lineHeight: 1.4, letterSpacing: "0.01em" },
  button: { fontWeight: 700, letterSpacing: "0.01em" },
};

function buildShadowRamp() {
  return [
    "none",
    "0 1px 2px rgba(0,0,0,0.04)",
    "0 2px 6px rgba(0,0,0,0.05)",
    "0 6px 18px rgba(0,0,0,0.06)",
    "0 18px 44px rgba(0,0,0,0.10)",
    ...Array.from({ length: 21 }, () => "0 18px 44px rgba(0,0,0,0.10)"),
  ];
}

function baseline(vars, mode) {
  const ambient =
    mode === "dark"
      ? "radial-gradient(900px 480px at 10% -10%, rgba(124,147,255,0.13), transparent 62%), radial-gradient(760px 420px at 94% -8%, rgba(94,234,212,0.09), transparent 58%)"
      : "radial-gradient(900px 480px at 10% -10%, rgba(75,95,224,0.08), transparent 62%), radial-gradient(760px 420px at 94% -8%, rgba(14,158,138,0.06), transparent 58%)";

  return {
    MuiCssBaseline: {
      styleOverrides: {
        ":root": {
          ...vars,
          "--fm-font-sans": SANS,
          "--fm-font-serif": SERIF,
        },
        "*": { boxSizing: "border-box" },
        html: {
          WebkitFontSmoothing: "antialiased",
          MozOsxFontSmoothing: "grayscale",
          scrollBehavior: "smooth",
        },
        body: {
          backgroundColor: "var(--fm-bg)",
          backgroundImage: ambient,
          backgroundAttachment: "fixed",
          backgroundRepeat: "no-repeat",
          color: "var(--fm-text-primary)",
          fontFamily: SANS,
          minHeight: "100vh",
        },
        // Editorial serif accent (the portfolio's <span class="serif">).
        ".fm-serif": {
          fontFamily: SERIF,
          fontStyle: "italic",
          fontWeight: 400,
          letterSpacing: 0,
          textTransform: "none",
        },
        // Small uppercase label with a leading dot.
        ".fm-micro": {
          ...microSx,
          display: "inline-flex",
          alignItems: "center",
          gap: "8px",
        },
        ".fm-micro::before": {
          content: '""',
          width: 5,
          height: 5,
          borderRadius: "50%",
          backgroundColor: "var(--fm-primary)",
          flexShrink: 0,
        },
        ".fm-hairline": { borderColor: "var(--fm-card-border)" },
        "::selection": { background: "var(--fm-text-primary)", color: "var(--fm-bg)" },
        "::-webkit-scrollbar": { width: 8, height: 8 },
        "::-webkit-scrollbar-track": { background: "transparent" },
        "::-webkit-scrollbar-thumb": {
          background: "var(--fm-scrollbar)",
          borderRadius: 999,
          border: "2px solid transparent",
          backgroundClip: "content-box",
        },
        "@keyframes fmBlink": {
          "0%, 100%": { opacity: 0.25 },
          "50%": { opacity: 1 },
        },
        "@keyframes fmFadeUp": {
          from: { opacity: 0, transform: "translateY(10px)" },
          to: { opacity: 1, transform: "translateY(0)" },
        },
        "@media (prefers-reduced-motion: reduce)": {
          "*, *::before, *::after": {
            animationDuration: "0.01ms !important",
            animationIterationCount: "1 !important",
            transitionDuration: "0.01ms !important",
          },
        },
      },
    },
  };
}

function surfaces() {
  return {
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: "none",
          border: "1px solid var(--fm-card-border)",
          borderRadius: "var(--fm-radius-lg)",
          backgroundImage: "linear-gradient(180deg, var(--fm-black-04), transparent 42%)",
          backgroundColor: "var(--fm-surface)",
          transition: `border-color 0.25s ${EASE}, transform 0.25s ${EASE}, box-shadow 0.25s ${EASE}`,
          "&:hover": { borderColor: "var(--fm-black-14)" },
        },
      },
    },
    MuiCardContent: {
      styleOverrides: {
        root: {
          padding: 20,
          "&:last-child": { paddingBottom: 20 },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { borderRadius: "var(--fm-radius-lg)", backgroundImage: "none" },
        rounded: { borderRadius: "var(--fm-radius-lg)" },
        elevation0: { boxShadow: "none" },
        elevation1: { boxShadow: "none" },
        elevation2: { boxShadow: "none" },
        elevation3: { boxShadow: "none" },
      },
    },
    MuiDivider: { styleOverrides: { root: { borderColor: "var(--fm-card-border)" } } },
  };
}

function actions() {
  return {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 700,
          borderRadius: 999,
          fontSize: "0.8125rem",
          letterSpacing: 0,
          padding: "0 20px",
          height: 38,
          transition: `transform 0.2s ${EASE}, box-shadow 0.2s ${EASE}, background-color 0.2s, border-color 0.2s, color 0.2s`,
          "&:active": { transform: "translateY(0)" },
          "&:focus-visible": { outline: "2px solid var(--fm-primary-a30)", outlineOffset: 2 },
        },
        sizeSmall: { height: 30, fontSize: "0.75rem", padding: "0 14px" },
        sizeLarge: { height: 46, fontSize: "0.875rem", padding: "0 26px" },

        // Ink pill: white on the dark canvas, near-black on paper.
        containedPrimary: {
          color: "var(--fm-on-primary)",
          backgroundColor: "var(--fm-text-primary)",
          boxShadow: "0 10px 26px var(--fm-shadow-soft)",
          "&:hover": {
            backgroundColor: "var(--fm-text-primary)",
            transform: "translateY(-1px)",
            boxShadow: "0 16px 34px var(--fm-shadow-soft)",
          },
          "&.Mui-disabled": {
            backgroundColor: "var(--fm-black-08)",
            color: "var(--fm-text-faint)",
          },
        },
        containedSecondary: {
          backgroundColor: "var(--fm-surface-secondary)",
          color: "var(--fm-text-primary)",
          border: "1px solid var(--fm-card-border)",
          "&:hover": { backgroundColor: "var(--fm-bg-hover)", color: "var(--fm-text-primary)" },
        },
        outlined: {
          color: "var(--fm-text-primary)",
          borderColor: "var(--fm-black-20)",
          borderWidth: 1,
          "&:hover": {
            backgroundColor: "var(--fm-black-04)",
            borderColor: "var(--fm-text-primary)",
            borderWidth: 1,
          },
        },
        text: {
          color: "var(--fm-text-secondary)",
          "&:hover": { backgroundColor: "var(--fm-black-04)", color: "var(--fm-text-primary)" },
          "&.Mui-disabled": { color: "var(--fm-text-faint)" },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          transition: `background-color 0.2s ${EASE}, color 0.2s, border-color 0.2s`,
          border: "1px solid transparent",
          "&:hover": { backgroundColor: "var(--fm-black-06)" },
          "&:focus-visible": { outline: "2px solid var(--fm-primary-a30)", outlineOffset: 2 },
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 700,
          fontSize: "0.8125rem",
          minHeight: 34,
          minWidth: 0,
          padding: "0 14px",
          borderRadius: 999,
          transition: "color 0.18s, background-color 0.18s",
          "&.Mui-selected": {
            color: "var(--fm-text-primary)",
            backgroundColor: "var(--fm-black-06)",
          },
        },
      },
    },
    MuiTabs: {
      styleOverrides: {
        indicator: { display: "none" },
        root: { minHeight: 34 },
        flexContainer: { gap: 4 },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
          borderRadius: 999,
          borderColor: "var(--fm-card-border)",
          fontWeight: 650,
          fontSize: "0.75rem",
        },
      },
    },
  };
}

function forms() {
  return {
    MuiTextField: {
      defaultProps: { variant: "outlined", size: "small" },
      styleOverrides: {
        root: {
          "& .MuiOutlinedInput-root": {
            borderRadius: "var(--fm-radius-sm)",
            fontSize: "0.8125rem",
            backgroundColor: "var(--fm-bg-soft)",
            transition: "border-color 0.18s, background-color 0.18s",
            "& fieldset": { borderColor: "var(--fm-card-border)" },
            "&:hover fieldset": { borderColor: "var(--fm-black-25)" },
            "&.Mui-focused fieldset": { borderColor: "var(--fm-primary)", borderWidth: 1.5 },
            "&.Mui-focused": { backgroundColor: "var(--fm-surface)" },
            "& textarea": { paddingTop: 10, paddingBottom: 10 },
          },
          "& .MuiInputLabel-root": {
            fontSize: "0.8125rem",
            transform: "translate(14px, 12px) scale(1)",
            color: "var(--fm-text-soft)",
          },
          "& .MuiInputLabel-shrink": {
            transform: "translate(14px, -9px) scale(0.72)",
            transformOrigin: "top left",
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            fontWeight: 700,
          },
        },
      },
    },
    MuiSelect: {
      styleOverrides: {
        root: { borderRadius: "var(--fm-radius-sm)", fontSize: "0.8125rem" },
        icon: { color: "var(--fm-text-soft)" },
      },
    },
    MuiInputLabel: { styleOverrides: { root: { fontSize: "0.8125rem" } } },
    MuiMenu: {
      styleOverrides: {
        paper: {
          marginTop: 8,
          borderRadius: "var(--fm-radius-md)",
          border: "1px solid var(--fm-card-border)",
          boxShadow: "0 24px 60px var(--fm-shadow-soft)",
          backgroundImage: "none",
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: { fontSize: "0.8125rem", borderRadius: 8, marginInline: 6, minHeight: 36 },
      },
    },
    MuiSwitch: {
      styleOverrides: {
        root: { padding: 8 },
        thumb: { boxShadow: "none" },
      },
    },
    MuiCheckbox: { styleOverrides: { root: { borderRadius: 6 } } },
    MuiFormHelperText: { styleOverrides: { root: { marginLeft: 2 } } },
  };
}

function dataDisplay() {
  return {
    MuiTableContainer: {
      styleOverrides: {
        root: {
          overflowX: "auto",
          borderRadius: "var(--fm-radius-lg)",
          // Keep the table's hairline inside the card radius.
          "& table": { borderCollapse: "separate", borderSpacing: 0 },
        },
      },
    },
    MuiTablePagination: {
      styleOverrides: {
        root: {
          borderTop: "1px solid var(--fm-black-06)",
          color: "var(--fm-text-secondary)",
        },
        toolbar: { justifyContent: "flex-start", minHeight: 52, paddingInline: 8 },
        spacer: { flex: "none" },
        selectLabel: { ...microSx, fontSize: 10 },
        displayedRows: { fontSize: "0.75rem", color: "var(--fm-text-secondary)" },
        select: { fontSize: "0.75rem" },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          fontWeight: 700,
          fontSize: "0.6875rem",
          height: 24,
          letterSpacing: "0.02em",
        },
        outlined: { borderColor: "var(--fm-card-border)" },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: "1px solid var(--fm-black-06)",
          padding: { xs: "10px 10px", md: "12px 16px" },
          fontSize: "0.8125rem",
          verticalAlign: "middle",
        },
        head: {
          fontWeight: 700,
          fontSize: "0.625rem",
          textTransform: "uppercase",
          letterSpacing: "0.16em",
          color: "var(--fm-text-soft)",
          borderBottom: "1px solid var(--fm-card-border)",
          padding: { xs: "10px 10px", md: "10px 16px" },
          whiteSpace: "nowrap",
        },
        body: { fontSize: "0.8125rem" },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          transition: "background-color 0.15s",
          "&:hover": { backgroundColor: "var(--fm-black-04)" },
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: { root: { borderRadius: 10 } },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          borderRadius: 10,
          fontSize: "0.6875rem",
          padding: "6px 10px",
          backgroundColor: "var(--fm-text-primary)",
          color: "var(--fm-bg)",
          fontWeight: 600,
        },
      },
    },
    MuiBadge: {
      styleOverrides: {
        badge: { fontWeight: 700, fontSize: "0.5625rem" },
      },
    },
  };
}

function feedback() {
  return {
    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: "var(--fm-radius-sm)", fontSize: "0.8125rem", alignItems: "center" },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: "var(--fm-radius-lg)",
          border: "1px solid var(--fm-card-border)",
          boxShadow: "0 30px 80px var(--fm-shadow-soft)",
          backgroundImage: "none",
          backgroundColor: "var(--fm-surface)",
        },
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: {
          fontWeight: 750,
          fontSize: "1.0625rem",
          letterSpacing: "-0.02em",
          lineHeight: 1.35,
          padding: "20px 24px 10px",
        },
      },
    },
    MuiDialogContent: {
      styleOverrides: {
        root: { padding: "10px 24px 8px" },
      },
    },
    MuiDialogActions: {
      styleOverrides: {
        root: { padding: "12px 24px 20px", gap: 8 },
      },
    },
    MuiBackdrop: {
      styleOverrides: { root: { backgroundColor: "rgba(5,7,10,0.62)", backdropFilter: "blur(6px)" } },
    },
    MuiPopover: {
      styleOverrides: {
        paper: {
          borderRadius: "var(--fm-radius-md)",
          border: "1px solid var(--fm-card-border)",
          boxShadow: "0 24px 60px var(--fm-shadow-soft)",
          backgroundImage: "none",
        },
      },
    },
    MuiSkeleton: {
      styleOverrides: { root: { backgroundColor: "var(--fm-black-08)", borderRadius: 8 } },
    },
  };
}

export function getTheme(mode) {
  const tokens = mode === "dark" ? darkColorTokens : colorTokens;
  const vars = mode === "dark" ? darkCssVars : cssVars;
  return createTheme({
    palette: buildPalette(mode, tokens),
    typography: typographyScale,
    shape: { borderRadius: 12 },
    shadows: buildShadowRamp(),
    components: {
      ...baseline(vars, mode),
      ...surfaces(),
      ...actions(),
      ...forms(),
      ...dataDisplay(),
      ...feedback(),
    },
  });
}
