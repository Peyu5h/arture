import { describe, expect, it } from "vitest";
import { trusted } from "../../src/server/auth-options";

describe("trusted origins", () => {
  it("trusts the canonical url, vercel urls and extra domains once each", () => {
    const env = {
      VERCEL_URL: "arture-abc.vercel.app",
      VERCEL_BRANCH_URL: "arture-git-main.vercel.app",
      VERCEL_PROJECT_PRODUCTION_URL: "arture.peyush.in",
      AUTH_TRUSTED_ORIGINS: "https://arture.vercel.app, https://arture.peyush.in",
    };
    expect(trusted(env, "https://arture.peyush.in")).toEqual([
      "https://arture.peyush.in",
      "https://arture-abc.vercel.app",
      "https://arture-git-main.vercel.app",
      "https://arture.vercel.app",
    ]);
  });

  it("works with nothing set", () => {
    expect(trusted({})).toEqual([]);
  });
});
