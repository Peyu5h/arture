import type { Segment } from "./mix";
import { PcmReader, type PcmSource } from "./pcm";

// one decoder for each take in a mix, closed once nothing further on needs it
export class Voices {
  private readers = new Map<string, PcmReader>();

  constructor(private sound: (asset: string) => PcmSource) {}

  read = (s: Segment, at: number, count: number) => {
    let r = this.readers.get(s.key);
    if (!r) {
      r = new PcmReader(this.sound(s.asset), s.speed);
      this.readers.set(s.key, r);
    }
    return r.read(at, count);
  };

  // everything up to a sample of the timeline has been mixed
  past(heard: readonly Segment[], at: number) {
    for (const [key, r] of this.readers) {
      if (heard.some((s) => s.key === key && s.end > at)) continue;
      r.close();
      this.readers.delete(key);
    }
  }

  close() {
    for (const r of this.readers.values()) r.close();
    this.readers.clear();
  }
}
