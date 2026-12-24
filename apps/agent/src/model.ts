import {
  endsTalk,
  liveModel,
  type ModelEnv,
  type Role,
  roleSpec,
  type V4Model,
  withFallback,
} from "@arture/ai-client/models";
import type { LanguageModel } from "ai";
import { scriptedModel } from "./script";

export type { ModelEnv, Role };
export type Resolved =
  | { ok: true; model: LanguageModel; id: string }
  | { ok: false; error: string };

export function resolveModel(role: Role, env: ModelEnv): Resolved {
  const spec = roleSpec(role, env);
  if (spec === "mock") return { ok: true, model: scriptedModel(), id: "mock" };
  const live = liveModel(spec, env);
  if (!live.ok) return { ok: false, error: `${live.error} (role ${role})` };
  // a second model takes over when the main one errors before answering
  const alt = roleSpec("fallback", env);
  const backup = alt !== "mock" && alt !== spec ? liveModel(alt, env) : null;
  if (!v4(live.model)) return live;
  if (!backup?.ok || !v4(backup.model)) return { ...live, model: endsTalk(live.model) };
  const warn = (e: unknown) =>
    console.warn(JSON.stringify({ fallback: alt, error: String(e).slice(0, 200) }));
  const model = endsTalk(withFallback(live.model, backup.model, warn));
  return { ok: true, model, id: `${spec}>${alt}` };
}

const v4 = (m: LanguageModel): m is V4Model =>
  typeof m === "object" && m.specificationVersion === "v4";
