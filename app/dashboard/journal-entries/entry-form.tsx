"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, X } from "lucide-react";
import { createJournalEntry } from "./actions";

type Account = { id: string; code: string; name: string };
type Side = "debit" | "credit";
type Line = { accountId: string; debit: number; credit: number; side: Side };

export function EntryForm({ accounts }: { accounts: Account[] }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const [description, setDescription] = useState("");
  const [reference, setReference] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [lines, setLines] = useState<Line[]>([
    { accountId: accounts[0]?.id ?? "", debit: 0, credit: 0, side: "debit" },
    { accountId: accounts[0]?.id ?? "", debit: 0, credit: 0, side: "credit" },
  ]);

  function updateLine(i: number, patch: Partial<Line>) {
    setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  }

  function setAmount(i: number, value: number) {
    setLines((prev) =>
      prev.map((l, idx) => {
        if (idx !== i) return l;
        return l.side === "debit"
          ? { ...l, debit: value, credit: 0 }
          : { ...l, debit: 0, credit: value };
      })
    );
  }

  function toggleSide(i: number) {
    setLines((prev) =>
      prev.map((l, idx) => {
        if (idx !== i) return l;
        const newSide: Side = l.side === "debit" ? "credit" : "debit";
        return { ...l, debit: l.credit, credit: l.debit, side: newSide };
      })
    );
  }

  function addLine() {
    setLines((prev) => [
      ...prev,
      { accountId: accounts[0]?.id ?? "", debit: 0, credit: 0, side: "debit" },
    ]);
  }

  function removeLine(i: number) {
    setLines((prev) => prev.filter((_, idx) => idx !== i));
  }

  const totalDebit = lines.reduce((s, l) => s + (l.debit || 0), 0);
  const totalCredit = lines.reduce((s, l) => s + (l.credit || 0), 0);
  const balanced = Math.abs(totalDebit - totalCredit) < 0.001 && totalDebit > 0;

  function submit() {
    setError("");
    startTransition(async () => {
      const result = await createJournalEntry({
        date,
        description,
        reference: reference || null,
        lines: lines
          .filter((l) => l.debit > 0 || l.credit > 0)
          .map(({ accountId, debit, credit }) => ({ accountId, debit, credit })),
      });
      if ("error" in result) return setError(result.error);
      setOpen(false);
      setDescription("");
      setReference("");
      setLines([
        { accountId: accounts[0]?.id ?? "", debit: 0, credit: 0, side: "debit" },
        { accountId: accounts[0]?.id ?? "", debit: 0, credit: 0, side: "credit" },
      ]);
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
          New Entry
        </Button>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="New journal entry"
          className="fixed right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-slate-800 text-white shadow-lg shadow-slate-800/30 transition-transform active:scale-95 md:hidden"
          style={{ bottom: "calc(5rem + env(safe-area-inset-bottom))" }}
        >
          <Plus className="h-6 w-6" />
        </button>
      </>
    );
  }

  return (
    <>
      {/* ================= DESKTOP INLINE FORM ================= */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="hidden w-full flex-col gap-3 rounded-lg border bg-background p-4 md:flex"
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <Label htmlFor="date">Date</Label>
            <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="description">Description</Label>
            <Input id="description" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="space-y-1 sm:col-span-3">
            <Label htmlFor="reference">Reference (optional)</Label>
            <Input id="reference" value={reference} onChange={(e) => setReference(e.target.value)} />
          </div>
        </div>

        <div className="mt-2 space-y-2">
          <p className="text-sm font-medium">Lines</p>
          {lines.map((line, i) => (
            <div key={i} className="flex flex-col gap-2 rounded-md border p-2 sm:flex-row sm:items-center">
              <select
                value={line.accountId}
                onChange={(e) => updateLine(i, { accountId: e.target.value })}
                className="flex h-9 flex-1 rounded-md border bg-transparent px-3 text-sm"
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code} — {a.name}
                  </option>
                ))}
              </select>
              <Input
                type="number"
                step="0.01"
                placeholder="Debit"
                value={line.debit || ""}
                onChange={(e) => updateLine(i, { debit: parseFloat(e.target.value) || 0 })}
                className="w-full sm:w-28"
              />
              <Input
                type="number"
                step="0.01"
                placeholder="Credit"
                value={line.credit || ""}
                onChange={(e) => updateLine(i, { credit: parseFloat(e.target.value) || 0 })}
                className="w-full sm:w-28"
              />
              <Button type="button" variant="ghost" size="sm" onClick={() => removeLine(i)} disabled={lines.length <= 2}>
                ×
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={addLine}>
            + Add line
          </Button>
        </div>

        <div className="mt-2 flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Debits: ${totalDebit.toFixed(2)} · Credits: ${totalCredit.toFixed(2)}
          </span>
          <span className={balanced ? "text-emerald-600" : "text-destructive"}>
            {balanced ? "Balanced ✓" : "Not balanced"}
          </span>
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <div className="flex gap-2">
          <Button type="button" onClick={submit} disabled={pending || !balanced || !description}>
            {pending ? "Posting..." : "Post entry"}
          </Button>
          <Button type="button" variant="ghost" onClick={close}>
            Cancel
          </Button>
        </div>
      </form>

      {/* ================= MOBILE BOTTOM SHEET ================= */}
      <div className="fixed inset-0 z-[60] md:hidden">
        <button type="button" aria-label="Close" onClick={close} className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
        <div className="absolute inset-x-0 bottom-0 max-h-[92dvh] overflow-y-auto rounded-t-[24px] bg-white shadow-2xl">
          <div className="sticky top-0 z-10 flex justify-center bg-white pt-3">
            <div className="h-1.5 w-10 rounded-full bg-gray-200" />
          </div>
          <div className="px-5 pt-3" style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))" }}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">New Journal Entry</h2>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100"
              >
                <X className="h-4 w-4 text-gray-500" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
              className="space-y-3.5"
            >
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-gray-500">Date</Label>
                  <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-11 rounded-xl" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-gray-500">Reference</Label>
                  <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Optional" className="h-11 rounded-xl" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-gray-500">Description</Label>
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What is this entry for?"
                  className="h-11 rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium text-gray-500">Lines</Label>
                  <span className="text-[10px] text-gray-400">{lines.length} lines</span>
                </div>

                {lines.map((line, i) => {
                  const isDebit = line.side === "debit";
                  const amount = isDebit ? line.debit : line.credit;
                  return (
                    <div key={i} className="space-y-2 rounded-xl border border-gray-200 bg-gray-50/50 p-2.5">
                      <select
                        value={line.accountId}
                        onChange={(e) => updateLine(i, { accountId: e.target.value })}
                        className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs"
                      >
                        {accounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.code} — {a.name}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center gap-2">
                        <div className="flex overflow-hidden rounded-lg border border-gray-200 bg-white">
                          <button
                            type="button"
                            onClick={() => !isDebit && toggleSide(i)}
                            className={`w-9 py-1.5 text-[10px] font-bold transition ${
                              isDebit ? "bg-blue-100 text-blue-700" : "text-gray-400"
                            }`}
                          >
                            DR
                          </button>
                          <button
                            type="button"
                            onClick={() => isDebit && toggleSide(i)}
                            className={`w-9 py-1.5 text-[10px] font-bold transition ${
                              !isDebit ? "bg-orange-100 text-orange-700" : "text-gray-400"
                            }`}
                          >
                            CR
                          </button>
                        </div>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          value={amount || ""}
                          onChange={(e) => setAmount(i, parseFloat(e.target.value) || 0)}
                          className="h-9 flex-1 rounded-lg border border-gray-200 bg-white px-3 text-right text-sm tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => removeLine(i)}
                          disabled={lines.length <= 2}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-red-500 transition active:scale-95 disabled:opacity-30"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={addLine}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-gray-200 py-2.5 text-xs font-semibold text-gray-500 transition active:scale-[0.98]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add line
                </button>
              </div>

              {/* Balance indicator */}
              <div className={`rounded-xl px-3 py-2.5 ${balanced ? "bg-emerald-50" : "bg-amber-50"}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-semibold ${balanced ? "text-emerald-700" : "text-amber-700"}`}>
                    {balanced ? "Balanced ✓" : "Not balanced"}
                  </span>
                  <div className="flex items-center gap-2 text-[11px] tabular-nums">
                    <span className={balanced ? "text-emerald-700" : "text-gray-600"}>
                      DR ${totalDebit.toFixed(2)}
                    </span>
                    <span className="text-gray-300">·</span>
                    <span className={balanced ? "text-emerald-700" : "text-gray-600"}>
                      CR ${totalCredit.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}

              <Button
                type="button"
                onClick={submit}
                disabled={pending || !balanced || !description}
                className="h-12 w-full rounded-xl text-sm font-semibold"
              >
                {pending ? "Posting..." : "Post Entry"}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}