import type { Template } from "./types";

const INK = "#17160f";

export const TALL: Template[] = [
  {
    slug: "mumbai-launch",
    title: "Mumbai launch week",
    format: "story",
    w: 1080,
    h: 1920,
    background: "#1d2a55",
    tags: ["event", "story", "travel"],
    draw: (k) => {
      const sun = "#f2c14e";
      const paper = "#f6efe0";
      k.path({
        name: "Sunrise",
        x: 140,
        y: 260,
        w: 800,
        h: 400,
        d: "M0 400 A400 400 0 0 1 800 400 Z",
        gradient: [sun, "#e5762a", 90],
      });
      k.rect({ name: "Horizon", x: 0, y: 660, w: 1080, h: 6, fill: sun });
      for (const [i, w] of [400, 280, 160].entries())
        k.rect({
          name: "Reflection",
          x: 540 - w / 2,
          y: 720 + i * 44,
          w,
          h: 10,
          fill: sun,
          opacity: 0.6,
        });
      k.text({
        name: "City",
        text: "Mumbai",
        font: "serif",
        x: 80,
        y: 1000,
        w: 920,
        h: 250,
        size: 250,
        color: paper,
      });
      k.text({
        text: "launch week",
        font: "serif",
        italic: true,
        x: 84,
        y: 1240,
        w: 920,
        h: 170,
        size: 150,
        color: sun,
      });
      k.text({
        text: "14 to 18 May · Bandra Kurla Complex",
        x: 84,
        y: 1480,
        w: 920,
        h: 50,
        size: 36,
        weight: 400,
        color: paper,
        opacity: 0.8,
      });
      k.rect({ name: "Button", x: 80, y: 1700, w: 920, h: 110, fill: paper });
      k.text({
        text: "Save your seat",
        x: 80,
        y: 1700,
        w: 920,
        h: 110,
        size: 40,
        weight: 600,
        align: "center",
        valign: "middle",
        color: "#1d2a55",
      });
    },
  },
  {
    slug: "weekend-sale",
    title: "Weekend sale",
    format: "story",
    w: 1080,
    h: 1920,
    background: "#e5482a",
    tags: ["sale", "story", "retail"],
    draw: (k) => {
      const light = "#fff4e8";
      k.text({
        name: "Discount",
        text: "40%",
        font: "poster",
        x: 60,
        y: 200,
        w: 960,
        h: 640,
        size: 450,
        lh: 1,
        color: light,
      });
      k.text({
        text: "OFF EVERYTHING",
        font: "poster",
        x: 80,
        y: 880,
        w: 920,
        h: 170,
        size: 132,
        color: INK,
      });
      for (let i = 0; i < 4; i++)
        k.rect({
          name: "Stripe",
          x: 0,
          y: 1150 + i * 64,
          w: 1080,
          h: 26,
          fill: INK,
          opacity: 1 - i * 0.22,
        });
      k.text({
        text: "Weekend only · Code PAPER40",
        x: 80,
        y: 1500,
        w: 920,
        h: 50,
        size: 38,
        weight: 400,
        color: light,
      });
      k.rect({ name: "Button", x: 80, y: 1680, w: 920, h: 120, fill: INK });
      k.text({
        text: "Shop the sale",
        x: 80,
        y: 1680,
        w: 920,
        h: 120,
        size: 42,
        weight: 600,
        align: "center",
        valign: "middle",
        color: light,
      });
    },
  },
  {
    slug: "summer-menu",
    title: "Summer menu",
    format: "a4",
    w: 794,
    h: 1123,
    background: "#f4efe3",
    tags: ["menu", "food", "print"],
    draw: (k) => {
      const green = "#234b3a";
      k.shape({
        shape: "burst",
        name: "Sun",
        x: 550,
        y: 80,
        w: 190,
        h: 190,
        gradient: ["#f2c14e", "#e5762a", 135],
      });
      k.text({
        name: "Title",
        text: "Summer\nmenu",
        font: "serif",
        x: 64,
        y: 80,
        w: 660,
        h: 240,
        size: 120,
        lh: 0.9,
        color: green,
      });
      k.rect({ name: "Rule", x: 64, y: 360, w: 666, h: 2, fill: green });
      const items = [
        ["Aam panna spritz", "₹220", "Raw mango, mint, black salt"],
        ["Bhutta, three ways", "₹260", "Lime butter, chilli salt"],
        ["Rasam on sourdough", "₹290", "Tomato, curry leaf, ghee"],
        ["Charred cabbage thoran", "₹340", "Coconut, mustard seed"],
        ["Mango shrikhand tart", "₹280", "Cardamom, pistachio"],
      ] as const;
      items.forEach(([name, price, note], i) => {
        const y = 400 + i * 124;
        k.text({ text: name, font: "serif", x: 64, y, w: 520, h: 44, size: 38, color: green });
        k.text({
          text: price,
          x: 600,
          y: y + 6,
          w: 130,
          h: 34,
          size: 26,
          align: "right",
          color: green,
        });
        k.text({
          text: note,
          x: 64,
          y: y + 50,
          w: 520,
          h: 30,
          size: 20,
          weight: 400,
          color: "#6d6a5f",
        });
      });
      k.text({
        text: "Served daily from noon · Casa Lumen",
        x: 64,
        y: 1040,
        w: 666,
        h: 30,
        size: 18,
        weight: 400,
        align: "center",
        color: green,
      });
    },
  },
];
