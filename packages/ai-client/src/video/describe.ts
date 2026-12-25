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

type Way = { skip?: readonly string[]; times?: boolean };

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
  return isTime(key) && way.times !== false ? "s" : "number";
}

// how ids are written is said once
const REF = /^(existing id|tmp_<name>)/;
// "name type (what it is)", with a ? behind what may be left out
function fields(j: Json, { skip = [], ...way }: Way): string {
  const all = Object.entries(j.properties ?? {}).filter(([k]) => !skip.includes(k));
  const parts = all.map(([key, p]) => {
    const type = kind(p, key, way);
    const said = p.description && !REF.test(p.description) ? ` (${spoken(p.description)})` : "";
    const may = j.required?.includes(key) ? "" : "?";
    return `${key}${may}${type && ` ${type}`}${said}`;
  });
  return `{${parts.join(", ")}}`;
}

// a schema in a fraction of the letters json schema takes
export const describe = (schema: z.ZodType, way: Way = {}) =>
  fields(z.toJSONSchema(schema, { io: "input", unrepresentable: "any" }) as Json, way);

const PLACED = new Set(["id", "type", "trackId", "start", "dur"]);
// what can be set on each kind of clip, said once for the kinds that share it
export function describeClips(options: readonly z.ZodObject[]) {
  const by = new Map<string, string[]>();
  for (const o of options) {
    const type = String((o.shape.type as z.ZodLiteral).value);
    for (const key of Object.keys(o.shape)) {
      if (PLACED.has(key) || key === "keys") continue;
      const said = describe(z.object({ [key]: o.shape[key]! })).slice(1, -1);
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
