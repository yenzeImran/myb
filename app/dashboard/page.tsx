import { db } from "@/db";
import { expense, invoice, debt, organization } from "@/db/schema";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentSession, getEnabledModels } from "@/lib/session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MobileTemplateSwitcher } from "@/components/mobile-template-switcher";
import { TEMPLATES } from "@/lib/templates";
import { formatCurrency } from "@/lib/utils";
import {
  Wallet,
  Receipt,
  FileText,
  Bell,
  Settings,
  ArrowUp,
  Plus,
  BookOpen,
  HandCoins,
  Package,
  Users,
  Contact,
  FolderKanban,
  Landmark,
  Building2,
  PiggyBank,
  Percent,
  BarChart3,
  FileMinus,
  BookText,
} from "lucide-react";

export const instant = false;

const modelColors: Record<string, { bg: string; text: string }> = {
  expenses: { bg: "bg-orange-100", text: "text-orange-600" },
  invoicing: { bg: "bg-blue-100", text: "text-blue-600" },
  debts: { bg: "bg-emerald-100", text: "text-emerald-600" },
  inventory: { bg: "bg-purple-100", text: "text-purple-600" },
  payroll: { bg: "bg-pink-100", text: "text-pink-600" },
  crm: { bg: "bg-yellow-100", text: "text-yellow-600" },
  projects: { bg: "bg-cyan-100", text: "text-cyan-600" },
  banking: { bg: "bg-indigo-100", text: "text-indigo-600" },
  assets: { bg: "bg-amber-100", text: "text-amber-600" },
  budgets: { bg: "bg-teal-100", text: "text-teal-600" },
  tax: { bg: "bg-rose-100", text: "text-rose-600" },
  bills: { bg: "bg-violet-100", text: "text-violet-600" },
  "chart-of-accounts": { bg: "bg-slate-100", text: "text-slate-600" },
  "journal-entries": { bg: "bg-gray-100", text: "text-gray-600" },
  reports: { bg: "bg-fuchsia-100", text: "text-fuchsia-600" },
};

