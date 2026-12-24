const two = (n: number) => String(n).padStart(2, "0");

// 00:04:12 is minutes, seconds, frames; hours appear only when there are some
export function timecode(frame: number, fps: number) {
  const f = Math.max(0, Math.round(frame));
  const s = Math.floor(f / fps);
  const h = Math.floor(s / 3600);
  const body = `${two(Math.floor(s / 60) % 60)}:${two(s % 60)}:${two(f % fps)}`;
  return h ? `${h}:${body}` : body;
}

// a short length for tiles and rulers: 0:07, 12:30, 1:02:03
export function clock(seconds: number) {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor(s / 60) % 60;
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}
