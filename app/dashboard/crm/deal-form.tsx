"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, X } from "lucide-react";
import { createDeal } from "./actions";

type Stage = "lead" | "qualified" | "proposal" | "won" | "lost";

const STAGES: { value: Stage; label: string; className: string }[] = [
  { value: "lead", label: "Lead", className: "bg-gray-100 text-gray-700" },
  { value: "qualified", label: "Qualified", className: "bg-blue-100 text-blue-700" },
  { value: "proposal", label: "Proposal", className: "bg-purple-100 text-purple-700" },
  { value: "won", label: "Won", className: "bg-emerald-100 text-emerald-700" },
  { value: "lost", label: "Lost", className: "bg-red-100 text-red-700" },
];

export function DealForm({
  contacts,
  currency = "UGX",
}: {
  contacts: { id: string; name: string }[];
  currency?: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [stage, setStage] = useState<Stage>("lead");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      const r = await createDeal({
        contactId: String(form.get("contactId") ?? "") || null,
        title: String(form.get("title") ?? "").trim(),
        value: parseFloat(String(form.get("value") ?? "0")),
        stage,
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
        <Button onClick={() => setOpen(true)} className="hidden md:inline-flex">
          Add Deal
        </Button>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Add deal"
          className="fixed right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-amber-600 text-white shadow-lg shadow-amber-600/30 transition-transform active:scale-95 md:hidden"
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
              <h2 className="text-lg font-bold text-gray-900">New Deal</h2>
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
                <Label htmlFor="m-title" className="text-xs font-medium text-gray-500">
                  Title
                </Label>
                <Input
                  id="m-title"
                  name="title"
                  required
                  placeholder="Website project"
                  className="h-11 rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-contactId" className="text-xs font-medium text-gray-500">
                  Contact
                </Label>
                <select
                  id="m-contactId"
                  name="contactId"
                  className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm"
                >
                  <option value="">— No contact —</option>
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-value" className="text-xs font-medium text-gray-500">
                  Value
                </Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">
                    {currency}
                  </span>
                  <Input
                    id="m-value"
                    name="value"
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue="0"
                    className="h-11 rounded-xl pl-7 text-base font-semibold tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-gray-500">Stage</Label>
                <div className="flex flex-wrap gap-1.5">
                  {STAGES.map((s) => {
                    const active = stage === s.value;
                    return (
                      <button
                        key={s.value}
                        type="button"
                        onClick={() => setStage(s.value)}
                        className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${s.className} ${
                          active
                            ? "ring-2 ring-amber-600 ring-offset-1"
                            : "opacity-60 hover:opacity-100"
                        }`}
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
                <input type="hidden" name="stage" value={stage} />
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}

              <Button
                type="submit"
                disabled={pending}
                className="h-12 w-full rounded-xl text-sm font-semibold"
              >
                {pending ? "Saving..." : "Create Deal"}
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
          <h2 className="text-lg font-bold">Add Deal</h2>
          <div className="space-y-1">
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="contactId">Contact</Label>
            <select
              id="contactId"
              name="contactId"
              className="flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
            >
              <option value="">— None —</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="value">Value</Label>
            <Input id="value" name="value" type="number" step="0.01" min="0" defaultValue="0" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="stage">Stage</Label>
            <select
              id="stage"
              name="stage"
              className="flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
              defaultValue="lead"
            >
              <option value="lead">lead</option>
              <option value="qualified">qualified</option>
              <option value="proposal">proposal</option>
              <option value="won">won</option>
              <option value="lost">lost</option>
            </select>
          </div>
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
      </div>
    </>
  );
}