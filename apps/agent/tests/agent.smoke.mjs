// smoke: node tests/agent.smoke.mjs [host]; one chat turn over websocket on the mock model, which asks the browser to read the page first
const host = process.argv[2] ?? "localhost:8788";
const ws = new WebSocket(`ws://${host}/agents/arture-agent/smoke-${Date.now()}`);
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
