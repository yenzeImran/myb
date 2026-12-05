"use client";
import { useState, useTransition } from "react";
import { Check, X } from "lucide-react";
import { updateDealStage } from "./actions";

type Stage = "lead" | "qualified" | "proposal" | "won" | "lost";

const STAGE_COLORS: Record<string, string> = {
  lead: "bg-gray-100 text-gray-700",
  qualified: "bg-blue-100 text-blue-700",
  proposal: "bg-purple-100 text-purple-700",
  won: "bg-emerald-100 text-emerald-700",
  lost: "bg-red-100 text-red-700",
};

const STAGE_DOTS: Record<string, string> = {
  lead: "bg-gray-400",
  qualified: "bg-blue-500",
  proposal: "bg-purple-500",
  won: "bg-emerald-500",
  lost: "bg-red-500",
};

const STAGE_LABELS: Record<string, string> = {
  lead: "Lead",
  qualified: "Qualified",
  proposal: "Proposal",
  won: "Won",
  lost: "Lost",
};

const STAGE_ORDER: Stage[] = ["lead", "qualified", "proposal", "won", "lost"];

export function DealStage({
  id,
  stage,
  compact = false,
}: {
  id: string;
  stage: string;
  compact?: boolean;
}) {
  const [current, setCurrent] = useState(stage);
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);

  function update(next: string) {
    setCurrent(next);
    setOpen(false);
    startTransition(async () => {
      await updateDealStage(id, next as Stage);
    });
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
            STAGE_COLORS[current] ?? "bg-gray-100 text-gray-700"
          }`}
        >
          {STAGE_LABELS[current] ?? current}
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
                <h3 className="text-sm font-bold text-gray-900">Move deal to</h3>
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
                {STAGE_ORDER.map((s) => {
                  const active = s === current;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => update(s)}
                      disabled={pending}
                      className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${
                        active
                          ? "border-amber-500 bg-amber-50 text-amber-700"
                          : "border-gray-200 text-gray-700 active:scale-[0.98]"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full ${STAGE_DOTS[s]}`}
                        />
                        {STAGE_LABELS[s]}
                      </span>
                      {active && (
                        <span className="flex items-center gap-1 text-[10px] font-medium text-amber-600">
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
      className="rounded-md border bg-transparent px-2 py-1 text-xs"
    >
      <option value="lead">lead</option>
      <option value="qualified">qualified</option>
      <option value="proposal">proposal</option>
      <option value="won">won</option>
      <option value="lost">lost</option>
    </select>
  );
}