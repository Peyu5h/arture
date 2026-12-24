import { expect, test } from "vitest";
import { clean, merge } from "@/server/photo-rank";
import type { Photo } from "@/server/photos-schema";

const photo = (provider: Photo["provider"], id: string, alt: string, more = {}): Photo => ({
  provider,
  id,
  alt,
  w: 4000 + Number(id),
  h: 3000,
  thumb: "https://example.com/t.jpg",
  full: "https://example.com/f.jpg",
  author: `${provider} ${id}`,
  authorUrl: "https://example.com",
  ...more,
});
const ids = (list: Photo[]) => list.map((p) => p.id);

test("asks for the subject, not for a photo of it", () => {
  expect(clean("A photo of the coffee beans ")).toBe("coffee beans");
  expect(clean("Stock images with sailing boats")).toBe("sailing boats");
  expect(clean("photo studio")).toBe("photo studio");
});

test("photos that name the search move up, photos of words move down", () => {
  const list = [
    photo("pexels", "1", "A wooden table"),
    photo("pexels", "2", "The text 'run' on a wall"),
    photo("pexels", "3", "A runner in new shoes on a road"),
    photo("pexels", "4", "Pair of running shoes"),
  ];
  expect(ids(merge("running shoes", [list]))).toEqual(["4", "3", "1", "2"]);
  expect(ids(merge("", [list.toSpliced(1, 1)]))).toEqual(["1", "3", "4"]);
});

test("a photo on two sources shows once", () => {
  const same = { author: "Ana Lima", w: 5000, h: 3000 };
  const out = merge("lake", [
    [photo("unsplash", "1", "a lake", same), photo("unsplash", "2", "a lake", same)],
    [photo("pexels", "3", "Still lake at dawn", { ...same, author: "ana lima" })],
  ]);
  expect(ids(out)).toEqual(["1", "2"]);
});
