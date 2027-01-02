import type { Entry } from "./search";

// shelves of things that go together, each with the pieces on its cover
export type Collection = {
  id: string;
  title: string;
  covers: string[];
  // what the cover stands on
  ground: string;
  has: (e: Entry) => boolean;
};

const solid = (use: string, finish?: string) => (e: Entry) =>
  e.set === "solid" && e.use === use && (!finish || e.name.endsWith(`-${finish}`));

export const COLLECTIONS: Collection[] = [
  {
    id: "icons-3d",
    title: "3D icons",
    covers: ["solid:rocket-glossy", "solid:gift-box-glossy", "solid:chat-bubble-glossy"],
    ground: "#dfe7ff",
    has: solid("3d object", "glossy"),
  },
  {
    id: "icons-chrome",
    title: "Chrome icons",
    covers: ["solid:bell-chrome", "solid:crown-chrome", "solid:camera-chrome"],
    ground: "#c9ccd6",
    has: solid("3d object", "chrome"),
  },
  {
    id: "shapes-chrome",
    title: "Liquid chrome",
    covers: ["solid:sparkle-chrome", "solid:trefoil-chrome", "solid:puffy-flower-chrome"],
    ground: "#17171b",
    has: solid("3d shape", "chrome"),
  },
  {
    id: "shapes-glass",
    title: "Glass",
    covers: ["solid:twisted-torus-glassy", "solid:cubes-glassy", "solid:droplets-glassy"],
    ground: "#d3e6ff",
    has: solid("3d shape", "glassy"),
  },
  {
    id: "shapes-holographic",
    title: "Holographic",
    covers: ["solid:puffy-star-holographic", "solid:knot-holographic", "solid:swirl-holographic"],
    ground: "#1a1430",
    has: solid("3d shape", "holographic"),
  },
  {
    id: "shapes-glossy",
    title: "Glossy shapes",
    covers: ["solid:heart-balloon-glossy", "solid:coil-spring-glossy", "solid:daisy-glossy"],
    ground: "#ffe0d3",
    has: solid("3d shape", "glossy"),
  },
  {
    id: "gradients",
    title: "Gradients",
    covers: ["backdrops:sunset-haze", "backdrops:electric-blue", "backdrops:candy-sky"],
    ground: "#ffffff",
    has: (e) => e.set === "backdrops",
  },
];
