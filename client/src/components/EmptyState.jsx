import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

export default function EmptyState({ icon, title, subtitle, dense = false }) {
  return (
    <Box
      sx={{
        py: dense ? 3.5 : 5.5,
        px: 2,
        textAlign: "center",
        maxWidth: 460,
        mx: "auto",
      }}
    >
      {icon && (
        <Box
          sx={{
            width: 46,
            height: 46,
            borderRadius: "50%",
            display: "grid",
            placeItems: "center",
            border: "1px dashed var(--fm-black-20)",
            color: "var(--fm-text-faint)",
            mb: 1.5,
            mx: "auto",
            "& .MuiSvgIcon-root": { fontSize: 19 },
          }}
        >
          {icon}
        </Box>
      )}
      <Typography
        sx={{
          fontFamily: "var(--fm-font-serif)",
          fontStyle: "italic",
          fontWeight: 400,
          fontSize: dense ? "1.05rem" : "1.25rem",
          lineHeight: 1.25,
          letterSpacing: 0,
          color: "var(--fm-text-primary)",
        }}
      >
        {title}
      </Typography>
      {subtitle && (
        <Typography
          variant="body2"
          sx={{ color: "var(--fm-text-secondary)", mt: 0.75, fontSize: "12.5px" }}
        >
          {subtitle}
        </Typography>
      )}
    </Box>
  );
}
