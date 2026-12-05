import { db } from "@/db";
import { ledgerAccount } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentSession, isModelEnabled } from "@/lib/session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AccountForm } from "./account-form";
import {
  ChevronLeft,
  CreditCard,
  PieChart,
  Receipt,
  TrendingUp,
  Wallet,
  BookOpen,
} from "lucide-react";

export const instant = false;

const TYPE_ORDER = ["ASSET", "LIABILITY", "EQUITY", "REVENUE", "EXPENSE"] as const;
type AccountType = (typeof TYPE_ORDER)[number];

const TYPE_LABEL: Record<AccountType, string> = {
  ASSET: "Assets",
  LIABILITY: "Liabilities",
  EQUITY: "Equity",
  REVENUE: "Revenue",
  EXPENSE: "Expenses",
};

const TYPE_STYLE: Record<
  AccountType,
  { icon: typeof Wallet; bg: string; text: string; dot: string }
> = {
  ASSET: { icon: Wallet, bg: "bg-blue-100", text: "text-blue-600", dot: "bg-blue-500" },
  LIABILITY: { icon: CreditCard, bg: "bg-red-100", text: "text-red-600", dot: "bg-red-500" },
  EQUITY: { icon: PieChart, bg: "bg-purple-100", text: "text-purple-600", dot: "bg-purple-500" },
  REVENUE: { icon: TrendingUp, bg: "bg-emerald-100", text: "text-emerald-600", dot: "bg-emerald-500" },
  EXPENSE: { icon: Receipt, bg: "bg-orange-100", text: "text-orange-600", dot: "bg-orange-500" },
};

export default async function ChartOfAccountsPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/api/guest/init?next=/dashboard/chart-of-accounts");
  if (!(await isModelEnabled(session.organizationId, "chart-of-accounts")))
    redirect("/dashboard");

  const accounts = await db
    .select()
    .from(ledgerAccount)
    .where(eq(ledgerAccount.organizationId, session.organizationId))
    .orderBy(asc(ledgerAccount.code));

  const grouped = TYPE_ORDER.map((type) => ({
    type,
    accounts: accounts.filter((a) => a.type === type),
  }));

  const counts = TYPE_ORDER.reduce<Record<AccountType, number>>((acc, t) => {
    acc[t] = grouped.find((g) => g.type === t)?.accounts.length ?? 0;
    return acc;
  }, {} as Record<AccountType, number>);
  const total = accounts.length;

  return (
    <>
      {/* ======================= DESKTOP (unchanged) ======================= */}
      <div className="hidden space-y-6 md:block">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Chart of Accounts</h1>
            <p className="text-sm text-muted-foreground">
              {accounts.length} accounts
            </p>
          </div>
          <AccountForm />
        </div>

        {grouped.map(({ type, accounts }) =>
          accounts.length === 0 ? null : (
            <Card key={type}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">{type}</CardTitle>
              </CardHeader>
              <CardContent>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-muted-foreground">
                      <th className="pb-2 font-medium">Code</th>
                      <th className="pb-2 font-medium">Name</th>
                    </tr>
                  </thead>
                  <tbody>
                    {accounts.map((a) => (
                      <tr key={a.id} className="border-t">
                        <td className="py-2 font-mono text-xs">{a.code}</td>
                        <td className="py-2">{a.name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )
        )}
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
              Accounting
            </p>
            <h1 className="text-lg font-bold leading-tight text-gray-900">
              Chart of Accounts
            </h1>
          </div>
        </header>

        <div className="space-y-5 px-5 pb-24">
          {/* Hero */}
          <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900 p-5 text-white shadow-xl shadow-slate-800/30">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-white/5 blur-2xl" />
            <div className="relative">
              <div className="flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-slate-300" />
                <p className="text-xs font-medium text-white/80">Total accounts</p>
              </div>
              <h2 className="mt-1 text-3xl font-bold tracking-tight">{total}</h2>
              <p className="mt-0.5 text-[11px] font-medium text-white/70">
                Across {grouped.filter((g) => g.accounts.length > 0).length}{" "}
                {grouped.filter((g) => g.accounts.length > 0).length === 1
                  ? "category"
                  : "categories"}
              </p>

              {/* Distribution */}
              <div className="mt-4 grid grid-cols-5 gap-1.5">
                {TYPE_ORDER.map((t) => (
                  <div
                    key={t}
                    className="rounded-lg bg-white/10 px-1.5 py-1.5 text-center backdrop-blur-sm"
                  >
                    <p className="text-[9px] font-semibold uppercase tracking-wider text-white/60">
                      {t.slice(0, 3)}
                    </p>
                    <p className="mt-0.5 text-sm font-bold tabular-nums">
                      {counts[t]}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Empty state */}
          {total === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-16 text-center shadow-sm">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                <BookOpen className="h-7 w-7" />
              </div>
              <p className="mt-4 text-sm font-semibold text-gray-900">
                No accounts yet
              </p>
              <p className="mt-1 max-w-[16rem] text-xs leading-relaxed text-gray-500">
                Tap the + button to add your first ledger account.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {grouped.map(({ type, accounts }) => {
                if (accounts.length === 0) return null;
                const style = TYPE_STYLE[type];
                const Icon = style.icon;
                return (
                  <section key={type}>
                    <div className="mb-2 flex items-center justify-between px-1">
                      <div className="flex items-center gap-2">
                        <div
                          className={`flex h-6 w-6 items-center justify-center rounded-md ${style.bg} ${style.text}`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </div>
                        <h3 className="text-[13px] font-bold text-gray-900">
                          {TYPE_LABEL[type]}
                        </h3>
                      </div>
                      <span className="text-[11px] font-medium text-gray-400">
                        {accounts.length}
                      </span>
                    </div>

                    <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
                      {accounts.map((a, i) => (
                        <div
                          key={a.id}
                          className={`flex items-center gap-3 px-4 py-3 ${
                            i !== 0 ? "border-t border-gray-100" : ""
                          }`}
                        >
                          <div
                            className={`h-8 w-1 shrink-0 rounded-full ${style.dot}`}
                          />
                          <span className="w-14 shrink-0 font-mono text-xs font-semibold text-gray-500">
                            {a.code}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-gray-900">
                            {a.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>

        {/* FAB lives here on mobile */}
        <AccountForm />
      </div>
    </>
  );
}