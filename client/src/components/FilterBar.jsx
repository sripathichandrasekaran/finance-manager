import React from "react";
import Card from "@mui/material/Card";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";

/**
 * Compact filter strip used above data tables.
 *
 * Inputs stay at their natural width and wrap on narrow screens; the micro
 * label and the clear action anchor the row so every page reads the same.
 */
export default function FilterBar({
  label = "Filter",
  onClear,
  showClear = true,
  children,
  sx,
  action,
}) {
  const showReset = Boolean(onClear) && showClear;
  return (
    <Card sx={{ mb: 2, ...sx }}>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 1.25,
          px: { xs: 2, sm: 2.5 },
          py: 1.75,
        }}
      >
        {label && (
          <Typography className="fm-micro" sx={{ mr: 0.5, whiteSpace: "nowrap" }}>
            {label}
          </Typography>
        )}
        {children}
        {(showReset || action) && (
          <Box sx={{ ml: "auto", display: "flex", alignItems: "center", gap: 1 }}>
            {showReset && (
              <Button size="small" onClick={onClear} sx={{ color: "var(--fm-text-soft)" }}>
                Clear
              </Button>
            )}
            {action}
          </Box>
        )}
      </Box>
    </Card>
  );
}
