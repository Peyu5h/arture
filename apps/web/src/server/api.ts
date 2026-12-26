import { issueTicket } from "@arture/ai-client/ticket";
import { schema } from "@arture/db";
import { and, desc, eq, isNull } from "drizzle-orm";
import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";
import { agentHost } from "./agent";
import { clips } from "./clips";
import { server } from "./context";
import { images } from "./images";
import { library } from "./library";
import { photos } from "./photos";
import { personalWorkspace, requireSession, type SessionEnv, sessionOf } from "./session";
import { uploads } from "./uploads";

const NewDocument = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  w: z.number().int().min(1).max(20000),
  h: z.number().int().min(1).max(20000),
});

const documents = new Hono<SessionEnv>()
  .use(requireSession)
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

export const api = new Hono()
  .basePath("/api")
  .onError((e, c) => {
    if (e instanceof HTTPException) return e.getResponse();
    console.error(e);
    return c.json(
      { ok: false as const, error: "Something broke on our side. Try again soon." },
      500,
    );
  })
  .use(csrf())
  .get("/health", (c) => c.json({ ok: true as const }))
  .get("/config", (c) => c.json({ ok: true as const, agentHost: agentHost() }))
  // the agent worker spends model credit, so it only serves holders of a fresh signed ticket
  .get("/agent/ticket", async (c) => {
    const secret = process.env.WS_TICKET_SECRET;
    if (!secret) return c.json({ ok: false as const, error: "WS_TICKET_SECRET is not set" }, 503);
    // a guest who is not signed in yet is no error, and a 401 would land in the console
    const user = (await sessionOf(c.req.raw))?.user.id;
    return c.json({ ok: true as const, ticket: user ? await issueTicket(secret, user) : null });
  })
  .on(["GET", "POST"], "/auth/*", async (c) => (await server()).auth.handler(c.req.raw))
  .route("/documents", documents)
  .route("/images", images)
  .route("/library", library)
  .route("/photos", photos)
  .route("/clips", clips)
  .route("/uploads", uploads);

export type Api = typeof api;
