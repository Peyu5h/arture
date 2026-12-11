import type { TemplateDef } from "./types";

// regional menus and shop offers; shop names are made up
export const INDIA_MENUS: TemplateDef[] = [
  {
    slug: "biryani-menu-telugu",
    title: "Biryani menu",
    format: "portrait",
    w: 1080,
    h: 1350,
    background: "#2b1a12",
    tags: ["menu", "food", "telugu", "biryani", "restaurant"],
    draw: (k) => {
      const saffron = "#f2a541";
      const cream = "#f7ecd9";
      k.shape({
        shape: "mandala",
        name: "Mandala",
        x: 700,
        y: 60,
        w: 300,
        h: 300,
        fill: saffron,
        opacity: 0.16,
      });
      k.text({
        text: "బిర్యానీ",
        font: "teluguBanner",
        x: 80,
        y: 70,
        w: 700,
        h: 200,
        size: 168,
        color: saffron,
      });
      k.text({
        text: "Sitara Biryani Ghar · Ameerpet",
        x: 84,
        y: 280,
        w: 800,
        h: 40,
        size: 28,
        weight: 400,
        color: cream,
        opacity: 0.75,
      });
      const items = [
        ["చికెన్ దమ్ బిర్యానీ", "Chicken dum biryani", "₹260"],
        ["మటన్ బిర్యానీ", "Mutton biryani", "₹340"],
        ["వెజ్ బిర్యానీ", "Veg biryani", "₹190"],
        ["పనీర్ బిర్యానీ", "Paneer biryani", "₹220"],
        ["డబుల్ కా మీఠా", "Double ka meetha", "₹90"],
      ] as const;
      items.forEach(([te, en, price], i) => {
        const y = 400 + i * 150;
        k.text({ text: te, font: "telugu", x: 80, y, w: 700, h: 64, size: 46, color: cream });
        k.text({
          text: en,
          x: 82,
          y: y + 66,
          w: 700,
          h: 34,
          size: 24,
          weight: 400,
          color: "#c9b8a2",
        });
        k.text({
          text: price,
          x: 760,
          y: y + 2,
          w: 240,
          h: 56,
          size: 44,
          weight: 600,
          align: "right",
          color: saffron,
        });
        if (i < items.length - 1)
          k.rect({ name: "Rule", x: 80, y: y + 124, w: 920, h: 1, fill: cream, opacity: 0.2 });
      });
      k.text({
        text: "ఇంటికి డెలివరీ · 98765 43210",
        font: "telugu",
        x: 80,
        y: 1210,
        w: 920,
        h: 60,
        size: 34,
        align: "center",
        color: saffron,
      });
    },
  },
  {
    slug: "fafda-jalebi-gujarati",
    title: "Farsan offer",
    format: "square",
    w: 1080,
    h: 1080,
    background: "#ffd84d",
    tags: ["food", "offer", "gujarati", "snacks", "shop"],
    draw: (k) => {
      const ink = "#3a1d0b";
      const red = "#d1362f";
      k.shape({ shape: "scallop badge", name: "Badge", x: 700, y: 620, w: 320, h: 320, fill: red });
      k.text({
        text: "₹120\n250 ગ્રામ",
        font: "gujarati",
        x: 700,
        y: 690,
        w: 320,
        h: 180,
        size: 56,
        align: "center",
        lh: 1.15,
        color: "#ffffff",
      });
      k.text({
        text: "રવિવારની સવાર",
        font: "gujarati",
        x: 80,
        y: 90,
        w: 920,
        h: 70,
        size: 48,
        color: red,
      });
      k.text({
        text: "ગરમ ગરમ\nફાફડા જલેબી",
        font: "gujarati",
        x: 76,
        y: 170,
        w: 940,
        h: 360,
        size: 140,
        lh: 1.1,
        color: ink,
      });
      k.text({
        text: "સાથે કઢી, પપૈયા સંભારો અને તળેલા મરચાં",
        font: "gujarati",
        x: 80,
        y: 560,
        w: 600,
        h: 120,
        size: 38,
        lh: 1.3,
        color: ink,
      });
      k.text({
        text: "Shree Ambica Farsan · Maninagar",
        x: 80,
        y: 960,
        w: 600,
        h: 40,
        size: 26,
        weight: 500,
        color: ink,
      });
    },
  },
  {
    slug: "dhaba-menu-punjabi",
    title: "Dhaba menu",
    format: "a4",
    w: 794,
    h: 1123,
    background: "#fbf3e4",
    tags: ["menu", "food", "punjabi", "dhaba", "print"],
    draw: (k) => {
      const green = "#1d4d2b";
      const mustard = "#e0a526";
      k.rect({ name: "Band", x: 0, y: 0, w: 794, h: 230, fill: green });
      k.shape({ shape: "wave long", name: "Wave", x: 0, y: 200, w: 794, h: 60, fill: mustard });
      k.text({
        text: "ਸ਼ੇਰ-ਏ-ਪੰਜਾਬ ਢਾਬਾ",
        font: "punjabi",
        x: 48,
        y: 44,
        w: 698,
        h: 100,
        size: 64,
        color: "#fbf3e4",
      });
      k.text({
        text: "GT Road, Murthal · open 24 hours",
        x: 50,
        y: 150,
        w: 698,
        h: 34,
        size: 22,
        weight: 400,
        color: "#fbf3e4",
        opacity: 0.8,
      });
      const items = [
        ["ਆਲੂ ਪਰੌਂਠਾ", "Aloo paratha with white butter", "₹90"],
        ["ਸਰ੍ਹੋਂ ਦਾ ਸਾਗ", "Sarson da saag, makki di roti", "₹180"],
        ["ਦਾਲ ਮੱਖਣੀ", "Dal makhani", "₹160"],
        ["ਛੋਲੇ ਭਟੂਰੇ", "Chole bhature", "₹120"],
        ["ਮਿੱਠੀ ਲੱਸੀ", "Sweet lassi", "₹60"],
      ] as const;
      items.forEach(([pa, en, price], i) => {
        const y = 300 + i * 136;
        k.text({ text: pa, font: "punjabi", x: 48, y, w: 520, h: 56, size: 38, color: green });
        k.text({
          text: en,
          x: 50,
          y: y + 58,
          w: 520,
          h: 30,
          size: 20,
          weight: 400,
          color: "#3d5c45",
        });
        k.text({
          text: price,
          x: 594,
          y: y + 6,
          w: 152,
          h: 44,
          size: 32,
          weight: 600,
          align: "right",
          color: "#a5431f",
        });
        if (i < items.length - 1)
          k.rect({ name: "Rule", x: 48, y: y + 112, w: 698, h: 1, fill: green, opacity: 0.2 });
      });
      k.text({
        text: "ਜੀ ਆਇਆਂ ਨੂੰ · Welcome",
        font: "punjabi",
        x: 48,
        y: 1020,
        w: 698,
        h: 50,
        size: 28,
        align: "center",
        color: green,
      });
    },
  },
];
