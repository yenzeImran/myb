import type { LucideIcon } from "lucide-react";
import {
  BookOpen, BookText, Receipt, FileText, FileMinus, HandCoins,
  Package, Warehouse, Users, Contact, FolderKanban, Landmark,
  Building2, PiggyBank, Percent, BarChart3,
} from "lucide-react";

export type ModelCategory = "Financial Core" | "Operations";

export type NavItem = {
  label: string;
  href: string;
  /** Lucide icon name (string) — resolved client-side by <DynamicIcon>. */
  icon: string;
};

export type ModelDefinition = {
  key: string;
  label: string;
  description: string;
  category: ModelCategory;
  icon: LucideIcon;
  defaultEnabled: boolean;
  /** Cannot be disabled — other models depend on it. */
  alwaysOn?: boolean;
  navItems: NavItem[];
};

export const MODEL_REGISTRY: ModelDefinition[] = [
  // -------------------- Financial Core --------------------
  {
    key: "chart-of-accounts",
    label: "Chart of Accounts",
    description: "The backbone — account codes and types used by the ledger.",
    category: "Financial Core",
    icon: BookOpen,
    defaultEnabled: true,
    alwaysOn: true,
    navItems: [{ label: "Chart of Accounts", href: "/dashboard/chart-of-accounts", icon: "BookOpen" }],
  },
  {
    key: "journal-entries",
    label: "Journal Entries",
    description: "Double-entry postings, reversals, and accruals.",
    category: "Financial Core",
    icon: BookText,
    defaultEnabled: true,
    alwaysOn: true,
    navItems: [{ label: "Journal Entries", href: "/dashboard/journal-entries", icon: "BookText" }],
  },
  {
    key: "expenses",
    label: "Expenses",
    description: "Track and categorise business spending.",
    category: "Financial Core",
    icon: Receipt,
    defaultEnabled: true,
    navItems: [{ label: "Expenses", href: "/dashboard/expenses", icon: "Receipt" }],
  },
  {
    key: "invoicing",
    label: "Invoicing",
    description: "Accounts receivable — invoices and payments.",
    category: "Financial Core",
    icon: FileText,
    defaultEnabled: true,
    navItems: [{ label: "Invoices", href: "/dashboard/invoices", icon: "FileText" }],
  },
  {
    key: "bills",
    label: "Bills / AP",
    description: "Accounts payable — supplier bills and payments.",
    category: "Financial Core",
    icon: FileMinus,
    defaultEnabled: false,
    navItems: [{ label: "Bills", href: "/dashboard/bills", icon: "FileMinus" }],
  },
  {
    key: "debts",
    label: "Debts",
    description: "Money owed to you and money you owe.",
    category: "Financial Core",
    icon: HandCoins,
    defaultEnabled: true,
    navItems: [{ label: "Debts", href: "/dashboard/debts", icon: "HandCoins" }],
  },
  {
    key: "assets",
    label: "Fixed Assets",
    description: "Depreciation schedules and asset disposal.",
    category: "Financial Core",
    icon: Building2,
    defaultEnabled: false,
    navItems: [{ label: "Fixed Assets", href: "/dashboard/assets", icon: "Building2" }],
  },
  {
    key: "budgets",
    label: "Budgets",
    description: "Budget creation and variance tracking.",
    category: "Financial Core",
    icon: PiggyBank,
    defaultEnabled: false,
    navItems: [{ label: "Budgets", href: "/dashboard/budgets", icon: "PiggyBank" }],
  },
  {
    key: "tax",
    label: "Tax Rates",
    description: "VAT, sales tax, and jurisdiction rules.",
    category: "Financial Core",
    icon: Percent,
    defaultEnabled: false,
    navItems: [{ label: "Tax", href: "/dashboard/tax", icon: "Percent" }],
  },
  {
    key: "reports",
    label: "Reports",
    description: "P&L, balance sheet, and cash flow.",
    category: "Financial Core",
    icon: BarChart3,
    defaultEnabled: true,
    navItems: [{ label: "Reports", href: "/dashboard/reports", icon: "BarChart3" }],
  },

  // -------------------- Operations --------------------
  {
    key: "inventory",
    label: "Inventory",
    description: "Products, stock levels, and valuation.",
    category: "Operations",
    icon: Package,
    defaultEnabled: false,
    navItems: [{ label: "Products", href: "/dashboard/products", icon: "Package" }],
  },
  {
    key: "warehouses",
    label: "Warehouses",
    description: "Multiple locations and stock movements.",
    category: "Operations",
    icon: Warehouse,
    defaultEnabled: false,
    navItems: [{ label: "Warehouses", href: "/dashboard/warehouses", icon: "Warehouse" }],
  },
  {
    key: "payroll",
    label: "Payroll",
    description: "Employees, pay runs, and deductions.",
    category: "Operations",
    icon: Users,
    defaultEnabled: false,
    navItems: [{ label: "Payroll", href: "/dashboard/payroll", icon: "Users" }],
  },
  {
    key: "crm",
    label: "CRM",
    description: "Contacts, deals, and pipeline.",
    category: "Operations",
    icon: Contact,
    defaultEnabled: false,
    navItems: [{ label: "CRM", href: "/dashboard/crm", icon: "Contact" }],
  },
  {
    key: "projects",
    label: "Projects",
    description: "Time tracking and billable hours.",
    category: "Operations",
    icon: FolderKanban,
    defaultEnabled: false,
    navItems: [{ label: "Projects", href: "/dashboard/projects", icon: "FolderKanban" }],
  },
  {
    key: "banking",
    label: "Banking",
    description: "Bank accounts and reconciliation.",
    category: "Operations",
    icon: Landmark,
    defaultEnabled: false,
    navItems: [{ label: "Banking", href: "/dashboard/banking", icon: "Landmark" }],
  },
];

export const MODEL_BY_KEY = Object.fromEntries(
  MODEL_REGISTRY.map((m) => [m.key, m])
) as Record<string, ModelDefinition>;