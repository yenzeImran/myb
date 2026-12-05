import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { invoice } from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { getCurrentSession, isModelEnabled } from "@/lib/session";

const createInvoiceSchema = z.object({
  customerName: z.string().min(1),
  number: z.string().min(1).optional(),
  total: z.number().positive(),
  status: z.enum(["draft", "sent", "paid", "overdue"]).default("sent"),
  issuedAt: z.string().optional(),
  dueAt: z.string().optional().nullable(),
});

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await isModelEnabled(session.organizationId, "invoicing")))
    return NextResponse.json({ error: "Model disabled" }, { status: 400 });

  const rows = await db
    .select()
    .from(invoice)
    .where(eq(invoice.organizationId, session.organizationId))
    .orderBy(desc(invoice.issuedAt));

  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await isModelEnabled(session.organizationId, "invoicing")))
    return NextResponse.json({ error: "Model disabled" }, { status: 400 });

  const parsed = createInvoiceSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success)
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const [latest] = await db
    .select({ number: invoice.number })
    .from(invoice)
    .where(eq(invoice.organizationId, session.organizationId))
    .orderBy(desc(invoice.createdAt))
    .limit(1);

  const nextNumber =
    parsed.data.number ??
    `INV-${String((parseInt(latest?.number?.replace(/\D/g, "") ?? "0", 10) || 0) + 1).padStart(4, "0")}`;

  const [row] = await db
    .insert(invoice)
    .values({
      id: crypto.randomUUID(),
      organizationId: session.organizationId,
      number: nextNumber,
      customerName: parsed.data.customerName,
      total: parsed.data.total,
      status: parsed.data.status,
      issuedAt: parsed.data.issuedAt ? new Date(parsed.data.issuedAt) : new Date(),
      dueAt: parsed.data.dueAt ? new Date(parsed.data.dueAt) : null,
    })
    .returning();

  return NextResponse.json(row, { status: 201 });
}

const patchInvoiceSchema = z.object({
  id: z.string(),
  status: z.enum(["draft", "sent", "paid", "overdue"]),
});

export async function PATCH(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = patchInvoiceSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  await db
    .update(invoice)
    .set({ status: parsed.data.status })
    .where(
      and(
        eq(invoice.id, parsed.data.id),
        eq(invoice.organizationId, session.organizationId)
      )
    );

  return NextResponse.json({ ok: true });
}