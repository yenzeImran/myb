"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Minus, Plus, X } from "lucide-react";
import { adjustStock } from "./actions";

export function StockAdjust({
  id,
  stock,
  compact = false,
}: {
  id: string;
  stock: number;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [delta, setDelta] = useState(1);
  const [pending, startTransition] = useTransition();

  function apply() {
    startTransition(async () => {
      await adjustStock(id, delta);
      setOpen(false);
      setDelta(1);
    });
  }

  /* ================= MOBILE: pill + bottom sheet ================= */
  if (compact) {
    const newStock = Math.max(0, stock + delta);
    const wouldClip = stock + delta < 0;

    return (
      <>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="shrink-0 rounded-full bg-purple-50 px-3 py-1 text-[10px] font-semibold text-purple-700 transition active:scale-95"
        >
          Adjust
        </button>

        {open && (
          <div className="fixed inset-0 z-[60]">
            <button
              type="button"
              aria-label="Close"
              onClick={() => setOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <div
              className="absolute inset-x-0 bottom-0 max-h-[90dvh] overflow-y-auto rounded-t-[24px] bg-white shadow-2xl"
              style={{
                paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))",
              }}
            >
              <div className="flex justify-center pt-3">
                <div className="h-1.5 w-10 rounded-full bg-gray-200" />
              </div>

              <div className="px-5 pt-3">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-lg font-bold text-gray-900">
                    Adjust Stock
                  </h3>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100"
                  >
                    <X className="h-4 w-4 text-gray-500" />
                  </button>
                </div>

                {/* Current stock */}
                <div className="mb-4 flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3">
                  <span className="text-xs font-medium text-gray-500">
                    Current stock
                  </span>
                  <span className="text-lg font-bold tabular-nums text-gray-900">
                    {stock}
                  </span>
                </div>

                {/* Stepper */}
                <div className="mb-3">
                  <p className="mb-2 text-xs font-medium text-gray-500">
                    Change amount
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDelta((d) => d - 1)}
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-700 transition active:scale-95"
                      aria-label="Decrease"
                    >
                      <Minus className="h-5 w-5" />
                    </button>
                    <input
                      type="number"
                      value={delta}
                      onChange={(e) =>
                        setDelta(parseInt(e.target.value || "0", 10))
                      }
                      className="h-12 flex-1 rounded-xl border border-gray-200 bg-white px-3 text-center text-base font-semibold tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => setDelta((d) => d + 1)}
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-700 transition active:scale-95"
                      aria-label="Increase"
                    >
                      <Plus className="h-5 w-5" />
                    </button>
                  </div>
                  <p
                    className={`mt-2 text-center text-[11px] font-medium ${
                      delta === 0
                        ? "text-gray-400"
                        : delta > 0
                        ? "text-emerald-600"
                        : "text-red-600"
                    }`}
                  >
                    {delta === 0
                      ? "No change"
                      : `${delta > 0 ? "+" : ""}${delta} unit${
                          Math.abs(delta) === 1 ? "" : "s"
                        }`}
                  </p>
                </div>

                {/* Preview */}
                <div
                  className={`mb-4 flex items-center justify-between rounded-xl px-4 py-3 ${
                    wouldClip
                      ? "bg-red-50"
                      : delta > 0
                      ? "bg-emerald-50"
                      : "bg-gray-50"
                  }`}
                >
                  <span className="text-xs font-medium text-gray-500">
                    New stock
                  </span>
                  <span
                    className={`text-lg font-bold tabular-nums ${
                      wouldClip
                        ? "text-red-600"
                        : delta > 0
                        ? "text-emerald-700"
                        : "text-gray-900"
                    }`}
                  >
                    {newStock}
                  </span>
                </div>

                {wouldClip && (
                  <p className="mb-3 text-[11px] text-red-600">
                    Stock will be clamped to 0 — cannot go negative.
                  </p>
                )}

                <Button
                  type="button"
                  onClick={apply}
                  disabled={pending || delta === 0}
                  className="h-12 w-full rounded-xl text-sm font-semibold"
                >
                  {pending ? "Applying..." : "Apply Change"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  /* ================= DESKTOP: inline (unchanged) ================= */
  if (!open) {
    return (
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        Adjust
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <Input
        type="number"
        value={delta}
        onChange={(e) => setDelta(parseInt(e.target.value || "0", 10))}
        className="w-16"
      />
      <Button size="sm" onClick={apply} disabled={pending || delta === 0}>
        {pending ? "..." : "Apply"}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
        ×
      </Button>
    </div>
  );
}