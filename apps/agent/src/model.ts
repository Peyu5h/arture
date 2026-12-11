import { liveModel, type ModelEnv, type Role, roleSpec } from "@arture/ai-client/models";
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
  return live.ok ? live : { ok: false, error: `${live.error} (role ${role})` };
}
