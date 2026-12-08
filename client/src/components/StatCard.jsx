import React from "react";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";

export default function StatCard({
  title,
  value,
  currency = true,
  color = "var(--fm-text-primary)",
  icon,
  loading = false,
  sub,
}) {
  const formatted =
    currency && value != null ? `₹${Number(value).toFixed(2)}` : value != null ? value : "--";
  return (
    <Card
      sx={{
        height: "100%",
        minHeight: 112,
        position: "relative",
        "&:hover .fm-stat-icon": {
          borderColor: "var(--fm-primary-a30)",
          color: "var(--fm-primary)",
        },
      }}
    >
      <CardContent
        sx={{
          p: 2.25,
          "&:last-child": { pb: 2.25 },
          display: "flex",
          flexDirection: "column",
          height: "100%",
        }}
      >
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 1 }}>
          <Typography
            sx={{
              color: "var(--fm-text-soft)",
              fontWeight: 700,
              fontSize: "9.5px",
              letterSpacing: "0.17em",
              textTransform: "uppercase",
              lineHeight: 1.5,
              pt: 0.4,
            }}
          >
            {title}
          </Typography>
          {icon && (
            <Box
              className="fm-stat-icon"
              sx={{
                width: 28,
                height: 28,
                borderRadius: "9px",
                border: "1px solid var(--fm-card-border)",
                display: "grid",
                placeItems: "center",
                color: "var(--fm-text-faint)",
                flexShrink: 0,
                transition: "color 0.2s, border-color 0.2s",
                "& .MuiSvgIcon-root": { fontSize: 15 },
              }}
            >
              {icon}
            </Box>
          )}
        </Box>
        <Typography
          sx={{
            color,
            fontFamily: "var(--fm-font-sans)",
            fontWeight: 800,
            letterSpacing: "-0.045em",
            fontSize: "clamp(1.25rem, 1.7vw, 1.55rem)",
            lineHeight: 1,
            mt: "auto",
            pt: 1.25,
            fontVariantNumeric: "tabular-nums",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {loading ? <Skeleton width={110} height={26} /> : formatted}
        </Typography>
        {sub && !loading && (
          <Typography
            sx={{
              fontFamily: "var(--fm-font-serif)",
              fontStyle: "italic",
              color: "var(--fm-text-subtle)",
              mt: 0.6,
              display: "block",
              fontSize: "12.5px",
              lineHeight: 1.4,
            }}
          >
            {sub}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}
