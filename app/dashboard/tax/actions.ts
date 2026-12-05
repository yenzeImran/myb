"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { eq, and, ne } from "drizzle-orm";
import { db } from "@/db";
import { taxRate } from "@/db/schema";
import { getCurrentSession, isModelEnabled } from "@/lib/session";

export type Result = { ok: true } | { error: string };

const schema = z.object({
  name: z.string().min(1),
  rate: z.number().min(0).max(100),
  jurisdiction: z.string().optional().nullable(),
  taxType: z.string().default("VAT"),
  isDefault: z.boolean().default(false),
});

export async function createTaxRate(input: unknown): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };
  if (!(await isModelEnabled(session.organizationId, "tax")))
    return { error: "Tax model disabled" };

  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const first = Object.values(parsed.error.flatten().fieldErrors)[0]?.[0];
    return { error: first ?? "Invalid input" };
  }

  if (parsed.data.isDefault) {
    await db
      .update(taxRate)
      .set({ isDefault: false })
      .where(eq(taxRate.organizationId, session.organizationId));
  }

  await db.insert(taxRate).values({
    id: crypto.randomUUID(),
    organizationId: session.organizationId,
    name: parsed.data.name,
    rate: parsed.data.rate,
    jurisdiction: parsed.data.jurisdiction ?? null,
    taxType: parsed.data.taxType,
    isDefault: parsed.data.isDefault,
  });

  revalidatePath("/dashboard/tax");
  return { ok: true };
}

export async function deleteTaxRate(id: string): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };
  await db
    .delete(taxRate)
    .where(and(eq(taxRate.id, id), eq(taxRate.organizationId, session.organizationId)));
  revalidatePath("/dashboard/tax");
  return { ok: true };
}

export async function setDefaultTaxRate(id: string): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };
  await db
    .update(taxRate)
    .set({ isDefault: false })
    .where(eq(taxRate.organizationId, session.organizationId));
  await db
    .update(taxRate)
    .set({ isDefault: true })
    .where(and(eq(taxRate.id, id), eq(taxRate.organizationId, session.organizationId)));
  revalidatePath("/dashboard/tax");
  return { ok: true };
}