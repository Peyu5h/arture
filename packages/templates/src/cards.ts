import { line } from "./kit";
import type { TemplateDef } from "./types";

// business cards and regional greetings and notices; people, shops and groups are made up
export const CARDS: TemplateDef[] = [
  {
    slug: "architect-card",
    title: "Architect business card",
    format: "card",
    w: 1050,
    h: 600,
    background: "#f5f4f0",
    tags: ["business card", "business", "architect", "minimal", "print"],
    draw: (k) => {
      const ink = "#18181b";
      line(k, "Kabir Shah", "grotesk", [60, 60, 640, 80], 64, ink, { spacing: -1 });
      line(k, "Architect, COA registered", "clean", [62, 150, 640, 40], 28, "#57534e");
      k.shape({ shape: "arch", x: 830, y: 60, w: 160, h: 200, fill: ink });
      k.rect({ name: "Rule", x: 60, y: 380, w: 930, h: 2, fill: ink });
      line(
        k,
        "+91 98765 43210\nkabir@shahstudio.in\nshahstudio.in",
        "mono",
        [60, 410, 480, 120],
        24,
        ink,
        {
          lh: 1.5,
        },
      );
      line(
        k,
        "Studio 4, Panchshil Lane\nBaner, Pune 411045",
        "mono",
        [540, 410, 450, 120],
        24,
        ink,
        {
          lh: 1.5,
          align: "right",
        },
      );
    },
  },
  {
    slug: "chai-cafe-card",
    title: "Chai cafe card",
    format: "card",
    w: 1050,
    h: 600,
    background: "#b4532a",
    tags: ["business card", "business", "cafe", "chai", "food", "hindi"],
    draw: (k) => {
      const cream = "#f2e6dc";
      k.shape({ shape: "stamp", x: 60, y: 60, w: 220, h: 220, fill: cream });
      line(k, "चाय", "hindiHand", [60, 60, 220, 220], 90, "#8a3a1a", {
        align: "center",
        valign: "middle",
      });
      line(k, "Kulhad & Co.", "fat", [330, 80, 660, 100], 72, cream);
      line(k, "Chai, bun maska and long conversations", "clean", [334, 190, 660, 44], 28, cream);
      line(
        k,
        "Open 7 am to 11 pm\nShop 3, FC Road, Pune\n@kulhadandco",
        "clean",
        [60, 380, 600, 140],
        26,
        cream,
        {
          weight: 600,
          lh: 1.5,
        },
      );
      k.shape({ shape: "leaf", x: 840, y: 370, w: 140, h: 160, fill: cream, rotation: 20 });
    },
  },
  {
    slug: "advocate-card",
    title: "Advocate business card",
    format: "card",
    w: 1050,
    h: 600,
    background: "#14213d",
    tags: ["business card", "business", "lawyer", "corporate", "formal"],
    draw: (k) => {
      const cream = "#fdf8ef";
      k.rect({ name: "Edge", x: 0, y: 0, w: 24, h: 600, fill: "#d9a441" });
      line(k, "Adv. Meera Kulkarni", "garamond", [80, 90, 910, 80], 62, cream);
      line(
        k,
        "Civil and property law · Bombay High Court",
        "clean",
        [82, 180, 910, 44],
        28,
        "#b9c2d0",
      );
      k.rect({ name: "Rule", x: 80, y: 330, w: 120, h: 3, fill: "#d9a441" });
      line(
        k,
        "Chamber 12, Fort Chambers\nFort, Mumbai 400001",
        "clean",
        [80, 380, 480, 90],
        26,
        cream,
        {
          lh: 1.5,
        },
      );
      line(k, "+91 98200 55667\nmeera@kulkarnilaw.in", "clean", [560, 380, 430, 90], 26, cream, {
        lh: 1.5,
        align: "right",
      });
    },
  },
  {
    slug: "pongal-greeting",
    title: "Pongal greeting",
    format: "square",
    w: 1080,
    h: 1080,
    background: "#fff6e0",
    tags: ["pongal", "festive", "greeting", "tamil", "harvest", "family"],
    draw: (k) => {
      const cane = "#2f6b2f";
      k.shape({ shape: "sun", x: 420, y: 70, w: 240, h: 240, fill: "#f2a900" });
      k.rect({ name: "Cane left", x: 300, y: 300, w: 24, h: 400, fill: cane, rotation: -12 });
      k.rect({ name: "Cane right", x: 756, y: 300, w: 24, h: 400, fill: cane, rotation: 12 });
      k.shape({ shape: "leaf", x: 240, y: 250, w: 100, h: 130, fill: cane, rotation: -30 });
      k.shape({ shape: "leaf", x: 740, y: 250, w: 100, h: 130, fill: cane, rotation: 30 });
      k.shape({ shape: "kalash", x: 390, y: 330, w: 300, h: 360, fill: "#b85400" });
      line(k, "இனிய பொங்கல்\nநல்வாழ்த்துகள்", "tamilHand", [80, 730, 920, 220], 86, "#7a2e00", {
        align: "center",
        lh: 1.15,
      });
      line(k, "Happy Pongal from the Raman family", "clean", [80, 970, 920, 44], 30, "#5c4a2e", {
        align: "center",
      });
    },
  },
  {
    slug: "garba-night-story",
    title: "Garba night story",
    format: "story",
    w: 1080,
    h: 1920,
    background: "#7a0f1c",
    tags: ["navratri", "garba", "festive", "gujarati", "event", "dance"],
    draw: (k) => {
      const gold = "#f6a821";
      k.shape({ shape: "mandala", x: 190, y: 160, w: 700, h: 700, fill: gold });
      k.ellipse({ name: "Centre", x: 440, y: 410, w: 200, h: 200, fill: "#7a0f1c" });
      line(k, "ગરબા નાઈટ", "gujarati", [60, 940, 960, 230], 170, "#fff3dc", { align: "center" });
      line(k, "Navratri garba night", "clean", [60, 1180, 960, 70], 48, gold, {
        align: "center",
        weight: 600,
      });
      line(
        k,
        "3 to 11 October · 8 pm onwards\nShreeji Party Plot, Vadodara",
        "clean",
        [60, 1340, 960, 130],
        40,
        "#fff3dc",
        {
          align: "center",
          lh: 1.5,
        },
      );
      k.rect({ name: "Pass", x: 290, y: 1540, w: 500, h: 110, radius: 55, fill: gold });
      line(k, "Passes from ₹349", "round", [290, 1540, 500, 110], 40, "#7a0f1c", {
        align: "center",
        valign: "middle",
      });
      line(k, "Dress code: traditional · Live dhol", "clean", [60, 1730, 960, 50], 32, "#f3d9b0", {
        align: "center",
      });
    },
  },
  {
    slug: "health-camp-malayalam",
    title: "Health camp notice",
    format: "a4",
    w: 794,
    h: 1123,
    background: "#f4f8f6",
    tags: ["health", "civic", "notice", "malayalam", "community", "camp"],
    draw: (k) => {
      const green = "#0f5c4a";
      const ink = "#10231d";
      const soft = "#3d5a50";
      k.rect({ name: "Band", x: 0, y: 0, w: 794, h: 220, fill: green });
      k.shape({ shape: "cross", x: 620, y: 50, w: 120, h: 120, fill: "#f4f8f6" });
      line(k, "സൗജന്യ\nമെഡിക്കൽ ക്യാമ്പ്", "malayalamBanner", [56, 40, 540, 150], 56, "#f4f8f6", {
        lh: 1.1,
      });
      line(k, "Free health check-up camp", "clean", [56, 260, 680, 44], 30, green, { weight: 600 });
      const items = [
        ["ഷുഗർ, പ്രഷർ പരിശോധന", "Sugar and BP check"],
        ["കണ്ണ് പരിശോധന", "Eye check-up"],
        ["ഡോക്ടറുടെ കൺസൾട്ടേഷൻ", "Doctor consultation"],
        ["സൗജന്യ മരുന്നുകൾ", "Free medicines"],
      ];
      items.forEach(([ml, en], i) => {
        k.shape({ shape: "circle", x: 60, y: 350 + i * 96, w: 20, h: 20, fill: green });
        line(k, ml!, "malayalamText", [100, 334 + i * 96, 640, 48], 34, ink);
        line(k, en!, "clean", [100, 380 + i * 96, 640, 32], 22, soft);
      });
      k.rect({ name: "Card", x: 56, y: 750, w: 682, h: 200, radius: 8, fill: "#e2eee9" });
      line(
        k,
        "ഞായർ, 16 ഫെബ്രുവരി · രാവിലെ 9 മുതൽ 1 വരെ\nസെന്റ് മേരീസ് പാരിഷ് ഹാൾ, ആലപ്പുഴ",
        "malayalamText",
        [84, 780, 630, 100],
        28,
        ink,
        { lh: 1.5 },
      );
      line(k, "Sunday 16 Feb · 9 am to 1 pm · Alappuzha", "clean", [84, 890, 630, 34], 22, soft);
      line(
        k,
        "Kairali Residents Association · 94470 12345",
        "clean",
        [56, 1010, 682, 34],
        22,
        soft,
      );
    },
  },
];
