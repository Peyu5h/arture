import type { TemplateDef } from "./types";

// creator and retro looks: a video thumbnail, a coaching ad, a riso poetry night and a
// seventies fair. names, institutes and venues are made up
export const CREATOR: TemplateDef[] = [
  {
    slug: "budget-setup-thumbnail",
    title: "Video thumbnail",
    format: "slides",
    w: 1920,
    h: 1080,
    background: "#1a1aff",
    tags: ["youtube", "thumbnail", "video", "creator", "tech", "hindi"],
    draw: (k) => {
      const yellow = "#ffe600";
      k.rect({ name: "Panel", x: 1180, y: 0, w: 740, h: 1080, fill: "#2d2dff" });
      k.shape({ shape: "burst", x: 1260, y: 170, w: 580, h: 580, fill: yellow });
      k.text({
        name: "Price",
        text: "₹10K",
        font: "poster",
        x: 1300,
        y: 330,
        w: 500,
        h: 260,
        size: 176,
        color: "#1a1aff",
        align: "center",
        valign: "middle",
      });
      k.text({
        name: "Headline",
        text: "पूरा डेस्क\nसेटअप?",
        font: "hindiBanner",
        x: 100,
        y: 140,
        w: 1060,
        h: 520,
        size: 220,
        lh: 1.05,
        color: "#ffffff",
      });
      k.shape({
        shape: "arrow curved",
        x: 880,
        y: 600,
        w: 300,
        h: 220,
        fill: yellow,
        rotation: -10,
      });
      k.rect({ name: "Tag", x: 100, y: 760, w: 600, h: 120, fill: yellow });
      k.text({
        text: "UNDER BUDGET",
        font: "poster",
        x: 100,
        y: 760,
        w: 600,
        h: 120,
        size: 84,
        color: "#1a1aff",
        align: "center",
        valign: "middle",
      });
    },
  },
  {
    slug: "coaching-admissions",
    title: "Coaching admissions",
    format: "portrait",
    w: 1080,
    h: 1350,
    background: "#eaf3fb",
    tags: ["coaching", "education", "admissions", "exam", "jee", "students"],
    draw: (k) => {
      const navy = "#142c45";
      const blue = "#2a6fdb";
      k.rect({ name: "Ribbon", x: 80, y: 90, w: 360, h: 60, radius: 6, fill: "#ffc83d" });
      k.text({
        text: "ADMISSIONS OPEN",
        font: "jakarta",
        weight: 800,
        x: 80,
        y: 90,
        w: 360,
        h: 60,
        size: 26,
        spacing: 2,
        color: navy,
        align: "center",
        valign: "middle",
      });
      k.text({
        name: "Headline",
        text: "JEE 2028\nFoundation batch",
        font: "jakarta",
        weight: 800,
        x: 80,
        y: 200,
        w: 920,
        h: 260,
        size: 104,
        lh: 1.05,
        spacing: -2,
        color: navy,
      });
      k.text({
        text: "For students moving to class 11 this June",
        font: "jakarta",
        weight: 500,
        x: 84,
        y: 480,
        w: 900,
        h: 50,
        size: 34,
        color: "#466079",
      });
      k.rect({ name: "Card", x: 80, y: 580, w: 920, h: 440, radius: 12, fill: "#d5e7f6" });
      const points = [
        "Batches of 30, not 300",
        "Weekly tests with rank analysis",
        "Doubt desk open till 9 pm",
        "Hindi and English medium",
      ];
      points.forEach((p, i) => {
        k.shape({ shape: "circle", x: 130, y: 640 + i * 95, w: 28, h: 28, fill: blue });
        k.text({
          text: p,
          font: "jakarta",
          weight: 600,
          x: 184,
          y: 628 + i * 95,
          w: 780,
          h: 56,
          size: 38,
          color: navy,
        });
      });
      k.rect({ name: "Button", x: 80, y: 1090, w: 520, h: 100, radius: 10, fill: blue });
      k.text({
        text: "Free demo class",
        font: "jakarta",
        weight: 700,
        x: 80,
        y: 1090,
        w: 520,
        h: 100,
        size: 38,
        color: "#ffffff",
        align: "center",
        valign: "middle",
      });
      k.text({
        text: "Pragati Classes\n98765 12345 · Kota",
        font: "jakarta",
        weight: 600,
        x: 640,
        y: 1094,
        w: 360,
        h: 96,
        size: 28,
        lh: 1.4,
        color: navy,
        align: "right",
      });
    },
  },
  {
    slug: "kavi-sammelan",
    title: "Poetry night poster",
    format: "portrait",
    w: 1080,
    h: 1350,
    background: "#f7efe2",
    tags: ["poetry", "event", "hindi", "retro", "riso", "culture"],
    draw: (k) => {
      const blue = "#1d2a6b";
      const pink = "#e8457a";
      k.shape({ shape: "halftone", x: 420, y: 60, w: 600, h: 600, fill: pink });
      k.shape({ shape: "circle", x: 560, y: 180, w: 380, h: 380, fill: blue, opacity: 0.9 });
      k.text({
        name: "Headline",
        text: "कवि\nसम्मेलन",
        font: "hindiSlab",
        x: 80,
        y: 560,
        w: 920,
        h: 380,
        size: 180,
        lh: 1.02,
        color: blue,
      });
      k.rect({ name: "Rule", x: 80, y: 980, w: 920, h: 4, fill: blue });
      k.text({
        text: "SAT 22 NOV\n7 PM ONWARDS",
        font: "mono",
        x: 80,
        y: 1020,
        w: 440,
        h: 100,
        size: 34,
        lh: 1.35,
        color: blue,
      });
      k.text({
        text: "LAKE VIEW LAWN, BHOPAL\nENTRY FREE",
        font: "mono",
        x: 540,
        y: 1020,
        w: 460,
        h: 100,
        size: 34,
        lh: 1.35,
        color: blue,
        align: "right",
      });
      k.text({
        text: "हास्य, वीर और श्रृंगार रस के नौ कवि",
        font: "hindiSerif",
        x: 80,
        y: 1170,
        w: 920,
        h: 60,
        size: 40,
        color: blue,
      });
    },
  },
  {
    slug: "records-fair",
    title: "Record fair story",
    format: "story",
    w: 1080,
    h: 1920,
    background: "#f3e3c3",
    tags: ["music", "retro", "vinyl", "event", "market", "story"],
    draw: (k) => {
      const brown = "#3a2416";
      const rust = "#c5541f";
      const green = "#2f6b5e";
      const stripes = [rust, "#e08a2e", "#e9b949", green];
      stripes.forEach((c, i) => {
        k.rect({ name: `Stripe ${i + 1}`, x: 0, y: 1300 + i * 70, w: 1080, h: 70, fill: c });
      });
      k.shape({ shape: "sun", x: 290, y: 140, w: 500, h: 500, fill: rust });
      k.shape({ shape: "ring", x: 440, y: 290, w: 200, h: 200, fill: "#f3e3c3" });
      k.text({
        name: "Headline",
        text: "Sunday\nRecord Fair",
        font: "fat",
        x: 80,
        y: 700,
        w: 920,
        h: 340,
        size: 150,
        lh: 1.02,
        color: brown,
        align: "center",
      });
      k.text({
        text: "Bollywood pressings, jazz, Carnatic\nand forty crates of rare grooves",
        font: "clean",
        x: 120,
        y: 1080,
        w: 840,
        h: 110,
        size: 36,
        lh: 1.4,
        color: "#6c4a30",
        align: "center",
      });
      k.rect({ name: "Base", x: 0, y: 1580, w: 1080, h: 340, fill: brown });
      k.text({
        text: "12 JANUARY · 11 AM TO 8 PM\nOLD MILL YARD, KALA GHODA",
        font: "clean",
        weight: 600,
        x: 80,
        y: 1660,
        w: 920,
        h: 110,
        size: 36,
        lh: 1.5,
        spacing: 2,
        color: "#f3e3c3",
        align: "center",
      });
    },
  },
];
