import { join } from "node:path";
import { createDb, type Db, schema } from "@arture/db";
import { type Auth, buildAuth } from "./auth-options";

let ready: Promise<{ db: Db; auth: Auth }> | undefined;

// one db and auth per server instance; pglite needs async setup
export function server() {
  ready ??= createDb({ migrations: join(process.cwd(), "../../packages/db/drizzle") })
    .then((db) => ({ db, auth: buildAuth(db, schema) }))
    .catch((e: unknown) => {
      ready = undefined;
      throw e;
    });
  return ready;
}
