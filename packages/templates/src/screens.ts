import { line } from "./kit";
import type { TemplateDef } from "./types";

// video thumbnails and profile covers; channels, people and shops are made up
const C = { align: "center", valign: "middle" } as const;

export const SCREENS: TemplateDef[] = [
  {
    slug: "match-analysis-thumbnail",
    title: "Cricket analysis thumbnail",
    format: "thumbnail",
    w: 1280,
    h: 720,
    background: "#0b1f4b",
    tags: ["youtube", "thumbnail", "cricket", "sports", "hindi", "video"],
    draw: (k) => {
      const yellow = "#ffd23f";
      k.rect({ name: "Panel", x: 780, y: 0, w: 500, h: 720, fill: yellow });
      line(k, "?", "poster", [780, 60, 500, 600], 520, "#0b1f4b", C);
      line(k, "IND vs AUS", "poster", [64, 64, 660, 90], 72, yellow, { spacing: 2 });
      line(k, "कहाँ चूक\nगई टीम?", "hindiBanner", [64, 170, 690, 290], 120, "#ffffff", {
        lh: 1.05,
      });
      k.rect({ name: "Tag", x: 64, y: 540, w: 360, h: 84, fill: "#e63946" });
      line(k, "MATCH ANALYSIS", "poster", [64, 540, 360, 84], 46, "#ffffff", C);
    },
  },
  {
    slug: "poha-recipe-thumbnail",
    title: "Recipe thumbnail",
    format: "thumbnail",
    w: 1280,
    h: 720,
    background: "#fff3c4",
    tags: ["youtube", "thumbnail", "recipe", "food", "hindi", "video"],
    draw: (k) => {
      k.ellipse({ name: "Bowl", x: 700, y: 100, w: 520, h: 520, fill: "#f7b733" });
      k.ellipse({ name: "Poha", x: 760, y: 160, w: 400, h: 400, fill: "#ffe58a" });
      k.shape({ shape: "leaf", x: 960, y: 210, w: 120, h: 120, fill: "#2f7a4a", rotation: 20 });
      k.shape({ shape: "leaf", x: 840, y: 360, w: 90, h: 90, fill: "#2f7a4a", rotation: -30 });
      line(k, "10 MIN", "round", [64, 70, 600, 80], 64, "#b3261e");
      line(k, "पोहा", "hindiRetro", [64, 160, 620, 280], 230, "#3a1d0b");
      line(k, "No onion, no garlic,\nfull flavour", "round", [68, 450, 600, 110], 40, "#6b4126", {
        weight: 600,
        lh: 1.2,
      });
      k.rect({ name: "Button", x: 64, y: 590, w: 290, h: 72, radius: 36, fill: "#3a1d0b" });
      line(k, "Recipe inside", "round", [64, 590, 290, 72], 28, "#fff3c4", C);
    },
  },
  {
    slug: "study-timetable-thumbnail",
    title: "Study vlog thumbnail",
    format: "thumbnail",
    w: 1280,
    h: 720,
    background: "#eaf3fb",
    tags: ["youtube", "thumbnail", "education", "exam", "study", "video"],
    draw: (k) => {
      const navy = "#142c45";
      line(k, "My UPSC\ntimetable", "jakarta", [64, 90, 660, 260], 120, navy, {
        weight: 800,
        lh: 1,
        spacing: -3,
      });
      line(k, "that actually works", "hand", [68, 370, 620, 80], 64, "#2a6fdb");
      line(k, "Week 1 · Prelims 2027", "jakarta", [68, 600, 600, 44], 30, "#466079");
      k.rect({ name: "Planner", x: 760, y: 70, w: 456, h: 580, radius: 12, fill: "#ffffff" });
      const rows: [string, number, string][] = [
        ["06:00", 220, "#2a6fdb"],
        ["09:00", 300, "#ffc83d"],
        ["13:00", 160, "#466079"],
        ["15:00", 260, "#2a6fdb"],
        ["19:00", 200, "#ffc83d"],
        ["22:00", 120, "#466079"],
      ];
      rows.forEach(([time, w, fill], i) => {
        line(k, time, "mono", [792, 110 + i * 88, 90, 40], 24, "#466079", { valign: "middle" });
        k.rect({ name: `Block ${i + 1}`, x: 892, y: 116 + i * 88, w, h: 28, radius: 6, fill });
      });
    },
  },
  {
    slug: "designer-profile-cover",
    title: "Designer profile cover",
    format: "cover",
    w: 1584,
    h: 396,
    background: "#f2efe8",
    tags: ["cover", "linkedin", "profile", "portfolio", "malayalam", "personal"],
    draw: (k) => {
      line(k, "Ritika Menon", "serif", [72, 80, 900, 110], 96, "#18181b");
      line(
        k,
        "Product designer · Kochi\nDesign systems, Indian type and calm interfaces",
        "clean",
        [76, 210, 900, 84],
        26,
        "#57534e",
        { lh: 1.45 },
      );
      k.rect({ name: "Panel", x: 1060, y: 0, w: 524, h: 396, fill: "#18181b" });
      k.shape({ shape: "asterisk", x: 1120, y: 108, w: 180, h: 180, fill: "#e5482a" });
      line(k, "അ", "malayalamText", [1330, 60, 230, 276], 150, "#f2efe8", C);
    },
  },
  {
    slug: "bakery-cover",
    title: "Bakery page cover",
    format: "cover",
    w: 1584,
    h: 396,
    background: "#f2e6dc",
    tags: ["cover", "bakery", "food", "shop", "business", "playful"],
    draw: (k) => {
      const cocoa = "#3b2219";
      k.rect({ name: "Band", x: 1084, y: 0, w: 500, h: 396, fill: "#b4532a" });
      k.shape({ shape: "scallop badge", x: 1224, y: 88, w: 220, h: 220, fill: "#f2e6dc" });
      line(k, "since\n1987", "hand", [1224, 88, 220, 220], 48, cocoa, { ...C, lh: 0.95 });
      line(k, "Bhatia Bakehouse", "fat", [72, 70, 960, 110], 84, cocoa);
      line(
        k,
        "Mawa cake, khari and fresh pav every morning",
        "clean",
        [76, 200, 960, 44],
        30,
        "#6e4a3a",
      );
      line(
        k,
        "Order on WhatsApp 98200 11223 · Dadar, Mumbai",
        "clean",
        [76, 280, 960, 40],
        24,
        cocoa,
        {
          weight: 600,
        },
      );
    },
  },
];
