import React from "react";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";

export default function SectionCard({ title, action, children, sx, contentSx }) {
  return (
    <Card sx={{ height: "100%", ...sx }}>
      <CardContent sx={{ p: "18px 20px", ...contentSx }}>
        {(title || action) && (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1.5,
              flexWrap: "wrap",
              mb: 2,
              pb: 1.5,
              borderBottom: "1px solid var(--fm-black-06)",
            }}
          >
            {title && (
              <Box sx={{ display: "flex", alignItems: "center", gap: "9px", minWidth: 0, maxWidth: "100%" }}>
                <Box
                  sx={{
                    width: 5,
                    height: 5,
                    borderRadius: "50%",
                    background: "var(--fm-gradient)",
                    flexShrink: 0,
                  }}
                />
                <Typography
                  sx={{
                    fontWeight: 750,
                    fontSize: "13.5px",
                    letterSpacing: "-0.012em",
                    color: "var(--fm-text-primary)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {title}
                </Typography>
              </Box>
            )}
            {action}
          </Box>
        )}
        {children}
      </CardContent>
    </Card>
  );
}
