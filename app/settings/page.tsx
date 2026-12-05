import { redirect } from "next/navigation";
import { db } from "@/db";
import { organization } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentSession, getEnabledModels } from "@/lib/session";
import { MODEL_REGISTRY } from "@/lib/model-registry";
import { SettingsClient } from "./settings-client";

export const instant = false;

export default async function SettingsPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/api/guest/init?next=/settings");

  const enabled = await getEnabledModels(session.organizationId);
  const enabledKeys = enabled.map((m) => m.key);

  const [org] = await db
    .select()
    .from(organization)
    .where(eq(organization.id, session.organizationId))
    .limit(1);

  return (
    <SettingsClient
      type={session.type}
      user={session.user}
      initialCapital={org?.initialCapital ?? 0}
      currency={org?.currency ?? "UGX"}
      allModels={MODEL_REGISTRY.map((m) => ({
        key: m.key,
        label: m.label,
        description: m.description,
        category: m.category,
        alwaysOn: !!m.alwaysOn,
        enabled: enabledKeys.includes(m.key),
      }))}
    />
  );
}