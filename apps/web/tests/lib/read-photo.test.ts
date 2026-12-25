import { expect, test } from "vitest";
import { pickPhotos, readPhoto } from "@/lib/read-photo";

// a 64 by 48 picture of one colour, with a checked busy part
const picture = (rgb: number[], busy: (x: number, y: number) => boolean) => {
  const data = Array.from({ length: 64 * 48 }, (_, i) => {
    const [x, y] = [i % 64, Math.floor(i / 64)];
    return busy(x, y) && (x + y) % 2 ? [255, 255, 255, 255] : [...rgb, 255];
  }).flat();
  return { data, width: 64, height: 48 };
};

test("names the calm side and the words that show on it", () => {
  const night = readPhoto(picture([10, 14, 60], (x) => x > 32));
  expect(night).toMatchObject({ room: { side: "left", words: "light" } });
  expect(night.colours).toContain("navy");
  const pale = readPhoto(picture([238, 238, 236], (_, y) => y > 24));
  expect(pale.room).toEqual({ side: "top", words: "dark" });
  expect(readPhoto(picture([0, 0, 0], () => true)).room).toBeUndefined();
});

const top = { side: "top", words: "dark" } as const;
const photo = (author: string, more = {}) => ({
  author,
  w: 4000,
  h: 3000,
  read: { colours: ["grey" as const] },
  ...more,
});
const names = (list: { author: string }[]) => list.map((p) => p.author).join("");

test("puts room for words, the shape and the colour asked for first", () => {
  const roomy = photo("r", { read: { colours: ["blue"], room: top } });
  const list = [photo("a"), photo("b"), photo("c"), roomy, photo("t", { w: 3000, h: 4000 })];
  expect(names(pickPhotos(list, { query: "sky with space for text" }, 2))).toBe("ra");
  expect(names(pickPhotos(list, { query: "blue sky" }, 1))).toBe("r");
  expect(names(pickPhotos(list, { query: "sky", shape: "tall" }, 1))).toBe("t");
});

test("does not show one shoot over and over", () => {
  const list = [photo("a"), photo("a"), photo("a"), photo("b"), photo("c")];
  expect(names(pickPhotos(list, { query: "sky" }, 3))).toBe("abc");
});
