import { afterEach, expect, test, vi } from "vitest";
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
  expect(body.errors[0]).toContain("403");
});

test("place refuses urls we did not search for", async () => {
  const r = await photos.request("/place", {
    method: "POST",
    body: JSON.stringify({ provider: "pexels", id: "1", url: "https://evil.example/x.jpg" }),
  });
  expect(r.status).toBe(400);
});

test("place falls back to the provider url when cloudinary is not configured", async () => {
  vi.stubEnv("CLOUDINARY_CLOUD_NAME", "");
  const url = "https://images.pexels.com/1.jpg";
  const r = await photos.request("/place", {
    method: "POST",
    body: JSON.stringify({ provider: "pexels", id: "1", url }),
  });
  expect(await r.json()).toMatchObject({ ok: true, url });
});
