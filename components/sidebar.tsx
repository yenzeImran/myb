"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Building2 } from "lucide-react";
import { DynamicIcon } from "@/components/dynamic-icon";
import type { NavItem } from "@/lib/model-registry";

export function Sidebar({
  navItems,
  user,
  type,
}: {
  navItems: NavItem[];
  user: { name: string; email: string };
  type: "authenticated" | "guest";
}) {
  const pathname = usePathname();

  return (
    <>
      <div className="flex h-16 items-center gap-2 border-b px-6">
        <Building2 className="h-6 w-6" />
        <span className="font-semibold">SmallBiz</span>
      </div>

      <nav className="flex-1 space-y-1 p-4">
        {navItems.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <DynamicIcon name={item.icon} className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t p-4">
        <p className="truncate text-sm font-medium">
          {user.name}
          {type === "guest" && (
            <span className="ml-1 text-xs text-muted-foreground">(guest)</span>
          )}
        </p>
        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
      </div>
    </>
  );
}