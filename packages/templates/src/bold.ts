import type { Template } from "./types";

const INK = "#121212";

// loud ones: condensed posters, wide tech type, swiss grids
export const BOLD: Template[] = [
  {
    slug: "night-shift",
    title: "Night shift",
    format: "portrait",
    w: 1080,
    h: 1350,
    background: "#ff5b1f",
    tags: ["music", "gig", "poster"],
    draw: (k) => {
      // one path, not 49 layers
      let dots = "";
      for (let r = 0; r < 7; r++)
        for (let c = 0; c < 7; c++) {
          const s = (12 + ((r + c) % 5) * 8) / 2;
          const x = 28 + c * 56 - s;
          dots += `M${x} ${28 + r * 56}a${s} ${s} 0 1 0 ${2 * s} 0a${s} ${s} 0 1 0 ${-2 * s} 0Z`;
        }
      k.path({ name: "Halftone", d: dots, x: 592, y: 52, w: 392, h: 392, fill: INK });
      k.text({
        name: "Headline",
        text: "NIGHT\nSHIFT",
        font: "poster",
        x: 60,
        y: 470,
        w: 960,
        h: 620,
        size: 300,
        lh: 1,
        color: INK,
      });
      k.rect({ name: "Rule", x: 60, y: 1110, w: 960, h: 4, fill: INK });
      k.text({
        text: "FRI 21 NOV\nDOORS 22:00",
        font: "mono",
        x: 60,
        y: 1140,
        w: 460,
        h: 120,
        size: 36,
        weight: 700,
        lh: 1.3,
        color: INK,
      });
      k.text({
        text: "Warehouse 9\nwith Lune, Okami, Fern",
        font: "mono",
        x: 540,
        y: 1140,
        w: 480,
        h: 120,
        size: 30,
        lh: 1.4,
        align: "right",
        color: INK,
      });
    },
  },
  {
    slug: "version-two",
    title: "Version two launch",
    format: "square",
    w: 1080,
    h: 1080,
    background: "#0c0c0c",
    tags: ["product", "launch", "tech"],
    draw: (k) => {
      const lime = "#c8f04a";
      for (let i = 1; i < 6; i++) {
        k.rect({ name: "Grid", x: i * 180, y: 0, w: 1, h: 1080, fill: "#ffffff", opacity: 0.12 });
        k.rect({ name: "Grid", x: 0, y: i * 180, w: 1080, h: 1, fill: "#ffffff", opacity: 0.12 });
      }
      k.text({
        text: "RELEASE 2.0 / 2025",
        font: "mono",
        x: 60,
        y: 60,
        w: 600,
        h: 36,
        size: 26,
        color: lime,
      });
      k.text({
        name: "Headline",
        text: "Faster.\nLighter.\nYours.",
        font: "wide",
        weight: 800,
        x: 56,
        y: 300,
        w: 980,
        h: 460,
        size: 138,
        lh: 1,
        spacing: -4,
        color: "#f4f4f0",
      });
      k.rect({ name: "Chip", x: 60, y: 900, w: 360, h: 100, fill: lime });
      k.text({
        text: "Update now",
        font: "wide",
        x: 60,
        y: 900,
        w: 360,
        h: 100,
        size: 38,
        align: "center",
        valign: "middle",
        color: INK,
      });
      k.text({
        text: "2x render speed\n40% smaller files",
        font: "mono",
        x: 600,
        y: 910,
        w: 420,
        h: 90,
        size: 28,
        lh: 1.4,
        align: "right",
        color: "#9a9a92",
      });
    },
  },
  {
    slug: "flash-sale",
    title: "Flash sale banner",
    format: "banner",
    w: 1500,
    h: 500,
    background: "#ffd23f",
    tags: ["sale", "retail", "banner"],
    draw: (k) => {
      for (let i = 0; i < 7; i++)
        k.rect({ name: "Stripe", x: 940 + i * 80, y: 0, w: 40, h: 500, fill: INK, opacity: 0.9 });
      k.rect({ name: "Badge", x: 1010, y: 130, w: 380, h: 240, fill: "#ff3b2f" });
      k.text({
        text: "-60%",
        font: "poster",
        x: 1010,
        y: 130,
        w: 380,
        h: 240,
        size: 160,
        align: "center",
        valign: "middle",
        color: "#fff8e8",
      });
      k.text({
        name: "Headline",
        text: "FLASH SALE",
        font: "poster",
        x: 80,
        y: 100,
        w: 840,
        h: 210,
        size: 176,
        color: INK,
      });
      k.text({
        text: "48 hours only · every jacket, boot and bag",
        font: "grotesk",
        weight: 600,
        x: 84,
        y: 340,
        w: 820,
        h: 50,
        size: 36,
        color: INK,
      });
    },
  },
  {
    slug: "form-follows",
    title: "Exhibition poster",
    format: "a4",
    w: 794,
    h: 1123,
    background: "#efece4",
    tags: ["exhibition", "swiss", "print"],
    draw: (k) => {
      const cells = [
        "#1f3fbf",
        "#efece4",
        "#e5482a",
        INK,
        "#efece4",
        "#1f3fbf",
        "#f2c14e",
        INK,
        "#efece4",
      ];
      cells.forEach((fill, i) => {
        const x = 60 + (i % 3) * 225;
        const y = 60 + Math.floor(i / 3) * 225;
        if (i === 4) k.ellipse({ name: "Circle", x, y, w: 225, h: 225, fill: "#e5482a" });
        else k.rect({ name: "Cell", x, y, w: 225, h: 225, fill });
      });
      k.text({
        name: "Headline",
        text: "Form\nfollows",
        font: "grotesk",
        weight: 800,
        x: 56,
        y: 760,
        w: 680,
        h: 220,
        size: 112,
        lh: 0.9,
        spacing: -4,
        color: INK,
      });
      k.text({
        text: "Modernist posters 1950 to 1975\nKunsthal Noord · 12.03 to 30.06",
        font: "grotesk",
        weight: 500,
        x: 60,
        y: 1000,
        w: 680,
        h: 70,
        size: 22,
        lh: 1.35,
        color: INK,
      });
    },
  },
];
