import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useFormik } from "formik";
import * as Yup from "yup";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Grid from "@mui/material/Grid";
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
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import SavingsOutlinedIcon from "@mui/icons-material/SavingsOutlined";
import EmptyState from "../components/EmptyState.jsx";
import PageHeader from "../components/PageHeader.jsx";
import StatCard from "../components/StatCard.jsx";
import DataCard from "../components/DataCard.jsx";
import TableSkeleton from "../components/TableSkeleton.jsx";
import DateField from "../components/DateField.jsx";

import { fetchBankAccounts, createBankAccount, updateBankAccount, deleteBankAccount, createTransfer } from "../store/slices/bankAccountSlice.js";

const CURRENCY_SYMBOLS = { INR: "₹", USD: "$", EUR: "€", GBP: "£" };
const symbolFor = (currency) => CURRENCY_SYMBOLS[currency] || `${currency} `;

const ACCOUNT_TYPES = [
  { value: "checking", label: "Checking" },
  { value: "savings", label: "Savings" },
  { value: "credit_card", label: "Credit Card" },
  { value: "cash", label: "Cash" },
  { value: "investment", label: "Investment" },
  { value: "other", label: "Other" },
];

const EMPTY = {
  name: "",
  type: "checking",
  bank_name: "",
  account_number: "",
  iban: "",
  swift_bic: "",
  currency: "INR",
  balance: 0,
  is_active: true,
  notes: "",
};

