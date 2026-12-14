// smoke: node tests/agent.smoke.mjs [host]; one chat turn over websocket on the mock model, which asks the browser to read the page first
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";

const host = process.argv[2] ?? "localhost:8788";
// same ticket the web app signs (packages/ai-client/src/ticket.ts)
const secret =
  process.env.WS_TICKET_SECRET ??
  readFileSync(new URL("../.dev.vars", import.meta.url), "utf8").match(
    /^WS_TICKET_SECRET="?([^"\n]+)/m,
  )?.[1];
const body = `smoke.${Date.now() + 600_000}`;
const ticket = `${body}.${createHmac("sha256", secret).update(body).digest("base64url")}`;
const scheme = host.startsWith("localhost") ? "ws" : "wss";
const ws = new WebSocket(
  `${scheme}://${host}/agents/arture-agent/smoke-${Date.now()}?ticket=${ticket}`,
);
const messages = [{ id: "u1", role: "user", parts: [{ type: "text", text: "hi" }] }];
let tool = "";
let text = "";
const timer = setTimeout(() => {
  console.error("timeout, got:", text);
  process.exit(1);
}, 15000);
ws.onopen = () =>
  ws.send(
    JSON.stringify({
      type: "cf_agent_use_chat_request",
      id: "r1",
      init: { method: "POST", body: JSON.stringify({ messages, trigger: "submit-message" }) },
    }),
  );
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.type !== "cf_agent_use_chat_response") return;
  for (const line of String(m.body ?? "").split("\n")) {
    const chunk = line.startsWith("{") ? JSON.parse(line) : null;
    if (chunk?.type === "text-delta") text += chunk.delta;
    if (chunk?.type === "tool-input-available") tool = chunk.toolName;
  }
  if (m.done) {
    clearTimeout(timer);
    console.log("tool:", tool, "reply:", text);
    ws.close();
    process.exit(tool === "read_doc" ? 0 : 1);
  }
};
