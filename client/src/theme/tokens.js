// ---------------------------------------------------------------------------
// Design tokens — Finance Manager
//
// The visual language is lifted from sripathichandrasekaran.vercel.app:
// near-black paper, hairline borders, a single indigo → teal accent gradient,
// Manrope for the interface and Instrument Serif (italic) for editorial
// accents. Every component reads these through `--fm-*` CSS variables, so the
// whole app re-skins from this file alone.
//
// The existing key names are kept on purpose: pages and components use
// `var(--fm-<key>)` directly, and new keys are additive.
// ---------------------------------------------------------------------------

export const colorTokens = {
  "accent": "#4B5FE0",
  "accent-hover": "#5F71F2",
  "accent-deep": "#3949C4",
  "accent-soft": "rgba(75,95,224,0.07)",
  "accent-a12": "rgba(75,95,224,0.12)",
  "accent-a30": "rgba(75,95,224,0.26)",
  "accent-2": "#0E9E8A",
  "on-accent": "#FFFFFF",

  "primary": "#4B5FE0",
  "primary-hover": "#5F71F2",
  "primary-deep": "#3949C4",
  "primary-soft": "rgba(75,95,224,0.07)",
  "primary-tint": "rgba(75,95,224,0.12)",
  "primary-tint-strong": "rgba(75,95,224,0.2)",
  "primary-a08": "rgba(75,95,224,0.08)",
  "primary-a12": "rgba(75,95,224,0.12)",
  "primary-a30": "rgba(75,95,224,0.26)",
  // Primary actions are ink pills (the portfolio's "btn-dark"), so the label
  // on top of a filled primary button is the paper colour, not white.
  "on-primary": "#FFFFFF",
  "button-text": "#FFFFFF",
  "brand": "#4B5FE0",
  "brand-light": "#E9E9F9",

  "success": "#0E9F6E",
  "success-bright": "#14B981",
  "success-deep": "#0A7A54",
  "success-soft": "rgba(14,159,110,0.09)",
  "success-a08": "rgba(14,159,110,0.08)",

  "danger": "#D93A44",
  "danger-strong": "#BC2F38",
  "danger-bright": "#EF5560",
  "danger-soft": "rgba(217,58,68,0.09)",
  "danger-a08": "rgba(217,58,68,0.08)",
  "error": "#D93A44",

  "warning": "#B45309",
  "warning-bright": "#D97706",
  "warning-soft": "rgba(180,83,9,0.09)",

  "text": "#0F1115",
  "text-primary": "#0F1115",
  "text-strong": "#000000",
  "text-muted": "#4A515C",
  "text-soft": "#5C636E",
  "text-secondary": "#5C636E",
  "text-subtle": "#7C8390",
  "text-faint": "#9CA2AC",
  "text-disabled": "#B4B9C1",

  "bg": "#F5F4EF",
  "surface": "#FFFFFF",
  "surface-secondary": "#FBFAF6",
  "bg-paper": "#FFFFFF",
  "bg-soft": "#F1F0EA",
  "bg-hover": "#ECEBE4",
  "bg-line": "#E8E6DE",
  "bg-card": "#FFFFFF",
  "bg-secondary": "#FBFAF6",
  "white": "#FFFFFF",
  "card-border": "#E4E1D8",
  "border": "#E4E1D8",
  "scrollbar": "#D5D2C8",

  "black-04": "rgba(15,17,21,0.04)",
  "black-06": "rgba(15,17,21,0.06)",
  "black-08": "rgba(15,17,21,0.08)",
  "black-10": "rgba(15,17,21,0.1)",
  "black-12": "rgba(15,17,21,0.12)",
  "black-14": "rgba(15,17,21,0.14)",
  "black-20": "rgba(15,17,21,0.18)",
  "black-25": "rgba(15,17,21,0.22)",
  "shadow": "0 1px 2px rgba(15,17,21,0.04)",
  "shadow-soft": "rgba(15,17,21,0.06)",

  "ease": "cubic-bezier(0.22, 1, 0.36, 1)",
  "radius-xs": "8px",
  "radius-sm": "10px",
  "radius-md": "14px",
  "radius": "14px",
  "radius-lg": "18px",
  "radius-xl": "24px",

  "sidebar-bg": "#0B0E13",
  "sidebar-text": "#E9ECF3",
  "sidebar-text-secondary": "#8C95A6",
  "sidebar-border": "rgba(255,255,255,0.07)",
  "sidebar-hover": "rgba(255,255,255,0.05)",
  "sidebar-active-bg": "rgba(124,147,255,0.12)",
  "sidebar-active-text": "#FFFFFF",
  "sidebar-active-indicator": "#7C93FF",

  "gradient": "linear-gradient(120deg, #7C93FF 0%, #5EEAD4 100%)",
  "gradient-soft": "linear-gradient(120deg, rgba(124,147,255,0.18) 0%, rgba(94,234,212,0.16) 100%)",
};

