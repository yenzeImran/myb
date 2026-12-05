"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, CreditCard, Plus, ArrowLeftRight, User } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { label: "Home", href: "/dashboard", icon: Home },
//   { label: "Cards", href: "/dashboard/invoices", icon: CreditCard },
//   { label: "Add", href: "/dashboard/expenses", icon: Plus },
//   { label: "Transact", href: "/dashboard/journal-entries", icon: ArrowLeftRight },
  { label: "Profile", href: "/settings", icon: User },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-50 md:hidden"
      style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
    >
      <div className="mx-auto max-w-md px-4">
        <nav className="relative flex h-[72px] items-end justify-around rounded-[26px] bg-white px-1.5 shadow-[0_10px_30px_-8px_rgba(0,0,0,0.18)]">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            const Icon = item.icon;

            return (
              <Link
                key={item.label}
                href={item.href}
                className={cn(
                  "relative flex flex-1 flex-col items-center justify-end gap-1 pb-2.5 transition-all duration-300",
                  isActive ? "pt-9" : "pt-2"
                )}
              >
                {/* Floating active circle */}
                {isActive && (
                  <div className="absolute -top-7 flex h-14 w-14 items-center justify-center rounded-full bg-white p-1 shadow-[0_8px_20px_-4px_rgba(99,102,241,0.45)]">
                    <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600">
                      <Icon
                        className="h-6 w-6 text-white"
                        strokeWidth={2}
                      />
                    </div>
                  </div>
                )}

                {/* Inactive icon */}
                {!isActive && (
                  <Icon
                    className="h-5 w-5 text-gray-400 transition-colors"
                    strokeWidth={1.75}
                  />
                )}

                {/* Label */}
                <span
                  className={cn(
                    "text-[10px] tracking-tight transition-colors",
                    isActive
                      ? "font-bold text-gray-900"
                      : "font-medium text-gray-400"
                  )}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}