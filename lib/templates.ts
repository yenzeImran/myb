export type Template = {
  key: string;
  name: string;
  description: string;
  models: string[];
};

export const TEMPLATES: Template[] = [
  {
    key: "freelancer",
    name: "Freelancer / Consultant",
    description: "Solo operator — expenses, invoices, projects, and books.",
    models: [
      "chart-of-accounts", "journal-entries", "expenses", "invoicing",
      "projects", "debts", "reports", "tax",
    ],
  },
  {
    key: "retail",
    name: "Retail / E-commerce",
    description: "Product-based business with stock and banking.",
    models: [
      "chart-of-accounts", "journal-entries", "expenses", "invoicing",
      "inventory", "warehouses", "debts", "reports", "tax", "banking",
    ],
  },
  {
    key: "service",
    name: "Service Business",
    description: "Agency or services team — CRM, projects, and payroll.",
    models: [
      "chart-of-accounts", "journal-entries", "expenses", "invoicing",
      "crm", "projects", "payroll", "debts", "reports", "tax",
    ],
  },
  {
    key: "full",
    name: "Full Suite",
    description: "Every model enabled — for accountants running it all.",
    models: [
      "chart-of-accounts", "journal-entries", "expenses", "invoicing",
      "bills", "debts", "inventory", "warehouses", "payroll", "crm",
      "projects", "banking", "assets", "budgets", "tax", "reports",
    ],
  },
];