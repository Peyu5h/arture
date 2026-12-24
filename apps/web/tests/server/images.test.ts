import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { take } from "@/server/allowance";
import { api } from "@/server/api";
import { server } from "@/server/context";

const origin = "http://localhost:3000";
const post = (path: string, body: unknown, cookie = "") =>
  api.fetch(
    new Request(origin + path, {
      method: "POST",
      headers: { "content-type": "application/json", origin, cookie },
      body: JSON.stringify(body),
    }),
  );
async function guest() {
  const r = await post("/api/auth/sign-in/anonymous", {});
  return r.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
}
type Out = { ok: boolean; url?: string; error?: string };
const ask = async (cookie: string, body: object) => {
  const r = await post("/api/images/edit", body, cookie);
  return { status: r.status, ...((await r.json()) as Out) };
};
const BASE = "https://res.cloudinary.com/demo/image/upload";
const photo = `${BASE}/v17/arture/u/ws-1/abc.jpg`;
const sign = (path: string, secret = "s") =>
  createHash("sha1")
    .update(path + secret)
    .digest("base64url")
    .slice(0, 8);
const signed = (path: string, secret?: string) => `${BASE}/s--${sign(path, secret)}--/${path}`;

beforeEach(() => {
  vi.stubEnv("CLOUDINARY_CLOUD_NAME", "demo");
  vi.stubEnv("CLOUDINARY_API_KEY", "k");
  vi.stubEnv("CLOUDINARY_API_SECRET", "s");
});
afterEach(() => vi.unstubAllEnvs());

test("an edit needs a session and gives back a signed url at once", async () => {
  expect((await ask("", { url: photo, edit: "cutout" })).status).toBe(401);
  const cookie = await guest();
  const path = "c_limit,h_2000,w_2000/e_background_removal/v17/arture/u/ws-1/abc.webp";
  expect(await ask(cookie, { url: photo, edit: "cutout" })).toMatchObject({
    ok: true,
    url: signed(path),
  });
  const expand = await ask(cookie, { url: photo, edit: "expand", ratio: "16:9" });
  expect(expand.url).toContain("/ar_16:9,b_gen_fill,c_pad/");
  const erase = await ask(cookie, { url: photo, edit: "erase", what: " red cup " });
  expect(erase.url).toContain("/e_gen_remove:prompt_(red%20cup)/");
});

test("an edited photo can be edited again, with the cut-out always last", async () => {
  const cookie = await guest();
  const erased = await ask(cookie, { url: photo, edit: "erase", what: "red cup" });
  const cut = await ask(cookie, { url: erased.url, edit: "cutout" });
  const clean = await ask(cookie, { url: cut.url, edit: "enhance" });
  expect(decodeURIComponent(clean.url!)).toContain(
    "/c_limit,h_2000,w_2000/e_gen_remove:prompt_(red cup)/e_enhance/e_background_removal/v17/",
  );
  expect((await ask(cookie, { url: clean.url, edit: "cutout" })).error).toContain("already gone");
  expect((await ask(cookie, { url: clean.url, edit: "expand", ratio: "1:1" })).error).toContain(
    "no background left",
  );
});

test("only our own photos, and only edits we signed ourselves", async () => {
  const cookie = await guest();
  const path = "e_gen_background_replace/v17/arture/u/ws-1/abc.webp";
  for (const url of [
    "https://evil.example/x.jpg",
    photo.replace("demo", "other"),
    photo.replace("arture/", "samples/"),
    photo.replace("/upload/", "/fetch/"),
    `${BASE}/${path}`,
    signed(path, "guess"),
    signed(path).replace("e_gen", "e_ben"),
    `${photo}?x=%`,
  ])
    expect(await ask(cookie, { url, edit: "enhance" }), url).toMatchObject({ status: 400 });
});

test("words cannot reach past the prompt, or ask for a change to a person", async () => {
  const cookie = await guest();
  const erase = (what: string) => ask(cookie, { url: photo, edit: "erase", what });
  for (const what of ["", "cup)/e_upscale", "a,b", "cup:", "x".repeat(61), "bouée"])
    expect(await erase(what), what).toMatchObject({ status: 400 });
  for (const what of [
    "her dress",
    "the man s face",
    "Tattoos",
    "wrinkles",
    "t shirt",
    "bikini",
    "what she is wearing",
    "her top",
  ])
    expect((await erase(what)).error, what).toContain("person's face, body or clothes");
  for (const what of ["glasses", "lamp behind the bottle", "headphones"])
    expect((await erase(what)).ok, what).toBe(true);
});

test("each person has a share of the day, so one cannot use up the plan", async () => {
  const cookie = await guest();
  const results: number[] = [];
  // 100 a time out of 1500
  for (let i = 0; i < 16; i++)
    results.push((await ask(cookie, { url: photo, edit: "enhance" })).status);
  expect(results.filter((s) => s === 200)).toHaveLength(15);
  expect(results.at(-1)).toBe(429);
  expect((await ask(await guest(), { url: photo, edit: "erase", what: "cup" })).ok).toBe(true);
});

test("the last of an allowance goes to one taker only", async () => {
  const all = await Promise.all([60, 60, 40, 40].map((n) => take("t", "x", n, 100)));
  expect(all).toEqual([true, false, true, false]);
});

test("a server without cloudinary says so", async () => {
  vi.stubEnv("CLOUDINARY_API_SECRET", "");
  expect(await ask(await guest(), { url: photo, edit: "cutout" })).toMatchObject({
    status: 503,
    ok: false,
  });
});

test("a fault of ours is said as one, in a form the editor can read", async () => {
  const cookie = await guest();
  const { db } = await server();
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  await db.execute(sql`alter table used_allowance rename to away`);
  const r = await ask(cookie, { url: photo, edit: "cutout" });
  await db.execute(sql`alter table away rename to used_allowance`);
  expect(r).toMatchObject({ status: 500, ok: false, error: expect.stringMatching(/our side/) });
  expect(log).toHaveBeenCalledOnce();
  log.mockRestore();
});
