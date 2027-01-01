import { layOut, textOf, toJson } from "@arture/resume";
import { localDocs, UNTITLED_RESUME } from "@/lib/local-docs";
import { loadDesign, measure } from "./page/fonts";
import type { ResumeSession } from "./session";

export const FORMATS = ["pdf", "word", "text", "json"] as const;
export type Format = (typeof FORMATS)[number];

const fontOf = async (id: string) => {
  const r = await fetch(`/fonts/resume/${id}.ttf`);
  if (!r.ok) throw new Error("The letters for the PDF did not load. Look at the connection.");
  return new Uint8Array(await r.arrayBuffer());
};
const made: Record<Format, [end: string, make: (s: ResumeSession) => Promise<Blob>]> = {
  pdf: [
    "pdf",
    async ({ cv }) => {
      await loadDesign(cv.value.look.design);
      const { writePdf } = await import("@arture/resume/pdf");
      const bytes = await writePdf(layOut(cv.value, measure), cv.value, fontOf);
      return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: "application/pdf" });
    },
  ],
  word: ["docx", async ({ cv }) => (await import("@arture/resume/word")).writeWord(cv.value)],
  text: ["txt", async ({ cv }) => new Blob([textOf(cv.value)], { type: "text/plain" })],
  json: [
    "json",
    async ({ cv }) =>
      new Blob([JSON.stringify(toJson(cv.value), null, 2)], { type: "application/json" }),
  ],
};

// a name that says whose it is, since that is what lands on a desk with a hundred others
export function fileName({ id, cv }: ResumeSession, end: string) {
  const title = localDocs.get(id)?.title ?? UNTITLED_RESUME;
  const { name } = cv.value.person;
  const plain = title === UNTITLED_RESUME ? (name ? `${name} resume` : "Resume") : title;
  return `${plain.replace(/[\\/:*?"<>|]/g, "").trim() || "Resume"}.${end}`;
}

export async function saveAs(s: ResumeSession, format: Format) {
  const [end, make] = made[format];
  const name = fileName(s, end);
  const url = URL.createObjectURL(await make(s));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return name;
}
