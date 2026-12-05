import Link from "next/link";
import { getCurrentSession, getEnabledModels } from "@/lib/session";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import type { NavItem } from "@/lib/model-registry";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentSession();
  if (!session) redirect("/api/guest/init?next=/dashboard");

  const enabledModels = await getEnabledModels(session.organizationId);
  const navItems: NavItem[] = [
    ...enabledModels.flatMap((m) => m.navItems),
    { label: "Settings", href: "/settings", icon: "Settings" },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#f9f9f9] md:bg-muted/20">
      {/* Desktop Guest Banner */}
      {session.type === "guest" && (
        <div className="hidden md:block border-b bg-primary/10 px-4 py-2 text-center text-sm">
          You&apos;re using a guest workspace.{" "}
          <Link href="/settings" className="font-medium underline">
            Create an account
          </Link>{" "}
          to save your data.
        </div>
      )}

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 flex-col border-r bg-background md:flex">
          <Sidebar
            navItems={navItems}
            user={session.user}
            type={session.type}
          />
        </aside>

        {/* Main Content Area */}
        <main className="min-w-0 flex-1 md:p-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />
    </div>
  );
}