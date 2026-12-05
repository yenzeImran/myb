"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { employee, payRun, payRunLine } from "@/db/schema";
import { getCurrentSession, isModelEnabled } from "@/lib/session";

export type Result = { ok: true } | { error: string };

const employeeSchema = z.object({
  name: z.string().min(1),
  email: z.string().email().optional().nullable().or(z.literal("")),
  role: z.string().optional().nullable(),
  monthlySalary: z.number().positive(),
});

export async function createEmployee(input: unknown): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };
  if (!(await isModelEnabled(session.organizationId, "payroll")))
    return { error: "Payroll model disabled" };

  const parsed = employeeSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid input" };

  await db.insert(employee).values({
    id: crypto.randomUUID(),
    organizationId: session.organizationId,
    name: parsed.data.name,
    email: parsed.data.email || null,
    role: parsed.data.role ?? null,
    monthlySalary: parsed.data.monthlySalary,
    hireDate: new Date(),
    status: "active",
  });

  revalidatePath("/dashboard/payroll");
  return { ok: true };
}

export async function runPayroll(periodStart: string, periodEnd: string): Promise<Result> {
  const session = await getCurrentSession();
  if (!session) return { error: "Unauthorized" };
  if (!(await isModelEnabled(session.organizationId, "payroll")))
    return { error: "Payroll model disabled" };

  const employees = await db
    .select()
    .from(employee)
    .where(and(
      eq(employee.organizationId, session.organizationId),
      eq(employee.status, "active")
    ));

  if (employees.length === 0) return { error: "No active employees" };

  const totalGross = employees.reduce((s, e) => s + e.monthlySalary, 0);
  const totalDeductions = totalGross * 0.1; // simple 10% placeholder
  const totalNet = totalGross - totalDeductions;

  const runId = crypto.randomUUID();
  await db.transaction(async (tx) => {
    await tx.insert(payRun).values({
      id: runId,
      organizationId: session.organizationId,
      periodStart: new Date(periodStart),
      periodEnd: new Date(periodEnd),
      totalGross,
      totalDeductions,
      totalNet,
      status: "paid",
    });
    for (const e of employees) {
      const deductions = e.monthlySalary * 0.1;
      await tx.insert(payRunLine).values({
        id: crypto.randomUUID(),
        payRunId: runId,
        employeeId: e.id,
        grossPay: e.monthlySalary,
        deductions,
        netPay: e.monthlySalary - deductions,
      });
    }
  });

  revalidatePath("/dashboard/payroll");
  return { ok: true };
}