export const cssVars = Object.fromEntries(
  Object.entries(colorTokens).map(([k, v]) => [`--fm-${k}`, v])
);

export const darkColorTokens = {
  ...colorTokens,

  "accent": "#7C93FF",
  "accent-hover": "#9AAEFF",
  "accent-deep": "#6178E8",
  "accent-soft": "rgba(124,147,255,0.1)",
  "accent-a12": "rgba(124,147,255,0.14)",
  "accent-a30": "rgba(124,147,255,0.32)",
  "accent-2": "#5EEAD4",
  "on-accent": "#08110F",

  "primary": "#7C93FF",
  "primary-hover": "#9AAEFF",
  "primary-deep": "#6178E8",
  "primary-soft": "rgba(124,147,255,0.1)",
  "primary-tint": "rgba(124,147,255,0.14)",
  "primary-tint-strong": "rgba(154,174,255,0.24)",
  "primary-a08": "rgba(124,147,255,0.08)",
  "primary-a12": "rgba(124,147,255,0.14)",
  "primary-a30": "rgba(124,147,255,0.32)",
  // On the dark canvas the primary pill is white with near-black text.
  "on-primary": "#0A0C10",
  "button-text": "#0A0C10",
  "brand": "#7C93FF",
  "brand-light": "#1B2130",

  "success": "#3DD68C",
  "success-bright": "#5EEAD4",
  "success-deep": "#23A96C",
  "success-soft": "rgba(61,214,140,0.12)",
  "success-a08": "rgba(61,214,140,0.08)",

  "danger": "#F2686F",
  "danger-strong": "#D94C54",
  "danger-bright": "#FF8A90",
  "danger-soft": "rgba(242,104,111,0.12)",
  "danger-a08": "rgba(242,104,111,0.08)",
  "error": "#F2686F",

  "warning": "#E7A94C",
  "warning-bright": "#F2C078",
  "warning-soft": "rgba(231,169,76,0.13)",

  "text": "#EEF0F4",
  "text-primary": "#EEF0F4",
  "text-strong": "#FFFFFF",
  "text-muted": "#AAB2BF",
  "text-soft": "#98A0AD",
  "text-secondary": "#A2AAB7",
  "text-subtle": "#7C8595",
  "text-faint": "#626B7A",
  "text-disabled": "#4F5765",

  "bg": "#0A0C10",
  "surface": "#141821",
  "surface-secondary": "#171C26",
  "bg-paper": "#141821",
  "bg-soft": "#101419",
  "bg-hover": "#1A2029",
  "bg-line": "#232A35",
  "bg-card": "#141821",
  "bg-secondary": "#171C26",
  "white": "#FFFFFF",
  "card-border": "#222834",
  "border": "#1E242E",
  "scrollbar": "#2C3442",

  "black-04": "rgba(255,255,255,0.05)",
  "black-06": "rgba(255,255,255,0.07)",
  "black-08": "rgba(255,255,255,0.09)",
  "black-10": "rgba(255,255,255,0.1)",
  "black-12": "rgba(255,255,255,0.12)",
  "black-14": "rgba(255,255,255,0.16)",
  "black-20": "rgba(255,255,255,0.18)",
  "black-25": "rgba(255,255,255,0.25)",
  "shadow": "0 1px 2px rgba(0,0,0,0.4)",
  "shadow-soft": "rgba(0,0,0,0.5)",

  "sidebar-bg": "#0B0E13",
  "sidebar-text": "#E9ECF3",
  "sidebar-text-secondary": "#8C95A6",
  "sidebar-border": "rgba(255,255,255,0.07)",
  "sidebar-hover": "rgba(255,255,255,0.05)",
  "sidebar-active-bg": "rgba(124,147,255,0.12)",
  "sidebar-active-text": "#FFFFFF",
  "sidebar-active-indicator": "#7C93FF",
};

export const darkCssVars = Object.fromEntries(
  Object.entries(darkColorTokens).map(([k, v]) => [`--fm-${k}`, v])
);
