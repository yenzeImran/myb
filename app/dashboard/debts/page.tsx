import { db } from "@/db";
import { debt, organization } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentSession, isModelEnabled } from "@/lib/session";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { DebtForm } from "./debt-form";
import { DebtActions } from "./debt-actions";
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, HandCoins } from "lucide-react";

export default async function DebtsPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/api/guest/init?next=/dashboard/debts");
  if (!(await isModelEnabled(session.organizationId, "debts"))) redirect("/dashboard");

  const [org] = await db
    .select()
    .from(organization)
    .where(eq(organization.id, session.organizationId))
    .limit(1);
  const currency = org?.currency ?? "UGX";

  const rows = await db
    .select()
    .from(debt)
    .where(eq(debt.organizationId, session.organizationId))
    .orderBy(desc(debt.createdAt));

  const receivableRows = rows.filter((r) => r.type === "receivable");
  const payableRows = rows.filter((r) => r.type === "payable");

  const receivables = receivableRows.reduce(
    (s, r) => s + (r.amount - r.amountPaid),
    0
  );
  const payables = payableRows.reduce(
    (s, r) => s + (r.amount - r.amountPaid),
    0
  );
  const net = receivables - payables;

  return (
    <>
      {/* ======================= DESKTOP (unchanged) ======================= */}
      <div className="hidden space-y-6 md:block">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Debts</h1>
            <p className="text-sm text-muted-foreground">
              Owed to you and owed by you.
            </p>
          </div>
          <DebtForm />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                Receivable (owed to you)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-emerald-600">
                {formatCurrency(receivables, currency)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                Payable (you owe)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {formatCurrency(payables, currency)}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="rounded-md border bg-background">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Counterparty</TableHead>
                <TableHead className="hidden sm:table-cell">Description</TableHead>
                <TableHead className="hidden md:table-cell">Due</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Outstanding</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                    No debts recorded yet.
                  </TableCell>
                </TableRow>
              )}
              {rows.map((row) => {
                const outstanding = row.amount - row.amountPaid;
                return (
                  <TableRow key={row.id}>
                    <TableCell>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          row.type === "receivable"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {row.type}
                      </span>
                    </TableCell>
                    <TableCell className="font-medium">{row.counterparty}</TableCell>
                    <TableCell className="hidden max-w-[14rem] truncate sm:table-cell">
                      {row.description ?? "—"}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {row.dueAt ? new Date(row.dueAt).toLocaleDateString() : "—"}
                    </TableCell>
                    <TableCell className="text-right">{formatCurrency(row.amount, currency)}</TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(outstanding, currency)}
                    </TableCell>
                    <TableCell className="capitalize">{row.status}</TableCell>
                    <TableCell className="text-right">
                      {row.status !== "settled" && <DebtActions id={row.id} />}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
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
              Debts
            </h1>
          </div>
        </header>

        <div className="space-y-5 px-5 pb-24">
          {/* Hero */}
          <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-emerald-500 via-emerald-600 to-emerald-800 p-5 text-white shadow-xl shadow-emerald-500/20">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-white/5 blur-2xl" />
            <div className="relative">
              <p className="text-xs font-medium text-white/80">Net position</p>
              <h2
                className={`mt-1 break-words text-3xl font-bold tracking-tight ${
                  net < 0 ? "text-red-200" : ""
                }`}
              >
                {formatCurrency(net, currency)}
              </h2>
              <p className="mt-0.5 text-[11px] font-medium text-white/70">
                {net >= 0 ? "In your favour" : "You owe more than you're owed"}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <div className="flex items-center gap-1">
                    <ArrowDownLeft className="h-3 w-3 text-emerald-200" />
                    <p className="text-[10px] font-medium uppercase tracking-wider text-white/70">
                      Receivable
                    </p>
                  </div>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {formatCurrency(receivables, currency)}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <div className="flex items-center gap-1">
                    <ArrowUpRight className="h-3 w-3 text-red-200" />
                    <p className="text-[10px] font-medium uppercase tracking-wider text-white/70">
                      Payable
                    </p>
                  </div>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {formatCurrency(payables, currency)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Empty state */}
          {rows.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-16 text-center shadow-sm">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <HandCoins className="h-7 w-7" />
              </div>
              <p className="mt-4 text-sm font-semibold text-gray-900">
                No debts yet
              </p>
              <p className="mt-1 max-w-[16rem] text-xs leading-relaxed text-gray-500">
                Tap the + button to record money you're owed or money you owe.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Receivable section */}
              {receivableRows.length > 0 && (
                <section>
                  <div className="mb-2 flex items-center justify-between px-1">
                    <h3 className="text-[13px] font-bold text-gray-900">
                      Receivable
                    </h3>
                    <span className="text-[11px] font-medium text-emerald-600">
                      {formatCurrency(receivables, currency)}
                    </span>
                  </div>
                  <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
                    {receivableRows.map((row, i) => {
                      const outstanding = row.amount - row.amountPaid;
                      return (
                        <div
                          key={row.id}
                          className={`flex items-start gap-3 p-4 ${
                            i !== 0 ? "border-t border-gray-100" : ""
                          }`}
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                            <ArrowDownLeft className="h-5 w-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <p className="truncate text-sm font-semibold text-gray-900">
                                {row.counterparty}
                              </p>
                              <p className="shrink-0 text-sm font-bold tabular-nums text-gray-900">
                                {formatCurrency(outstanding, currency)}
                              </p>
                            </div>
                            <p className="mt-0.5 truncate text-[11px] text-gray-500">
                              {row.description ?? "No description"}
                            </p>
                            <div className="mt-2 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold capitalize text-gray-600">
                                  {row.status}
                                </span>
                                {row.dueAt && (
                                  <span className="text-[10px] text-gray-400">
                                    Due{" "}
                                    {new Date(row.dueAt).toLocaleDateString(
                                      "en-US",
                                      { month: "short", day: "numeric" }
                                    )}
                                  </span>
                                )}
                                {row.amountPaid > 0 && (
                                  <span className="text-[10px] text-gray-400">
                                    · of {formatCurrency(row.amount, currency)}
                                  </span>
                                )}
                              </div>
                              {row.status !== "settled" && (
                                <DebtActions id={row.id} compact />
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Payable section */}
              {payableRows.length > 0 && (
                <section>
                  <div className="mb-2 flex items-center justify-between px-1">
                    <h3 className="text-[13px] font-bold text-gray-900">
                      Payable
                    </h3>
                    <span className="text-[11px] font-medium text-red-600">
                      {formatCurrency(payables, currency)}
                    </span>
                  </div>
                  <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
                    {payableRows.map((row, i) => {
                      const outstanding = row.amount - row.amountPaid;
                      return (
                        <div
                          key={row.id}
                          className={`flex items-start gap-3 p-4 ${
                            i !== 0 ? "border-t border-gray-100" : ""
                          }`}
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
                            <ArrowUpRight className="h-5 w-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <p className="truncate text-sm font-semibold text-gray-900">
                                {row.counterparty}
                              </p>
                              <p className="shrink-0 text-sm font-bold tabular-nums text-gray-900">
                                {formatCurrency(outstanding, currency)}
                              </p>
                            </div>
                            <p className="mt-0.5 truncate text-[11px] text-gray-500">
                              {row.description ?? "No description"}
                            </p>
                            <div className="mt-2 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold capitalize text-gray-600">
                                  {row.status}
                                </span>
                                {row.dueAt && (
                                  <span className="text-[10px] text-gray-400">
                                    Due{" "}
                                    {new Date(row.dueAt).toLocaleDateString(
                                      "en-US",
                                      { month: "short", day: "numeric" }
                                    )}
                                  </span>
                                )}
                                {row.amountPaid > 0 && (
                                  <span className="text-[10px] text-gray-400">
                                    · of {formatCurrency(row.amount, currency)}
                                  </span>
                                )}
                              </div>
                              {row.status !== "settled" && (
                                <DebtActions id={row.id} compact />
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>

        {/* FAB lives here on mobile */}
        <DebtForm />
      </div>
    </>
  );
}