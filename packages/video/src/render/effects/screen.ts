import type { EffectType } from "../../model/effect";

// what a bad signal or an old screen does
export const SCREEN = {
  glitch: `
  float s = floor(t * 10.0), on = step(0.4, hash(s, 1.0));
  float row = floor(uv.y * (8.0 + 24.0 * hash(s, 2.0)));
  float slip = (hash(row, s) - 0.5) * 0.3 * k * on * step(0.7, hash(row + 40.0, s));
  return parted(uv + vec2(slip, 0.0), vec2((0.004 + 0.03 * on * hash(s, 3.0)) * k, 0.0));`,

  split: `
  vec2 out_ = (uv - 0.5) * 0.05 * k;
  return parted(uv, out_ + vec2(0.012 * k * sin(t * 2.2), 0.0));`,

  vhs: `
  float row = floor(uv.y * 240.0), s = floor(t * 24.0);
  float band = smoothstep(0.06, 0.0, abs(uv.y - fract(1.0 - t * 0.17)));
  vec2 p = uv + vec2(((hash(row, s) - 0.5) * 0.004 + band * 0.03 * hash(row, s + 9.0)) * k * 1.4, 0.0);
  vec4 c = parted(p, vec2(0.009 * k, 0.0));
  float l = luma(c.rgb);
  c.rgb = mix(c.rgb, vec3(l), 0.25 * k) * (1.0 - 0.22 * k * mod(row, 2.0) * lines(120.0));
  c.rgb += (grains(420.0, 24.0) - 0.5) * 0.3 * k * c.a + band * 0.12 * k * c.a;
  return c;`,

  tv: `
  vec2 q = uv * 2.0 - 1.0;
  q *= 1.0 + 0.16 * k * dot(q.yx, q.yx) * vec2(0.5, 0.7);
  vec2 p = q * 0.5 + 0.5;
  vec4 c = parted(p, vec2(0.002 * k, 0.0));
  float line = 0.5 + 0.5 * cos(p.y * 150.0 * 6.2832);
  c.rgb *= 1.0 - 0.5 * k * line * lines(150.0);
  c.rgb *= 1.0 + 0.3 * k + 0.1 * k * smoothstep(0.0, 0.3, fract(p.y + t * 0.3));
  vec2 e = smoothstep(vec2(0.0), vec2(0.02), p) * smoothstep(vec2(0.0), vec2(0.02), 1.0 - p);
  c.rgb *= e.x * e.y * (1.0 - 0.25 * k * dot(q, q) * 0.5);
  return c;`,

  static: `
  float s = floor(t * 24.0);
  float jump = (hash(floor(uv.y * 60.0), s) - 0.5) * 0.06 * k * k;
  vec4 c = at(uv + vec2(jump, 0.0));
  return vec4(mix(c.rgb, vec3(grains(300.0, 24.0)) * c.a, 0.8 * k), c.a);`,

  night: `
  vec4 c = at(uv);
  float l = pow(luma(c.rgb), 0.75) * 1.25 + (grains(420.0, 24.0) - 0.5) * 0.25;
  l *= 0.9 + 0.1 * cos(uv.y * 150.0 * 6.2832) * lines(150.0);
  l *= 1.0 - smoothstep(0.35, 0.75, length(mid(uv)));
  return vec4(mix(c.rgb, vec3(0.12, 1.0, 0.3) * l * c.a, min(1.0, k * 1.6)), c.a);`,
} satisfies Partial<Record<EffectType, string>>;
