// smoke: node tests/sync.smoke.mjs [host] [phase]; phase "write" then "read" across a restart
import YProvider from "y-partyserver/provider";
import * as Y from "yjs";

const host = process.argv[2] ?? "localhost:8787";
const phase = process.argv[3] ?? "write";
const room = "smoke-doc";
const open = () => {
  const doc = new Y.Doc();
  const p = new YProvider(host, room, doc, { party: "doc-room", disableBc: true });
  return new Promise((r) => p.on("sync", (ok) => ok && r({ doc, p })));
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

if (phase === "write") {
  const a = await open();
  const b = await open();
  a.doc.getMap("nodes").set("n1", "hello");
  await wait(300);
  console.log("b sees:", b.doc.getMap("nodes").get("n1"));
  a.p.destroy();
  b.p.destroy();
  await wait(1500);
} else {
  const c = await open();
  console.log("after restart:", c.doc.getMap("nodes").get("n1"));
  c.p.destroy();
}
process.exit(0);