export default function BankAccounts() {
  const dispatch = useDispatch();
  const { items, total, loading, error } = useSelector((s) => s.bankAccounts);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const formik = useFormik({
    initialValues: EMPTY,
    validationSchema: Yup.object({
      name: Yup.string().trim().required("Account name is required"),
      type: Yup.string().required("Account type is required"),
      currency: Yup.string().required("Currency is required"),
    }),
    onSubmit: async (values) => {
      const payload = { ...values, balance: Number(values.balance) || 0 };
      if (editing) {
        await dispatch(updateBankAccount({ id: editing.id, ...payload }));
      } else {
        await dispatch(createBankAccount(payload));
      }
      setDialogOpen(false);
      formik.resetForm();
      dispatch(fetchBankAccounts({ page: page + 1, page_size: rowsPerPage }));
    },
  });

  const transferFormik = useFormik({
    initialValues: {
      amount: "",
      from_account_id: "",
      to_account_id: "",
      date: "",
      description: "",
    },
    validationSchema: Yup.object({
      amount: Yup.number().typeError("Enter a valid amount").positive("Amount must be greater than 0").required("Amount is required"),
      from_account_id: Yup.string().required("From account is required"),
      to_account_id: Yup.string().required("To account is required"),
      date: Yup.string().required("Date is required"),
    }).test("different-accounts", "From and To accounts must be different", function (values) {
      return values.from_account_id !== values.to_account_id;
    }),
    onSubmit: async (values) => {
      const payload = {
        amount: Number(values.amount),
        from_account_id: Number(values.from_account_id),
        to_account_id: Number(values.to_account_id),
        date: values.date,
        description: values.description,
      };
      const result = await dispatch(createTransfer(payload));
      if (!result.error) {
        setTransferOpen(false);
        transferFormik.resetForm();
        dispatch(fetchBankAccounts({ page: page + 1, page_size: rowsPerPage }));
      }
    },
  });

  useEffect(() => {
    dispatch(fetchBankAccounts({ page: page + 1, page_size: rowsPerPage }));
  }, [dispatch, page, rowsPerPage]);

  useEffect(() => {
    if (!loading && items.length === 0 && total > 0) setPage(0);
  }, [items.length, total, loading]);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this bank account? Linked transactions will become unassigned.")) return;
    const result = await dispatch(deleteBankAccount(id));
    if (!result.error) {
      dispatch(fetchBankAccounts({ page: page + 1, page_size: rowsPerPage }));
    }
  };

  const handleFormClose = () => {
    setDialogOpen(false);
    setEditing(null);
    formik.resetForm();
    formik.setErrors({});
    formik.setTouched({});
  };

  const openAdd = () => {
    setEditing(null);
    formik.resetForm();
    formik.setErrors({});
    formik.setTouched({});
    setDialogOpen(true);
  };

  const openEdit = (a) => {
    setEditing(a);
    formik.setValues({
      name: a.name,
      type: a.type,
      bank_name: a.bank_name || "",
      account_number: a.account_number || "",
      iban: a.iban || "",
      swift_bic: a.swift_bic || "",
      currency: a.currency,
      balance: a.balance,
      is_active: a.is_active,
      notes: a.notes || "",
    });
    formik.setErrors({});
    formik.setTouched({});
    setDialogOpen(true);
  };

  const openTransfer = () => {
    transferFormik.resetForm();
    transferFormik.setErrors({});
    transferFormik.setTouched({});
    // Default to today
    const today = new Date().toISOString().split("T")[0];
    transferFormik.setFieldValue("date", today);
    setTransferOpen(true);
  };

  const handleTransferClose = () => {
    setTransferOpen(false);
    transferFormik.resetForm();
    transferFormik.setErrors({});
    transferFormik.setTouched({});
  };

  const typeLabel = (t) => ACCOUNT_TYPES.find((x) => x.value === t)?.label || t;
  const activeCount = items.filter((a) => a.is_active).length;
  const totalBalance = items.filter((a) => a.is_active).reduce((s, a) => s + Number(a.balance || 0), 0);

  return (
    <Box>
      <PageHeader
        title="Bank Accounts"
        description="Track your bank accounts, cards, and cash wallets"
        actions={
          <>
            <Button variant="outlined" startIcon={<SwapHorizIcon />} onClick={openTransfer}>
              Transfer
            </Button>
            <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}>
              Add Account
            </Button>
          </>
        }
      />

      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        <Grid item xs={6} sm={4}>
          <StatCard title="Accounts" value={total} currency={false} icon={<AccountBalanceIcon />} loading={loading} />
        </Grid>
        <Grid item xs={6} sm={4}>
          <StatCard title="Active" value={activeCount} currency={false} color="var(--fm-success)" icon={<SavingsOutlinedIcon />} loading={loading} />
        </Grid>
        <Grid item xs={12} sm={4}>
          <StatCard title="Total balance" value={totalBalance} icon={<AccountBalanceWalletIcon />} loading={loading} sub="active accounts" />
        </Grid>
      </Grid>

      <DataCard
        title="All accounts"
        subtitle={total ? `${total} ${total === 1 ? "account" : "accounts"}` : undefined}
      >
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>Type</TableCell>
                <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>Bank</TableCell>
                <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>Currency</TableCell>
                <TableCell align="right">Balance</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && items.length === 0 ? (
                <TableSkeleton columns={7} rows={4} />
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7}>
                    <EmptyState icon={<AccountBalanceWalletIcon />} title="No bank accounts yet" subtitle="Add a bank account to organize transactions by account." />
                  </TableCell>
                </TableRow>
              ) : (
                items.map((a) => (
                  <TableRow key={a.id} hover>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 650 }}>{a.name}</Typography>
                      {a.account_number && (
                        <Typography variant="caption" sx={{ color: "var(--fm-text-secondary)" }}>
                          •••• {a.account_number.slice(-4)}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>
                      <Chip label={typeLabel(a.type)} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>{a.bank_name || "—"}</TableCell>
                    <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>{a.currency}</TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" sx={{ fontWeight: 650, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
                        {symbolFor(a.currency)}{Number(a.balance).toFixed(2)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={a.is_active ? "Active" : "Inactive"} size="small" color={a.is_active ? "success" : "default"} />
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="Edit">
                        <IconButton size="small" onClick={() => openEdit(a)}>
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton size="small" onClick={() => handleDelete(a.id)} color="error">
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

      <Dialog open={dialogOpen} onClose={handleFormClose} maxWidth="sm" fullWidth>
        <DialogTitle>{editing ? "Edit Bank Account" : "Add Bank Account"}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2, pt: 0.5 }}>
            {error && (
              <Box sx={{ gridColumn: "1 / -1" }}>
                <Alert severity="error">{typeof error === 'string' ? error : 'An error occurred'}</Alert>
              </Box>
            )}
            <TextField
              label="Account Name"
              {...formik.getFieldProps("name")}
              error={formik.touched.name && Boolean(formik.errors.name)}
              helperText={formik.touched.name && formik.errors.name}
              fullWidth
            />
            <TextField
              select
              label="Account Type"
              {...formik.getFieldProps("type")}
              fullWidth
            >
              {ACCOUNT_TYPES.map((t) => (
                <MenuItem key={t.value} value={t.value}>{t.label}</MenuItem>
              ))}
            </TextField>
            <TextField
              label="Bank Name (optional)"
              {...formik.getFieldProps("bank_name")}
              fullWidth
            />
            <TextField
              label="Account Number (optional)"
              {...formik.getFieldProps("account_number")}
              fullWidth
            />
            <TextField
              label="IBAN (optional)"
              {...formik.getFieldProps("iban")}
              fullWidth
            />
            <TextField
              label="SWIFT/BIC (optional)"
              {...formik.getFieldProps("swift_bic")}
              fullWidth
            />
            <TextField
              select
              label="Currency"
              {...formik.getFieldProps("currency")}
              fullWidth
            >
              <MenuItem value="INR">INR (₹)</MenuItem>
              <MenuItem value="USD">USD ($)</MenuItem>
              <MenuItem value="EUR">EUR (€)</MenuItem>
              <MenuItem value="GBP">GBP (£)</MenuItem>
            </TextField>
            <TextField
              type="number"
              label="Current Balance"
              {...formik.getFieldProps("balance")}
              fullWidth
              inputProps={{ step: 0.01 }}
            />
            <TextField
              label="Notes"
              multiline
              minRows={2}
              {...formik.getFieldProps("notes")}
              fullWidth
              sx={{ gridColumn: { sm: "1 / -1" } }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleFormClose}>Cancel</Button>
          <Button variant="contained" onClick={formik.handleSubmit} disabled={!formik.isValid}>
            {editing ? "Save changes" : "Create account"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Transfer Dialog */}
      <Dialog open={transferOpen} onClose={handleTransferClose} maxWidth="sm" fullWidth>
        <DialogTitle>Transfer Between Accounts</DialogTitle>
        <DialogContent>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2, pt: 0.5 }}>
            {error && (
              <Box sx={{ gridColumn: "1 / -1" }}>
                <Alert severity="error">{typeof error === 'string' ? error : 'An error occurred'}</Alert>
              </Box>
            )}
            <TextField
              type="number"
              label="Amount (₹)"
              {...transferFormik.getFieldProps("amount")}
              fullWidth
              error={transferFormik.touched.amount && Boolean(transferFormik.errors.amount)}
              helperText={transferFormik.touched.amount && transferFormik.errors.amount}
              inputProps={{ step: 0.01, min: 0.01 }}
            />
            <DateField
              label="Date"
              value={transferFormik.values.date}
              onChange={(val) => transferFormik.setFieldValue("date", val)}
              fullWidth
              error={transferFormik.touched.date && Boolean(transferFormik.errors.date)}
              helperText={transferFormik.touched.date && transferFormik.errors.date}
            />
            <TextField
              select
              label="From Account"
              {...transferFormik.getFieldProps("from_account_id")}
              fullWidth
              error={transferFormik.touched.from_account_id && Boolean(transferFormik.errors.from_account_id)}
              helperText={transferFormik.touched.from_account_id && transferFormik.errors.from_account_id}
            >
              <MenuItem value="">Select account</MenuItem>
              {items.map((a) => (
                <MenuItem key={a.id} value={a.id}>
                  {a.name} {a.account_number ? `•••• ${a.account_number.slice(-4)}` : ""} ({symbolFor(a.currency)}{Number(a.balance).toFixed(2)})
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="To Account"
              {...transferFormik.getFieldProps("to_account_id")}
              fullWidth
              error={transferFormik.touched.to_account_id && Boolean(transferFormik.errors.to_account_id)}
              helperText={transferFormik.touched.to_account_id && transferFormik.errors.to_account_id}
            >
              <MenuItem value="">Select account</MenuItem>
              {items.map((a) => (
                <MenuItem key={a.id} value={a.id}>
                  {a.name} {a.account_number ? `•••• ${a.account_number.slice(-4)}` : ""} ({symbolFor(a.currency)}{Number(a.balance).toFixed(2)})
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Description (optional)"
              {...transferFormik.getFieldProps("description")}
              fullWidth
              sx={{ gridColumn: { sm: "1 / -1" } }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleTransferClose}>Cancel</Button>
          <Button variant="contained" onClick={transferFormik.handleSubmit} disabled={!transferFormik.isValid}>
            Transfer
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}