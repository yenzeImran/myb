"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { X, Check } from "lucide-react";

const COLORS: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700",
  sent: "bg-blue-100 text-blue-700",
  paid: "bg-emerald-100 text-emerald-700",
  overdue: "bg-red-100 text-red-700",
};

const LABELS: Record<string, string> = {
  draft: "Draft",
  sent: "Sent",
  paid: "Paid",
  overdue: "Overdue",
};

const ORDER = ["draft", "sent", "paid", "overdue"] as const;

export function InvoiceStatus({
  id,
  status,
  compact = false,
}: {
  id: string;
  status: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [current, setCurrent] = useState(status);
  const [open, setOpen] = useState(false);

  async function update(next: string) {
    setCurrent(next);
    setOpen(false);
    await fetch("/api/invoices", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: next }),
    });
    start(() => router.refresh());
  }

  /* ================= MOBILE: pill + action sheet ================= */
  if (compact) {
    return (
      <>
        <button
          type="button"
          onClick={() => setOpen(true)}
          disabled={pending}
          className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize transition active:scale-95 disabled:opacity-50 ${
            COLORS[current] ?? "bg-gray-100 text-gray-700"
          }`}
        >
          {LABELS[current] ?? current}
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
              className="absolute inset-x-0 bottom-0 rounded-t-[24px] bg-white p-5 shadow-2xl"
              style={{
                paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))",
              }}
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-bold text-gray-900">
                  Update status
                </h3>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-100"
                >
                  <X className="h-3.5 w-3.5 text-gray-500" />
                </button>
              </div>

              <div className="space-y-2">
                {ORDER.map((s) => {
                  const active = s === current;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => update(s)}
                      disabled={pending}
                      className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${
                        active
                          ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                          : "border-gray-200 text-gray-700 active:scale-[0.98]"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            COLORS[s].split(" ")[0]
                          }`}
                        />
                        {LABELS[s]}
                      </span>
                      {active && (
                        <span className="flex items-center gap-1 text-[10px] font-medium text-indigo-500">
                          <Check className="h-3 w-3" /> Current
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  /* ================= DESKTOP: native select (unchanged) ================= */
  return (
    <select
      value={current}
      onChange={(e) => update(e.target.value)}
      disabled={pending}
      className={`rounded-md border-0 px-2 py-1 text-xs font-medium ${COLORS[current] ?? ""}`}
    >
      <option value="draft">draft</option>
      <option value="sent">sent</option>
      <option value="paid">paid</option>
      <option value="overdue">overdue</option>
    </select>
  );
}