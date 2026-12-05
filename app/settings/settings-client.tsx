"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TEMPLATES } from "@/lib/templates";
import { formatCurrency } from "@/lib/utils";
import { toggleModel, applyTemplate, updateInitialCapital, updateCurrency } from "./actions";
import {
  BarChart3,
  BookOpen,
  BookText,
  Building2,
  ChevronLeft,
  ChevronRight,
  Contact,
  FileMinus,
  FileText,
  FolderKanban,
  HandCoins,
  Landmark,
  LayoutTemplate,
  Lock,
  LogIn,
  LogOut,
  Package,
  Percent,
  PiggyBank,
  Receipt,
  Users,
  Wallet,
  Warehouse,
  X,
} from "lucide-react";

type ModelRow = {
  key: string;
  label: string;
  description: string;
  category: "Financial Core" | "Operations";
  alwaysOn: boolean;
  enabled: boolean;
};

type Sheet = "capital" | "template" | "auth" | null;

const MODULE_STYLE: Record<
  string,
  { icon: typeof Wallet; bg: string; text: string }
> = {
  expenses: { icon: Receipt, bg: "bg-orange-100", text: "text-orange-600" },
  invoicing: { icon: FileText, bg: "bg-blue-100", text: "text-blue-600" },
  debts: { icon: HandCoins, bg: "bg-emerald-100", text: "text-emerald-600" },
  inventory: { icon: Package, bg: "bg-purple-100", text: "text-purple-600" },
  payroll: { icon: Users, bg: "bg-pink-100", text: "text-pink-600" },
  crm: { icon: Contact, bg: "bg-yellow-100", text: "text-yellow-600" },
  projects: { icon: FolderKanban, bg: "bg-cyan-100", text: "text-cyan-600" },
  banking: { icon: Landmark, bg: "bg-indigo-100", text: "text-indigo-600" },
  assets: { icon: Building2, bg: "bg-amber-100", text: "text-amber-600" },
  budgets: { icon: PiggyBank, bg: "bg-teal-100", text: "text-teal-600" },
  tax: { icon: Percent, bg: "bg-rose-100", text: "text-rose-600" },
  reports: { icon: BarChart3, bg: "bg-fuchsia-100", text: "text-fuchsia-600" },
  bills: { icon: FileMinus, bg: "bg-violet-100", text: "text-violet-600" },
  "chart-of-accounts": { icon: BookOpen, bg: "bg-slate-100", text: "text-slate-600" },
  "journal-entries": { icon: BookText, bg: "bg-gray-100", text: "text-gray-600" },
  warehouses: { icon: Warehouse, bg: "bg-purple-100", text: "text-purple-600" },
};

function initials(name: string) {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "U"
  );
}

