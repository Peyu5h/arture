import { textOf } from "@arture/pdf";
import { bindClipboard } from "@/editor/clipboard";
import { on, typing } from "@/editor/on";
import { ready } from "@/lib/command";
import { matches, taken } from "@/lib/keys";
import { isImageFile } from "@/lib/store-file";
import { placePicture } from "./bring";
import { COMMANDS } from "./commands";
import type { PdfSession } from "./session";

// the pages list has its own keys while it has the focus
export const PAGES_LIST = "pdf-pages";
const inList = (t: EventTarget | null) => t instanceof Element && !!t.closest(`#${PAGES_LIST}`);

function copyWords(s: PdfSession, e: ClipboardEvent) {
  if (typing(e.target) || !s.picked.length) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  e.clipboardData?.setData("text/plain", textOf(s.picked));
}

function pastePictures(s: PdfSession, e: ClipboardEvent) {
  const files = [...(e.clipboardData?.files ?? [])].filter(isImageFile);
  if (typing(e.target) || !files.length || !s.page) return;
  e.preventDefault();
  // the canvas would send a copy to the uploads, and what is in a pdf stays here
  e.stopImmediatePropagation();
  void s.during("Adding", async () => {
    for (const f of files) await placePicture(s, f);
  });
}

export function bindKeys(s: PdfSession) {
  const down = (e: KeyboardEvent) => {
    if (e.defaultPrevented || taken(e.target, e.code)) return;
    if (e.key === "Escape" && (s.own || s.picked.length)) {
      e.preventDefault();
      s.pick([]);
      s.use("select");
      return;
    }
    if (inList(e.target) && (e.key === "Delete" || e.key === "Backspace")) return;
    // the canvas would draw a frame, which means nothing on a page of a file
    if (matches(e, "F")) return e.stopImmediatePropagation();
    const cmd = COMMANDS.find((c) => c.keys && matches(e, c.keys));
    if (!cmd) return;
    // the canvas knows some of these keys as well
    e.preventDefault();
    e.stopImmediatePropagation();
    if (ready(s, cmd)) cmd.run(s);
  };
  const early = { capture: true };
  const offs = [
    on(window, "keydown", down, early),
    on(window, "copy", (e) => copyWords(s, e), early),
    on(window, "paste", (e) => pastePictures(s, e), early),
    ...(s.vp ? [bindClipboard(s.vp, s.engine, () => s.page?.id ?? "")] : []),
  ];
  return () => {
    for (const off of offs) off();
  };
}
