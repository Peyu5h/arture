import type { Template } from "./types";

// menus and festive sales in tamil, hindi and malayalam; names and shops are made up
export const INDIA_FOOD: Template[] = [
  {
    slug: "tiffin-menu",
    title: "Tiffin menu",
    format: "a4",
    w: 794,
    h: 1123,
    background: "#f4ecd8",
    tags: ["menu", "food", "tamil", "south indian", "print"],
    draw: (k) => {
      const leaf = "#1e4a2a";
      const chilli = "#b23a1e";
      const cream = "#f4ecd8";
      k.rect({ name: "Band", x: 0, y: 0, w: 794, h: 210, fill: leaf });
      k.shape({
        shape: "leaf",
        name: "Leaf",
        x: 620,
        y: 24,
        w: 130,
        h: 160,
        fill: "#4f8a3c",
        rotation: 18,
      });
      k.text({
        text: "காலை டிஃபன்",
        font: "tamil",
        x: 48,
        y: 36,
        w: 560,
        h: 96,
        size: 68,
        color: cream,
      });
      k.text({
        text: "Kaveri Tiffin Room · Mylapore",
        x: 50,
        y: 140,
        w: 560,
        h: 34,
        size: 22,
        weight: 400,
        color: cream,
        opacity: 0.8,
      });
      const items = [
        ["இட்லி (2)", "Idli with sambar and chutney", "₹40"],
        ["மெது வடை", "Medu vada", "₹35"],
        ["மசாலா தோசை", "Masala dosa", "₹80"],
        ["வெண் பொங்கல்", "Ven pongal with ghee", "₹70"],
        ["ஊத்தப்பம்", "Onion uthappam", "₹75"],
        ["ஃபில்டர் காபி", "Filter coffee", "₹25"],
      ] as const;
      items.forEach(([ta, en, price], i) => {
        const y = 250 + i * 122;
        k.text({ text: ta, font: "tamil", x: 48, y, w: 520, h: 52, size: 36, color: leaf });
        k.text({
          text: en,
          x: 50,
          y: y + 54,
          w: 520,
          h: 30,
          size: 20,
          weight: 400,
          color: leaf,
          opacity: 0.7,
        });
        k.text({
          text: price,
          x: 594,
          y: y + 4,
          w: 152,
          h: 44,
          size: 32,
          weight: 600,
          align: "right",
          color: chilli,
        });
        if (i < items.length - 1)
          k.rect({ name: "Rule", x: 48, y: y + 104, w: 698, h: 1, fill: leaf, opacity: 0.2 });
      });
      k.rect({ name: "Footer", x: 48, y: 1010, w: 698, h: 2, fill: chilli });
      k.text({
        text: "காலை 6 மணி முதல் 11 மணி வரை · 6 am to 11 am",
        font: "tamil",
        x: 48,
        y: 1030,
        w: 698,
        h: 44,
        size: 22,
        align: "center",
        color: leaf,
      });
    },
  },
  {
    slug: "aaj-ki-thali",
    title: "Aaj ki thali",
    format: "portrait",
    w: 1080,
    h: 1350,
    background: "#fdf3e1",
    tags: ["menu", "food", "hindi", "restaurant", "thali"],
    draw: (k) => {
      const red = "#7a1f1f";
      k.text({
        text: "आज की थाली",
        font: "hindi",
        x: 80,
        y: 60,
        w: 920,
        h: 170,
        size: 128,
        align: "center",
        color: red,
      });
      k.text({
        text: "शुद्ध शाकाहारी · Pure veg",
        font: "hindi",
        x: 80,
        y: 236,
        w: 920,
        h: 50,
        size: 34,
        weight: 500,
        align: "center",
        color: red,
        opacity: 0.75,
      });
      k.ellipse({ name: "Plate rim", x: 280, y: 320, w: 520, h: 520, fill: "#c3c6cb" });
      k.ellipse({ name: "Plate", x: 300, y: 340, w: 480, h: 480, fill: "#e6e7e9" });
      const bowls = [
        [370, 400, "#e0a526", "Dal"],
        [560, 400, "#d0611f", "Paneer"],
        [370, 590, "#6b8e23", "Sabzi"],
        [560, 590, "#f7f4ec", "Raita"],
      ] as const;
      for (const [x, y, fill, name] of bowls) {
        k.ellipse({ name: `${name} bowl`, x, y, w: 150, h: 150, fill: "#b4b7bc" });
        k.ellipse({ name, x: x + 12, y: y + 12, w: 126, h: 126, fill });
      }
      k.ellipse({ name: "Gulab jamun", x: 505, y: 548, w: 70, h: 70, fill: "#6e2a12" });
      k.text({
        text: "दाल · पनीर · सब्ज़ी · रायता · चावल · 2 रोटी · गुलाब जामुन",
        font: "hindi",
        x: 100,
        y: 880,
        w: 880,
        h: 110,
        size: 38,
        weight: 500,
        align: "center",
        lh: 1.35,
        color: "#3a1408",
      });
      k.rect({ name: "Price", x: 380, y: 1030, w: 320, h: 120, radius: 60, fill: red });
      k.text({
        text: "₹199",
        font: "hindi",
        x: 380,
        y: 1030,
        w: 320,
        h: 120,
        size: 68,
        align: "center",
        valign: "middle",
        color: "#fdf3e1",
      });
      k.text({
        text: "रोज़ दोपहर 12 से 3 बजे तक",
        font: "hindi",
        x: 80,
        y: 1200,
        w: 920,
        h: 56,
        size: 34,
        weight: 500,
        align: "center",
        color: red,
      });
    },
  },
  {
    slug: "diwali-dhamaka",
    title: "Diwali sale",
    format: "square",
    w: 1080,
    h: 1080,
    background: "#4a0d1a",
    tags: ["sale", "festive", "hindi", "diwali", "sweets"],
    draw: (k) => {
      const gold = "#f5b83d";
      const cream = "#fff2d6";
      for (const [x, y, s] of [
        [70, 70, 90],
        [930, 110, 70],
        [880, 520, 50],
        [120, 560, 56],
      ] as const)
        k.shape({ shape: "sparkle", name: "Sparkle", x, y, w: s, h: s, fill: gold });
      k.text({
        text: "दिवाली",
        font: "hindi",
        x: 80,
        y: 70,
        w: 920,
        h: 250,
        size: 210,
        align: "center",
        color: gold,
      });
      k.text({
        text: "धमाका सेल",
        font: "hindiBanner",
        x: 80,
        y: 320,
        w: 920,
        h: 150,
        size: 116,
        align: "center",
        color: cream,
      });
      k.text({
        text: "सभी मिठाइयों पर 20% छूट",
        font: "hindi",
        x: 80,
        y: 490,
        w: 920,
        h: 70,
        size: 48,
        weight: 500,
        align: "center",
        color: cream,
        opacity: 0.9,
      });
      k.rect({ name: "Price", x: 340, y: 600, w: 400, h: 100, radius: 50, fill: gold });
      k.text({
        text: "₹499 से शुरू",
        font: "hindi",
        x: 340,
        y: 600,
        w: 400,
        h: 100,
        size: 46,
        align: "center",
        valign: "middle",
        color: "#4a0d1a",
      });
      for (const x of [250, 490, 730]) {
        k.shape({ shape: "leaf", name: "Flame", x: x + 30, y: 770, w: 40, h: 70, fill: "#ffb02e" });
        k.ellipse({ name: "Diya", x, y: 840, w: 100, h: 44, fill: "#c2501c" });
      }
      k.text({
        text: "मधुर मिष्ठान भंडार · इंदौर",
        font: "hindi",
        x: 80,
        y: 950,
        w: 920,
        h: 56,
        size: 32,
        weight: 500,
        align: "center",
        color: gold,
      });
    },
  },
  {
    slug: "onam-offer",
    title: "Onam saree offer",
    format: "story",
    w: 1080,
    h: 1920,
    background: "#fbf4e2",
    tags: ["sale", "festive", "malayalam", "onam", "fashion"],
    draw: (k) => {
      const maroon = "#8a1c1c";
      const kasavu = "#c9a227";
      const rings = [
        [240, 200, 600, "#f28c28"],
        [290, 250, 500, "#f6c945"],
        [340, 300, 400, "#c0392b"],
        [390, 350, 300, "#fbf4e2"],
        [430, 390, 220, "#4e8b3a"],
      ] as const;
      for (const [x, y, s, fill] of rings) k.ellipse({ name: "Pookalam", x, y, w: s, h: s, fill });
      k.shape({ shape: "flower", name: "Flower", x: 460, y: 420, w: 160, h: 160, fill: "#f6c945" });
      k.text({
        text: "ഓണം ഓഫർ",
        font: "malayalam",
        x: 40,
        y: 880,
        w: 1000,
        h: 180,
        size: 124,
        align: "center",
        color: maroon,
      });
      k.text({
        text: "എല്ലാ സാരികൾക്കും 30% കിഴിവ്",
        font: "malayalam",
        x: 80,
        y: 1090,
        w: 920,
        h: 150,
        size: 56,
        weight: 500,
        align: "center",
        lh: 1.3,
        color: "#3d2a12",
      });
      k.rect({ name: "Price", x: 290, y: 1280, w: 500, h: 120, radius: 60, fill: maroon });
      k.text({
        text: "₹1,499 മുതൽ",
        font: "malayalam",
        x: 290,
        y: 1280,
        w: 500,
        h: 120,
        size: 54,
        align: "center",
        valign: "middle",
        color: "#fbf4e2",
      });
      k.text({
        text: "ഓണാശംസകൾ",
        font: "malayalam",
        x: 80,
        y: 1460,
        w: 920,
        h: 100,
        size: 68,
        align: "center",
        color: kasavu,
      });
      k.text({
        text: "ശ്രീ ലക്ഷ്മി സിൽക്സ്, തൃശ്ശൂർ",
        font: "malayalam",
        x: 80,
        y: 1580,
        w: 920,
        h: 60,
        size: 36,
        weight: 500,
        align: "center",
        color: "#3d2a12",
      });
      k.rect({ name: "Kasavu", x: 0, y: 1720, w: 1080, h: 44, fill: kasavu });
      k.rect({ name: "Kasavu line", x: 0, y: 1790, w: 1080, h: 12, fill: kasavu });
    },
  },
];
