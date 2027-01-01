import {
  AMBER,
  date,
  day,
  GREEN,
  type Made,
  percent,
  RED,
  sizes,
  style,
  title,
  titled,
  total,
} from "./parts";

const PEOPLE = ["Maya", "Tomas", "Ines", "Karl"];

export const tasks: Made = () => {
  const states = ["To do", "Doing", "Waiting", "Done"];
  const rows = [
    [false, "Send the offer to the clinic", "Maya", "Doing", "High", day(1)],
    [false, "Photos of the new room", "Ines", "To do", "Normal", day(4)],
    [false, "Ask the printer for a date", "Tomas", "Waiting", "High", day(-1)],
    [false, "Write the text for returns", "Karl", "To do", "Normal", day(6)],
    [false, "Move the old calendar over", "Tomas", "Doing", "Low", day(9)],
    [true, "Book the hall for June", "Maya", "Done", "Normal", day(-3)],
    [true, "Order the labels", "Ines", "Done", "Low", day(-6)],
  ];
  return [
    {
      sheet: "Tasks",
      writes: [
        title("Tasks", "Tick what is done. What is late turns red by itself."),
        { at: "A4", rows: [["", "Task", "Who", "State", "Matters", "By"], ...rows] },
        {
          at: "H4",
          rows: [
            ["Who", "Open", "Late"],
            ...PEOPLE.map((p, i) => [
              p,
              `=COUNTIFS($C$5:$C$200,H${i + 5},$A$5:$A$200,FALSE)`,
              `=COUNTIFS($C$5:$C$200,H${i + 5},$A$5:$A$200,FALSE,$F$5:$F$200,"<"&TODAY())`,
            ]),
            ["All", "=SUM(I5:I8)", "=SUM(J5:J8)"],
          ],
        },
      ],
      styles: [...titled, date("F5:F200"), style("H4:J4", { bold: true }), total("H9:J9")],
      checks: [
        { at: "A5:A40", take: "tick" },
        { at: "C5:C200", take: "list", options: PEOPLE },
        { at: "D5:D200", take: "list", options: states },
        { at: "E5:E200", take: "list", options: ["High", "Normal", "Low"] },
      ],
      rules: [
        { at: "F5:F9", when: "less", to: "today", style: RED },
        { at: "J5:J9", when: "more", to: "0", style: RED },
      ],
      table: { at: "A4:F30", tone: "plain" },
      filter: { at: "A4:F30" },
      sizes: sizes(36, 240, 88, 96, 88, 80, 28, 88, 64, 64),
      freeze: 4,
    },
  ];
};

export const rota: Made = () => {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const shifts = ["Early", "Late", "Free", "Away"];
  const week: Record<string, string[]> = {
    Maya: ["Early", "Early", "Free", "Late", "Late", "Free", "Free"],
    Tomas: ["Late", "Late", "Early", "Early", "Free", "Early", "Free"],
    Ines: ["Free", "Early", "Late", "Early", "Early", "Late", "Free"],
    Karl: ["Early", "Free", "Early", "Away", "Away", "Early", "Late"],
    Lena: ["Late", "Free", "Late", "Late", "Early", "Free", "Early"],
  };
  const names = Object.keys(week);
  const last = names.length + 4;
  const col = (i: number) => String.fromCharCode(66 + i);
  return [
    {
      sheet: "Shifts",
      writes: [
        title(
          "Shifts",
          "Early is 7 to 15, late is 13 to 21. Two people early and one late, every day.",
        ),
        {
          at: "A4",
          rows: [
            ["", ...days, "Hours"],
            ...names.map((n, i) => [
              n,
              ...week[n]!,
              `=(COUNTIF(B${i + 5}:H${i + 5},"Early")+COUNTIF(B${i + 5}:H${i + 5},"Late"))*8`,
            ]),
          ],
        },
        {
          at: `A${last + 2}`,
          rows: [
            ["Early", ...days.map((_, i) => `=COUNTIF(${col(i)}5:${col(i)}${last},"Early")`)],
            ["Late", ...days.map((_, i) => `=COUNTIF(${col(i)}5:${col(i)}${last},"Late")`)],
          ],
        },
      ],
      styles: [
        ...titled,
        style(`B4:H${last + 3}`, { align: "center" }),
        style(`A5:A${last + 3}`, { bold: true }),
        style(`I4:I${last}`, { align: "right" }),
      ],
      checks: [{ at: `B5:H${last}`, take: "list", options: shifts }],
      rules: [
        { at: `B${last + 2}:H${last + 2}`, when: "less", to: "2", style: RED },
        { at: `B${last + 3}:H${last + 3}`, when: "less", to: "1", style: RED },
        { at: `I5:I${last}`, when: "more", to: "40", style: AMBER },
      ],
      table: { at: `A4:I${last}`, tone: "plain" },
      sizes: sizes(92, ...days.map(() => 80), 72),
    },
  ];
};

