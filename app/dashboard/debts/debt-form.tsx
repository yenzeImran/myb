"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, X } from "lucide-react";

type DebtType = "receivable" | "payable";

export function DebtForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [type, setType] = useState<DebtType>("receivable");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/debts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: String(form.get("type") ?? "receivable"),
        counterparty: String(form.get("counterparty") ?? "").trim(),
        description: String(form.get("description") ?? "").trim() || null,
        amount: parseFloat(String(form.get("amount") ?? "0")),
        dueAt: String(form.get("dueAt") ?? "") || null,
      }),
    });
    if (!res.ok) {
      setError("Failed to save");
      setLoading(false);
      return;
    }
    setLoading(false);
    setOpen(false);
    router.refresh();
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
          Add Debt
        </Button>

        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Add debt"
          className="fixed right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 transition-transform active:scale-95 md:hidden"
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
              <h2 className="text-lg font-bold text-gray-900">New Debt</h2>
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
                <Label className="text-xs font-medium text-gray-500">Type</Label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setType("receivable")}
                    className={`h-11 rounded-xl text-sm font-semibold transition ${
                      type === "receivable"
                        ? "bg-emerald-600 text-white"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    Receivable
                  </button>
                  <button
                    type="button"
                    onClick={() => setType("payable")}
                    className={`h-11 rounded-xl text-sm font-semibold transition ${
                      type === "payable"
                        ? "bg-red-600 text-white"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    Payable
                  </button>
                </div>
                <input type="hidden" name="type" value={type} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-counterparty" className="text-xs font-medium text-gray-500">
                  Counterparty
                </Label>
                <Input
                  id="m-counterparty"
                  name="counterparty"
                  required
                  placeholder="Who?"
                  className="h-11 rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-description" className="text-xs font-medium text-gray-500">
                  Description
                </Label>
                <Input
                  id="m-description"
                  name="description"
                  placeholder="Optional"
                  className="h-11 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="m-amount" className="text-xs font-medium text-gray-500">
                    Amount
                  </Label>
                  <Input
                    id="m-amount"
                    name="amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0.00"
                    className="h-11 rounded-xl"
                  />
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
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}

              <Button
                type="submit"
                disabled={loading}
                className="h-12 w-full rounded-xl text-sm font-semibold"
              >
                {loading ? "Saving..." : "Save Debt"}
              </Button>
            </form>
          </div>
        </div>
      </div>

      {/* ================= DESKTOP INLINE FORM ================= */}
      <form
        onSubmit={handleSubmit}
        className="hidden w-full flex-col gap-3 rounded-lg border bg-background p-4 md:flex lg:flex-row lg:items-end"
      >
        <div className="w-full space-y-1 lg:w-32">
          <Label htmlFor="type">Type</Label>
          <select
            id="type"
            name="type"
            className="flex h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm"
            defaultValue="receivable"
          >
            <option value="receivable">Receivable</option>
            <option value="payable">Payable</option>
          </select>
        </div>
        <div className="flex-1 space-y-1">
          <Label htmlFor="counterparty">Counterparty</Label>
          <Input id="counterparty" name="counterparty" required />
        </div>
        <div className="flex-1 space-y-1">
          <Label htmlFor="description">Description</Label>
          <Input id="description" name="description" />
        </div>
        <div className="w-full space-y-1 lg:w-32">
          <Label htmlFor="amount">Amount</Label>
          <Input id="amount" name="amount" type="number" step="0.01" min="0.01" required />
        </div>
        <div className="w-full space-y-1 lg:w-40">
          <Label htmlFor="dueAt">Due date</Label>
          <Input id="dueAt" name="dueAt" type="date" />
        </div>
        <div className="flex gap-2">
          <Button type="submit" disabled={loading}>
            {loading ? "Saving..." : "Save"}
          </Button>
          <Button type="button" variant="ghost" onClick={close}>
            Cancel
          </Button>
        </div>
        {error && (
          <p className="w-full text-sm text-destructive lg:basis-full">{error}</p>
        )}
      </form>
    </>
  );
}