import type { StartId } from "@/docs/starts";

// what was asked for or chosen on the dashboard, until the editor it opens in takes it
const ASK = "arture:ask:";
const FIRST = "arture:first:";
export type DocStart = StartId;
export type PhotoJob = "cutout" | `expand ${string}`;
// a picture back from the photo editor: its layer and the new file
export type PhotoBack = `photo ${string} ${string}`;

export function leaveAsk(id: string, text: string) {
  sessionStorage.setItem(ASK + id, text);
}
export const asked = (id: string) => sessionStorage.getItem(ASK + id) !== null;

function take(key: string) {
  const text = sessionStorage.getItem(key);
  sessionStorage.removeItem(key);
  return text;
}
export const takeAsk = (id: string) => take(ASK + id);

export function leaveFirst(
  id: string,
  what: DocStart | PhotoJob | PhotoBack | `template ${string}`,
) {
  sessionStorage.setItem(FIRST + id, what);
}
export const takeFirst = (id: string) => take(FIRST + id);
