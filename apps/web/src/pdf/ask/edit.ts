import type { PdfStep } from "@arture/ai-client/pdf";
import type { TextRun } from "@arture/schema";
import { fitText } from "@/editor/text/fit";
import { cropPages, uncropPages } from "../crop/crop";
import { sharedMargins } from "../crop/margins";
import { BEGIN, type Every } from "../every/settings";
import { addPages, copyPages, movePages, removePages, turnPages } from "../pages";
import { textOf } from "../replace";
import { placesOf, respell } from "../respell";
import { type Rewrite, rewritten } from "../rewrite";
import { LANGUAGES } from "../scan/languages";
import type { PageNode, PdfSession } from "../session";
import { filled } from "./form";
import { hide, layer, mark, note, shape, text } from "./put";
import { lineOf, pageOf, spotsOf, wrong } from "./where";

type Step<K extends PdfStep["do"]> = Extract<PdfStep, { do: K }>;
type Say = (runs: TextRun[]) => TextRun[];
const wordsIn = (runs: readonly TextRun[]) => runs.map((r) => r.text).join("");

// lines of the pages that are written anew, each once however many steps change it
class Lines {
  private pages = new Map<PageNode, Map<number, Rewrite & { say: Say }>>();

  add(page: PageNode, line: Rewrite["line"], next: Say) {
    const mine = this.pages.get(page) ?? new Map<number, Rewrite & { say: Say }>();
    this.pages.set(page, mine);
    // a line is known by the first string of it
    const key = line.strings[0]!.n;
    const { say = (runs: TextRun[]) => runs } = mine.get(key) ?? {};
    mine.set(key, { line, say: (runs) => next(say(runs)) });
  }
  async ops(s: PdfSession) {
    const all = new Map<PageNode, object[]>();
    for (const [page, lines] of this.pages) {
      const ops = await rewritten(s, page, [...lines.values()]);
      const n = s.pages.indexOf(page) + 1;
      all.set(page, ops ?? wrong(`the words of page ${n} cannot be changed, only covered`));
    }
    return all;
  }
}

function every(s: PdfSession, { do: _, ...parts }: Step<"every">) {
  const now = s.every.settings;
  for (const key of Object.keys(parts) as (keyof Every)[]) {
    const part = parts[key];
    if (part === undefined) continue;
    const given = Object.fromEntries(Object.entries(part ?? {}).filter(([, v]) => v !== undefined));
    s.setEvery(key, part && { ...BEGIN[key], ...now[key], ...given });
  }
}

// words of layers that lie over these pages; those of the pages are among the lines
function inLayers(s: PdfSession, pages: readonly PageNode[], q: Step<"replace">) {
  const ops = pages.flatMap((page) =>
    s.engine.store.descendants(page.id).flatMap((id) => {
      const n = s.engine.store.get(id);
      const spots = n?.type === "text" ? placesOf(textOf(n), q.find) : [];
      if (n?.type !== "text" || !spots.length) return [];
      const runs = respell(n.runs, spots, q.with);
      if (!runs.length) return { page, op: { op: "delete", id } };
      return { page, op: { op: "update", id, props: { runs, ...fitText(n, runs) } } };
    }),
  );
  if (ops.length)
    s.vp?.apply(
      "Replace",
      ops.map((o) => o.op),
    );
  return ops.map((o) => o.page);
}

// reads the words of scans. they are kept with the file, and are no step of their own
async function scan(s: PdfSession, q: Step<"scan">) {
  const { readScans, scansIn } = await import("../scan/read");
  const known = LANGUAGES.map((l) => l.value);
  const language =
    known.find((l) => l === q.language) ??
    wrong(`no language "${q.language}"; there are: ${known.join(" ")}`);
  const scans = await scansIn(s);
  const asked = q.pages?.map((n) => pageOf(s.pages, n).id);
  const ids = scans.filter((id) => !asked || asked.includes(id));
  if (!ids.length) wrong("none of these pages is a scan: they have their words");
  const watch = { signal: new AbortController().signal, onPage: () => {} };
  if (!(await readScans(s, ids, language, watch))) wrong("no words were found on them");
}

