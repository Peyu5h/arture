// another colour for a rendered picture, kept in its address: #tint=2f6bff&from=ff4a2e. from is the
// colour it was rendered in, and light greys there stand for bare metal or glass
const TINT = /#tint=([0-9a-f]{6})&from=([0-9a-f]{6})$/i;
export type Tint = { file: string; to: string; from: string };

export function readTint(asset: string): Tint | null {
  const m = TINT.exec(asset);
  return m && { file: asset.slice(0, m.index), to: `#${m[1]}`, from: `#${m[2]}` };
}
export const bare = (asset: string) => asset.replace(TINT, "");
export const tinted = (asset: string, to: string, from: string) =>
  to.toLowerCase() === from.toLowerCase()
    ? bare(asset)
    : `${bare(asset)}#tint=${to.slice(1, 7)}&from=${from.slice(1, 7)}`.toLowerCase();

const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const LIGHT = Float32Array.from({ length: 256 }, (_, i) => linear(i / 255));
const STEPS = 4096;
const SHOWN = Uint8ClampedArray.from({ length: STEPS + 1 }, (_, i) => {
  const v = i / STEPS;
  return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
});
const parts = (hex: string) =>
  [1, 3, 5].map((i) => LIGHT[Number.parseInt(hex.slice(i, i + 2), 16)]!) as [
    number,
    number,
    number,
  ];

// every pixel is some of the paint and some white light on it. the paint is swapped, the light,
// the white parts and the dark ones stay as they are
export function recolour(pixels: Uint8ClampedArray | Uint8Array, from: string, to: string) {
  const [r, g, b] = parts(from);
  const [nr, ng, nb] = parts(to);
  const sum = r + g + b;
  const own = r * r + g * g + b * b;
  // how far the old paint is from grey: at grey nothing tells it from the light
  const apart = 3 * own - sum * sum;
  const metal = apart < 0.02;
  for (let i = 0; i < pixels.length; i += 4) {
    if (!pixels[i + 3]) continue;
    const [x, y, z] = [LIGHT[pixels[i]!]!, LIGHT[pixels[i + 1]!]!, LIGHT[pixels[i + 2]!]!];
    let paint = 1;
    let light = 0;
    if (metal) {
      pixels[i] = SHOWN[(Math.min(1, x * nr) * STEPS) | 0]!;
      pixels[i + 1] = SHOWN[(Math.min(1, y * ng) * STEPS) | 0]!;
      pixels[i + 2] = SHOWN[(Math.min(1, z * nb) * STEPS) | 0]!;
      continue;
    }
    const along = x * r + y * g + z * b;
    const all = x + y + z;
    paint = Math.max(0, (3 * along - sum * all) / apart);
    light = Math.max(0, (all - paint * sum) / 3);
    pixels[i] = SHOWN[(Math.min(1, paint * nr + light) * STEPS) | 0]!;
    pixels[i + 1] = SHOWN[(Math.min(1, paint * ng + light) * STEPS) | 0]!;
    pixels[i + 2] = SHOWN[(Math.min(1, paint * nb + light) * STEPS) | 0]!;
  }
}
