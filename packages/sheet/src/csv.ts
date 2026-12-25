const MARKS = [",", ";", "\t", "|"];

// the mark that splits the first lines into the same number of parts, the more the better
function guess(text: string): string {
  const lines = text.slice(0, 20_000).split(/\r?\n/).filter(Boolean).slice(0, 10);
  const score = (m: string) => {
    const counts = lines.map((l) => l.replace(/"[^"]*"/g, "").split(m).length);
    const same = counts.filter((n) => n === counts[0]).length;
    return counts[0]! < 2 ? 0 : same * 1000 + counts[0]!;
  };
  return MARKS.reduce((best, m) => (score(m) > score(best) ? m : best), ",");
}

export function readCsv(source: string, mark?: string): string[][] {
  const text = source.replace(/^\uFEFF/, "");
  const by = mark ?? guess(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let at = 0;
  while (at < text.length) {
    let cell: string;
    if (text[at] === '"') {
      let end = at + 1;
      while (end < text.length && (text[end] !== '"' || text[end + 1] === '"'))
        end += text[end] === '"' ? 2 : 1;
      cell = text.slice(at + 1, end).replaceAll('""', '"');
      at = end + 1;
    } else {
      let end = at;
      while (end < text.length && text[end] !== by && text[end] !== "\n") end++;
      cell = text.slice(at, end).replace(/\r$/, "");
      at = end;
    }
    row.push(cell);
    if (text[at] === "\r") at++;
    if (text[at] === by) {
      at++;
      if (at === text.length) row.push("");
      else continue;
    }
    rows.push(row);
    row = [];
    // past the end of the line
    at++;
  }
  return rows;
}

export function writeCsv(rows: Iterable<string[]>, mark = ","): string {
  const cell = (s: string) =>
    s.includes(mark) || /["\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  return Array.from(rows, (r) => r.map(cell).join(mark)).join(mark === "\t" ? "\n" : "\r\n");
}
