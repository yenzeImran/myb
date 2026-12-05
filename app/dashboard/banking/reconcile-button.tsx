"use client";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { toggleReconciled } from "./actions";

export function ReconcileButton({
  id,
  reconciled,
  compact = false,
}: {
  id: string;
  reconciled: boolean;
  compact?: boolean;
}) {
  const [pending, startTransition] = useTransition();

  function handleToggle() {
    startTransition(async () => {
      await toggleReconciled(id);
    });
  }

  if (compact) {
    return (
      <button
        type="button"
        onClick={handleToggle}
        disabled={pending}
        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold transition active:scale-95 disabled:opacity-50 ${
          reconciled
            ? "bg-emerald-100 text-emerald-700"
            : "bg-amber-100 text-amber-700"
        }`}
      >
        {pending ? "..." : reconciled ? "✓ Reconciled" : "Pending"}
      </button>
    );
  }

  return (
    <Button
      size="sm"
      variant="ghost"
      onClick={handleToggle}
      disabled={pending}
      title={reconciled ? "Unreconcile" : "Mark reconciled"}
    >
      {pending ? "..." : reconciled ? "↺" : "✓"}
    </Button>
  );
}