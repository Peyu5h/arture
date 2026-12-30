"use client";

import { useChat } from "@ai-sdk/react";
import { pieceOf } from "@arture/ai-client/piece";
import { applyOps, copyOps, type Engine, LOCAL } from "@arture/engine";
import { Button } from "@arture/ui";
import { CardAction, Option, OptionSkeleton, Options } from "@arture/ui/agent";
import { X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { brandFor } from "./brand";
import { subject } from "./brief";
import { type Draft as Drafter, drafter, stateOf } from "./designer";
import { direct } from "./draft-line";
import { Live, Stage } from "./draft-stage";
import { explain } from "./explain";
import { keepPhotos } from "./tools";

const TEAM = [0, 1, 2];

function Draft({
  d,
  shown,
  onShow,
  onUse,
  onOver,
  onDrawn,
}: {
  d: Drafter;
  shown: boolean;
  onShow: () => void;
  onUse: () => void;
  onOver: (d: Drafter, over: boolean) => void;
  onDrawn: (d: Drafter) => void;
}) {
  const { messages, status, error } = useChat({ chat: d.chat, throttle: 50 });
  useEffect(() => d.draw(messages), [d, messages]);
  const { doing, drawn } = stateOf(d, messages, status, error);
  useEffect(() => onOver(d, !doing), [onOver, d, doing]);
  useEffect(() => {
    if (drawn) onDrawn(d);
  }, [onDrawn, d, drawn]);
  const { name, idea } = d.direction;
  const stuck = !doing && (error || !drawn) ? explain(error ?? {}) : null;
  const { w, h } = d.engine.store.get(d.page)!;
  return (
    <Option
      name={name}
      idea={idea}
      ratio={w / h}
      selected={shown}
      onSelect={onShow}
      picture={<Live d={d} size={480} className="size-full" />}
      doing={doing ?? undefined}
      note={stuck && drawn ? "Stopped before it was finished." : stuck?.text}
      actions={
        <>
          {!doing && drawn && (
            <Button
              variant={shown ? "primary" : "secondary"}
              aria-label={`Use the ${name} draft`}
              onClick={onUse}
              // a phone has the one under the canvas
              className="pointer-events-auto max-md:hidden"
            >
              Use this
            </Button>
          )}
          {stuck?.retry && (
            <Button
              aria-label={`Try the ${name} draft again`}
              onClick={d.again}
              className="pointer-events-auto"
            >
              Try again
            </Button>
          )}
        </>
      }
    />
  );
}

// three designers on the same brief at once; picking one puts its page on yours in one undo step
export function DraftPicker(p: {
  engine: Engine;
  pageId: string;
  host: string;
  docId: string;
  brief: string;
  // mark is the design as it was before the pick
  onUse: (label: string, mark: unknown) => void;
  onClose: () => void;
}) {
  const { engine, pageId, host, docId, onUse, onClose } = p;
  const [brief] = useState(() => {
    const asked = subject(p.brief);
    const brand = brandFor(asked, pieceOf(asked), true);
    return brand ? `${asked}\n\n${brand}` : asked;
  });
  const [page] = useState(() => {
    const { w, h } = engine.store.get(pageId) ?? { w: 1080, h: 1080 };
    return { w, h };
  });
  const [team, setTeam] = useState<Drafter[]>([]);
  const [round, setRound] = useState(1);
  const [over, setOver] = useState<ReadonlySet<Drafter>>(new Set());
  const [asked, setAsked] = useState<Drafter>();

  const onOver = useCallback((d: Drafter, yes: boolean) => {
    setOver((all) => {
      if (all.has(d) === yes) return all;
      const next = new Set(all);
      if (yes) next.add(d);
      else next.delete(d);
      return next;
    });
  }, []);

  // until someone asks for another, the canvas is with the one that draws first
  const onDrawn = useCallback((d: Drafter) => setAsked((now) => now ?? d), []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a round is asked for once
  useEffect(() => {
    const quit = new AbortController();
    const hired: Drafter[] = [];
    const seen = team.map(({ direction: d }) => `${d.name}: ${d.idea}`);
    // a dev double mount cancels the first start, so nobody is asked twice
    const t = setTimeout(() =>
      direct(
        { host, docId },
        { brief, page, seen },
        (direction, size) => {
          const d = drafter({ host, docId }, direction, brief, size);
          hired.push(d);
          d.start();
          setTeam((all) => [...all, d]);
        },
        quit.signal,
      ),
    );
    return () => {
      clearTimeout(t);
      quit.abort();
      for (const d of hired) d.stop();
    };
  }, [round]);

  const shown = asked ?? team[(round - 1) * 3];
  const busy = team.length < round * 3 || over.size < team.length;
  const use = (d: Drafter) => {
    const from = d.engine.store.get(d.page);
    if (from?.type !== "page") return;
    const { background, w, h } = from;
    const { name } = d.direction;
    const ops = [
      { op: "update", id: pageId, props: { background, w, h } },
      ...copyOps(d.engine.store, d.page, pageId),
    ];
    // a batch holds 60 ops, so a rich design lands in several, grouped into one undo step
    const ids: Record<string, string> = {};
    const mark = engine.history.mark();
    engine.history.beginGroup();
    for (let i = 0; i < ops.length; i += 60)
      applyOps(
        engine,
        { label: `Draft: ${name}`, ops: ops.slice(i, i + 60) },
        { origin: LOCAL, ids },
      );
    engine.history.endGroup();
    void keepPhotos(engine);
    onUse(name, mark);
  };
  return (
    <>
      <Options
        title={busy ? "Three designers at work" : "Pick one to go on with"}
        busy={busy}
        close={
          <button
            type="button"
            aria-label="Close drafts"
            onClick={onClose}
            className="grid size-7 place-items-center rounded-[6px] text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
          >
            <X size={14} strokeWidth={1.5} />
          </button>
        }
        more={
          !busy && (
            <CardAction
              onClick={() => {
                setAsked(undefined);
                setRound(round + 1);
              }}
            >
              Three more ideas
            </CardAction>
          )
        }
      >
        {team.map((d) => (
          <Draft
            key={d.page}
            d={d}
            shown={d === shown}
            onShow={() => setAsked(d)}
            onUse={() => use(d)}
            onOver={onOver}
            onDrawn={onDrawn}
          />
        ))}
        {TEAM.slice(team.length - (round - 1) * 3).map((i) => (
          <OptionSkeleton key={i} ratio={page.w / page.h} />
        ))}
      </Options>
      {shown && <Stage team={team} d={shown} onShow={setAsked} onUse={() => use(shown)} />}
    </>
  );
}
