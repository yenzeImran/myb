"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, X } from "lucide-react";
import { createWarehouse } from "./actions";

export function WarehouseForm() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      const r = await createWarehouse({
        name: String(form.get("name") ?? "").trim(),
        location: String(form.get("location") ?? "").trim() || null,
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
          Add Warehouse
        </Button>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Add warehouse"
          className="fixed right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-purple-700 text-white shadow-lg shadow-purple-700/30 transition-transform active:scale-95 md:hidden"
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
              <h2 className="text-lg font-bold text-gray-900">
                New Warehouse
              </h2>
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
                  placeholder="Main Warehouse"
                  className="h-11 rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="m-location" className="text-xs font-medium text-gray-500">
                  Location
                </Label>
                <Input
                  id="m-location"
                  name="location"
                  placeholder="Kampala, UG"
                  className="h-11 rounded-xl"
                />
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}

              <Button
                type="submit"
                disabled={pending}
                className="h-12 w-full rounded-xl text-sm font-semibold"
              >
                {pending ? "Saving..." : "Create Warehouse"}
              </Button>
            </form>
          </div>
        </div>
      </div>

      {/* ================= DESKTOP INLINE FORM (unchanged) ================= */}
      <form
        onSubmit={handleSubmit}
        className="hidden w-full flex-col gap-3 rounded-lg border bg-background p-4 md:flex md:flex-row md:items-end"
      >
        <div className="flex-1 space-y-1">
          <Label htmlFor="name">Name</Label>
          <Input id="name" name="name" required />
        </div>
        <div className="flex-1 space-y-1">
          <Label htmlFor="location">Location</Label>
          <Input id="location" name="location" />
        </div>
        <div className="flex gap-2">
          <Button type="submit" disabled={pending}>
            {pending ? "Saving..." : "Save"}
          </Button>
          <Button type="button" variant="ghost" onClick={close}>
            Cancel
          </Button>
        </div>
        {error && (
          <p className="w-full text-sm text-destructive md:basis-full">
            {error}
          </p>
        )}
      </form>
    </>
  );
}