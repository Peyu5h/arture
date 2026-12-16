import { authClient } from "@/lib/auth-client";

async function once(): Promise<string | null> {
  // ask for the session first: a 401 from the ticket route would land in the console
  const { data } = await authClient.getSession();
  if (!data) await authClient.signIn.anonymous();
  const r = await fetch("/api/agent/ticket", { credentials: "same-origin" });
  const body = (await r.json().catch(() => null)) as { ok?: boolean; ticket?: string } | null;
  return body?.ok && body.ticket ? body.ticket : null;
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
