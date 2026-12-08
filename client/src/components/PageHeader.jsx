import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { pageTitle } from "../theme/theme.js";

export default function PageHeader({ title, description, actions, sx }) {
  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-end",
        flexWrap: "wrap",
        gap: 2,
        mb: 3,
        pb: 2.5,
        borderBottom: "1px solid var(--fm-card-border)",
        ...sx,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography
          component="h1"
          sx={{
            ...pageTitle,
            color: "var(--fm-text-primary)",
          }}
        >
          {title}
        </Typography>
        {description && (
          <Typography
            sx={{
              fontFamily: "var(--fm-font-serif)",
              fontStyle: "italic",
              fontWeight: 400,
              color: "var(--fm-text-subtle)",
              fontSize: "15px",
              lineHeight: 1.45,
              mt: 0.75,
              maxWidth: 720,
            }}
          >
            {description}
          </Typography>
        )}
      </Box>
      {actions && <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>{actions}</Box>}
    </Box>
  );
}
