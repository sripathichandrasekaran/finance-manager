import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useFormik } from "formik";
import * as Yup from "yup";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TablePagination from "@mui/material/TablePagination";
import TextField from "@mui/material/TextField";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Alert from "@mui/material/Alert";
import AddIcon from "@mui/icons-material/Add";
import DoneIcon from "@mui/icons-material/Done";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import RefreshIcon from "@mui/icons-material/Refresh";
import EmptyState from "../components/EmptyState.jsx";
import DateField from "../components/DateField.jsx";
import DataCard from "../components/DataCard.jsx";
import TableSkeleton from "../components/TableSkeleton.jsx";

import { fetchReminders, dismissReminder, deleteReminder, createReminder, updateReminder } from "../store/slices/remindersSlice.js";
import PageHeader from "../components/PageHeader.jsx";
import { todayISO } from "../utils/timezone.js";

const STATUS_COLORS = { pending: "warning", timed_out: "default", dismissed: "success" };

function formatTime(t) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
}

export default function Reminders() {
  const dispatch = useDispatch();
  const { items, total, loading, error } = useSelector((s) => s.reminders);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const formik = useFormik({
    initialValues: {
      title: "",
      message: "",
      trigger_date: todayISO(),
      trigger_time: "",
    },
    validationSchema: Yup.object({
      title: Yup.string().required("Title is required"),
      trigger_date: Yup.date().required("Date is required"),
    }),
    onSubmit: async (values, { resetForm }) => {
      const payload = {
        title: values.title,
        message: values.message || null,
        trigger_date: values.trigger_date,
        trigger_time: values.trigger_time || null,
      };
      if (editing) {
        const result = await dispatch(updateReminder({ id: editing.id, ...payload }));
        if (!result.error) {
          setDialogOpen(false);
          setEditing(null);
          resetForm();
          dispatch(fetchReminders({ page_size: 300 }));
        }
      } else {
        const result = await dispatch(createReminder(payload));
        if (!result.error) {
          setDialogOpen(false);
          resetForm();
          dispatch(fetchReminders({ page_size: 300 }));
        }
      }
    },
  });

  useEffect(() => {
    dispatch(fetchReminders({ page_size: 300 }));
  }, [dispatch]);

  const totalPending = items.filter((r) => r.status === "pending").length;

  useEffect(() => {
    if (page > 0 && page * rowsPerPage >= total) setPage(0);
  }, [total, page, rowsPerPage]);

  const openEdit = (r) => {
    setEditing(r);
    formik.setValues({
      title: r.title,
      message: r.message || "",
      trigger_date: r.trigger_date,
      trigger_time: r.trigger_time || "",
    });
    formik.setErrors({});
    formik.setTouched({});
    setDialogOpen(true);
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setEditing(null);
    formik.resetForm();
    formik.setErrors({});
    formik.setTouched({});
  };

  return (
    <Box>
      <PageHeader
        title="Reminders"
        description="Upcoming subscription and daily notifications"
        actions={
          <>
            <Chip
              size="small"
              label={`${totalPending} pending`}
              color={totalPending ? "warning" : "success"}
              sx={{ alignSelf: "center" }}
            />
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
              Create Reminder
            </Button>
          </>
        }
      />

      <DataCard
        title="Reminder queue"
        subtitle={total ? `${total} ${total === 1 ? "reminder" : "reminders"}` : undefined}
        action={
          <Tooltip title="Refresh">
            <IconButton size="small" onClick={() => dispatch(fetchReminders({ page_size: 300 }))}>
              <RefreshIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        }
      >
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>Type</TableCell>
                <TableCell>Title</TableCell>
                <TableCell sx={{ display: { xs: "none", lg: "table-cell" } }}>Message</TableCell>
                <TableCell>Trigger</TableCell>
                <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && items.length === 0 ? (
                <TableSkeleton columns={6} rows={4} />
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <EmptyState
                      icon={<NotificationsNoneIcon />}
                      title="No reminders yet"
                      subtitle="The scheduler checks every 15 minutes and generates reminders for upcoming subscriptions and a daily summary."
                    />
                  </TableCell>
                </TableRow>
              ) : (
                items
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((r) => (
                    <TableRow key={r.id} hover>
                      <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>
                        <Chip label={r.type} size="small" variant="outlined" />
                      </TableCell>
                      <TableCell sx={{ fontWeight: 650, maxWidth: { xs: 150, sm: 220 } }}>
                        <Typography sx={{ fontWeight: 650, fontSize: 13.5 }} noWrap>
                          {r.title}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ display: { xs: "none", lg: "table-cell" }, maxWidth: 320 }}>
                        <Box
                          sx={{
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            color: "var(--fm-text-secondary)",
                          }}
                        >
                          {r.message || "\u2014"}
                        </Box>
                      </TableCell>
                      <TableCell sx={{ whiteSpace: "nowrap", color: "var(--fm-text-secondary)" }}>
                        {r.trigger_date}
                        {r.trigger_time ? ` at ${formatTime(r.trigger_time)}` : ""}
                      </TableCell>
                      <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>
                        <Chip
                          label={r.status.replace("_", " ")}
                          size="small"
                          color={STATUS_COLORS[r.status] || "default"}
                        />
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                        {r.status === "pending" && (
                          <Tooltip title="Dismiss">
                            <IconButton
                              size="small"
                              color="success"
                              onClick={() =>
                                dispatch(dismissReminder(r.id)).then(() => dispatch(fetchReminders({ page_size: 300 })))
                              }
                            >
                              <DoneIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        <Tooltip title="Edit">
                          <IconButton size="small" onClick={() => openEdit(r)}>
                            <EditOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() =>
                              dispatch(deleteReminder(r.id)).then(() => dispatch(fetchReminders({ page_size: 300 })))
                            }
                          >
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        {items.length > 0 && (
          <TablePagination
            component="div"
            count={total}
            page={page}
            onPageChange={(e, p) => setPage(p)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
          />
        )}
      </DataCard>

      <Dialog open={dialogOpen} onClose={handleDialogClose} maxWidth="sm" fullWidth>
        <DialogTitle>{editing ? "Edit Reminder" : "Create Reminder"}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2, pt: 0.5 }}>
            {error && (
              <Box sx={{ gridColumn: "1 / -1" }}>
                <Alert severity="error">{typeof error === "string" ? error : "An error occurred"}</Alert>
              </Box>
            )}
            <TextField
              label="Title"
              {...formik.getFieldProps("title")}
              fullWidth
              error={formik.touched.title && Boolean(formik.errors.title)}
              helperText={formik.touched.title && formik.errors.title}
              sx={{ gridColumn: { sm: "1 / -1" } }}
            />
            <TextField
              label="Message (optional)"
              {...formik.getFieldProps("message")}
              fullWidth
              multiline
              minRows={2}
              sx={{ gridColumn: { sm: "1 / -1" } }}
            />
            <DateField
              label="Date"
              value={formik.values.trigger_date}
              onChange={(val) => formik.setFieldValue("trigger_date", val)}
              fullWidth
              error={formik.touched.trigger_date && Boolean(formik.errors.trigger_date)}
              helperText={formik.touched.trigger_date && formik.errors.trigger_date}
            />
            <TextField
              label="Time (optional)"
              type="time"
              {...formik.getFieldProps("trigger_time")}
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDialogClose}>Cancel</Button>
          <Button variant="contained" onClick={formik.handleSubmit} disabled={!formik.isValid || formik.isSubmitting}>
            {editing ? "Save changes" : "Create reminder"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
