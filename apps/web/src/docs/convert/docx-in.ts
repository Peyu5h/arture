import type { JSONContent } from "@tiptap/core";
import { generateJSON } from "@tiptap/core";
import mammoth from "mammoth";
import { storeInline } from "../pictures";
import { content } from "../schema";

// word's own styles, and the ones our export writes, as the blocks they stand for
const STYLES = [
  "p[style-name='Title'] => h1.title:fresh",
  "p[style-name='Subtitle'] => p:fresh",
  "p[style-name='Quote'] => blockquote > p:fresh",
  "p[style-name='Intense Quote'] => blockquote > p:fresh",
  "p[style-name='Callout Note'] => div.note > p:fresh",
  "p[style-name='Callout Tip'] => div.tip > p:fresh",
  "p[style-name='Callout Warning'] => div.warning > p:fresh",
  "p[style-name='Code'] => pre:separator('\n')",
  "p[style-name='HTML Preformatted'] => pre:separator('\n')",
  "p[style-name='Caption'] => p.caption:fresh",
  "p[style-name='caption'] => p.caption:fresh",
  "p[style-name='heading 4'] => h3:fresh",
  "p[style-name='heading 5'] => h3:fresh",
  "p[style-name='heading 6'] => h3:fresh",
  "u => u",
  "strike => s",
  "highlight => mark",
];

const make = (tag: string, data: Record<string, string> = {}) => {
  const el = document.createElement(tag);
  Object.assign(el.dataset, data);
  return el;
};

// a paragraph or list item that opens with a checkbox is a task
function tasks(root: HTMLElement) {
  for (const box of root.querySelectorAll<HTMLInputElement>("input[type=checkbox]")) {
    const line = box.closest<HTMLElement>("p, li");
    if (!line) {
      box.remove();
      continue;
    }
    const item = make("li", { type: "taskItem", checked: String(box.hasAttribute("checked")) });
    const words = make("p");
    box.remove();
    words.append(...line.childNodes);
    words.innerHTML = words.innerHTML.replace(/^\s+/, "");
    item.append(words);
    const before = line.previousElementSibling as HTMLElement | null;
    if (before?.dataset.type === "taskList") {
      before.append(item);
      line.remove();
    } else {
      const list = make("ul", { type: "taskList" });
      list.append(item);
      line.replaceWith(list);
    }
  }
}

// pictures stand in paragraphs in word and between them here, with the caption that follows
function pictures(root: HTMLElement) {
  for (const img of root.querySelectorAll("img")) {
    const line = img.closest("p, h1, h2, h3");
    const figure = make("figure", { picture: "" });
    const words = make("figcaption");
    const next = line?.nextElementSibling;
    if (next?.matches("p.caption")) {
      words.append(...next.childNodes);
      next.remove();
    }
    (line ?? img).after(figure);
    figure.append(img, words);
    if (line && !line.textContent?.trim() && !line.querySelector("img")) line.remove();
  }
}

export async function fromDocx(
  file: Blob,
): Promise<{ title: string | null; blocks: JSONContent[] }> {
  const { value } = await mammoth.convertToHtml(
    { arrayBuffer: await file.arrayBuffer() },
    { styleMap: STYLES },
  );
  const root = new DOMParser().parseFromString(value, "text/html").body;
  const first = root.querySelector("h1.title");
  const title = first?.textContent?.trim() || null;
  first?.remove();
  tasks(root);
  for (const tone of ["note", "tip", "warning"])
    for (const el of root.querySelectorAll<HTMLElement>(`div.${tone}`)) el.dataset.callout = tone;
  // the look of a header cell already says it
  for (const b of root.querySelectorAll("th strong")) b.replaceWith(...b.childNodes);
  await storeInline(root);
  pictures(root);
  return { title, blocks: generateJSON(root.innerHTML, content).content ?? [] };
}
