"use client";

import {
  AssistantTurn,
  ConfirmCard,
  ContextChip,
  Mascot,
  type Mood,
  PlanCard,
  PromptInput,
  QuestionCard,
  Response,
  Shimmer,
  Starters,
  Steps,
  UserBubble,
} from "@arture/ui/agent";
import { BookOpen, Brush, ImagePlus, Languages, Layers, PenLine, Plug, Type } from "lucide-react";
import { type ReactNode, useState } from "react";

const MOODS: Mood[] = ["idle", "typing", "thinking", "working", "asking", "happy", "sad"];
const i = { size: 14, strokeWidth: 1.5 };

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex w-[360px] flex-col gap-3 rounded-[10px] border border-border bg-bg p-3">
      <h2 className="text-2xs text-fg-subtle uppercase tracking-wide">{title}</h2>
      {children}
    </section>
  );
}

export function AgentGallery() {
  const [draft, setDraft] = useState("");
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(2);
  return (
    <main className="flex min-h-dvh flex-wrap items-start gap-4 bg-canvas p-6 text-fg">
      <Panel title="Mascot">
        <div className="grid grid-cols-4 gap-3">
          {MOODS.map((m) => (
            <figure key={m} className="flex flex-col items-center gap-1">
              <Mascot mood={m} size={44} />
              <figcaption className="text-2xs text-fg-muted">{m}</figcaption>
            </figure>
          ))}
        </div>
      </Panel>
      <Panel title="Empty">
        <Starters
          greeting="What are we making?"
          sub="It lands on the canvas as I work."
          onPick={setDraft}
          starters={[
            {
              title: "Weekend sale poster",
              prompt: "Make a weekend sale poster",
              icon: <Brush {...i} />,
            },
            {
              title: "Spanish headline",
              prompt: "Translate the headline to Spanish",
              icon: <Languages {...i} />,
            },
            { title: "Rewrite the copy", prompt: "Rewrite the copy", icon: <PenLine {...i} /> },
            { title: "Add a photo", prompt: "Add a photo", icon: <ImagePlus {...i} /> },
          ]}
          commands={["center", "dark mode", "undo"]}
        />
        <PromptInput
          value={draft}
          onChange={setDraft}
          onSubmit={() => setRunning(true)}
          onStop={() => setRunning(false)}
          running={running}
          disabled={!draft.trim()}
          placeholder="Describe what to make or change"
          chips={
            <ContextChip
              icon={<Layers size={11} strokeWidth={1.5} />}
              label="Heading +2"
              onClear={() => {}}
            />
          }
          hint={draft ? "Enter to send" : null}
        />
      </Panel>
      <Panel title="Turn">
        <UserBubble>Make a poster for a weekend sale at my bakery</UserBubble>
        <AssistantTurn>
          <Steps
            active
            summary="Working"
            items={[
              {
                id: "1",
                icon: BookOpen,
                label: "Read the page",
                detail: "3 layers",
                status: "done",
              },
              {
                id: "2",
                icon: Plug,
                label: "brand-kit · get_colors",
                detail: "MCP",
                status: "done",
              },
              {
                id: "3",
                icon: Type,
                label: "Drawing headline",
                detail: "2 of 5",
                status: "active",
              },
            ]}
          />
          <PlanCard
            title="Weekend sale poster"
            steps={["Background", "Headline", "Offer", "Shop name"]}
            done={done}
          />
          <button
            type="button"
            className="self-start text-2xs underline"
            onClick={() => setDone((d) => (d + 1) % 5)}
          >
            advance plan
          </button>
          <Shimmer>Thinking</Shimmer>
          <Response streaming>
            I set a warm marigold background and a big Devanagari headline
          </Response>
        </AssistantTurn>
      </Panel>
      <Panel title="Ask">
        <QuestionCard
          questions={[
            { q: "When does the sale run?", kind: "date" },
            {
              q: "Which offer should lead?",
              options: ["Flat 20% off", "Buy 1 get 1", "Free delivery"],
              recommended: 0,
            },
            { q: "Accent colour", kind: "color" },
          ]}
          onAnswer={() => {}}
        />
        <QuestionCard
          questions={[{ q: "Which offer should lead?" }, { q: "Sale date" }]}
          answers={["Flat 20% off", "2026-11-01"]}
        />
      </Panel>
      <Panel title="Approve">
        <ConfirmCard
          title="Delete 4 layers"
          summary="Removes the old banner, two stickers and the footer."
          before={<div className="size-full rounded-sm bg-surface-active" />}
          after={<div className="size-full rounded-sm bg-surface" />}
          onApprove={() => {}}
          onReject={() => {}}
        />
      </Panel>
    </main>
  );
}
