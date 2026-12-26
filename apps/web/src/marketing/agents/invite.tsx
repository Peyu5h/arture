import { Flower2 } from "lucide-react";
import type { Stage } from "../script";
import type { Flow, Show } from "./flow";
import { PujaInvite } from "./puja";

function Art() {
  return (
    <div className="flow-room">
      <div data-s="page" className="flow-page" style={{ aspectRatio: "1240 / 1754" }}>
        <PujaInvite />
        <span data-s="scan" className="studio-scan" style={{ opacity: 0 }} />
      </div>
    </div>
  );
}

const LATER = ["border", "arch", "halo", "figure", "mantra", "title", "welcome", "date", "place"];

async function play(s: Stage, show: Show) {
  s.hide(...LATER, "scan", "agent", "you");
  s.set("place", { scale: 0.72 });
  s.set("painting", { opacity: 0, clipPath: "inset(0% 0% 0% 0%)" });
  s.set("agent", s.spot("page", 0.9, 0.7));

  // the painting comes in whole, and he steps out of it
  show({ mood: "looking", say: "Finding his outline, hands and all", step: 0 });
  await s.come("page", 14);
  await s.to("painting", { opacity: 1, scale: [0.92, 1] }, { duration: 0.45, ease: "backOut" });
  await s.wait(0.7);
  await s.to("agent", { opacity: 1 }, { duration: 0.15 });
  await s.go("agent", "figure", 0.05, 0.12);
  show({ mood: "working", say: "Cutting him out of the painting" });
  s.set("figure", { opacity: 1 });
  await Promise.all([
    s.to("painting", { clipPath: "inset(0% 0% 0% 100%)" }, { duration: 1 }),
    s.go("agent", s.spot("figure", 0.96, 0.3), 0, 0, 1),
  ]);
  s.hide("agent");
  await s.wait(0.7);

  show({ say: "Building an arch around him", step: 1 });
  await Promise.all([
    s.to(
      "arch",
      { opacity: 1, clipPath: ["inset(100% 0 0 0)", "inset(0% 0 0 0)"] },
      { duration: 0.9 },
    ),
    s
      .wait(0.5)
      .then(() =>
        s.to(
          "halo",
          { opacity: 1, scale: [0.4, 1], rotate: [-24, 0] },
          { duration: 1, ease: "easeOut" },
        ),
      ),
    s.wait(0.7).then(() => s.to("border", { opacity: 1 }, { duration: 0.5 })),
  ]);

  await s.wait(0.3);

  show({ say: "Setting every line in Hindi", step: 2 });
  await s.come("mantra", 20);
  await s.to(
    "title",
    { opacity: 1, clipPath: ["inset(-20% 100% -20% 0)", "inset(-20% 0% -20% 0)"] },
    { duration: 0.8 },
  );
  await s.come("welcome", 24);
  await s.come("date", 24);
  await s.come("place", 24);

  show({ mood: "looking", say: "Looking at the page", step: 3 });
  await s.scan();
  show({ mood: "working", say: "The address reads too small" });
  await s.wait(0.5);
  await s.to("place", { scale: 1 }, { duration: 0.5 });
}

export const invite: Flow = {
  id: "invite",
  name: "Invitations",
  Icon: Flower2,
  ask: "Satyanarayan puja invite in Hindi. Saturday 20 February, 10 am, prasad 12.30 pm, 12 Shanti Kunj, Civil Lines, Jaipur",
  steps: ["Cuts out the picture", "Builds the arch", "Sets the Hindi", "Checks it reads"],
  done: "Done. Ready to print or send",
  alt: "Arture makes a Satyanarayan puja invitation in Hindi: it cuts the deity out of a painting, builds a gold arch around it, sets the text and makes the address easier to read",
  Art,
  speed: 1.45,
  play,
};
