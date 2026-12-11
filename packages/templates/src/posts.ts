import type { TemplateDef } from "./types";

const INK = "#17160f";
const CREAM = "#fff4d6";

export const POSTS: TemplateDef[] = [
  {
    slug: "festival-of-sweets",
    title: "Festival of sweets",
    format: "square",
    w: 1080,
    h: 1080,
    background: "#7a1f3d",
    tags: ["sale", "food", "festive"],
    draw: (k) => {
      k.shape({
        shape: "scallop badge",
        name: "Badge",
        x: 640,
        y: 60,
        w: 360,
        h: 360,
        fill: "#f7b733",
      });
      k.text({
        text: "20%\nOFF",
        font: "grotesk",
        x: 640,
        y: 60,
        w: 360,
        h: 360,
        size: 84,
        lh: 0.95,
        align: "center",
        valign: "middle",
        color: "#7a1f3d",
      });
      k.text({
        text: "MITHAAS · BANDRA",
        x: 96,
        y: 112,
        w: 500,
        h: 40,
        size: 28,
        spacing: 6,
        color: CREAM,
      });
      k.text({
        name: "Headline",
        text: "Festival\nof sweets",
        font: "serif",
        x: 90,
        y: 470,
        w: 820,
        h: 330,
        size: 170,
        lh: 0.9,
        color: CREAM,
      });
      k.text({
        text: "Every box 20 percent off this week",
        x: 96,
        y: 850,
        w: 760,
        h: 44,
        size: 34,
        weight: 400,
        color: CREAM,
        opacity: 0.85,
      });
      k.rect({ name: "Button", x: 96, y: 930, w: 250, h: 76, radius: 38, fill: "#f7b733" });
      k.text({
        text: "Order now",
        x: 96,
        y: 930,
        w: 250,
        h: 76,
        size: 30,
        weight: 600,
        color: "#3b0d1f",
        align: "center",
        valign: "middle",
      });
    },
  },
  {
    slug: "open-studio",
    title: "Open studio",
    format: "portrait",
    w: 1080,
    h: 1350,
    background: "#f3efe6",
    tags: ["event", "art", "minimal"],
    draw: (k) => {
      k.text({
        text: "CERAMICS · PRINT · TYPE",
        x: 80,
        y: 120,
        w: 520,
        h: 30,
        size: 24,
        spacing: 5,
        color: INK,
      });
      k.shape({ shape: "arch", name: "Arch", x: 660, y: 100, w: 300, h: 360, fill: "#e5482a" });
      k.shape({
        shape: "squiggle",
        name: "Squiggle",
        x: 660,
        y: 490,
        w: 300,
        h: 60,
        stroke: INK,
        strokeWidth: 5,
      });
      k.text({
        name: "Headline",
        text: "Open\nstudio",
        font: "serif",
        x: 72,
        y: 430,
        w: 940,
        h: 520,
        size: 270,
        lh: 0.86,
        color: INK,
      });
      k.rect({ name: "Rule", x: 80, y: 1040, w: 920, h: 2, fill: INK });
      k.text({
        text: "Sat 12 Oct · 11:00 to 18:00",
        x: 80,
        y: 1072,
        w: 600,
        h: 44,
        size: 34,
        weight: 400,
        color: INK,
      });
      k.text({
        text: "Shahpur Jat 28, New Delhi",
        x: 80,
        y: 1122,
        w: 600,
        h: 44,
        size: 34,
        weight: 400,
        color: "#6b665b",
      });
      k.text({
        text: "Free entry",
        font: "serif",
        italic: true,
        x: 640,
        y: 1066,
        w: 360,
        h: 70,
        size: 60,
        align: "right",
        color: "#e5482a",
      });
    },
  },
  {
    slug: "type-workshop",
    title: "Type workshop",
    format: "square",
    w: 1080,
    h: 1080,
    background: "#f2f0ea",
    tags: ["event", "swiss", "education"],
    draw: (k) => {
      k.rect({ name: "Red block", x: 0, y: 0, w: 540, h: 540, fill: "#e5482a" });
      k.shape({ shape: "flower", name: "Flower", x: 570, y: 30, w: 480, h: 480, fill: INK });
      k.rect({ name: "Yellow block", x: 0, y: 540, w: 540, h: 540, fill: "#f2c14e" });
      k.text({
        text: "01",
        font: "grotesk",
        x: 50,
        y: 270,
        w: 460,
        h: 250,
        size: 210,
        weight: 700,
        color: "#f2f0ea",
        spacing: -6,
      });
      k.text({
        name: "Headline",
        text: "Type\nworkshop",
        font: "grotesk",
        x: 580,
        y: 600,
        w: 470,
        h: 240,
        size: 92,
        lh: 0.92,
        spacing: -3,
        color: INK,
      });
      k.text({
        text: "Every Thursday\n19:00 · Studio 4",
        x: 584,
        y: 900,
        w: 460,
        h: 100,
        size: 30,
        weight: 400,
        lh: 1.3,
        color: INK,
      });
      k.text({
        text: "4 sessions\nfrom ₹1,200",
        font: "grotesk",
        x: 50,
        y: 900,
        w: 460,
        h: 120,
        size: 44,
        weight: 700,
        lh: 1.1,
        color: INK,
      });
    },
  },
  {
    slug: "podcast-episode",
    title: "Podcast episode",
    format: "square",
    w: 1080,
    h: 1080,
    background: "#e9e4d8",
    tags: ["podcast", "audio", "minimal"],
    draw: (k) => {
      for (const r of [330, 258, 184])
        k.ellipse({
          name: "Ring",
          x: 540 - r,
          y: 400 - r,
          w: r * 2,
          h: r * 2,
          stroke: INK,
          strokeWidth: 2,
        });
      k.ellipse({ name: "Core", x: 430, y: 290, w: 220, h: 220, fill: "#e5482a" });
      k.text({
        text: "EPISODE 42",
        x: 0,
        y: 815,
        w: 1080,
        h: 34,
        size: 26,
        spacing: 5,
        align: "center",
        color: INK,
      });
      k.text({
        name: "Title",
        text: "The quiet power\nof good defaults",
        font: "soft",
        weight: 400,
        italic: true,
        x: 90,
        y: 865,
        w: 900,
        h: 150,
        size: 70,
        lh: 0.98,
        align: "center",
        color: INK,
      });
    },
  },
  {
    slug: "new-season-drop",
    title: "New season drop",
    format: "portrait",
    w: 1080,
    h: 1350,
    background: "#d7e3d4",
    tags: ["product", "fashion", "launch"],
    draw: (k) => {
      const green = "#2d4a3e";
      k.rect({ name: "Panel", x: 540, y: 0, w: 540, h: 1350, fill: green });
      k.text({
        text: "SS25",
        x: 600,
        y: 92,
        w: 400,
        h: 40,
        size: 30,
        spacing: 6,
        align: "right",
        color: "#d7e3d4",
      });
      k.shape({
        shape: "blob soft",
        name: "Product",
        x: 620,
        y: 360,
        w: 380,
        h: 380,
        fill: "#f2b48f",
      });
      k.shape({
        shape: "leaf",
        name: "Leaf",
        x: 890,
        y: 330,
        w: 110,
        h: 110,
        fill: "#a8c79a",
        rotation: 20,
      });
      k.text({
        name: "Headline",
        text: "New\nseason\ndrop",
        font: "serif",
        x: 70,
        y: 90,
        w: 460,
        h: 520,
        size: 150,
        lh: 0.88,
        color: green,
      });
      k.text({
        text: "Cut in Jaipur from handloom linen. Breathes in May, layers in December.",
        x: 70,
        y: 660,
        w: 420,
        h: 180,
        size: 32,
        weight: 400,
        lh: 1.35,
        color: green,
      });
      k.text({
        text: "Linen overshirt\nin peach",
        x: 70,
        y: 1000,
        w: 440,
        h: 100,
        size: 34,
        weight: 400,
        lh: 1.25,
        color: green,
      });
      k.rect({ name: "Price tag", x: 70, y: 1150, w: 200, h: 80, fill: green });
      k.text({
        text: "₹2,499",
        x: 70,
        y: 1150,
        w: 200,
        h: 80,
        size: 40,
        weight: 600,
        align: "center",
        valign: "middle",
        color: "#d7e3d4",
      });
    },
  },
];
