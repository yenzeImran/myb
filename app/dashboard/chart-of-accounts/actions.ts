"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { ledgerAccount } from "@/db/schema";
import { getCurrentSession } from "@/lib/session";

const schema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  type: z.enum(["ASSET", "LIABILITY", "EQUITY", "REVENUE", "EXPENSE"]),
});

export type Result = { ok: true } | { error: string };

export async function createAccount(input: unknown): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };

  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const first = Object.values(parsed.error.flatten().fieldErrors)[0]?.[0];
    return { error: first ?? "Invalid input" };
  }

  await db.insert(ledgerAccount).values({
    id: crypto.randomUUID(),
    organizationId: session.organizationId,
    ...parsed.data,
  });

  revalidatePath("/dashboard/chart-of-accounts");
  return { ok: true };
}