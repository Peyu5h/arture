import { schema } from "@arture/db";
import { and, desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { CLOUDINARY_KEYS, cloudinary, signUpload } from "./cloudinary";
import { server } from "./context";
import { personalWorkspace, requireSession, type SessionEnv } from "./session";
import { UploadMeta } from "./uploads-schema";

// workspace in the public id so one workspace can never claim another's file by hash
const publicId = (workspaceId: string, sha: string) => `arture/u/${workspaceId}/${sha}`;
const re = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toJson = (row: typeof schema.assets.$inferSelect) => ({
  ...row,
  createdAt: row.createdAt.toISOString(),
});

async function existing(workspaceId: string, sha256: string) {
  const { db } = await server();
  const [row] = await db
    .select()
    .from(schema.assets)
    .where(and(eq(schema.assets.workspaceId, workspaceId), eq(schema.assets.sha256, sha256)));
  return row;
}

export const uploads = new Hono<SessionEnv>()
  .use(requireSession)
  .get("/", async (c) => {
    const { db } = await server();
    const workspaceId = await personalWorkspace(c.get("session"));
    const rows = await db
      .select()
      .from(schema.assets)
      .where(eq(schema.assets.workspaceId, workspaceId))
      .orderBy(desc(schema.assets.createdAt))
      .limit(200);
    return c.json({ ok: true as const, assets: rows.map(toJson) });
  })
  // the browser uploads straight to cloudinary with these fields; the file never passes through us
  .post("/sign", async (c) => {
    const body = UploadMeta.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ ok: false as const, error: body.error.message }, 400);
    const workspaceId = await personalWorkspace(c.get("session"));
    const row = await existing(workspaceId, body.data.sha256);
    if (row) return c.json({ ok: true as const, done: true as const, asset: toJson(row) });
    const cfg = cloudinary();
    if (!cfg)
      return c.json({
        ok: false as const,
        error: "cloudinary not configured",
        missing: CLOUDINARY_KEYS.filter((k) => !process.env[k]),
      });
    const signed = {
      overwrite: "false",
      public_id: publicId(workspaceId, body.data.sha256),
      timestamp: String(Math.floor(Date.now() / 1000)),
    };
    return c.json({
      ok: true as const,
      done: false as const,
      url: `https://api.cloudinary.com/v1_1/${cfg.cloud}/image/upload`,
      fields: { ...signed, api_key: cfg.key, signature: signUpload(signed, cfg.secret) },
    });
  })
  .post("/complete", async (c) => {
    const body = UploadMeta.extend({ url: z.string() }).safeParse(
      await c.req.json().catch(() => null),
    );
    if (!body.success) return c.json({ ok: false as const, error: body.error.message }, 400);
    const cfg = cloudinary();
    if (!cfg) return c.json({ ok: false as const, error: "cloudinary not configured" });
    const session = c.get("session");
    const workspaceId = await personalWorkspace(session);
    const { url, ...meta } = body.data;
    const id = re(publicId(workspaceId, meta.sha256));
    const ours = new RegExp(
      `^https://res\\.cloudinary\\.com/${re(cfg.cloud)}/image/upload/(v\\d+/)?${id}\\.\\w+$`,
    );
    if (!ours.test(url)) return c.json({ ok: false as const, error: "not our upload" }, 400);
    const { db } = await server();
    await db
      .insert(schema.assets)
      .values({ id: crypto.randomUUID(), workspaceId, url, ...meta, createdBy: session.user.id })
      .onConflictDoNothing();
    const row = await existing(workspaceId, meta.sha256);
    return c.json({ ok: true as const, asset: toJson(row!) });
  });
