"use client";

import { Suspense, useEffect, useState } from "react";
import { z } from "zod";
import { Chat, type ChatProps } from "./chat";
import { DockHeader, Guard, Loading, Notice } from "./dock-chrome";

const Config = z.object({ agentHost: z.string().nullable() });

export function AskPanel(props: ChatProps) {
  const [host, setHost] = useState<string | null>();
  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((j) => setHost(Config.parse(j).agentHost))
      .catch(() => setHost(null));
  }, []);
  const idle = (
    <DockHeader
      mood={host === null ? "sad" : "idle"}
      status="Not connected"
      onClose={props.onClose}
    />
  );
  return (
    <section
      aria-label="Ask Arture"
      className="flex h-full min-h-0 flex-col"
      onKeyDown={(e) => {
        if (e.key === "Escape") props.onClose();
      }}
    >
      {host === undefined ? (
        <>
          <DockHeader mood="idle" status="Connecting" onClose={props.onClose} />
          <Loading />
        </>
      ) : host === null ? (
        <>
          {idle}
          <div className="p-3">
            <Notice title="Ask Arture is not connected on this server">
              The agent runs as its own service. Locally, start it with{" "}
              <code className="font-mono text-fg">pnpm --filter @arture/agent dev</code> and set{" "}
              <code className="font-mono text-fg">AGENT_HOST</code>; previews need the agent
              deployed.
            </Notice>
          </div>
        </>
      ) : (
        <Guard host={host} header={idle}>
          <Suspense fallback={<Loading />}>
            <Chat host={host} {...props} />
          </Suspense>
        </Guard>
      )}
    </section>
  );
}
