"use server";

import { revalidatePath } from "next/cache";
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { organizationModel, organization } from "@/db/schema";
import { getCurrentSession } from "@/lib/session";
import { MODEL_BY_KEY, MODEL_REGISTRY } from "@/lib/model-registry";
import { TEMPLATES } from "@/lib/templates";

async function requireOrg() {
  const session = await getCurrentSession();
  if (!session) throw new Error("Unauthorized");
  return session.organizationId;
}

async function upsertModel(orgId: string, modelKey: string, enabled: boolean) {
  const existing = await db
    .select({ id: organizationModel.id })
    .from(organizationModel)
    .where(and(eq(organizationModel.organizationId, orgId), eq(organizationModel.modelKey, modelKey)))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(organizationModel)
      .set({ enabled })
      .where(eq(organizationModel.id, existing[0].id));
  } else {
    await db.insert(organizationModel).values({
      id: crypto.randomUUID(),
      organizationId: orgId,
      modelKey,
      enabled,
    });
  }
}

export async function toggleModel(modelKey: string, enabled: boolean) {
  const orgId = await requireOrg();
  const model = MODEL_BY_KEY[modelKey];
  if (!model || model.alwaysOn) return;
  await upsertModel(orgId, modelKey, enabled);
  revalidatePath("/settings");
  revalidatePath("/dashboard");
}

export async function applyTemplate(templateKey: string) {
  const orgId = await requireOrg();
  const template = TEMPLATES.find((t) => t.key === templateKey);
  if (!template) return;

  for (const model of Object.keys(MODEL_BY_KEY)) {
    const shouldEnable = template.models.includes(model) || MODEL_BY_KEY[model]?.alwaysOn;
    await upsertModel(orgId, model, shouldEnable ?? false);
  }
  revalidatePath("/settings");
  revalidatePath("/dashboard");
}

export async function updateInitialCapital(amount: number) {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };

  await db
    .update(organization)
    .set({ initialCapital: amount })
    .where(eq(organization.id, session.organizationId));

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function updateCurrency(currency: string) {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };

  const nextCurrency = (currency ?? "").trim() || "UGX";

  await db
    .update(organization)
    .set({ currency: nextCurrency })
    .where(eq(organization.id, session.organizationId));

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/reports");
  return { ok: true };
}