import { expect, test } from "vitest";
import { api } from "@/server/api";

const origin = "http://localhost:3000";
const json = { "content-type": "application/json", origin };
const call = (path: string, init: RequestInit = {}) => api.fetch(new Request(origin + path, init));

test("guest signs in, gets a workspace, creates and lists documents", async () => {
  const signIn = await call("/api/auth/sign-in/anonymous", {
    method: "POST",
    headers: json,
    body: "{}",
  });
  expect(signIn.status).toBe(200);
  const cookie = signIn.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");

  const created = await call("/api/documents", {
    method: "POST",
    headers: { ...json, cookie },
    body: JSON.stringify({ w: 1080, h: 1350, title: "Poster" }),
  });
  expect(created.status).toBe(201);

  const list = await (await call("/api/documents", { headers: { cookie } })).json();
  expect(list).toMatchObject({
    ok: true,
    documents: [{ title: "Poster", meta: { w: 1080, h: 1350 } }],
  });
});

test("rejects anonymous callers, bad bodies and cross-site form posts", async () => {
  expect((await call("/api/documents")).status).toBe(401);
  const signIn = await call("/api/auth/sign-in/anonymous", {
    method: "POST",
    headers: json,
    body: "{}",
  });
  const cookie = signIn.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  const bad = await call("/api/documents", {
    method: "POST",
    headers: { ...json, cookie },
    body: '{"w":-1}',
  });
  expect(bad.status).toBe(400);
  const csrf = await call("/api/documents", {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      origin: "https://evil.example",
      cookie,
    },
    body: "w=1",
  });
  expect(csrf.status).toBe(403);
});
