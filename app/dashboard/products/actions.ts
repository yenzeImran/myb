"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { product, stockMovement } from "@/db/schema";
import { getCurrentSession, isModelEnabled } from "@/lib/session";

export type Result = { ok: true } | { error: string };

const createSchema = z.object({
  name: z.string().min(1),
  sku: z.string().optional().nullable(),
  price: z.number().min(0),
  stock: z.number().int().min(0).default(0),
});

export async function createProduct(input: unknown): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };
  if (!(await isModelEnabled(session.organizationId, "inventory")))
    return { error: "Inventory model disabled" };

  const parsed = createSchema.safeParse(input);
  if (!parsed.success) {
    const first = Object.values(parsed.error.flatten().fieldErrors)[0]?.[0];
    return { error: first ?? "Invalid input" };
  }

  await db.insert(product).values({
    id: crypto.randomUUID(),
    organizationId: session.organizationId,
    name: parsed.data.name,
    sku: parsed.data.sku ?? null,
    price: parsed.data.price,
    stock: parsed.data.stock,
  });

  revalidatePath("/dashboard/products");
  return { ok: true };
}

export async function adjustStock(id: string, delta: number): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };

  const [existing] = await db
    .select()
    .from(product)
    .where(and(eq(product.id, id), eq(product.organizationId, session.organizationId)))
    .limit(1);
  if (!existing) return { error: "Product not found" };

  const newStock = Math.max(0, existing.stock + delta);

  await db.transaction(async (tx) => {
    await tx.update(product).set({ stock: newStock }).where(eq(product.id, id));
    await tx.insert(stockMovement).values({
      id: crypto.randomUUID(),
      organizationId: session.organizationId,
      productId: id,
      type: delta > 0 ? "in" : "out",
      quantity: Math.abs(delta),
      reference: "Manual adjustment",
    });
  });

  revalidatePath("/dashboard/products");
  return { ok: true };
}