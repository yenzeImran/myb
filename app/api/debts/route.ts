import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { debt } from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { getCurrentSession, isModelEnabled } from "@/lib/session";

const createDebtSchema = z.object({
  type: z.enum(["receivable", "payable"]),
  counterparty: z.string().min(1),
  description: z.string().optional().nullable(),
  amount: z.number().positive(),
  dueAt: z.string().optional().nullable(),
});

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await isModelEnabled(session.organizationId, "debts")))
    return NextResponse.json({ error: "Model disabled" }, { status: 400 });

  const rows = await db
    .select()
    .from(debt)
    .where(eq(debt.organizationId, session.organizationId))
    .orderBy(desc(debt.createdAt));

  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await isModelEnabled(session.organizationId, "debts")))
    return NextResponse.json({ error: "Model disabled" }, { status: 400 });

  const parsed = createDebtSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success)
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const [row] = await db
    .insert(debt)
    .values({
      id: crypto.randomUUID(),
      organizationId: session.organizationId,
      type: parsed.data.type,
      counterparty: parsed.data.counterparty,
      description: parsed.data.description ?? null,
      amount: parsed.data.amount,
      amountPaid: 0,
      status: "outstanding",
      dueAt: parsed.data.dueAt ? new Date(parsed.data.dueAt) : null,
    })
    .returning();

  return NextResponse.json(row, { status: 201 });
}

const patchDebtSchema = z.object({
  id: z.string(),
  amountPaid: z.number().min(0).optional(),
  settle: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = patchDebtSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const [existing] = await db
    .select()
    .from(debt)
    .where(and(eq(debt.id, parsed.data.id), eq(debt.organizationId, session.organizationId)))
    .limit(1);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const newPaid = parsed.data.settle
    ? existing.amount
    : parsed.data.amountPaid ?? existing.amountPaid;
  const status =
    newPaid >= existing.amount ? "settled" : newPaid > 0 ? "partial" : "outstanding";

  await db
    .update(debt)
    .set({ amountPaid: newPaid, status })
    .where(eq(debt.id, existing.id));

  return NextResponse.json({ ok: true });
}