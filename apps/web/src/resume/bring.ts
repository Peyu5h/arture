import { fromJson, LOOK, linesOf, type ReadLine, type Resume, readLines } from "@arture/resume";
import { toast } from "@arture/ui";
import { localDocs, UNTITLED_RESUME } from "@/lib/local-docs";
import type { ResumeSession } from "./session";

export const TAKES = ".pdf,.docx,.txt,.md,.json";
export const canRead = (f: File) => /\.(pdf|docx|txt|md|json)$/i.test(f.name);

async function fromPdf(data: ArrayBuffer): Promise<ReadLine[]> {
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url,
  ).href;
  const task = pdf.getDocument({ data });
  try {
    const doc = await task.promise;
    const lines: ReadLine[] = [];
    for (let n = 1; n <= Math.min(doc.numPages, 20); n++) {
      const { items } = await (await doc.getPage(n)).getTextContent();
      const bits = items.flatMap((i) =>
        "str" in i
          ? [{ text: i.str, x: i.transform[4], y: i.transform[5], w: i.width, size: i.height }]
          : [],
      );
      lines.push(...linesOf(bits));
    }
    return lines;
  } finally {
    void task.destroy();
  }
}

async function fromWord(data: ArrayBuffer): Promise<ReadLine[]> {
  const mammoth = await import("mammoth");
  const { value } = await mammoth.convertToHtml({ arrayBuffer: data });
  const page = new DOMParser().parseFromString(value, "text/html");
  return [...page.querySelectorAll("h1,h2,h3,h4,p,li")]
    .filter((el) => !el.querySelector("p,li"))
    .flatMap((el) =>
      (el.textContent ?? "").split("\n").map((text) => ({
        text: el.closest("li") ? `• ${text.replaceAll("\t", " | ")}` : text.replaceAll("\t", " | "),
        big: /^H/.test(el.tagName),
      })),
    );
}

// what is in somebody's file, or a sentence on why it is not known
export async function readFile(file: File): Promise<Resume | string> {
  if (file.size > 20_000_000) return "The file is larger than 20 MB.";
  const end = file.name.toLowerCase().split(".").at(-1);
  if (end === "json") {
    const data = await file.text().then(JSON.parse, () => null);
    return fromJson(data) ?? "This is not a resume in the JSON Resume format.";
  }
  const lines =
    end === "pdf"
      ? await fromPdf(await file.arrayBuffer())
      : end === "docx"
        ? await fromWord(await file.arrayBuffer())
        : (await file.text()).split(/\r?\n/);
  const letters = lines.reduce((n, l) => n + (typeof l === "string" ? l : l.text).length, 0);
  if (letters < 40) return "There is no text in it that can be read. It may be a scan.";
  return readLines(lines);
}

// puts a file on the page in place of what is there, which one undo brings back
export async function bringFile(s: ResumeSession, file: File) {
  s.set("importing", true);
  const r = await readFile(file).catch(() => "The file did not open. It may be damaged or locked.");
  s.set("importing", false);
  if (typeof r === "string")
    return void toast.error(`${file.name} was not read`, { description: r });
  const keep = !s.cv.empty;
  s.cv.replace({ ...r, look: keep ? s.cv.value.look : { ...LOOK, onePage: false } }, keep);
  nameIt(s);
  toast(`Read ${file.name}`, {
    description: "Look through each part: a file says where words stand, not what they mean.",
  });
}

export const nameIt = ({ id, cv }: ResumeSession) => {
  const { name } = cv.value.person;
  if (name && localDocs.get(id)?.title === UNTITLED_RESUME)
    localDocs.update(id, { title: `${name} resume` });
};
export async function beginSample(s: ResumeSession, slug: string) {
  const { sampleOf } = await import("@arture/resume/samples");
  const found = sampleOf(slug);
  if (!found || !s.cv.empty) return false;
  s.cv.replace(found.resume);
  return true;
}
