import { db } from "@/db";
import { crmContact, crmDeal, organization } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentSession, isModelEnabled } from "@/lib/session";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ContactForm } from "./contact-form";
import { DealForm } from "./deal-form";
import { DealStage } from "./deal-stage";
import {
  Briefcase,
  ChevronLeft,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";

export const instant = false;

const STAGE_ORDER = ["lead", "qualified", "proposal", "won", "lost"] as const;
type Stage = (typeof STAGE_ORDER)[number];

const STAGE_META: Record<
  Stage,
  { label: string; bg: string; text: string; dot: string }
> = {
  lead: { label: "Lead", bg: "bg-gray-100", text: "text-gray-600", dot: "bg-gray-400" },
  qualified: { label: "Qualified", bg: "bg-blue-100", text: "text-blue-600", dot: "bg-blue-500" },
  proposal: { label: "Proposal", bg: "bg-purple-100", text: "text-purple-600", dot: "bg-purple-500" },
  won: { label: "Won", bg: "bg-emerald-100", text: "text-emerald-600", dot: "bg-emerald-500" },
  lost: { label: "Lost", bg: "bg-red-100", text: "text-red-600", dot: "bg-red-500" },
};

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export default async function CrmPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/api/guest/init?next=/dashboard/crm");
  if (!(await isModelEnabled(session.organizationId, "crm")))
    redirect("/dashboard");

  const [org] = await db
    .select()
    .from(organization)
    .where(eq(organization.id, session.organizationId))
    .limit(1);
  const currency = org?.currency ?? "UGX";

  const contacts = await db
    .select()
    .from(crmContact)
    .where(eq(crmContact.organizationId, session.organizationId))
    .orderBy(desc(crmContact.createdAt));

  const deals = await db
    .select()
    .from(crmDeal)
    .where(eq(crmDeal.organizationId, session.organizationId))
    .orderBy(desc(crmDeal.createdAt));

  const pipeline = deals
    .filter((d) => d.stage !== "won" && d.stage !== "lost")
    .reduce((s, d) => s + d.value, 0);
  const won = deals
    .filter((d) => d.stage === "won")
    .reduce((s, d) => s + d.value, 0);

  const contactById = new Map(contacts.map((c) => [c.id, c]));
  const activeDeals = deals.filter(
    (d) => d.stage !== "won" && d.stage !== "lost"
  );
  const winRate =
    deals.filter((d) => d.stage === "won" || d.stage === "lost").length > 0
      ? (deals.filter((d) => d.stage === "won").length /
          deals.filter((d) => d.stage === "won" || d.stage === "lost")
            .length) *
        100
      : 0;

  const contactOptions = contacts.map((c) => ({ id: c.id, name: c.name }));

  return (
    <>
      {/* ======================= DESKTOP (unchanged) ======================= */}
      <div className="hidden space-y-6 md:block">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">CRM</h1>
            <p className="text-sm text-muted-foreground">
              {contacts.length} contacts · {formatCurrency(pipeline, currency)} pipeline · {formatCurrency(won, currency)} won
            </p>
          </div>
          <div className="flex gap-2">
            <ContactForm />
            <DealForm contacts={contactOptions} currency={currency} />
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Contacts</CardTitle>
            </CardHeader>
            <CardContent>
              {contacts.length === 0 ? (
                <p className="text-sm text-muted-foreground">No contacts yet.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {contacts.map((c) => (
                    <li key={c.id} className="border-b pb-2 last:border-0">
                      <p className="font-medium">{c.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {c.company && `${c.company} · `}
                        {c.email ?? "no email"}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Deals</CardTitle>
            </CardHeader>
            <CardContent>
              {deals.length === 0 ? (
                <p className="text-sm text-muted-foreground">No deals yet.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {deals.map((d) => (
                    <li
                      key={d.id}
                      className="flex items-center justify-between border-b pb-2 last:border-0"
                    >
                      <div>
                        <p className="font-medium">{d.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {contactById.get(d.contactId ?? "")?.name ?? "—"} · {formatCurrency(d.value, currency)}
                        </p>
                      </div>
                      <DealStage id={d.id} stage={d.stage} />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Pipeline by stage</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-5">
              {STAGE_ORDER.map((stage) => {
                const stageDeals = deals.filter((d) => d.stage === stage);
                const total = stageDeals.reduce((s, d) => s + d.value, 0);
                return (
                  <div key={stage} className="rounded-md border p-3">
                    <p className="text-xs font-medium capitalize">{stage}</p>
                    <p className="mt-1 text-lg font-bold">
                      {stageDeals.length}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatCurrency(total, currency)}
                    </p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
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
              CRM
            </h1>
          </div>
        </header>

        <div className="space-y-5 px-5 pb-40">
          {/* Hero */}
          <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-amber-500 via-amber-600 to-amber-800 p-5 text-white shadow-xl shadow-amber-500/20">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-white/5 blur-2xl" />
            <div className="relative">
              <div className="flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-amber-200" />
                <p className="text-xs font-medium text-white/80">
                  Pipeline value
                </p>
              </div>
              <h2 className="mt-1 break-words text-3xl font-bold tracking-tight">
                {formatCurrency(pipeline, currency)}
              </h2>
              <p className="mt-0.5 text-[11px] font-medium text-white/70">
                {activeDeals.length} active{" "}
                {activeDeals.length === 1 ? "deal" : "deals"}
                {winRate > 0 && (
                  <> · {winRate.toFixed(0)}% win rate</>
                )}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                    Won
                  </p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {formatCurrency(won, currency)}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                    Contacts
                  </p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {contacts.length}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Empty state */}
          {deals.length === 0 && contacts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-16 text-center shadow-sm">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                <Target className="h-7 w-7" />
              </div>
              <p className="mt-4 text-sm font-semibold text-gray-900">
                No deals or contacts yet
              </p>
              <p className="mt-1 max-w-[16rem] text-xs leading-relaxed text-gray-500">
                Tap + to add your first deal, or use the contact button above.
              </p>
            </div>
          ) : (
            <>
              {/* Deals by stage */}
              {STAGE_ORDER.map((stage) => {
                const stageDeals = deals.filter((d) => d.stage === stage);
                if (stageDeals.length === 0) return null;
                const meta = STAGE_META[stage];
                const subtotal = stageDeals.reduce((s, d) => s + d.value, 0);
                return (
                  <section key={stage}>
                    <div className="mb-2 flex items-center justify-between px-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full ${meta.dot}`}
                        />
                        <h3 className="text-[13px] font-bold text-gray-900">
                          {meta.label}
                        </h3>
                        <span className="rounded-full bg-gray-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600">
                          {stageDeals.length}
                        </span>
                      </div>
                      <span className="text-[11px] font-medium tabular-nums text-gray-500">
                        {formatCurrency(subtotal, currency)}
                      </span>
                    </div>

                    <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
                      {stageDeals.map((d, i) => (
                        <div
                          key={d.id}
                          className={`flex items-start gap-3 p-4 ${
                            i !== 0 ? "border-t border-gray-100" : ""
                          }`}
                        >
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${meta.bg} ${meta.text}`}
                          >
                            <Briefcase className="h-5 w-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <p className="truncate text-sm font-semibold text-gray-900">
                                {d.title}
                              </p>
                              <p className="shrink-0 text-sm font-bold tabular-nums text-gray-900">
                                {formatCurrency(d.value, currency)}
                              </p>
                            </div>
                            <p className="mt-0.5 truncate text-[11px] text-gray-500">
                              {contactById.get(d.contactId ?? "")?.name ??
                                "No contact"}
                            </p>
                            <div className="mt-2 flex items-center justify-end">
                              <DealStage id={d.id} stage={d.stage} compact />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}

              {/* Contacts */}
              {contacts.length > 0 && (
                <section>
                  <div className="mb-2 flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                      <Users className="h-3.5 w-3.5 text-gray-400" />
                      <h3 className="text-[13px] font-bold text-gray-900">
                        Contacts
                      </h3>
                    </div>
                    <span className="text-[11px] font-medium text-gray-400">
                      {contacts.length}
                    </span>
                  </div>

                  <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
                    {contacts.map((c, i) => (
                      <div
                        key={c.id}
                        className={`flex items-center gap-3 p-4 ${
                          i !== 0 ? "border-t border-gray-100" : ""
                        }`}
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-sm font-bold text-amber-700">
                          {initials(c.name)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-gray-900">
                            {c.name}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-gray-500">
                            {[c.company, c.email]
                              .filter(Boolean)
                              .join(" · ") || "No details"}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        {/* FABs — Add Contact stacks above Add Deal */}
        <ContactForm />
        <DealForm contacts={contactOptions} />
      </div>
    </>
  );
}