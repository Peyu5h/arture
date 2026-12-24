import { z } from "zod";
import { authClient } from "@/lib/auth-client";
import { blobs, type LocalFile } from "@/lib/blobs";
import { Signed } from "@/server/uploads-schema";

export const cloud = { missing: [] as string[] };
const inflight = new Map<string, Promise<string | undefined>>();

// a post to our api; guests get an anonymous session the first time they need one
export async function post(path: string, body: unknown, signal?: AbortSignal) {
  const send = () =>
    fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      ...(signal && { signal }),
    });
  let r = await send();
  if (r.status === 401) r = await authClient.signIn.anonymous().then(send);
  return r.json() as Promise<unknown>;
}

async function upload(f: LocalFile): Promise<string | undefined> {
  const meta = {
    sha256: f.sha,
    mime: f.mime,
    bytes: f.bytes,
    width: f.width,
    height: f.height,
    name: f.name,
  };
  const s = Signed.parse(await post("/api/uploads/sign", meta));
  cloud.missing = s.ok ? [] : (s.missing ?? []);
  if (!s.ok) return;
  if (s.done) return s.asset.url;
  const form = new FormData();
  for (const [k, v] of Object.entries(s.fields)) form.append(k, v);
  form.append("file", f.blob);
  const r = await fetch(s.url, { method: "POST", body: form });
  const { secure_url } = z.object({ secure_url: z.string() }).parse(await r.json());
  const done = z
    .object({ ok: z.literal(true), asset: z.object({ url: z.string() }) })
    .safeParse(await post("/api/uploads/complete", { ...meta, url: secure_url }));
  return done.success ? done.data.asset.url : undefined;
}

// the cloud address of a file kept in this browser, uploading it once however many ask
export function cloudCopy(f: LocalFile): Promise<string | undefined> {
  if (f.url) return Promise.resolve(f.url);
  let going = inflight.get(f.sha);
  if (!going) {
    going = upload(f)
      .then(async (url) => {
        if (url) await blobs.put({ ...f, url });
        return url;
      })
      .catch(() => undefined)
      .finally(() => inflight.delete(f.sha));
    inflight.set(f.sha, going);
  }
  return going;
}