// everything that takes time is done first, so the steps themselves are one change
export async function prepared(s: PdfSession, edits: readonly PdfStep[]) {
  const all = s.pages;
  const was = JSON.stringify(all);
  const lines = new Lines();
  const steps: (() => void)[] = [];
  const touched = new Set<string>();
  const ids = (pages: readonly number[]) => pages.map((n) => pageOf(all, n).id);
  const touch = (pages: readonly { id: string }[]) => {
    for (const p of pages) touched.add(p.id);
  };

  const replace = async (q: Step<"replace">) => {
    const pages = q.pages?.map((n) => pageOf(all, n)) ?? all;
    let count = 0;
    for (const page of pages) {
      const read = page.source && (await s.words.page(page.source).catch(() => null));
      for (const line of read?.seen ?? []) {
        if (!placesOf(line.text, q.find).length) continue;
        count++;
        lines.add(page, line, (runs) => respell(runs, placesOf(wordsIn(runs), q.find), q.with));
        touch([page]);
      }
    }
    steps.push(() => {
      const more = inLayers(s, pages, q);
      touch(more);
      if (!count && !more.length) wrong(`"${q.find}" is nowhere on these pages`);
    });
  };

  const step = async (q: PdfStep) => {
    if (q.do === "write") {
      const page = pageOf(all, q.page);
      const line = await lineOf(s, page, q.page, q.line);
      if (line.strings[0]!.hidden) wrong(`line ${q.line} of page ${q.page} is a scan`);
      lines.add(page, line, (runs) =>
        respell(runs, [{ from: 0, to: wordsIn(runs).length }], q.text),
      );
      touch([page]);
    } else if (q.do === "replace") await replace(q);
    else if (q.do === "mark" || q.do === "hide" || q.do === "note") {
      const spots = await spotsOf(s, all, q);
      touch(spots.map((p) => p.page));
      steps.push(() => {
        if (q.do === "mark") mark(s, q, spots);
        else if (q.do === "hide") hide(s, spots);
        else note(s, q, spots);
      });
    } else if (q.do === "text" || q.do === "shape") {
      const page = pageOf(all, q.page);
      touch([page]);
      steps.push(() => (q.do === "text" ? text(s, page, q) : shape(s, page, q)));
    } else if (q.do === "layer") {
      const page = all.find((p) => s.engine.store.descendants(p.id).includes(q.id));
      if (page) touch([page]);
      steps.push(() => layer(s, q));
    } else if (q.do === "fill") {
      const { file, name, value } = await filled(s, all, q);
      steps.push(() => s.fill(file, name, value));
    } else if (q.do === "crop") {
      const pages = q.pages.map((n) => pageOf(all, n));
      touch(pages);
      const off = q.cut === "margins" ? await sharedMargins(s, pages) : q.cut;
      if (q.cut && !off) wrong("there is nothing on these pages to cut round");
      steps.push(() => {
        const list = pages.map((p) => p.id);
        if (!off) uncropPages(s, list);
        else if (!cropPages(s, new Map(list.map((id) => [id, off]))) && q.cut !== "margins")
          wrong("nothing would be left of these pages");
      });
    } else if (q.do === "scan") await scan(s, q);
    else if (q.do === "every") steps.push(() => every(s, q));
    else if (q.do === "blank") {
      const after = q.after ? pageOf(all, q.after) : undefined;
      const { w, h } = after ?? all[0]!;
      steps.push(() => {
        const made = addPages(s, [{ w, h }], after?.id);
        if (!after) movePages(s, made, all[0]!.id);
      });
    } else {
      const pages = ids(q.pages);
      const before = q.do === "move" && q.before ? pageOf(all, q.before).id : null;
      if (q.do === "turn") touch(pages.map((id) => ({ id })));
      if (q.do === "remove" && new Set(pages).size >= all.length) wrong("a file keeps one page");
      steps.push(() => {
        if (q.do === "move") movePages(s, pages, before);
        else if (q.do === "copy") copyPages(s, pages);
        else if (q.do === "remove") removePages(s, pages);
        else if (q.by === 180) for (const _ of [1, 2]) turnPages(s, pages, 90);
        else turnPages(s, pages, q.by);
      });
    }
  };
  for (const q of edits) await step(q);
  const rewrites = await lines.ops(s);

  return {
    touched,
    run() {
      if (JSON.stringify(s.pages) !== was)
        wrong("the person changed the pages meanwhile: read again");
      for (const ops of rewrites.values()) {
        const r = s.vp?.apply("Change text", ops);
        if (r?.errors[0]) wrong(r.errors[0].message);
      }
      for (const go of steps) go();
    },
  };
}
