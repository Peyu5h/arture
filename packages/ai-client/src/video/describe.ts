import { z } from "zod";
import { isTime, spoken } from "./units";

type Json = {
  type?: string;
  const?: unknown;
  enum?: unknown[];
  anyOf?: Json[];
  oneOf?: Json[];
  items?: Json;
  properties?: Record<string, Json>;
  required?: string[];
  description?: string;
  default?: unknown;
};

type Way = {
  skip?: readonly string[];
  times?: boolean;
  // what has been explained already, and under which name
  told?: Map<string, string>;
};
const LONG = 30;

function kind(j: Json, key: string, way: Way): string {
  if (j.const !== undefined) return JSON.stringify(j.const);
  if (j.enum) return j.enum.join("|");
  const any = j.anyOf ?? j.oneOf;
  if (any) return any.map((x) => kind(x, key, way)).join("|");
  if (j.type === "array") return `[${kind(j.items ?? {}, key, way)}]`;
  if (j.properties) return fields(j, way);
  if (j.type === "object") return "{}";
  if (j.type === "boolean") return "true";
  if (j.type === "string") return "";
  // a plain number is what is left when nothing is said
  return isTime(key) && way.times !== false ? "s" : "";
}

// how ids are written is said once
const REF = /^(existing id|tmp_<name>|id of a caption)/;
// "name type (what it is)", with a ? behind what may be left out
function fields(j: Json, way: Way): string {
  const { skip = [], told } = way;
  const all = Object.entries(j.properties ?? {}).filter(([k]) => !skip.includes(k));
  const parts = all.map(([key, p]) => {
    // what is written the same way twice names the first one
    const same = JSON.stringify({ ...p, description: undefined });
    const full = told?.has(same) ? "" : kind(p, key, way);
    const as = told?.get(same) ?? told?.get(full);
    const type = as ? `as ${as}` : full;
    if (full.length > LONG) for (const said of [full, same]) told?.set(said, key);
    const note = p.description ?? "";
    const said = note && !REF.test(note) && !told?.has(note) ? ` (${spoken(note)})` : "";
    if (note) told?.set(note, key);
    const may = j.required?.includes(key) ? "" : "?";
    return `${key}${may}${type && ` ${type}`}${said}`;
  });
  return `{${parts.join(", ")}}`;
}

// a schema in a fraction of the letters json schema takes
export const describe = (schema: z.ZodType, way: Way = {}) =>
  fields(z.toJSONSchema(schema, { io: "input", unrepresentable: "any" }) as Json, way);

export const DRAWING = ["d", "box", "evenodd"] as const;
// what ops of their own see to: a caption's words, groups, held pictures. drawings, the places
// for photos and effects come from the library, never written. masks are set by eye
const OWN = [
  "words",
  "beats",
  "group",
  "still",
  "slot",
  "name",
  "effects",
  "mask",
  "ramp",
  ...DRAWING,
];
const PLACED = new Set(["id", "type", "trackId", "start", "dur", ...OWN]);
// what can be set on each kind of clip, said once for the kinds that share it
export function describeClips(options: readonly z.ZodObject[]) {
  const by = new Map<string, string[]>();
  for (const o of options) {
    const type = String((o.shape.type as z.ZodLiteral).value);
    const told = new Map<string, string>();
    for (const key of Object.keys(o.shape)) {
      if (PLACED.has(key) || key === "keys" || (type === "caption" && key === "speed")) continue;
      const said = describe(z.object({ [key]: o.shape[key]! }), { told }).slice(1, -1);
      by.set(said, [...(by.get(said) ?? []), type]);
    }
  }
  const groups = new Map<string, string[]>();
  for (const [said, types] of by) {
    const who = types.length === options.length ? "every clip" : types.join(", ");
    groups.set(who, [...(groups.get(who) ?? []), said.replace("?", "")]);
  }
  return [...groups].map(([who, props]) => `${who}: ${props.join(", ")}`).join("\n");
}
