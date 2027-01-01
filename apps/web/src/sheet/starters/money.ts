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
} from "./parts";

const KINDS = ["Food", "Travel", "Home", "Work", "Fun", "Health"];

export const expenses: Made = () => {
  const rows = [
    [day(-12), "Groceries", "Food", 64.2, "Card"],
    [day(-11), "Train to the client", "Travel", 38, "Card"],
    [day(-11), "Lunch", "Food", 14.5, "Cash"],
    [day(-9), "Printer paper", "Work", 22.9, "Card"],
    [day(-8), "Light bulbs", "Home", 17.4, "Cash"],
    [day(-6), "Cinema", "Fun", 26, "Card"],
    [day(-5), "Pharmacy", "Health", 11.8, "Cash"],
    [day(-3), "Groceries", "Food", 71.35, "Card"],
    [day(-2), "Bus tickets", "Travel", 12, "Cash"],
    [day(-1), "Desk lamp", "Work", 49, "Card"],
  ];
  return [
    {
      sheet: "Expenses",
      writes: [
        title("Expenses", "Write a line for each receipt. The right side adds itself up."),
        { at: "A4", rows: [["Date", "What for", "Kind", "Amount", "Paid with"], ...rows] },
        {
          at: "G4",
          rows: [
            ["Kind", "Spent"],
            ...KINDS.map((k, i) => [k, `=SUMIFS($D$5:$D$200,$C$5:$C$200,G${i + 5})`]),
            ["Total", "=SUM(H5:H10)"],
          ],
        },
      ],
      styles: [
        ...titled,
        date("A5:A200"),
        money("D5:D200"),
        money("H5:H11"),
        total("G11:H11"),
        style("G4:H4", { bold: true }),
      ],
      checks: [
        { at: "C5:C200", take: "list", options: KINDS },
        { at: "E5:E200", take: "list", options: ["Card", "Cash", "Transfer"] },
      ],
      table: { at: "A4:E40", tone: "plain" },
      charts: [{ type: "donut", at: "G4:H10", title: "Where it went" }],
      sizes: sizes(80, 180, 92, 92, 92, 28, 100, 92),
      freeze: 4,
    },
  ];
};

export const savings: Made = () => [
  {
    sheet: "Savings",
    writes: [
      title("Saving for a canoe", "Change the yellow cells. The rest follows."),
      {
        at: "A4",
        rows: [
          ["We need", 2400],
          ["We have", 350],
          ["Put aside each month", 180],
          ["Interest a year", "2%"],
          [
            "Done in",
            '=IFERROR(INDEX(D5:D40,MATCH(TRUE,INDEX(E5:E40>=B4,0),0)),"more than 3 years")',
          ],
          ["So far", "=B5/B4"],
        ],
      },
      {
        at: "D4",
        rows: [
          ["Month", "Saved", "Put in", "Interest"],
          ...Array.from({ length: 36 }, (_, i) => [
            i ? `=EDATE(D${i + 4},1)` : day(0),
            `=${i ? `E${i + 4}` : "$B$5"}+F${i + 5}+G${i + 5}`,
            "=$B$6",
            `=${i ? `E${i + 4}` : "$B$5"}*$B$7/12`,
          ]),
        ],
      },
    ],
    styles: [
      ...titled,
      money("B4:B6"),
      style("B7", { format: "0.0%" }),
      style("B8", { format: "mmm yyyy", bold: true }),
      percent("B9"),
      style("B4:B7", { fill: "#fbf1cf", color: "#33290c" }),
      style("B4:B9", { align: "right" }),
      style("D5:D40", { format: "mmm yyyy", align: "left" }),
      money("E5:G40"),
    ],
    rules: [{ at: "B9", when: "bars", colors: ["#8fbf8a"] }],
    table: { at: "D4:G40", tone: "green" },
    charts: [{ type: "area", at: "D4:E40", title: "" }],
    sizes: sizes(156, 112, 28, 96, 88, 88, 96),
  },
];

