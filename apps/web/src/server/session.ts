import { schema } from "@arture/db";
import { eq } from "drizzle-orm";
import { createMiddleware } from "hono/factory";
import { server } from "./context";

export type Session = NonNullable<
  Awaited<ReturnType<Awaited<ReturnType<typeof server>>["auth"]["api"]["getSession"]>>
>;
export type SessionEnv = { Variables: { session: Session } };

export const requireSession = createMiddleware<SessionEnv>(async (c, next) => {
  const { auth } = await server();
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ ok: false as const, error: "sign in required" }, 401);
  c.set("session", session);
  await next();
});

// every user gets a personal workspace on first use; real workspaces come with the org ui
export async function personalWorkspace(session: Session) {
  const { db } = await server();
  const [member] = await db
    .select({ id: schema.member.organizationId })
    .from(schema.member)
    .where(eq(schema.member.userId, session.user.id))
    .limit(1);
  if (member) return member.id;
  const id = crypto.randomUUID();
  await db.transaction(async (tx) => {
    await tx.insert(schema.organization).values({
      id,
      name: "Personal",
      slug: `personal-${id.slice(0, 8)}`,
      createdAt: new Date(),
    });
    await tx.insert(schema.member).values({
      id: crypto.randomUUID(),
      organizationId: id,
      userId: session.user.id,
      role: "owner",
      createdAt: new Date(),
    });
  });
  return id;
}
