import React from "react";
import Card from "@mui/material/Card";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

/**
 * Editorial card wrapper for tables and list surfaces.
 *
 * Renders a hairline header with an uppercase micro label (leading gradient
 * dot) plus an optional action slot, then the children flush to the card edges.
 * Keep the table / pagination inside as-is — the header is the only chrome.
 */
export default function DataCard({ title, subtitle, action, children, sx, headerSx }) {
  return (
    <Card sx={{ overflow: "hidden", ...sx }}>
      {(title || action) && (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.5,
            px: { xs: 2, sm: 2.5 },
            py: 1.75,
            borderBottom: "1px solid var(--fm-black-06)",
            ...headerSx,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0, flexWrap: "wrap" }}>
            {title && (
              <Typography className="fm-micro" sx={{ mr: 0.5 }}>
                {title}
              </Typography>
            )}
            {subtitle && (
              <Typography
                sx={{
                  fontFamily: "var(--fm-font-serif)",
                  fontStyle: "italic",
                  fontSize: 13.5,
                  color: "var(--fm-text-subtle)",
                  lineHeight: 1.2,
                  minWidth: 0,
                }}
              >
                {subtitle}
              </Typography>
            )}
          </Box>
          {action && <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexShrink: 0 }}>{action}</Box>}
        </Box>
      )}
      {children}
    </Card>
  );
}
