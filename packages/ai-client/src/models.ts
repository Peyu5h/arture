import { createGateway } from "@ai-sdk/gateway";
import { createGoogle } from "@ai-sdk/google";
import type { LanguageModel } from "ai";

export const ROLES = ["router", "worker", "critic", "pro", "fast"] as const;
export type Role = (typeof ROLES)[number];
export type ModelEnv = Partial<Record<`AI_ROLE_${Uppercase<Role>}`, string>> & {
  AI_LIVE?: string;
  AI_GATEWAY_API_KEY?: string;
  GEMINI_API_KEY?: string;
};
export type Live = { ok: true; model: LanguageModel; id: string } | { ok: false; error: string };

// the spec a role runs on: mock unless AI_LIVE=1 and the role is configured
export function roleSpec(role: Role, env: ModelEnv) {
  return env.AI_LIVE === "1"
    ? (env[`AI_ROLE_${role.toUpperCase() as Uppercase<Role>}`] ?? "mock")
    : "mock";
}

// role strings: gateway:<provider>/<model> | google:<model>
export function liveModel(spec: string, env: ModelEnv): Live {
  const [provider, ...rest] = spec.split(":");
  const name = rest.join(":");
  if (provider === "gateway") {
    if (!env.AI_GATEWAY_API_KEY) return { ok: false, error: "AI_GATEWAY_API_KEY is not set" };
    return { ok: true, model: createGateway({ apiKey: env.AI_GATEWAY_API_KEY })(name), id: spec };
  }
  if (provider === "google") {
    if (!env.GEMINI_API_KEY) return { ok: false, error: "GEMINI_API_KEY is not set" };
    return { ok: true, model: createGoogle({ apiKey: env.GEMINI_API_KEY })(name), id: spec };
  }
  return { ok: false, error: `provider "${provider}" is not wired yet` };
}
