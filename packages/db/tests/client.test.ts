import { eq } from "drizzle-orm";
import { expect, test } from "vitest";
import { createDb, schema } from "../src";

test("pglite migrates and stores a workspace document", async () => {
  const db = await createDb({
    url: "",
    dir: "",
    migrations: new URL("../drizzle", import.meta.url).pathname,
  });
  await db
    .insert(schema.organization)
    .values({ id: "ws1", name: "Studio", slug: "studio", createdAt: new Date() });
  await db
    .insert(schema.documents)
    .values({ id: "d1", workspaceId: "ws1", meta: { w: 1080, h: 1080 } });
  const rows = await db
    .select()
    .from(schema.documents)
    .where(eq(schema.documents.workspaceId, "ws1"));
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({
    kind: "design",
    title: "Untitled design",
    meta: { w: 1080, h: 1080 },
  });
}, 30_000); // pglite boot and migrate is slow on shared ci runners
