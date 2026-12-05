import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { user, member } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers, cookies } from "next/headers";

export async function POST(req: NextRequest) {
  const { action } = (await req.json().catch(() => ({}))) as {
    action?: "merge" | "discard";
  };

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const cookieStore = await cookies();
  const guestId = cookieStore.get("guest_session")?.value;

  // No guest → nothing to do
  if (!guestId) {
    return NextResponse.json({ ok: true, migrated: false });
  }

  const [guestUser] = await db.select().from(user).where(eq(user.id, guestId)).limit(1);
  if (!guestUser) {
    cookieStore.delete("guest_session");
    return NextResponse.json({ ok: true, migrated: false });
  }

  const guestMemberships = await db
    .select()
    .from(member)
    .where(eq(member.userId, guestId));

  if (action === "merge" && guestMemberships.length > 0) {
    // Transfer each guest org to the authenticated user
    for (const gm of guestMemberships) {
      await db
        .update(member)
        .set({ userId: session.user.id, role: "owner" })
        .where(
          and(eq(member.userId, guestId), eq(member.organizationId, gm.organizationId))
        );
    }
    // Delete guest user (its member rows are now owned by the real user)
    await db.delete(user).where(eq(user.id, guestId));
  } else {
    // Discard: leave guest data orphaned for admin cleanup
    await db.delete(user).where(eq(user.id, guestId));
  }

  cookieStore.delete("guest_session");
  return NextResponse.json({ ok: true, migrated: action === "merge" });
}