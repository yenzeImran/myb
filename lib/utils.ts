import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const DEFAULT_CURRENCY = "UGX";
export const CURRENCY_PRESETS = ["$", "UGX", "KSHS", "TSHS"] as const;

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function normalizeCurrency(value?: string | null) {
  const normalized = value?.trim();
  return normalized && normalized.length > 0 ? normalized : DEFAULT_CURRENCY;
}

export function formatCurrency(value: number, currency?: string | null) {
  const code = normalizeCurrency(currency);
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(value));

  return `${value < 0 ? "-" : ""}${code}${formatted}`;
}

export function formatCompactCurrency(value: number, currency?: string | null) {
  const code = normalizeCurrency(currency);
  const abs = Math.abs(value);

  if (abs >= 1_000_000) return `${code}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${code}${(abs / 1_000).toFixed(1)}k`;
  return `${code}${abs.toFixed(0)}`;
}
