import type { Editor, JSONContent } from "@tiptap/core";
import { download, safeName } from "@/editor/export/files";
import { localDocs, UNTITLED_DOC } from "@/lib/local-docs";
import { replaceAll } from "../edit/replace";
import type { Page } from "../session";

type Result = { ok: true; name: string } | { ok: false; error: string };

const titleOf = (id: string) => localDocs.get(id)?.title ?? UNTITLED_DOC;

export async function saveWord(id: string, editor: Editor, page: Page): Promise<Result> {
  const [{ toDocx }, { shotsFor, coverShot }, { Packer }] = await Promise.all([
    import("./docx-out"),
    import("./shots"),
    import("docx"),
  ]);
  const doc = editor.getJSON();
  const [shots, cover] = await Promise.all([shotsFor(doc), coverShot(page.cover())]);
  const letter = /-(US|CA|MX|PH)$/i.test(navigator.language);
  const name = `${safeName(titleOf(id))}.docx`;
  const file = await Packer.toBlob(toDocx(titleOf(id), doc, shots, { letter, cover }));
  await download([{ name, blob: file }], name);
  return { ok: true, name };
}

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/avif": "avif",
};

// one text file, or a zip with the pictures beside it when there are any
export async function saveMarkdown(id: string, editor: Editor): Promise<Result> {
  const [{ toMarkdown }, { fileOf, walk }] = await Promise.all([
    import("./markdown"),
    import("./shots"),
  ]);
  const title = titleOf(id);
  const doc = editor.getJSON();
  const visuals: JSONContent[] = [];
  walk(doc, (n) => {
    const local = n.type === "design" || (n.type === "picture" && !/^http/.test(n.attrs!.src));
    if (local) visuals.push(n);
  });
  const files: { name: string; blob: Blob }[] = [];
  for (const n of visuals) {
    const blob = await fileOf(n);
    if (!blob) continue;
    const file = `images/${files.length + 1}.${EXT[blob.type] ?? "png"}`;
    n.attrs = { ...n.attrs, file };
    files.push({ name: file, blob });
  }
  const text = `# ${title}\n\n${toMarkdown(doc)}`;
  const name = safeName(title);
  const md = { name: `${name}.md`, blob: new Blob([text], { type: "text/markdown" }) };
  const out = await download([md, ...files], name);
  return { ok: true, name: out.name };
}

// the browser prints or saves the page; the style sheet gives it paper to stand on
export async function print() {
  await Promise.all(
    [...document.querySelectorAll<HTMLImageElement>(".doc-scroll img")].map((i) =>
      i.decode().catch(() => {}),
    ),
  );
  window.print();
}

export async function openFile(id: string, editor: Editor, file: File): Promise<Result> {
  const read = /\.docx$/i.test(file.name)
    ? import("./docx-in").then((m) => m.fromDocx(file))
    : Promise.all([import("./markdown"), file.text()]).then(([m, t]) => m.openMarkdown(t));
  const made = await read.catch(() => null);
  if (!made) return { ok: false, error: `${file.name} could not be read` };
  replaceAll(editor, made.blocks.length ? made.blocks : [{ type: "paragraph" }]);
  const title = made.title ?? file.name.replace(/\.\w+$/, "");
  localDocs.update(id, { title });
  return { ok: true, name: title };
}
