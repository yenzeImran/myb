"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Star, Trash2 } from "lucide-react";
import { setDefaultTaxRate, deleteTaxRate } from "./actions";

export function TaxActions({
  id,
  action,
  compact = false,
}: {
  id: string;
  action: "default" | "delete";
  compact?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);

  function handle() {
    if (action === "delete" && compact && !confirming) {
      setConfirming(true);
      return;
    }
    startTransition(async () => {
      if (action === "default") await setDefaultTaxRate(id);
      else await deleteTaxRate(id);
    });
    setConfirming(false);
  }

  /* ================= MOBILE ================= */
  if (compact) {
    if (action === "default") {
      return (
        <button
          type="button"
          onClick={handle}
          disabled={pending}
          className="flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-700 transition active:scale-95 disabled:opacity-50"
        >
          <Star className="h-3 w-3" />
          {pending ? "..." : "Set default"}
        </button>
      );
    }
    return (
      <>
        <button
          type="button"
          onClick={handle}
          disabled={pending}
          className="flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1.5 text-[11px] font-semibold text-gray-700 transition active:scale-95 disabled:opacity-50"
        >
          <Trash2 className="h-3 w-3" />
          {pending ? "..." : "Delete"}
        </button>

        {confirming && (
          <div className="fixed inset-0 z-[60]">
            <button
              type="button"
              aria-label="Close"
              onClick={() => setConfirming(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <div
              className="absolute inset-x-0 bottom-0 rounded-t-[24px] bg-white p-5 shadow-2xl"
              style={{
                paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))",
              }}
            >
              <div className="mb-5 flex flex-col items-center text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <h3 className="mt-3 text-base font-bold text-gray-900">
                  Delete tax rate?
                </h3>
                <p className="mt-1 max-w-[16rem] text-xs leading-relaxed text-gray-500">
                  Any invoices or bills using this rate will keep their recorded
                  totals. This cannot be undone.
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setConfirming(false)}
                  className="h-12 flex-1 rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={handle}
                  disabled={pending}
                  className="h-12 flex-1 rounded-xl"
                >
                  {pending ? "Deleting..." : "Delete"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  /* ================= DESKTOP (unchanged) ================= */
  return (
    <Button
      size="sm"
      variant={action === "delete" ? "destructive" : "outline"}
      onClick={handle}
      disabled={pending}
    >
      {pending ? "..." : action === "default" ? "Set default" : "Delete"}
    </Button>
  );
}