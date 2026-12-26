"use client";

import type { PieceBrief } from "@arture/ai-client/piece";
import {
  Component,
  type ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { z } from "zod";
import { localDocs } from "@/lib/local-docs";
import type { Start } from "./piece/start";
import type { Session } from "./session";

const Config = z.object({ agentHost: z.string().nullable() });
const nothing = () => {};

// what the panel shows before there is a line to the agent
const quiet = (busy: boolean, since: number): Session => ({
  up: false,
  down: false,
  error: undefined,
  messages: [],
  last: undefined,
  ask: undefined,
  busy,
  since,
  writing: false,
  layers: [],
  send: nothing,
  retry: nothing,
  stop: nothing,
  answer: nothing,
  approve: nothing,
  decline: nothing,
});

// a request, with what is known about the piece it is for
export type Request = {
  text: string;
  piece?: PieceBrief | undefined;
  // the library design on the page it begins from
  start?: Start | undefined;
};
export type LineProps = {
  host: string;
  take: () => Request | null;
  onChange: (s: Session) => void;
};

// the line to the agent opens with the first words typed, so that it is up when they are sent, or
// at once where a request was made before: the panel is there for everyone, and someone who only
// looks should cost nothing
export function useLink(docId: string, line: (p: LineProps) => ReactNode) {
  const [past] = useState(() => !!localDocs.get(docId)?.chat);
  const [awake, setAwake] = useState(past);
  // null when this server has no agent
  const [host, setHost] = useState<string | null>();
  const [live, setLive] = useState<Session | null>(null);
  const [failed, setFailed] = useState(false);
  const [first, setFirst] = useState<(Request & { since: number }) | null>(null);
  const waiting = useRef<Request | null>(null);
  useEffect(() => {
    if (!awake) return;
    fetch("/api/config")
      .then((r) => r.json())
      .then((j) => setHost(Config.parse(j).agentHost))
      .catch(() => setHost(null));
  }, [awake]);
  // taken once, by the session, as soon as it is up
  const take = useCallback(() => {
    const request = waiting.current;
    waiting.current = null;
    return request;
  }, []);

  const wake = () => setAwake(true);
  const sending = live?.messages.length || host === null || failed ? null : first;
  const idle = useMemo(() => quiet(!!sending, sending?.since ?? 0), [sending]);
  const session: Session = live && !sending ? live : { ...idle, down: failed || !!live?.down };
  return {
    host,
    wake,
    // sent, and not in the conversation yet
    waiting: sending,
    // an earlier conversation on its way
    loading: past && !live && !first && host !== null && !failed,
    session: {
      ...session,
      send(text: string, piece?: PieceBrief, start?: Start) {
        localDocs.update(docId, { chat: true });
        if (live) return live.send(text, piece, start);
        waiting.current = { text, piece, start };
        setFirst({ text, piece, start, since: Date.now() });
        setFailed(false);
        wake();
      },
      stop() {
        waiting.current = null;
        setFirst(null);
        live?.stop();
      },
    },
    line: awake && host && !failed && (
      <Guard
        onFail={() => {
          setLive(null);
          setFailed(true);
        }}
      >
        <Suspense fallback={null}>{line({ host, take, onChange: setLive })}</Suspense>
      </Guard>
    ),
    retry: () => setFailed(false),
  };
}

// loading the history throws when the agent is down; the editor carries on
class Guard extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch() {
    this.props.onFail();
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}
