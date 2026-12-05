"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { project, timeEntry } from "@/db/schema";
import { getCurrentSession, isModelEnabled } from "@/lib/session";

export type Result = { ok: true } | { error: string };

const projectSchema = z.object({
  name: z.string().min(1),
  client: z.string().optional().nullable(),
  budget: z.number().min(0).default(0),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
});

export async function createProject(input: unknown): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };
  if (!(await isModelEnabled(session.organizationId, "projects")))
    return { error: "Projects model disabled" };

  const parsed = projectSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid input" };

  await db.insert(project).values({
    id: crypto.randomUUID(),
    organizationId: session.organizationId,
    name: parsed.data.name,
    client: parsed.data.client ?? null,
    budget: parsed.data.budget,
    startDate: parsed.data.startDate ? new Date(parsed.data.startDate) : null,
    endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : null,
    status: "active",
  });

  revalidatePath("/dashboard/projects");
  return { ok: true };
}

const timeSchema = z.object({
  projectId: z.string().min(1),
  hours: z.number().positive(),
  description: z.string().optional().nullable(),
  billable: z.boolean().default(true),
});

export async function logTime(input: unknown): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };

  const parsed = timeSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid input" };

  const [proj] = await db
    .select()
    .from(project)
    .where(and(eq(project.id, parsed.data.projectId), eq(project.organizationId, session.organizationId)))
    .limit(1);
  if (!proj) return { error: "Project not found" };

  await db.insert(timeEntry).values({
    id: crypto.randomUUID(),
    organizationId: session.organizationId,
    projectId: parsed.data.projectId,
    date: new Date(),
    hours: parsed.data.hours,
    description: parsed.data.description ?? null,
    billable: parsed.data.billable,
  });

  revalidatePath("/dashboard/projects");
  return { ok: true };
}

export async function completeProject(id: string): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };
  await db
    .update(project)
    .set({ status: "completed" })
    .where(and(eq(project.id, id), eq(project.organizationId, session.organizationId)));
  revalidatePath("/dashboard/projects");
  return { ok: true };
}