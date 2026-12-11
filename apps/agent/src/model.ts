import { createGateway } from "@ai-sdk/gateway";
import type { LanguageModel } from "ai";
import { scriptedModel } from "./script";

export const ROLES = ["router", "worker", "critic", "pro", "fast"] as const;
export type Role = (typeof ROLES)[number];
export type ModelEnv = Partial<Record<`AI_ROLE_${Uppercase<Role>}`, string>> & {
  AI_LIVE?: string;
  AI_GATEWAY_API_KEY?: string;
};

export type Resolved =
  | { ok: true; model: LanguageModel; id: string }
  | { ok: false; error: string };

// role strings: mock | gateway:<provider>/<model> | google:<model> | groq:<model>
export function resolveModel(role: Role, env: ModelEnv): Resolved {
  const spec = env.AI_LIVE === "1" ? (env[`AI_ROLE_${upper(role)}`] ?? "mock") : "mock";
  if (spec === "mock") return { ok: true, model: scriptedModel(), id: "mock" };
  const [provider, ...rest] = spec.split(":");
  const name = rest.join(":");
  if (provider === "gateway") {
    if (!env.AI_GATEWAY_API_KEY) return { ok: false, error: "AI_GATEWAY_API_KEY is not set" };
    return { ok: true, model: createGateway({ apiKey: env.AI_GATEWAY_API_KEY })(name), id: spec };
  }
  return { ok: false, error: `provider "${provider}" is not wired yet (role ${role})` };
}

function upper<T extends string>(s: T) {
  return s.toUpperCase() as Uppercase<T>;
}
