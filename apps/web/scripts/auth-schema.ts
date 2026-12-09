// entry for `auth generate`: options only, no live database
import { drizzle } from "drizzle-orm/pglite";
import { buildAuth } from "../src/server/auth-options";

export const auth = buildAuth(drizzle.mock(), {}, { BETTER_AUTH_SECRET: "schema-generation-only" });
