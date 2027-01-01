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

export const grades: Made = () => {
  const rows: [string, ...number[]][] = [
    ["Amir", 78, 84, 90, 81],
    ["Bea", 92, 88, 95, 97],
    ["Carl", 55, 61, 48, 66],
    ["Dora", 70, 73, 77, 80],
    ["Emil", 64, 52, 71, 58],
    ["Fay", 88, 91, 79, 93],
    ["Gus", 45, 58, 62, 70],
    ["Hana", 82, 77, 85, 88],
  ];
  const last = rows.length + 4;
  return [
    {
      sheet: "Grades",
      writes: [
        title("Grades", "Out of 100. The essay counts twice."),
        {
          at: "A4",
          rows: [
            ["Name", "Test 1", "Test 2", "Talk", "Essay", "Average", "Grade"],
            ...rows.map((r, i) => {
              const n = i + 5;
              return [
                ...r,
                `=(SUM(B${n}:D${n})+2*E${n})/5`,
                `=IFS(F${n}>=90,"A",F${n}>=80,"B",F${n}>=70,"C",F${n}>=60,"D",TRUE,"E")`,
              ];
            }),
            ["Class", ...["B", "C", "D", "E", "F"].map((c) => `=AVERAGE(${c}5:${c}${last})`)],
          ],
        },
        {
          at: "I4",
          rows: [
            ["Grade", "How many"],
            ...["A", "B", "C", "D", "E"].map((g, i) => [g, `=COUNTIF($G$5:$G$${last},I${i + 5})`]),
          ],
        },
      ],
      styles: [
        ...titled,
        style(`F5:F${last + 1}`, { format: "0.0", bold: true }),
        style(`B${last + 1}:E${last + 1}`, { format: "0.0" }),
        style(`G5:G${last}`, { align: "center" }),
        style("I4:J4", { bold: true }),
        total(`A${last + 1}:G${last + 1}`),
      ],
      rules: [{ at: `B5:E${last}`, when: "scale", colors: ["#f6d5cf", "#fdf6e3", "#cfe6cc"] }],
      checks: [{ at: `B5:E${last}`, take: "number", least: 0, most: 100 }],
      table: { at: `A4:G${last}`, tone: "plain" },
      charts: [{ type: "columns", at: "I4:J9", title: "" }],
      sizes: sizes(120, 72, 72, 72, 72, 84, 72, 28, 72, 84),
      freeze: 4,
    },
  ];
};

export const workout: Made = () => {
  const rows = [
    [day(-14), "Squat", 3, 8, 50],
    [day(-14), "Row", 3, 10, 35],
    [day(-11), "Press", 3, 8, 30],
    [day(-11), "Deadlift", 2, 6, 70],
    [day(-7), "Squat", 3, 8, 52.5],
    [day(-7), "Row", 3, 10, 37.5],
    [day(-4), "Press", 3, 8, 32.5],
    [day(-4), "Deadlift", 2, 6, 75],
    [day(0), "Squat", 3, 9, 52.5],
    [day(0), "Row", 3, 11, 37.5],
  ];
  const lifts = ["Squat", "Row", "Press", "Deadlift"];
  return [
    {
      sheet: "Training",
      writes: [
        title("Training", "One line for each exercise. A little more each week is plenty."),
        {
          at: "A4",
          rows: [
            ["Day", "Exercise", "Sets", "Times", "Kilos", "Moved"],
            ...rows.map((r, i) => [...r, `=C${i + 5}*D${i + 5}*E${i + 5}`]),
          ],
        },
        {
          at: "H4",
          rows: [
            ["Exercise", "Best", "Moved in all"],
            ...lifts.map((l, i) => [
              l,
              `=MAXIFS($E$5:$E$300,$B$5:$B$300,H${i + 5})`,
              `=SUMIFS($F$5:$F$300,$B$5:$B$300,H${i + 5})`,
            ]),
          ],
        },
      ],
      styles: [
        ...titled,
        date("A5:A300"),
        style("E5:E300", { format: "0.0" }),
        style("F5:F300", { format: "#,##0" }),
        style("I5:I8", { format: "0.0", bold: true }),
        style("J5:J8", { format: "#,##0" }),
        style("H4:J4", { bold: true }),
      ],
      checks: [{ at: "B5:B300", take: "list", options: [...lifts, "Pull-up", "Plank"] }],
      rules: [{ at: "F5:F14", when: "bars", colors: ["#e8b48c"] }],
      table: { at: "A4:F30", tone: "red" },
      charts: [{ type: "bars", at: "H4:I8", title: "" }],
      sizes: sizes(80, 108, 60, 64, 72, 96, 28, 108, 72, 108),
      freeze: 4,
    },
  ];
};

export const meals: Made = () => {
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const cook = [
    "Lentil soup",
    "Pasta with greens",
    "Leftovers",
    "Rice and beans",
    "Flat bread, tomatoes",
    "Out",
    "Roast vegetables",
  ];
  const buy = [
    ["Lentils", "500 g", "Dry goods"],
    ["Carrots", "1 kg", "Vegetables"],
    ["Greens", "2 bunches", "Vegetables"],
    ["Pasta", "500 g", "Dry goods"],
    ["Small tomatoes", "300 g", "Vegetables"],
    ["Yoghurt", "1 kg", "Fridge"],
    ["Flour", "1 kg", "Dry goods"],
    ["Apples", "6", "Vegetables"],
  ];
  return [
    {
      sheet: "Week",
      writes: [
        title("This week we eat", "Fill in the evenings first, then the list."),
        {
          at: "A4",
          rows: [
            ["Day", "Evening", "Who cooks"],
            ...days.map((d, i) => [
              d,
              cook[i]!,
              ["Nora", "Jon", "", "Nora", "Jon", "", "Together"][i]!,
            ]),
          ],
        },
        { at: "E4", rows: [["", "To buy", "How much", "Where"], ...buy.map((b) => [false, ...b])] },
        { at: "F14", rows: [["Still to get", '=COUNTIFS(E5:E12,FALSE,F5:F12,"<>")']] },
      ],
      styles: [
        ...titled,
        style("A5:A11", { bold: true }),
        style("F14:G14", { color: "#7a776f" }),
        style("G5:G14", { align: "left" }),
      ],
      checks: [
        { at: "E5:E24", take: "tick" },
        { at: "H5:H24", take: "list", options: ["Vegetables", "Fridge", "Dry goods", "Other"] },
      ],
      table: { at: "A4:C11", tone: "green" },
      sizes: sizes(104, 176, 96, 28, 36, 148, 88, 112),
    },
  ];
};

