"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { warehouse } from "@/db/schema";
import { getCurrentSession, isModelEnabled } from "@/lib/session";

export type Result = { ok: true } | { error: string };

const schema = z.object({
  name: z.string().min(1),
  location: z.string().optional().nullable(),
});

export async function createWarehouse(input: unknown): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };
  if (!(await isModelEnabled(session.organizationId, "warehouses")))
    return { error: "Warehouses model disabled" };

  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: "Invalid input" };

  await db.insert(warehouse).values({
    id: crypto.randomUUID(),
    organizationId: session.organizationId,
    name: parsed.data.name,
    location: parsed.data.location ?? null,
  });

  revalidatePath("/dashboard/warehouses");
  return { ok: true };
}

export async function deleteWarehouse(id: string): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };
  await db
    .delete(warehouse)
    .where(and(eq(warehouse.id, id), eq(warehouse.organizationId, session.organizationId)));
  revalidatePath("/dashboard/warehouses");
  return { ok: true };
}