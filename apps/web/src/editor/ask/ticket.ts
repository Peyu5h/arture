import { z } from "zod";
import { authClient } from "@/lib/auth-client";

const Reply = z.object({ ok: z.literal(true), ticket: z.string().nullable() });

async function ask() {
  const r = await fetch("/api/agent/ticket", { credentials: "same-origin" });
  return Reply.parse(await r.json()).ticket;
}

async function once() {
  const ticket = await ask();
  if (ticket) return ticket;
  await authClient.signIn.anonymous();
  return ask();
}

// a signed ticket for the agent worker; guests get an anonymous session the first time
export async function agentTicket(): Promise<Record<string, string>> {
  for (let i = 0; i < 3; i++) {
    const ticket = await once().catch(() => null);
    if (ticket) return { ticket };
    await new Promise((r) => setTimeout(r, 500 * 2 ** i));
  }
  return {};
}