export const guests: Made = () => {
  const rows = [
    ["Ida Brandt", 2, "Yes", "No nuts", "1"],
    ["Karl and Lena", 2, "Yes", "", "1"],
    ["The Holts", 4, "Yes", "Two vegetarian", "2"],
    ["Jon Sand", 1, "Maybe", "", ""],
    ["Mira Lind", 2, "No answer", "", ""],
    ["Uncle Emil", 1, "No", "", ""],
    ["Ines and the twins", 3, "Yes", "One highchair", "2"],
  ];
  return [
    {
      sheet: "Guests",
      writes: [
        title("Guests", "Saturday 21 June, 3 pm. Ask again on the first."),
        { at: "A4", rows: [["Who", "People", "Coming", "Good to know", "Table"], ...rows] },
        {
          at: "G4",
          rows: [
            ["Coming", '=SUMIFS(B5:B200,C5:C200,"Yes")'],
            ["Maybe", '=SUMIFS(B5:B200,C5:C200,"Maybe")'],
            ["No answer", '=SUMIFS(B5:B200,C5:C200,"No answer")'],
            ["Chairs to set", "=H4+H5"],
          ],
        },
      ],
      styles: [
        ...titled,
        style("H4:H7", { align: "right", bold: true }),
        total("G7:H7"),
        style("E5:E200", { align: "center" }),
      ],
      checks: [
        { at: "C5:C200", take: "list", options: ["Yes", "Maybe", "No", "No answer"] },
        { at: "B5:B200", take: "number", least: 1, most: 20, whole: true },
      ],
      rules: [{ at: "A5:E11", when: "is", to: "No answer", style: AMBER }],
      table: { at: "A4:E30", tone: "red" },
      filter: { at: "A4:E30" },
      sizes: sizes(168, 72, 104, 168, 64, 28, 124, 72),
      freeze: 4,
    },
  ];
};

export const habits: Made = () => {
  const names = [
    "Up before seven",
    "Walk",
    "Read ten pages",
    "No phone in bed",
    "Water the plants",
  ];
  const col = (i: number) =>
    i < 26 ? String.fromCharCode(65 + i) : `A${String.fromCharCode(65 + i - 26)}`;
  const last = col(21);
  return [
    {
      sheet: "Habits",
      writes: [
        title("Three weeks of habits", "One tick a day. A missed day is only a missed day."),
        {
          at: "A4",
          rows: [
            ["", ...Array.from({ length: 21 }, (_, i) => i + 1), "Kept"],
            ...names.map((n, r) => [
              n,
              ...Array.from({ length: 21 }, (_, i) => i < 9 && (i * (r + 2) + r) % 4 !== 0),
              `=COUNTIF(B${r + 5}:${last}${r + 5},TRUE)/21`,
            ]),
          ],
        },
      ],
      styles: [
        ...titled,
        style(`B4:${last}4`, { align: "center", color: "#7a776f", size: 11 }),
        percent("W5:W9"),
        style("A5:A9", { bold: true }),
      ],
      checks: [{ at: `B5:${last}9`, take: "tick" }],
      rules: [{ at: "W5:W9", when: "bars", colors: ["#8fbf8a"] }],
      sizes: [
        { at: "1:1", px: 38 },
        { at: "A:A", px: 148 },
        { at: `B:${last}`, px: 30 },
        { at: "W:W", px: 96 },
      ],
    },
  ];
};

export const chores: Made = () => {
  const who = ["Nora", "Jon", "Ines"];
  const jobs = [
    "Bathroom",
    "Kitchen floor",
    "Bins",
    "Vacuum",
    "Plants and windows",
    "Towels and sheets",
  ];
  return [
    {
      sheet: "Chores",
      writes: [
        title(
          "Chores",
          "Everybody moves on by one each week. Write the number of the week in the yellow cell.",
        ),
        { at: "A4", rows: [["Week", 1]] },
        {
          at: "A6",
          rows: [
            ["Job", "Whose turn", "Done"],
            ...jobs.map((j, i) => [
              j,
              `=INDEX($F$7:$F$9,MOD($B$4+${i}-1,COUNTA($F$7:$F$9))+1)`,
              false,
            ]),
          ],
        },
        { at: "E6", rows: [["", "People"], ...who.map((w, i) => [i + 1, w])] },
      ],
      styles: [
        ...titled,
        style("B4", { fill: "#fbf1cf", color: "#33290c", bold: true, align: "center" }),
        style("A7:A12", { bold: true }),
        style("E7:E9", { color: "#7a776f" }),
        style("F6", { bold: true }),
      ],
      checks: [{ at: "C7:C12", take: "tick" }],
      rules: who.map((w, i) => ({
        at: "B7:B12",
        when: "is" as const,
        to: w,
        style: [GREEN, AMBER, RED][i]!,
      })),
      table: { at: "A6:C12", tone: "plain" },
      sizes: sizes(172, 112, 64, 28, 36, 108),
    },
  ];
};
