import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
  test: {
    testTimeout: 30_000,
    include: ["tests/**/*.test.ts"],
    env: {
      BETTER_AUTH_SECRET: "test-secret-0123456789abcdefghijklmnop",
      BETTER_AUTH_URL: "http://localhost:3000",
      DATABASE_URL: "",
      PGLITE_DIR: "",
    },
  },
});
