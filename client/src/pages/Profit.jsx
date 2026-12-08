import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Grid from "@mui/material/Grid";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import PaidOutlinedIcon from "@mui/icons-material/PaidOutlined";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import SubscriptionsOutlinedIcon from "@mui/icons-material/SubscriptionsOutlined";
import InsightsOutlinedIcon from "@mui/icons-material/InsightsOutlined";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

import { fetchProfitSummary } from "../store/slices/companiesSlice.js";
import StatCard from "../components/StatCard.jsx";
import SectionCard from "../components/SectionCard.jsx";
import PageHeader from "../components/PageHeader.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { currentMonthISO, buildMonthOptions } from "../utils/timezone.js";

const MONTH_OPTIONS = buildMonthOptions();

export default function Profit() {
  const dispatch = useDispatch();
  const profit = useSelector((s) => s.companies.profit);
  const loading = useSelector((s) => s.companies.loading);
  const [month, setMonth] = useState(() => currentMonthISO());

  useEffect(() => {
    const [year, m] = month.split("-").map(Number);
    dispatch(fetchProfitSummary({ year, month: m }));
  }, [dispatch, month]);

  const chartData = (profit?.per_company || []).map((c) => ({
    name: c.name,
    income: c.income,
    expenses: c.expenses,
    profit: c.profit,
  }));

  const breakdown = profit?.per_company || [];
  const monthLabel = MONTH_OPTIONS.find((m) => m.value === month)?.label || month;

  return (
    <Box>
      <PageHeader
        title="Profit"
        description="Income vs expenses per company"
        actions={
          <TextField
            select
            size="small"
            label="Month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            sx={{ minWidth: 180 }}
          >
            {MONTH_OPTIONS.map((m) => (
              <MenuItem key={m.value} value={m.value}>
                {m.label}
              </MenuItem>
            ))}
          </TextField>
        }
      />

      {/* KPI Grid */}
      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        <Grid item xs={6} sm={6} md={3}>
          <StatCard title="Income" value={profit?.total_income} color="var(--fm-success)" loading={loading} icon={<TrendingUpIcon />} />
        </Grid>
        <Grid item xs={6} sm={6} md={3}>
          <StatCard title="Expenses" value={profit?.total_expenses} color="var(--fm-danger)" loading={loading} icon={<TrendingDownIcon />} />
        </Grid>
        <Grid item xs={6} sm={6} md={3}>
          <StatCard title="Paid Subs" value={profit?.paid_subscriptions} color="var(--fm-primary)" loading={loading} icon={<PaidOutlinedIcon />} />
        </Grid>
        <Grid item xs={6} sm={6} md={3}>
          <StatCard
            title="Profit"
            value={profit?.profit}
            color={(profit?.profit ?? 0) >= 0 ? "var(--fm-success)" : "var(--fm-danger)"}
            loading={loading}
            icon={<AccountBalanceWalletIcon />}
          />
        </Grid>
      </Grid>

      {/* Invoice billing KPIs */}
      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        <Grid item xs={6} sm={6} md={3}>
          <StatCard title="Invoiced" value={profit?.invoice_billed} color="var(--fm-primary)" loading={loading} icon={<ReceiptLongIcon />} />
        </Grid>
        <Grid item xs={6} sm={6} md={3}>
          <StatCard title="Invoice Paid" value={profit?.invoice_paid} color="var(--fm-success)" loading={loading} icon={<PaidOutlinedIcon />} />
        </Grid>
        <Grid item xs={6} sm={6} md={3}>
          <StatCard title="Invoice Pending" value={profit?.invoice_balance} color="var(--fm-warning)" loading={loading} icon={<AccountBalanceWalletIcon />} />
        </Grid>
        <Grid item xs={6} sm={6} md={3}>
          <StatCard title="Committed" value={profit?.committed_subscriptions} color="var(--fm-text-secondary)" loading={loading} icon={<SubscriptionsOutlinedIcon />} />
        </Grid>
      </Grid>

      {/* Info line */}
      <Box
        sx={{
          display: "flex",
          alignItems: "flex-start",
          gap: 1.25,
          mb: 2,
          px: 1.75,
          py: 1.25,
          border: "1px solid var(--fm-card-border)",
          borderRadius: "var(--fm-radius-md)",
          background: "var(--fm-black-02)",
        }}
      >
        <InfoOutlinedIcon sx={{ fontSize: 17, color: "var(--fm-primary)", mt: "1px", flexShrink: 0 }} />
        <Typography sx={{ color: "var(--fm-text-secondary)", fontSize: 12.5, lineHeight: 1.55 }}>
          Profit counts <strong style={{ color: "var(--fm-text-primary)" }}>paid</strong> subscriptions only for {monthLabel} — realized cash flow.
          Committed subscriptions show in the breakdown · <strong style={{ color: "var(--fm-primary)" }}>₹{Number(profit?.committed_subscriptions || 0).toFixed(2)}/mo</strong>.
        </Typography>
      </Box>

      <Grid container spacing={2}>
        <Grid item xs={12}>
          <SectionCard
            title="Income vs expenses by company"
            action={<Typography sx={{ fontFamily: "var(--fm-font-serif)", fontStyle: "italic", fontSize: 13.5, color: "var(--fm-text-subtle)" }}>{monthLabel}</Typography>}
            sx={{ height: "100%" }}
          >
            {chartData.length === 0 ? (
              <EmptyState dense icon={<InsightsOutlinedIcon />} title="No data for this month" subtitle="Company income and expenses will chart here once transactions are recorded." />
            ) : (
              <Box sx={{ height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} barGap={4}>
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
                      width={44}
                    />
                    <Tooltip
                      formatter={(v) => `₹${Number(v).toFixed(2)}`}
                      contentStyle={{
                        borderRadius: "var(--fm-radius-sm)",
                        border: "1px solid var(--fm-card-border)",
                        backgroundColor: "var(--fm-surface)",
                        fontSize: 12,
                        boxShadow: "var(--fm-shadow-lg)",
                      }}
                      cursor={{ fill: "var(--fm-black-04)" }}
                    />
                    <Bar dataKey="income" fill="var(--fm-success)" name="Income" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expenses" fill="var(--fm-danger)" name="Expenses" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            )}
          </SectionCard>
        </Grid>

        <Grid item xs={12}>
          <SectionCard title="Per-company breakdown" sx={{ height: "100%" }}>
            <TableContainer sx={{ "&::-webkit-scrollbar": { height: 8 }, "&::-webkit-scrollbar-thumb": { bgcolor: "var(--fm-scrollbar)", borderRadius: 8 } }}>
              <Table size="small" sx={{ minWidth: 620 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Company</TableCell>
                    <TableCell align="right">Income</TableCell>
                    <TableCell align="right">Expenses</TableCell>
                    <TableCell align="right">Fees Profit</TableCell>
                    <TableCell align="right" sx={{ display: { xs: "none", md: "table-cell" } }}>Paid Subs</TableCell>
                    <TableCell align="right" sx={{ display: { xs: "none", lg: "table-cell" } }}>Committed</TableCell>
                    <TableCell align="right">Profit</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {breakdown.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} sx={{ p: 0 }}>
                        <EmptyState dense icon={<InsightsOutlinedIcon />} title="No company-linked transactions" subtitle="This month has no income or expenses tied to a company yet." />
                      </TableCell>
                    </TableRow>
                  ) : (
                    breakdown.map((c) => (
                      <TableRow key={c.company_id} hover>
                        <TableCell sx={{ fontWeight: 650, whiteSpace: "nowrap" }}>{c.name}</TableCell>
                        <TableCell align="right" sx={{ color: "var(--fm-success)", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
                          ₹{Number(c.income || 0).toFixed(2)}
                        </TableCell>
                        <TableCell align="right" sx={{ color: "var(--fm-danger)", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
                          ₹{Number(c.expenses || 0).toFixed(2)}
                        </TableCell>
                        <TableCell align="right" sx={{ color: "var(--fm-text-primary)", whiteSpace: "nowrap", fontWeight: 650, fontVariantNumeric: "tabular-nums" }}>
                          ₹{Number(c.fees_profit || 0).toFixed(2)}
                        </TableCell>
                        <TableCell align="right" sx={{ color: "var(--fm-primary)", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", display: { xs: "none", md: "table-cell" } }}>
                          ₹{Number(c.paid_subscriptions || 0).toFixed(2)}
                        </TableCell>
                        <TableCell align="right" sx={{ color: "var(--fm-text-secondary)", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", display: { xs: "none", lg: "table-cell" } }}>
                          ₹{Number(c.committed_subscriptions || 0).toFixed(2)}
                        </TableCell>
                        <TableCell
                          align="right"
                          sx={{
                            fontWeight: 650,
                            color: c.profit >= 0 ? "var(--fm-success)" : "var(--fm-danger)",
                            whiteSpace: "nowrap",
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          ₹{Number(c.profit || 0).toFixed(2)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </SectionCard>
        </Grid>
      </Grid>
    </Box>
  );
}
