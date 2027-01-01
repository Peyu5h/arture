import { type UnzipFileInfo, unzipSync } from "fflate";
import { kid, kids, parse } from "./xml";

// what the unpacked parts may come to together
const MOST = 600_000_000;

// the parts of a zipped file, read when they are asked for
export function unpack(bytes: Uint8Array) {
  // the older kind of file begins with these
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf)
    throw new Error("This is an older or locked Excel file. Save it as .xlsx without a password.");
  let sum = 0;
  const names: string[] = [];
  const filter = (f: UnzipFileInfo) => {
    names.push(f.name);
    if (!/\.(xml|rels)$/.test(f.name)) return false;
    sum += f.originalSize;
    if (sum > MOST) throw new Error("This file is too large to open here.");
    return true;
  };
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes, { filter });
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("This file")) throw e;
    throw new Error("This is not an Excel file, or it is damaged.");
  }
  const text = new TextDecoder();
  const read = (path: string) => {
    const f = files[path.replace(/^\//, "")];
    return f && text.decode(f);
  };
  const tree = (path: string | undefined) => {
    const xml = path && read(path);
    return xml ? parse(xml) : undefined;
  };
  // the parts another part points at, by the name it has for them
  const near = (path: string) => {
    const cut = path.lastIndexOf("/") + 1;
    const root = tree(`${path.slice(0, cut)}_rels/${path.slice(cut)}.rels`);
    return new Map(
      kids(kid(root, "Relationships"), "Relationship").map((r) => {
        const to = r.at.Target ?? "";
        const full = to.startsWith("/") ? to.slice(1) : path.slice(0, cut) + to;
        const parts: string[] = [];
        for (const p of full.split("/")) p === ".." ? parts.pop() : p !== "." && parts.push(p);
        return [r.at.Id!, { path: parts.join("/"), to, kind: r.at.Type?.split("/").at(-1) ?? "" }];
      }),
    );
  };
  return { names, read, tree, near };
}
export type Files = ReturnType<typeof unpack>;
