import { authClient } from "@/lib/auth-client";

async function once(): Promise<string | null> {
  const get = () => fetch("/api/agent/ticket", { credentials: "same-origin" });
  let r = await get();
  if (r.status === 401) r = await authClient.signIn.anonymous().then(get);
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
