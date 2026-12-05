"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createEmployee } from "./actions";

export function EmployeeForm() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      const r = await createEmployee({
        name: String(form.get("name") ?? "").trim(),
        email: String(form.get("email") ?? "").trim() || null,
        role: String(form.get("role") ?? "").trim() || null,
        monthlySalary: parseFloat(String(form.get("monthlySalary") ?? "0")),
      });
      if ("error" in r) return setError(r.error);
      setOpen(false);
    });
  }

  if (!open) return <Button onClick={() => setOpen(true)}>Add Employee</Button>;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-md space-y-3 rounded-lg border bg-background p-6">
        <h2 className="text-lg font-bold">Add Employee</h2>
        <div className="space-y-1">
          <Label htmlFor="name">Name</Label>
          <Input id="name" name="name" required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="role">Role</Label>
          <Input id="role" name="role" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="monthlySalary">Monthly salary</Label>
          <Input id="monthlySalary" name="monthlySalary" type="number" step="0.01" min="0.01" required />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="flex gap-2">
          <Button type="submit" disabled={pending}>{pending ? "Saving..." : "Save"}</Button>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}