import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

// runs on the vercel build against neon; local dev migrates pglite in createDb instead
const url = process.env.DATABASE_URL;
if (!url || !/^postgres(ql)?:\/\//.test(url)) {
  console.log("db:migrate skipped, no postgres DATABASE_URL");
  process.exit(0);
}
const TABLES = [
  "assets",
  "documents",
  "folders",
  "passkey",
  "invitation",
  "member",
  "organization",
  "verification",
  "account",
  "session",
  "user",
];
const JOURNAL = "arture_migrations";
const sql = neon(url);
// first run on a shared database: the owner chose to drop leftover tables with our names
const [{ ok }] = await sql.query(
  "select to_regclass('drizzle.arture_migrations') is not null as ok",
);
if (!ok) {
  const rows = await sql.query(
    "select tablename from pg_tables where schemaname = 'public' and tablename = any($1)",
    [TABLES],
  );
  for (const { tablename } of rows) {
    await sql.query(`drop table if exists "${tablename}" cascade`);
    console.log(`db:migrate dropped leftover table ${tablename}`);
  }
}
await migrate(drizzle({ client: sql }), {
  migrationsFolder: new URL("../drizzle", import.meta.url).pathname,
  migrationsTable: JOURNAL,
});
console.log("db:migrate done");
