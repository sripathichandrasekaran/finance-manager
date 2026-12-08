import React, { useState, useEffect, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import {
  Box,
  Grid,
  Card,
  CardContent,
  LinearProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Button,
  IconButton,
  Typography,
  Tooltip,
  TablePagination,
  Alert,
  Skeleton,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import SavingsOutlinedIcon from '@mui/icons-material/SavingsOutlined';
import EmptyState from '../components/EmptyState.jsx';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import SectionCard from '../components/SectionCard.jsx';
import {
  fetchBudgets,
  createBudget,
  deleteBudget,
  clearError,
} from '../store/slices/budgetsSlice';
import { fetchStats } from '../store/slices/dashboardSlice';

const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function getLast12Months() {
  const months = [];
  const now = new Date();
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ year: d.getFullYear(), month: d.getMonth() + 1 });
  }
  return months;
}

const BudgetPlanner = () => {
  const dispatch = useDispatch();
  const { items: budgets = [], total, loading, error } = useSelector((state) => state.budgets);
  const { stats } = useSelector((state) => state.dashboard);

  const categoryMap = useMemo(() => {
    if (!stats) return {};
    const map = {};
    if (Array.isArray(stats.categories)) {
      stats.categories.forEach((c) => {
        if (c.id && c.name) {
          map[c.name] = c.id;
        } else if (typeof c === 'string') {
          map[c] = null;
        }
      });
    }
    return map;
  }, [stats]);

  const categoryNames = useMemo(() => Object.keys(categoryMap), [categoryMap]);

  const last12 = useMemo(() => getLast12Months(), []);
  const current = last12[0];

  const [selectedMonth, setSelectedMonth] = useState(current.month);
  const [selectedYear, setSelectedYear] = useState(current.year);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const formik = useFormik({
    initialValues: { category: '', amount: '', month: current.month, year: current.year },
    validationSchema: Yup.object({
      category: Yup.string().required('Category is required'),
      amount: Yup.number()
        .typeError('Enter a valid amount')
        .positive('Amount must be greater than 0')
        .required('Amount is required'),
    }),
    onSubmit: async (values) => {
      const catId = categoryMap[values.category];
      if (catId === undefined) return;

      setSubmitting(true);
      const result = await dispatch(
        createBudget({
          category_id: catId,
          amount: Number(values.amount),
          month: Number(values.month),
          year: Number(values.year),
        })
      );
      setSubmitting(false);

      if (!result.error) {
        setDialogOpen(false);
        formik.resetForm();
        dispatch(fetchBudgets({ year: selectedYear, month: selectedMonth, page_size: 300 }));
      }
    },
  });

  useEffect(() => {
    dispatch(fetchBudgets({ year: selectedYear, month: selectedMonth, page_size: 300 }));
  }, [dispatch, selectedYear, selectedMonth]);

  useEffect(() => {
    dispatch(fetchStats());
  }, [dispatch]);

  useEffect(() => {
    formik.setFieldValue('month', selectedMonth);
    formik.setFieldValue('year', selectedYear);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMonth, selectedYear]);

  const totalBudgeted = budgets.reduce((s, b) => s + Number(b.amount), 0);
  const totalSpent = budgets.reduce((s, b) => s + Number(b.spent || 0), 0);
  const totalRemaining = totalBudgeted - totalSpent;

  const handleDelete = (id) => {
    dispatch(deleteBudget(id)).then(() => {
      dispatch(fetchBudgets({ year: selectedYear, month: selectedMonth, page_size: 300 }));
    });
  };

  const handleClose = () => {
    setDialogOpen(false);
    formik.resetForm();
    formik.setErrors({});
    dispatch(clearError());
  };

  const years = useMemo(() => {
    const y = current.year;
    return [y + 1, y, y - 1, y - 2];
  }, [current.year]);

  return (
    <Box>
      <PageHeader
        title="Budget Planner"
        description="Plan and track your monthly spending limits"
        actions={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setDialogOpen(true)}
          >
            Add Budget
          </Button>
        }
      />

      <Box sx={{ display: 'flex', gap: 1.5, mb: 2 }}>
        <TextField
          select
          label="Month"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(Number(e.target.value))}
          size="small"
          sx={{ minWidth: 140 }}
        >
          {last12.map((m) => (
            <MenuItem key={`${m.year}-${m.month}`} value={m.month}>
              {monthNames[m.month - 1]} {m.year}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="Year"
          value={selectedYear}
          onChange={(e) => setSelectedYear(Number(e.target.value))}
          size="small"
          sx={{ minWidth: 100 }}
        >
          {years.map((y) => (
            <MenuItem key={y} value={y}>
              {y}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        <Grid item xs={12} sm={4}>
          <StatCard title="Total Budgeted" value={totalBudgeted} icon={<AccountBalanceWalletIcon />} color="var(--fm-primary)" loading={loading} />
        </Grid>
        <Grid item xs={12} sm={4}>
          <StatCard title="Total Spent" value={totalSpent} icon={<TrendingDownIcon />} color="var(--fm-warning)" loading={loading} />
        </Grid>
        <Grid item xs={12} sm={4}>
          <StatCard title="Remaining" value={totalRemaining} icon={<SavingsOutlinedIcon />} color={totalRemaining >= 0 ? 'var(--fm-success)' : 'var(--fm-danger)'} loading={loading} />
        </Grid>
      </Grid>

      <SectionCard
        title={`Budgets · ${monthNames[selectedMonth - 1]} ${selectedYear}`}
        action={total ? <Typography className="fm-micro" sx={{ color: "var(--fm-text-soft)" }}>{total} set</Typography> : undefined}
      >
        {loading && budgets.length === 0 ? (
          <Grid container spacing={1.5}>
            {[0, 1, 2].map((i) => (
              <Grid item xs={12} sm={6} md={4} key={i}>
                <Skeleton variant="rounded" height={132} sx={{ borderRadius: "var(--fm-radius-lg)" }} />
              </Grid>
            ))}
          </Grid>
        ) : budgets.length === 0 ? (
          <EmptyState
            icon={<AccountBalanceWalletIcon />}
            title="No budgets set"
            subtitle="Create budgets to track your spending limits."
          />
        ) : (
          <Grid container spacing={1.5}>
            {budgets
              .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
              .map((b) => {
              const spent = Number(b.spent || 0);
              const amount = Number(b.amount);
              const pct = amount > 0 ? Math.min((spent / amount) * 100, 100) : 0;
              const over = spent > amount;
              const remaining = amount - spent;

              return (
                <Grid item xs={12} sm={6} md={4} key={b.id}>
                  <Card sx={{ height: "100%" }}>
                    <CardContent>
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          mb: 1.5,
                        }}
                      >
                        <Typography
                          sx={{
                            fontSize: '14px',
                            fontWeight: 650,
                            color: 'var(--fm-text-primary)',
                          }}
                        >
                          {b.category_name || `Category #${b.category_id}`}
                        </Typography>
                        <Tooltip title="Delete budget">
                          <IconButton
                            size="small"
                            onClick={() => handleDelete(b.id)}
                            sx={{
                              color: 'var(--fm-text-secondary)',
                              '&:hover': { color: 'var(--fm-danger)' },
                            }}
                          >
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>

                      <Typography
                        sx={{ fontSize: '12px', color: 'var(--fm-text-secondary)', mb: 1.5 }}
                      >
                        Spent: ₹{spent.toLocaleString()} / ₹{amount.toLocaleString()}
                      </Typography>

                      <LinearProgress
                        variant="determinate"
                        value={pct}
                        sx={{
                          height: 6,
                          borderRadius: 3,
                          backgroundColor: 'var(--fm-bg-secondary)',
                          mb: 1.5,
                          '& .MuiLinearProgress-bar': {
                            borderRadius: 3,
                            backgroundColor: over ? 'var(--fm-danger)' : 'var(--fm-success)',
                          },
                        }}
                      />

                      <Typography
                        sx={{
                          fontSize: '12px',
                          color: over ? 'var(--fm-danger)' : 'var(--fm-success)',
                          fontWeight: 600,
                        }}
                      >
                        {over ? 'Over by ' : 'Remaining: '}₹{Math.abs(remaining).toLocaleString()}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        )}

        {budgets.length > 0 && (
          <TablePagination
            component="div"
            count={total}
            page={page}
            onPageChange={(e, p) => setPage(p)}
            rowsPerPage={rowsPerPage}
            rowsPerPageOptions={[5, 10, 25]}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            sx={{ mt: 1.5, borderTop: "1px solid var(--fm-card-border)" }}
          />
        )}
      </SectionCard>

      <Dialog
        open={dialogOpen}
        onClose={handleClose}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Add Budget</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 0.5, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
            {error && (
              <Box sx={{ gridColumn: "1 / -1" }}>
                <Alert severity="error" onClose={() => dispatch(clearError())}>{error}</Alert>
              </Box>
            )}

            {categoryNames.length === 0 ? (
              <Alert severity="info" sx={{ gridColumn: "1 / -1" }}>
                No categories available. Add a transaction first to create categories.
              </Alert>
            ) : (
              <TextField
                select
                label="Category"
                {...formik.getFieldProps('category')}
                fullWidth
                error={formik.touched.category && Boolean(formik.errors.category)}
                helperText={formik.touched.category && formik.errors.category}
                sx={{ gridColumn: { sm: '1 / -1' } }}
              >
                {categoryNames.map((cat) => (
                  <MenuItem key={cat} value={cat}>
                    {cat}
                  </MenuItem>
                ))}
              </TextField>
            )}

            <TextField
              label="Amount"
              type="number"
              {...formik.getFieldProps('amount')}
              fullWidth
              inputProps={{ min: 0 }}
              error={formik.touched.amount && Boolean(formik.errors.amount)}
              helperText={formik.touched.amount && formik.errors.amount}
              sx={{ gridColumn: { sm: '1 / -1' } }}
            />

            <TextField
              select
              label="Month"
              {...formik.getFieldProps('month')}
              fullWidth
            >
              {monthNames.map((name, i) => (
                <MenuItem key={i + 1} value={i + 1}>
                  {name}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Year"
              {...formik.getFieldProps('year')}
              fullWidth
            >
              {years.map((y) => (
                <MenuItem key={y} value={y}>
                  {y}
                </MenuItem>
              ))}
            </TextField>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} sx={{ color: 'var(--fm-text-secondary)' }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={formik.handleSubmit}
            disabled={submitting || categoryNames.length === 0 || !formik.isValid}
          >
            {submitting ? 'Adding...' : 'Add budget'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default BudgetPlanner;
