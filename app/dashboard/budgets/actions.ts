"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { budget } from "@/db/schema";
import { getCurrentSession, isModelEnabled } from "@/lib/session";

export type Result = { ok: true } | { error: string };

const schema = z.object({
  name: z.string().min(1),
  category: z.string().optional().nullable(),
  periodStart: z.string(),
  periodEnd: z.string(),
  budgetedAmount: z.number().positive(),
});

export async function createBudget(input: unknown): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };
  if (!(await isModelEnabled(session.organizationId, "budgets")))
    return { error: "Budgets model disabled" };

  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const first = Object.values(parsed.error.flatten().fieldErrors)[0]?.[0];
    return { error: first ?? "Invalid input" };
  }

  await db.insert(budget).values({
    id: crypto.randomUUID(),
    organizationId: session.organizationId,
    name: parsed.data.name,
    category: parsed.data.category ?? null,
    periodStart: new Date(parsed.data.periodStart),
    periodEnd: new Date(parsed.data.periodEnd),
    budgetedAmount: parsed.data.budgetedAmount,
  });

  revalidatePath("/dashboard/budgets");
  return { ok: true };
}