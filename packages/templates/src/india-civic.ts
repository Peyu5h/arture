import type { Template } from "./types";

// ward election banners and civic posters; candidates, wards and symbols are made up
export const INDIA_CIVIC: Template[] = [
  {
    slug: "ward-banner-telugu",
    title: "Ward candidate banner",
    format: "banner",
    w: 1500,
    h: 500,
    background: "#0f5e63",
    tags: ["election", "political", "banner", "telugu"],
    draw: (k) => {
      const coral = "#e8664a";
      const white = "#ffffff";
      k.ellipse({ name: "Symbol disc", x: 70, y: 60, w: 300, h: 300, fill: white });
      k.shape({ shape: "star", name: "Symbol", x: 135, y: 120, w: 170, h: 170, fill: coral });
      k.text({
        text: "మా గుర్తు",
        font: "teluguBanner",
        x: 70,
        y: 370,
        w: 300,
        h: 44,
        size: 28,
        align: "center",
        color: white,
      });
      k.text({
        text: "వార్డు 12 కౌన్సిలర్ అభ్యర్థి",
        font: "telugu",
        x: 440,
        y: 50,
        w: 1000,
        h: 56,
        size: 38,
        weight: 500,
        color: white,
        opacity: 0.85,
      });
      k.text({
        text: "కె. లక్ష్మి",
        font: "teluguBanner",
        x: 440,
        y: 100,
        w: 700,
        h: 170,
        size: 108,
        color: white,
      });
      k.text({
        name: "Ward number",
        text: "12",
        font: "teluguBanner",
        x: 1160,
        y: 20,
        w: 320,
        h: 400,
        size: 340,
        align: "right",
        color: white,
        opacity: 0.12,
      });
      k.text({
        text: "అభివృద్ధికి మీ ఓటు",
        font: "telugu",
        x: 440,
        y: 300,
        w: 1000,
        h: 80,
        size: 56,
        color: "#ffd28a",
      });
      k.rect({ name: "Strip", x: 0, y: 430, w: 1500, h: 70, fill: coral });
      k.text({
        text: "పోలింగ్ రోజు ఉదయం 7 నుండి సాయంత్రం 6 వరకు",
        font: "telugu",
        x: 440,
        y: 430,
        w: 1000,
        h: 70,
        size: 30,
        weight: 500,
        valign: "middle",
        color: white,
      });
    },
  },
  {
    slug: "ward-banner-tamil",
    title: "Ward candidate banner",
    format: "banner",
    w: 1500,
    h: 500,
    background: "#1f2a44",
    tags: ["election", "political", "banner", "tamil"],
    draw: (k) => {
      const amber = "#f4a259";
      const paper = "#f8f4ec";
      k.rect({ name: "Band", x: 0, y: 0, w: 24, h: 500, fill: amber });
      k.text({
        text: "வார்டு 23 வேட்பாளர்",
        font: "tamil",
        x: 80,
        y: 50,
        w: 900,
        h: 56,
        size: 36,
        weight: 500,
        color: paper,
        opacity: 0.85,
      });
      k.text({
        text: "எஸ். முருகன்",
        font: "tamilBanner",
        x: 80,
        y: 110,
        w: 980,
        h: 150,
        size: 116,
        color: paper,
      });
      k.text({
        text: "மக்களுக்காக உழைப்போம்",
        font: "tamil",
        x: 80,
        y: 290,
        w: 980,
        h: 80,
        size: 54,
        color: amber,
      });
      k.text({
        text: "உங்கள் வாக்கு உங்கள் உரிமை",
        font: "tamil",
        x: 80,
        y: 400,
        w: 980,
        h: 56,
        size: 32,
        weight: 500,
        color: paper,
        opacity: 0.7,
      });
      k.ellipse({ name: "Symbol disc", x: 1130, y: 80, w: 300, h: 300, fill: paper });
      k.shape({
        shape: "sparkle",
        name: "Symbol",
        x: 1195,
        y: 145,
        w: 170,
        h: 170,
        fill: "#1f2a44",
      });
      k.text({
        text: "எங்கள் சின்னம்",
        font: "tamil",
        x: 1100,
        y: 400,
        w: 360,
        h: 50,
        size: 28,
        align: "center",
        color: amber,
      });
    },
  },
  {
    slug: "voter-awareness-kannada",
    title: "Voter awareness poster",
    format: "portrait",
    w: 1080,
    h: 1350,
    background: "#fff7e6",
    tags: ["election", "civic", "poster", "kannada"],
    draw: (k) => {
      const navy = "#1d3557";
      const saffron = "#e76f1e";
      k.text({
        text: "ಮತದಾನ ನಮ್ಮ ಹಕ್ಕು",
        font: "kannadaBanner",
        x: 80,
        y: 70,
        w: 920,
        h: 300,
        size: 120,
        align: "center",
        lh: 1.2,
        color: navy,
      });
      k.rect({
        name: "Ballot",
        x: 470,
        y: 380,
        w: 140,
        h: 200,
        fill: "#ffffff",
        stroke: navy,
        strokeWidth: 4,
        rotation: -8,
      });
      k.shape({
        shape: "star",
        name: "Mark",
        x: 500,
        y: 420,
        w: 80,
        h: 80,
        fill: saffron,
        rotation: -8,
      });
      k.rect({ name: "Box", x: 290, y: 540, w: 500, h: 360, radius: 16, fill: navy });
      k.rect({ name: "Slot", x: 440, y: 566, w: 200, h: 14, radius: 7, fill: "#0b1a2e" });
      k.text({
        text: "ಮತ",
        font: "kannadaBanner",
        x: 290,
        y: 660,
        w: 500,
        h: 160,
        size: 120,
        align: "center",
        color: "#fff7e6",
      });
      k.text({
        text: "ಮತ ಚಲಾಯಿಸಿ, ಪ್ರಜಾಪ್ರಭುತ್ವ ಬಲಪಡಿಸಿ",
        font: "kannada",
        x: 80,
        y: 960,
        w: 920,
        h: 150,
        size: 50,
        weight: 600,
        align: "center",
        lh: 1.3,
        color: navy,
      });
      k.rect({ name: "Strip", x: 0, y: 1180, w: 1080, h: 170, fill: saffron });
      k.text({
        text: "ಮತದಾರರ ಸಹಾಯವಾಣಿ 1950",
        font: "kannada",
        x: 80,
        y: 1180,
        w: 920,
        h: 170,
        size: 48,
        align: "center",
        valign: "middle",
        color: "#ffffff",
      });
    },
  },
  {
    slug: "ganeshotsav-marathi",
    title: "Ganeshotsav poster",
    format: "portrait",
    w: 1080,
    h: 1350,
    background: "#9a1f1f",
    tags: ["festive", "marathi", "ganesh", "poster", "community"],
    draw: (k) => {
      const marigold = "#f59e0b";
      const cream = "#fff1dc";
      for (let i = 0; i < 9; i++) {
        k.shape({
          shape: "flower",
          name: "Marigold",
          x: 20 + i * 118,
          y: 30,
          w: 90,
          h: 90,
          fill: i % 2 ? "#f97316" : marigold,
        });
        k.shape({
          shape: "leaf",
          name: "Mango leaf",
          x: 50 + i * 118,
          y: 118,
          w: 30,
          h: 70,
          fill: "#3f7d3a",
        });
      }
      k.shape({
        shape: "arch",
        name: "Arch",
        x: 290,
        y: 260,
        w: 500,
        h: 500,
        stroke: marigold,
        strokeWidth: 10,
        fill: "#7f1717",
      });
      k.shape({ shape: "burst", name: "Halo", x: 415, y: 360, w: 250, h: 250, fill: marigold });
      k.text({
        text: "गणपती बाप्पा मोरया",
        font: "hindi",
        x: 60,
        y: 800,
        w: 960,
        h: 140,
        size: 104,
        align: "center",
        color: cream,
      });
      k.text({
        text: "नवयुग मित्र मंडळ",
        font: "hindiBanner",
        x: 60,
        y: 960,
        w: 960,
        h: 80,
        size: 60,
        align: "center",
        color: marigold,
      });
      k.text({
        text: "सार्वजनिक गणेशोत्सव · दहा दिवस, एक उत्सव",
        font: "hindi",
        x: 60,
        y: 1060,
        w: 960,
        h: 60,
        size: 38,
        weight: 500,
        align: "center",
        color: cream,
      });
      k.rect({ name: "Rule", x: 340, y: 1160, w: 400, h: 3, fill: marigold });
      k.text({
        text: "आरती रोज सायं ७ वाजता",
        font: "hindi",
        x: 60,
        y: 1190,
        w: 960,
        h: 60,
        size: 40,
        align: "center",
        color: cream,
      });
    },
  },
  {
    slug: "sharodiya-bengali",
    title: "Durga Puja greeting",
    format: "square",
    w: 1080,
    h: 1080,
    background: "#fff8ef",
    tags: ["festive", "bengali", "durga puja", "greeting"],
    draw: (k) => {
      const red = "#b91c1c";
      const gold = "#d4a017";
      k.rect({ name: "Border", x: 0, y: 0, w: 1080, h: 60, fill: red });
      k.rect({ name: "Border", x: 0, y: 1020, w: 1080, h: 60, fill: red });
      k.rect({ name: "Border line", x: 0, y: 74, w: 1080, h: 8, fill: gold });
      k.rect({ name: "Border line", x: 0, y: 998, w: 1080, h: 8, fill: gold });
      k.shape({ shape: "burst sharp", name: "Sun", x: 415, y: 150, w: 250, h: 250, fill: red });
      k.ellipse({ name: "Bindi", x: 500, y: 235, w: 80, h: 80, fill: gold });
      k.text({
        text: "শুভ শারদীয়া",
        font: "bengali",
        x: 60,
        y: 440,
        w: 960,
        h: 200,
        size: 150,
        align: "center",
        color: red,
      });
      k.text({
        text: "নবপল্লী সর্বজনীন দুর্গোৎসব",
        font: "bengali",
        x: 60,
        y: 680,
        w: 960,
        h: 80,
        size: 54,
        weight: 600,
        align: "center",
        color: "#3b1a0c",
      });
      k.text({
        text: "ষষ্ঠী থেকে দশমী",
        font: "bengali",
        x: 60,
        y: 790,
        w: 960,
        h: 70,
        size: 44,
        weight: 500,
        align: "center",
        color: gold,
      });
    },
  },
];
