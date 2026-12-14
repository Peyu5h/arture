import { describe, expect, it } from "vitest";
import { liveModel, roleSpec } from "../src/models";

describe("models", () => {
  it("stays on the mock unless live", () => {
    expect(roleSpec("worker", { AI_ROLE_WORKER: "azure:gpt-5-mini" })).toBe("mock");
    expect(roleSpec("worker", { AI_LIVE: "1", AI_ROLE_WORKER: "azure:gpt-5-mini" })).toBe(
      "azure:gpt-5-mini",
    );
  });

  it("names the missing azure keys", () => {
    const r = liveModel("azure:gpt-5-mini", {});
    expect(r.ok).toBe(false);
  });

  it("builds an azure deployment model", () => {
    const r = liveModel("azure:gpt-5-mini", {
      AZURE_OPENAI_ENDPOINT: "https://example.services.ai.azure.com/",
      AZURE_OPENAI_API_KEY: "test",
    });
    expect(r.ok && r.id).toBe("azure:gpt-5-mini");
  });
});
