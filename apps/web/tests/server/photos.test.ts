import { afterEach, expect, test, vi } from "vitest";
import { api } from "@/server/api";
import { photos } from "@/server/photos";

const pexels = {
  photos: [1, 2].map((id) => ({
    id,
    width: 4000,
    height: 3000,
    alt: "a lake",
    avg_color: "#335577",
    photographer: "Ana",
    photographer_url: "https://www.pexels.com/@ana",
    src: {
      medium: `https://images.pexels.com/${id}m.jpg`,
      large2x: `https://images.pexels.com/${id}.jpg`,
    },
  })),
};
const pixabay = {
  hits: [
    {
      id: 9,
      imageWidth: 10,
      imageHeight: 10,
      tags: "lake",
      user: "bo",
      user_id: 3,
      webformatURL: "https://pixabay.com/get/9w.jpg",
      largeImageURL: "https://pixabay.com/get/9.jpg",
    },
  ],
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test("search merges providers, interleaves them and survives one failing", async () => {
  vi.stubEnv("PEXELS_API_KEY", "k");
  vi.stubEnv("PIXABAY_API_KEY", "k");
  vi.stubEnv("UNSPLASH_ACCESS_KEY", "k");
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url.includes("unsplash")) return new Response("nope", { status: 403 });
      return Response.json(url.includes("pexels") ? pexels : pixabay);
    }),
  );
  const r = await photos.request("/?q=lake");
  expect(r.headers.get("cache-control")).toContain("s-maxage");
  const body = (await r.json()) as { photos: { provider: string; id: string }[]; errors: string[] };
  expect(body.photos.map((p) => `${p.provider}:${p.id}`)).toEqual([
    "pexels:1",
    "pixabay:9",
    "pexels:2",
  ]);
  expect(body.errors).toEqual(["unsplash"]);
});

test("an empty search asks for a theme, and a shape is asked in each source's words", async () => {
  vi.stubEnv("PEXELS_API_KEY", "k");
  vi.stubEnv("PIXABAY_API_KEY", "k");
  vi.stubEnv("UNSPLASH_ACCESS_KEY", "k");
  const fetch = vi.fn(async (url: string) =>
    Response.json(
      url.includes("unsplash") ? { results: [] } : url.includes("pexels") ? pexels : pixabay,
    ),
  );
  vi.stubGlobal("fetch", fetch);
  await photos.request("/?shape=tall");
  const urls = fetch.mock.calls.map(([url]) => new URL(url));
  expect(urls.map((u) => u.searchParams.get("orientation"))).toEqual([
    "portrait",
    "portrait",
    "vertical",
  ]);
  const themes = urls.map((u) => u.searchParams.get("query") ?? u.searchParams.get("q"));
  expect(new Set(themes).size).toBe(3);
  expect(themes.every((t) => t && t.length > 5)).toBe(true);
});

test("with no keys it names the missing ones and is not cached", async () => {
  for (const k of [
    "PEXELS_API_KEY",
    "PIXABAY_API_KEY",
    "UNSPLASH_ACCESS_KEY",
    "NEXT_PUBLIC_UNSPLASH_CLIENT_ID",
  ])
    vi.stubEnv(k, "");
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const r = await photos.request("/?q=lake");
  const body = (await r.json()) as { photos: unknown[]; missing: { keys: string[] }[] };
  expect(body.photos).toEqual([]);
  expect(body.missing.map((m) => m.keys[0])).toEqual([
    "UNSPLASH_ACCESS_KEY",
    "PEXELS_API_KEY",
    "PIXABAY_API_KEY",
  ]);
  expect(r.headers.get("cache-control")).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
});

const origin = "http://localhost:3000";
const call = (path: string, body: unknown, cookie = "") =>
  api.fetch(
    new Request(origin + path, {
      method: "POST",
      headers: { "content-type": "application/json", origin, cookie },
      body: JSON.stringify(body),
    }),
  );
async function guest() {
  const r = await call("/api/auth/sign-in/anonymous", {});
  return r.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
}
const photo = { provider: "pexels", id: "1", url: "https://images.pexels.com/1.jpg" };

test("place needs a session", async () => {
  expect((await call("/api/photos/place", photo)).status).toBe(401);
});

test("place refuses urls we did not search for and foreign tracking urls", async () => {
  const cookie = await guest();
  expect(
    (await call("/api/photos/place", { ...photo, url: "https://evil.example/x.jpg" }, cookie))
      .status,
  ).toBe(400);
  const track = { ...photo, provider: "unsplash", track: "https://evil.example/steal" };
  expect((await call("/api/photos/place", track, cookie)).status).toBe(400);
});

test("place falls back to the provider url when cloudinary is not configured", async () => {
  vi.stubEnv("CLOUDINARY_CLOUD_NAME", "");
  const cookie = await guest();
  const r = await call("/api/photos/place", photo, cookie);
  expect(await r.json()).toMatchObject({ ok: true, url: photo.url });
});
