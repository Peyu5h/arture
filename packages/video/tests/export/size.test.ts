import { describe, expect, it } from "vitest";
import { exportSize, videoBitrate } from "../../src/export";
import { layersAt } from "../../src/render/compose";
import { project } from "../model/fixture";

describe("export size", () => {
  it("puts the chosen size on the short side and keeps sides even", () => {
    expect(exportSize({ w: 1920, h: 1080 }, 720)).toEqual({ w: 1280, h: 720 });
    expect(exportSize({ w: 1080, h: 1920 }, 1080)).toEqual({ w: 1080, h: 1920 });
    expect(exportSize({ w: 1080, h: 1350 }, 720)).toEqual({ w: 720, h: 900 });
    expect(exportSize({ w: 853, h: 480 }, 720)).toEqual({ w: 1280, h: 720 });
  });

  it("asks for about 10 Mbit/s at 1080p", () => {
    expect(videoBitrate({ w: 1920, h: 1080 }, 30) / 1e6).toBeCloseTo(9.95, 1);
  });
});

it("stacks what is on show back to front and skips hidden tracks", () => {
  const { tl, run, add } = project();
  const v = add({ dur: 60 });
  const t = add({ type: "text", start: 30, dur: 60, props: { text: "Hi" } });
  const at = (f: number) => layersAt(tl.store.cut(), f).map((l) => l.clip.id);
  expect(at(0)).toEqual([v]);
  expect(at(30)).toEqual([v, t]);
  expect(at(60)).toEqual([t]);
  expect(at(90)).toEqual([]);
  run({ op: "track", id: "video-1", props: { hidden: true } });
  expect(at(30)).toEqual([t]);
});
