import { db } from "@/db";
import { employee, payRun, organization } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getCurrentSession, isModelEnabled } from "@/lib/session";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmployeeForm } from "./employee-form";
import { RunPayroll } from "./run-payroll";

export const instant = false;

export default async function PayrollPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/api/guest/init?next=/dashboard/payroll");
  if (!(await isModelEnabled(session.organizationId, "payroll"))) redirect("/dashboard");

  const [org] = await db
    .select()
    .from(organization)
    .where(eq(organization.id, session.organizationId))
    .limit(1);
  const currency = org?.currency ?? "UGX";

  const employees = await db
    .select()
    .from(employee)
    .where(eq(employee.organizationId, session.organizationId))
    .orderBy(desc(employee.createdAt));

  const runs = await db
    .select()
    .from(payRun)
    .where(eq(payRun.organizationId, session.organizationId))
    .orderBy(desc(payRun.periodEnd));

  const activeCount = employees.filter((e) => e.status === "active").length;
  const monthlyCost = employees
    .filter((e) => e.status === "active")
    .reduce((s, e) => s + e.monthlySalary, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Payroll</h1>
          <p className="text-sm text-muted-foreground">
            {activeCount} active · {formatCurrency(monthlyCost, currency)}/month gross
          </p>
        </div>
        <div className="flex gap-2">
          <EmployeeForm />
          <RunPayroll />
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-sm">Employees</CardTitle></CardHeader>
        <CardContent>
          {employees.length === 0 ? (
            <p className="text-sm text-muted-foreground">No employees yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="pb-2">Name</th>
                  <th className="pb-2 hidden sm:table-cell">Role</th>
                  <th className="pb-2 text-right">Monthly</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((e) => (
                  <tr key={e.id} className="border-t">
                    <td className="py-2 font-medium">{e.name}</td>
                    <td className="py-2 hidden sm:table-cell text-muted-foreground">{e.role ?? "—"}</td>
                    <td className="py-2 text-right">{formatCurrency(e.monthlySalary, currency)}</td>
                    <td className="py-2">
                      <Badge variant={e.status === "active" ? "default" : "secondary"}>{e.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-sm">Pay runs</CardTitle></CardHeader>
        <CardContent>
          {runs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No pay runs yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="pb-2">Period</th>
                  <th className="pb-2 text-right">Gross</th>
                  <th className="pb-2 text-right">Deductions</th>
                  <th className="pb-2 text-right">Net</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((r) => (
                  <tr key={r.id} className="border-t">
                    <td className="py-2">
                      {new Date(r.periodStart).toLocaleDateString()} – {new Date(r.periodEnd).toLocaleDateString()}
                    </td>
                    <td className="py-2 text-right">{formatCurrency(r.totalGross, currency)}</td>
                    <td className="py-2 text-right">{formatCurrency(r.totalDeductions, currency)}</td>
                    <td className="py-2 text-right font-medium">{formatCurrency(r.totalNet, currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}