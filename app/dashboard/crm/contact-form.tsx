"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserPlus, X } from "lucide-react";
import { createContact } from "./actions";

export function ContactForm() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      const r = await createContact({
        name: String(form.get("name") ?? "").trim(),
        email: String(form.get("email") ?? "").trim() || null,
        phone: String(form.get("phone") ?? "").trim() || null,
        company: String(form.get("company") ?? "").trim() || null,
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
        <Button
          variant="outline"
          onClick={() => setOpen(true)}
          className="hidden md:inline-flex"
        >
          Add Contact
        </Button>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Add contact"
          className="fixed right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-white text-amber-600 shadow-lg shadow-amber-600/20 transition-transform active:scale-95 md:hidden"
          style={{ bottom: "calc(10rem + env(safe-area-inset-bottom))" }}
        >
          <UserPlus className="h-5 w-5" />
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
              <h2 className="text-lg font-bold text-gray-900">New Contact</h2>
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
                <Label htmlFor="m-name" className="text-xs font-medium text-gray-500">
                  Name
                </Label>
                <Input
                  id="m-name"
                  name="name"
                  required
                  placeholder="Jane Smith"
                  className="h-11 rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-email" className="text-xs font-medium text-gray-500">
                  Email
                </Label>
                <Input
                  id="m-email"
                  name="email"
                  type="email"
                  placeholder="jane@acme.com"
                  inputMode="email"
                  className="h-11 rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-phone" className="text-xs font-medium text-gray-500">
                  Phone
                </Label>
                <Input
                  id="m-phone"
                  name="phone"
                  type="tel"
                  placeholder="+1 555 000 0000"
                  inputMode="tel"
                  className="h-11 rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-company" className="text-xs font-medium text-gray-500">
                  Company
                </Label>
                <Input
                  id="m-company"
                  name="company"
                  placeholder="Acme Corp"
                  className="h-11 rounded-xl"
                />
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}

              <Button
                type="submit"
                disabled={pending}
                className="h-12 w-full rounded-xl text-sm font-semibold"
              >
                {pending ? "Saving..." : "Create Contact"}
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
          <h2 className="text-lg font-bold">Add Contact</h2>
          <div className="space-y-1">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" name="phone" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="company">Company</Label>
            <Input id="company" name="company" />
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