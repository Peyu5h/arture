import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { editPhoto } from "@/lib/edit-photo";

const seen = vi.hoisted(() => ({ files: new Map<string, unknown>(), pixels: new Map() }));
vi.mock("@/lib/blobs", () => ({
  LOCAL_PREFIX: "local:",
  blobs: { get: async (sha: string) => seen.files.get(sha), put: async () => {} },
}));
vi.mock("@/lib/auth-client", () => ({
  authClient: { signIn: { anonymous: async () => ({}) } },
}));
vi.mock("@/lib/images", () => ({
  images: { load: async (ref: string) => ({ ref, naturalWidth: 900, naturalHeight: 600 }) },
}));
vi.mock("@/lib/pixels", async (real) => ({
  ...(await real<object>()),
  sample: ({ ref }: { ref: string }) => seen.pixels.get(ref),
}));

const mine = "https://res.cloudinary.com/demo/image/upload/v1/arture/u/w/a.jpg";
const made = "https://res.cloudinary.com/demo/image/upload/s--abcdefgh--/x/v1/arture/u/w/a.webp";
type Reply = () => Response | Promise<Response>;
const wait = () => new Response("", { status: 423 });
const calls: { url: string; body: unknown }[] = [];
// what each address answers, in turn; the last answer stays
function serve(routes: Record<string, Reply[]>) {
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    calls.push({ url, body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined });
    init?.signal?.throwIfAborted();
    const answers = routes[url]!;
    return (answers.length > 1 ? answers.shift()! : answers[0]!)();
  });
}
const signed = () => Response.json({ ok: true, url: made });

beforeEach(() => {
  vi.useFakeTimers();
  calls.length = 0;
  seen.files.clear();
  seen.pixels.clear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("waits while the picture is being made, then gives its size", async () => {
  serve({ "/api/images/edit": [signed], [made]: [wait, wait, () => new Response("x")] });
  const r = editPhoto(mine, { edit: "cutout" });
  await vi.advanceTimersByTimeAsync(5000);
  expect(await r).toEqual({ ok: true, url: made, w: 900, h: 600 });
  expect(calls.filter((c) => c.url === made)).toHaveLength(3);
  expect(calls[0]!.body).toEqual({ url: mine, edit: "cutout" });
});

test("a guest is signed in on the way", async () => {
  const no = () => new Response("{}", { status: 401 });
  serve({ "/api/images/edit": [no, signed], [made]: [() => new Response("x")] });
  expect((await editPhoto(mine, { edit: "enhance" })).ok).toBe(true);
});

test("a stock photo is copied to our cloud first", async () => {
  const stock = "https://images.pexels.com/photos/123/pexels-photo-123.jpeg?w=940";
  serve({
    "/api/photos/place": [() => Response.json({ ok: true, url: mine })],
    "/api/images/edit": [signed],
    [made]: [() => new Response("x")],
  });
  expect((await editPhoto(stock, { edit: "expand", ratio: "16:9" })).ok).toBe(true);
  expect(calls[0]!.body).toMatchObject({ provider: "pexels", id: "123", url: stock });
  expect(calls[1]!.body).toEqual({ url: mine, edit: "expand", ratio: "16:9" });
});

test("a file kept here is uploaded first, or says why it cannot be edited", async () => {
  serve({ "/api/images/edit": [signed], [made]: [() => new Response("x")] });
  seen.files.set("abc", { sha: "abc", url: mine });
  expect((await editPhoto("local:abc", { edit: "cutout" })).ok).toBe(true);
  expect(await editPhoto("local:gone", { edit: "cutout" })).toMatchObject({
    ok: false,
    error: expect.stringContaining("only on the device"),
  });
  expect(await editPhoto("https://x.test/a.jpg", { edit: "cutout" })).toMatchObject({ ok: false });
});

test("says so when there was nothing by that name to erase", async () => {
  serve({ "/api/images/edit": [signed], [made]: [() => new Response("x")] });
  const flat = (v: number) => ({ width: 1, height: 1, data: [v, v, v, 255] });
  seen.pixels.set(mine, flat(100)).set(made, flat(102));
  const erase = () => editPhoto(mine, { edit: "erase", what: "the 'red' cup!" });
  expect(await erase()).toMatchObject({ error: expect.stringContaining('"the red cup"') });
  expect(calls[0]!.body).toMatchObject({ what: "the red cup" });
  seen.pixels.set(made, flat(140));
  expect((await erase()).ok).toBe(true);
});

test("reasons come through in plain words", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const refused = () => Response.json({ ok: false, error: "You have used today's photo edits." });
  serve({
    "/api/images/edit": [refused, signed],
    [made]: [() => new Response("", { status: 400 })],
  });
  const cut = () => editPhoto(mine, { edit: "cutout" });
  expect(await cut()).toEqual({ ok: false, error: "You have used today's photo edits." });
  expect(await cut()).toMatchObject({ error: expect.stringContaining("did not work") });
  serve({ "/api/images/edit": [() => Promise.reject(new TypeError("offline"))] });
  expect(await cut()).toMatchObject({ error: expect.stringContaining("connection") });
});

test("stops when told to, and gives up after a minute", async () => {
  serve({ "/api/images/edit": [signed], [made]: [wait] });
  const stop = new AbortController();
  const r = editPhoto(mine, { edit: "cutout" }, stop.signal);
  await vi.advanceTimersByTimeAsync(3000);
  stop.abort();
  expect(await r).toEqual({ ok: false, error: "Stopped." });

  const late = new AbortController();
  const patience = vi.spyOn(AbortSignal, "timeout").mockReturnValue(late.signal);
  const slow = editPhoto(mine, { edit: "cutout" });
  await vi.advanceTimersByTimeAsync(3000);
  late.abort();
  expect(await slow).toMatchObject({ error: expect.stringContaining("longer than a minute") });
  expect(patience).toHaveBeenCalledWith(60_000);
});
