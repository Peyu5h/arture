import type { TemplateDef } from "./types";

const INK = "#1a1814";

// softer ones: warm serifs, quotes, numbers with room around them
export const QUIET: TemplateDef[] = [
  {
    slug: "slow-mornings",
    title: "Slow mornings cafe",
    format: "story",
    w: 1080,
    h: 1920,
    background: "#3b2a20",
    tags: ["cafe", "food", "story"],
    draw: (k) => {
      const cream = "#f3e6d3";
      const clay = "#d9825b";
      k.ellipse({ name: "Cup", x: 240, y: 340, w: 600, h: 600, fill: clay });
      k.ellipse({ name: "Crema", x: 340, y: 440, w: 400, h: 400, fill: "#6b3f2a" });
      k.ellipse({ name: "Foam", x: 470, y: 570, w: 140, h: 140, fill: cream });
      k.text({
        name: "Headline",
        text: "Slow\nmornings",
        font: "soft",
        weight: 400,
        italic: true,
        x: 80,
        y: 1060,
        w: 920,
        h: 380,
        size: 190,
        lh: 0.95,
        align: "center",
        color: cream,
      });
      k.text({
        text: "Oat flat white · cardamom bun · ₹320",
        font: "soft",
        x: 80,
        y: 1500,
        w: 920,
        h: 50,
        size: 40,
        align: "center",
        color: clay,
      });
      k.rect({ name: "Rule", x: 440, y: 1620, w: 200, h: 2, fill: cream, opacity: 0.6 });
      k.text({
        text: "OPEN 7 TO 3 · INDIRANAGAR, BENGALURU",
        font: "mono",
        x: 80,
        y: 1680,
        w: 920,
        h: 40,
        size: 26,
        spacing: 2,
        align: "center",
        color: cream,
      });
    },
  },
  {
    slug: "talk-title",
    title: "Talk title slide",
    format: "slides",
    w: 1920,
    h: 1080,
    background: "#d7f25c",
    tags: ["talk", "conference", "title"],
    draw: (k) => {
      k.rect({ name: "Block", x: 1440, y: 0, w: 480, h: 1080, fill: INK });
      k.shape({
        shape: "burst sharp",
        name: "Burst",
        x: 1540,
        y: 100,
        w: 280,
        h: 280,
        fill: "#d7f25c",
      });
      k.text({
        text: "TALK 04 · MAIN STAGE",
        font: "mono",
        x: 120,
        y: 120,
        w: 900,
        h: 40,
        size: 30,
        color: INK,
      });
      k.text({
        name: "Title",
        text: "Design systems\nthat age well",
        font: "grotesk",
        weight: 800,
        x: 112,
        y: 300,
        w: 1280,
        h: 440,
        size: 168,
        lh: 0.92,
        spacing: -6,
        color: INK,
      });
      k.text({
        text: "Meera Iyer · Head of Design, Fieldnote",
        font: "grotesk",
        weight: 500,
        x: 120,
        y: 880,
        w: 1100,
        h: 50,
        size: 40,
        color: INK,
      });
      k.text({
        text: "MAIN STAGE\n11:30 IST",
        font: "mono",
        x: 1540,
        y: 860,
        w: 300,
        h: 100,
        size: 30,
        lh: 1.4,
        color: "#d7f25c",
      });
    },
  },
  {
    slug: "quote-card",
    title: "Quote card",
    format: "square",
    w: 1080,
    h: 1080,
    background: "#1f3a2e",
    tags: ["quote", "social", "minimal"],
    draw: (k) => {
      const sage = "#cfe0c3";
      k.text({
        text: "“",
        font: "soft",
        x: 80,
        y: 70,
        w: 300,
        h: 290,
        size: 260,
        color: "#e8a87c",
      });
      k.text({
        name: "Quote",
        text: "Make the obvious thing easy, and the right thing obvious.",
        font: "soft",
        weight: 400,
        italic: true,
        x: 90,
        y: 340,
        w: 900,
        h: 440,
        size: 84,
        lh: 1.08,
        color: sage,
      });
      k.rect({ name: "Rule", x: 90, y: 820, w: 80, h: 3, fill: "#e8a87c" });
      k.text({
        text: "Notes on product craft, no. 12",
        font: "grotesk",
        weight: 500,
        x: 90,
        y: 850,
        w: 900,
        h: 44,
        size: 32,
        color: sage,
      });
    },
  },
  {
    slug: "metrics-slide",
    title: "Metrics slide",
    format: "slides",
    w: 1920,
    h: 1080,
    background: "#f4f2ed",
    tags: ["report", "data", "business"],
    draw: (k) => {
      k.text({
        text: "YEAR IN NUMBERS",
        font: "mono",
        x: 120,
        y: 110,
        w: 900,
        h: 40,
        size: 28,
        spacing: 3,
        color: "#6b665c",
      });
      k.text({
        name: "Title",
        text: "A year of shipping",
        font: "wide",
        weight: 700,
        x: 116,
        y: 170,
        w: 1500,
        h: 130,
        size: 104,
        spacing: -3,
        color: INK,
      });
      const stats = [
        ["148", "releases", "#e5482a"],
        ["2.4M", "designs made", INK],
        ["38 ms", "median render", INK],
      ] as const;
      stats.forEach(([value, label, color], i) => {
        const x = 120 + i * 580;
        k.rect({ name: "Rule", x, y: 460, w: 520, h: 2, fill: INK });
        k.text({
          text: value,
          font: "grotesk",
          weight: 800,
          x,
          y: 500,
          w: 560,
          h: 210,
          size: 180,
          spacing: -6,
          color,
        });
        k.text({ text: label, font: "mono", x, y: 740, w: 520, h: 40, size: 30, color: "#57524a" });
      });
    },
  },
];
