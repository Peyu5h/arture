import { DurableObject } from "cloudflare:workers";

// one count for the whole site. guests need no account, so without it anyone could run up the
// bill of the strong model; past it, design work carries on with the fast one until midnight utc
export class Allowance extends DurableObject {
  async take(max: number) {
    const day = new Date().toISOString().slice(0, 10);
    const now = await this.ctx.storage.get<{ day: string; n: number }>("used");
    const n = now?.day === day ? now.n : 0;
    if (n >= max) return false;
    await this.ctx.storage.put("used", { day, n: n + 1 });
    return true;
  }
}
