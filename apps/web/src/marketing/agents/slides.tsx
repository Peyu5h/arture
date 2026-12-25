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
          <ol data-s="plan" className="flow-plan" style={{ opacity: 0 }}>
            {DECK.map((name, i) => (
              <li key={name} data-s={`plan-${i}`}>
                <b>{i + 1}</b>
                {name}
              </li>
            ))}
          </ol>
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
          <b className="font-medium text-fg">Speaker notes</b> <span data-s="say">{SAY}</span>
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
    </div>
  );
}

async function play(s: Stage, show: Show) {
  const all = DECK.map((_, i) => i);
  s.hide("agent", "you", ...s.all("plan-").map((p) => p.dataset.s!));
  s.hide(...all.flatMap((i) => [`slide-${i}`, `fill-${i}`, `thumb-${i}`]));
  s.set("plan", { opacity: 1 });
  s.el("say")!.textContent = "";
  s.set("agent", s.spot("screen", 0.8, 0.8));

  // the story first, one idea for each slide
  show({ mood: "thinking", say: "One idea for each slide", step: 0 });
  await Promise.all(
    all.map((i) =>
      s
        .wait(0.2 + i * 0.22)
        .then(() => Promise.all([s.come(`plan-${i}`, 14), s.come(`thumb-${i}`, -10)])),
    ),
  );
  await s.wait(0.5);

  show({ mood: "working", step: 1, say: `Drawing slide 1 of ${DECK.length}` });
  await s.to("agent", { opacity: 1 }, { duration: 0.2 });
  for (const i of all) {
    show({ say: `Drawing slide ${i + 1} of ${DECK.length}` });
    await s.click("agent", `thumb-${i}`, 0.4, 0.5);
    s.set(`slide-${i}`, { opacity: 1 });
    await Promise.all([
      s.to(
        `slide-${i}`,
        { clipPath: ["inset(0 100% 0 0)", "inset(0 0% 0 0)"] },
        { duration: 0.45 },
      ),
      s.to(`fill-${i}`, { opacity: 1 }, { duration: 0.3 }),
    ]);
  }

  show({ say: "Writing what to say out loud", step: 2 });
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
  ask: "An investor deck for Warmloop. We heat flats with the warmth of server rooms",
  steps: ["Plans the story", "Draws every slide", "Writes the speaker notes"],
  done: "Done. Present it or take the PowerPoint file",
  alt: "Arture plans six slides from one sentence, draws each one and writes the speaker notes",
  Art,
  play,
};
