import type { EffectType } from "../../model/effect";

// the picture as if it were printed, drawn or measured
export const ART = {
  halftone: `
  float tall = mix(105.0, 36.0, k), soft = max(0.08, tall / size.y * 0.7);
  mat2 lean = mat2(0.7071, 0.7071, -0.7071, 0.7071);
  vec2 wide = vec2(size.x / size.y, 1.0);
  vec2 p = lean * (uv * wide) * tall, cell = floor(p) + 0.5;
  vec4 c = mip((cell * lean) / tall / wide, log2(size.y / tall));
  float dark = 1.0 - luma(c.rgb) / max(c.a, 0.001);
  float dot_ = smoothstep(soft, -soft, length(p - cell) - sqrt(dark) * 0.72);
  vec3 ink = c.rgb * 0.75;
  return vec4(mix(vec3(0.97, 0.955, 0.92) * c.a, ink, dot_), c.a);`,

  poster: `
  float steps = floor(mix(9.0, 3.0, k)), n = size.y / 540.0;
  vec4 c = mip(uv, log2(max(1.0, n * 3.0)));
  vec3 v = c.rgb / max(c.a, 0.001);
  float l = luma(v), to = (floor(l * steps) + 0.5) / steps;
  v = clamp(v * to / max(l, 0.02), 0.0, 1.0);
  v = mix(vec3(luma(v)), v, 1.0 + 0.5 * k);
  return vec4(clamp(v * (1.0 - edges(uv, 1.6) * 1.2), 0.0, 1.0) * c.a, c.a);`,

  sketch: `
  vec4 c = at(uv);
  float line = smoothstep(0.08, 0.5, edges(uv, 1.1) * (1.2 + k));
  float shade = smoothstep(0.55, 0.0, luma(c.rgb)) * (0.5 + 0.5 * sin((uv.x * size.x / size.y + uv.y) * 420.0));
  float paper = 0.97 - line * 0.85 - shade * 0.3;
  return vec4(mix(c.rgb, vec3(paper) * vec3(1.0, 0.99, 0.965) * c.a, min(1.0, k * 2.0)), c.a);`,

  negative: `vec4 c = at(uv); return vec4(mix(c.rgb, c.a - c.rgb, min(1.0, k * 2.0)), c.a);`,

  thermal: `
  vec4 c = mip(uv, log2(max(1.0, size.y / 270.0)));
  float l = clamp(luma(c.rgb) / max(c.a, 0.001) * 1.05, 0.0, 1.0);
  vec3 v = mix(vec3(0.03, 0.02, 0.2), vec3(0.45, 0.03, 0.6), smoothstep(0.0, 0.3, l));
  v = mix(v, vec3(0.95, 0.25, 0.2), smoothstep(0.25, 0.55, l));
  v = mix(v, vec3(1.0, 0.8, 0.2), smoothstep(0.5, 0.8, l));
  v = mix(v, vec3(1.0, 1.0, 0.9), smoothstep(0.8, 1.0, l));
  return vec4(mix(c.rgb, v * c.a, min(1.0, k * 2.0)), c.a);`,

  duotone: `
  vec4 c = at(uv);
  float l = smoothstep(0.05, 0.95, luma(c.rgb) / max(c.a, 0.001));
  return vec4(mix(c.rgb, mix(vec3(0.09, 0.1, 0.32), vec3(1.0, 0.8, 0.62), l) * c.a, min(1.0, k * 2.0)), c.a);`,
} satisfies Partial<Record<EffectType, string>>;
