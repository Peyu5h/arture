import type { Engine } from "@arture/engine";
import { CardAction, ChangeRow, UserBubble } from "@arture/ui/agent";
import { type ReactNode, useSyncExternalStore } from "react";
import { DeckCard } from "./deck/card";
import { isBare } from "./deck/slides";
import type { Studio } from "./deck/studio";
import type { DeckEntry, SlideEntry, useDeck } from "./deck/use-deck";
import { explain } from "./explain";
import { Message } from "./message";
import type { Shown } from "./showcase/use-showcase";

// something done from the chat without the agent: a typed command, a draft that was picked.
// at is how many messages came before it, mark the design as it was
export type Note = {
  id: string;
  at: number;
  text: string;
  reply: string;
  ok: boolean;
  mark?: unknown;
};
export type Local = Note | Shown | DeckEntry | SlideEntry;

const DID = { redo: "Redrew the slide", layout: "Laid it out anew", rewrite: "Rewrote the slide" };

// one slide on its way to a new version. only the newest wish for a slide is still open
function SlideLine({
  l,
  newest,
  crew,
  back,
}: {
  l: SlideEntry;
  newest: boolean;
  crew: Studio;
  back: ReactNode;
}) {
  const { work } = crew;
  const all = useSyncExternalStore(work.subscribe, work.get, work.get);
  const { state = "stopped", doing, error } = (newest && all.get(l.page)) || {};
  if (newest && (state === "waiting" || state === "drawing"))
    return <ChangeRow state="running" label={doing ?? "Thinking"} />;
  if (newest && state === "stopped")
    return <ChangeRow state="skipped" label="Kept the slide as it was" />;
  if (state !== "failed") return <ChangeRow state="done" label={DID[l.what]} action={back} />;
  const again = <CardAction onClick={() => crew.remake(l.page, l)}>Try again</CardAction>;
  return <ChangeRow state="failed" label={explain(error ?? {}).text} action={again} />;
}

// an entry of the conversation that did not go through the agent
export function LocalEntry({
  l,
  newest,
  engine,
  deck,
  work,
  back,
  onHover,
  onShow,
}: {
  l: Local;
  // nothing was asked of the same slide after it
  newest: boolean;
  engine: Engine;
  deck: ReturnType<typeof useDeck>;
  // the example that is playing
  work: { id: string; since: number } | null;
  back: ReactNode;
  onHover: (ids: string[] | null) => void;
  onShow: (page: string) => void;
}) {
  const answer = () => {
    if ("m" in l)
      return (
        <Message
          m={l.m}
          onHover={onHover}
          running={work?.id === l.id}
          waiting={false}
          since={work?.since ?? 0}
          took={undefined}
          note="Saved example"
          back={back}
        />
      );
    if ("deck" in l)
      return (
        <DeckCard
          deck={l.deck}
          studio={deck.crew}
          there={(page) => !!page && engine.store.has(page) && !isBare(engine, page)}
          back={back}
          onMake={() => deck.make(l)}
          onAgain={(i) => deck.again(l, i)}
          onShow={onShow}
          onClose={() => deck.close(l)}
        />
      );
    if ("page" in l) return <SlideLine l={l} newest={newest} crew={deck.crew} back={back} />;
    return (
      <ChangeRow state={l.ok ? "instant" : "failed"} label={l.reply} action={"mark" in l && back} />
    );
  };
  return (
    <>
      <UserBubble>{l.text}</UserBubble>
      {answer()}
    </>
  );
}