export default async function DashboardPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/api/guest/init?next=/dashboard");

  const orgId = session.organizationId;
  const models = await getEnabledModels(orgId);

  const enabledKeys = models.map((m) => m.key).sort();
  const activeTemplate = TEMPLATES.find((t) => {
    const templateKeys = [...t.models].sort();
    return templateKeys.length === enabledKeys.length && templateKeys.every((k, i) => k === enabledKeys[i]);
  });

  const [orgData] = await db.select().from(organization).where(eq(organization.id, orgId)).limit(1);
  const initialCapital = orgData?.initialCapital ?? 0;
  const currency = orgData?.currency ?? "UGX";

  const allExpenses = await db.select().from(expense).where(eq(expense.organizationId, orgId));
  const allInvoices = await db.select().from(invoice).where(eq(invoice.organizationId, orgId));
  const allDebts = await db.select().from(debt).where(eq(debt.organizationId, orgId));

  const totalExpenses = allExpenses.reduce((s, e) => s + e.amount, 0);
  const paidRevenue = allInvoices.filter(i => i.status === "paid").reduce((s, i) => s + i.total, 0);
  const invoicedTotal = allInvoices.reduce((s, i) => s + i.total, 0);

  const unpaidInvoices = allInvoices.filter(i => i.status === "sent" || i.status === "overdue").reduce((s, i) => s + i.total, 0);
  const receivables = allDebts.filter(d => d.type === "receivable" && d.status !== "settled").reduce((s, d) => s + (d.amount - d.amountPaid), 0) + unpaidInvoices;
  const payables = allDebts.filter(d => d.type === "payable" && d.status !== "settled").reduce((s, d) => s + (d.amount - d.amountPaid), 0);

  const netProfit = paidRevenue - totalExpenses;
  const workingCapital = initialCapital + netProfit + receivables - payables;

  const userName = session.user.name || "User";

  const getIcon = (key: string) => {
    switch (key) {
      case "expenses": return Receipt;
      case "invoicing": return FileText;
      case "debts": return HandCoins;
      case "inventory": return Package;
      case "payroll": return Users;
      case "crm": return Contact;
      case "projects": return FolderKanban;
      case "banking": return Landmark;
      case "assets": return Building2;
      case "budgets": return PiggyBank;
      case "tax": return Percent;
      case "reports": return BarChart3;
      case "bills": return FileMinus;
      case "chart-of-accounts": return BookOpen;
      case "journal-entries": return BookText;
      default: return Wallet;
    }
  };

  return (
    <>
      {/* DESKTOP VIEW */}
      <div className="hidden md:block space-y-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold md:text-3xl">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Welcome back, {session.user.name}
            {session.type === "guest" ? " — you're browsing as a guest." : "."}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {models.some((m) => m.key === "invoicing") && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Paid Revenue</CardTitle>
                <FileText className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(paidRevenue, currency)}</div>
              </CardContent>
            </Card>
          )}

          {models.some((m) => m.key === "expenses") && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
                <Receipt className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(totalExpenses, currency)}</div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Net Profit</CardTitle>
              <Wallet className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${netProfit < 0 ? "text-destructive" : ""}`}>
                {formatCurrency(netProfit, currency)}
              </div>
              <p className="text-xs text-muted-foreground">Revenue − Expenses</p>
            </CardContent>
          </Card>

          <Card className="border-indigo-200 bg-indigo-50/50">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-indigo-900">Working Capital</CardTitle>
              <Building2 className="h-4 w-4 text-indigo-600" />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${workingCapital < 0 ? "text-destructive" : "text-indigo-700"}`}>
                {formatCurrency(workingCapital, currency)}
              </div>
              <p className="text-xs text-indigo-600/70">Capital + Profit + Receivables − Payables</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Active models</CardTitle>
          </CardHeader>
          <CardContent>
            {models.length === 0 ? (
              <p className="text-sm text-muted-foreground">No models enabled. Enable some from Settings.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {models.map((m) => (
                  <span key={m.key} className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                    {m.label}
                  </span>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* MOBILE VIEW */}
      <div className="md:hidden -mt-4 min-h-dvh overflow-x-hidden bg-[#f2f4f7] pb-[calc(6rem+env(safe-area-inset-bottom))] text-gray-900">
        
        <header className="flex items-center justify-between px-5 pt-[max(3.5rem,env(safe-area-inset-top))] pb-6">
          <div className="flex items-center gap-3">
            <img
              src={`https://api.dicebear.com/7.x/initials/svg?seed=${userName}&backgroundColor=e2e8f0&textColor=334155`}
              alt="Profile"
              className="h-10 w-10 rounded-full object-cover border border-gray-200"
            />
            <div className="flex flex-col">
              <span className="text-[11px] font-medium text-gray-500">Tasik,</span>
              <span className="text-sm font-bold text-gray-900">{userName}</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm border border-gray-100">
              <Bell className="h-4 w-4 text-gray-600" />
            </div>
            <Link href="/settings" className="flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm border border-gray-100">
              <Settings className="h-4 w-4 text-gray-600" />
            </Link>
          </div>
        </header>

        <main className="space-y-6 px-5">
          
          <div className="relative overflow-hidden rounded-[20px] bg-gradient-to-br from-[#8a1515] to-[#5c0c0c] p-5 text-white shadow-lg">
            <div className="relative z-10 flex flex-col gap-2">
              <p className="text-xs font-medium text-white/80">Total Working Capital</p>
              <h1 className="break-words text-3xl font-bold tracking-tight">
                {formatCurrency(workingCapital, currency)}
              </h1>
              <div className="mt-1 flex items-center gap-3 text-[11px] font-medium">
                <span className={netProfit >= 0 ? "text-emerald-400" : "text-red-400"}>
                  Net Profit: {formatCurrency(netProfit, currency)}
                </span>
                <span className="text-white/60">|</span>
                <span className="text-white/80">
                  Receivables: {formatCurrency(receivables, currency)}
                </span>
              </div>
            </div>
          </div>

          <MobileTemplateSwitcher activeTemplateKey={activeTemplate?.key} />

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[13px] font-bold text-gray-900">My Modules</h2>
              <Link href="/settings" className="text-[11px] font-medium text-indigo-500">
                View All
              </Link>
            </div>
            
            <div className="flex flex-col gap-2.5">
              {models.map((mod) => {
                const Icon = getIcon(mod.key);
                const colors = modelColors[mod.key] || { bg: "bg-gray-100", text: "text-gray-600" };
                return (
                  <Link
                    key={mod.key}
                    href={mod.navItems[0]?.href || "#"}
                    className="flex items-center justify-between rounded-2xl bg-white p-3.5 shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-full ${colors.bg} ${colors.text}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-gray-900">{mod.label}</span>
                        <span className="text-[11px] text-gray-500">{mod.category}</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-sm font-semibold text-gray-900">
                        {mod.key === "expenses" ? formatCurrency(totalExpenses, currency) :
                         mod.key === "invoicing" ? formatCurrency(invoicedTotal, currency) : "Active"}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[13px] font-bold text-gray-900">Quick Action</h2>
            </div>
            
            <div className="rounded-[20px] bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <span className="text-xs font-medium text-gray-500">Create new</span>
                <span className="text-[11px] text-gray-400">Choose type</span>
              </div>
              
              <div className="mt-3 flex items-center justify-between rounded-xl bg-gray-50 p-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-orange-100 text-orange-600">
                    <Receipt className="h-3 w-3" />
                  </div>
                  <span className="text-sm font-medium text-gray-900">Expense</span>
                </div>
                <span className="text-xs text-gray-500">0.00</span>
              </div>

              <Link href="/dashboard/expenses">
                <button className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-50 py-2.5 text-xs font-semibold text-indigo-600">
                  <Plus className="h-3 w-3" /> Add Transaction
                </button>
              </Link>
            </div>
          </section>
          
        </main>
      </div>
    </>
  );
}