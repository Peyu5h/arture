import { ImageIcon } from "lucide-react";
import type { Stage } from "../script";
import type { Flow, Show } from "./flow";

const LAYERS = ["page", "title", "front", "lines"];

function Art() {
  return (
    <div className="flow-room" style={{ perspective: "1400px" }}>
      <div data-s="cover" className="flow-cover" style={{ aspectRatio: "1200 / 1560" }}>
        <span className="flow-checks" />
        {LAYERS.map((l) => (
          // biome-ignore lint/performance/noImgElement: a layer of the cover
          <img
            key={l}
            data-s={l}
            src={`/landing/agents/cover-${l}.webp`}
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full"
          />
        ))}
        {/* where the object is, for the cursor */}
        <span data-s="object" className="absolute top-[14%] left-[34%] h-[74%] w-[40%]" />
      </div>
    </div>
  );
}

async function play(s: Stage, show: Show) {
  const front = s.el("front")!;
  front.removeAttribute("data-on");
  s.hide("title", "lines", "agent", "you");
  s.set("page", { opacity: 1 });
  s.set([s.el("page")!, s.el("title")!, front, s.el("lines")!], { z: 0, x: "0%" });
  s.set("cover", { rotateY: 0, rotateX: 0 });
  s.set("agent", s.spot("cover", 0.95, 0.95));
  await s.come("cover", 0);

  show({ mood: "looking", say: "Looking for the object", step: 0 });
  await s.to("agent", { opacity: 1 }, { duration: 0.3 });
  await s.click("agent", "object", 0.3, 0.2);
  front.setAttribute("data-on", "");
  await s.wait(0.7);

  show({ mood: "working", say: "Cutting it out, leaves and all", step: 1 });
  await s.to("page", { opacity: 0 }, { duration: 0.7 });
  await s.to("front", { scale: [1, 1.04, 1] }, { duration: 0.6 });
  await s.wait(0.3);
  await s.to("page", { opacity: 1 }, { duration: 0.4 });
  front.removeAttribute("data-on");
  await s.to("agent", { opacity: 0 }, { duration: 0.2 });

  // the page opens up so the title can go in between
  show({ say: "Sliding the title behind it", step: 2 });
  await Promise.all([
    s.to("cover", { rotateY: -34, rotateX: 8 }, { duration: 0.8 }),
    s.to("front", { z: 120 }, { duration: 0.8 }),
    s.to("title", { z: 55 }, { duration: 0.1 }),
  ]);
  await s.to("title", { opacity: [0, 1], x: ["-46%", "0%"] }, { duration: 0.8 });
  await s.wait(0.5);
  await Promise.all([
    s.to("cover", { rotateY: 0, rotateX: 0 }, { duration: 0.8 }),
    s.to([front, s.el("title")!], { z: 0 }, { duration: 0.8 }),
  ]);

  show({ say: "Setting the cover lines around it", step: 3 });
  s.set("lines", { opacity: 1 });
  await s.to(
    "lines",
    { clipPath: ["inset(0 0 100% 0)", "inset(0 0 0% 0)"] },
    { duration: 1, ease: "linear" },
  );
  await s.wait(0.3);
}

export const photo: Flow = {
  id: "photo",
  name: "Photos",
  Icon: ImageIcon,
  make: "photo",
  ask: "Make this photo a magazine cover, title behind the orange",
  steps: ["Finds the object", "Cuts it out", "Puts the title behind", "Sets the cover lines"],
  done: "Done. The photo itself is untouched",
  held: "camera",
  alt: "Arture cuts a clay sculpture with an orange out of a photo, slides a magazine title behind it and sets the cover lines",
  Art,
  play,
};
