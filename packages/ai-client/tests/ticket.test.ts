import { describe, expect, it } from "vitest";
import { checkTicket, issueTicket } from "../src/ticket";

describe("agent tickets", () => {
  it("accepts a fresh ticket and names its user", async () => {
    const t = await issueTicket("s3cret", "user_1");
    expect(await checkTicket("s3cret", t)).toEqual({ ok: true, user: "user_1" });
  });

  it("refuses a wrong secret, a tampered user, an expired or a missing ticket", async () => {
    const t = await issueTicket("s3cret", "user_1", 0);
    expect((await checkTicket("other", t, 0)).ok).toBe(false);
    expect((await checkTicket("s3cret", t.replace("user_1", "user_2"), 0)).ok).toBe(false);
    expect((await checkTicket("s3cret", t, 11 * 60_000)).ok).toBe(false);
    expect((await checkTicket("s3cret", null)).ok).toBe(false);
  });
});
