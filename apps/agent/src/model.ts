import { createGateway } from "@ai-sdk/gateway";
import { type LanguageModel, simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";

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
  if (spec === "mock") return { ok: true, model: mockModel(), id: "mock" };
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

const usage = {
  inputTokens: { total: 0, noCache: 0, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 0, text: 0, reasoning: undefined },
};

// deterministic reply for tests, ci and local dev without spend
export function mockModel(
  text = "Hello from Arture. The agent is connected and running on the mock model.",
) {
  return new MockLanguageModelV4({
    doStream: async () => ({
      stream: simulateReadableStream({
        chunkDelayInMs: 20,
        chunks: [
          { type: "text-start", id: "t1" },
          ...text
            .split(/(?<= )/)
            .map((delta) => ({ type: "text-delta" as const, id: "t1", delta })),
          { type: "text-end", id: "t1" },
          {
            type: "finish",
            finishReason: { unified: "stop", raw: undefined },
            logprobs: undefined,
            usage,
          },
        ],
      }),
    }),
  });
}
