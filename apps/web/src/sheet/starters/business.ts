import {
  date,
  day,
  GREEN,
  type Made,
  money,
  percent,
  RED,
  sizes,
  style,
  title,
  titled,
  total,
  whole,
} from "./parts";

export const cashflow: Made = () => {
  const col = (i: number) => String.fromCharCode(66 + i);
  const months = Array.from({ length: 12 }, (_, i) => i);
  const line = (name: string, of: (i: number) => number) => [name, ...months.map(of)];
  const sum = (name: string, a: number, b: number) => [
    name,
    ...months.map((i) => `=SUM(${col(i)}${a}:${col(i)}${b})`),
  ];
  return [
    {
      sheet: "Cash flow",
      writes: [
        title(
          "Cash flow",
          "Twelve months ahead. Write what you expect; the last line says whether it lasts.",
        ),
        {
          at: "A4",
          rows: [
            ["", ...months.map((i) => (i ? `=EDATE(${col(i - 1)}4,1)` : day(0)))],
            line(
              "Sales in the shop",
              (i) => 5200 + [0, 100, 300, 500, 800, 900, 400, 300, 500, 700, 1600, 2400][i]!,
            ),
            line("Online orders", (i) => 1400 + i * 120),
            sum("Money in", 5, 6),
            line("Rent", () => 1600),
            line("Wages", (i) => (i > 9 ? 3600 : 3100)),
            line(
              "Goods",
              (i) => 1700 + [0, 50, 100, 200, 300, 300, 150, 100, 200, 250, 900, 400][i]!,
            ),
            line("Everything else", (i) => (i === 2 || i === 8 ? 1450 : 520)),
            sum("Money out", 8, 11),
            ["Left this month", ...months.map((i) => `=${col(i)}7-${col(i)}12`)],
            ["In the bank", ...months.map((i) => `=${i ? `${col(i - 1)}14` : "4800"}+${col(i)}13`)],
          ],
        },
      ],
      styles: [
        ...titled,
        style("B4:M4", { format: "mmm yy", align: "right", bold: true }),
        whole("B5:M14"),
        total("A7:M7"),
        total("A12:M12"),
        style("A13:M13", { italic: true }),
        style("A14:M14", { bold: true, top: { w: "medium" }, fill: "#eef4ec", color: "#22301f" }),
      ],
      rules: [{ at: "B13:M14", when: "less", to: "0", style: RED }],
      charts: [],
      sizes: sizes(148, ...months.map(() => 72)),
    },
    {
      sheet: "Chart",
      writes: [
        title("How it runs", "Drawn from the first sheet."),
        {
          at: "A4",
          rows: [
            ["Month", "Money in", "Money out", "In the bank"],
            ...months.map((i) => [
              `='Cash flow'!${col(i)}4`,
              `='Cash flow'!${col(i)}7`,
              `='Cash flow'!${col(i)}12`,
              `='Cash flow'!${col(i)}14`,
            ]),
          ],
        },
      ],
      styles: [...titled, style("A5:A16", { format: "mmm yy", align: "left" }), whole("B5:D16")],
      table: { at: "A4:D16", tone: "green" },
      charts: [{ type: "line", at: "A4:D16", title: "" }],
      sizes: sizes(92, 100, 100, 108),
    },
  ];
};

export const stock: Made = () => {
  const rows = [
    ["Coffee beans, 1 kg", "Harbour Roast", 14, 10, 11.5],
    ["Oat drink, 1 l", "Field Dairy", 6, 24, 1.4],
    ["Paper cups, 50", "Holt Paper", 31, 20, 3.2],
    ["Lids, 50", "Holt Paper", 12, 20, 2.1],
    ["Sugar sticks, 500", "Field Dairy", 3, 2, 6.9],
    ["Chocolate, 2 kg", "Lind and Son", 2, 3, 18],
    ["Napkins, 200", "Holt Paper", 22, 10, 2.6],
    ["Cinnamon, 500 g", "Lind and Son", 4, 1, 7.8],
  ];
  return [
    {
      sheet: "Stock",
      writes: [
        title("Stock", "Count on Mondays. What falls under its minimum is marked."),
        {
          at: "A4",
          rows: [
            ["Item", "From", "There", "Minimum", "Price", "Worth", "Order"],
            ...rows.map((r, i) => [
              ...r,
              `=C${i + 5}*E${i + 5}`,
              `=IF(C${i + 5}<D${i + 5},D${i + 5}*2-C${i + 5},"")`,
            ]),
          ],
        },
        {
          at: "A13",
          rows: [["All", null, "=SUM(C5:C12)", null, null, "=SUM(F5:F12)", "=COUNT(G5:G12)"]],
        },
        {
          at: "I4",
          rows: [
            ["To order now", "=G13"],
            ["Worth of the stock", "=F13"],
          ],
        },
      ],
      styles: [
        ...titled,
        money("E5:F13"),
        total("A13:G13"),
        style("I4:I5", { color: "#7a776f" }),
        style("J4:J5", { bold: true, align: "right" }),
        money("J5"),
      ],
      rules: [
        { at: "G5:G12", when: "more", to: "0", style: RED },
        { at: "C5:C12", when: "bars", colors: ["#9dbde6"] },
      ],
      checks: [{ at: "C5:D12", take: "number", least: 0, whole: true }],
      table: { at: "A4:G12", tone: "blue" },
      filter: { at: "A4:G12" },
      sizes: sizes(176, 124, 92, 92, 84, 92, 76, 28, 144, 92),
      freeze: 4,
    },
  ];
};

