import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";

// mammoth gives a picture's words but not its size. so the size rides along in the words, behind
// signs nobody types, and is taken off again on the other side
const SIGN = /^\uE020(\d+)(c?)\uE021/;
const A4_COLUMN = 9026;
const EMU = 635;
const MAIN = "word/document.xml";

const num = (el: Element | undefined, name: string) => Number(el?.getAttribute(name)) || 0;

// the width of the text on the page, in twentieths of a point
function columnOf(xml: Document) {
  const size = num([...xml.getElementsByTagName("w:pgSz")].at(-1), "w:w");
  const edge = [...xml.getElementsByTagName("w:pgMar")].at(-1);
  const column = size - num(edge, "w:left") - num(edge, "w:right");
  return size && column > 1000 ? column : A4_COLUMN;
}

const closest = (el: Element, tag: string) => {
  for (let at: Element | null = el; at; at = at.parentElement) if (at.tagName === tag) return at;
  return null;
};

export function tagFrames(file: ArrayBuffer): ArrayBuffer {
  const parts = unzipSync(new Uint8Array(file));
  const main = parts[MAIN];
  if (!main) return file;
  const xml = new DOMParser().parseFromString(strFromU8(main), "application/xml");
  const column = columnOf(xml);
  const first = [...xml.getElementsByTagName("w:p")][0];
  for (const words of xml.getElementsByTagName("wp:docPr")) {
    const extent = words.parentElement?.getElementsByTagName("wp:extent")[0];
    const wide = num(extent, "cx") / EMU;
    const high = num(extent, "cy") / EMU;
    if (!wide) continue;
    const line = closest(words, "w:p");
    // in a table it fills its cell
    const share = closest(words, "w:tc") ? 100 : Math.round((wide / column) * 100);
    // a banner over everything else, as our own file has it
    const cover = line === first && !line?.textContent?.trim() && share > 94 && wide > high * 2.2;
    const said = words.getAttribute("descr")?.trim() || words.getAttribute("title") || "";
    words.setAttribute("descr", `\uE020${share}${cover ? "c" : ""}\uE021${said}`);
  }
  parts[MAIN] = strToU8(new XMLSerializer().serializeToString(xml));
  return zipSync(parts, { level: 0 }).buffer as ArrayBuffer;
}

export function readFrame(img: HTMLImageElement) {
  const [sign, share, cover] = SIGN.exec(img.alt) ?? [];
  return {
    alt: img.alt.slice(sign?.length ?? 0),
    width: share ? Math.max(20, Math.min(100, Number(share))) : null,
    cover: !!cover,
  };
}
