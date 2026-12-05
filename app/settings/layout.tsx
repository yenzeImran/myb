import { getCurrentSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";

export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentSession();
  if (!session) redirect("/api/guest/init?next=/settings");

  return (
    <div className="min-h-screen bg-[#f9f9f9] md:bg-muted/20">
      <main className="md:p-8">{children}</main>
      <MobileBottomNav />
    </div>
  );
}