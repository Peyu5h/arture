import { Presentation } from "lucide-react";
import type { Stage } from "../script";
import type { Flow, Show } from "./flow";

const DECK = [
  "Warmloop",
  "The bill fell",
  "Heat from next door",
  "More flats every year",
  "Pipes cost the most",
  "5,000 flats by 2028",
];
const SAY = "Every server room throws heat away. We pipe it to the flats next door.";
const slide = (i: number) => `/landing/agents/deck-${i + 1}.webp`;

function Art() {
  return (
    <div className="flow-room">
      <div className="flow-deck">
        <div data-s="screen" className="flow-screen">
          {DECK.map((name, i) => (
            // biome-ignore lint/performance/noImgElement: a finished slide
            <img
              key={name}
              data-s={`slide-${i}`}
              src={slide(i)}
              alt=""
              loading="lazy"
              className="absolute inset-0 size-full"
              style={i ? { opacity: 0 } : undefined}
            />
          ))}
        </div>
        <p className="flow-notes">
          <b className="font-medium text-fg">Notes</b> <span data-s="say">{SAY}</span>
        </p>
        <div className="grid grid-cols-6 gap-1.5 max-md:grid-cols-3">
          {DECK.map((name, i) => (
            <span key={name} data-s={`thumb-${i}`} className="flow-thumb">
              {name}
              {/* biome-ignore lint/performance/noImgElement: a finished slide */}
              <img
                data-s={`fill-${i}`}
                src={slide(i)}
                alt=""
                loading="lazy"
                className="absolute inset-0 size-full"
              />
            </span>
          ))}
        </div>
      </div>

      <div data-s="paper" className="flow-paper" style={{ opacity: 0 }}>
        <p className="font-medium text-sm">notes from the train.txt</p>
        <p className="mt-2">
          so the idea: <mark data-s="mark-0">server rooms throw heat away, flats next door</mark>{" "}
          pay for heating. avg bill <mark data-s="mark-1">118 a month, now 71</mark>. we did{" "}
          <mark data-s="mark-2">40, 96, 240, 610 flats</mark> (2022 on). pipes are{" "}
          <mark data-s="mark-3">45% of the cost</mark>!! target <mark data-s="mark-4">5,000</mark>{" "}
          in 2028. call mum
        </p>
      </div>
    </div>
  );
}

async function play(s: Stage, show: Show) {
  const all = DECK.map((_, i) => i);
  s.hide("paper", "agent", "you");
  s.hide(...all.flatMap((i) => [`slide-${i}`, `fill-${i}`, `thumb-${i}`]));
  s.set("screen", { opacity: 0 });
  s.set(s.all("mark-"), { backgroundSize: "0% 100%" });
  s.el("say")!.textContent = "";
  s.set("agent", s.spot("screen", 0.8, 0.8));

  show({ mood: "looking", say: "Reading your notes", step: 0 });
  await s.come("paper");
  for (const m of s.all("mark-")) await s.to(m, { backgroundSize: "100% 100%" });
  await s.wait(0.4);

  show({ mood: "thinking", say: "One idea for each slide", step: 1 });
  for (const i of all) {
    await s.come(`thumb-${i}`, -14);
    await s.wait(0.1);
  }

  show({ mood: "working", step: 2, say: `Drawing slide 1 of ${DECK.length}` });
  await s.to("paper", { opacity: 0 }, { duration: 0.25 });
  await s.to("screen", { opacity: 1 }, { duration: 0.2 });
  await s.to("agent", { opacity: 1 }, { duration: 0.2 });
  for (const i of all) {
    show({ say: `Drawing slide ${i + 1} of ${DECK.length}` });
    await s.click("agent", `thumb-${i}`, 0.4, 0.5);
    s.set(`slide-${i}`, { opacity: 1 });
    await s.to(
      `slide-${i}`,
      { clipPath: ["inset(0 100% 0 0)", "inset(0 0% 0 0)"] },
      { duration: 0.45 },
    );
    await s.to(`fill-${i}`, { opacity: 1 }, { duration: 0.15 });
  }

  show({ say: "Writing what to say out loud", step: 3 });
  await s.click("agent", "thumb-0", 0.4, 0.5);
  await s.to(
    all.slice(1).map((i) => s.el(`slide-${i}`)!),
    { opacity: 0 },
    { duration: 0.2 },
  );
  await s.to("agent", { opacity: 0 }, { duration: 0.2 });
  await s.type("say", SAY, 45);
}

export const slides: Flow = {
  id: "slides",
  name: "Slides",
  Icon: Presentation,
  make: "slides",
  ask: "Turn my notes into an investor deck",
  steps: ["Reads your notes", "Plans the story", "Draws every slide", "Writes the speaker notes"],
  done: "Done. Present it or take the PowerPoint file",
  held: "pencil",
  alt: "Arture reads rough notes, plans six slides, draws each one and writes the speaker notes",
  Art,
  play,
};
