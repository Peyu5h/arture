// pdf.js hands out the fonts of a file mended, but with places of its own for the glyphs, a second
// use of a glyph left out and no space. this writes such a font a map of plain characters, so it
// works as any other

type Table = { tag: string; from: number; length: number };

const tagAt = (v: DataView, at: number) =>
  String.fromCharCode(...[0, 1, 2, 3].map((i) => v.getUint8(at + i)));

function tables(v: DataView): Table[] {
  return Array.from({ length: v.getUint16(4) }, (_, i) => {
    const at = 12 + i * 16;
    return { tag: tagAt(v, at), from: v.getUint32(at + 8), length: v.getUint32(at + 12) };
  });
}

// format 4: runs of characters, each with a step to its glyphs or a list of them
function segments(v: DataView, at: number, map: Map<number, number>) {
  const count = v.getUint16(at + 6) / 2;
  const ends = at + 14;
  const starts = ends + count * 2 + 2;
  const deltas = starts + count * 2;
  const offsets = deltas + count * 2;
  for (let i = 0; i < count; i++) {
    const [from, to] = [v.getUint16(starts + i * 2), v.getUint16(ends + i * 2)];
    const delta = v.getUint16(deltas + i * 2);
    const offset = v.getUint16(offsets + i * 2);
    for (let c = from; c <= to && c !== 0xffff; c++) {
      const place = offsets + i * 2 + offset + (c - from) * 2;
      const listed = offset && place + 1 < v.byteLength ? v.getUint16(place) : 0;
      const glyph = offset ? listed && (listed + delta) & 0xffff : (c + delta) & 0xffff;
      if (glyph) map.set(c, glyph);
    }
  }
}

// format 12: runs of characters and glyphs side by side
function groups(v: DataView, at: number, map: Map<number, number>) {
  const count = v.getUint32(at + 12);
  for (let i = 0; i < count; i++) {
    const group = at + 16 + i * 12;
    const [from, to, glyph] = [0, 4, 8].map((o) => v.getUint32(group + o)) as [
      number,
      number,
      number,
    ];
    for (let c = from; c <= to; c++) map.set(c, glyph + c - from);
  }
}

function glyphs(v: DataView, at: number) {
  const map = new Map<number, number>();
  for (let i = 0; i < v.getUint16(at + 2); i++) {
    const table = at + v.getUint32(at + 4 + i * 8 + 4);
    const format = v.getUint16(table);
    if (format === 4) segments(v, table, map);
    if (format === 12) groups(v, table, map);
  }
  return map;
}

function characterMap(letters: ReadonlyMap<number, number>) {
  const sorted = [...letters].sort(([a], [b]) => a - b);
  const v = new DataView(new ArrayBuffer(12 + 16 + sorted.length * 12));
  v.setUint16(2, 1);
  v.setUint16(4, 3);
  v.setUint16(6, 10);
  v.setUint32(8, 12);
  v.setUint16(12, 12);
  v.setUint32(16, 16 + sorted.length * 12);
  v.setUint32(24, sorted.length);
  sorted.forEach(([letter, glyph], i) => {
    const at = 28 + i * 12;
    v.setUint32(at, letter);
    v.setUint32(at + 4, letter);
    v.setUint32(at + 8, glyph);
  });
  return new Uint8Array(v.buffer);
}

const padded = (n: number) => (n + 3) & ~3;

function checksum(bytes: Uint8Array) {
  let sum = 0;
  for (let i = 0; i < bytes.length; i += 4)
    for (let b = 0; b < 4; b++) sum += (bytes[i + b] ?? 0) * 2 ** (24 - 8 * b);
  return sum % 2 ** 32;
}

function assemble(kind: number, parts: readonly { tag: string; bytes: Uint8Array }[]) {
  const sorted = [...parts].sort((a, b) => (a.tag < b.tag ? -1 : 1));
  const head = 12 + sorted.length * 16;
  const out = new Uint8Array(sorted.reduce((n, p) => n + padded(p.bytes.length), head));
  const v = new DataView(out.buffer);
  const power = Math.floor(Math.log2(sorted.length));
  v.setUint32(0, kind);
  v.setUint16(4, sorted.length);
  v.setUint16(6, 2 ** power * 16);
  v.setUint16(8, power);
  v.setUint16(10, sorted.length * 16 - 2 ** power * 16);
  let from = head;
  sorted.forEach(({ tag, bytes }, i) => {
    const at = 12 + i * 16;
    [...tag].forEach((c, k) => {
      v.setUint8(at + k, c.charCodeAt(0));
    });
    v.setUint32(at + 4, checksum(bytes));
    v.setUint32(at + 8, from);
    v.setUint32(at + 12, bytes.length);
    out.set(bytes, from);
    from += padded(bytes.length);
  });
  return out;
}

const isOwn = (c: number) => (c >= 0xe000 && c <= 0xf8ff) || c >= 0xf0000;

// a glyph with nothing in it that is as wide as a space, in thousandths
function blank(v: DataView, all: readonly Table[], width: number) {
  const at = (tag: string) => all.find((t) => t.tag === tag)?.from;
  const [head, hhea, hmtx, loca, maxp] = ["head", "hhea", "hmtx", "loca", "maxp"].map(at);
  if (!head || !hhea || !hmtx || !loca || !maxp) return 0;
  const long = v.getInt16(head + 50) === 1;
  const offset = (g: number) => (long ? v.getUint32(loca + g * 4) : v.getUint16(loca + g * 2));
  const wanted = (width * v.getUint16(head + 18)) / 1000;
  const measured = v.getUint16(hhea + 34);
  for (let g = 1; g < Math.min(v.getUint16(maxp + 4), measured); g++)
    if (offset(g) === offset(g + 1) && Math.abs(v.getUint16(hmtx + g * 4) - wanted) < 2) return g;
  return 0;
}

export type Letters = {
  // letters seen in the file, each with the character the font has it under now
  seen: Iterable<readonly [letter: string, now: string]>;
  // how wide a space is, in thousandths of the size
  space?: number | undefined;
};

// the font under plain characters, and which ones it has; null when it has none
export function refont(font: Uint8Array, { seen, space }: Letters) {
  const v = new DataView(font.buffer, font.byteOffset, font.byteLength);
  const all = tables(v);
  const old = all.find((t) => t.tag === "cmap");
  if (!old) return null;
  const held = glyphs(v, old.from);
  const map = new Map([...held].filter(([c]) => !isOwn(c)));
  for (const [letter, now] of seen) {
    const glyph = held.get(now.codePointAt(0)!);
    if (glyph && [...letter].length === 1) map.set(letter.codePointAt(0)!, glyph);
  }
  if (!map.size) return null;
  const gap = space && !map.has(32) ? blank(v, all, space) : 0;
  if (gap) map.set(32, gap);
  const kept = all
    .filter((t) => t !== old)
    .map((t) => ({ tag: t.tag, bytes: font.subarray(t.from, t.from + t.length) }));
  const data = assemble(v.getUint32(0), [...kept, { tag: "cmap", bytes: characterMap(map) }]);
  return { data, letters: String.fromCodePoint(...map.keys()) };
}
