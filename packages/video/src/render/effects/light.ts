import type { EffectType } from "../../model/effect";

// film, light and weather, laid over the picture
export const LIGHT = {
  grain: `
  vec4 c = at(uv);
  float l = luma(c.rgb);
  c.rgb += (grains(620.0, 24.0) - 0.5) * k * 0.4 * (1.0 - 0.6 * l) * c.a;
  return c;`,

  "old-film": `
  float s = floor(t * 14.0);
  vec4 c = at((uv - 0.5) * 0.985 + 0.5 + (vec2(hash(s, 1.0), hash(s, 2.0)) - 0.5) * 0.008 * k);
  float l = luma(c.rgb) * (0.95 + 0.09 * hash(s, 3.0));
  float ink = 0.0;
  for (int i = 0; i < 3; i++) {
    float n = float(i), x = hash(floor(s / 3.0), 10.0 + n);
    ink += step(0.45, hash(floor(s / 3.0), 20.0 + n)) * smoothstep(0.0016, 0.0, abs(uv.x - x)) * 0.35;
    vec2 spot = (uv - vec2(hash(s, 30.0 + n), hash(s, 40.0 + n))) * vec2(size.x / size.y, 1.0);
    ink += step(0.5, hash(s, 50.0 + n)) * smoothstep(0.009, 0.003, length(spot)) * 0.7;
  }
  vec3 old = vec3(1.0, 0.89, 0.7) * (0.06 + l * 0.94) + (grains(500.0, 14.0) - 0.5) * 0.2;
  old = (old - ink) * (1.0 - 0.8 * smoothstep(0.3, 0.8, length(mid(uv))));
  return vec4(mix(c.rgb, clamp(old, 0.0, 1.0) * c.a, min(1.0, k * 1.5)), c.a);`,

  "light-leak": `
  vec2 p = mid(uv);
  float a = noise(vec2(p.x * 1.4 - t * 0.35, p.y * 0.9 + t * 0.12));
  float b = noise(vec2(p.x * 1.1 + t * 0.25 + 7.0, p.y * 1.3));
  float edge = smoothstep(0.0, 0.7, abs(p.x + 0.12 * sin(t * 0.6)));
  vec3 warm = vec3(1.0, 0.42, 0.12) * smoothstep(0.2, 0.8, a) * edge * 2.0
    + vec3(1.0, 0.78, 0.36) * smoothstep(0.4, 0.9, b) * edge * 1.3;
  return lit(at(uv), warm * k * 1.5);`,

  glow: `
  vec4 c = at(uv);
  float top = log2(size.y / 24.0);
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    float level = max(0.0, top - float(i));
    float r = exp2(level) * 0.75;
    for (int j = 0; j < 4; j++) {
      float w = float(j) * 1.5708 + 0.785 + float(i);
      vec3 v = mip(uv + vec2(cos(w), sin(w)) * r / size, level).rgb;
      sum += max(v - 0.35, 0.0) * 0.16;
    }
  }
  return lit(c, sum * (0.4 + 0.6 * k) * 1.3 * k);`,

  // never more often than once a second, so it is safe to look at
  flash: `return lit(at(uv), vec3(exp(-fract(t) * 5.0) * (0.3 + 0.7 * k)));`,

  // what comes fast is faint: strong light more than three times a second can set off a seizure
  flicker: `
  vec4 c = at(uv);
  float n = noise(vec2(t * 5.0, 3.0)) * 0.93 + noise(vec2(t * 13.0, 9.0)) * 0.07;
  c.rgb *= mix(1.0, 0.25 + n * 1.1, k);
  c.rgb = min(c.rgb, vec3(c.a));
  return c;`,

  snow: `
  float sum = 0.0, wide = size.x / size.y;
  for (int i = 0; i < 5; i++) {
    float n = float(i), many = 5.0 + n * 3.5;
    vec2 p = uv * vec2(wide, 1.0) * many;
    p.y -= t * (1.6 + n * 0.25);
    p.x += sin(t * 0.7 + n * 2.0 + floor(p.y) * 0.8) * 0.35;
    vec2 cell = floor(p), f = fract(p) - 0.5;
    vec2 off = (vec2(hash(cell.x + n * 50.0, cell.y), hash(cell.x, cell.y + n * 50.0 + 9.0)) - 0.5) * 0.6;
    float r = 0.05 + 0.1 * hash(cell.x + 3.0, cell.y + n);
    float on = step(1.0 - (0.2 + 0.8 * k), hash(cell.x + 90.0, cell.y + n));
    sum += on * smoothstep(r, r * 0.3, length(f - off)) * (0.95 - n * 0.12);
  }
  return lit(at(uv), vec3(min(1.0, sum)));`,

  rain: `
  float sum = 0.0, wide = size.x / size.y;
  for (int i = 0; i < 4; i++) {
    float n = float(i), many = 26.0 + n * 16.0;
    vec2 p = vec2((uv.x + uv.y * 0.12) * wide * many, uv.y * (1.4 + n * 0.5));
    float col = floor(p.x);
    p.y -= t * (2.6 + n * 0.5) + hash(col, n) * 10.0;
    float on = step(1.0 - (0.25 + 0.6 * k), hash(col, floor(p.y) + n * 7.0));
    float f = fract(p.y), tail = smoothstep(0.62, 0.95, f) * smoothstep(1.0, 0.97, f);
    sum += on * tail * smoothstep(0.16, 0.0, abs(fract(p.x) - 0.5)) * (0.55 - n * 0.08);
  }
  vec4 c = at(uv);
  c.rgb *= 1.0 - 0.18 * k;
  return lit(c, vec3(0.86, 0.92, 1.0) * min(1.0, sum));`,

  bokeh: `
  vec3 sum = vec3(0.0);
  vec2 p = uv * vec2(size.x / size.y, 1.0);
  for (int i = 0; i < 18; i++) {
    float n = float(i);
    vec2 to = vec2(hash(n, 1.0) * size.x / size.y, hash(n, 2.0));
    to += 0.06 * vec2(sin(t * 0.4 + n), cos(t * 0.33 + n * 1.7));
    float r = 0.03 + 0.07 * hash(n, 3.0), d = length(p - to);
    float ring = smoothstep(r, r * 0.92, d) * (0.45 + 0.55 * smoothstep(r * 0.6, r, d));
    vec3 hue = mix(vec3(1.0, 0.72, 0.4), vec3(1.0, 0.93, 0.8), hash(n, 4.0));
    sum += hue * ring * (0.25 + 0.25 * sin(t * (0.6 + hash(n, 5.0)) + n * 3.0));
  }
  return lit(at(uv), sum * k * 1.7);`,
} satisfies Partial<Record<EffectType, string>>;
