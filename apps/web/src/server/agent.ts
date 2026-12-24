// read at runtime so one build can point at a local, preview or production agent
export const agentHost = () =>
  process.env.AGENT_HOST ?? (process.env.NODE_ENV === "development" ? "localhost:8788" : null);
