import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { SOUNDS } from "@arture/video/library";
import { expect, it } from "vitest";

const FOLDER = new URL("../../public/assets/sounds/", import.meta.url);

// the length an ogg file says it has: the last page counts its samples at 48 kHz
function lengthOf(file: Buffer) {
  const page = file.lastIndexOf("OggS");
  const skip = file.readUInt16LE(file.indexOf("OpusHead") + 10);
  return (Number(file.readBigInt64LE(page + 6)) - skip) / 48_000;
}

it("has every sound of the library, as long and as large as listed", () => {
  expect(readdirSync(FOLDER)).toHaveLength(SOUNDS.length);
  let total = 0;
  for (const s of SOUNDS) {
    const at = new URL(`${s.id}.ogg`, FOLDER);
    expect(existsSync(at), s.id).toBe(true);
    expect(statSync(at).size, s.id).toBe(s.bytes);
    expect(lengthOf(readFileSync(at)), s.id).toBeCloseTo(s.seconds, 2);
    expect(s.bytes).toBeLessThan(700_000);
    total += s.bytes;
  }
  expect(total).toBeLessThan(4_000_000);
});
