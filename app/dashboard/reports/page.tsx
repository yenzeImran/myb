import { db } from "@/db";
import { expense, invoice, debt, organization } from "@/db/schema";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentSession, isModelEnabled } from "@/lib/session";
import { formatCompactCurrency, formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  ChevronLeft,
  TrendingUp,
  TrendingDown,
  Wallet,
  Receipt,
  ArrowDownLeft,
  ArrowUpRight,
  FileText,
} from "lucide-react";

function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function monthLabel(key: string) {
  const [y, m] = key.split("-");
  return new Date(Number(y), Number(m) - 1).toLocaleString("en", {
    month: "short",
    year: "numeric",
  });
}
function monthShort(key: string) {
  const [y, m] = key.split("-");
  return new Date(Number(y), Number(m) - 1).toLocaleString("en", {
    month: "short",
  });
}
function compact(n: number, currency = "UGX") {
  return formatCompactCurrency(n, currency);
}

export default async function ReportsPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/api/guest/init?next=/dashboard/reports");
  if (!(await isModelEnabled(session.organizationId, "reports")))
    redirect("/dashboard");

  const orgId = session.organizationId;
  const [org] = await db
    .select()
    .from(organization)
    .where(eq(organization.id, orgId))
    .limit(1);
  const currency = org?.currency ?? "UGX";

  const expenses = await db
    .select()
    .from(expense)
    .where(eq(expense.organizationId, orgId));
  const invoices = await db
    .select()
    .from(invoice)
    .where(eq(invoice.organizationId, orgId));
  const debts = await db
    .select()
    .from(debt)
    .where(eq(debt.organizationId, orgId));

  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const totalInvoiced = invoices.reduce((s, i) => s + i.total, 0);
  const paidRevenue = invoices
    .filter((i) => i.status === "paid")
    .reduce((s, i) => s + i.total, 0);
  const unpaidInvoices = invoices
    .filter((i) => i.status === "sent" || i.status === "overdue")
    .reduce((s, i) => s + i.total, 0);

  const receivables = debts
    .filter((d) => d.type === "receivable")
    .reduce((s, d) => s + (d.amount - d.amountPaid), 0);
  const payables = debts
    .filter((d) => d.type === "payable")
    .reduce((s, d) => s + (d.amount - d.amountPaid), 0);

  const netProfit = paidRevenue - totalExpenses;
  const workingCapital = receivables + unpaidInvoices - payables;

  // Last 6 months breakdown
  const months: string[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    months.push(monthKey(new Date(now.getFullYear(), now.getMonth() - i, 1)));
  }

  const revenueByMonth: Record<string, number> = {};
  const expenseByMonth: Record<string, number> = {};
  for (const i of invoices) {
    if (i.status !== "paid") continue;
    const k = monthKey(new Date(i.issuedAt));
    revenueByMonth[k] = (revenueByMonth[k] ?? 0) + i.total;
  }
  for (const e of expenses) {
    const k = monthKey(new Date(e.date));
    expenseByMonth[k] = (expenseByMonth[k] ?? 0) + e.amount;
  }

  const maxMonthly = Math.max(
    1,
    ...months.map((k) =>
      Math.max(revenueByMonth[k] ?? 0, expenseByMonth[k] ?? 0)
    )
  );

  // Margin for the hero (revenue → profit conversion)
  const margin = paidRevenue > 0 ? (netProfit / paidRevenue) * 100 : 0;

  return (
    <>
      {/* ======================= DESKTOP (unchanged) ======================= */}
      <div className="hidden space-y-6 md:block">
        <div>
          <h1 className="text-2xl font-bold">Reports</h1>
          <p className="text-sm text-muted-foreground">
            Financial summary across all modules.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Revenue (paid)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-emerald-600">
                {formatCurrency(paidRevenue, currency)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Expenses</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {formatCurrency(totalExpenses, currency)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Net Profit</CardTitle>
            </CardHeader>
            <CardContent>
              <div
                className={`text-2xl font-bold ${
                  netProfit < 0 ? "text-destructive" : ""
                }`}
              >
                {formatCurrency(netProfit, currency)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Receivables</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(receivables, currency)}</div>
              <p className="text-xs text-muted-foreground">
                {formatCurrency(unpaidInvoices, currency)} in unpaid invoices
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Payables</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(payables, currency)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                Working Capital
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div
                className={`text-2xl font-bold ${
                  workingCapital < 0 ? "text-destructive" : ""
                }`}
              >
                {formatCurrency(workingCapital, currency)}
              </div>
              <p className="text-xs text-muted-foreground">
                Receivables − payables
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="rounded-md border bg-background">
          <div className="border-b p-4">
            <h2 className="font-semibold">Last 6 months</h2>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Month</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead className="text-right">Expenses</TableHead>
                <TableHead className="text-right">Net</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {months.map((k) => {
                const rev = revenueByMonth[k] ?? 0;
                const exp = expenseByMonth[k] ?? 0;
                const net = rev - exp;
                return (
                  <TableRow key={k}>
                    <TableCell>{monthLabel(k)}</TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(rev, currency)}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(exp, currency)}
                    </TableCell>
                    <TableCell
                      className={`text-right font-medium ${
                        net < 0 ? "text-destructive" : ""
                      }`}
                    >
                      {formatCurrency(net, currency)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        <p className="text-xs text-muted-foreground">
          Revenue counts paid invoices only. Invoiced total (all statuses): {formatCurrency(totalInvoiced, currency)}.
        </p>
      </div>

      {/* ======================= MOBILE ======================= */}
      <div className="min-h-dvh bg-[#f2f4f7] md:hidden">
        {/* Header */}
        <header
          className="flex items-center gap-3 px-5 pb-4"
          style={{ paddingTop: "max(1rem, env(safe-area-inset-top))" }}
        >
          <Link
            href="/dashboard"
            aria-label="Back"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm transition-transform active:scale-95"
          >
            <ChevronLeft className="h-5 w-5 text-gray-700" />
          </Link>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              Finance
            </p>
            <h1 className="text-lg font-bold leading-tight text-gray-900">
              Reports
            </h1>
          </div>
        </header>

        <div className="space-y-5 px-5 pb-24">
          {/* Hero — Net Profit */}
          <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-fuchsia-600 via-fuchsia-700 to-fuchsia-900 p-5 text-white shadow-xl shadow-fuchsia-600/20">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-white/5 blur-2xl" />
            <div className="relative">
              <div className="flex items-center gap-1.5">
                {netProfit >= 0 ? (
                  <TrendingUp className="h-3.5 w-3.5 text-emerald-300" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5 text-red-300" />
                )}
                <p className="text-xs font-medium text-white/80">Net profit</p>
              </div>
              <h2
                className={`mt-1 break-words text-3xl font-bold tracking-tight ${
                  netProfit < 0 ? "text-red-200" : ""
                }`}
              >
                {formatCurrency(netProfit, currency)}
              </h2>
              <p className="mt-0.5 text-[11px] font-medium text-white/70">
                {paidRevenue > 0
                  ? `${margin >= 0 ? "" : "−"}${Math.abs(margin).toFixed(
                      1
                    )}% margin · all time`
                  : "No paid revenue yet"}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <div className="flex items-center gap-1">
                    <ArrowDownLeft className="h-3 w-3 text-emerald-200" />
                    <p className="text-[10px] font-medium uppercase tracking-wider text-white/70">
                      Revenue
                    </p>
                  </div>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {formatCurrency(paidRevenue, currency)}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <div className="flex items-center gap-1">
                    <ArrowUpRight className="h-3 w-3 text-red-200" />
                    <p className="text-[10px] font-medium uppercase tracking-wider text-white/70">
                      Expenses
                    </p>
                  </div>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {formatCurrency(totalExpenses, currency)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Secondary KPI grid */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-white p-3.5 shadow-sm">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                <Wallet className="h-4 w-4" />
              </div>
              <p className="mt-2 text-[10px] font-medium uppercase tracking-wider text-gray-400">
                Working capital
              </p>
              <p
                className={`mt-0.5 break-words text-base font-bold tabular-nums ${
                  workingCapital < 0 ? "text-red-600" : "text-gray-900"
                }`}
              >
                {formatCurrency(workingCapital, currency)}
              </p>
            </div>

            <div className="rounded-2xl bg-white p-3.5 shadow-sm">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <ArrowDownLeft className="h-4 w-4" />
              </div>
              <p className="mt-2 text-[10px] font-medium uppercase tracking-wider text-gray-400">
                Receivables
              </p>
              <p className="mt-0.5 break-words text-base font-bold tabular-nums text-gray-900">
                {formatCurrency(receivables, currency)}
              </p>
            </div>

            <div className="rounded-2xl bg-white p-3.5 shadow-sm">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100 text-red-600">
                <ArrowUpRight className="h-4 w-4" />
              </div>
              <p className="mt-2 text-[10px] font-medium uppercase tracking-wider text-gray-400">
                Payables
              </p>
              <p className="mt-0.5 break-words text-base font-bold tabular-nums text-gray-900">
                {formatCurrency(payables, currency)}
              </p>
            </div>

            <div className="rounded-2xl bg-white p-3.5 shadow-sm">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                <FileText className="h-4 w-4" />
              </div>
              <p className="mt-2 text-[10px] font-medium uppercase tracking-wider text-gray-400">
                Unpaid invoices
              </p>
              <p className="mt-0.5 break-words text-base font-bold tabular-nums text-gray-900">
                {formatCurrency(unpaidInvoices, currency)}
              </p>
            </div>
          </div>

          {/* Monthly breakdown */}
          <section>
            <div className="mb-2 flex items-center justify-between px-1">
              <h2 className="text-[13px] font-bold text-gray-900">
                Last 6 months
              </h2>
              <span className="text-[11px] font-medium text-gray-400">
                Revenue vs. Expenses
              </span>
            </div>

            <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
              {months.map((k, i) => {
                const rev = revenueByMonth[k] ?? 0;
                const exp = expenseByMonth[k] ?? 0;
                const net = rev - exp;
                const revPct = (rev / maxMonthly) * 100;
                const expPct = (exp / maxMonthly) * 100;
                const empty = rev === 0 && exp === 0;

                return (
                  <div
                    key={k}
                    className={`p-4 ${i !== 0 ? "border-t border-gray-100" : ""}`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold text-gray-900">
                        {monthShort(k)}{" "}
                        <span className="text-[11px] font-normal text-gray-400">
                          {k.split("-")[0]}
                        </span>
                      </p>
                      <p
                        className={`text-sm font-bold tabular-nums ${
                          empty
                            ? "text-gray-300"
                            : net < 0
                            ? "text-red-600"
                            : "text-emerald-600"
                        }`}
                      >
                        {empty ? "—" : formatCurrency(net, currency)}
                      </p>
                    </div>

                    {!empty && (
                      <div className="mt-2 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="w-8 text-[10px] font-medium text-gray-400">
                            Rev
                          </span>
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: `${revPct}%` }}
                            />
                          </div>
                          <span className="w-14 text-right text-[10px] tabular-nums text-gray-500">
                            {compact(rev)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-8 text-[10px] font-medium text-gray-400">
                            Exp
                          </span>
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100">
                            <div
                              className="h-full rounded-full bg-red-500"
                              style={{ width: `${expPct}%` }}
                            />
                          </div>
                          <span className="w-14 text-right text-[10px] tabular-nums text-gray-500">
                            {compact(exp)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Footnote */}
          <div className="rounded-2xl bg-gray-50 p-3.5">
            <div className="flex items-start gap-2">
              <Receipt className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-400" />
              <p className="text-[11px] leading-relaxed text-gray-500">
                Revenue counts paid invoices only. Invoiced total (all
                statuses):{" "}
                <span className="font-semibold text-gray-700">
                  {formatCurrency(totalInvoiced, currency)}
                </span>
                .
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}