import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

// runs on the vercel build against neon; local dev migrates pglite in createDb instead
const url = process.env.DATABASE_URL;
if (!url || !/^postgres(ql)?:\/\//.test(url)) {
  console.log("db:migrate skipped, no postgres DATABASE_URL");
  // the live site would run on tables that were never made
  process.exit(process.env.VERCEL_ENV === "production" ? 1 : 0);
}
await migrate(drizzle({ client: neon(url) }), {
  migrationsFolder: new URL("../drizzle", import.meta.url).pathname,
  migrationsTable: "arture_migrations",
});
console.log("db:migrate done");
