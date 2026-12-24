"use client";

import {
  Answered,
  AssistantTurn,
  CardAction,
  ChangeRow,
  ConfirmCard,
  ContextChip,
  Conversation,
  Elapsed,
  FollowUps,
  Mascot,
  type Mood,
  PromptInput,
  QuestionCard,
  QueueTray,
  Response,
  RunCard,
  type RunPhase,
  Starters,
  Thinking,
  UserBubble,
} from "@arture/ui/agent";
import { Layers } from "lucide-react";
import { type ReactNode, useState } from "react";
import { DockHeader } from "@/editor/ask/dock-chrome";

const MOODS: Mood[] = ["idle", "typing", "thinking", "working", "asking", "happy", "sad"];
const none = () => {};
const PICTURE = "/thumbs/night-shift.webp";
const PLAN = ["Find a gritty gym photo", "Build around the free trial", "Check it reads from afar"];
const plan = (at: number, doing?: string): RunPhase[] =>
  PLAN.map((label, i) => ({
    label,
    state: i < at ? "done" : i === at ? "active" : "next",
    ...(i === at && doing && { doing }),
  }));

function Dock({
  mood,
  status,
  children,
  foot,
}: {
  mood: Mood;
  status: string;
  children: ReactNode;
  foot?: ReactNode;
}) {
  return (
    <section className="flex h-[640px] w-[380px] flex-col border border-border bg-surface">
      <DockHeader mood={mood} status={status} onClose={none} onStyles={none} />
      <Conversation>{children}</Conversation>
      {foot ?? <Box />}
    </section>
  );
}

function Box({ running, text = "" }: { running?: boolean; text?: string }) {
  const [draft, setDraft] = useState(text);
  return (
    <PromptInput
      value={draft}
      onChange={setDraft}
      onSubmit={none}
      onStop={none}
      running={!!running}
      disabled={!draft.trim()}
      placeholder={
        running ? "Add the next change, it runs after this one" : "Describe a design or a change"
      }
    >
      <ContextChip icon={<Layers size={13} strokeWidth={1.5} />} label="Whole page" />
    </PromptInput>
  );
}

const ASK = <UserBubble>Poster for a boxing gym's free trial week, 5 to 11 January</UserBubble>;

// every state of the agent panel at its real size, for review and screenshots
export function AgentGallery() {
  return (
    <main className="flex min-h-dvh flex-wrap items-start gap-4 bg-canvas p-6 text-fg">
      <Dock mood="idle" status="Ready">
        <Starters
          greeting="What are we making?"
          sub="Describe it and watch it take shape on the canvas."
          onPick={none}
          starters={[
            { title: "A poster for a late-night jazz session", prompt: "" },
            { title: "An Instagram post for a weekend bakery sale", prompt: "" },
            { title: "Three options for a summer festival", prompt: "" },
          ]}
        />
      </Dock>
      <Dock
        mood="working"
        status="Editing the canvas"
        foot={
          <>
            <QueueTray
              items={[
                { id: "1", text: "Then make a square version" },
                { id: "2", text: "And translate it to Spanish" },
              ]}
              onRemove={none}
            />
            <Box running />
          </>
        }
      >
        {ASK}
        <AssistantTurn>
          <RunCard
            title="Southside Boxing Club poster"
            running
            meta={<Elapsed since={Date.now() - 12_000} />}
            phases={plan(1, "Drawing, 8 layers so far")}
          />
        </AssistantTurn>
      </Dock>
      <Dock mood="happy" status="Done">
        {ASK}
        <AssistantTurn>
          <RunCard
            title="Southside Boxing Club poster"
            running={false}
            meta="13 layers · 29s"
            picture={PICTURE}
            action={<CardAction onClick={none}>Undo</CardAction>}
            phases={plan(3)}
          />
          <Response>
            A bold poster for **Free Trial Week** with a dramatic portrait and a coral date band
            that reads at a glance.
          </Response>
        </AssistantTurn>
        <FollowUps
          items={["Try other styles", "Different photo", "Bolder"].map((label) => ({
            label,
            onPick: none,
          }))}
        />
        <UserBubble>make the heading 10% smaller</UserBubble>
        <AssistantTurn>
          <ChangeRow
            state="done"
            label="Smaller heading"
            action={<CardAction onClick={none}>Undo</CardAction>}
          />
          <Response>Done, the heading is about 10% smaller now.</Response>
        </AssistantTurn>
      </Dock>
      <Dock
        mood="asking"
        status="Waiting for you"
        foot={
          <QuestionCard
            questions={[
              {
                q: "Which offer should lead the poster?",
                options: ["20% off everything", "Buy one, get one", "Free delivery"],
                recommended: 0,
              },
              { q: "When does it run?", kind: "date" },
              { q: "Any colour you want in it?", kind: "color" },
              { q: "What should we include?", kind: "many", options: ["Address", "Hours", "Logo"] },
            ]}
            onAnswer={none}
          />
        }
      >
        <UserBubble>Poster for the bakery sale</UserBubble>
        <Answered
          questions={[{ q: "Which offer should lead?" }, { q: "When does it run?" }]}
          answers={["20% off everything", "2027-01-09"]}
        />
        <Thinking />
      </Dock>
      <Dock
        mood="asking"
        status="Waiting for you"
        foot={
          <ConfirmCard
            title="Clear the page?"
            summary="Delete 4 layers: Banner, Sticker, Sticker 2, Footer"
            // biome-ignore lint/performance/noImgElement: static preview
            before={<img src={PICTURE} alt="" className="max-h-full" />}
            after={<div className="h-full w-3/5 rounded-[2px] bg-white" />}
            onApprove={none}
            onReject={none}
          />
        }
      >
        <UserBubble>clear the page</UserBubble>
      </Dock>
      <section className="grid w-[380px] grid-cols-4 gap-4 border border-border bg-surface p-4">
        {MOODS.map((m) => (
          <figure key={m} className="flex flex-col items-center gap-1">
            <Mascot mood={m} size={44} />
            <figcaption className="text-2xs text-fg-muted">{m}</figcaption>
          </figure>
        ))}
      </section>
    </main>
  );
}
