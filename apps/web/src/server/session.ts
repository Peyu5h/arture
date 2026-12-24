import { schema } from "@arture/db";
import { eq } from "drizzle-orm";
import { createMiddleware } from "hono/factory";
import { server } from "./context";

export type Session = NonNullable<
  Awaited<ReturnType<Awaited<ReturnType<typeof server>>["auth"]["api"]["getSession"]>>
>;
export type SessionEnv = { Variables: { session: Session } };

export const sessionOf = async (r: Request): Promise<Session | null> =>
  (await server()).auth.api.getSession({ headers: r.headers });

export const requireSession = createMiddleware<SessionEnv>(async (c, next) => {
  const session = await sessionOf(c.req.raw);
  if (!session) return c.json({ ok: false as const, error: "sign in required" }, 401);
  c.set("session", session);
  await next();
});

// every user gets a personal workspace on first use; real workspaces come with the org ui.
// its ids come from the user, so first requests that arrive together make the same one
export async function personalWorkspace(session: Session) {
  const { db } = await server();
  const [member] = await db
    .select({ id: schema.member.organizationId })
    .from(schema.member)
    .where(eq(schema.member.userId, session.user.id))
    .limit(1);
  if (member) return member.id;
  const userId = session.user.id;
  const id = `personal-${userId}`;
  const createdAt = new Date();
  await db
    .insert(schema.organization)
    .values({ id, name: "Personal", slug: id, createdAt })
    .onConflictDoNothing();
  await db
    .insert(schema.member)
    .values({ id, organizationId: id, userId, role: "owner", createdAt })
    .onConflictDoNothing();
  return id;
}
