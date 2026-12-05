import { db } from "@/db";
import { bankAccount, bankTransaction, organization } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentSession, isModelEnabled } from "@/lib/session";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BankAccountForm } from "./bank-account-form";
import { TransactionForm } from "./transaction-form";
import { ReconcileButton } from "./reconcile-button";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Landmark,
  Wallet,
} from "lucide-react";

export const instant = false;

export default async function BankingPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/api/guest/init?next=/dashboard/banking");
  if (!(await isModelEnabled(session.organizationId, "banking")))
    redirect("/dashboard");

  const [org] = await db
    .select()
    .from(organization)
    .where(eq(organization.id, session.organizationId))
    .limit(1);
  const currency = org?.currency ?? "UGX";

  const accounts = await db
    .select()
    .from(bankAccount)
    .where(eq(bankAccount.organizationId, session.organizationId))
    .orderBy(desc(bankAccount.createdAt));

  const transactions = await db
    .select()
    .from(bankTransaction)
    .where(eq(bankTransaction.organizationId, session.organizationId))
    .orderBy(desc(bankTransaction.date))
    .limit(50);

  const txByAccount = new Map<string, typeof transactions>();
  for (const t of transactions) {
    const arr = txByAccount.get(t.bankAccountId) ?? [];
    arr.push(t);
    txByAccount.set(t.bankAccountId, arr);
  }

  const balances = accounts.map((a) => {
    const txs = txByAccount.get(a.id) ?? [];
    const balance = a.openingBalance + txs.reduce((s, t) => s + t.amount, 0);
    return { ...a, balance, txs };
  });

  const totalBalance = balances.reduce((s, b) => s + b.balance, 0);
  const totalIn = transactions
    .filter((t) => t.amount > 0)
    .reduce((s, t) => s + t.amount, 0);
  const totalOut = Math.abs(
    transactions.filter((t) => t.amount < 0).reduce((s, t) => s + t.amount, 0)
  );
  const reconciledCount = transactions.filter((t) => t.reconciled).length;
  const pendingCount = transactions.length - reconciledCount;
  const reconciledPct =
    transactions.length > 0
      ? (reconciledCount / transactions.length) * 100
      : 0;

  const accountOptions = accounts.map((a) => ({ id: a.id, name: a.name }));

  return (
    <>
      {/* ======================= DESKTOP (unchanged) ======================= */}
      <div className="hidden space-y-6 md:block">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Banking</h1>
            <p className="text-sm text-muted-foreground">
              {accounts.length} accounts · {formatCurrency(totalBalance, currency)} total balance
            </p>
          </div>
          <div className="flex gap-2">
            <TransactionForm accounts={accountOptions} currency={currency} />
            <BankAccountForm />
          </div>
        </div>

        <div className="space-y-4">
          {balances.length === 0 && (
            <p className="rounded-md border bg-background p-6 text-center text-sm text-muted-foreground">
              No bank accounts yet.
            </p>
          )}
          {balances.map((a) => (
            <Card key={a.id}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="text-base">{a.name}</CardTitle>
                  <p className="text-xs text-muted-foreground">
                    {a.accountNumber ?? "No account #"} · {a.currency}
                  </p>
                </div>
                <span
                  className={`text-xl font-bold ${
                    a.balance < 0 ? "text-destructive" : ""
                  }`}
                >
                  {formatCurrency(a.balance, currency)}
                </span>
              </CardHeader>
              <CardContent>
                {a.txs.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No transactions yet.
                  </p>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-muted-foreground">
                        <th className="pb-2">Date</th>
                        <th className="pb-2">Description</th>
                        <th className="pb-2 text-right">Amount</th>
                        <th className="pb-2 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {a.txs.slice(0, 5).map((t) => (
                        <tr key={t.id} className="border-t">
                          <td className="py-1.5 text-xs">
                            {new Date(t.date).toLocaleDateString()}
                          </td>
                          <td className="py-1.5 max-w-[18rem] truncate">
                            {t.description}
                          </td>
                          <td
                            className={`py-1.5 text-right ${
                              t.amount < 0
                                ? "text-destructive"
                                : "text-emerald-600"
                            }`}
                          >
                            {formatCurrency(t.amount, currency)}
                          </td>
                          <td className="py-1.5 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Badge
                                variant={
                                  t.reconciled ? "default" : "secondary"
                                }
                              >
                                {t.reconciled ? "reconciled" : "pending"}
                              </Badge>
                              <ReconcileButton
                                id={t.id}
                                reconciled={t.reconciled}
                              />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </CardContent>
            </Card>
          ))}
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
              Banking
            </h1>
          </div>
        </header>

        <div
          className="space-y-5 px-5"
          style={{
            paddingBottom: "calc(14rem + env(safe-area-inset-bottom))",
          }}
        >
          {/* Hero */}
          <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-indigo-500 via-indigo-600 to-indigo-800 p-5 text-white shadow-xl shadow-indigo-500/20">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-white/5 blur-2xl" />
            <div className="relative">
              <div className="flex items-center gap-1.5">
                <Wallet className="h-3.5 w-3.5 text-indigo-200" />
                <p className="text-xs font-medium text-white/80">
                  Total balance
                </p>
              </div>
              <h2
                className={`mt-1 break-words text-3xl font-bold tracking-tight ${
                  totalBalance < 0 ? "text-red-200" : ""
                }`}
              >
                {formatCurrency(totalBalance, currency)}
              </h2>
              <p className="mt-0.5 text-[11px] font-medium text-white/70">
                {accounts.length}{" "}
                {accounts.length === 1 ? "account" : "accounts"} ·{" "}
                {transactions.length} transactions
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <div className="flex items-center gap-1">
                    <ArrowDownLeft className="h-3 w-3 text-emerald-200" />
                    <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                      In
                    </p>
                  </div>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {formatCurrency(totalIn, currency)}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <div className="flex items-center gap-1">
                    <ArrowUpRight className="h-3 w-3 text-red-200" />
                    <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                      Out
                    </p>
                  </div>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {formatCurrency(totalOut * -1, currency)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Reconciliation summary */}
          {transactions.length > 0 && (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-white p-3.5 shadow-sm">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-gray-400">
                    Reconciled
                  </p>
                </div>
                <p className="mt-2 text-lg font-bold tabular-nums text-gray-900">
                  {reconciledCount}
                </p>
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${reconciledPct}%` }}
                  />
                </div>
              </div>
              <div className="rounded-2xl bg-white p-3.5 shadow-sm">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                    <Clock className="h-4 w-4" />
                  </div>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-gray-400">
                    Pending
                  </p>
                </div>
                <p className="mt-2 text-lg font-bold tabular-nums text-gray-900">
                  {pendingCount}
                </p>
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-amber-500"
                    style={{ width: `${100 - reconciledPct}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Empty state */}
          {balances.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-16 text-center shadow-sm">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                <Landmark className="h-7 w-7" />
              </div>
              <p className="mt-4 text-sm font-semibold text-gray-900">
                No bank accounts yet
              </p>
              <p className="mt-1 max-w-[16rem] text-xs leading-relaxed text-gray-500">
                Tap the + button to add your first account.
              </p>
            </div>
          ) : (
            <section>
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="text-[13px] font-bold text-gray-900">
                  Accounts
                </h2>
                <span className="text-[11px] font-medium text-gray-400">
                  {accounts.length}
                </span>
              </div>

              <div className="space-y-3">
                {balances.map((a) => (
                  <div
                    key={a.id}
                    className="overflow-hidden rounded-2xl bg-white shadow-sm"
                  >
                    {/* Account header */}
                    <div className="border-b border-gray-100 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-gray-900">
                            {a.name}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-gray-500">
                            <span className="font-mono">
                              {a.accountNumber ?? "No account #"}
                            </span>
                            {" · "}
                            {a.currency}
                          </p>
                        </div>
                        <p
                          className={`shrink-0 text-lg font-bold tabular-nums ${
                            a.balance < 0
                              ? "text-red-600"
                              : "text-gray-900"
                          }`}
                        >
                          {formatCurrency(a.balance, currency)}
                        </p>
                      </div>
                    </div>

                    {/* Transactions */}
                    <div className="p-4">
                      {a.txs.length === 0 ? (
                        <p className="py-2 text-center text-[11px] text-gray-500">
                          No transactions yet
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {a.txs.slice(0, 3).map((t) => (
                            <div
                              key={t.id}
                              className="flex items-start justify-between gap-3"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm text-gray-900">
                                  {t.description}
                                </p>
                                <p className="mt-0.5 text-[11px] text-gray-500">
                                  {new Date(t.date).toLocaleDateString(
                                    "en-US",
                                    {
                                      month: "short",
                                      day: "numeric",
                                    }
                                  )}
                                </p>
                              </div>
                              <div className="flex shrink-0 flex-col items-end gap-1">
                                <p
                                  className={`text-sm font-semibold tabular-nums ${
                                    t.amount < 0
                                      ? "text-red-600"
                                      : "text-emerald-600"
                                  }`}
                                >
                                  {formatCurrency(t.amount, currency)}
                                </p>
                                <ReconcileButton
                                  id={t.id}
                                  reconciled={t.reconciled}
                                  compact
                                />
                              </div>
                            </div>
                          ))}
                          {a.txs.length > 3 && (
                            <p className="pt-1 text-center text-[10px] text-gray-400">
                              +{a.txs.length - 3} more transaction
                              {a.txs.length - 3 === 1 ? "" : "s"}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                </div>
              </section>
            )}
        </div>

        {/* FABs — Add Account stacks above Add Transaction when accounts exist */}
        <TransactionForm accounts={accountOptions} />
        <BankAccountForm primary={accounts.length === 0} />
      </div>
    </>
  );
}