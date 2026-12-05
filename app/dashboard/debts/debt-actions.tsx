"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";

export function DebtActions({
  id,
  compact = false,
}: {
  id: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function settle() {
    setLoading(true);
    await fetch("/api/debts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, settle: true }),
    });
    setLoading(false);
    router.refresh();
  }

  if (compact) {
    return (
      <button
        type="button"
        onClick={settle}
        disabled={loading}
        className="flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-[11px] font-semibold text-gray-700 transition-transform active:scale-95 disabled:opacity-50"
      >
        {loading ? (
          "..."
        ) : (
          <>
            <Check className="h-3 w-3" />
            Settle
          </>
        )}
      </button>
    );
  }

  return (
    <Button size="sm" variant="outline" onClick={settle} disabled={loading}>
      {loading ? "..." : "Settle"}
    </Button>
  );
}