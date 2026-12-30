const hex = (c: number[]) =>
  `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
const apart = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]!));
const chroma = (c: number[]) => Math.max(...c) - Math.min(...c);

// the few flat colours a logo is made of, the one with most colour in it first. its paper is not
// one of them
export function logoColours({ data }: Pick<ImageData, "data">): string[] {
  const bins = new Map<number, { n: number; sum: number[] }>();
  let all = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3]! < 200) continue;
    const c = [data[i]!, data[i + 1]!, data[i + 2]!];
    if (Math.min(...c) > 240) continue;
    all++;
    const key = c.reduce((k, v) => k * 16 + (v >> 4), 0);
    const bin = bins.get(key) ?? { n: 0, sum: [0, 0, 0] };
    bins.set(key, { n: bin.n + 1, sum: bin.sum.map((v, k) => v + c[k]!) });
  }
  const found: { n: number; c: number[] }[] = [];
  // edges are blends of two colours: few pixels each, and close to one that has many
  for (const { n, sum } of [...bins.values()].sort((a, b) => b.n - a.n)) {
    const c = sum.map((v) => v / n);
    const near = found.find((f) => apart(f.c, c) < 60);
    if (near) near.n += n;
    else if (n > all * 0.03 && found.length < 4) found.push({ n, c });
  }
  const weight = (f: { n: number; c: number[] }) => f.n * (0.1 + chroma(f.c) / 255);
  return found.sort((a, b) => weight(b) - weight(a)).map((f) => hex(f.c));
}
