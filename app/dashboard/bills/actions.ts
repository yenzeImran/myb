"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { eq, and, desc } from "drizzle-orm";
import { db } from "@/db";
import { bill } from "@/db/schema";
import { getCurrentSession, isModelEnabled } from "@/lib/session";

export type Result = { ok: true } | { error: string };

const createSchema = z.object({
  supplierName: z.string().min(1),
  number: z.string().optional(),
  total: z.number().positive(),
  dueAt: z.string().optional().nullable(),
});

export async function createBill(input: unknown): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };
  if (!(await isModelEnabled(session.organizationId, "bills")))
    return { error: "Bills model disabled" };

  const parsed = createSchema.safeParse(input);
  if (!parsed.success) {
    const first = Object.values(parsed.error.flatten().fieldErrors)[0]?.[0];
    return { error: first ?? "Invalid input" };
  }

  const [latest] = await db
    .select({ number: bill.number })
    .from(bill)
    .where(eq(bill.organizationId, session.organizationId))
    .orderBy(desc(bill.createdAt))
    .limit(1);

  const nextNum = (parseInt(latest?.number?.replace(/\D/g, "") ?? "0", 10) || 0) + 1;
  const number = parsed.data.number ?? `BILL-${String(nextNum).padStart(4, "0")}`;

  await db.insert(bill).values({
    id: crypto.randomUUID(),
    organizationId: session.organizationId,
    number,
    supplierName: parsed.data.supplierName,
    total: parsed.data.total,
    status: "received",
    issuedAt: new Date(),
    dueAt: parsed.data.dueAt ? new Date(parsed.data.dueAt) : null,
  });

  revalidatePath("/dashboard/bills");
  revalidatePath("/dashboard/reports");
  return { ok: true };
}

export async function updateBillStatus(id: string, status: "draft" | "received" | "paid" | "overdue"): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };
  await db
    .update(bill)
    .set({ status })
    .where(and(eq(bill.id, id), eq(bill.organizationId, session.organizationId)));
  revalidatePath("/dashboard/bills");
  revalidatePath("/dashboard/reports");
  return { ok: true };
}