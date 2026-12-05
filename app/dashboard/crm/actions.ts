"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { crmContact, crmDeal } from "@/db/schema";
import { getCurrentSession, isModelEnabled } from "@/lib/session";

export type Result = { ok: true } | { error: string };

const contactSchema = z.object({
  name: z.string().min(1),
  email: z.string().email().optional().nullable().or(z.literal("")),
  phone: z.string().optional().nullable(),
  company: z.string().optional().nullable(),
});

export async function createContact(input: unknown): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };
  if (!(await isModelEnabled(session.organizationId, "crm")))
    return { error: "CRM model disabled" };

  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid input" };

  await db.insert(crmContact).values({
    id: crypto.randomUUID(),
    organizationId: session.organizationId,
    name: parsed.data.name,
    email: parsed.data.email || null,
    phone: parsed.data.phone ?? null,
    company: parsed.data.company ?? null,
  });

  revalidatePath("/dashboard/crm");
  return { ok: true };
}

const dealSchema = z.object({
  contactId: z.string().optional().nullable(),
  title: z.string().min(1),
  value: z.number().min(0),
  stage: z.enum(["lead", "qualified", "proposal", "won", "lost"]).default("lead"),
});

export async function createDeal(input: unknown): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };

  const parsed = dealSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid input" };

  await db.insert(crmDeal).values({
    id: crypto.randomUUID(),
    organizationId: session.organizationId,
    contactId: parsed.data.contactId || null,
    title: parsed.data.title,
    value: parsed.data.value,
    stage: parsed.data.stage,
  });

  revalidatePath("/dashboard/crm");
  return { ok: true };
}

export async function updateDealStage(id: string, stage: "lead" | "qualified" | "proposal" | "won" | "lost"): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };
  await db
    .update(crmDeal)
    .set({ stage })
    .where(and(eq(crmDeal.id, id), eq(crmDeal.organizationId, session.organizationId)));
  revalidatePath("/dashboard/crm");
  return { ok: true };
}