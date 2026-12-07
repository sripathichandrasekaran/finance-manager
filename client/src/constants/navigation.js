import DashboardIcon from "@mui/icons-material/Dashboard";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import BusinessIcon from "@mui/icons-material/Business";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import AssessmentIcon from "@mui/icons-material/Assessment";
import WorkIcon from "@mui/icons-material/Work";
import RequestQuoteIcon from "@mui/icons-material/RequestQuote";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import RadarIcon from "@mui/icons-material/Radar";
import ForumIcon from "@mui/icons-material/Forum";
import RocketLaunchIcon from "@mui/icons-material/RocketLaunch";

export const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", Icon: DashboardIcon, path: "/" },
  { id: "companies", label: "Companies", Icon: BusinessIcon, path: "/companies" },
  { id: "projects", label: "Projects", Icon: WorkIcon, path: "/projects" },
  { id: "invoices", label: "Invoices", Icon: RequestQuoteIcon, path: "/invoices" },
  { id: "profit", label: "Profit", Icon: TrendingUpIcon, path: "/profit" },
  { id: "transactions", label: "Transactions", Icon: ReceiptLongIcon, path: "/transactions" },
  { id: "subscriptions", label: "Subscriptions", Icon: AutorenewIcon, path: "/subscriptions" },
  { id: "bankAccounts", label: "Bank Accounts", Icon: AccountBalanceIcon, path: "/bank-accounts" },
  { id: "time", label: "Time Tracking", Icon: AccessTimeIcon, path: "/time" },
  { id: "budget", label: "Budget Planner", Icon: AccountBalanceWalletIcon, path: "/budget" },
  { id: "reports", label: "Reports", Icon: AssessmentIcon, path: "/reports" },
  { id: "radar", label: "Gig Radar", Icon: RadarIcon, path: "/radar" },
  { id: "jobBot", label: "Job Bot", Icon: RocketLaunchIcon, path: "/job-bot" },
  { id: "messages", label: "Message Kit", Icon: ForumIcon, path: "/messages" },
  { id: "ai", label: "AI Assistant", Icon: AutoAwesomeIcon, path: "/ai" },
  { id: "reminders", label: "Reminders", Icon: NotificationsActiveIcon, path: "/reminders" },
];
