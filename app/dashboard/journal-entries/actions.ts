"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { journalEntry, journalLine, ledgerAccount } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getCurrentSession } from "@/lib/session";

const lineSchema = z.object({
  accountId: z.string().min(1),
  debit: z.number().min(0),
  credit: z.number().min(0),
});

const schema = z.object({
  date: z.string(),
  description: z.string().min(1),
  reference: z.string().optional().nullable(),
  lines: z.array(lineSchema).min(2),
});

export type Result = { ok: true } | { error: string };

export async function createJournalEntry(input: unknown): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };

  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const first = Object.values(parsed.error.flatten().fieldErrors)[0]?.[0];
    return { error: first ?? "Invalid input" };
  }

  const totalDebit = parsed.data.lines.reduce((s, l) => s + l.debit, 0);
  const totalCredit = parsed.data.lines.reduce((s, l) => s + l.credit, 0);
  if (Math.abs(totalDebit - totalCredit) > 0.001) {
    return { error: `Debits (${totalDebit.toFixed(2)}) must equal credits (${totalCredit.toFixed(2)})` };
  }
  if (totalDebit === 0) return { error: "Entry must have a non-zero amount" };

  // Validate all accountIds belong to this org
  const accountIds = [...new Set(parsed.data.lines.map((l) => l.accountId))];
  for (const id of accountIds) {
    const [acc] = await db
      .select({ id: ledgerAccount.id })
      .from(ledgerAccount)
      .where(and(eq(ledgerAccount.id, id), eq(ledgerAccount.organizationId, session.organizationId)))
      .limit(1);
    if (!acc) return { error: "Invalid account selected" };
  }

  const entryId = crypto.randomUUID();
  await db.transaction(async (tx) => {
    await tx.insert(journalEntry).values({
      id: entryId,
      organizationId: session.organizationId,
      date: new Date(parsed.data.date),
      description: parsed.data.description,
      reference: parsed.data.reference ?? null,
    });
    for (const l of parsed.data.lines) {
      await tx.insert(journalLine).values({
        id: crypto.randomUUID(),
        journalEntryId: entryId,
        accountId: l.accountId,
        debit: l.debit,
        credit: l.credit,
      });
    }
  });

  revalidatePath("/dashboard/journal-entries");
  return { ok: true };
}