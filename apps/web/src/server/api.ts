import { schema } from "@arture/db";
import { and, desc, eq, isNull } from "drizzle-orm";
import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { z } from "zod";
import { server } from "./context";
import { photos } from "./photos";

type Session = NonNullable<
  Awaited<ReturnType<Awaited<ReturnType<typeof server>>["auth"]["api"]["getSession"]>>
>;
type Env = { Variables: { session: Session } };

const NewDocument = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  w: z.number().int().min(1).max(20000),
  h: z.number().int().min(1).max(20000),
});

const documents = new Hono<Env>()
  .use(async (c, next) => {
    const { auth } = await server();
    const session = await auth.api.getSession({ headers: c.req.raw.headers });
    if (!session) return c.json({ ok: false as const, error: "sign in required" }, 401);
    c.set("session", session);
    await next();
  })
  .get("/", async (c) => {
    const { db } = await server();
    const workspaceId = await personalWorkspace(c.get("session"));
    const rows = await db
      .select()
      .from(schema.documents)
      .where(and(eq(schema.documents.workspaceId, workspaceId), isNull(schema.documents.trashedAt)))
      .orderBy(desc(schema.documents.updatedAt));
    return c.json({ ok: true as const, documents: rows });
  })
  .post("/", async (c) => {
    const body = NewDocument.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ ok: false as const, error: body.error.message }, 400);
    const { db } = await server();
    const session = c.get("session");
    const workspaceId = await personalWorkspace(session);
    const [doc] = await db
      .insert(schema.documents)
      .values({
        id: crypto.randomUUID(),
        workspaceId,
        title: body.data.title,
        meta: { w: body.data.w, h: body.data.h },
        createdBy: session.user.id,
      })
      .returning();
    return c.json({ ok: true as const, document: doc! }, 201);
  });

// every user gets a personal workspace on first use; real workspaces come with the org ui
async function personalWorkspace(session: Session) {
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

export const api = new Hono()
  .basePath("/api")
  .use(csrf())
  .get("/health", (c) => c.json({ ok: true as const }))
  .on(["GET", "POST"], "/auth/*", async (c) => (await server()).auth.handler(c.req.raw))
  .route("/documents", documents)
  .route("/photos", photos);

export type Api = typeof api;
