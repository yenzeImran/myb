import { db } from "@/db";
import { warehouse, stockMovement, product } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentSession, isModelEnabled } from "@/lib/session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WarehouseForm } from "./warehouse-form";
import { WarehouseDelete } from "./warehouse-delete";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  MapPin,
  Package,
  Warehouse as WarehouseIcon,
} from "lucide-react";

export const instant = false;

export default async function WarehousesPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/api/guest/init?next=/dashboard/warehouses");
  if (!(await isModelEnabled(session.organizationId, "warehouses")))
    redirect("/dashboard");

  const rows = await db
    .select()
    .from(warehouse)
    .where(eq(warehouse.organizationId, session.organizationId))
    .orderBy(desc(warehouse.createdAt));

  const recentMovements = await db
    .select()
    .from(stockMovement)
    .where(eq(stockMovement.organizationId, session.organizationId))
    .orderBy(desc(stockMovement.createdAt))
    .limit(10);

  const products = await db
    .select()
    .from(product)
    .where(eq(product.organizationId, session.organizationId));
  const productById = new Map(products.map((p) => [p.id, p]));

  const inCount = recentMovements.filter((m) => m.type === "in").length;
  const outCount = recentMovements.filter((m) => m.type === "out").length;

  return (
    <>
      {/* ======================= DESKTOP (unchanged) ======================= */}
      <div className="hidden space-y-6 md:block">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Warehouses</h1>
            <p className="text-sm text-muted-foreground">
              {rows.length} locations
            </p>
          </div>
          <WarehouseForm />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.length === 0 && (
            <p className="rounded-md border bg-background p-6 text-center text-sm text-muted-foreground sm:col-span-2 lg:col-span-3">
              No warehouses yet.
            </p>
          )}
          {rows.map((w) => (
            <Card key={w.id}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-base">{w.name}</CardTitle>
                <WarehouseDelete id={w.id} />
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  {w.location ?? "No location set"}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Recent stock movements</CardTitle>
          </CardHeader>
          <CardContent>
            {recentMovements.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No movements yet. Adjust product stock to see activity.
              </p>
            ) : (
              <ul className="space-y-1 text-sm">
                {recentMovements.map((m) => {
                  const p = productById.get(m.productId);
                  return (
                    <li
                      key={m.id}
                      className="flex justify-between border-b py-1 last:border-0"
                    >
                      <span>
                        <span
                          className={
                            m.type === "in" ? "text-emerald-600" : "text-red-600"
                          }
                        >
                          {m.type === "in" ? "+" : "−"}
                          {m.quantity}
                        </span>{" "}
                        {p?.name ?? "Unknown"} · {m.reference ?? "—"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(m.createdAt).toLocaleDateString()}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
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
              Inventory
            </p>
            <h1 className="text-lg font-bold leading-tight text-gray-900">
              Warehouses
            </h1>
          </div>
        </header>

        <div className="space-y-5 px-5 pb-24">
          {/* Hero */}
          <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-purple-600 via-purple-700 to-purple-900 p-5 text-white shadow-xl shadow-purple-700/25">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-white/5 blur-2xl" />
            <div className="relative">
              <div className="flex items-center gap-1.5">
                <WarehouseIcon className="h-3.5 w-3.5 text-purple-200" />
                <p className="text-xs font-medium text-white/80">Locations</p>
              </div>
              <h2 className="mt-1 text-3xl font-bold tracking-tight">
                {rows.length}
              </h2>
              <p className="mt-0.5 text-[11px] font-medium text-white/70">
                {rows.length === 1 ? "Warehouse" : "Warehouses"} storing your
                inventory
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
                    {inCount}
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
                    {outCount}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Empty state */}
          {rows.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-16 text-center shadow-sm">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-purple-100 text-purple-600">
                <WarehouseIcon className="h-7 w-7" />
              </div>
              <p className="mt-4 text-sm font-semibold text-gray-900">
                No warehouses yet
              </p>
              <p className="mt-1 max-w-[16rem] text-xs leading-relaxed text-gray-500">
                Tap the + button to add your first storage location.
              </p>
            </div>
          ) : (
            <section>
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="text-[13px] font-bold text-gray-900">
                  Your locations
                </h2>
                <span className="text-[11px] font-medium text-gray-400">
                  {rows.length}
                </span>
              </div>

              <div className="space-y-2.5">
                {rows.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-100 text-purple-600">
                      <WarehouseIcon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-gray-900">
                        {w.name}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-gray-500">
                        <MapPin className="h-3 w-3 shrink-0" />
                        {w.location ?? "No location set"}
                      </p>
                    </div>
                    <WarehouseDelete id={w.id} name={w.name} compact />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Recent movements */}
          {recentMovements.length > 0 && (
            <section>
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="text-[13px] font-bold text-gray-900">
                  Recent movements
                </h2>
                <span className="text-[11px] font-medium text-gray-400">
                  Last {recentMovements.length}
                </span>
              </div>

              <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
                {recentMovements.map((m, i) => {
                  const p = productById.get(m.productId);
                  const isIn = m.type === "in";
                  return (
                    <div
                      key={m.id}
                      className={`flex items-start gap-3 p-3.5 ${
                        i !== 0 ? "border-t border-gray-100" : ""
                      }`}
                    >
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                          isIn
                            ? "bg-emerald-100 text-emerald-600"
                            : "bg-red-100 text-red-600"
                        }`}
                      >
                        {isIn ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-gray-900">
                            {p?.name ?? "Unknown"}
                          </p>
                          <p
                            className={`shrink-0 text-sm font-bold tabular-nums ${
                              isIn ? "text-emerald-600" : "text-red-600"
                            }`}
                          >
                            {isIn ? "+" : "−"}
                            {m.quantity}
                          </p>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-gray-500">
                          {m.reference ?? "No reference"}
                        </p>
                      </div>
                      <p className="shrink-0 text-[10px] font-medium text-gray-400">
                        {new Date(m.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* FAB lives here on mobile */}
        <WarehouseForm />
      </div>
    </>
  );
}