export const clients: Made = () => {
  const stages = ["New", "Talking", "Offer sent", "Won", "Lost"];
  const rows = [
    [
      "Tidewater Clinics",
      "Ida Brandt",
      "Offer sent",
      4800,
      day(-4),
      day(2),
      "Ask whether the dates suit them",
    ],
    ["Fold and Crumb", "Lena Hart", "Won", 1250, day(-9), day(12), "First drafts"],
    ["Reading House", "Jon Sand", "Talking", 3200, day(-1), day(1), "Send two examples"],
    ["Port Alder Ferries", "Mira Holt", "New", 7500, day(0), day(3), "Call back before noon"],
    ["Lind and Son", "Karl Lind", "Talking", 900, day(-15), day(-2), "Has not answered yet"],
    ["Field Dairy", "Ines Roth", "Lost", 2100, day(-30), "", "Ask again in autumn"],
  ];
  return [
    {
      sheet: "Clients",
      writes: [
        title("Clients", "One line each. Look at the next step every morning."),
        {
          at: "A4",
          rows: [
            ["Who", "Person", "Stage", "Worth", "Last talk", "Next step on", "Next step"],
            ...rows,
          ],
        },
        {
          at: "I4",
          rows: [
            ["Stage", "How many", "Worth"],
            ...stages.map((s, i) => [
              s,
              `=COUNTIFS($C$5:$C$200,I${i + 5})`,
              `=SUMIFS($D$5:$D$200,$C$5:$C$200,I${i + 5})`,
            ]),
          ],
        },
      ],
      styles: [
        ...titled,
        whole("D5:D200"),
        whole("K5:K9"),
        date("E5:F200"),
        style("I4:K4", { bold: true }),
      ],
      checks: [{ at: "C5:C200", take: "list", options: stages }],
      rules: [{ at: "F5:F200", when: "less", to: "today", style: RED }],
      table: { at: "A4:G30", tone: "plain" },
      filter: { at: "A4:G30" },
      charts: [{ type: "bars", at: "I4:J9", title: "" }],
      sizes: sizes(160, 108, 104, 84, 88, 104, 220, 28, 96, 84, 84),
      freeze: 4,
    },
  ];
};

export const pricing: Made = () => [
  {
    sheet: "Price",
    writes: [
      title("What should it cost?", "A wooden stool, as an example. Change the yellow cells."),
      {
        at: "A4",
        rows: [
          ["Goes into one", "Amount", "Price each", "Cost"],
          ["Oak board, metres", 2.4, 14.5, "=B5*C5"],
          ["Oil and glue", 1, 3.2, "=B6*C6"],
          ["Box and paper", 1, 2.8, "=B7*C7"],
          ["Work, hours", 2.5, 26, "=B8*C8"],
          ["Cost of one", null, null, "=SUM(D5:D8)"],
        ],
      },
      {
        at: "A12",
        rows: [
          ["Rent, tools, website in a month", 620],
          ["Stools in a month", 18],
          ["Share of one stool", "=B12/B13"],
          ["Profit we want", "30%"],
          ["Fee of the shop", "12%"],
          ["Price", "=ROUNDUP((D9+B14)/(1-B15-B16),0)"],
        ],
      },
      {
        at: "F4",
        rows: [
          ["At this price", "We keep", "Share"],
          ...[-40, -20, 0, 20, 40].map((d, i) => [
            `=$B$17${d < 0 ? d : `+${d}`}`,
            `=F${i + 5}*(1-$B$16)-$D$9-$B$14`,
            `=G${i + 5}/F${i + 5}`,
          ]),
        ],
      },
    ],
    styles: [
      ...titled,
      style("B5:C8", { fill: "#fbf1cf", color: "#33290c" }),
      style("B12:B13", { fill: "#fbf1cf", color: "#33290c" }),
      style("B15:B16", { fill: "#fbf1cf", color: "#33290c" }),
      money("C5:D9"),
      total("A9:D9"),
      money("B12"),
      money("B14"),
      percent("B15:B16"),
      style("A17:B17", { bold: true, top: { w: "medium" } }),
      money("B17"),
      money("F5:G9"),
      percent("H5:H9"),
    ],
    rules: [
      { at: "G5:G9", when: "less", to: "0", style: RED },
      { at: "F7:H7", when: "full", style: GREEN },
    ],
    table: { at: "A4:D8", tone: "amber" },
    sizes: sizes(216, 92, 96, 92, 28, 112, 92, 76),
  },
];
