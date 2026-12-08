import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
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
import MenuItem from "@mui/material/MenuItem";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Checkbox from "@mui/material/Checkbox";
import Alert from "@mui/material/Alert";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import PauseCircleOutlineIcon from "@mui/icons-material/PauseCircleOutline";
import PlayCircleOutlineIcon from "@mui/icons-material/PlayCircleOutline";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import EmptyState from "../components/EmptyState.jsx";
import DateField from "../components/DateField.jsx";
import DataCard from "../components/DataCard.jsx";
import TableSkeleton from "../components/TableSkeleton.jsx";

import { fetchSubscriptions, createSubscription, updateSubscription, deleteSubscription } from "../store/slices/subscriptionsSlice.js";
import { fetchCompanies } from "../store/slices/companiesSlice.js";
import PageHeader from "../components/PageHeader.jsx";
import { todayISO } from "../utils/timezone.js";

const CYCLES = ["daily", "weekly", "monthly", "yearly"];
const CYCLE_SUFFIX = { daily: "/day", weekly: "/wk", monthly: "/mo", yearly: "/yr" };

export default function Subscriptions() {
  const dispatch = useDispatch();
  const { items, total, loading, error } = useSelector((s) => s.subscriptions);
  const companies = useSelector((s) => s.companies.items);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [form, setForm] = useState({
    name: "",
    amount: "",
    billing_cycle: "monthly",
    company_id: "",
    next_billing: todayISO(),
    reminder_days_before: 3,
  });

  useEffect(() => {
    dispatch(fetchSubscriptions(false, { page_size: 300 }));
    dispatch(fetchCompanies({ page_size: 500 }));
  }, [dispatch]);

  const totalAmount = items.reduce((s, x) => s + (x.active ? Number(x.amount) : 0), 0);

  const refetch = () => dispatch(fetchSubscriptions(false, { page_size: 300 }));

  const handleSubmit = async () => {
    if (!form.name || !form.amount || Number(form.amount) <= 0) return;
    const result = await dispatch(
      createSubscription({
        ...form,
        company_id: form.company_id ? Number(form.company_id) : null,
      })
    );
    if (!result.error) {
      setDialogOpen(false);
      setForm({ ...form, name: "", amount: "" });
      refetch();
    }
  };

  const toggleActive = (sub) => dispatch(updateSubscription({ id: sub.id, active: !sub.active })).then(refetch);
  const togglePaid = (sub) => dispatch(updateSubscription({ id: sub.id, paid: !sub.paid })).then(refetch);
  const remove = (id) => dispatch(deleteSubscription(id)).then(refetch);

  return (
    <Box>
      <PageHeader
        title="Subscriptions"
        description={`Recurring payments \u2022 \u20b9${totalAmount.toFixed(2)} active plan value`}
        actions={
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
            Add Subscription
          </Button>
        }
      />

      <DataCard
        title="Recurring plans"
        subtitle={total ? `${total} ${total === 1 ? "plan" : "plans"}` : undefined}
      >
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>Cycle</TableCell>
                <TableCell sx={{ display: { xs: "none", lg: "table-cell" } }}>Company</TableCell>
                <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>Next billing</TableCell>
                <TableCell align="center" sx={{ display: { xs: "none", md: "table-cell" } }}>Paid</TableCell>
                <TableCell align="right">Amount</TableCell>
                <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && items.length === 0 ? (
                <TableSkeleton columns={8} rows={4} />
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8}>
                    <EmptyState icon={<AutorenewIcon />} title="No subscriptions yet" subtitle="Track recurring bills to stay on top of your monthly spend." />
                  </TableCell>
                </TableRow>
              ) : (
                items
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((s) => (
                  <TableRow key={s.id} hover>
                    <TableCell sx={{ fontWeight: 650 }}>{s.name}</TableCell>
                    <TableCell sx={{ display: { xs: "none", md: "table-cell" } }}>
                      <Chip label={s.billing_cycle} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell sx={{ display: { xs: "none", lg: "table-cell" } }}>
                      {s.company_id ? (
                        <Chip
                          label={companies.find((c) => c.id === s.company_id)?.name || "\u2014"}
                          size="small"
                          variant="outlined"
                        />
                      ) : (
                        "\u2014"
                      )}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap", color: "var(--fm-text-secondary)", display: { xs: "none", sm: "table-cell" } }}>{s.next_billing}</TableCell>
                    <TableCell align="center" sx={{ display: { xs: "none", md: "table-cell" } }}>
                      <Tooltip title={s.paid ? "Mark unpaid" : "Mark as paid"}>
                        <Checkbox
                          checked={!!s.paid}
                          disabled={!s.active}
                          color="success"
                          onChange={() => togglePaid(s)}
                          size="small"
                        />
                      </Tooltip>
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 650, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
                      ₹{Number(s.amount).toFixed(2)}{CYCLE_SUFFIX[s.billing_cycle] || ""}
                    </TableCell>
                    <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>
                      <Chip
                        size="small"
                        color={s.active ? "success" : "default"}
                        label={s.active ? "Active" : "Paused"}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title={s.active ? "Pause" : "Activate"}>
                        <IconButton size="small" onClick={() => toggleActive(s)}>
                          {s.active ? (
                            <PauseCircleOutlineIcon fontSize="small" />
                          ) : (
                            <PlayCircleOutlineIcon fontSize="small" />
                          )}
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton size="small" color="error" onClick={() => remove(s.id)}>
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
      </DataCard>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add Subscription</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2, mt: 0.5 }}>{typeof error === 'string' ? error : 'An error occurred'}</Alert>}
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2, pt: 0.5 }}>
            <TextField
              label="Name (e.g. Netflix)"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              sx={{ gridColumn: { sm: "1 / -1" } }}
            />
            <TextField
              label="Amount (₹)"
              type="number"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
            <TextField
              select
              label="Billing cycle"
              value={form.billing_cycle}
              onChange={(e) => setForm({ ...form, billing_cycle: e.target.value })}
            >
              {CYCLES.map((c) => (
                <MenuItem key={c} value={c}>
                  {c}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Company (optional)"
              value={form.company_id}
              onChange={(e) => setForm({ ...form, company_id: e.target.value })}
            >
              <MenuItem value="">None</MenuItem>
              {companies.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.name}
                </MenuItem>
              ))}
            </TextField>
            <DateField
              label="Next billing"
              value={form.next_billing}
              onChange={(val) => setForm({ ...form, next_billing: val })}
            />
            <TextField
              label="Remind days before"
              type="number"
              value={form.reminder_days_before}
              onChange={(e) => setForm({ ...form, reminder_days_before: Number(e.target.value) })}
              sx={{ gridColumn: { sm: "1 / -1" } }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={!form.name || !form.amount}>
            Add subscription
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
