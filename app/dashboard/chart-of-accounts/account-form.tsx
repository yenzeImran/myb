"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, X } from "lucide-react";
import { createAccount } from "./actions";

type AccountType = "ASSET" | "LIABILITY" | "EQUITY" | "REVENUE" | "EXPENSE";

const TYPES: { value: AccountType; label: string; className: string }[] = [
  { value: "ASSET", label: "Asset", className: "bg-blue-100 text-blue-700" },
  { value: "LIABILITY", label: "Liability", className: "bg-red-100 text-red-700" },
  { value: "EQUITY", label: "Equity", className: "bg-purple-100 text-purple-700" },
  { value: "REVENUE", label: "Revenue", className: "bg-emerald-100 text-emerald-700" },
  { value: "EXPENSE", label: "Expense", className: "bg-orange-100 text-orange-700" },
];

export function AccountForm() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [type, setType] = useState<AccountType>("ASSET");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    const payload = {
      code: String(form.get("code") ?? "").trim(),
      name: String(form.get("name") ?? "").trim(),
      type,
    };
    startTransition(async () => {
      const r = await createAccount(payload);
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
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Add account"
          className="fixed right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-slate-800 text-white shadow-lg shadow-slate-800/30 transition-transform active:scale-95 md:hidden"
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
            style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))" }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">New Account</h2>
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
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="m-code" className="text-xs font-medium text-gray-500">
                    Code
                  </Label>
                  <Input
                    id="m-code"
                    name="code"
                    required
                    placeholder="1000"
                    inputMode="numeric"
                    className="h-11 rounded-xl font-mono"
                  />
                </div>
                <div className="col-span-2 space-y-1.5">
                  <Label htmlFor="m-name" className="text-xs font-medium text-gray-500">
                    Name
                  </Label>
                  <Input
                    id="m-name"
                    name="name"
                    required
                    placeholder="Cash"
                    className="h-11 rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-gray-500">Type</Label>
                <div className="flex flex-wrap gap-2">
                  {TYPES.map((t) => {
                    const active = type === t.value;
                    return (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => setType(t.value)}
                        className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition ${t.className} ${
                          active
                            ? "ring-2 ring-slate-800 ring-offset-1"
                            : "opacity-60 hover:opacity-100"
                        }`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {t.label}
                      </button>
                    );
                  })}
                </div>
                <input type="hidden" name="type" value={type} />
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

      {/* ================= DESKTOP INLINE FORM ================= */}
      <form
        onSubmit={handleSubmit}
        className="hidden w-full flex-col gap-3 rounded-lg border bg-background p-4 md:flex md:flex-row md:items-end"
      >
        <div className="w-full space-y-1 md:w-24">
          <Label htmlFor="code">Code</Label>
          <Input id="code" name="code" required />
        </div>
        <div className="flex-1 space-y-1">
          <Label htmlFor="name">Name</Label>
          <Input id="name" name="name" required />
        </div>
        <div className="w-full space-y-1 md:w-40">
          <Label htmlFor="type">Type</Label>
          <select
            id="type"
            name="type"
            className="flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
            defaultValue="ASSET"
          >
            <option value="ASSET">ASSET</option>
            <option value="LIABILITY">LIABILITY</option>
            <option value="EQUITY">EQUITY</option>
            <option value="REVENUE">REVENUE</option>
            <option value="EXPENSE">EXPENSE</option>
          </select>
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
          <p className="w-full text-sm text-destructive sm:basis-full">{error}</p>
        )}
      </form>
    </>
  );
}