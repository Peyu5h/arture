import { describe, expect, it } from "vitest";
import { type Frame, FrameReader, type FrameSource, openFrames } from "../../src/media/frames";

// 30 fps, a key frame every `gop` frames, each frame a tick away like a real decoder
function clip(seconds: number, gop: number) {
  const log = { seeks: [] as number[], decoded: 0 };
  const count = seconds * 30;
  const source: FrameSource<Frame & { n: number }> = {
    async *samples(from) {
      log.seeks.push(from);
      for (let n = Math.min(count - 1, Math.floor(from * 30 + 1e-3)); n < count; n++) {
        await new Promise((r) => setTimeout(r));
        log.decoded++;
        yield { n, timestamp: n / 30, close() {} };
      }
    },
    keyBefore: async (t) => (Math.floor(Math.min(count - 1, t * 30 + 1e-3) / gop) * gop) / 30,
  };
  return { source, log };
}

describe("FrameReader", () => {
  it("walks forward without seeking again and holds two frames at most", async () => {
    const { source, log } = clip(4, 30);
    const r = new FrameReader(source);
    const base = openFrames();
    for (let n = 0; n < 100; n++) {
      expect((await r.at(n / 30))?.n).toBe(n);
      expect(openFrames() - base).toBeLessThanOrEqual(2);
    }
    expect(log.seeks).toEqual([0]);
    r.close();
    expect(openFrames()).toBe(base);
  });

  it("goes back, and jumps ahead only past a key frame", async () => {
    const { source, log } = clip(20, 150);
    const r = new FrameReader(source);
    await r.at(1);
    await r.at(3);
    expect(log.seeks).toEqual([1]);
    expect((await r.at(12))?.n).toBe(360);
    expect(log.seeks).toEqual([1, 12]);
    expect((await r.at(2))?.n).toBe(60);
    expect(log.seeks).toEqual([1, 12, 2]);
    r.close();
  });

  it("steps back to a frame it has just walked past", async () => {
    const { source } = clip(4, 30);
    const r = new FrameReader(source);
    await r.at(0);
    expect((await r.at(0.7))?.n).toBe(21);
    expect((await r.at(20.5 / 30))?.n).toBe(20);
    expect(r.peek(20.5 / 30)?.n).toBe(20);
    r.close();
  });

  it("settles on the newest request while scrubbing", async () => {
    const { source } = clip(20, 30);
    const r = new FrameReader(source);
    void r.at(1);
    void r.at(9);
    void r.at(4);
    expect((await r.at(6))?.n).toBe(180);
    expect(r.ready(6)).toBe(true);
    r.close();
  });

  it("stays on the last frame past the end and on the first before it", async () => {
    const { source, log } = clip(1, 30);
    const r = new FrameReader(source);
    await r.at(0.5);
    expect((await r.at(5))?.n).toBe(29);
    expect((await r.at(6))?.n).toBe(29);
    expect(log.seeks).toHaveLength(1);
    r.close();

    const late = new FrameReader({
      async *samples() {
        yield { timestamp: 0.2, close() {} };
      },
      keyBefore: async () => null,
    });
    expect((await late.at(0))?.timestamp).toBe(0.2);
    expect((await late.at(0.1))?.timestamp).toBe(0.2);
    late.close();
  });

  it("releases a frame that arrives after it was closed", async () => {
    const { source } = clip(4, 30);
    const base = openFrames();
    const r = new FrameReader(source);
    void r.at(1);
    r.close();
    await new Promise((d) => setTimeout(d, 20));
    expect(openFrames()).toBe(base);
  });

  it("does not start decoding again when closed while it looks for a key frame", async () => {
    const { source, log } = clip(20, 30);
    const r = new FrameReader(source);
    await r.at(1);
    void r.at(12);
    r.close();
    await new Promise((d) => setTimeout(d, 20));
    expect(log.seeks).toEqual([1]);
  });

  it("reports a decoder failure instead of retrying forever", async () => {
    let calls = 0;
    const r = new FrameReader({
      // biome-ignore lint/correctness/useYield: fails before the first frame
      async *samples() {
        calls++;
        throw new Error("decode");
      },
      keyBefore: async () => null,
    });
    expect(await r.at(0)).toBeNull();
    expect(await r.at(1)).toBeNull();
    expect(calls).toBe(1);
    expect(r.error).toBeInstanceOf(Error);
  });
});
