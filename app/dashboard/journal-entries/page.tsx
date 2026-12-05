import { db } from "@/db";
import { journalEntry, journalLine, ledgerAccount, organization } from "@/db/schema";
import { eq, desc, inArray } from "drizzle-orm";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentSession, isModelEnabled } from "@/lib/session";
import { formatCurrency } from "@/lib/utils";
import { EntryForm } from "./entry-form";
import { BookText, ChevronLeft } from "lucide-react";

export const instant = false;

function dayKey(d: Date) {
  return d.toDateString();
}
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
    year: "numeric",
  });
}

export default async function JournalEntriesPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/api/guest/init?next=/dashboard/journal-entries");
  if (!(await isModelEnabled(session.organizationId, "journal-entries")))
    redirect("/dashboard");

  const [org] = await db
    .select()
    .from(organization)
    .where(eq(organization.id, session.organizationId))
    .limit(1);
  const currency = org?.currency ?? "UGX";

  const entries = await db
    .select()
    .from(journalEntry)
    .where(eq(journalEntry.organizationId, session.organizationId))
    .orderBy(desc(journalEntry.date))
    .limit(100);

  const accounts = await db
    .select()
    .from(ledgerAccount)
    .where(eq(ledgerAccount.organizationId, session.organizationId));

  const entryIds = entries.map((e) => e.id);
  const lines = entryIds.length
    ? await db.select().from(journalLine).where(inArray(journalLine.journalEntryId, entryIds))
    : [];

  const linesByEntry = new Map<string, typeof lines>();
  for (const l of lines) {
    const arr = linesByEntry.get(l.journalEntryId) ?? [];
    arr.push(l);
    linesByEntry.set(l.journalEntryId, arr);
  }
  const accountById = new Map(accounts.map((a) => [a.id, a]));

  // Aggregate for mobile hero
  const totalDebits = lines.reduce((s, l) => s + l.debit, 0);
  const totalCredits = lines.reduce((s, l) => s + l.credit, 0);

  // Group entries by calendar day for mobile
  const dayGroups = new Map<string, typeof entries>();
  for (const e of entries) {
    const k = dayKey(new Date(e.date));
    const arr = dayGroups.get(k) ?? [];
    arr.push(e);
    dayGroups.set(k, arr);
  }

  const accountsForForm = accounts.map((a) => ({
    id: a.id,
    code: a.code,
    name: a.name,
  }));

  return (
    <>
      {/* ======================= DESKTOP (unchanged) ======================= */}
      <div className="hidden space-y-6 md:block">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Journal Entries</h1>
            <p className="text-sm text-muted-foreground">
              {entries.length} entries · double-entry, balanced
            </p>
          </div>
          <EntryForm accounts={accountsForForm} />
        </div>

        <div className="space-y-3">
          {entries.length === 0 && (
            <p className="rounded-md border bg-background p-6 text-center text-sm text-muted-foreground">
              No entries yet. Create your first journal entry above.
            </p>
          )}
          {entries.map((entry) => {
            const entryLines = linesByEntry.get(entry.id) ?? [];
            return (
              <div key={entry.id} className="rounded-md border bg-background">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
                  <div>
                    <p className="font-medium">{entry.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(entry.date).toLocaleDateString()}
                      {entry.reference ? ` · Ref: ${entry.reference}` : ""}
                    </p>
                  </div>
                </div>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-muted-foreground">
                      <th className="px-3 py-2 font-medium">Account</th>
                      <th className="px-3 py-2 text-right font-medium">Debit</th>
                      <th className="px-3 py-2 text-right font-medium">Credit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entryLines.map((l) => {
                      const acc = accountById.get(l.accountId);
                      return (
                        <tr key={l.id} className="border-t">
                          <td className="px-3 py-1.5">
                            <span className="font-mono text-xs text-muted-foreground">{acc?.code}</span>{" "}
                            {acc?.name ?? "?"}
                          </td>
                          <td className="px-3 py-1.5 text-right">
                            {l.debit > 0 ? formatCurrency(l.debit, currency) : ""}
                          </td>
                          <td className="px-3 py-1.5 text-right">
                            {l.credit > 0 ? formatCurrency(l.credit, currency) : ""}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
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
              Accounting
            </p>
            <h1 className="text-lg font-bold leading-tight text-gray-900">
              Journal Entries
            </h1>
          </div>
        </header>

        <div className="space-y-5 px-5 pb-24">
          {/* Hero */}
          <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-gray-700 via-gray-800 to-slate-900 p-5 text-white shadow-xl shadow-gray-800/30">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-white/5 blur-2xl" />
            <div className="relative">
              <div className="flex items-center gap-1.5">
                <BookText className="h-3.5 w-3.5 text-gray-300" />
                <p className="text-xs font-medium text-white/80">Total posted</p>
              </div>
              <h2 className="mt-1 break-words text-3xl font-bold tracking-tight">
                {formatCurrency(totalDebits, currency)}
              </h2>
              <p className="mt-0.5 text-[11px] font-medium text-white/70">
                Debits = credits · balanced
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                    Entries
                  </p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {entries.length}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                    Credits
                  </p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {formatCurrency(totalCredits, currency)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Empty state */}
          {entries.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-16 text-center shadow-sm">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-600">
                <BookText className="h-7 w-7" />
              </div>
              <p className="mt-4 text-sm font-semibold text-gray-900">
                No entries yet
              </p>
              <p className="mt-1 max-w-[16rem] text-xs leading-relaxed text-gray-500">
                Tap the + button to record your first balanced journal entry.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {[...dayGroups.entries()].map(([k, dayEntries]) => (
                <section key={k}>
                  <div className="mb-2 flex items-center justify-between px-1">
                    <h3 className="text-[13px] font-bold text-gray-900">
                      {dayLabel(new Date(k))}
                    </h3>
                    <span className="text-[11px] font-medium text-gray-400">
                      {dayEntries.length}{" "}
                      {dayEntries.length === 1 ? "entry" : "entries"}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {dayEntries.map((entry) => {
                      const entryLines = linesByEntry.get(entry.id) ?? [];
                      const entryDebit = entryLines.reduce(
                        (s, l) => s + l.debit,
                        0
                      );
                      return (
                        <div
                          key={entry.id}
                          className="overflow-hidden rounded-2xl bg-white shadow-sm"
                        >
                          <div className="border-b border-gray-100 p-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <p className="min-w-0 flex-1 truncate text-sm font-semibold text-gray-900">
                                {entry.description}
                              </p>
                              <span className="shrink-0 text-[11px] font-semibold tabular-nums text-gray-500">
                                {formatCurrency(entryDebit, currency)}
                              </span>
                            </div>
                            {entry.reference && (
                              <p className="mt-0.5 truncate text-[10px] text-gray-400">
                                Ref: {entry.reference}
                              </p>
                            )}
                          </div>

                          <div className="p-1.5">
                            {entryLines.map((l) => {
                              const acc = accountById.get(l.accountId);
                              const isDebit = l.debit > 0;
                              const amt = isDebit ? l.debit : l.credit;
                              return (
                                <div
                                  key={l.id}
                                  className="flex items-center gap-2 px-2 py-1.5"
                                >
                                  <span
                                    className={`rounded px-1.5 py-0.5 text-[9px] font-bold tabular-nums ${
                                      isDebit
                                        ? "bg-blue-100 text-blue-700"
                                        : "bg-orange-100 text-orange-700"
                                    }`}
                                  >
                                    {isDebit ? "DR" : "CR"}
                                  </span>
                                  <span className="w-10 shrink-0 font-mono text-[10px] text-gray-400">
                                    {acc?.code}
                                  </span>
                                  <span className="min-w-0 flex-1 truncate text-xs text-gray-700">
                                    {acc?.name ?? "?"}
                                  </span>
                                  <span className="shrink-0 text-xs font-semibold tabular-nums text-gray-900">
                                    {formatCurrency(amt, currency)}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

        {/* FAB lives here on mobile */}
        <EntryForm accounts={accountsForForm} />
      </div>
    </>
  );
}