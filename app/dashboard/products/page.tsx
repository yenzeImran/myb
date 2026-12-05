import { db } from "@/db";
import { product, organization } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentSession, isModelEnabled } from "@/lib/session";
import { formatCurrency } from "@/lib/utils";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ProductForm } from "./product-form";
import { StockAdjust } from "./stock-adjust";
import {
  AlertTriangle,
  Box,
  ChevronLeft,
  Package,
  PackageX,
} from "lucide-react";

export const instant = false;

export default async function ProductsPage() {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/api/guest/init?next=/dashboard/products");
  }

  const inventoryEnabled = await isModelEnabled(
    session!.organizationId,
    "inventory"
  );
  if (!inventoryEnabled) {
    redirect("/dashboard");
  }

  const orgId = session!.organizationId;

  const [org] = await db
    .select()
    .from(organization)
    .where(eq(organization.id, orgId))
    .limit(1);
  const currency = org?.currency ?? "UGX";

  const rows = await db
    .select()
    .from(product)
    .where(eq(product.organizationId, orgId))
    .orderBy(desc(product.createdAt));

  const totalValue = rows.reduce((s, r) => s + r.price * r.stock, 0);
  const lowStock = rows.filter((r) => r.stock > 0 && r.stock < 5).length;
  const outOfStock = rows.filter((r) => r.stock === 0).length;
  const healthy = rows.filter((r) => r.stock >= 5).length;
  const totalUnits = rows.reduce((s, r) => s + r.stock, 0);

  return (
    <>
      {/* ======================= DESKTOP (unchanged) ======================= */}
      <div className="hidden space-y-6 md:block">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Products</h1>
            <p className="text-sm text-muted-foreground">
              {rows.length} SKUs · {formatCurrency(totalValue, currency)} inventory value
              {(lowStock + outOfStock) > 0 && (
                <span className="ml-2 text-amber-600">
                  · {lowStock + outOfStock} need attention
                </span>
              )}
            </p>
          </div>
          <ProductForm currency={currency} />
        </div>

        <div className="rounded-md border bg-background">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Name</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead className="text-right">Value</TableHead>
                <TableHead className="text-right">Adjust</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                    No products yet.
                  </TableCell>
                </TableRow>
              )}
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-mono text-xs">
                    {r.sku ?? "—"}
                  </TableCell>
                  <TableCell className="font-medium">{r.name}</TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(r.price, currency)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={r.stock < 5 ? "destructive" : "secondary"}>
                      {r.stock}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(r.price * r.stock, currency)}
                  </TableCell>
                  <TableCell className="text-right">
                    <StockAdjust id={r.id} stock={r.stock} />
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
              Inventory
            </p>
            <h1 className="text-lg font-bold leading-tight text-gray-900">
              Products
            </h1>
          </div>
        </header>

        <div
          className="space-y-5 px-5"
          style={{
            paddingBottom: "calc(9rem + env(safe-area-inset-bottom))",
          }}
        >
          {/* Hero */}
          <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-purple-500 via-purple-600 to-purple-800 p-5 text-white shadow-xl shadow-purple-500/20">
            <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-white/5 blur-2xl" />
            <div className="relative">
              <div className="flex items-center gap-1.5">
                <Box className="h-3.5 w-3.5 text-purple-200" />
                <p className="text-xs font-medium text-white/80">
                  Inventory value
                </p>
              </div>
              <h2 className="mt-1 break-words text-3xl font-bold tracking-tight">
                {formatCurrency(totalValue, currency)}
              </h2>
              <p className="mt-0.5 text-[11px] font-medium text-white/70">
                {rows.length} {rows.length === 1 ? "SKU" : "SKUs"} ·{" "}
                {totalUnits} {totalUnits === 1 ? "unit" : "units"}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                    Healthy
                  </p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {healthy}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                    Attention
                  </p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums">
                    {lowStock + outOfStock}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Stock status summary */}
          {rows.length > 0 && (
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-white p-3 shadow-sm">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                  <Package className="h-3.5 w-3.5" />
                </div>
                <p className="mt-1.5 text-[10px] font-medium uppercase tracking-wider text-gray-400">
                  In stock
                </p>
                <p className="mt-0.5 text-base font-bold tabular-nums text-gray-900">
                  {healthy}
                </p>
              </div>
              <div className="rounded-2xl bg-white p-3 shadow-sm">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                  <AlertTriangle className="h-3.5 w-3.5" />
                </div>
                <p className="mt-1.5 text-[10px] font-medium uppercase tracking-wider text-gray-400">
                  Low
                </p>
                <p className="mt-0.5 text-base font-bold tabular-nums text-gray-900">
                  {lowStock}
                </p>
              </div>
              <div className="rounded-2xl bg-white p-3 shadow-sm">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-red-100 text-red-600">
                  <PackageX className="h-3.5 w-3.5" />
                </div>
                <p className="mt-1.5 text-[10px] font-medium uppercase tracking-wider text-gray-400">
                  Out
                </p>
                <p className="mt-0.5 text-base font-bold tabular-nums text-gray-900">
                  {outOfStock}
                </p>
              </div>
            </div>
          )}

          {/* Empty state */}
          {rows.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-16 text-center shadow-sm">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-purple-100 text-purple-600">
                <Package className="h-7 w-7" />
              </div>
              <p className="mt-4 text-sm font-semibold text-gray-900">
                No products yet
              </p>
              <p className="mt-1 max-w-[16rem] text-xs leading-relaxed text-gray-500">
                Tap the + button to add your first SKU.
              </p>
            </div>
          ) : (
            <section>
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="text-[13px] font-bold text-gray-900">
                  All products
                </h2>
                <span className="text-[11px] font-medium text-gray-400">
                  {rows.length}
                </span>
              </div>

              <div className="space-y-2.5">
                {rows.map((r) => {
                  const stock = r.stock;
                  const isOut = stock === 0;
                  const isLow = stock > 0 && stock < 5;

                  const stockPill = isOut
                    ? { bg: "bg-red-100", text: "text-red-700", label: "Out" }
                    : isLow
                    ? { bg: "bg-amber-100", text: "text-amber-700", label: "Low" }
                    : { bg: "bg-emerald-100", text: "text-emerald-700", label: "In stock" };

                  const iconBg = isOut
                    ? "bg-red-100 text-red-600"
                    : isLow
                    ? "bg-amber-100 text-amber-600"
                    : "bg-purple-100 text-purple-600";

                  return (
                    <div
                      key={r.id}
                      className="rounded-2xl bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${iconBg}`}
                        >
                          <Package className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="truncate text-sm font-semibold text-gray-900">
                              {r.name}
                            </p>
                            <p className="shrink-0 text-sm font-bold tabular-nums text-gray-900">
                              {formatCurrency(r.price * r.stock, currency)}
                            </p>
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-gray-500">
                            <span className="font-mono">
                              {r.sku ?? "No SKU"}
                            </span>
                            {" · "}
                            {formatCurrency(r.price, currency)} each
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${stockPill.bg} ${stockPill.text}`}
                          >
                            {stockPill.label}
                          </span>
                          <span className="text-[11px] font-medium tabular-nums text-gray-500">
                            {stock} {stock === 1 ? "unit" : "units"}
                          </span>
                        </div>
                        <StockAdjust
                          id={r.id}
                          stock={r.stock}
                          compact
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* FAB lives here on mobile */}
        <ProductForm />
      </div>
    </>
  );
}