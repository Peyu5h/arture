import { PartyPopper } from "lucide-react";
import type { Stage } from "../script";
import type { Flow, Show } from "./flow";

const ASKS = [
  ["when", "When is it?", "Sunday 18 May, 2 to 5 pm"],
  ["where", "Where?", "Riverside Community Hall"],
  ["reply", "Who do they reply to?", "Anna, 555 0142"],
] as const;
const LAYERS = ["sun", "five", "dino", "head"];

function Themes() {
  return (
    <div className="mt-1 grid grid-cols-3 gap-2">
      <span data-s="theme" className="flow-theme bg-[#ffd08a]" data-on="">
        {/* biome-ignore lint/performance/noImgElement: small decorative layer */}
        <img src="/landing/agents/invite-dino.webp" alt="" className="flow-theme-dino" />
      </span>
      <span className="flow-theme bg-[#1d2a5b]">
        <svg viewBox="0 0 60 40" aria-hidden className="size-full">
          <path d="M30 6c7 6 7 15 5 22H25c-2-7-2-16 5-22Z" fill="#f4efe4" />
          <path d="M25 22l-6 9 7-3zM35 22l6 9-7-3zM27 30h6l-3 7z" fill="#ff6a3d" />
          <circle cx="30" cy="17" r="3" fill="#1d2a5b" />
          <path d="M10 9h2M48 13h2M13 27h1M50 28h1" stroke="#ffd08a" strokeWidth="2" />
        </svg>
      </span>
      <span className="flow-theme bg-[#dff0ea]">
        <svg viewBox="0 0 60 40" aria-hidden className="size-full">
          <path d="M20 22 30 39 30 24M41 21 30 39" fill="none" stroke="#35234f" />
          <ellipse cx="19" cy="14" rx="7" ry="9" fill="#e5485d" />
          <ellipse cx="42" cy="13" rx="7" ry="9" fill="#2f8f83" />
          <ellipse cx="30" cy="16" rx="7" ry="9" fill="#ffb648" />
        </svg>
      </span>
    </div>
  );
}

function Art() {
  return (
    <div className="flow-room">
      <div data-s="page" className="flow-page bg-[#fff6e6]" style={{ aspectRatio: "1240 / 1754" }}>
        <span data-s="field" className="absolute inset-x-0 bottom-0 h-[23.2%] bg-[#eadff2]" />
        {LAYERS.map((l) => (
          // biome-ignore lint/performance/noImgElement: a layer of the invitation
          <img
            key={l}
            data-s={l}
            src={`/landing/agents/invite-${l}.webp`}
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full"
          />
        ))}
        <div data-s="facts" className="flow-facts">
          <p data-s="fact-0">
            <b>When</b>
            Sunday 18 May
            <br />2 to 5 pm
          </p>
          <p data-s="fact-1">
            <b>Where</b>
            Riverside
            <br />
            Community Hall
          </p>
          <p data-s="fact-2" className="col-span-2">
            RSVP to Anna, 555 0142
          </p>
        </div>
        <span data-s="scan" className="studio-scan bg-[#a23b53]!" style={{ opacity: 0 }} />
      </div>

      <div data-s="card" className="flow-card" style={{ opacity: 0 }}>
        <p className="font-medium text-fg text-sm">Before I draw anything</p>
        {ASKS.map(([id, label, answer]) => (
          <div key={id}>
            <p className="text-fg-muted">{label}</p>
            <p data-s={`field-${id}`} className="flow-field">
              <span data-s={`answer-${id}`}>{answer}</span>
            </p>
          </div>
        ))}
        <div>
          <p className="text-fg-muted">What does Leo like?</p>
          <Themes />
        </div>
        <span data-s="make" className="flow-button">
          Make the invite
        </span>
      </div>
    </div>
  );
}

async function play(s: Stage, show: Show) {
  s.hide("page", "card", "field", "scan", "you", "agent", ...LAYERS);
  s.set(s.all("fact-"), { opacity: 0 });
  s.set("facts", { scale: 0.7 });
  s.el("theme")?.removeAttribute("data-on");
  for (const [id] of ASKS) s.el(`answer-${id}`)!.textContent = "";
  s.set("you", s.spot("card", 1.1, 0.9));
  show({ mood: "thinking", say: "Reading what you wrote", step: 0 });
  await s.wait(0.8);

  // it will not make up a date or an address
  show({ mood: "asking", say: "Four quick questions first" });
  await s.come("card");
  await s.to("you", { opacity: 1 }, { duration: 0.2 });
  for (const [id, , answer] of ASKS) {
    await s.click("you", `field-${id}`, 0.2, 0.6);
    await s.type(`answer-${id}`, answer, 38);
  }
  await s.click("you", "theme", 0.6, 0.6);
  s.el("theme")?.setAttribute("data-on", "");
  await s.click("you", "make", 0.5, 0.6);
  void s.to("you", { opacity: 0 }, { duration: 0.3 }).catch(() => {});
  await s.to("card", { opacity: 0, y: -10 }, { duration: 0.25 });

  show({ mood: "working", say: "Drawing a dinosaur in a party hat", step: 1 });
  await s.come("page", 14);
  await s.to("sun", { opacity: [0, 1], scale: [0.6, 1] }, { duration: 0.5, ease: "backOut" });
  await s.to("dino", { opacity: [0, 1], y: ["9%", "0%"] }, { duration: 0.6, ease: "backOut" });
  await s.to("five", { opacity: [0, 1], scale: [0.7, 1] }, { duration: 0.45, ease: "backOut" });
  await s.come("head");

  show({ say: "Setting the date and the address", step: 2 });
  s.set("field", { opacity: 1 });
  await s.to("field", { scaleY: [0, 1] }, { duration: 0.4 });
  for (const i of [0, 1, 2]) await s.come(`fact-${i}`, 6);
  await s.wait(0.3);

  show({ mood: "looking", say: "Looking at the page", step: 3 });
  await s.scan();
  show({ mood: "working", say: "The address is too small to read" });
  await s.wait(0.5);
  await s.to("facts", { scale: 1 }, { duration: 0.5 });
  await s.wait(0.4);
}

export const invite: Flow = {
  id: "invite",
  name: "Invitations",
  Icon: PartyPopper,
  make: "design",
  ask: "An invite for Leo's birthday, he is turning five",
  steps: ["Asks for what is missing", "Draws the picture", "Sets the details", "Checks it reads"],
  done: "Done. Ready to print or send",
  held: "pencil",
  alt: "Arture asks when, where and who to reply to, then draws a dinosaur party invitation and makes the address larger",
  Art,
  play,
};
