import { type Axis, last } from "./axis";

// where rows or columns begin, in px at 100%: all of one size but for a few
export class Track {
  private at: number[] = [];
  private size: number[] = [];
  // how much further everything after each odd one is
  private shift: number[] = [];

  constructor(
    readonly axis: Axis,
    readonly usual: number,
    odd: Map<number, number>,
  ) {
    let shift = 0;
    for (const i of [...odd.keys()].sort((a, b) => a - b)) {
      const size = odd.get(i)!;
      if (size === usual) continue;
      shift += size - usual;
      this.at.push(i);
      this.size.push(size);
      this.shift.push(shift);
    }
  }

  start(i: number): number {
    const k = last(this.at.length, (x) => this.at[x]! < i);
    return i * this.usual + (k < 0 ? 0 : this.shift[k]!);
  }
  sizeOf(i: number): number {
    const k = last(this.at.length, (x) => this.at[x]! <= i);
    return this.at[k] === i ? this.size[k]! : this.usual;
  }
  // the one at a place, never one that is hidden
  find(px: number): number {
    const k = last(this.at.length, (x) => this.start(this.at[x]!) <= px);
    if (k < 0) return Math.max(0, Math.floor(px / this.usual));
    const i = this.at[k]!;
    const end = this.start(i) + this.size[k]!;
    return px < end ? i : i + 1 + Math.floor((px - end) / this.usual);
  }
  // the next one that can be seen
  next(i: number, by: 1 | -1): number {
    let k = i + by;
    while (k > 0 && k < this.axis.count - 1 && !this.sizeOf(k)) k += by;
    if (k < 0 || k >= this.axis.count || !this.sizeOf(k)) return i;
    return k;
  }
}
