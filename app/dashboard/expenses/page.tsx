import { db } from "@/db";
import { expense, organization } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentSession, isModelEnabled } from "@/lib/session";
import { formatCurrency } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ExpenseForm } from "./expense-form";
import { ChevronLeft, Receipt } from "lucide-react";

function dayLabel(d: Date) {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const same = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
  if (same(d, today)) return "Today";
  if (same(d, yesterday)) return "Yesterday";
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

export default async function ExpensesPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/api/guest/init?next=/dashboard/expenses");

  const orgId = session.organizationId;

  if (!(await isModelEnabled(orgId, "expenses"))) {
    redirect("/dashboard");
  }

  const [org] = await db
    .select()
    .from(organization)
    .where(eq(organization.id, orgId))
    .limit(1);
  const currency = org?.currency ?? "UGX";

  const rows = await db
    .select()
    .from(expense)
    .where(eq(expense.organizationId, orgId))
    .orderBy(desc(expense.date));

  const total = rows.reduce((sum, r) => sum + r.amount, 0);

  const now = new Date();
  const thisMonthTotal = rows
    .filter((r) => {
      const d = new Date(r.date);
      return (
        d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
      );
    })
    .reduce((s, r) => s + r.amount, 0);

  // Group by calendar day (rows already sorted desc)
  const groups: { key: string; label: string; items: typeof rows }[] = [];
  const map = new Map<string, typeof rows>();
  for (const r of rows) {
    const k = new Date(r.date).toDateString();
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(r);
  }
  for (const [k, items] of map) {
    groups.push({ key: k, label: dayLabel(new Date(k)), items });
  }

  return (
    <>
      {/* ======================= DESKTOP (unchanged) ======================= */}
      <div className="hidden space-y-6 md:block">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Expenses</h1>
            <p className="text-sm text-muted-foreground">
              {rows.length} {rows.length === 1 ? "record" : "records"} · {formatCurrency(total, currency)} total
            </p>
          </div>
          <ExpenseForm organizationId={orgId} />
        </div>

        <div className="rounded-md border bg-background">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="hidden sm:table-cell">Category</TableHead>
                <TableHead classN$ame="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="py-8 text-center text-muted-foreground"
                  >
                    No expenses recorded yet. Add your first one above.
                  </TableCell>
                </TableRow>
              )}
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="whitespace-nowrap">
                    {new Date(row.date).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="max-w-[16rem] truncate">
                    {row.description}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {row.category ?? "—"}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(row.amount, currency)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* ======================= MOBILE ======================= */}
      <div className="min-h-dvh bg-[#f2f4f7] md:hidden">
        {/* Header */}
        <header
          className="flex items-center justify-between px-5 pb-4"
          style={{ paddingTop: "max(1rem, env(safe-area-inset-top))" }}
        >
          <div className="flex items-center gap-3">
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
                Expenses
              </h1>
            </div>
          </div>
        </header>

        <div className="space-y-5 px-5 pb-24">
          {/* Hero */}
          <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-orange-500 via-orange-600 to-orange-700 p-5 text-white shadow-xl shadow-orange-500/20">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-white/5 blur-2xl" />
            <div className="relative">
              <p className="text-xs font-medium text-white/80">Total Expenses</p>
              <h2 className="mt-1 break-words text-3xl font-bold tracking-tight">
                {formatCurrency(total, currency)}
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                    This month
                  </p>
                  <p className="mt-0.5 text-sm font-bold">
                    {formatCurrency(thisMonthTotal, currency)}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                    Records
                  </p>
                  <p className="mt-0.5 text-sm font-bold">{rows.length}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Empty state */}
          {rows.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-16 text-center shadow-sm">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-orange-100 text-orange-600">
                <Receipt className="h-7 w-7" />
              </div>
              <p className="mt-4 text-sm font-semibold text-gray-900">
                No expenses yet
              </p>
              <p className="mt-1 max-w-[16rem] text-xs leading-relaxed text-gray-500">
                Tap the + button to record your first expense.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {groups.map((g) => (
                <section key={g.key}>
                  <div className="mb-2 flex items-center justify-between px-1">
                    <h3 className="text-[13px] font-bold text-gray-900">
                      {g.label}
                    </h3>
                    <span className="text-[11px] font-medium text-gray-400">
                      {formatCurrency(
                        g.items.reduce((s, r) => s + r.amount, 0),
                        currency
                      )}
                    </span>
                  </div>

                  <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
                    {g.items.map((row, i) => (
                      <div
                        key={row.id}
                        className={`flex items-center gap-3 px-4 py-3 ${
                          i !== 0 ? "border-t border-gray-100" : ""
                        }`}
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-600">
                          <Receipt className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-gray-900">
                            {row.description}
                          </p>
                          <p className="truncate text-[11px] text-gray-500">
                            {row.category ?? "Uncategorized"}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-bold tabular-nums text-gray-900">
                          {formatCurrency(row.amount, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

        {/* FAB lives here on mobile */}
        <ExpenseForm organizationId={orgId} />
      </div>
    </>
  );
}