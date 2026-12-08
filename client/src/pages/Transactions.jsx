import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import CardContent from "@mui/material/CardContent";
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
import Alert from "@mui/material/Alert";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import EmptyState from "../components/EmptyState.jsx";
import DateField from "../components/DateField.jsx";
import DataCard from "../components/DataCard.jsx";
import FilterBar from "../components/FilterBar.jsx";
import TableSkeleton from "../components/TableSkeleton.jsx";

import { fetchTransactions, createTransaction, updateTransaction, deleteTransaction } from "../store/slices/transactionsSlice.js";
import { fetchStats } from "../store/slices/dashboardSlice.js";
import { fetchCompanies } from "../store/slices/companiesSlice.js";
import { fetchProjects } from "../store/slices/projectsSlice.js";
import { fetchBankAccounts } from "../store/slices/bankAccountSlice.js";
import PageHeader from "../components/PageHeader.jsx";
import { todayISO } from "../utils/timezone.js";

const DEFAULT_CATEGORIES = [
  "Food", "Transport", "Bills", "Shopping", "Entertainment", "Health",
  "Education", "Rent", "Subscriptions", "Salary", "Investment", "Other",
];

function formatDate(value) {
  if (!value) return "\u2014";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function Transactions() {
  const dispatch = useDispatch();
  const { items, total, loading, error } = useSelector((s) => s.transactions);
  const categories = useSelector((s) => (s.dashboard.stats?.categories || []).map((c) => c.name));
  const companies = useSelector((s) => s.companies.items);
  const projects = useSelector((s) => s.projects.items);
  const bankAccounts = useSelector((s) => s.bankAccounts.items);
  const activeCategories = categories.length ? categories : DEFAULT_CATEGORIES;
  const navigate = useNavigate();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [filters, setFilters] = useState({
    type: "",
    category: "",
    company_id: "",
    bank_account_id: "",
    start_date: "",
    end_date: "",
  });

  const hasActiveFilters = Object.values(filters).some(Boolean);

  const handleFilterChange = (field) => (e) => {
    setFilters((f) => ({ ...f, [field]: e.target.value }));
    setPage(0);
  };

  const handleClearFilters = () => {
    setFilters({ type: "", category: "", company_id: "", bank_account_id: "", start_date: "", end_date: "" });
    setPage(0);
  };

  const formik = useFormik({
    initialValues: {
      amount: "",
      type: "debit",
      category: "Food",
      company_id: "",
      project_id: "",
      bank_account_id: "",
      description: "",
      date: todayISO(),
    },
    validationSchema: Yup.object({
      amount: Yup.number()
        .typeError("Enter a valid amount")
        .positive("Amount must be greater than 0")
        .required("Amount is required"),
    }),
    onSubmit: async (values) => {
      const payload = {
        ...values,
        company_id: values.company_id ? Number(values.company_id) : null,
        project_id: values.project_id ? Number(values.project_id) : null,
        bank_account_id: values.bank_account_id ? Number(values.bank_account_id) : null,
      };
      if (editing) {
        const result = await dispatch(updateTransaction({ id: editing.id, ...payload }));
        if (!result.error) {
          setDialogOpen(false);
          setEditing(null);
          formik.resetForm();
          dispatch(fetchTransactions({ page: page + 1, page_size: rowsPerPage }));
          dispatch(fetchStats());
          dispatch(fetchBankAccounts({ page_size: 500 }));
        }
      } else {
        const result = await dispatch(createTransaction(payload));
        if (!result.error) {
          setDialogOpen(false);
          formik.resetForm();
          dispatch(fetchTransactions({ page: page + 1, page_size: rowsPerPage }));
          dispatch(fetchStats());
          dispatch(fetchBankAccounts({ page_size: 500 }));
        }
      }
    },
  });

  useEffect(() => {
    const params = { page: page + 1, page_size: rowsPerPage };
    if (filters.type) params.type = filters.type;
    if (filters.category) params.category = filters.category;
    if (filters.company_id) params.company_id = Number(filters.company_id);
    if (filters.bank_account_id) params.bank_account_id = Number(filters.bank_account_id);
    if (filters.start_date) params.start_date = filters.start_date;
    if (filters.end_date) params.end_date = filters.end_date;
    dispatch(fetchTransactions(params));
    dispatch(fetchStats());
    dispatch(fetchCompanies({ page_size: 500 }));
    dispatch(fetchProjects({ page_size: 500 }));
    dispatch(fetchBankAccounts({ page_size: 500 }));
  }, [dispatch, page, rowsPerPage, filters]);

  useEffect(() => {
    if (!loading && items.length === 0 && total > 0) setPage(0);
  }, [items.length, total, loading]);

  const handleDelete = async (id) => {
    const result = await dispatch(deleteTransaction(id));
    if (!result.error) {
      dispatch(fetchStats());
      dispatch(fetchTransactions({ page: page + 1, page_size: rowsPerPage }));
      dispatch(fetchBankAccounts({ page_size: 500 }));
    }
  };

  const openEdit = (t) => {
    setEditing(t);
    formik.setValues({
      amount: t.amount,
      type: t.type,
      category: t.category,
      company_id: t.company_id || "",
      project_id: t.project_id || "",
      bank_account_id: t.bank_account_id || "",
      description: t.description || "",
      date: t.date,
    });
    formik.setErrors({});
    formik.setTouched({});
    setDialogOpen(true);
  };

  const handleFormClose = () => {
    setDialogOpen(false);
    setEditing(null);
    formik.resetForm();
    formik.setErrors({});
    formik.setTouched({});
  };

  const companyName = (id) => companies.find((c) => c.id === id)?.name || "";
  const projectName = (id) => projects.find((p) => p.id === id)?.name || "";

  return (
    <Box>
      <PageHeader
        title="Transactions"
        description="Every credit and debit"
        actions={
          <>
            <Button variant="outlined" startIcon={<SmartToyIcon />} onClick={() => navigate("/ai")}>
              AI Add
            </Button>
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
              Add Transaction
            </Button>
          </>
        }
      />

      <FilterBar onClear={handleClearFilters} showClear={hasActiveFilters}>
        <TextField
          select
          label="Type"
          value={filters.type}
          onChange={handleFilterChange("type")}
          size="small"
          sx={{ minWidth: 130 }}
        >
          <MenuItem value="">All types</MenuItem>
          <MenuItem value="credit">Credit</MenuItem>
          <MenuItem value="debit">Debit</MenuItem>
          <MenuItem value="transfer">Transfer</MenuItem>
        </TextField>
        <TextField
          select
          label="Category"
          value={filters.category}
          onChange={handleFilterChange("category")}
          size="small"
          sx={{ minWidth: 140 }}
        >
          <MenuItem value="">All categories</MenuItem>
          {activeCategories.map((c) => (
            <MenuItem key={c} value={c}>{c}</MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="Company"
          value={filters.company_id}
          onChange={handleFilterChange("company_id")}
          size="small"
          sx={{ minWidth: 150 }}
        >
          <MenuItem value="">All companies</MenuItem>
          {companies.map((c) => (
            <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="Account"
          value={filters.bank_account_id}
          onChange={handleFilterChange("bank_account_id")}
          size="small"
          sx={{ minWidth: 160 }}
        >
          <MenuItem value="">All accounts</MenuItem>
          {bankAccounts.map((a) => (
            <MenuItem key={a.id} value={a.id}>
              {a.name} {a.account_number ? `•••• ${a.account_number.slice(-4)}` : ""}
            </MenuItem>
          ))}
        </TextField>
        <Box sx={{ width: 150 }}>
          <DateField
            label="From"
            value={filters.start_date}
            onChange={(v) => { setFilters((f) => ({ ...f, start_date: v })); setPage(0); }}
          />
        </Box>
        <Box sx={{ width: 150 }}>
          <DateField
            label="To"
            value={filters.end_date}
            onChange={(v) => { setFilters((f) => ({ ...f, end_date: v })); setPage(0); }}
          />
        </Box>
      </FilterBar>

      <DataCard
        title="Ledger"
        subtitle={`${total} transaction${total === 1 ? "" : "s"}`}
      >
        <CardContent sx={{ p: 0, "&:last-child": { pb: 0 } }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Description</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell sx={{ display: { xs: "none", lg: "table-cell" } }}>Company</TableCell>
                  <TableCell sx={{ display: { xs: "none", lg: "table-cell" } }}>Project</TableCell>
                  <TableCell sx={{ display: { xs: "none", lg: "table-cell" } }}>Account</TableCell>
                  <TableCell align="right">Amount</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading && items.length === 0 ? (
                  <TableSkeleton columns={8} rows={5} />
                ) : items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} sx={{ p: 0 }}>
                      <EmptyState icon={<ReceiptLongIcon />} title="No transactions yet" subtitle="Add a transaction to start tracking income and expenses." />
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((t) => (
                      <TableRow key={t.id} hover>
                        <TableCell sx={{ whiteSpace: "nowrap", color: "var(--fm-text-secondary)" }}>{formatDate(t.date)}</TableCell>
                        <TableCell sx={{ minWidth: 180, maxWidth: 340 }}>
                          {t.description || "\u2014"}
                          {t.is_ai_categorized && (
                            <Typography variant="caption" color="primary" sx={{ ml: 1, fontWeight: 700 }}>
                              AI
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Chip label={t.category || "Other"} size="small" variant="outlined" />
                        </TableCell>
                        <TableCell sx={{ display: { xs: "none", lg: "table-cell" } }}>
                          {t.company_id ? (
                            <Typography sx={{ fontSize: 12.5, color: "var(--fm-text-secondary)" }}>
                              {companyName(t.company_id)}
                            </Typography>
                          ) : (
                            "\u2014"
                          )}
                        </TableCell>
                        <TableCell sx={{ display: { xs: "none", lg: "table-cell" } }}>
                          {t.project_id ? (
                            <Typography sx={{ fontSize: 12.5, color: "var(--fm-text-secondary)" }}>
                              {projectName(t.project_id)}
                            </Typography>
                          ) : (
                            "\u2014"
                          )}
                        </TableCell>
                        <TableCell sx={{ display: { xs: "none", lg: "table-cell" } }}>
                          {t.bank_account_id ? (
                            <Typography sx={{ fontSize: 12.5, color: "var(--fm-text-secondary)" }}>
                              {bankAccounts.find((a) => a.id === t.bank_account_id)?.name || "Account"}
                            </Typography>
                          ) : (
                            "\u2014"
                          )}
                        </TableCell>
                        <TableCell align="right">
                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: 700,
                              fontVariantNumeric: "tabular-nums",
                              whiteSpace: "nowrap",
                              color: t.direction === "incoming" ? "var(--fm-success)" : "var(--fm-danger)",
                            }}
                          >
                            {t.direction === "incoming" ? "+" : "\u2212"}₹{Number(t.amount).toFixed(2)}
                          </Typography>
                        </TableCell>
                        <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                          <Tooltip title="Edit">
                            <IconButton size="small" onClick={() => openEdit(t)} color="primary">
                              <EditOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete">
                            <IconButton size="small" onClick={() => handleDelete(t.id)} color="error">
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
        </CardContent>
      </DataCard>

      <Dialog open={dialogOpen} onClose={handleFormClose} maxWidth="sm" fullWidth>
        <DialogTitle>{editing ? "Edit Transaction" : "Add Transaction"}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 0.5 }}>
            {error && <Alert severity="error">{typeof error === 'string' ? error : 'An error occurred'}</Alert>}
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
              <TextField
                select
                label="Type"
                {...formik.getFieldProps("type")}
                size="small"
                fullWidth
              >
                <MenuItem value="debit">Debit (Spend)</MenuItem>
                <MenuItem value="credit">Credit (Income)</MenuItem>
              </TextField>
              <TextField
                label="Amount (₹)"
                type="number"
                {...formik.getFieldProps("amount")}
                size="small"
                fullWidth
                error={formik.touched.amount && Boolean(formik.errors.amount)}
                helperText={formik.touched.amount && formik.errors.amount}
              />
              <TextField
                select
                label="Category"
                {...formik.getFieldProps("category")}
                size="small"
                fullWidth
              >
                {activeCategories.map((c) => (
                  <MenuItem key={c} value={c}>
                    {c}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Bank Account (optional)"
                {...formik.getFieldProps("bank_account_id")}
                size="small"
                fullWidth
              >
                <MenuItem value="">None</MenuItem>
                {bankAccounts.map((a) => (
                  <MenuItem key={a.id} value={a.id}>
                    {a.name} {a.account_number ? `•••• ${a.account_number.slice(-4)}` : ""}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Company (optional)"
                {...formik.getFieldProps("company_id")}
                onChange={(e) => {
                  formik.setFieldValue("company_id", e.target.value);
                  formik.setFieldValue("project_id", "");
                }}
                size="small"
                fullWidth
              >
                <MenuItem value="">None</MenuItem>
                {companies.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.name}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Project (optional)"
                {...formik.getFieldProps("project_id")}
                size="small"
                fullWidth
                disabled={!formik.values.company_id}
              >
                <MenuItem value="">None</MenuItem>
                {projects
                  .filter((p) => !formik.values.company_id || p.company_id === Number(formik.values.company_id))
                  .map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      {p.name}
                    </MenuItem>
                  ))}
              </TextField>
            </Box>
            <TextField
              label="Description"
              {...formik.getFieldProps("description")}
              size="small"
              fullWidth
            />
            <DateField
              label="Date"
              value={formik.values.date}
              onChange={(val) => formik.setFieldValue("date", val)}
              fullWidth
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={handleFormClose}>Cancel</Button>
          <Button variant="contained" onClick={formik.handleSubmit} disabled={!formik.isValid}>
            {editing ? "Save changes" : "Add transaction"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
