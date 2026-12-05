"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Landmark, Plus, X } from "lucide-react";
import { createBankAccount } from "./actions";

export function BankAccountForm({
  primary = false,
}: {
  primary?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      const r = await createBankAccount({
        name: String(form.get("name") ?? "").trim(),
        accountNumber: String(form.get("accountNumber") ?? "").trim() || null,
        currency: String(form.get("currency") ?? "USD"),
        openingBalance: parseFloat(String(form.get("openingBalance") ?? "0")),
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
        <Button onClick={() => setOpen(true)} className="hidden md:inline-flex">
          Add Account
        </Button>

        {primary ? (
          // Only FAB when no accounts exist yet
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Add account"
            className="fixed right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 transition-transform active:scale-95 md:hidden"
            style={{ bottom: "calc(5rem + env(safe-area-inset-bottom))" }}
          >
            <Plus className="h-6 w-6" />
          </button>
        ) : (
          // Secondary FAB stacked above Add Transaction
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Add account"
            className="fixed right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-white text-indigo-600 shadow-lg shadow-indigo-600/20 transition-transform active:scale-95 md:hidden"
            style={{ bottom: "calc(10rem + env(safe-area-inset-bottom))" }}
          >
            <Landmark className="h-5 w-5" />
          </button>
        )}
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
                New Bank Account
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
                <Label htmlFor="m-name" className="text-xs font-medium text-gray-500">
                  Account name
                </Label>
                <Input
                  id="m-name"
                  name="name"
                  required
                  placeholder="Business Checking"
                  className="h-11 rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-accountNumber" className="text-xs font-medium text-gray-500">
                  Account number
                </Label>
                <Input
                  id="m-accountNumber"
                  name="accountNumber"
                  placeholder="Optional"
                  inputMode="numeric"
                  className="h-11 rounded-xl font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="m-currency" className="text-xs font-medium text-gray-500">
                    Currency
                  </Label>
                  <select
                    id="m-currency"
                    name="currency"
                    className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm"
                    defaultValue="USD"
                  >
                    <option>USD</option>
                    <option>EUR</option>
                    <option>GBP</option>
                    <option>UGX</option>
                    <option>KES</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="m-openingBalance" className="text-xs font-medium text-gray-500">
                    Opening balance
                  </Label>
                  <Input
                    id="m-openingBalance"
                    name="openingBalance"
                    type="number"
                    step="0.01"
                    defaultValue="0"
                    className="h-11 rounded-xl tabular-nums"
                  />
                </div>
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}

              <Button
                type="submit"
                disabled={pending}
                className="h-12 w-full rounded-xl text-sm font-semibold"
              >
                {pending ? "Saving..." : "Create Account"}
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
          <h2 className="text-lg font-bold">Add Bank Account</h2>
          <div className="space-y-1">
            <Label htmlFor="name">Account name</Label>
            <Input id="name" name="name" required placeholder="Business Checking" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="accountNumber">Account number</Label>
            <Input id="accountNumber" name="accountNumber" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="currency">Currency</Label>
            <select
              id="currency"
              name="currency"
              className="flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
              defaultValue="USD"
            >
              <option>USD</option>
              <option>EUR</option>
              <option>GBP</option>
              <option>UGX</option>
              <option>KES</option>
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="openingBalance">Opening balance</Label>
            <Input
              id="openingBalance"
              name="openingBalance"
              type="number"
              step="0.01"
              defaultValue="0"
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