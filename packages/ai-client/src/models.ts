import { createAzure } from "@ai-sdk/azure";
import { createGateway } from "@ai-sdk/gateway";
import { createGoogle } from "@ai-sdk/google";
import { type LanguageModel, wrapLanguageModel } from "ai";

export const ROLES = ["router", "worker", "critic", "pro", "fast", "fallback"] as const;
export type Role = (typeof ROLES)[number];
export type ModelEnv = Partial<Record<`AI_ROLE_${Uppercase<Role>}`, string>> & {
  AI_LIVE?: string;
  AI_GATEWAY_API_KEY?: string;
  GEMINI_API_KEY?: string;
  AZURE_OPENAI_ENDPOINT?: string;
  AZURE_OPENAI_API_KEY?: string;
  // speech to text is no language model, so it is not one of the roles above
  AI_ROLE_SPEECH?: string;
  GROQ_API_KEY?: string;
};
export type Live = { ok: true; model: LanguageModel; id: string } | { ok: false; error: string };

// the spec a role runs on: mock unless AI_LIVE=1 and the role is configured
export function roleSpec(role: Role, env: ModelEnv) {
  return env.AI_LIVE === "1"
    ? (env[`AI_ROLE_${role.toUpperCase() as Uppercase<Role>}`] ?? "mock")
    : "mock";
}

// role strings: gateway:<provider>/<model> | google:<model> | azure:<deployment>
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
  if (provider === "azure") {
    const { AZURE_OPENAI_ENDPOINT: url, AZURE_OPENAI_API_KEY: apiKey } = env;
    if (!url || !apiKey)
      return { ok: false, error: "AZURE_OPENAI_ENDPOINT or AZURE_OPENAI_API_KEY is not set" };
    // the v1 api needs no api-version; the model name is the deployment name
    const baseURL = `${url.replace(/\/+$/, "")}/openai/v1`;
    return { ok: true, model: createAzure({ baseURL, apiKey })(name), id: spec };
  }
  return { ok: false, error: `provider "${provider}" is not wired yet` };
}

export type V4Model = Extract<
  Parameters<typeof wrapLanguageModel>[0]["model"],
  { specificationVersion: "v4" }
>;

// the main model answers; if its request fails before any output, the backup answers instead
export function withFallback(
  main: V4Model,
  backup: V4Model,
  note: (e: unknown) => void = () => {},
) {
  return wrapLanguageModel({
    model: main,
    middleware: {
      specificationVersion: "v4",
      wrapGenerate: async ({ doGenerate, params }) => {
        try {
          return await doGenerate();
        } catch (e) {
          note(e);
          return backup.doGenerate(params);
        }
      },
      wrapStream: async ({ doStream, params }) => {
        try {
          return await doStream();
        } catch (e) {
          note(e);
          return backup.doStream(params);
        }
      },
    },
  });
}

type Stream = Awaited<ReturnType<V4Model["doStream"]>>["stream"];
type Part = Stream extends ReadableStream<infer P> ? P : never;
const TALK = { remarks: 4, thoughts: 40 };

// a model that must use a tool but thinks it is done can go on saying so until its tokens run
// out. a step that has only talked for this long ends there
export function endsTalk(model: V4Model) {
  return wrapLanguageModel({
    model,
    middleware: {
      specificationVersion: "v4",
      wrapStream: async ({ doStream }) => {
        const { stream, ...rest } = await doStream();
        const left = { ...TALK };
        const talk = new TransformStream<Part, Part>({
          transform(part, out) {
            out.enqueue(part);
            if (part.type === "text-end") left.remarks--;
            if (part.type === "reasoning-end") left.thoughts--;
            if (left.remarks > 0 && left.thoughts > 0) return;
            const [inputTokens, outputTokens] = [
              { total: undefined, noCache: undefined, cacheRead: undefined, cacheWrite: undefined },
              { total: undefined, text: undefined, reasoning: undefined },
            ];
            const finishReason = { unified: "stop", raw: "talk" } as const;
            out.enqueue({ type: "finish", finishReason, usage: { inputTokens, outputTokens } });
            out.terminate();
          },
        });
        return { ...rest, stream: stream.pipeThrough(talk) };
      },
    },
  });
}
