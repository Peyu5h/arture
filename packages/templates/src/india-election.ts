import type { FONTS } from "./kit";
import type { TemplateDef } from "./types";

type Font = keyof typeof FONTS;
interface Banner {
  slug: string;
  lang: string;
  ward: string;
  role: string;
  name: string;
  nameSize?: number;
  slogan: string;
  symbol: string;
  symbolLabel: string;
  footer: string;
  font: Font;
  display: Font;
  ink: string;
  ground: string;
  accent: string;
}

// independent candidates only: no party names, real people or party symbols
function banner(b: Banner): TemplateDef {
  return {
    slug: b.slug,
    title: "Ward candidate banner",
    format: "banner",
    w: 1500,
    h: 500,
    background: b.ground,
    tags: ["election", "political", "banner", b.lang],
    draw: (k) => {
      k.rect({ name: "Ward block", x: 0, y: 0, w: 300, h: 500, fill: b.accent });
      k.text({
        name: "Ward number",
        text: b.ward,
        font: b.display,
        x: 0,
        y: 70,
        w: 300,
        h: 280,
        size: 220,
        valign: "middle",
        align: "center",
        color: b.ground,
      });
      k.text({
        text: b.role,
        font: b.font,
        x: 20,
        y: 360,
        w: 260,
        h: 90,
        size: 26,
        align: "center",
        lh: 1.3,
        color: b.ground,
      });
      k.text({
        text: b.name,
        font: b.display,
        x: 360,
        y: 60,
        w: 760,
        h: 150,
        size: b.nameSize ?? 104,
        color: b.ink,
      });
      k.rect({ name: "Rule", x: 364, y: 222, w: 120, h: 6, fill: b.accent });
      k.text({
        text: b.slogan,
        font: b.font,
        x: 360,
        y: 250,
        w: 790,
        h: 130,
        size: 44,
        lh: 1.25,
        color: b.ink,
      });
      k.text({
        text: b.footer,
        font: b.font,
        x: 360,
        y: 410,
        w: 760,
        h: 50,
        size: 26,
        weight: 500,
        color: b.ink,
        opacity: 0.7,
      });
      k.ellipse({
        name: "Symbol disc",
        x: 1180,
        y: 70,
        w: 260,
        h: 260,
        stroke: b.accent,
        strokeWidth: 8,
      });
      k.shape({ shape: b.symbol, name: "Symbol", x: 1240, y: 130, w: 140, h: 140, fill: b.accent });
      k.text({
        text: b.symbolLabel,
        font: b.font,
        x: 1150,
        y: 350,
        w: 320,
        h: 80,
        size: 30,
        align: "center",
        lh: 1.25,
        color: b.ink,
      });
    },
  };
}

export const INDIA_ELECTION: TemplateDef[] = [
  banner({
    slug: "ward-banner-malayalam",
    lang: "malayalam",
    ward: "8",
    role: "പഞ്ചായത്ത് വാർഡ് സ്ഥാനാർത്ഥി",
    name: "അനിത ജോസഫ്",
    nameSize: 80,
    slogan: "നാടിന്റെ വികസനത്തിന് ഒരു വോട്ട്",
    symbol: "diamond",
    symbolLabel: "ചിഹ്നം: വജ്രം",
    footer: "സ്വതന്ത്ര സ്ഥാനാർത്ഥി · വാർഡ് 8",
    font: "malayalam",
    display: "malayalamBanner",
    ink: "#13322b",
    ground: "#fbf6ea",
    accent: "#1f7a5c",
  }),
  banner({
    slug: "ward-banner-kannada",
    lang: "kannada",
    ward: "31",
    role: "ಪಾಲಿಕೆ ವಾರ್ಡ್ ಅಭ್ಯರ್ಥಿ",
    name: "ಎಂ. ಶಿವಕುಮಾರ್",
    slogan: "ಸ್ವಚ್ಛ ರಸ್ತೆ, ಶುದ್ಧ ನೀರು, ಸುರಕ್ಷಿತ ಬಡಾವಣೆ",
    symbol: "pentagon",
    symbolLabel: "ಗುರುತು: ಪಂಚಭುಜ",
    footer: "ಪಕ್ಷೇತರ ಅಭ್ಯರ್ಥಿ · ವಾರ್ಡ್ 31",
    font: "kannada",
    display: "kannadaBanner",
    ink: "#2a1a10",
    ground: "#fff4dc",
    accent: "#c0392b",
  }),
  {
    slug: "jan-sabha-hindi",
    title: "Public meeting poster",
    format: "portrait",
    w: 1080,
    h: 1350,
    background: "#14213d",
    tags: ["election", "political", "poster", "hindi", "rally"],
    draw: (k) => {
      const saffron = "#f5a623";
      const paper = "#fdf8ef";
      k.text({
        text: "निर्दलीय प्रत्याशी",
        font: "hindi",
        x: 80,
        y: 70,
        w: 920,
        h: 60,
        size: 40,
        weight: 600,
        color: saffron,
      });
      k.text({
        text: "जन सभा",
        font: "hindiBanner",
        x: 72,
        y: 160,
        w: 940,
        h: 300,
        size: 260,
        lh: 1,
        color: paper,
      });
      k.text({
        text: "सुनीता वर्मा से सीधी बात",
        font: "hindi",
        x: 80,
        y: 450,
        w: 920,
        h: 90,
        size: 64,
        color: paper,
      });
      k.rect({ name: "Rule", x: 80, y: 600, w: 920, h: 2, fill: paper, opacity: 0.3 });
      const rows = [
        ["दिन", "रविवार, 14 दिसंबर"],
        ["समय", "शाम 5 बजे"],
        ["स्थान", "रामलीला मैदान, वार्ड 7"],
      ] as const;
      rows.forEach(([label, value], i) => {
        const y = 640 + i * 110;
        k.text({ text: label, font: "hindi", x: 80, y, w: 220, h: 70, size: 36, color: saffron });
        k.text({ text: value, font: "hindi", x: 300, y, w: 700, h: 70, size: 48, color: paper });
      });
      k.rect({ name: "Strip", x: 0, y: 1060, w: 1080, h: 290, fill: saffron });
      k.text({
        text: "पानी, सड़क और रोज़गार पर\nआपके सवाल, हमारे जवाब",
        font: "hindi",
        x: 80,
        y: 1060,
        w: 920,
        h: 290,
        size: 54,
        valign: "middle",
        lh: 1.3,
        color: "#14213d",
      });
    },
  },
];
