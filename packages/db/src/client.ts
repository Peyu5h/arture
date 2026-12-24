import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { neon } from "@neondatabase/serverless";
import { drizzle as neonDrizzle } from "drizzle-orm/neon-http";
import { drizzle as pgliteDrizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "./schema";

// neon over http has no transactions, so neither has the type
export type Db =
  | Omit<ReturnType<typeof pgliteDrizzle<typeof schema>>, "transaction">
  | Omit<ReturnType<typeof neonDrizzle<typeof schema>>, "transaction">;

// postgres url: neon over http (vercel). otherwise pglite: a dir path, or memory when unset
export async function createDb({
  url = process.env.DATABASE_URL,
  dir = process.env.PGLITE_DIR,
  migrations,
}: {
  url?: string;
  dir?: string;
  migrations: string;
}): Promise<Db> {
  if (url && /^postgres(ql)?:\/\//.test(url)) return neonDrizzle({ client: neon(url), schema });
  if (dir) mkdirSync(dir, { recursive: true });
  const db = pgliteDrizzle({ client: new PGlite(dir || undefined), schema });
  await migrate(db, { migrationsFolder: migrations });
  return db;
}
