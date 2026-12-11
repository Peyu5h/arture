import type { TemplateDef } from "./types";

// occasions with their own type and colour: a wedding, eid, holi and a chai stall.
// names, shops and venues are made up
export const CELEBRATE: TemplateDef[] = [
  {
    slug: "wedding-invite",
    title: "Wedding invite",
    format: "portrait",
    w: 1080,
    h: 1350,
    background: "#163a2e",
    tags: ["wedding", "invitation", "shaadi", "luxury", "hindi", "formal"],
    draw: (k) => {
      const gold = "#e0b85a";
      const ivory = "#f6efdc";
      k.rect({ name: "Frame", x: 56, y: 56, w: 968, h: 1238, stroke: gold, strokeWidth: 2 });
      k.rect({ name: "Inner frame", x: 72, y: 72, w: 936, h: 1206, stroke: gold, strokeWidth: 1 });
      k.shape({ shape: "mandala", x: 450, y: 150, w: 180, h: 180, fill: gold });
      k.text({
        text: "शुभ विवाह",
        font: "hindiSerif",
        x: 140,
        y: 380,
        w: 800,
        h: 80,
        size: 56,
        color: gold,
        align: "center",
      });
      k.text({
        name: "Couple",
        text: "Ananya\n& Kabir",
        font: "garamond",
        x: 120,
        y: 480,
        w: 840,
        h: 320,
        size: 150,
        lh: 1,
        color: ivory,
        align: "center",
      });
      k.shape({ shape: "divider flourish", x: 390, y: 830, w: 300, h: 40, fill: gold });
      k.text({
        text: "Sunday, 14 February 2027\nPheras at sunset, 6:30 pm",
        font: "clean",
        x: 140,
        y: 900,
        w: 800,
        h: 100,
        size: 32,
        lh: 1.4,
        color: "#c9d3c3",
        align: "center",
      });
      k.text({
        text: "Lakeside Bagh, Udaipur",
        font: "garamond",
        x: 140,
        y: 1030,
        w: 800,
        h: 60,
        size: 46,
        color: ivory,
        align: "center",
      });
      k.text({
        text: "RSVP  ·  MEERA SHARMA  ·  98290 41122",
        font: "clean",
        x: 140,
        y: 1170,
        w: 800,
        h: 40,
        size: 24,
        spacing: 2,
        color: gold,
        align: "center",
      });
    },
  },
  {
    slug: "eid-mubarak",
    title: "Eid greeting",
    format: "square",
    w: 1080,
    h: 1080,
    background: "#0d1b2a",
    tags: ["eid", "ramzan", "greeting", "festive", "sweets", "night"],
    draw: (k) => {
      const gold = "#e7c35a";
      k.shape({ shape: "crescent moon", x: 700, y: 90, w: 280, h: 280, fill: gold });
      k.shape({ shape: "sparkle", x: 600, y: 120, w: 56, h: 56, fill: gold });
      k.shape({ shape: "star", x: 640, y: 330, w: 34, h: 34, fill: gold });
      k.rect({ name: "Band", x: 0, y: 940, w: 1080, h: 140, fill: "#15283d" });
      for (let i = 0; i < 6; i++)
        k.shape({ shape: "arch", x: i * 188, y: 850, w: 140, h: 90, fill: "#15283d" });
      k.text({
        name: "Headline",
        text: "Eid\nMubarak",
        font: "luxe",
        x: 80,
        y: 330,
        w: 900,
        h: 340,
        size: 160,
        lh: 1,
        color: "#f4efe2",
      });
      k.text({
        text: "Wishing you peace, sweetness\nand a full table.",
        font: "clean",
        x: 84,
        y: 700,
        w: 800,
        h: 100,
        size: 36,
        lh: 1.35,
        color: "#b9c2cc",
      });
      k.text({
        text: "NOOR SWEETS  ·  MOHAMMED ALI ROAD, MUMBAI",
        font: "clean",
        x: 80,
        y: 990,
        w: 920,
        h: 40,
        size: 26,
        spacing: 3,
        color: "#3ccf91",
        align: "center",
      });
    },
  },
  {
    slug: "holi-hai",
    title: "Holi party",
    format: "square",
    w: 1080,
    h: 1080,
    background: "#fff7fb",
    tags: ["holi", "party", "festive", "hindi", "colourful", "event"],
    draw: (k) => {
      k.shape({ shape: "blob", x: 0, y: 0, w: 440, h: 400, fill: "#d6247a" });
      k.shape({ shape: "blob soft", x: 660, y: 660, w: 420, h: 420, fill: "#00a7a0" });
      k.shape({ shape: "blob", x: 780, y: 80, w: 220, h: 200, fill: "#ffc83d", rotation: 40 });
      k.shape({ shape: "confetti", x: 460, y: 90, w: 280, h: 200, fill: "#d6247a" });
      k.text({
        name: "Headline",
        text: "होली है!",
        font: "hindiRetro",
        x: 80,
        y: 380,
        w: 920,
        h: 220,
        size: 190,
        color: "#2a1033",
      });
      k.text({
        text: "Colours, thandai and\na dhol that never stops",
        font: "round",
        weight: 600,
        x: 84,
        y: 620,
        w: 760,
        h: 110,
        size: 38,
        lh: 1.25,
        color: "#2a1033",
      });
      k.text({
        text: "Sat 13 March · 10 am\nTerrace, Koregaon Park, Pune",
        font: "clean",
        x: 84,
        y: 800,
        w: 600,
        h: 90,
        size: 30,
        lh: 1.4,
        color: "#5d3a66",
      });
      k.rect({ name: "Button", x: 84, y: 930, w: 300, h: 76, radius: 38, fill: "#2a1033" });
      k.text({
        text: "₹799 entry",
        font: "round",
        x: 84,
        y: 930,
        w: 300,
        h: 76,
        size: 28,
        color: "#fff7fb",
        align: "center",
        valign: "middle",
      });
    },
  },
  {
    slug: "chai-tapri",
    title: "Chai stall board",
    format: "portrait",
    w: 1080,
    h: 1350,
    background: "#23282b",
    tags: ["menu", "chai", "cafe", "food", "hindi", "handwritten"],
    draw: (k) => {
      const chalk = "#f2efe6";
      const yellow = "#f3c654";
      k.text({
        name: "Headline",
        text: "चाय टपरी",
        font: "hindiHand",
        x: 90,
        y: 90,
        w: 900,
        h: 170,
        size: 140,
        color: yellow,
      });
      k.shape({ shape: "underline swoosh", x: 90, y: 260, w: 460, h: 40, fill: yellow });
      const items = [
        ["Cutting chai", "₹15"],
        ["Masala chai", "₹20"],
        ["Adrak elaichi", "₹25"],
        ["Bun maska", "₹30"],
        ["Vada pav", "₹25"],
        ["Poha", "₹35"],
      ] as const;
      items.forEach(([name, price], i) => {
        k.text({
          text: name,
          font: "hand",
          x: 96,
          y: 360 + i * 120,
          w: 660,
          h: 90,
          size: 70,
          color: chalk,
        });
        k.text({
          text: price,
          font: "hand",
          x: 760,
          y: 360 + i * 120,
          w: 220,
          h: 90,
          size: 70,
          color: yellow,
          align: "right",
        });
      });
      k.shape({ shape: "divider dashed", x: 96, y: 1100, w: 884, h: 20, fill: "#bdbab0" });
      k.text({
        text: "Open 6 am to 11 pm · Sadashiv Peth, Pune",
        font: "clean",
        x: 96,
        y: 1170,
        w: 884,
        h: 40,
        size: 28,
        color: "#bdbab0",
      });
    },
  },
];
