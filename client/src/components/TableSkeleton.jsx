import React from "react";
import TableRow from "@mui/material/TableRow";
import TableCell from "@mui/material/TableCell";
import Skeleton from "@mui/material/Skeleton";
import Box from "@mui/material/Box";

/**
 * Skeleton table body used while the first page of data loads.
 * Prevents the "empty state flash" on pages that fetch on mount.
 */
export default function TableSkeleton({ columns = 6, rows = 4 }) {
  return Array.from({ length: rows }).map((_, rowIndex) => (
    <TableRow key={rowIndex}>
      {Array.from({ length: columns }).map((__, colIndex) => (
        <TableCell key={colIndex}>
          <Box sx={{ display: "flex", alignItems: "center", height: 20 }}>
            <Skeleton
              variant="text"
              width={colIndex === 0 ? "70%" : colIndex === columns - 1 ? "50%" : "85%"}
              height={14}
            />
          </Box>
        </TableCell>
      ))}
    </TableRow>
  ));
}
