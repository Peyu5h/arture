// short-lived agent tickets: the web app signs one per session, the agent worker checks it.
// format: <user>.<expiry ms>.<hmac-sha256 base64url>; webcrypto, so it runs in node and workers
const enc = new TextEncoder();
const TTL = 10 * 60_000;

async function sign(secret: string, data: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
  return btoa(String.fromCharCode(...mac))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

export async function issueTicket(secret: string, user: string, now = Date.now()) {
  const body = `${user}.${now + TTL}`;
  return `${body}.${await sign(secret, body)}`;
}

export async function checkTicket(
  secret: string,
  ticket: string | null,
  now = Date.now(),
): Promise<{ ok: true; user: string } | { ok: false; error: string }> {
  const [user, exp, mac] = (ticket ?? "").split(".");
  if (!user || !exp || !mac) return { ok: false, error: "missing ticket" };
  if (Number(exp) < now) return { ok: false, error: "ticket expired" };
  const want = await sign(secret, `${user}.${exp}`);
  // constant-time compare
  let diff = want.length ^ mac.length;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ (mac.charCodeAt(i) || 0);
  return diff ? { ok: false, error: "bad ticket" } : { ok: true, user };
}