export const timesheet: Made = () => {
  const rows = [
    ["8:30", "17:00", "0:45"],
    ["8:45", "17:15", "0:30"],
    ["9:00", "18:30", "1:00"],
    ["8:30", "16:30", "0:30"],
    ["8:30", "15:00", "0:30"],
  ];
  return [
    {
      sheet: "Hours",
      writes: [
        title("Hours", "Write when you came and went. Times are read as 8:30."),
        {
          at: "A4",
          rows: [
            ["Day", "Came", "Went", "Break", "Worked", "Note"],
            ...rows.map((r, i) => [
              i ? `=A${i + 4}+1` : `=TODAY()-WEEKDAY(TODAY(),2)+1`,
              ...r,
              `=IF(C${i + 5}="","",C${i + 5}-B${i + 5}-D${i + 5})`,
              i === 2 ? "Stocktaking" : null,
            ]),
            ["This week", null, null, null, "=SUM(E5:E9)"],
          ],
        },
        {
          at: "H4",
          rows: [
            ["In the contract", "38:30"],
            ["More or less", "=ABS(E10-I4)"],
            ["", '=IF(E10>=I4,"more than agreed","less than agreed")'],
          ],
        },
      ],
      styles: [
        ...titled,
        style("A5:A9", { format: "ddd d mmm", align: "left" }),
        style("B5:D9", { format: "h:mm" }),
        style("E5:E10", { format: "[h]:mm" }),
        style("I4", { format: "[h]:mm", fill: "#fbf1cf", color: "#33290c" }),
        style("I5", { format: "[h]:mm", bold: true }),
        style("I6", { align: "right", color: "#7a776f" }),
        total("A10:F10"),
      ],
      table: { at: "A4:F9", tone: "blue" },
      sizes: sizes(112, 76, 76, 76, 84, 160, 28, 120, 128),
    },
  ];
};

export const goals: Made = () => {
  const rows = [
    ["People who order again", "Ines", 0.18, 0.22, 0.26],
    ["Parcels on time", "Tomas", 0.81, 0.93, 0.95],
    ["Answered within a day", "Karl", 0.7, 0.96, 0.9],
    ["Free afternoons taken", "Maya", 0.33, 0.44, 1],
    ["New shops that sell us", "Ines", 0, 0.5, 1],
  ];
  return [
    {
      sheet: "Goals",
      writes: [
        title("Goals this quarter", "Change the numbers in the column Now once a month."),
        {
          at: "A4",
          rows: [
            ["Goal", "Who", "Began at", "Now", "Aim", "Way there", ""],
            ...rows.map((r, i) => [
              ...r,
              `=MAX(0,MIN(1,(D${i + 5}-C${i + 5})/(E${i + 5}-C${i + 5})))`,
              `=IF(F${i + 5}>=1,"Reached",IF(F${i + 5}>=0.5,"On the way","Needs help"))`,
            ]),
          ],
        },
        { at: "A11", rows: [["All together", null, null, null, null, "=AVERAGE(F5:F9)"]] },
      ],
      styles: [...titled, percent("C5:F11"), total("A11:G11"), style("D5:D9", { bold: true })],
      rules: [
        { at: "F5:F11", when: "bars", colors: ["#8fbf8a"] },
        { at: "G5:G9", when: "is", to: "Reached", style: GREEN },
        { at: "G5:G9", when: "is", to: "Needs help", style: RED },
      ],
      table: { at: "A4:G9", tone: "green" },
      sizes: sizes(192, 80, 84, 76, 76, 148, 104),
      freeze: 4,
    },
  ];
};
