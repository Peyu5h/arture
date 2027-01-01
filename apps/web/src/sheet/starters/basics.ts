import { day, type Made, money, percent, RED, sizes, style, title, titled, total } from "./parts";

export const budget: Made = () => {
  const rows = [
    ["Rent", 1200, 1200],
    ["Food", 450, 386.4],
    ["Travel", 160, 174.5],
    ["Bills", 210, 198.2],
    ["Fun", 180, 95],
    ["Savings", 400, 400],
  ];
  return [
    {
      sheet: "Budget",
      writes: [
        title("Monthly budget", "Write what you plan, then what you spend. Red is over."),
        {
          at: "A4",
          rows: [
            ["Where it goes", "Planned", "Spent", "Left"],
            ...rows.map((r, i) => [...r, `=B${i + 5}-C${i + 5}`]),
            ["Total", "=SUM(B5:B10)", "=SUM(C5:C10)", "=SUM(D5:D10)"],
          ],
        },
        {
          at: "A13",
          rows: [
            ["Comes in", 2900],
            ["Left at the end", "=B13-C11"],
          ],
        },
      ],
      styles: [
        ...titled,
        money("B5:D14"),
        total("A11:D11"),
        style("B13", { fill: "#fbf1cf", color: "#33290c" }),
        style("A14:B14", { bold: true }),
      ],
      rules: [{ at: "D5:D10", when: "less", to: "0", style: RED }],
      table: { at: "A4:D10", tone: "green" },
      charts: [{ type: "columns", at: "A4:C10", title: "" }],
      sizes: sizes(160, 112, 112, 112),
    },
  ];
};

export const invoice: Made = () => [
  {
    sheet: "Invoice",
    writes: [
      { at: "A1", rows: [["Invoice"], ["Your name, street and town"]] },
      {
        at: "A4",
        rows: [
          ["Number", "2026-001"],
          ["Date", day(0)],
          ["Due", "=B5+14"],
          ["For", "Name of the client"],
        ],
      },
      {
        at: "A9",
        rows: [
          ["Work", "Hours", "Rate", "Amount"],
          ["Design of the home page", 12, 60, "=B10*C10"],
          ["Photos and retouching", 5, 45, "=B11*C11"],
          ["Changes after review", 3, 60, "=B12*C12"],
        ],
      },
      {
        at: "C14",
        rows: [
          ["Subtotal", "=SUM(D10:D12)"],
          ["Tax 10%", "=D14*10%"],
          ["To pay", "=D14+D15"],
        ],
      },
      { at: "A19", rows: [["Please pay within 14 days to the account below. Thank you."]] },
    ],
    styles: [
      ...titled,
      style("B4:B7", { align: "left" }),
      style("A4:A7", { color: "#7a776f" }),
      style("B5:B6", { format: "d mmm yyyy" }),
      money("C10:D12"),
      money("D14:D16"),
      style("C16:D16", { bold: true, top: { w: "medium" } }),
      style("A19", { color: "#7a776f" }),
    ],
    table: { at: "A9:D12", tone: "blue" },
    sizes: sizes(240, 128, 112, 128),
  },
];

export const plan: Made = () => [
  {
    sheet: "Plan",
    writes: [
      title("Project plan", "Change how many days a task takes. What comes after moves along."),
      {
        at: "A4",
        rows: [
          ["Task", "Who", "Start", "Days", "End", "Done"],
          ["Agree on the goal", "Maya", day(0), 2, "=C5+D5", "100%"],
          ["First sketches", "Tomas", "=E5", 5, "=C6+D6", "60%"],
          ["Talk to five people", "Maya", "=E5", 4, "=C7+D7", "25%"],
          ["Build it", "Ines", "=E6", 10, "=C8+D8", "0%"],
          ["Test and fix", "Tomas", "=E8", 4, "=C9+D9", "0%"],
        ],
      },
      {
        at: "A11",
        rows: [["Everything", null, "=MIN(C5:C9)", "=E11-C11", "=MAX(E5:E9)", "=AVERAGE(F5:F9)"]],
      },
    ],
    styles: [
      ...titled,
      style("C5:C11", { format: "d mmm" }),
      style("E5:E11", { format: "d mmm" }),
      percent("F5:F11"),
      style("D11", { format: "0" }),
      total("A11:F11"),
    ],
    rules: [{ at: "F5:F11", when: "bars", colors: ["#e6c27a"] }],
    table: { at: "A4:F9", tone: "amber" },
    sizes: sizes(200, 96, 96, 72, 96, 110),
    freeze: 4,
  },
];
