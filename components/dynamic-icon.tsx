"use client";

import {
  Receipt, FileText, FileMinus, Package, Warehouse, Users, Contact,
  FolderKanban, Landmark, BookOpen, BookText, HandCoins, Building2,
  PiggyBank, Percent, BarChart3, Settings, Wallet, type LucideIcon,
} from "lucide-react";

// Explicit map so lucide stays tree-shakeable.
// Add new entries here when you add new model nav items.
const ICONS: Record<string, LucideIcon> = {
  Receipt, FileText, FileMinus, Package, Warehouse, Users, Contact,
  FolderKanban, Landmark, BookOpen, BookText, HandCoins, Building2,
  PiggyBank, Percent, BarChart3, Settings, Wallet,
};

export function DynamicIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name];
  return Icon ? <Icon className={className} /> : null;
}