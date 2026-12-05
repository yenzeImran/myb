"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, X } from "lucide-react";
import { createTaxRate } from "./actions";

const TAX_TYPES = ["VAT", "Sales Tax", "GST", "Withholding"] as const;

export function TaxForm() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [taxType, setTaxType] = useState<string>("VAT");
  const [isDefault, setIsDefault] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      const r = await createTaxRate({
        name: String(form.get("name") ?? "").trim(),
        rate: parseFloat(String(form.get("rate") ?? "0")),
        jurisdiction: String(form.get("jurisdiction") ?? "").trim() || null,
        taxType,
        isDefault,
      });
      if ("error" in r) return setError(r.error);
      setOpen(false);
      setIsDefault(false);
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
          Add Tax Rate
        </Button>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Add tax rate"
          className="fixed right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-rose-600 text-white shadow-lg shadow-rose-600/30 transition-transform active:scale-95 md:hidden"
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
              <h2 className="text-lg font-bold text-gray-900">New Tax Rate</h2>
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
                  placeholder="VAT Standard"
                  className="h-11 rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-rate" className="text-xs font-medium text-gray-500">
                  Rate
                </Label>
                <div className="relative">
                  <Input
                    id="m-rate"
                    name="rate"
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    required
                    placeholder="18"
                    className="h-11 rounded-xl pr-8 text-base font-semibold tabular-nums"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">
                    %
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-gray-500">Type</Label>
                <div className="flex flex-wrap gap-1.5">
                  {TAX_TYPES.map((t) => {
                    const active = taxType === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTaxType(t)}
                        className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                          active
                            ? "bg-rose-100 text-rose-700 ring-2 ring-rose-600 ring-offset-1"
                            : "bg-gray-100 text-gray-600 opacity-70 hover:opacity-100"
                        }`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
                <input type="hidden" name="taxType" value={taxType} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-jurisdiction" className="text-xs font-medium text-gray-500">
                  Jurisdiction
                </Label>
                <Input
                  id="m-jurisdiction"
                  name="jurisdiction"
                  placeholder="Uganda, EU, etc."
                  className="h-11 rounded-xl"
                />
              </div>

              {/* Default toggle */}
              <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    Set as default
                  </p>
                  <p className="text-[11px] text-gray-500">
                    Applied automatically to new invoices
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isDefault}
                  onClick={() => setIsDefault(!isDefault)}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                    isDefault ? "bg-rose-600" : "bg-gray-300"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${
                      isDefault ? "left-[22px]" : "left-0.5"
                    }`}
                  />
                </button>
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}

              <Button
                type="submit"
                disabled={pending}
                className="h-12 w-full rounded-xl text-sm font-semibold"
              >
                {pending ? "Saving..." : "Create Tax Rate"}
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
            <Input id="name" name="name" required placeholder="VAT Standard" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="rate">Rate (%)</Label>
            <Input id="rate" name="rate" type="number" step="0.01" min="0" max="100" required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="jurisdiction">Jurisdiction</Label>
            <Input id="jurisdiction" name="jurisdiction" placeholder="Uganda, EU, etc." />
          </div>
          <div className="space-y-1">
            <Label htmlFor="taxType">Type</Label>
            <select
              id="taxType"
              name="taxType"
              className="flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
              defaultValue="VAT"
            >
              <option value="VAT">VAT</option>
              <option value="Sales Tax">Sales Tax</option>
              <option value="GST">GST</option>
              <option value="Withholding">Withholding</option>
            </select>
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="isDefault" />
          Set as default
        </label>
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