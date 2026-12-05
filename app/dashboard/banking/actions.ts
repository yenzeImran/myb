"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { bankAccount, bankTransaction } from "@/db/schema";
import { getCurrentSession, isModelEnabled } from "@/lib/session";

export type Result = { ok: true } | { error: string };

const accountSchema = z.object({
  name: z.string().min(1),
  accountNumber: z.string().optional().nullable(),
  currency: z.string().default("UGX"),
  openingBalance: z.number().default(0),
});

export async function createBankAccount(input: unknown): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };
  if (!(await isModelEnabled(session.organizationId, "banking")))
    return { error: "Banking model disabled" };

  const parsed = accountSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid input" };

  await db.insert(bankAccount).values({
    id: crypto.randomUUID(),
    organizationId: session.organizationId,
    name: parsed.data.name,
    accountNumber: parsed.data.accountNumber ?? null,
    currency: parsed.data.currency,
    openingBalance: parsed.data.openingBalance,
  });

  revalidatePath("/dashboard/banking");
  return { ok: true };
}

const txSchema = z.object({
  bankAccountId: z.string().min(1),
  description: z.string().min(1),
  amount: z.number(),
});

export async function createTransaction(input: unknown): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };

  const parsed = txSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid input" };

  const [acc] = await db
    .select()
    .from(bankAccount)
    .where(and(eq(bankAccount.id, parsed.data.bankAccountId), eq(bankAccount.organizationId, session.organizationId)))
    .limit(1);
  if (!acc) return { error: "Bank account not found" };

  await db.insert(bankTransaction).values({
    id: crypto.randomUUID(),
    organizationId: session.organizationId,
    bankAccountId: parsed.data.bankAccountId,
    date: new Date(),
    description: parsed.data.description,
    amount: parsed.data.amount,
    reconciled: false,
  });

  revalidatePath("/dashboard/banking");
  return { ok: true };
}

export async function toggleReconciled(id: string): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };

  const [tx] = await db
    .select()
    .from(bankTransaction)
    .where(and(eq(bankTransaction.id, id), eq(bankTransaction.organizationId, session.organizationId)))
    .limit(1);
  if (!tx) return { error: "Transaction not found" };

  await db
    .update(bankTransaction)
    .set({ reconciled: !tx.reconciled })
    .where(eq(bankTransaction.id, id));

  revalidatePath("/dashboard/banking");
  return { ok: true };
}