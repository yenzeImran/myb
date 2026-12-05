import { db } from "@/db";
import { invoice, organization } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentSession, isModelEnabled } from "@/lib/session";
import { formatCurrency } from "@/lib/utils";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { InvoiceForm } from "./invoice-form";
import { InvoiceStatus } from "./invoice-status";
import { ChevronLeft, FileText, Clock, CheckCircle2, AlertCircle } from "lucide-react";

type InvoiceStatusKey = "draft" | "sent" | "paid" | "overdue";

const SECTION_META: Record<
  InvoiceStatusKey,
  { label: string; icon: typeof FileText; bg: string; text: string; dot: string }
> = {
  overdue: { label: "Overdue", icon: AlertCircle, bg: "bg-red-100", text: "text-red-600", dot: "bg-red-500" },
  sent: { label: "Awaiting payment", icon: Clock, bg: "bg-blue-100", text: "text-blue-600", dot: "bg-blue-500" },
  draft: { label: "Draft", icon: FileText, bg: "bg-gray-100", text: "text-gray-600", dot: "bg-gray-400" },
  paid: { label: "Paid", icon: CheckCircle2, bg: "bg-emerald-100", text: "text-emerald-600", dot: "bg-emerald-500" },
};

const SECTION_ORDER: InvoiceStatusKey[] = ["overdue", "sent", "draft", "paid"];

export default async function InvoicesPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/api/guest/init?next=/dashboard/invoices");
  if (!(await isModelEnabled(session.organizationId, "invoicing")))
    redirect("/dashboard");

  const [org] = await db
    .select()
    .from(organization)
    .where(eq(organization.id, session.organizationId))
    .limit(1);
  const currency = org?.currency ?? "UGX";

  const rows = await db
    .select()
    .from(invoice)
    .where(eq(invoice.organizationId, session.organizationId))
    .orderBy(desc(invoice.issuedAt));

  const total = rows.reduce((s, r) => s + r.total, 0);
  const paid = rows
    .filter((r) => r.status === "paid")
    .reduce((s, r) => s + r.total, 0);
  const outstanding = rows
    .filter((r) => r.status !== "paid" && r.status !== "draft")
    .reduce((s, r) => s + r.total, 0);

  // Group for mobile
  const grouped: Record<InvoiceStatusKey, typeof rows> = {
    draft: [],
    sent: [],
    paid: [],
    overdue: [],
  };
  for (const r of rows) {
    const k = (r.status as InvoiceStatusKey) ?? "draft";
    if (grouped[k]) grouped[k].push(r);
  }
  const paidPct = total > 0 ? (paid / total) * 100 : 0;

  return (
    <>
      {/* ======================= DESKTOP (unchanged) ======================= */}
      <div className="hidden space-y-6 md:block">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Invoices</h1>
            <p className="text-sm text-muted-foreground">
              {rows.length} invoices · {formatCurrency(total, currency)} invoiced · {formatCurrency(paid, currency)} paid · {formatCurrency(outstanding, currency)} outstanding
            </p>
          </div>
          <InvoiceForm currency={currency} />
        </div>

        <div className="rounded-md border bg-background">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Number</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="hidden sm:table-cell">Issued</TableHead>
                <TableHead className="hidden md:table-cell">Due</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                    No invoices yet.
                  </TableCell>
                </TableRow>
              )}
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-mono text-xs">{row.number}</TableCell>
                  <TableCell className="max-w-[14rem] truncate">
                    {row.customerName}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {new Date(row.issuedAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {row.dueAt ? new Date(row.dueAt).toLocaleDateString() : "—"}
                  </TableCell>
                  <TableCell>
                    <InvoiceStatus id={row.id} status={row.status} />
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(row.total, currency)}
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
              Sales
            </p>
            <h1 className="text-lg font-bold leading-tight text-gray-900">
              Invoices
            </h1>
          </div>
        </header>

        <div className="space-y-5 px-5 pb-24">
          {/* Hero */}
          <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-blue-500 via-blue-600 to-blue-800 p-5 text-white shadow-xl shadow-blue-500/20">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-white/5 blur-2xl" />
            <div className="relative">
              <p className="text-xs font-medium text-white/80">Total invoiced</p>
              <h2 className="mt-1 break-words text-3xl font-bold tracking-tight">
                {formatCurrency(total, currency)}
              </h2>
              <p className="mt-0.5 text-[11px] font-medium text-white/70">
                {rows.length} {rows.length === 1 ? "invoice" : "invoices"} ·{" "}
                {paidPct.toFixed(0)}% collected
              </p>

              {/* Progress bar */}
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-emerald-300 transition-all"
                  style={{ width: `${paidPct}%` }}
                />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                    Paid
                  </p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {formatCurrency(paid, currency)}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                    Outstanding
                  </p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {formatCurrency(outstanding, currency)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Empty state */}
          {rows.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-16 text-center shadow-sm">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                <FileText className="h-7 w-7" />
              </div>
              <p className="mt-4 text-sm font-semibold text-gray-900">
                No invoices yet
              </p>
              <p className="mt-1 max-w-[16rem] text-xs leading-relaxed text-gray-500">
                Tap the + button to create your first invoice.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {SECTION_ORDER.map((key) => {
                const items = grouped[key];
                if (items.length === 0) return null;
                const meta = SECTION_META[key];
                const Icon = meta.icon;
                const subtotal = items.reduce((s, r) => s + r.total, 0);

                return (
                  <section key={key}>
                    <div className="mb-2 flex items-center justify-between px-1">
                      <div className="flex items-center gap-2">
                        <div
                          className={`flex h-6 w-6 items-center justify-center rounded-md ${meta.bg} ${meta.text}`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </div>
                        <h3 className="text-[13px] font-bold text-gray-900">
                          {meta.label}
                        </h3>
                        <span className="rounded-full bg-gray-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600">
                          {items.length}
                        </span>
                      </div>
                      <span className="text-[11px] font-medium text-gray-500 tabular-nums">
                        {formatCurrency(subtotal, currency)}
                      </span>
                    </div>

                    <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
                      {items.map((row, i) => (
                        <div
                          key={row.id}
                          className={`flex items-start gap-3 p-4 ${
                            i !== 0 ? "border-t border-gray-100" : ""
                          }`}
                        >
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${meta.bg} ${meta.text}`}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <p className="truncate text-sm font-semibold text-gray-900">
                                {row.customerName}
                              </p>
                              <p className="shrink-0 text-sm font-bold tabular-nums text-gray-900">
                                {formatCurrency(row.total, currency)}
                              </p>
                            </div>
                            <div className="mt-1 flex items-center justify-between gap-2">
                              <p className="truncate text-[11px] text-gray-500">
                                <span className="font-mono">{row.number}</span>
                                {" · "}
                                {row.dueAt
                                  ? `Due ${new Date(row.dueAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`
                                  : `Issued ${new Date(row.issuedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
                              </p>
                              <InvoiceStatus id={row.id} status={row.status} compact />
                            </div>
                          </div>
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
        <InvoiceForm />
      </div>
    </>
  );
}