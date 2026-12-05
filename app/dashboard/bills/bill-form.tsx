"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, X } from "lucide-react";
import { createBill } from "./actions";

export function BillForm({ currency = "UGX" }: { currency?: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      const r = await createBill({
        supplierName: String(form.get("supplierName") ?? "").trim(),
        total: parseFloat(String(form.get("total") ?? "0")),
        dueAt: String(form.get("dueAt") ?? "") || null,
      });
      if ("error" in r) return setError(r.error);
      setOpen(false);
    });
  }

  function close() {
    setOpen(false);
    setError("");
  }

  /* ---------- CLOSED ---------- */
  if (!open) {
    return (
      <>
        <Button onClick={() => setOpen(true)} className="hidden md:inline-flex">
          New Bill
        </Button>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="New bill"
          className="fixed right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-violet-600 text-white shadow-lg shadow-violet-600/30 transition-transform active:scale-95 md:hidden"
          style={{ bottom: "calc(5rem + env(safe-area-inset-bottom))" }}
        >
          <Plus className="h-6 w-6" />
        </button>
      </>
    );
  }

  return (
    <>
      {/* ================= MOBILE BOTTOM SHEET ================= */}
      <div className="fixed inset-0 z-[60] md:hidden">
        <button
          type="button"
          aria-label="Close"
          onClick={close}
          className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        />
        <div className="absolute inset-x-0 bottom-0 max-h-[90dvh] overflow-y-auto rounded-t-[24px] bg-white shadow-2xl">
          <div className="sticky top-0 z-10 flex justify-center bg-white pt-3">
            <div className="h-1.5 w-10 rounded-full bg-gray-200" />
          </div>
          <div
            className="px-5 pt-3"
            style={{
              paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))",
            }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">New Bill</h2>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100"
              >
                <X className="h-4 w-4 text-gray-500" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="m-supplierName" className="text-xs font-medium text-gray-500">
                  Supplier
                </Label>
                <Input
                  id="m-supplierName"
                  name="supplierName"
                  required
                  placeholder="Acme Supplies"
                  className="h-11 rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-total" className="text-xs font-medium text-gray-500">
                  Amount
                </Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">
                    {currency}
                  </span>
                  <Input
                    id="m-total"
                    name="total"
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0.00"
                    className="h-11 rounded-xl pl-7 text-base font-semibold tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-dueAt" className="text-xs font-medium text-gray-500">
                  Due date
                </Label>
                <Input
                  id="m-dueAt"
                  name="dueAt"
                  type="date"
                  className="h-11 rounded-xl"
                />
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}

              <Button
                type="submit"
                disabled={pending}
                className="h-12 w-full rounded-xl text-sm font-semibold"
              >
                {pending ? "Saving..." : "Create Bill"}
              </Button>
            </form>
          </div>
        </div>
      </div>

      {/* ================= DESKTOP INLINE FORM (unchanged) ================= */}
      <form
        onSubmit={handleSubmit}
        className="hidden w-full flex-col gap-3 rounded-lg border bg-background p-4 md:flex md:flex-row md:items-end"
      >
        <div className="flex-1 space-y-1">
          <Label htmlFor="supplierName">Supplier</Label>
          <Input id="supplierName" name="supplierName" required />
        </div>
        <div className="w-full space-y-1 sm:w-32">
          <Label htmlFor="total">Amount</Label>
          <Input id="total" name="total" type="number" step="0.01" min="0.01" required />
        </div>
        <div className="w-full space-y-1 sm:w-40">
          <Label htmlFor="dueAt">Due date</Label>
          <Input id="dueAt" name="dueAt" type="date" />
        </div>
        <div className="flex gap-2">
          <Button type="submit" disabled={pending}>
            {pending ? "Saving..." : "Save"}
          </Button>
          <Button type="button" variant="ghost" onClick={close}>
            Cancel
          </Button>
        </div>
        {error && (
          <p className="w-full text-sm text-destructive sm:basis-full">
            {error}
          </p>
        )}
      </form>
    </>
  );
}