export const loan: Made = () => [
  {
    sheet: "Loan",
    writes: [
      title("Loan", "What it costs each month, and what it costs in all. Change the yellow cells."),
      {
        at: "A4",
        rows: [
          ["Borrowed", 18000],
          ["Interest a year", "4.5%"],
          ["Years", 3],
          ["To pay each month", "=-PMT(B5/12,B6*12,B4)"],
          ["Interest in all", "=B7*B6*12-B4"],
          ["Free of it", `=EDATE(${day(0).replace(/(\d+)-(\d+)-(\d+)/, "DATE($1,$2,$3)")},B6*12)`],
        ],
      },
      {
        at: "D4",
        rows: [
          ["Month", "Still owed", "Paid", "Interest", "Paid off"],
          ...Array.from({ length: 36 }, (_, i) => {
            const r = i + 5;
            const before = i ? `E${r - 1}` : "$B$4";
            return [
              i ? `=EDATE(D${r - 1},1)` : day(0),
              `=MAX(0,${before}-H${r})`,
              `=MIN($B$7,${before}+G${r})`,
              `=${before}*$B$5/12`,
              `=F${r}-G${r}`,
            ];
          }),
        ],
      },
    ],
    styles: [
      ...titled,
      money("B4"),
      style("B5", { format: "0.00%" }),
      money("B7:B8"),
      style("B7", { bold: true }),
      style("B9", { format: "mmm yyyy" }),
      style("B4:B6", { fill: "#fbf1cf", color: "#33290c" }),
      style("B4:B9", { align: "right" }),
      style("D5:D40", { format: "mmm yyyy", align: "left" }),
      money("E5:H40"),
    ],
    table: { at: "D4:H40", tone: "blue" },
    charts: [{ type: "area", at: "D4:E40", title: "" }],
    sizes: sizes(148, 108, 28, 92, 100, 92, 92, 92),
    freeze: 4,
  },
];

export const trip: Made = () => {
  const who = ["Nora", "Jon", "Ines"];
  return [
    {
      sheet: "Trip",
      writes: [
        title(
          "Trip costs",
          "Write who paid. Everybody shares everything; the table on the right settles it.",
        ),
        {
          at: "A4",
          rows: [
            ["What", "Who paid", "Amount"],
            ["Train, three seats", "Nora", 186],
            ["Ferry", "Jon", 54],
            ["Room, two nights", "Ines", 240],
            ["Groceries", "Jon", 62.4],
            ["Dinner at the harbour", "Nora", 78.5],
            ["Museum", "Ines", 27],
          ],
        },
        {
          at: "E4",
          rows: [
            ["Person", "Paid", "Share", "Gets back"],
            ...who.map((p, i) => [
              p,
              `=SUMIFS($C$5:$C$60,$B$5:$B$60,E${i + 5})`,
              "=SUM($C$5:$C$60)/COUNTA($E$5:$E$7)",
              `=F${i + 5}-G${i + 5}`,
            ]),
            ["All", "=SUM(F5:F7)", "=SUM(G5:G7)", "=SUM(H5:H7)"],
          ],
        },
        { at: "E10", rows: [["Below zero: this person still owes the others."]] },
      ],
      styles: [
        ...titled,
        money("C5:C60"),
        money("F5:H8"),
        total("E8:H8"),
        style("E4:H4", { bold: true }),
        style("E10", { color: "#7a776f" }),
      ],
      checks: [{ at: "B5:B60", take: "list", options: who }],
      rules: [
        { at: "H5:H7", when: "less", to: "0", style: RED },
        { at: "H5:H7", when: "more", to: "0", style: GREEN },
      ],
      table: { at: "A4:C24", tone: "amber" },
      charts: [{ type: "columns", at: "E4:G7", title: "" }],
      sizes: sizes(190, 92, 92, 28, 92, 92, 92, 96),
      freeze: 4,
    },
  ];
};
