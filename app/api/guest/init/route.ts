import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { user, organization, member, organizationModel, ledgerAccount } from "@/db/schema";
import { MODEL_REGISTRY } from "@/lib/model-registry";

export async function GET(req: NextRequest) {
  const next = req.nextUrl.searchParams.get("next") || "/dashboard";

  const userId = crypto.randomUUID();
  const orgId = crypto.randomUUID();

  await db.transaction(async (tx) => {
    await tx.insert(user).values({
      id: userId,
      name: "Guest",
      email: `guest_${userId}@local.invalid`,
      emailVerified: false,
    });

    await tx.insert(organization).values({
      id: orgId,
      name: "My Business",
      slug: `guest-${orgId.slice(0, 8)}`,
      currency: "UGX",
    });

    await tx.insert(member).values({
      id: crypto.randomUUID(),
      organizationId: orgId,
      userId,
      role: "owner",
    });

    // Enable models flagged defaultEnabled
    for (const m of MODEL_REGISTRY.filter((x) => x.defaultEnabled)) {
      await tx.insert(organizationModel).values({
        id: crypto.randomUUID(),
        organizationId: orgId,
        modelKey: m.key,
        enabled: true,
      });
    }

    // Seed chart of accounts
    const accounts = [
      { code: "1000", name: "Cash", type: "ASSET" as const },
      { code: "4000", name: "Sales Revenue", type: "REVENUE" as const },
      { code: "5000", name: "General Expenses", type: "EXPENSE" as const },
    ];
    for (const a of accounts) {
      await tx.insert(ledgerAccount).values({
        id: crypto.randomUUID(),
        organizationId: orgId,
        ...a,
      });
    }
  });

  const res = NextResponse.redirect(new URL(next, req.url));
  res.cookies.set("guest_session", userId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 90, // 90 days
  });
  return res;
}