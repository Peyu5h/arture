import { schema } from "@arture/db";
import { sql } from "drizzle-orm";
import { server } from "./context";

// takes cost out of a shared allowance in one statement, so two requests cannot both get the
// last of it. false when there is not enough left
export async function take(period: string, who: string, cost: number, max: number) {
  const { db } = await server();
  const { usedAllowance: used } = schema;
  const rows = await db
    .insert(used)
    .values({ period, who, n: cost })
    .onConflictDoUpdate({
      target: [used.period, used.who],
      set: { n: sql`${used.n} + ${cost}` },
      setWhere: sql`${used.n} + ${cost} <= ${max}`,
    })
    .returning();
  return rows.length > 0;
}
