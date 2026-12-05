import { auth } from "@/lib/auth";
import { db } from "@/db";
import { user, member, organizationModel } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { headers, cookies } from "next/headers";
import { MODEL_REGISTRY } from "@/lib/model-registry";

export type CurrentSession = {
  type: "authenticated" | "guest";
  userId: string;
  organizationId: string;
  user: { id: string; name: string; email: string };
};

export async function getCurrentSession(): Promise<CurrentSession | null> {
  // 1. Prefer real authenticated session
  const session = await auth.api.getSession({ headers: await headers() });
  if (session?.user) {
    const [m] = await db
      .select()
      .from(member)
      .where(eq(member.userId, session.user.id))
      .limit(1);
    if (m) {
      return {
        type: "authenticated",
        userId: session.user.id,
        organizationId: m.organizationId,
        user: {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
        },
      };
    }
  }

  // 2. Fall back to guest cookie
  const guestId = (await cookies()).get("guest_session")?.value;
  if (guestId) {
    const [u] = await db.select().from(user).where(eq(user.id, guestId)).limit(1);
    if (u) {
      const [m] = await db.select().from(member).where(eq(member.userId, guestId)).limit(1);
      if (m) {
        return {
          type: "guest",
          userId: guestId,
          organizationId: m.organizationId,
          user: { id: u.id, name: u.name, email: u.email },
        };
      }
    }
  }

  return null;
}

export async function getEnabledModels(organizationId: string) {
  const rows = await db
    .select({ modelKey: organizationModel.modelKey, enabled: organizationModel.enabled })
    .from(organizationModel)
    .where(eq(organizationModel.organizationId, organizationId));

  const explicit = new Map(rows.map((r) => [r.modelKey, r.enabled]));

  return MODEL_REGISTRY.filter((m) => {
    if (m.alwaysOn) return true;
    const setting = explicit.get(m.key);
    return setting === undefined ? m.defaultEnabled : setting;
  });
}

export async function isModelEnabled(organizationId: string, modelKey: string) {
  const model = MODEL_REGISTRY.find((m) => m.key === modelKey);
  if (!model) return false;
  if (model.alwaysOn) return true;

  const [row] = await db
    .select({ enabled: organizationModel.enabled })
    .from(organizationModel)
    .where(and(
      eq(organizationModel.organizationId, organizationId),
      eq(organizationModel.modelKey, modelKey)
    ))
    .limit(1);

  return row ? row.enabled : model.defaultEnabled;
}