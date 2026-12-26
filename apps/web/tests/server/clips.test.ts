import { afterEach, expect, it, vi } from "vitest";
import { fileFor } from "@/lib/stock-clips";
import { clips } from "@/server/clips";
import { Clips } from "@/server/clips-schema";

vi.mock("@/server/session", () => ({ sessionOf: async () => null }));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const mp4 = (width: number, height: number) => ({
  file_type: "video/mp4",
  width,
  height,
  link: `https://videos.pexels.com/${width}.mp4`,
});
const pexels = {
  videos: [
    {
      id: 7,
      width: 3840,
      height: 2160,
      duration: 12,
      url: "https://www.pexels.com/video/waves-on-a-beach-7/",
      image: "https://images.pexels.com/7.jpg",
      user: { name: "Ana", url: "https://www.pexels.com/@ana" },
      video_files: [mp4(3840, 2160), mp4(640, 360), mp4(1920, 1080)],
    },
  ],
};
const size = (width: number, height: number) => ({
  url: `https://cdn.pixabay.com/${width}.mp4`,
  width,
  height,
  thumbnail: `https://cdn.pixabay.com/${width}.jpg`,
});
const pixabay = {
  hits: [
    { id: 1, w: 1920, h: 1080 },
    { id: 2, w: 1080, h: 1920 },
  ].map(({ id, w, h }) => ({
    id,
    pageURL: `https://pixabay.com/videos/id-${id}/`,
    tags: "sea",
    duration: 9,
    user: "bo",
    user_id: 3,
    videos: { large: size(w, h), tiny: size(w / 3, h / 3) },
  })),
};

it("brings both sources into one shape, with who made it and the sizes there are", async () => {
  vi.stubEnv("PEXELS_API_KEY", "k");
  vi.stubEnv("PIXABAY_API_KEY", "k");
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => Response.json(url.includes("pexels") ? pexels : pixabay)),
  );
  const r = await clips.request("/?q=sea&shape=wide");
  expect(r.headers.get("cache-control")).toContain("s-maxage=86400");
  const body = Clips.parse(await r.json());
  expect(body.clips.map((c) => `${c.provider}:${c.id}`).sort()).toEqual(["pexels:7", "pixabay:1"]);
  const [a] = body.clips.filter((c) => c.provider === "pexels");
  expect(a).toMatchObject({ alt: "waves on a beach", author: "Ana", seconds: 12 });
  expect(a!.preview).toBe("https://videos.pexels.com/640.mp4");
});

it("says which keys are missing and passes on only stock files, to people with a session", async () => {
  vi.stubEnv("PEXELS_API_KEY", "");
  vi.stubEnv("PIXABAY_API_KEY", "");
  const body = Clips.parse(await (await clips.request("/?q=sea")).json());
  expect(body.missing).toEqual(["PEXELS_API_KEY", "PIXABAY_API_KEY"]);
  expect((await clips.request("/file?url=https://videos.pexels.com/1.mp4")).status).toBe(401);
});

it("picks the file that suits the frame", () => {
  const files = [
    [640, 360],
    [1280, 720],
    [1920, 1080],
    [3840, 2160],
  ].map(([w, h]) => ({ w: w!, h: h!, url: `https://x.test/${w}` }));
  const pick = (w: number, h: number) => fileFor(files, { w, h }).w;
  expect(pick(1920, 1080)).toBe(1920);
  expect(pick(1280, 720)).toBe(1280);
  // it would take the largest to fill this one, which is too much
  expect(pick(1080, 1920)).toBe(1920);
  expect(pick(3840, 2160)).toBe(3840);
});
