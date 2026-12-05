import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { expense } from "@/db/schema";
import { getCurrentSession, isModelEnabled } from "@/lib/session";

const createExpenseSchema = z.object({
  description: z.string().min(1, "Description is required"),
  amount: z.number().positive("Amount must be greater than zero"),
  category: z.string().optional().nullable(),
  date: z
    .string()
    .optional()
    .transform((s) => (s ? new Date(s) : new Date())),
});

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!(await isModelEnabled(session.organizationId, "expenses"))) {
    return NextResponse.json({ error: "Model disabled" }, { status: 400 });
  }

  const rows = await db.query.expense.findMany({
    where: (e, { eq }) => eq(e.organizationId, session.organizationId),
    orderBy: (e, { desc }) => [desc(e.date)],
  });

  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!(await isModelEnabled(session.organizationId, "expenses"))) {
    return NextResponse.json({ error: "Model disabled" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createExpenseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const [row] = await db
    .insert(expense)
    .values({
      id: crypto.randomUUID(),
      organizationId: session.organizationId,
      description: parsed.data.description,
      amount: parsed.data.amount,
      category: parsed.data.category ?? null,
      date: parsed.data.date,
    })
    .returning();

  return NextResponse.json(row, { status: 201 });
}