import { toast } from "@arture/ui";

// who asked for the show: the header, the palette and the shortcut ask, the stage answers
let from: string | null = null;
let heldUntil = 0;
const listeners = new Set<() => void>();
const set = (at: string | null) => {
  from = at;
  for (const l of listeners) l();
};

export const canFull = () => !!document.fullscreenEnabled;
export const goFull = () =>
  void document.documentElement.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {});

// leaving full screen ends the show, unless we did it
export const heldFull = () => Date.now() < heldUntil;
const hold = () => {
  heldUntil = Date.now() + 1500;
};
export function leaveFull() {
  hold();
  if (document.fullscreenElement) void document.exitFullscreen();
}

export const showing = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  get: () => from,
  // full screen has to be asked for in the click itself, before the stage's code is here
  start(at: string, full = true) {
    if (full) goFull();
    set(at);
  },
  stop() {
    leaveFull();
    set(null);
  },
};

// browsers take a page out of full screen when it opens a window
export function openPresenter(docId: string, at: string) {
  hold();
  const name = `arture-present-${docId}`;
  const w = window.open(`/app/present/${docId}#${at}`, name, "popup,width=1180,height=760");
  w?.focus();
  if (!w)
    toast("Your browser blocked the presenter window", {
      description: "Allow pop-ups for this site, then open it again.",
    });
  return !!w;
}
