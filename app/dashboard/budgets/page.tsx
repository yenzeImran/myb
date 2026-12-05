import { db } from "@/db";
import { budget, expense, organization } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentSession, isModelEnabled } from "@/lib/session";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BudgetForm } from "./budget-form";
import { ChevronLeft, PiggyBank, AlertTriangle, CheckCircle2 } from "lucide-react";

export const instant = false;

export default async function BudgetsPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/api/guest/init?next=/dashboard/budgets");
  if (!(await isModelEnabled(session.organizationId, "budgets")))
    redirect("/dashboard");

  const [org] = await db
    .select()
    .from(organization)
    .where(eq(organization.id, session.organizationId))
    .limit(1);
  const currency = org?.currency ?? "UGX";

  const rows = await db
    .select()
    .from(budget)
    .where(eq(budget.organizationId, session.organizationId))
    .orderBy(desc(budget.periodStart));

  // Pull all expenses once; filter per budget in JS (cheap, avoids N queries)
  const allExpenses = await db
    .select()
    .from(expense)
    .where(eq(expense.organizationId, session.organizationId));

  // Correctly scoped to each budget's period + optional category
  const enriched = rows.map((b) => {
    const actual = allExpenses
      .filter((e) => {
        if (b.category && e.category !== b.category) return false;
        const d = new Date(e.date);
        return d >= new Date(b.periodStart) && d <= new Date(b.periodEnd);
      })
      .reduce((s, e) => s + e.amount, 0);
    return { ...b, actual };
  });

  const totalBudgeted = enriched.reduce((s, b) => s + b.budgetedAmount, 0);
  const totalSpent = enriched.reduce((s, b) => s + b.actual, 0);
  const totalRemaining = totalBudgeted - totalSpent;
  const overallPct = totalBudgeted > 0 ? (totalSpent / totalBudgeted) * 100 : 0;

  const overBudget = enriched.filter((b) => b.actual > b.budgetedAmount);
  const onTrack = enriched.filter((b) => b.actual <= b.budgetedAmount);

  // Sort all budgets by utilization descending (most urgent first) for the mobile list
  const sorted = [...enriched].sort((a, b) => {
    const aPct = a.budgetedAmount > 0 ? a.actual / a.budgetedAmount : 0;
    const bPct = b.budgetedAmount > 0 ? b.actual / b.budgetedAmount : 0;
    return bPct - aPct;
  });

  return (
    <>
      {/* ======================= DESKTOP (unchanged UI) ======================= */}
      <div className="hidden space-y-6 md:block">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Budgets</h1>
            <p className="text-sm text-muted-foreground">
              {rows.length} budgets · variance against actual spend
            </p>
          </div>
          <BudgetForm currency={currency} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {enriched.length === 0 && (
            <p className="rounded-md border bg-background p-6 text-center text-sm text-muted-foreground sm:col-span-2">
              No budgets yet.
            </p>
          )}
          {enriched.map((b) => {
            const variance = b.budgetedAmount - b.actual;
            const pct =
              b.budgetedAmount > 0 ? (b.actual / b.budgetedAmount) * 100 : 0;
            const over = variance < 0;
            return (
              <Card key={b.id}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">
                    {b.name}
                    {b.category && (
                      <span className="ml-2 text-xs text-muted-foreground">
                        ({b.category})
                      </span>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-bold">
                      {formatCurrency(b.actual, currency)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      of {formatCurrency(b.budgetedAmount, currency)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full ${over ? "bg-destructive" : "bg-primary"}`}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                  <p
                    className={`text-xs ${
                      over ? "text-destructive" : "text-emerald-600"
                    }`}
                  >
                    {over
                      ? `Over by ${formatCurrency(Math.abs(variance), currency)}`
                      : `${formatCurrency(variance, currency)} remaining`}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(b.periodStart).toLocaleDateString()} –{" "}
                    {new Date(b.periodEnd).toLocaleDateString()}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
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
              Budgets
            </h1>
          </div>
        </header>

        <div className="space-y-5 px-5 pb-24">
          {/* Hero */}
          <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-teal-500 via-teal-600 to-teal-800 p-5 text-white shadow-xl shadow-teal-500/20">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-white/5 blur-2xl" />
            <div className="relative">
              <p className="text-xs font-medium text-white/80">Total budgeted</p>
              <h2 className="mt-1 break-words text-3xl font-bold tracking-tight">
                {formatCurrency(totalBudgeted, currency)}
              </h2>
              <p className="mt-0.5 text-[11px] font-medium text-white/70">
                {formatCurrency(totalSpent, currency)} spent · {overallPct.toFixed(0)}% used
              </p>

              {/* Overall progress bar */}
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/20">
                <div
                  className={`h-full rounded-full transition-all ${
                    overallPct > 100 ? "bg-red-300" : "bg-teal-200"
                  }`}
                  style={{ width: `${Math.min(overallPct, 100)}%` }}
                />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                    Remaining
                  </p>
                  <p
                    className={`mt-0.5 text-sm font-bold tabular-nums ${
                      totalRemaining < 0 ? "text-red-200" : ""
                    }`}
                  >
                    {formatCurrency(Math.abs(totalRemaining), currency)}
                    {totalRemaining < 0 && " over"}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                    Budgets
                  </p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {enriched.length}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Status summary pills */}
          {enriched.length > 0 && (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-white p-3.5 shadow-sm">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-gray-400">
                    On track
                  </p>
                </div>
                <p className="mt-2 text-lg font-bold tabular-nums text-gray-900">
                  {onTrack.length}
                </p>
              </div>
              <div className="rounded-2xl bg-white p-3.5 shadow-sm">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100 text-red-600">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-gray-400">
                    Over budget
                  </p>
                </div>
                <p className="mt-2 text-lg font-bold tabular-nums text-gray-900">
                  {overBudget.length}
                </p>
              </div>
            </div>
          )}

          {/* Empty state */}
          {enriched.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-16 text-center shadow-sm">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-100 text-teal-600">
                <PiggyBank className="h-7 w-7" />
              </div>
              <p className="mt-4 text-sm font-semibold text-gray-900">
                No budgets yet
              </p>
              <p className="mt-1 max-w-[16rem] text-xs leading-relaxed text-gray-500">
                Tap the + button to set your first spending budget.
              </p>
            </div>
          ) : (
            <section>
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="text-[13px] font-bold text-gray-900">
                  All budgets
                </h2>
                <span className="text-[11px] font-medium text-gray-400">
                  Most used first
                </span>
              </div>

              <div className="space-y-2.5">
                {sorted.map((b) => {
                  const variance = b.budgetedAmount - b.actual;
                  const pct =
                    b.budgetedAmount > 0
                      ? (b.actual / b.budgetedAmount) * 100
                      : 0;
                  const over = variance < 0;
                  const nearLimit = !over && pct >= 80;

                  const barColor = over
                    ? "bg-red-500"
                    : nearLimit
                    ? "bg-amber-500"
                    : "bg-teal-500";
                  const statusBg = over
                    ? "bg-red-100 text-red-700"
                    : nearLimit
                    ? "bg-amber-100 text-amber-700"
                    : "bg-emerald-100 text-emerald-700";
                  const statusLabel = over
                    ? "Over budget"
                    : nearLimit
                    ? "Near limit"
                    : "On track";

                  return (
                    <div
                      key={b.id}
                      className="overflow-hidden rounded-2xl bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-gray-900">
                            {b.name}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-gray-500">
                            {b.category ? `${b.category} · ` : ""}
                            {new Date(b.periodStart).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                            })}
                            {" – "}
                            {new Date(b.periodEnd).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                            })}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusBg}`}
                        >
                          {statusLabel}
                        </span>
                      </div>

                      <div className="mt-3 flex items-baseline justify-between gap-2">
                        <span className="text-lg font-bold tabular-nums text-gray-900">
                          {formatCurrency(b.actual, currency)}
                        </span>
                        <span className="text-[11px] text-gray-500 tabular-nums">
                          of {formatCurrency(b.budgetedAmount, currency)}
                        </span>
                      </div>

                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
                        <div
                          className={`h-full rounded-full ${barColor}`}
                          style={{ width: `${Math.min(pct, 100)}%` }}
                        />
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <p
                          className={`text-[11px] font-semibold ${
                            over ? "text-red-600" : "text-gray-600"
                          }`}
                        >
                          {over
                            ? `Over by ${formatCurrency(Math.abs(variance), currency)}`
                            : `${formatCurrency(variance, currency)} remaining`}
                        </p>
                        <p className="text-[11px] font-semibold tabular-nums text-gray-400">
                          {pct.toFixed(0)}% used
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* FAB lives here on mobile */}
        <BudgetForm />
      </div>
    </>
  );
}