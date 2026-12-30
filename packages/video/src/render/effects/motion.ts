import type { EffectType } from "../../model/effect";

// a camera that moves, and glass in front of it
export const MOTION = {
  shake: `
  vec2 by = vec2(noise(vec2(t * 9.0, 1.0)), noise(vec2(t * 9.0, 50.0))) - 0.5;
  float turn = (noise(vec2(t * 7.0, 90.0)) - 0.5) * 0.08 * k;
  // far enough in that no edge comes into view
  return at(turned(uv, turn, 1.0 + 0.16 * k) + by * 0.11 * k);`,

  pulse: `
  float beat = exp(-fract(t * 2.0) * 4.5);
  return at((uv - 0.5) / (1.0 + 0.3 * k * beat) + 0.5);`,

  wave: `
  vec2 p = (uv - 0.5) / (1.0 + 0.09 * k) + 0.5;
  p.x += sin(p.y * 14.0 + t * 3.0) * 0.022 * k;
  p.y += sin(p.x * 11.0 + t * 2.3) * 0.022 * k;
  return at(p);`,

  rush: `
  vec4 sum = vec4(0.0);
  float jump = hash(floor(uv.x * size.x), floor(uv.y * size.y));
  for (int i = 0; i < 20; i++) {
    float s = (float(i) + jump) / 20.0;
    sum += at((uv - 0.5) * (1.0 - s * 0.32 * k) + 0.5);
  }
  return sum / 20.0;`,

  double: `
  vec2 by = vec2(sin(t * 1.3), cos(t * 0.9) * 0.5) * 0.05 * k;
  vec2 p = (uv - 0.5) * (1.0 - 0.1 * k) + 0.5;
  return (at(p + by) + at(p - by)) * 0.5;`,

  mosaic: `
  float tall = mix(110.0, 9.0, sqrt(k));
  vec2 many = vec2(max(1.0, floor(tall * size.x / size.y)), tall);
  return mip((floor(uv * many) + 0.5) / many, log2(size.y / tall));`,

  mirror: `
  float x = abs(uv.x - 0.5);
  return at(vec2(0.5 - x + k * 0.5, uv.y));`,

  kaleidoscope: `
  vec2 p = mid(uv);
  float a = atan(p.y, p.x) + t * 0.15, part = 6.2832 / (4.0 + 2.0 * floor(k * 4.0));
  a = abs(mod(a, part) - part * 0.5);
  vec2 q = vec2(cos(a), sin(a)) * length(p) * 0.9;
  return at(0.5 + q * vec2(size.y / size.x, 1.0) * min(1.0, size.x / size.y));`,

  bulge: `
  vec2 p = mid(uv);
  float r = length(p) / 0.75;
  float to = r < 1.0 ? mix(1.0, 0.35 + 0.65 * r, k) : 1.0;
  return at((uv - 0.5) * to + 0.5);`,

  grid: `return at(fract(uv * (2.0 + floor(k * 3.99))));`,
} satisfies Partial<Record<EffectType, string>>;
