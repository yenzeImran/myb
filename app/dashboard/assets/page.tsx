import { redirect } from "next/navigation";
import { getCurrentSession, isModelEnabled } from "@/lib/session";
import { ModelPlaceholder } from "@/components/model-placeholder";

export const instant = false;

export default async function Page() {
  const session = await getCurrentSession();
  if (!session) redirect("/api/guest/init?next=/dashboard/assets");
  if (!(await isModelEnabled(session.organizationId, "assets"))) redirect("/dashboard");
  return <ModelPlaceholder modelKey="assets" note="Schema includes depreciation fields ready for a schedule generator." />;
}