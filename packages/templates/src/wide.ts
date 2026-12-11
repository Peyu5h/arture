import type { TemplateDef } from "./types";

const INK = "#17160f";
const PAPER = "#f6efe0";

export const WIDE: TemplateDef[] = [
  {
    slug: "quarterly-review",
    title: "Quarterly review",
    format: "slides",
    w: 1920,
    h: 1080,
    background: "#faf8f3",
    tags: ["report", "business", "chart"],
    draw: (k) => {
      k.text({
        text: "Q4 REVIEW · SLIDE 3",
        x: 120,
        y: 110,
        w: 800,
        h: 34,
        size: 26,
        spacing: 4,
        color: "#6b665c",
      });
      k.text({
        name: "Title",
        text: "Revenue grew\n32 percent in Q4",
        font: "serif",
        x: 120,
        y: 180,
        w: 1000,
        h: 300,
        size: 124,
        lh: 0.95,
        color: INK,
      });
      k.text({
        text: "Two launches and the new pricing page carried most of it. Churn held at 2.1 percent.",
        x: 120,
        y: 560,
        w: 760,
        h: 140,
        size: 34,
        weight: 400,
        lh: 1.35,
        color: "#57524a",
      });
      k.text({
        text: "+32%",
        font: "serif",
        x: 1180,
        y: 230,
        w: 610,
        h: 170,
        size: 150,
        align: "right",
        color: "#e5482a",
      });
      const bars = [220, 280, 250, 330, 520];
      const labels = ["Q4 '23", "Q1", "Q2", "Q3", "Q4"];
      bars.forEach((h, i) => {
        const x = 1180 + i * 130;
        k.rect({
          name: `Bar ${labels[i]}`,
          x,
          y: 940 - h,
          w: 90,
          h,
          fill: i === 4 ? "#e5482a" : "#d9d3c7",
        });
        k.text({
          text: labels[i]!,
          x,
          y: 962,
          w: 90,
          h: 34,
          size: 26,
          weight: 400,
          align: "center",
          color: "#6b665c",
        });
      });
      k.text({
        text: "Source: finance team, January 2026",
        x: 120,
        y: 962,
        w: 760,
        h: 34,
        size: 26,
        weight: 400,
        color: "#6b665c",
      });
    },
  },
  {
    slug: "event-agenda",
    title: "Event agenda",
    format: "slides",
    w: 1920,
    h: 1080,
    background: INK,
    tags: ["event", "agenda", "dark"],
    draw: (k) => {
      k.text({
        name: "Title",
        text: "Agenda",
        font: "wide",
        x: 120,
        y: 100,
        w: 900,
        h: 170,
        size: 150,
        color: PAPER,
      });
      k.text({
        text: "Design systems day · 4 June",
        x: 124,
        y: 285,
        w: 900,
        h: 40,
        size: 30,
        weight: 400,
        color: "#a39e92",
      });
      const talks = [
        ["09:30", "Tokens that survive\na rebrand", "Ananya Rao, Fieldnote"],
        ["11:00", "Motion as a system", "Kenji Mori, Parcel"],
        ["14:00", "Shipping the\nboring parts", "Farhan Qureshi, Northwind"],
      ] as const;
      talks.forEach(([time, title, who], i) => {
        const x = 120 + i * 580;
        k.rect({ name: "Rule", x, y: 470, w: 520, h: 2, fill: "#e5482a" });
        k.text({ text: time, x, y: 500, w: 520, h: 40, size: 30, color: "#e5482a" });
        k.text({
          text: title,
          font: "wide",
          weight: 600,
          x,
          y: 556,
          w: 500,
          h: 150,
          size: 42,
          lh: 1,
          color: PAPER,
        });
        k.text({ text: who, x, y: 730, w: 520, h: 36, size: 26, weight: 400, color: "#a39e92" });
      });
      k.rect({ name: "Rule", x: 120, y: 900, w: 1680, h: 1, fill: "#a39e92", opacity: 0.4 });
      k.text({
        text: "Jio World Centre, Mumbai · Doors 09:00 · Lunch included",
        x: 120,
        y: 936,
        w: 1680,
        h: 40,
        size: 30,
        weight: 400,
        color: PAPER,
      });
    },
  },
  {
    slug: "hiring-banner",
    title: "Hiring banner",
    format: "banner",
    w: 1500,
    h: 500,
    background: INK,
    tags: ["hiring", "linkedin", "dark"],
    draw: (k) => {
      for (let r = 0; r < 4; r++)
        for (let c = 0; c < 6; c++)
          k.ellipse({
            name: "Dot",
            x: 1060 + c * 60,
            y: 120 + r * 60,
            w: 16,
            h: 16,
            fill: "#e5482a",
          });
      k.text({
        text: "WE ARE HIRING",
        x: 90,
        y: 100,
        w: 600,
        h: 34,
        size: 26,
        spacing: 4,
        color: "#e5482a",
      });
      k.text({
        name: "Headline",
        text: "Product designer,\nBengaluru or remote",
        font: "grotesk",
        x: 90,
        y: 150,
        w: 900,
        h: 220,
        size: 84,
        spacing: -2,
        lh: 0.95,
        color: PAPER,
      });
      k.text({
        text: "arture.app/careers",
        x: 92,
        y: 400,
        w: 600,
        h: 34,
        size: 26,
        weight: 400,
        color: "#a39e92",
      });
    },
  },
  {
    slug: "newsletter-header",
    title: "Newsletter header",
    format: "banner",
    w: 1500,
    h: 500,
    background: "#f6f2ea",
    tags: ["newsletter", "editorial", "header"],
    draw: (k) => {
      k.text({
        name: "Masthead",
        text: "The Margin",
        font: "serif",
        x: 90,
        y: 110,
        w: 940,
        h: 180,
        size: 160,
        color: INK,
      });
      k.text({
        text: "Notes on type, tools and craft · Issue 18",
        x: 96,
        y: 310,
        w: 900,
        h: 40,
        size: 30,
        weight: 400,
        color: "#6b665b",
      });
      k.rect({ name: "Rule", x: 96, y: 408, w: 1314, h: 2, fill: INK });
      k.rect({ name: "Block", x: 1110, y: 90, w: 300, h: 320, fill: INK });
      k.shape({
        shape: "asterisk",
        name: "Mark",
        x: 1170,
        y: 160,
        w: 180,
        h: 180,
        fill: "#e5482a",
      });
    },
  },
];
