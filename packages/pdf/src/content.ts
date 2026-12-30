// where one operand stands in the bytes
export type Span = readonly [from: number, to: number];
// one drawing instruction of a page: its operands, and the bytes from the first of them to its end
export type Op = { name: string; from: number; to: number; args: Span[] };

const code = (s: string) => s.charCodeAt(0);
const SPACE = new Set([0, 9, 10, 12, 13, 32]);
const DELIMITER = new Set([..."()<>[]{}/%"].map(code));
const NUMBER = new Set([..."+-.0123456789"].map(code));
const OPEN = code("(");
const CLOSE = code(")");
const LESS = code("<");
const MORE = code(">");
const ESCAPE = code("\\");
const NAME = code("/");
const NOTE = code("%");
const text = new TextDecoder("latin1");

const regular = (b: number | undefined) => b !== undefined && !SPACE.has(b) && !DELIMITER.has(b);

// past spaces and notes
function gap(bytes: Uint8Array, at: number) {
  let i = at;
  while (i < bytes.length) {
    if (bytes[i] === NOTE) while (i < bytes.length && bytes[i] !== 10 && bytes[i] !== 13) i++;
    else if (SPACE.has(bytes[i]!)) i++;
    else break;
  }
  return i;
}

function word(bytes: Uint8Array, at: number) {
  let i = at;
  while (regular(bytes[i])) i++;
  return i;
}

function string(bytes: Uint8Array, at: number) {
  let depth = 0;
  for (let i = at; i < bytes.length; i++) {
    const b = bytes[i];
    if (b === ESCAPE) i++;
    else if (b === OPEN) depth++;
    else if (b === CLOSE && --depth === 0) return i + 1;
  }
  return bytes.length;
}

// a list or a dictionary, with whatever is nested in it
function nested(bytes: Uint8Array, at: number, close: string): number {
  let i = at;
  while (i < bytes.length) {
    i = gap(bytes, i);
    if (bytes[i] === code(close[0]!)) return i + close.length;
    const next = operand(bytes, i) ?? word(bytes, i);
    i = next > i ? next : i + 1;
  }
  return bytes.length;
}

// the end of the operand at a place, or null when an operator stands there
function operand(bytes: Uint8Array, at: number): number | null {
  const b = bytes[at]!;
  if (b === OPEN) return string(bytes, at);
  if (b === NAME) return word(bytes, at + 1);
  if (b === code("[")) return nested(bytes, at + 1, "]");
  if (b === LESS && bytes[at + 1] === LESS) return nested(bytes, at + 2, ">>");
  if (b === LESS) {
    const end = bytes.indexOf(MORE, at);
    return end < 0 ? bytes.length : end + 1;
  }
  return NUMBER.has(b) ? word(bytes, at) : null;
}

// the picture data between ID and EI can hold anything, so an EI counts only when what follows it
// reads as text again
function pictureEnd(bytes: Uint8Array, at: number) {
  for (let i = at; i < bytes.length - 1; i++) {
    if (bytes[i] !== code("E") || bytes[i + 1] !== code("I")) continue;
    if (!SPACE.has(bytes[i - 1]!) || regular(bytes[i + 2])) continue;
    const after = bytes.subarray(i + 2, i + 12);
    if (after.every((b) => SPACE.has(b) || (b > 31 && b < 127))) return i + 2;
  }
  return bytes.length;
}

// the instructions of a page's content, in order. an inline picture is one instruction, BI
export function scan(bytes: Uint8Array): Op[] {
  const ops: Op[] = [];
  let args: Span[] = [];
  let i = gap(bytes, 0);
  while (i < bytes.length) {
    const end = operand(bytes, i);
    if (end !== null) args.push([i, end]);
    else {
      let to = word(bytes, i);
      // a stray bracket says nothing
      if (to === i) {
        i = gap(bytes, i + 1);
        continue;
      }
      const name = text.decode(bytes.subarray(i, to));
      if (name === "ID") to = pictureEnd(bytes, to + 1);
      if (name === "ID" || (name !== "BI" && !["true", "false", "null"].includes(name))) {
        ops.push({ name: name === "ID" ? "BI" : name, from: args[0]?.[0] ?? i, to, args });
        args = [];
      }
      i = gap(bytes, to);
      continue;
    }
    i = gap(bytes, end);
  }
  return ops;
}

export const read = (bytes: Uint8Array, [from, to]: Span) => text.decode(bytes.subarray(from, to));
