import { sqliteTable, text, integer, real, index } from "drizzle-orm/sqlite-core";
import { relations } from "drizzle-orm";

// ---------- Auth tables (Better Auth) ----------
export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).default(false).notNull(),
  image: text("image"),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
});

export const session = sqliteTable("session", {
  id: text("id").primaryKey(),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
});
// ---------- Debts model (receivables / payables) ----------
export const debtTypeEnum = ["receivable", "payable"] as const;
export const debtStatusEnum = ["outstanding", "partial", "settled"] as const;

export const debt = sqliteTable("debt", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  type: text("type", { enum: debtTypeEnum }).notNull(), // receivable = owed to you; payable = you owe
  counterparty: text("counterparty").notNull(),
  description: text("description"),
  amount: real("amount").notNull(),
  amountPaid: real("amount_paid").default(0).notNull(),
  status: text("status", { enum: debtStatusEnum }).default("outstanding").notNull(),
  dueAt: integer("due_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [index("debt_org_idx").on(t.organizationId)]);

// ---------- Fixed Assets ----------
export const fixedAssetStatusEnum = ["active", "disposed"] as const;
export const fixedAsset = sqliteTable("fixed_asset", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  category: text("category"),
  purchaseDate: integer("purchase_date", { mode: "timestamp" }).notNull(),
  purchaseCost: real("purchase_cost").notNull(),
  salvageValue: real("salvage_value").default(0).notNull(),
  usefulLifeMonths: integer("useful_life_months").notNull(),
  accumulatedDepreciation: real("accumulated_depreciation").default(0).notNull(),
  status: text("status", { enum: fixedAssetStatusEnum }).default("active").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [index("fixed_asset_org_idx").on(t.organizationId)]);

// ---------- Budgets ----------
export const budget = sqliteTable("budget", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  category: text("category"),
  periodStart: integer("period_start", { mode: "timestamp" }).notNull(),
  periodEnd: integer("period_end", { mode: "timestamp" }).notNull(),
  budgetedAmount: real("budgeted_amount").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [index("budget_org_idx").on(t.organizationId)]);

// ---------- Tax Rates ----------
export const taxRate = sqliteTable("tax_rate", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  rate: real("rate").notNull(),
  jurisdiction: text("jurisdiction"),
  taxType: text("tax_type").default("VAT").notNull(),
  isDefault: integer("is_default", { mode: "boolean" }).default(false).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [index("tax_rate_org_idx").on(t.organizationId)]);

// ---------- Accounts Payable (Bills) ----------
export const billStatusEnum = ["draft", "received", "paid", "overdue"] as const;
export const bill = sqliteTable("bill", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  number: text("number").notNull(),
  supplierName: text("supplier_name").notNull(),
  total: real("total").notNull(),
  status: text("status", { enum: billStatusEnum }).default("received").notNull(),
  issuedAt: integer("issued_at", { mode: "timestamp" }).notNull(),
  dueAt: integer("due_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [index("bill_org_idx").on(t.organizationId)]);

// ---------- Warehouses & Stock Movements ----------
export const warehouse = sqliteTable("warehouse", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  location: text("location"),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [index("warehouse_org_idx").on(t.organizationId)]);

export const stockMovementTypeEnum = ["in", "out", "adjustment"] as const;
export const stockMovement = sqliteTable("stock_movement", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  productId: text("product_id").notNull().references(() => product.id),
  warehouseId: text("warehouse_id").references(() => warehouse.id),
  type: text("type", { enum: stockMovementTypeEnum }).notNull(),
  quantity: integer("quantity").notNull(),
  reference: text("reference"),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [index("stock_movement_org_idx").on(t.organizationId)]);

// ---------- Payroll ----------
export const employeeStatusEnum = ["active", "inactive"] as const;
export const employee = sqliteTable("employee", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  email: text("email"),
  role: text("role"),
  monthlySalary: real("monthly_salary").notNull(),
  hireDate: integer("hire_date", { mode: "timestamp" }),
  status: text("status", { enum: employeeStatusEnum }).default("active").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [index("employee_org_idx").on(t.organizationId)]);

export const payRunStatusEnum = ["draft", "paid"] as const;
export const payRun = sqliteTable("pay_run", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  periodStart: integer("period_start", { mode: "timestamp" }).notNull(),
  periodEnd: integer("period_end", { mode: "timestamp" }).notNull(),
  totalGross: real("total_gross").default(0).notNull(),
  totalDeductions: real("total_deductions").default(0).notNull(),
  totalNet: real("total_net").default(0).notNull(),
  status: text("status", { enum: payRunStatusEnum }).default("draft").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [index("pay_run_org_idx").on(t.organizationId)]);

export const payRunLine = sqliteTable("pay_run_line", {
  id: text("id").primaryKey(),
  payRunId: text("pay_run_id").notNull().references(() => payRun.id, { onDelete: "cascade" }),
  employeeId: text("employee_id").notNull().references(() => employee.id),
  grossPay: real("gross_pay").notNull(),
  deductions: real("deductions").default(0).notNull(),
  netPay: real("net_pay").notNull(),
}, (t) => [index("pay_run_line_run_idx").on(t.payRunId)]);

// ---------- CRM ----------
export const crmContact = sqliteTable("crm_contact", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  company: text("company"),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [index("crm_contact_org_idx").on(t.organizationId)]);

export const dealStageEnum = ["lead", "qualified", "proposal", "won", "lost"] as const;
export const crmDeal = sqliteTable("crm_deal", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  contactId: text("contact_id").references(() => crmContact.id),
  title: text("title").notNull(),
  value: real("value").default(0).notNull(),
  stage: text("stage", { enum: dealStageEnum }).default("lead").notNull(),
  expectedCloseAt: integer("expected_close_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [index("crm_deal_org_idx").on(t.organizationId)]);

// ---------- Projects ----------
export const projectStatusEnum = ["active", "completed", "archived"] as const;
export const project = sqliteTable("project", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  client: text("client"),
  status: text("status", { enum: projectStatusEnum }).default("active").notNull(),
  startDate: integer("start_date", { mode: "timestamp" }),
  endDate: integer("end_date", { mode: "timestamp" }),
  budget: real("budget").default(0).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [index("project_org_idx").on(t.organizationId)]);

export const timeEntry = sqliteTable("time_entry", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  projectId: text("project_id").notNull().references(() => project.id, { onDelete: "cascade" }),
  date: integer("date", { mode: "timestamp" }).notNull(),
  hours: real("hours").notNull(),
  description: text("description"),
  billable: integer("billable", { mode: "boolean" }).default(true).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [index("time_entry_org_idx").on(t.organizationId)]);

// ---------- Banking ----------
export const bankAccount = sqliteTable("bank_account", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  accountNumber: text("account_number"),
  currency: text("currency").default("USD").notNull(),
  openingBalance: real("opening_balance").default(0).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [index("bank_account_org_idx").on(t.organizationId)]);

export const bankTransaction = sqliteTable("bank_transaction", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  bankAccountId: text("bank_account_id").notNull().references(() => bankAccount.id, { onDelete: "cascade" }),
  date: integer("date", { mode: "timestamp" }).notNull(),
  description: text("description").notNull(),
  amount: real("amount").notNull(),
  reconciled: integer("reconciled", { mode: "boolean" }).default(false).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [index("bank_tx_org_idx").on(t.organizationId)]);

// Better Auth "account" = linked provider accounts (email/password, OAuth, etc.)
export const account = sqliteTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: integer("access_token_expires_at", { mode: "timestamp" }),
  refreshTokenExpiresAt: integer("refresh_token_expires_at", { mode: "timestamp" }),
  scope: text("scope"),
  password: text("password"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

// ---------- Organisations (multi-tenant core) ----------
export const organization = sqliteTable("organization", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  initialCapital: real("initial_capital").default(0).notNull(),
  currency: text("currency").default("UGX").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
});

export const member = sqliteTable("member", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  role: text("role", { enum: ["owner", "admin", "member"] }).default("member").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [index("member_org_idx").on(t.organizationId), index("member_user_idx").on(t.userId)]);

// ---------- Model enablement ----------
export const organizationModel = sqliteTable("organization_model", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  modelKey: text("model_key").notNull(),
  enabled: integer("enabled", { mode: "boolean" }).default(true).notNull(),
  settings: text("settings", { mode: "json" }).$type<Record<string, unknown>>(),
}, (t) => [index("org_model_idx").on(t.organizationId, t.modelKey)]);

// ---------- Financial core: Chart of Accounts (renamed) ----------
export const accountTypeEnum = ["ASSET", "LIABILITY", "EQUITY", "REVENUE", "EXPENSE"] as const;
export type AccountType = (typeof accountTypeEnum)[number];

export const ledgerAccount = sqliteTable("ledger_account", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  code: text("code").notNull(),
  name: text("name").notNull(),
  type: text("type", { enum: accountTypeEnum }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [index("ledger_account_org_idx").on(t.organizationId)]);

// ---------- Journal entries (double-entry) ----------
export const journalEntry = sqliteTable("journal_entry", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  date: integer("date", { mode: "timestamp" }).notNull(),
  description: text("description").notNull(),
  reference: text("reference"),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [index("journal_org_idx").on(t.organizationId)]);

export const journalLine = sqliteTable("journal_line", {
  id: text("id").primaryKey(),
  journalEntryId: text("journal_entry_id").notNull().references(() => journalEntry.id, { onDelete: "cascade" }),
  accountId: text("account_id").notNull().references(() => ledgerAccount.id),
  debit: real("debit").default(0).notNull(),
  credit: real("credit").default(0).notNull(),
}, (t) => [index("journal_line_entry_idx").on(t.journalEntryId)]);

// ---------- Expenses model ----------
export const expense = sqliteTable("expense", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  description: text("description").notNull(),
  amount: real("amount").notNull(),
  category: text("category"),
  date: integer("date", { mode: "timestamp" }).notNull(),
  journalEntryId: text("journal_entry_id").references(() => journalEntry.id),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [index("expense_org_idx").on(t.organizationId)]);

// ---------- Invoicing model ----------
export const invoice = sqliteTable("invoice", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  number: text("number").notNull(),
  customerName: text("customer_name").notNull(),
  total: real("total").notNull(),
  status: text("status", { enum: ["draft", "sent", "paid", "overdue"] }).default("draft").notNull(),
  issuedAt: integer("issued_at", { mode: "timestamp" }).notNull(),
  dueAt: integer("due_at", { mode: "timestamp" }),
  journalEntryId: text("journal_entry_id").references(() => journalEntry.id),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [index("invoice_org_idx").on(t.organizationId)]);

// ---------- Inventory model ----------
export const product = sqliteTable("product", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  sku: text("sku"),
  price: real("price").notNull(),
  stock: integer("stock").default(0).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
}, (t) => [index("product_org_idx").on(t.organizationId)]);

// ---------- Relations ----------
export const organizationRelations = relations(organization, ({ many }) => ({
  members: many(member),
  models: many(organizationModel),
  ledgerAccounts: many(ledgerAccount),
}));

export const memberRelations = relations(member, ({ one }) => ({
  organization: one(organization, { fields: [member.organizationId], references: [organization.id] }),
  user: one(user, { fields: [member.userId], references: [user.id] }),
}));

export const journalEntryRelations = relations(journalEntry, ({ many }) => ({
  lines: many(journalLine),
}));

export const journalLineRelations = relations(journalLine, ({ one }) => ({
  entry: one(journalEntry, { fields: [journalLine.journalEntryId], references: [journalEntry.id] }),
  account: one(ledgerAccount, { fields: [journalLine.accountId], references: [ledgerAccount.id] }),
}));