// the document counts frames; the model works in seconds, as people say them
const TIMES = new Set(["start", "dur", "at", "to", "from", "by", "in", "fadeIn", "fadeOut"]);
export const isTime = (key: string) => TIMES.has(key);

// every time in an op, whatever the op, so a new one needs nothing here
export function toFrames(v: unknown, fps: number, key = ""): unknown {
  if (typeof v === "number") {
    if (!isTime(key)) return v;
    const f = Math.round(v * fps);
    return f === 0 && v > 0 && key === "dur" ? 1 : f;
  }
  if (Array.isArray(v)) return v.map((x) => toFrames(x, fps));
  if (!v || typeof v !== "object") return v;
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, toFrames(x, fps, k)]));
}

export const secs = (frames: number, fps: number) => Math.round((frames / fps) * 100) / 100;

export function inSecondsDeep(v: unknown, fps: number, key = ""): unknown {
  if (typeof v === "number") return isTime(key) ? secs(v, fps) : Math.round(v * 1000) / 1000;
  if (Array.isArray(v)) return v.map((x) => inSecondsDeep(x, fps));
  if (!v || typeof v !== "object") return v;
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, inSecondsDeep(x, fps, k)]));
}

// an error of the document, which speaks of frames, in the model's words
export const inSeconds = (message: string, fps: number) => {
  const s = (n: string) => `${secs(Number(n), fps)} s`;
  return message
    .replace(/\bframes? (\d+)(?: to (\d+))?/g, (_, a, b) => (b ? `${s(a)} to ${s(b)}` : s(a)))
    .replace(/\((\d+) to (\d+)\)/g, (_, a, b) => `(${s(a)} to ${s(b)})`)
    .replace(/(\d+) frames\b/g, (_, a) => s(a))
    .replace(
      /\b(asks for|at most, not|line at|lines start at) (\d+)/g,
      (_, a, b) => `${a} ${s(b)}`,
    );
};

// the same for what the schema says about itself; a lone "frame" is the picture's
export const spoken = (text: string) =>
  text.replace(/\bframes\b/g, "seconds").replace(/\b(first|timeline) frame\b/g, "$1 moment");
