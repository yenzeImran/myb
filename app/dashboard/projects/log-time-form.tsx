"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Clock, X } from "lucide-react";
import { logTime } from "./actions";

export function LogTimeForm({
  projects,
}: {
  projects: { id: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [billable, setBillable] = useState(true);

  if (projects.length === 0) return null;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      const r = await logTime({
        projectId: String(form.get("projectId") ?? ""),
        hours: parseFloat(String(form.get("hours") ?? "0")),
        description: String(form.get("description") ?? "").trim() || null,
        billable,
      });
      if ("error" in r) return setError(r.error);
      setOpen(false);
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
        {/* Desktop trigger */}
        <Button
          variant="outline"
          onClick={() => setOpen(true)}
          className="hidden md:inline-flex"
        >
          Log Time
        </Button>

        {/* Mobile secondary FAB (stacked above primary) */}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Log time"
          className="fixed right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-white text-cyan-600 shadow-lg shadow-cyan-600/20 transition-transform active:scale-95 md:hidden"
          style={{ bottom: "calc(10rem + env(safe-area-inset-bottom))" }}
        >
          <Clock className="h-5 w-5" />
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
              <h2 className="text-lg font-bold text-gray-900">Log Time</h2>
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
                <Label
                  htmlFor="m-projectId"
                  className="text-xs font-medium text-gray-500"
                >
                  Project
                </Label>
                <select
                  id="m-projectId"
                  name="projectId"
                  required
                  className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-hours" className="text-xs font-medium text-gray-500">
                  Hours
                </Label>
                <div className="relative">
                  <Input
                    id="m-hours"
                    name="hours"
                    type="number"
                    step="0.25"
                    min="0.25"
                    required
                    placeholder="0.0"
                    className="h-11 rounded-xl pr-8 text-base font-semibold tabular-nums"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-medium text-gray-400">
                    h
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-description" className="text-xs font-medium text-gray-500">
                  Description
                </Label>
                <Input
                  id="m-description"
                  name="description"
                  placeholder="What did you work on?"
                  className="h-11 rounded-xl"
                />
              </div>

              {/* Billable toggle */}
              <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-gray-900">Billable</p>
                  <p className="text-[11px] text-gray-500">
                    Charge this time to the client
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={billable}
                  onClick={() => setBillable(!billable)}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                    billable ? "bg-cyan-600" : "bg-gray-300"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${
                      billable ? "left-[22px]" : "left-0.5"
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
                {pending ? "Saving..." : "Log Time"}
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
          <h2 className="text-lg font-bold">Log Time</h2>
          <div className="space-y-1">
            <Label htmlFor="projectId">Project</Label>
            <select
              id="projectId"
              name="projectId"
              className="flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
              required
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="hours">Hours</Label>
            <Input id="hours" name="hours" type="number" step="0.25" min="0.25" required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="description">Description</Label>
            <Input id="description" name="description" />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="billable" defaultChecked /> Billable
          </label>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2">
            <Button type="submit" disabled={pending}>
              {pending ? "Saving..." : "Log"}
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