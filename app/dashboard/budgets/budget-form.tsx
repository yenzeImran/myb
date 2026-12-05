"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, X } from "lucide-react";
import { createBudget } from "./actions";

export function BudgetForm({ currency = "UGX" }: { currency?: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const today = new Date();
  const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
    .toISOString()
    .slice(0, 10);
  const lastOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0)
    .toISOString()
    .slice(0, 10);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      const r = await createBudget({
        name: String(form.get("name") ?? "").trim(),
        category: String(form.get("category") ?? "").trim() || null,
        periodStart: String(form.get("periodStart") ?? ""),
        periodEnd: String(form.get("periodEnd") ?? ""),
        budgetedAmount: parseFloat(String(form.get("budgetedAmount") ?? "0")),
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
          New Budget
        </Button>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="New budget"
          className="fixed right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-teal-600 text-white shadow-lg shadow-teal-600/30 transition-transform active:scale-95 md:hidden"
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
              <h2 className="text-lg font-bold text-gray-900">New Budget</h2>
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
                <Label htmlFor="m-name" className="text-xs font-medium text-gray-500">
                  Name
                </Label>
                <Input
                  id="m-name"
                  name="name"
                  required
                  placeholder="Marketing budget"
                  className="h-11 rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-category" className="text-xs font-medium text-gray-500">
                  Expense category (optional)
                </Label>
                <Input
                  id="m-category"
                  name="category"
                  placeholder="Marketing"
                  className="h-11 rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-budgetedAmount" className="text-xs font-medium text-gray-500">
                  Budgeted amount
                </Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">
                    {currency}
                  </span>
                  <Input
                    id="m-budgetedAmount"
                    name="budgetedAmount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0.00"
                    className="h-11 rounded-xl pl-7 text-base font-semibold tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="m-periodStart" className="text-xs font-medium text-gray-500">
                    Start
                  </Label>
                  <Input
                    id="m-periodStart"
                    name="periodStart"
                    type="date"
                    defaultValue={firstOfMonth}
                    required
                    className="h-11 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="m-periodEnd" className="text-xs font-medium text-gray-500">
                    End
                  </Label>
                  <Input
                    id="m-periodEnd"
                    name="periodEnd"
                    type="date"
                    defaultValue={lastOfMonth}
                    required
                    className="h-11 rounded-xl"
                  />
                </div>
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}

              <Button
                type="submit"
                disabled={pending}
                className="h-12 w-full rounded-xl text-sm font-semibold"
              >
                {pending ? "Saving..." : "Create Budget"}
              </Button>
            </form>
          </div>
        </div>
      </div>

      {/* ================= DESKTOP INLINE FORM (unchanged) ================= */}
      <form
        onSubmit={handleSubmit}
        className="hidden w-full space-y-3 rounded-lg border bg-background p-4 md:block"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" required placeholder="Marketing budget" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="category">Expense category (optional)</Label>
            <Input id="category" name="category" placeholder="Marketing" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="periodStart">Start</Label>
            <Input id="periodStart" name="periodStart" type="date" defaultValue={firstOfMonth} required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="periodEnd">End</Label>
            <Input id="periodEnd" name="periodEnd" type="date" defaultValue={lastOfMonth} required />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="budgetedAmount">Budgeted amount</Label>
            <Input id="budgetedAmount" name="budgetedAmount" type="number" step="0.01" min="0.01" required />
          </div>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="flex gap-2">
          <Button type="submit" disabled={pending}>
            {pending ? "Saving..." : "Save"}
          </Button>
          <Button type="button" variant="ghost" onClick={close}>
            Cancel
          </Button>
        </div>
      </form>
    </>
  );
}