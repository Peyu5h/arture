import { BASS, INK, PARTS as JAZZ, Jazz, RED } from "../jazz";
import { draw as drawJazz, DONE as JAZZ_DONE, SWATCHES } from "./jazz-script";
import { DAY, NIGHT, PARTS as SHOE, SHOE_BOX, ShoePoster } from "./shoe-poster";
import { draw as drawShoe, DONE as SHOE_DONE } from "./shoe-script";
import { Handles } from "./studio";
import type { Work } from "./work";

export const shoe: Work = {
  brief: "A loud launch poster for our new running shoe, Loop. Less shoe, more go. Out 14 March.",
  alt: "Arture makes a shoe launch poster from one sentence: it stacks the name, cuts the shoe out of its photo, hangs it on a letter, lifts the light, checks the result and hands over editable layers",
  steps: [
    "Set up the page",
    "Stack the name",
    "Cut out the shoe",
    "Hang it on the O",
    "Lift the light",
    "Set the line and date",
    "Check the picture",
  ],
  tools: ["move", "frame", "text", "photo"],
  swatches: [DAY, NIGHT],
  parts: SHOE,
  done: SHOE_DONE,
  Art: ShoePoster,
  Over: () => (
    <span data-s="turned" className="studio-pick-turned" style={{ ...SHOE_BOX, opacity: 0 }}>
      <Handles />
    </span>
  ),
  draw: drawShoe,
};

export const jazz: Work = {
  brief: "Poster for our late-night jazz session. Friday 14 March, 9 pm, The Lantern Hall, $15",
  alt: "Arture draws a jazz poster from one sentence: it sets up the page, draws a double bass, sets the type, checks the result and hands over editable layers",
  steps: [
    "Set up the page",
    "Draw the double bass",
    "Set the type",
    "Add venue and date",
    "Check the picture",
  ],
  tools: ["move", "frame", "pen", "text"],
  swatches: SWATCHES,
  parts: JAZZ,
  done: JAZZ_DONE,
  Art: () => (
    <>
      <span data-s="flood" className="absolute inset-0" style={{ background: INK }} />
      <Jazz className="absolute inset-0 size-full" />
      <svg viewBox="0 0 1080 1350" aria-hidden className="absolute inset-0 size-full">
        <path
          data-s="bass-line"
          d={BASS}
          fill="none"
          stroke={RED}
          strokeWidth="7"
          pathLength={1}
          strokeDasharray="1"
          opacity={0}
        />
        {/* the letters without the air above and below them */}
        <rect data-s="jazz-box" x="60" y="222" width="558" height="290" fill="none" />
      </svg>
    </>
  ),
  draw: drawJazz,
};
