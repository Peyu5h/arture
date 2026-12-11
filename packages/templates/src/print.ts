import { line } from "./kit";
import type { TemplateDef } from "./types";

// a3 posters and invitations; artists, families and venues are made up
const C = { align: "center" } as const;

export const PRINT: TemplateDef[] = [
  {
    slug: "carnatic-evening",
    title: "Concert poster",
    format: "poster",
    w: 1123,
    h: 1587,
    background: "#f8f3e6",
    tags: ["music", "concert", "event", "tamil", "classical", "culture"],
    draw: (k) => {
      const indigo = "#1b2a5c";
      k.shape({ shape: "mandala", x: 286, y: 110, w: 550, h: 550, fill: "#efe5cc" });
      line(k, "இசை மாலை", "tamilSerif", [80, 300, 963, 170], 120, indigo, C);
      line(k, "An evening of\nCarnatic music", "garamond", [80, 700, 963, 250], 110, indigo, {
        ...C,
        lh: 1,
      });
      k.shape({ shape: "divider flourish", x: 411, y: 985, w: 300, h: 40, fill: "#c0392b" });
      line(
        k,
        "Vocal: Lakshmi Narayanan\nViolin: S. Aravind · Mridangam: K. Raghu",
        "clean",
        [80, 1070, 963, 110],
        34,
        "#4a5580",
        { ...C, lh: 1.5 },
      );
      line(
        k,
        "SAT 18 JAN · 6:30 PM\nKAPALI ARTS HALL, CHENNAI",
        "clean",
        [80, 1250, 963, 110],
        32,
        "#b03224",
        {
          ...C,
          weight: 600,
          spacing: 3,
          lh: 1.6,
        },
      );
      line(k, "Free entry · Donor passes ₹500", "clean", [80, 1430, 963, 50], 30, "#4a5580", C);
    },
  },
  {
    slug: "short-film-festival",
    title: "Film festival poster",
    format: "poster",
    w: 1123,
    h: 1587,
    background: "#f7efe2",
    tags: ["film", "festival", "event", "retro", "riso", "culture"],
    draw: (k) => {
      const blue = "#1d2a6b";
      k.rect({ name: "Screen", x: 80, y: 110, w: 963, h: 620, fill: blue });
      k.shape({ shape: "halftone", x: 560, y: 150, w: 460, h: 460, fill: "#e8457a" });
      k.ellipse({ name: "Reel", x: 160, y: 220, w: 400, h: 400, fill: "#f7efe2" });
      k.shape({ shape: "ring", x: 280, y: 340, w: 160, h: 160, fill: blue });
      line(k, "PUNE\nSHORT FILM\nFESTIVAL", "fat", [80, 790, 963, 420], 128, blue, { lh: 0.98 });
      k.rect({ name: "Rule", x: 80, y: 1250, w: 963, h: 4, fill: blue });
      line(k, "24 TO 26 JAN\n38 FILMS · 9 LANGUAGES", "mono", [80, 1290, 480, 110], 34, blue, {
        lh: 1.4,
      });
      line(k, "OLD MILL THEATRE\nPASSES FROM ₹250", "mono", [560, 1290, 483, 110], 34, blue, {
        lh: 1.4,
        align: "right",
      });
      line(k, "Submissions close 10 January", "hand", [80, 1440, 963, 70], 52, blue);
    },
  },
  {
    slug: "blood-donation-camp",
    title: "Blood donation camp",
    format: "poster",
    w: 1123,
    h: 1587,
    background: "#f7f7f5",
    tags: ["health", "civic", "notice", "marathi", "community", "camp"],
    draw: (k) => {
      const red = "#c1121f";
      const ink = "#1b1b1b";
      k.shape({ shape: "drop", x: 400, y: 100, w: 323, h: 430, fill: red });
      k.shape({ shape: "cross", x: 501, y: 300, w: 120, h: 120, fill: "#f7f7f5" });
      line(k, "रक्तदान शिबिर", "hindiBanner", [80, 580, 963, 160], 120, ink, C);
      line(k, "Blood donation camp", "clean", [80, 750, 963, 70], 48, red, { ...C, weight: 600 });
      k.rect({ name: "Details", x: 80, y: 880, w: 963, h: 400, radius: 8, fill: "#ececea" });
      const rows = [
        ["दिनांक · Date", "रविवार, 2 फेब्रुवारी"],
        ["वेळ · Time", "सकाळी 9 ते दुपारी 2"],
        ["स्थळ · Place", "समाज मंदिर, कोथरूड, पुणे"],
      ];
      rows.forEach(([label, value], i) => {
        line(k, label!, "clean", [130, 930 + i * 115, 300, 44], 28, "#555555");
        line(k, value!, "hindiBanner", [430, 922 + i * 115, 580, 60], 44, ink);
      });
      line(k, "एक रक्तदान, तीन जीव", "hindiBanner", [80, 1330, 963, 80], 56, red, C);
      line(k, "Kothrud Yuva Mandal · 98220 45678", "clean", [80, 1450, 963, 44], 28, "#555555", C);
    },
  },
  {
    slug: "griha-pravesh-invite",
    title: "Housewarming invite",
    format: "invite",
    w: 1050,
    h: 1500,
    background: "#fff1d6",
    tags: ["invitation", "housewarming", "puja", "hindi", "family", "festive"],
    draw: (k) => {
      const brown = "#4a1c0c";
      k.shape({ shape: "toran", x: 0, y: 0, w: 1050, h: 170, fill: "#b85400" });
      k.shape({ shape: "kalash", x: 400, y: 230, w: 250, h: 300, fill: "#b85400" });
      line(k, "गृह प्रवेश", "hindiSlab", [80, 570, 890, 170], 130, brown, C);
      line(
        k,
        "शर्मा परिवार आपको सादर आमंत्रित करता है",
        "hindiSerif",
        [80, 760, 890, 60],
        40,
        brown,
        C,
      );
      k.shape({ shape: "divider diamond", x: 375, y: 850, w: 300, h: 30, fill: "#b85400" });
      line(
        k,
        "Sunday, 9 March 2027\nPuja at 10 am, lunch at 1 pm",
        "clean",
        [80, 920, 890, 110],
        34,
        brown,
        {
          ...C,
          lh: 1.5,
        },
      );
      line(
        k,
        "Flat 1204, Gulmohar Heights\nSector 21, Gurugram",
        "hindiSerif",
        [80, 1080, 890, 130],
        44,
        brown,
        {
          ...C,
          lh: 1.25,
        },
      );
      line(k, "RSVP · RAKESH 98110 22334", "clean", [80, 1300, 890, 40], 26, "#8a3f00", {
        ...C,
        weight: 600,
        spacing: 2,
      });
    },
  },
  {
    slug: "birthday-invite",
    title: "Kids birthday invite",
    format: "invite",
    w: 1050,
    h: 1500,
    background: "#eaf3fb",
    tags: ["invitation", "birthday", "kids", "party", "event", "playful"],
    draw: (k) => {
      const navy = "#142c45";
      k.shape({ shape: "bunting", x: 0, y: 40, w: 1050, h: 160, fill: "#2a6fdb" });
      k.shape({ shape: "star", x: 140, y: 270, w: 80, h: 80, fill: "#ffc83d" });
      line(k, "Aarav\nturns 5!", "round", [80, 300, 890, 340], 150, navy, { ...C, lh: 1 });
      k.shape({ shape: "sparkle", x: 830, y: 560, w: 70, h: 70, fill: "#2a6fdb" });
      k.ellipse({ name: "Balloon", x: 375, y: 690, w: 300, h: 300, fill: "#ffc83d" });
      line(k, "5", "round", [375, 690, 300, 300], 200, navy, { ...C, valign: "middle" });
      line(
        k,
        "Saturday 22 Feb · 4 to 7 pm\nJumping Jacks play area, HSR Layout",
        "clean",
        [80, 1050, 890, 110],
        34,
        navy,
        { ...C, lh: 1.5 },
      );
      line(k, "Games, a magic show and cake", "hand", [80, 1190, 890, 70], 54, "#1f5fc4", C);
      line(k, "RSVP to Priya · 99000 12345", "clean", [80, 1320, 890, 44], 28, navy, {
        ...C,
        weight: 600,
      });
    },
  },
  {
    slug: "engagement-invite",
    title: "Engagement invite",
    format: "invite",
    w: 1050,
    h: 1500,
    background: "#fbeef0",
    tags: ["invitation", "engagement", "wedding", "luxury", "hindi", "formal"],
    draw: (k) => {
      const plum = "#3b1830";
      k.rect({ name: "Frame", x: 56, y: 56, w: 938, h: 1388, stroke: "#a8326e", strokeWidth: 2 });
      k.shape({ shape: "frame arch", x: 300, y: 130, w: 450, h: 520, stroke: "#a8326e" });
      line(k, "सगाई", "hindiSlab", [300, 280, 450, 260], 150, plum, { ...C, valign: "middle" });
      line(k, "Ishita\n& Varun", "luxe", [80, 720, 890, 260], 110, plum, { ...C, lh: 1.05 });
      line(
        k,
        "invite you to celebrate their engagement",
        "luxe",
        [80, 1000, 890, 60],
        36,
        "#734a63",
        {
          ...C,
          italic: true,
        },
      );
      line(
        k,
        "Friday, 7 November 2026 · 7 pm\nThe Orchid Lawns, Jaipur",
        "clean",
        [80, 1110, 890, 110],
        32,
        plum,
        {
          ...C,
          lh: 1.5,
        },
      );
      line(k, "Cocktails and dinner to follow", "luxe", [80, 1270, 890, 60], 34, "#734a63", {
        ...C,
        italic: true,
      });
    },
  },
];