export function SettingsClient({
  type,
  user,
  initialCapital,
  currency,
  allModels,
}: {
  type: "authenticated" | "guest";
  user: { name: string; email: string };
  initialCapital: number;
  currency: string;
  allModels: ModelRow[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const [capital, setCapital] = useState(initialCapital);
  const [capitalPending, startCapitalTransition] = useTransition();
  const [capitalMsg, setCapitalMsg] = useState("");

  const currencyPresets = ["$", "UGX", "KSHS", "TSHS"];
  const [selectedCurrency, setSelectedCurrency] = useState(
    currencyPresets.includes(currency) ? currency : "custom"
  );
  const [customCurrency, setCustomCurrency] = useState(
    currencyPresets.includes(currency) ? "" : currency
  );
  const [currencyPending, startCurrencyTransition] = useTransition();
  const [currencyMsg, setCurrencyMsg] = useState("");

  const [sheet, setSheet] = useState<Sheet>(null);

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const { error } = await authClient.signUp.email({ name, email, password });
    if (error) return setError(error.message ?? "Sign up failed");
    await fetch("/api/guest/finalize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "merge" }),
    });
    router.push("/dashboard");
    router.refresh();
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const { error } = await authClient.signIn.email({ email, password });
    if (error) return setError(error.message ?? "Sign in failed");
    await fetch("/api/guest/finalize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "discard" }),
    });
    router.push("/dashboard");
    router.refresh();
  }

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/dashboard");
    router.refresh();
  }

  function onToggle(key: string, next: boolean) {
    startTransition(() => toggleModel(key, next));
  }

  function onApplyTemplate(key: string) {
    startTransition(async () => {
      await applyTemplate(key);
      setSheet(null);
    });
  }

  function handleCapitalSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCapitalMsg("");
    startCapitalTransition(async () => {
      const res = await updateInitialCapital(capital);
      if ("error" in res) {
        setCapitalMsg(res.error ?? "Unable to update capital.");
      } else {
        setCapitalMsg("Capital updated successfully!");
        setSheet(null);
      }
    });
  }

  function handleCurrencySubmit(e: React.FormEvent) {
    e.preventDefault();
    setCurrencyMsg("");
    const nextCurrency =
      selectedCurrency === "custom"
        ? (customCurrency.trim() || "UGX")
        : selectedCurrency;

    startCurrencyTransition(async () => {
      const res = await updateCurrency(nextCurrency);
      if ("error" in res) {
        setCurrencyMsg(res.error ?? "Unable to update currency.");
      } else {
        setCurrencyMsg("Currency updated successfully!");
      }
    });
  }

  const grouped = {
    "Financial Core": allModels.filter((m) => m.category === "Financial Core"),
    Operations: allModels.filter((m) => m.category === "Operations"),
  };

  const enabledCount = allModels.filter((m) => m.enabled).length;

  /* ==========================================================================
     DESKTOP — unchanged
     ========================================================================== */
  const Desktop = (
    <div className="hidden md:block">
      <div className="mx-auto max-w-3xl space-y-6 p-6">
        <h1 className="text-2xl font-bold">Settings</h1>

        <Card>
          <CardHeader>
            <CardTitle>Initial Working Capital</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-sm text-muted-foreground">
              Set the starting capital for your business. This is used to
              calculate your real-time working capital.
            </p>
            <form onSubmit={handleCapitalSubmit} className="flex items-end gap-3">
              <div className="max-w-xs flex-1 space-y-1">
                <Label htmlFor="capital">Amount</Label>
                <Input
                  id="capital"
                  type="number"
                  step="0.01"
                  value={capital}
                  onChange={(e) => setCapital(parseFloat(e.target.value) || 0)}
                />
              </div>
              <Button type="submit" disabled={capitalPending}>
                {capitalPending ? "Saving..." : "Update"}
              </Button>
            </form>
            {capitalMsg && (
              <p className="mt-2 text-sm text-emerald-600">{capitalMsg}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Business Currency</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-sm text-muted-foreground">
              Choose the default currency used across your financial summaries.
            </p>
            <form onSubmit={handleCurrencySubmit} className="flex flex-col gap-3 md:flex-row md:items-end">
              <div className="max-w-xs flex-1 space-y-1">
                <Label htmlFor="currency">Currency</Label>
                <select
                  id="currency"
                  value={selectedCurrency}
                  onChange={(e) => setSelectedCurrency(e.target.value)}
                  className="flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm"
                >
                  {currencyPresets.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                  <option value="custom">Custom…</option>
                </select>
              </div>
              {selectedCurrency === "custom" && (
                <div className="max-w-xs flex-1 space-y-1">
                  <Label htmlFor="custom-currency">Custom currency</Label>
                  <Input
                    id="custom-currency"
                    value={customCurrency}
                    onChange={(e) => setCustomCurrency(e.target.value)}
                    placeholder="e.g. EUR or RWF"
                  />
                </div>
              )}
              <Button type="submit" disabled={currencyPending}>
                {currencyPending ? "Saving..." : "Save currency"}
              </Button>
            </form>
            {currencyMsg && (
              <p className="mt-2 text-sm text-emerald-600">{currencyMsg}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Business Template</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Pick a preset — this enables the right set of models in one click.
              You can customise below.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {TEMPLATES.map((t) => (
                <button
                  key={t.key}
                  onClick={() => onApplyTemplate(t.key)}
                  disabled={pending}
                  className="rounded-lg border p-4 text-left transition hover:border-primary hover:bg-muted/30"
                >
                  <p className="font-semibold">{t.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t.description}
                  </p>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {(Object.keys(grouped) as Array<keyof typeof grouped>).map((category) => (
          <Card key={category}>
            <CardHeader>
              <CardTitle>{category}</CardTitle>
            </CardHeader>
            <CardContent className="divide-y">
              {grouped[category].map((m) => (
                <div key={m.key} className="flex items-center justify-between py-3">
                  <div className="pr-4">
                    <p className="text-sm font-medium">
                      {m.label}
                      {m.alwaysOn && (
                        <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-[10px] uppercase text-muted-foreground">
                          Required
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">{m.description}</p>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      checked={m.enabled}
                      disabled={m.alwaysOn || pending}
                      onChange={(e) => onToggle(m.key, e.target.checked)}
                      className="peer sr-only"
                    />
                    <div className="peer h-6 w-11 rounded-full bg-muted after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:bg-primary peer-disabled:cursor-not-allowed peer-disabled:opacity-50 peer-checked:after:translate-x-5 after:content-['']" />
                  </label>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}

        <Card>
          <CardHeader>
            <CardTitle>
              {type === "authenticated" ? "Account" : "Save your workspace"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {type === "authenticated" ? (
              <div className="space-y-2">
                <p className="text-sm">
                  <span className="text-muted-foreground">Name:</span> {user.name}
                </p>
                <p className="text-sm">
                  <span className="text-muted-foreground">Email:</span> {user.email}
                </p>
                <Button
                  variant="outline"
                  onClick={handleSignOut}
                  className="mt-2"
                >
                  Sign out
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Create an account to protect your data across devices.
                </p>
                <div className="flex gap-1 text-xs">
                  <button
                    onClick={() => setMode("signup")}
                    className={`rounded px-2 py-1 ${
                      mode === "signup"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground"
                    }`}
                  >
                    Sign up
                  </button>
                  <button
                    onClick={() => setMode("signin")}
                    className={`rounded px-2 py-1 ${
                      mode === "signin"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground"
                    }`}
                  >
                    Sign in
                  </button>
                </div>
                <form
                  onSubmit={mode === "signup" ? handleSignUp : handleSignIn}
                  className="space-y-3"
                >
                  {mode === "signup" && (
                    <div className="space-y-1">
                      <Label htmlFor="name">Full name</Label>
                      <Input
                        id="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </div>
                  )}
                  <div className="space-y-1">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={8}
                    />
                  </div>
                  {error && <p className="text-sm text-destructive">{error}</p>}
                  <Button type="submit" className="w-full">
                    {mode === "signup" ? "Create account" : "Sign in"}
                  </Button>
                </form>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );

  /* ==========================================================================
     MOBILE
     ========================================================================== */
  const Mobile = (
    <div className="min-h-dvh bg-[#f2f4f7] md:hidden">
      {/* Header */}
      <header
        className="flex items-center gap-3 px-5 pb-4"
        style={{ paddingTop: "max(1rem, env(safe-area-inset-top))" }}
      >
        <Link
          href="/dashboard"
          aria-label="Back"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm transition-transform active:scale-95"
        >
          <ChevronLeft className="h-5 w-5 text-gray-700" />
        </Link>
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
            Profile
          </p>
          <h1 className="text-lg font-bold leading-tight text-gray-900">
            Settings
          </h1>
        </div>
      </header>

      <div className="space-y-5 px-5 pb-32">
        {/* ============== PROFILE HERO ============== */}
        <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900 p-5 text-white shadow-xl shadow-slate-800/30">
          <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-white/5 blur-2xl" />
          <div className="relative">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-slate-600 text-xl font-bold text-white ring-2 ring-white/20">
                {initials(user.name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-bold leading-tight">
                  {user.name}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-white/60">
                  {user.email}
                </p>
                <span
                  className={`mt-1.5 inline-flex rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                    type === "guest"
                      ? "bg-amber-400/20 text-amber-200"
                      : "bg-emerald-400/20 text-emerald-200"
                  }`}
                >
                  {type === "guest" ? "Guest workspace" : "Authenticated"}
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                  Initial Capital
                </p>
                <p className="mt-0.5 text-sm font-bold tabular-nums">
                  {formatCurrency(initialCapital, currency)}
                </p>
              </div>
              <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                <p className="text-[10px] font-medium uppercase tracking-wider text-white/60">
                  Modules
                </p>
                <p className="mt-0.5 text-sm font-bold tabular-nums">
                  {enabledCount}
                  <span className="text-white/50"> / {allModels.length}</span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ============== BUSINESS SECTION ============== */}
        <section>
          <h2 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-gray-500">
            Business
          </h2>
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
            <button
              type="button"
              onClick={() => setSheet("capital")}
              className="flex w-full items-center gap-3 p-4 text-left transition active:bg-gray-50"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <Wallet className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900">
                  Initial Working Capital
                </p>
                <p className="mt-0.5 text-[11px] text-gray-500">
                  Starting capital for calculations
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold tabular-nums text-gray-900">
                  {formatCurrency(initialCapital, currency)}
                </span>
                <ChevronRight className="h-4 w-4 text-gray-300" />
              </div>
            </button>

            <div className="border-t border-gray-100" />

            <button
              type="button"
              onClick={() => setSheet("template")}
              className="flex w-full items-center gap-3 p-4 text-left transition active:bg-gray-50"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                <LayoutTemplate className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900">
                  Business Template
                </p>
                <p className="mt-0.5 text-[11px] text-gray-500">
                  Apply a preset module set
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-gray-300" />
            </button>
          </div>
        </section>

        {/* ============== MODULE SECTIONS ============== */}
        {(Object.keys(grouped) as Array<keyof typeof grouped>).map((category) => {
          const items = grouped[category];
          if (items.length === 0) return null;
          return (
            <section key={category}>
              <h2 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                {category}
              </h2>
              <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
                {items.map((m, i) => {
                  const style =
                    MODULE_STYLE[m.key] ?? {
                      icon: LayoutTemplate,
                      bg: "bg-gray-100",
                      text: "text-gray-600",
                    };
                  const Icon = style.icon;
                  return (
                    <div key={m.key}>
                      {i !== 0 && <div className="border-t border-gray-100" />}
                      <div className="flex items-center gap-3 p-3.5">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${style.bg} ${style.text}`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-gray-900">
                            {m.label}
                          </p>
                          <p className="mt-0.5 line-clamp-1 text-[11px] text-gray-500">
                            {m.description}
                          </p>
                        </div>
                        {m.alwaysOn ? (
                          <span className="flex shrink-0 items-center gap-1 rounded-full bg-gray-100 px-2 py-1 text-[10px] font-semibold text-gray-500">
                            <Lock className="h-3 w-3" />
                            Required
                          </span>
                        ) : (
                          <button
                            type="button"
                            role="switch"
                            aria-checked={m.enabled}
                            onClick={() => onToggle(m.key, !m.enabled)}
                            disabled={pending}
                            className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                              m.enabled ? "bg-indigo-600" : "bg-gray-300"
                            } ${pending ? "opacity-50" : ""}`}
                          >
                            <span
                              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${
                                m.enabled ? "left-[22px]" : "left-0.5"
                              }`}
                            />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}

        {/* ============== ACCOUNT SECTION ============== */}
        <section>
          <h2 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-gray-500">
            Account
          </h2>
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
            {type === "authenticated" ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center gap-3 p-4 text-left transition active:bg-gray-50"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
                  <LogOut className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900">Sign out</p>
                  <p className="mt-0.5 text-[11px] text-gray-500">
                    You'll return to a fresh guest workspace
                  </p>
                </div>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSheet("auth")}
                className="flex w-full items-center gap-3 p-4 text-left transition active:bg-gray-50"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                  <LogIn className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900">
                    Save your workspace
                  </p>
                  <p className="mt-0.5 text-[11px] text-gray-500">
                    Create an account to protect your data across devices
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-gray-300" />
              </button>
            )}
          </div>
        </section>
      </div>

      {/* ==================================================================
          SHEETS
          ================================================================== */}

      {/* Capital Sheet */}
      {sheet === "capital" && (
        <div className="fixed inset-0 z-[60]">
          <button
            type="button"
            aria-label="Close"
            onClick={() => setSheet(null)}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          />
          <div
            className="absolute inset-x-0 bottom-0 rounded-t-[24px] bg-white shadow-2xl"
            style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))" }}
          >
            <div className="flex justify-center pt-3">
              <div className="h-1.5 w-10 rounded-full bg-gray-200" />
            </div>
            <div className="px-5 pt-3">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-900">
                  Initial Working Capital
                </h3>
                <button
                  type="button"
                  onClick={() => setSheet(null)}
                  aria-label="Close"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100"
                >
                  <X className="h-4 w-4 text-gray-500" />
                </button>
              </div>
              <p className="mb-4 text-[11px] leading-relaxed text-gray-500">
                The starting capital for your business. This is used to calculate
                real-time working capital on the dashboard.
              </p>
              <form onSubmit={handleCapitalSubmit} className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-gray-500">
                    Amount
                  </Label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">
                      $
                    </span>
                    <Input
                      type="number"
                      step="0.01"
                      value={capital}
                      onChange={(e) =>
                        setCapital(parseFloat(e.target.value) || 0)
                      }
                      className="h-11 rounded-xl pl-7 text-base font-semibold tabular-nums"
                    />
                  </div>
                </div>
                {capitalMsg && (
                  <p
                    className={`text-xs ${
                      capitalMsg.includes("success")
                        ? "text-emerald-600"
                        : "text-destructive"
                    }`}
                  >
                    {capitalMsg}
                  </p>
                )}
                <Button
                  type="submit"
                  disabled={capitalPending}
                  className="h-12 w-full rounded-xl text-sm font-semibold"
                >
                  {capitalPending ? "Saving..." : "Save Capital"}
                </Button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Template Sheet */}
      {sheet === "template" && (
        <div className="fixed inset-0 z-[60]">
          <button
            type="button"
            aria-label="Close"
            onClick={() => setSheet(null)}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          />
          <div
            className="absolute inset-x-0 bottom-0 max-h-[90dvh] overflow-y-auto rounded-t-[24px] bg-white shadow-2xl"
            style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))" }}
          >
            <div className="sticky top-0 flex justify-center bg-white pt-3">
              <div className="h-1.5 w-10 rounded-full bg-gray-200" />
            </div>
            <div className="px-5 pt-3">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-900">
                  Business Template
                </h3>
                <button
                  type="button"
                  onClick={() => setSheet(null)}
                  aria-label="Close"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100"
                >
                  <X className="h-4 w-4 text-gray-500" />
                </button>
              </div>
              <p className="mb-4 text-[11px] leading-relaxed text-gray-500">
                Apply a preset — this enables the right set of modules. You can
                customize individual modules below.
              </p>
              <div className="space-y-2">
                {TEMPLATES.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => onApplyTemplate(t.key)}
                    disabled={pending}
                    className="flex w-full items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 text-left transition active:scale-[0.98] disabled:opacity-50"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                      <LayoutTemplate className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-gray-900">
                        {t.name}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-gray-500">
                        {t.description}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Auth Sheet */}
      {sheet === "auth" && (
        <div className="fixed inset-0 z-[60]">
          <button
            type="button"
            aria-label="Close"
            onClick={() => setSheet(null)}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          />
          <div
            className="absolute inset-x-0 bottom-0 max-h-[92dvh] overflow-y-auto rounded-t-[24px] bg-white shadow-2xl"
            style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))" }}
          >
            <div className="sticky top-0 flex justify-center bg-white pt-3">
              <div className="h-1.5 w-10 rounded-full bg-gray-200" />
            </div>
            <div className="px-5 pt-3">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-900">
                  {mode === "signup" ? "Create account" : "Sign in"}
                </h3>
                <button
                  type="button"
                  onClick={() => setSheet(null)}
                  aria-label="Close"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100"
                >
                  <X className="h-4 w-4 text-gray-500" />
                </button>
              </div>

              {/* Toggle */}
              <div className="mb-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode("signup")}
                  className={`h-10 rounded-xl text-sm font-semibold transition ${
                    mode === "signup"
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  Sign up
                </button>
                <button
                  type="button"
                  onClick={() => setMode("signin")}
                  className={`h-10 rounded-xl text-sm font-semibold transition ${
                    mode === "signin"
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  Sign in
                </button>
              </div>

              <form
                onSubmit={mode === "signup" ? handleSignUp : handleSignIn}
                className="space-y-3.5"
              >
                {mode === "signup" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="m-name" className="text-xs font-medium text-gray-500">
                      Full name
                    </Label>
                    <Input
                      id="m-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      placeholder="Jane Smith"
                      className="h-11 rounded-xl"
                    />
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="m-email" className="text-xs font-medium text-gray-500">
                    Email
                  </Label>
                  <Input
                    id="m-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="jane@example.com"
                    inputMode="email"
                    className="h-11 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="m-password" className="text-xs font-medium text-gray-500">
                    Password
                  </Label>
                  <Input
                    id="m-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                    placeholder="At least 8 characters"
                    className="h-11 rounded-xl"
                  />
                </div>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <Button
                  type="submit"
                  className="h-12 w-full rounded-xl text-sm font-semibold"
                >
                  {mode === "signup" ? "Create account" : "Sign in"}
                </Button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {Desktop}
      {Mobile}
    </>
  );
}