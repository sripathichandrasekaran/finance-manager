import React, { useEffect, useState, useMemo } from "react";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Chip from "@mui/material/Chip";
import Skeleton from "@mui/material/Skeleton";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import SubscriptionsOutlinedIcon from "@mui/icons-material/SubscriptionsOutlined";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import InsightsOutlinedIcon from "@mui/icons-material/InsightsOutlined";
import ShowChartIcon from "@mui/icons-material/ShowChart";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import PageHeader from "../components/PageHeader.jsx";
import SectionCard from "../components/SectionCard.jsx";
import StatCard from "../components/StatCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import api from "../services/api.js";
import { currentMonthISO, buildMonthOptions } from "../utils/timezone.js";

const MONTH_OPTIONS = buildMonthOptions();

const MONTH_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export default function Reports() {
  const [month, setMonth] = useState(() => currentMonthISO());
  const [pnl, setPnl] = useState(null);
  const [annual, setAnnual] = useState(null);
  const [cashflow, setCashflow] = useState(null);
  const [tax, setTax] = useState(null);
  const [taxRate, setTaxRate] = useState(5);
  const [loadingPnl, setLoadingPnl] = useState(false);
  const [loadingAnnual, setLoadingAnnual] = useState(false);

  const currentYear = useMemo(() => Number(month.split("-")[0]), [month]);

  useEffect(() => {
    let cancelled = false;
    setLoadingPnl(true);
    api
      .get("/reports/pnl", { params: { year: Number(month.split("-")[0]), month: Number(month.split("-")[1]) } })
      .then((res) => {
        if (!cancelled) setPnl(res.data);
      })
      .catch(() => {
        if (!cancelled) setPnl(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingPnl(false);
      });
    return () => {
      cancelled = true;
    };
  }, [month]);

  useEffect(() => {
    let cancelled = false;
    setLoadingAnnual(true);
    api
      .get("/reports/annual", { params: { year: currentYear } })
      .then((res) => {
        if (!cancelled) setAnnual(res.data);
      })
      .catch(() => {
        if (!cancelled) setAnnual(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingAnnual(false);
      });
    return () => {
      cancelled = true;
    };
  }, [currentYear]);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/reports/cashflow")
      .then((res) => {
        if (!cancelled) setCashflow(res.data);
      })
      .catch(() => {
        if (!cancelled) setCashflow(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/reports/tax-estimate", {
        params: { year: Number(month.split("-")[0]), month: Number(month.split("-")[1]), income_tax_rate: Number(taxRate) },
      })
      .then((res) => {
        if (!cancelled) setTax(res.data);
      })
      .catch(() => {
        if (!cancelled) setTax(null);
      });
    return () => {
      cancelled = true;
    };
  }, [month, taxRate]);

  const income = pnl?.income ?? 0;
  const expenses = pnl?.total_expenses ?? 0;
  const paidSubscriptions = pnl?.paid_subscriptions ?? 0;
  const netProfit = pnl?.net_profit ?? income - expenses;
  const breakdown = pnl?.expenses ?? [];

  const annualData = useMemo(() => {
    if (!annual?.months || !Array.isArray(annual.months)) return [];
    return annual.months.map((m) => ({
      name: MONTH_SHORT[(m.month || 1) - 1] || `M${m.month}`,
      income: Number(m.income) || 0,
      expenses: Number(m.expenses) || 0,
    }));
  }, [annual]);

  const hasAnnualData = annualData.length > 0 && annualData.some((d) => d.income > 0 || d.expenses > 0);

  return (
    <Box>
      <PageHeader
        title="Reports"
        description="Profit & loss summaries and annual trends"
        actions={
          <TextField
            select
            size="small"
            label="Month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            sx={{ minWidth: 180 }}
          >
            {MONTH_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </TextField>
        }
      />

      {/* P&L Summary Cards */}
      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        <Grid item xs={6} md={3}>
          <StatCard title="Income" value={income} color="var(--fm-success)" icon={<TrendingUpIcon />} loading={loadingPnl} />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard title="Expenses" value={expenses} color="var(--fm-danger)" icon={<TrendingDownIcon />} loading={loadingPnl} />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard title="Paid Subscriptions" value={paidSubscriptions} color="var(--fm-warning)" icon={<SubscriptionsOutlinedIcon />} loading={loadingPnl} />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard
            title="Net Profit"
            value={netProfit}
            color={netProfit >= 0 ? "var(--fm-success)" : "var(--fm-danger)"}
            icon={<AccountBalanceWalletIcon />}
            loading={loadingPnl}
          />
        </Grid>
      </Grid>

      {/* Expenses Breakdown & Annual Chart */}
      <Grid container spacing={2}>
        <Grid item xs={12} md={5}>
          <SectionCard title="Expenses Breakdown" sx={{ minHeight: 330 }}>
            {loadingPnl ? (
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, mt: 1 }}>
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} variant="rounded" height={36} />
                ))}
              </Box>
            ) : breakdown.length === 0 ? (
              <EmptyState
                icon={<InsightsOutlinedIcon />}
                title="No expenses for this month"
                subtitle="Expense breakdown will appear here once transactions are recorded."
              />
            ) : (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Category</TableCell>
                      <TableCell align="right">Amount</TableCell>
                      <TableCell align="right">% of Total</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {breakdown.map((row) => {
                      const pct = expenses > 0 ? ((Number(row.amount) / expenses) * 100).toFixed(1) : "0.0";
                      return (
                        <TableRow key={row.category || "other"} hover>
                          <TableCell>
                            <Chip label={row.category || "Other"} size="small" variant="outlined" />
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: 650, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
                            ₹{Number(row.amount).toFixed(2)}
                          </TableCell>
                          <TableCell align="right" sx={{ color: "var(--fm-text-secondary)", fontVariantNumeric: "tabular-nums" }}>
                            {pct}%
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </SectionCard>
        </Grid>

        <Grid item xs={12} md={7}>
          <SectionCard
            title={`Annual Summary \u2014 ${currentYear}`}
            sx={{ minHeight: 330 }}
          >
            {loadingAnnual ? (
              <Box sx={{ height: 250, display: "grid", placeItems: "center" }}>
                <Skeleton variant="rounded" width="100%" height={250} />
              </Box>
            ) : !hasAnnualData ? (
              <EmptyState
                icon={<ShowChartIcon />}
                title={`No data for ${currentYear}`}
                subtitle="Annual income and expenses will appear once transactions are recorded."
              />
            ) : (
              <Box>
                <Box sx={{ display: "flex", gap: 2, mb: 1.5 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                    <Box sx={{ width: 10, height: 10, borderRadius: "2px", bgcolor: "var(--fm-success)" }} />
                    <Typography variant="caption" sx={{ color: "var(--fm-text-secondary)" }}>
                      Income
                    </Typography>
                  </Box>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                    <Box sx={{ width: 10, height: 10, borderRadius: "2px", bgcolor: "var(--fm-danger)" }} />
                    <Typography variant="caption" sx={{ color: "var(--fm-text-secondary)" }}>
                      Expenses
                    </Typography>
                  </Box>
                </Box>
                <Box sx={{ height: 250 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={annualData}
                      margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                    >
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: "var(--fm-text-soft)" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: "var(--fm-text-soft)" }}
                        axisLine={false}
                        tickLine={false}
                        width={48}
                      />
                      <Tooltip
                        formatter={(v, name) => [`₹${Number(v).toFixed(2)}`, name === "income" ? "Income" : "Expenses"]}
                        contentStyle={{
                          borderRadius: "var(--fm-radius-sm)",
                          border: "1px solid var(--fm-card-border)",
                          backgroundColor: "var(--fm-surface)",
                          fontSize: 12,
                          boxShadow: "var(--fm-shadow-lg)",
                        }}
                        cursor={{ fill: "var(--fm-black-04)" }}
                      />
                      <Bar
                        dataKey="income"
                        fill="var(--fm-success)"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={32}
                        name="Income"
                      />
                      <Bar
                        dataKey="expenses"
                        fill="var(--fm-danger)"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={32}
                        name="Expenses"
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              </Box>
            )}
          </SectionCard>
        </Grid>
      </Grid>

      {/* Cash Flow Projection */}
      <Grid container spacing={2} sx={{ mt: 0 }}>
        <Grid item xs={12} md={7}>
          <SectionCard title="Cash Flow Projection" sx={{ minHeight: 240 }}>
            {!cashflow ? (
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, mt: 1 }}>
                {[1, 2, 3].map((i) => <Skeleton key={i} variant="rounded" height={40} />)}
              </Box>
            ) : (
              <Box>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    py: 1.25,
                    borderRadius: "var(--fm-radius-sm)",
                    bgcolor: "var(--fm-black-02)",
                    border: "1px solid var(--fm-card-border)",
                    px: 1.75,
                  }}
                >
                  <Typography variant="body2" sx={{ color: "var(--fm-text-secondary)" }}>
                    Current cash
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                    ₹{Number(cashflow?.current_cash).toFixed(2)}
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", mt: 1.5 }}>
                  {(cashflow?.buckets || []).map((b) => {
                    const color = b.projected_balance >= 0 ? "var(--fm-success)" : "var(--fm-danger)";
                    return (
                      <Card key={b.days} sx={{ width: "100%", minWidth: "180px", flexBasis: "30%" }}>
                        <CardContent sx={{ p: 1.75, "&:last-child": { pb: 1.75 } }}>
                          <Typography className="fm-micro" sx={{ color: "var(--fm-text-soft)" }}>
                            {b.days}-day view
                          </Typography>
                          <Typography sx={{ fontWeight: 750, fontSize: "18px", color, mt: 0.75, fontVariantNumeric: "tabular-nums" }}>
                            ₹{Number(b.projected_balance).toFixed(2)}
                          </Typography>
                          <Typography variant="caption" sx={{ color: "var(--fm-text-secondary)", display: "block", mt: 0.5 }}>
                            In +₹{Number(b.incoming).toFixed(2)} / Out −₹{Number(b.outgoing).toFixed(2)}
                          </Typography>
                        </CardContent>
                      </Card>
                    );
                  })}
                </Box>
              </Box>
            )}
          </SectionCard>
        </Grid>

        <Grid item xs={12} md={5}>
          <SectionCard
            title="Tax / GST Estimate"
            action={
              <TextField
                size="small"
                type="number"
                label="Tax rate %"
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
                inputProps={{ min: 0, step: 0.5 }}
                sx={{ width: 118 }}
              />
            }
            sx={{ minHeight: 240 }}
          >
            {!tax ? (
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, mt: 1 }}>
                {[1, 2, 3].map((i) => <Skeleton key={i} variant="rounded" height={36} />)}
              </Box>
            ) : (
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <Typography variant="body2" sx={{ color: "var(--fm-text-secondary)" }}>GST collectible</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>₹{Number(tax?.gst_collectible).toFixed(2)}</Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <Typography variant="body2" sx={{ color: "var(--fm-text-secondary)" }}>Receipts (income)</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 650, fontVariantNumeric: "tabular-nums" }}>₹{Number(tax?.receipts).toFixed(2)}</Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <Typography variant="body2" sx={{ color: "var(--fm-text-secondary)" }}>Deductible expenses</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 650, fontVariantNumeric: "tabular-nums" }}>₹{Number(tax?.deductible_expenses).toFixed(2)}</Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--fm-card-border)", pb: 1 }}>
                  <Typography variant="body2" sx={{ color: "var(--fm-text-secondary)" }}>Taxable income</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>₹{Number(tax?.taxable_income).toFixed(2)}</Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <Typography variant="body2" sx={{ color: "var(--fm-text-secondary)" }}>
                    Estimated income tax ({Number(tax?.income_tax_rate || 0).toFixed(0)}%)
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: "var(--fm-warning)", fontVariantNumeric: "tabular-nums" }}>
                    ₹{Number(tax?.estimated_income_tax).toFixed(2)}
                  </Typography>
                </Box>
                <Typography variant="caption" sx={{ color: "var(--fm-text-subtle)", lineHeight: 1.55, mt: 0.5 }}>
                  Estimates only — set your effective income-tax rate (%) above, then consult a CA. GST here is the tax already applied on invoices for {month}.
                </Typography>
              </Box>
            )}
          </SectionCard>
        </Grid>
      </Grid>
    </Box>
  );
}
