"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, X } from "lucide-react";
import { createTransaction } from "./actions";

export function TransactionForm({
  accounts,
  currency = "UGX",
}: {
  accounts: { id: string; name: string }[];
  currency?: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  if (accounts.length === 0) return null;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      const r = await createTransaction({
        bankAccountId: String(form.get("bankAccountId") ?? ""),
        description: String(form.get("description") ?? "").trim(),
        amount: parseFloat(String(form.get("amount") ?? "0")),
      });
      if ("error" in r) return setError(r.error);
      setOpen(false);
    });
  }

  function close() {
    setOpen(false);
    setError("");
  }

  if (!open) {
    return (
      <>
        <Button
          variant="outline"
          onClick={() => setOpen(true)}
          className="hidden md:inline-flex"
        >
          Add Transaction
        </Button>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Add transaction"
          className="fixed right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 transition-transform active:scale-95 md:hidden"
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
              <h2 className="text-lg font-bold text-gray-900">
                Add Transaction
              </h2>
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
                <Label htmlFor="m-bankAccountId" className="text-xs font-medium text-gray-500">
                  Account
                </Label>
                <select
                  id="m-bankAccountId"
                  name="bankAccountId"
                  required
                  className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-description" className="text-xs font-medium text-gray-500">
                  Description
                </Label>
                <Input
                  id="m-description"
                  name="description"
                  required
                  placeholder="Grocery Store"
                  className="h-11 rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-amount" className="text-xs font-medium text-gray-500">
                  Amount
                </Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">
                    {currency}
                  </span>
                  <Input
                    id="m-amount"
                    name="amount"
                    type="number"
                    step="0.01"
                    required
                    placeholder="100.00 or −50.00"
                    className="h-11 rounded-xl pl-7 text-base font-semibold tabular-nums"
                  />
                </div>
                <p className="text-[11px] leading-relaxed text-gray-500">
                  Use a negative amount (e.g.{" "}
                  <span className="font-mono text-gray-700">-50.00</span>) for
                  withdrawals.
                </p>
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}

              <Button
                type="submit"
                disabled={pending}
                className="h-12 w-full rounded-xl text-sm font-semibold"
              >
                {pending ? "Saving..." : "Add Transaction"}
              </Button>
            </form>
          </div>
        </div>
      </div>

      {/* ================= DESKTOP MODAL (unchanged) ================= */}
      <div className="hidden md:flex fixed inset-0 z-[60] items-center justify-center bg-black/40 p-4">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md space-y-3 rounded-lg border bg-background p-6"
        >
          <h2 className="text-lg font-bold">Add Transaction</h2>
          <div className="space-y-1">
            <Label htmlFor="bankAccountId">Account</Label>
            <select
              id="bankAccountId"
              name="bankAccountId"
              className="flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
              required
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="description">Description</Label>
            <Input id="description" name="description" required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="amount">Amount (negative for withdrawals)</Label>
            <Input
              id="amount"
              name="amount"
              type="number"
              step="0.01"
              required
              placeholder="100.00 or -50.00"
            />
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
      </div>
    </>
  );
}