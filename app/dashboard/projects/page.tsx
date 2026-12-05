import { db } from "@/db";
import { project, timeEntry, organization } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentSession, isModelEnabled } from "@/lib/session";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProjectForm } from "./project-form";
import { LogTimeForm } from "./log-time-form";
import { ProjectActions } from "./project-action";
import {
  ChevronLeft,
  CheckCircle2,
  Clock,
  FolderKanban,
  Wallet,
} from "lucide-react";

export const instant = false;

export default async function ProjectsPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/api/guest/init?next=/dashboard/projects");
  if (!(await isModelEnabled(session.organizationId, "projects")))
    redirect("/dashboard");

  const [org] = await db
    .select()
    .from(organization)
    .where(eq(organization.id, session.organizationId))
    .limit(1);
  const currency = org?.currency ?? "UGX";

  const projects = await db
    .select()
    .from(project)
    .where(eq(project.organizationId, session.organizationId))
    .orderBy(desc(project.createdAt));

  const allEntries = await db
    .select()
    .from(timeEntry)
    .where(eq(timeEntry.organizationId, session.organizationId));

  const byProject = new Map<string, typeof allEntries>();
  for (const e of allEntries) {
    const arr = byProject.get(e.projectId) ?? [];
    arr.push(e);
    byProject.set(e.projectId, arr);
  }

  const totalHours = allEntries.reduce((s, e) => s + e.hours, 0);
  const billableHours = allEntries
    .filter((e) => e.billable)
    .reduce((s, e) => s + e.hours, 0);

  const activeProjects = projects.filter((p) => p.status === "active");
  const completedProjects = projects.filter((p) => p.status !== "active");
  const activeProjectOptions = activeProjects.map((p) => ({
    id: p.id,
    name: p.name,
  }));

  return (
    <>
      {/* ======================= DESKTOP (unchanged) ======================= */}
      <div className="hidden space-y-6 md:block">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Projects</h1>
            <p className="text-sm text-muted-foreground">
              {projects.length} projects · {totalHours.toFixed(1)}h logged (
              {billableHours.toFixed(1)}h billable)
            </p>
          </div>
          <div className="flex gap-2">
            <LogTimeForm projects={activeProjectOptions} />
            <ProjectForm currency={currency} />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {projects.length === 0 && (
            <p className="rounded-md border bg-background p-6 text-center text-sm text-muted-foreground md:col-span-2">
              No projects yet.
            </p>
          )}
          {projects.map((p) => {
            const entries = byProject.get(p.id) ?? [];
            const hours = entries.reduce((s, e) => s + e.hours, 0);
            const billable = entries
              .filter((e) => e.billable)
              .reduce((s, e) => s + e.hours, 0);
            return (
              <Card key={p.id}>
                <CardHeader className="flex flex-row items-start justify-between pb-2">
                  <div>
                    <CardTitle className="text-base">{p.name}</CardTitle>
                    <p className="text-xs text-muted-foreground">
                      {p.client ?? "No client"}
                    </p>
                  </div>
                  <Badge variant={p.status === "active" ? "default" : "secondary"}>
                    {p.status}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded border p-2">
                      <p className="text-muted-foreground">Hours</p>
                      <p className="text-lg font-bold">{hours.toFixed(1)}</p>
                    </div>
                    <div className="rounded border p-2">
                      <p className="text-muted-foreground">Billable</p>
                      <p className="text-lg font-bold">{billable.toFixed(1)}</p>
                    </div>
                    <div className="rounded border p-2">
                      <p className="text-muted-foreground">Budget</p>
                      <p className="text-lg font-bold">{formatCurrency(p.budget, currency)}</p>
                    </div>
                  </div>
                  {entries.length > 0 && (
                    <ul className="space-y-1 text-xs">
                      {entries.slice(0, 3).map((e) => (
                        <li
                          key={e.id}
                          className="flex justify-between border-b pb-1 last:border-0"
                        >
                          <span className="truncate">{e.description ?? "—"}</span>
                          <span className="text-muted-foreground">
                            {e.hours}h
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {p.status === "active" && <ProjectActions id={p.id} />}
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
              Work
            </p>
            <h1 className="text-lg font-bold leading-tight text-gray-900">
              Projects
            </h1>
          </div>
        </header>

        <div className="space-y-5 px-5 pb-40">
          {/* Hero */}
          <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-cyan-500 via-cyan-600 to-cyan-800 p-5 text-white shadow-xl shadow-cyan-500/20">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-white/5 blur-2xl" />
            <div className="relative">
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-cyan-200" />
                <p className="text-xs font-medium text-white/80">
                  Billable hours
                </p>
              </div>
              <h2 className="mt-1 break-words text-3xl font-bold tracking-tight">
                {billableHours.toLocaleString("en-US", {
                  minimumFractionDigits: 1,
                })}
                h
              </h2>
              <p className="mt-0.5 text-[11px] font-medium text-white/70">
                {totalHours.toFixed(1)}h total logged
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                    Active
                  </p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {activeProjects.length}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                    Completed
                  </p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {completedProjects.length}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Empty state */}
          {projects.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-16 text-center shadow-sm">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-cyan-100 text-cyan-600">
                <FolderKanban className="h-7 w-7" />
              </div>
              <p className="mt-4 text-sm font-semibold text-gray-900">
                No projects yet
              </p>
              <p className="mt-1 max-w-[16rem] text-xs leading-relaxed text-gray-500">
                Tap the + button to create your first project.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Active section */}
              {activeProjects.length > 0 && (
                <section>
                  <div className="mb-2 flex items-center justify-between px-1">
                    <h3 className="text-[13px] font-bold text-gray-900">
                      Active
                    </h3>
                    <span className="text-[11px] font-medium text-gray-400">
                      {activeProjects.length}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {activeProjects.map((p) => {
                      const entries = byProject.get(p.id) ?? [];
                      const hours = entries.reduce((s, e) => s + e.hours, 0);
                      const billable = entries
                        .filter((e) => e.billable)
                        .reduce((s, e) => s + e.hours, 0);
                      const billablePct =
                        hours > 0 ? (billable / hours) * 100 : 0;
                      return (
                        <div
                          key={p.id}
                          className="overflow-hidden rounded-2xl bg-white shadow-sm"
                        >
                          <div className="border-b border-gray-100 p-4">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold text-gray-900">
                                  {p.name}
                                </p>
                                <p className="mt-0.5 truncate text-[11px] text-gray-500">
                                  {p.client ?? "No client"}
                                </p>
                              </div>
                              <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                Active
                              </span>
                            </div>
                          </div>

                          <div className="p-3.5">
                            <div className="grid grid-cols-3 gap-2">
                              <div className="rounded-xl bg-gray-50 p-2 text-center">
                                <p className="text-[10px] font-medium uppercase tracking-wider text-gray-400">
                                  Hours
                                </p>
                                <p className="mt-0.5 text-sm font-bold tabular-nums text-gray-900">
                                  {hours.toFixed(1)}
                                </p>
                              </div>
                              <div className="rounded-xl bg-cyan-50 p-2 text-center">
                                <p className="text-[10px] font-medium uppercase tracking-wider text-cyan-600/70">
                                  Billable
                                </p>
                                <p className="mt-0.5 text-sm font-bold tabular-nums text-cyan-700">
                                  {billable.toFixed(1)}
                                </p>
                              </div>
                              <div className="rounded-xl bg-gray-50 p-2 text-center">
                                <p className="text-[10px] font-medium uppercase tracking-wider text-gray-400">
                                  Budget
                                </p>
                                <p className="mt-0.5 text-sm font-bold tabular-nums text-gray-900">
                                  {formatCurrency(p.budget, currency)}
                                </p>
                              </div>
                            </div>

                            {hours > 0 && (
                              <div className="mt-3">
                                <div className="flex items-center justify-between text-[10px] text-gray-500">
                                  <span>Billable ratio</span>
                                  <span className="font-semibold tabular-nums">
                                    {billablePct.toFixed(0)}%
                                  </span>
                                </div>
                                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-100">
                                  <div
                                    className="h-full rounded-full bg-cyan-500"
                                    style={{ width: `${billablePct}%` }}
                                  />
                                </div>
                              </div>
                            )}

                            {entries.length > 0 && (
                              <div className="mt-3 space-y-1">
                                {entries.slice(0, 2).map((e) => (
                                  <div
                                    key={e.id}
                                    className="flex items-center justify-between gap-2 text-[11px]"
                                  >
                                    <span className="min-w-0 flex-1 truncate text-gray-600">
                                      {e.description ?? "No description"}
                                    </span>
                                    <span
                                      className={`shrink-0 font-semibold tabular-nums ${
                                        e.billable
                                          ? "text-cyan-600"
                                          : "text-gray-400"
                                      }`}
                                    >
                                      {e.hours}h
                                    </span>
                                  </div>
                                ))}
                                {entries.length > 2 && (
                                  <p className="text-[10px] text-gray-400">
                                    +{entries.length - 2} more entries
                                  </p>
                                )}
                              </div>
                            )}

                            <div className="mt-3 flex justify-end">
                              <ProjectActions id={p.id} compact />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Completed section */}
              {completedProjects.length > 0 && (
                <section>
                  <div className="mb-2 flex items-center justify-between px-1">
                    <h3 className="text-[13px] font-bold text-gray-900">
                      Completed
                    </h3>
                    <span className="text-[11px] font-medium text-gray-400">
                      {completedProjects.length}
                    </span>
                  </div>
                  <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
                    {completedProjects.map((p, i) => {
                      const entries = byProject.get(p.id) ?? [];
                      const hours = entries.reduce((s, e) => s + e.hours, 0);
                      return (
                        <div
                          key={p.id}
                          className={`flex items-center gap-3 p-4 ${
                            i !== 0 ? "border-t border-gray-100" : ""
                          }`}
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                            <CheckCircle2 className="h-5 w-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-gray-900">
                              {p.name}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-gray-500">
                              {p.client ?? "No client"} · {hours.toFixed(1)}h
                            </p>
                          </div>
                          <span className="shrink-0 text-[11px] font-medium tabular-nums text-gray-400">
                            {formatCurrency(p.budget, currency)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>

        {/* FABs — Log Time stacks above New Project */}
        <LogTimeForm projects={activeProjectOptions} />
        <ProjectForm />
      </div>
    </>
  );
}