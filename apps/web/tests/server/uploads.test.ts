import { afterEach, expect, test, vi } from "vitest";
import { api } from "@/server/api";

const origin = "http://localhost:3000";
const json = { "content-type": "application/json", origin };
const call = (path: string, init: RequestInit = {}) => api.fetch(new Request(origin + path, init));
const post = (path: string, cookie: string, body: unknown) =>
  call(path, { method: "POST", headers: { ...json, cookie }, body: JSON.stringify(body) });

async function guest() {
  const r = await call("/api/auth/sign-in/anonymous", {
    method: "POST",
    headers: json,
    body: "{}",
  });
  return r.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
}

const meta = {
  sha256: "a".repeat(64),
  mime: "image/png",
  bytes: 1234,
  width: 40,
  height: 30,
  name: "logo.png",
};

afterEach(() => vi.unstubAllEnvs());

test("without cloudinary keys sign names them", async () => {
  vi.stubEnv("CLOUDINARY_CLOUD_NAME", "");
  vi.stubEnv("CLOUDINARY_API_KEY", "");
  vi.stubEnv("CLOUDINARY_API_SECRET", "");
  const r = await (await post("/api/uploads/sign", await guest(), meta)).json();
  expect(r).toMatchObject({
    ok: false,
    missing: ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"],
  });
});

test("sign, complete, then a repeat of the same file is already done", async () => {
  vi.stubEnv("CLOUDINARY_CLOUD_NAME", "demo");
  vi.stubEnv("CLOUDINARY_API_KEY", "k");
  vi.stubEnv("CLOUDINARY_API_SECRET", "s");
  const cookie = await guest();
  expect((await call("/api/uploads")).status).toBe(401);
  expect((await post("/api/uploads/sign", cookie, { ...meta, mime: "image/svg+xml" })).status).toBe(
    400,
  );

  const signed = await (await post("/api/uploads/sign", cookie, meta)).json();
  expect(signed).toMatchObject({ ok: true, done: false });
  expect(signed.fields.signature).toMatch(/^[0-9a-f]{40}$/);
  const id = signed.fields.public_id as string;
  expect(id).toMatch(new RegExp(`^arture/u/[\\w-]+/${meta.sha256}$`));

  const foreign = await post("/api/uploads/complete", cookie, {
    ...meta,
    url: `https://res.cloudinary.com/other/image/upload/v1/${id}.png`,
  });
  expect(foreign.status).toBe(400);
  const url = `https://res.cloudinary.com/demo/image/upload/v17/${id}.png`;
  const done = await (await post("/api/uploads/complete", cookie, { ...meta, url })).json();
  expect(done).toMatchObject({ ok: true, asset: { url, width: 40 } });
  await post("/api/uploads/complete", cookie, { ...meta, url });

  const again = await (await post("/api/uploads/sign", cookie, meta)).json();
  expect(again).toMatchObject({ ok: true, done: true, asset: { url } });
  const list = await (await call("/api/uploads", { headers: { cookie } })).json();
  expect(list.assets).toHaveLength(1);
  // another workspace does not see it and must upload its own copy
  const other = await (await post("/api/uploads/sign", await guest(), meta)).json();
  expect(other).toMatchObject({ ok: true, done: false });
});
