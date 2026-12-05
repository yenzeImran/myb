"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { runPayroll } from "./actions";

export function RunPayroll() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const now = new Date();
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  const lastOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      const r = await runPayroll(
        String(form.get("periodStart") ?? ""),
        String(form.get("periodEnd") ?? "")
      );
      if ("error" in r) return setError(r.error);
      setOpen(false);
    });
  }

  if (!open) return <Button variant="outline" onClick={() => setOpen(true)}>Run Payroll</Button>;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-md space-y-3 rounded-lg border bg-background p-6">
        <h2 className="text-lg font-bold">Run Payroll</h2>
        <p className="text-sm text-muted-foreground">10% deductions applied automatically.</p>
        <div className="space-y-1">
          <Label htmlFor="periodStart">Period start</Label>
          <Input id="periodStart" name="periodStart" type="date" defaultValue={firstOfMonth} required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="periodEnd">Period end</Label>
          <Input id="periodEnd" name="periodEnd" type="date" defaultValue={lastOfMonth} required />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="flex gap-2">
          <Button type="submit" disabled={pending}>{pending ? "Processing..." : "Run"}</Button>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}