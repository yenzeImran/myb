"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Trash2 } from "lucide-react";
import { deleteWarehouse } from "./actions";

export function WarehouseDelete({
  id,
  name,
  compact = false,
}: {
  id: string;
  name?: string;
  compact?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);

  function handle() {
    if (compact && !confirming) {
      setConfirming(true);
      return;
    }
    startTransition(async () => {
      await deleteWarehouse(id);
    });
    setConfirming(false);
  }

  /* ================= MOBILE: icon button + confirm sheet ================= */
  if (compact) {
    return (
      <>
        <button
          type="button"
          onClick={handle}
          disabled={pending}
          aria-label="Delete warehouse"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition active:scale-95 disabled:opacity-50"
        >
          {pending ? "..." : <Trash2 className="h-4 w-4" />}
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
                  Delete warehouse?
                </h3>
                <p className="mt-1 max-w-[16rem] text-xs leading-relaxed text-gray-500">
                  {name ? `"${name}" ` : "This warehouse "}
                  will be removed. Stock movements recorded against it will be
                  preserved.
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
      variant="ghost"
      onClick={() => startTransition(async () => { await deleteWarehouse(id); })}
      disabled={pending}
    >
      ×
    </Button>
  );
}