import { check, inSeconds, LookAt, SHEET, secs } from "@arture/ai-client/video";
import { type Clip, isVisual, type Timeline } from "@arture/video";
import { Scene } from "@arture/video/media";
import type { Session } from "../session";
import { hostOf, soon } from "./host";

// the long side of one frame on the sheet, and the strip its time stands in
const [CELL, NOTE] = [320, 22];
const FEWEST = 6;

// when a clip shows what it is: words with their entrance over
const calm = (c: Clip) => {
  const come = c.type === "text" && c.enter ? c.enter.dur : 0;
  const go = c.type === "text" && c.exit ? c.exit.dur : 0;
  return c.start + Math.round((come + c.dur - go) / 2);
};
// what an edit of a few clips is judged by: one alone at both ends too, as the shot moves under it
export function momentsOf(clips: readonly Clip[]) {
  const at = clips.flatMap((c) => {
    const mid = calm(c);
    const off = clips.length < 3 ? Math.round((mid - c.start) * 0.6) : 0;
    return off ? [mid - off, mid, mid + off] : [mid];
  });
  return [...new Set(at)].sort((a, b) => a - b).slice(0, SHEET);
}

// a moment of every picture and every text with its words all there, else evenly spread
export function moments(tl: Timeline) {
  const { end, project } = tl.store;
  const shown = [...tl.store.allClips()].filter(isVisual);
  const near = project.fps / 4;
  const own = [...new Set(shown.map(calm))]
    .sort((a, b) => a - b)
    .filter((f, i, all) => !i || f - all[i - 1]! >= near);
  if (own.length > SHEET)
    return Array.from({ length: SHEET }, (_, i) => own[Math.floor((i * own.length) / SHEET)]!);
  for (let i = 0; own.length < FEWEST && i < FEWEST; i++) {
    const f = Math.floor(((i + 0.5) * end) / FEWEST);
    if (own.every((x) => Math.abs(x - f) >= near)) own.push(f);
  }
  return own.sort((a, b) => a - b);
}

// frames as the player shows them, on one sheet with their times
export async function sheetOf(session: Session, at: readonly number[]) {
  const cut = session.tl.store.cut();
  const { fps, w, h } = cut.project;
  await soon(session.fonts(), 8000);
  const k = CELL / Math.max(w, h);
  const [cw, ch] = [Math.round(w * k), Math.round(h * k)];
  const columns = Math.min(at.length, w > h ? 3 : w === h ? 4 : 6);
  const sheet = document.createElement("canvas");
  sheet.width = columns * (cw + 4) - 4;
  sheet.height = Math.ceil(at.length / columns) * (ch + NOTE);
  const pen = sheet.getContext("2d")!;
  const cell = document.createElement("canvas");
  [cell.width, cell.height] = [cw, ch];
  const one = cell.getContext("2d")!;
  pen.fillStyle = "#fff";
  pen.fillRect(0, 0, sheet.width, sheet.height);
  pen.fillStyle = "#000";
  pen.font = "13px sans-serif";

  const scene = new Scene(session.pool);
  const unread = new Set<string>();
  try {
    for (const [i, frame] of at.entries()) {
      const failed = await soon(scene.ready(cut, frame), 10_000);
      if (failed) unread.add(failed);
      scene.draw(one, cut, frame);
      const [x, y] = [(i % columns) * (cw + 4), Math.floor(i / columns) * (ch + NOTE)];
      pen.fillText(`${secs(frame, fps)} s`, x + 2, y + 15);
      pen.drawImage(cell, x, y + NOTE);
    }
  } finally {
    scene.close();
  }
  return {
    at: at.map((f) => secs(f, fps)),
    unread: [...unread].map((m) => inSeconds(m, fps)),
    image: sheet.toDataURL("image/jpeg", 0.8),
  };
}

export async function look(session: Session, input: unknown, known: ReadonlySet<string>) {
  const asked = LookAt.safeParse(input);
  if (!asked.success) return { ok: false as const, error: asked.error.message };
  const { tl } = session;
  const { end, project } = tl.store;
  if (!end) return { ok: false as const, error: "the timeline is empty" };
  const said = asked.data.at?.map((s) => Math.min(end - 1, Math.round(s * project.fps)));
  const { unread, ...sheet } = await sheetOf(
    session,
    said?.length ? [...new Set(said)] : moments(tl),
  );
  const issues = check(tl, hostOf(session))
    .filter((i) => !known.has(i.key))
    .map((i) => i.message);
  return { ok: true as const, ...sheet, issues: [...issues, ...unread] };
}
