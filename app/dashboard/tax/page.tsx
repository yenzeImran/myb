import { db } from "@/db";
import { taxRate } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentSession, isModelEnabled } from "@/lib/session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TaxForm } from "./tax-form";
import { TaxActions } from "./tax-actions";
import { ChevronLeft, Percent } from "lucide-react";

export const instant = false;

export default async function TaxPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/api/guest/init?next=/dashboard/tax");
  if (!(await isModelEnabled(session.organizationId, "tax")))
    redirect("/dashboard");

  const rows = await db
    .select()
    .from(taxRate)
    .where(eq(taxRate.organizationId, session.organizationId))
    .orderBy(desc(taxRate.createdAt));

  const defaultRate = rows.find((r) => r.isDefault);
  const uniqueTypes = new Set(rows.map((r) => r.taxType)).size;
  const uniqueJurisdictions = new Set(
    rows.map((r) => r.jurisdiction).filter(Boolean)
  ).size;

  // Mobile: default rate first, then others by creation (already desc)
  const sortedForMobile = [...rows].sort((a, b) => {
    if (a.isDefault && !b.isDefault) return -1;
    if (!a.isDefault && b.isDefault) return 1;
    return 0;
  });

  return (
    <>
      {/* ======================= DESKTOP (unchanged) ======================= */}
      <div className="hidden space-y-6 md:block">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Tax Rates</h1>
            <p className="text-sm text-muted-foreground">
              {rows.length} rates configured
            </p>
          </div>
          <TaxForm />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {rows.length === 0 && (
            <p className="rounded-md border bg-background p-6 text-center text-sm text-muted-foreground sm:col-span-2">
              No tax rates yet. Add VAT, sales tax, or custom rates above.
            </p>
          )}
          {rows.map((r) => (
            <Card key={r.id}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-base">
                  {r.name}
                  {r.isDefault && (
                    <Badge className="ml-2" variant="default">
                      Default
                    </Badge>
                  )}
                </CardTitle>
                <span className="text-xl font-bold">{r.rate}%</span>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  {r.taxType}
                  {r.jurisdiction ? ` · ${r.jurisdiction}` : ""}
                </p>
                <div className="mt-3 flex gap-2">
                  {!r.isDefault && <TaxActions id={r.id} action="default" />}
                  <TaxActions id={r.id} action="delete" />
                </div>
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
              Tax Rates
            </h1>
          </div>
        </header>

        <div className="space-y-5 px-5 pb-24">
          {/* Hero — Default rate as headline */}
          <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-rose-500 via-rose-600 to-rose-800 p-5 text-white shadow-xl shadow-rose-500/20">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-white/5 blur-2xl" />
            <div className="relative">
              <div className="flex items-center gap-1.5">
                <Percent className="h-3.5 w-3.5 text-rose-200" />
                <p className="text-xs font-medium text-white/80">
                  {defaultRate ? "Default rate" : "No default set"}
                </p>
              </div>
              <h2 className="mt-1 break-words text-3xl font-bold tracking-tight">
                {defaultRate ? `${defaultRate.rate}%` : "—"}
              </h2>
              <p className="mt-0.5 text-[11px] font-medium text-white/70">
                {defaultRate
                  ? `${defaultRate.name}${defaultRate.jurisdiction ? ` · ${defaultRate.jurisdiction}` : ""}`
                  : rows.length > 0
                  ? "Set a default from any rate below"
                  : "Add your first tax rate to get started"}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                    Rates
                  </p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {rows.length}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                    Types
                  </p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {uniqueTypes}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Empty state */}
          {rows.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-16 text-center shadow-sm">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                <Percent className="h-7 w-7" />
              </div>
              <p className="mt-4 text-sm font-semibold text-gray-900">
                No tax rates yet
              </p>
              <p className="mt-1 max-w-[16rem] text-xs leading-relaxed text-gray-500">
                Tap the + button to add VAT, sales tax, or a custom rate.
              </p>
            </div>
          ) : (
            <section>
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="text-[13px] font-bold text-gray-900">
                  Configured rates
                </h2>
                <span className="text-[11px] font-medium text-gray-400">
                  {rows.length}
                </span>
              </div>

              <div className="space-y-2.5">
                {sortedForMobile.map((r) => {
                  const isDefault = r.isDefault;
                  return (
                    <div
                      key={r.id}
                      className={`rounded-2xl p-4 shadow-sm ${
                        isDefault
                          ? "bg-rose-50 ring-1 ring-rose-200"
                          : "bg-white"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-semibold text-gray-900">
                              {r.name}
                            </p>
                            {isDefault && (
                              <span className="shrink-0 rounded-full bg-rose-600 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-gray-500">
                            {r.taxType}
                            {r.jurisdiction ? ` · ${r.jurisdiction}` : ""}
                          </p>
                        </div>
                        <p
                          className={`shrink-0 text-2xl font-bold tabular-nums ${
                            isDefault ? "text-rose-700" : "text-gray-900"
                          }`}
                        >
                          {r.rate}%
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-end gap-2">
                        {!isDefault && (
                          <TaxActions id={r.id} action="default" compact />
                        )}
                        <TaxActions id={r.id} action="delete" compact />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* FAB lives here on mobile */}
        <TaxForm />
      </div>
    </>
  );
}