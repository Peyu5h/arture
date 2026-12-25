import { captionsOf } from "@arture/video";
import { useState } from "react";
import type { Session } from "../session";
import { useSession } from "../use-session";
import { Line } from "./line";
import { useSpoken } from "./spoken";
import "./spoken.css";
import { Start } from "./start";
import { Tools } from "./tools";

export function CaptionsPanel({ session }: { session: Session }) {
  useSession(session);
  const [again, setAgain] = useState(false);
  const lines = captionsOf(session.tl);
  if (!lines.length || again || session.listening)
    return (
      <Start
        session={session}
        onDone={() => setAgain(false)}
        {...(lines.length && { onBack: () => setAgain(false) })}
      />
    );
  return <Lines session={session} onAgain={() => setAgain(true)} />;
}

function Lines({ session, onAgain }: { session: Session; onAgain: () => void }) {
  const { tl } = session;
  const lines = captionsOf(tl);
  useSpoken(session);
  return (
    <>
      <Tools session={session} onAgain={onAgain} />
      <ol aria-label="Captions" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
        {lines.map((c, i) => (
          <Line
            key={c.id}
            session={session}
            clip={c}
            before={lines[i - 1]?.id}
            after={lines[i + 1]?.id}
            selected={tl.selected.includes(c.id)}
          />
        ))}
      </ol>
    </>
  );
}
