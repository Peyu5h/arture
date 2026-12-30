import { COMMON } from "./shaders";

// how much of every px of a layer the brush has covered. `toPicture` turns its px into those of the
// picture, where the brush is round
export const COVER = `
uniform mat3 toPicture; uniform vec2 corner, a, b, r, size; uniform float hardness, grain;
uniform sampler2D drawn, chosen; uniform bool given, limited;
void main() {
  vec2 p = (toPicture * vec3(gl_FragCoord.xy + corner, 1.0)).xy;
  vec2 q = p / size;
  float most = limited ? texture(chosen, q).r : 1.0;
  if (given) {
    bool inside = all(greaterThanEqual(q, vec2(0.0))) && all(lessThan(q, vec2(1.0)));
    color = vec4(inside ? texture(drawn, q).r * most : 0.0);
    return;
  }
  vec2 ab = b - a;
  float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-9), 0.0, 1.0);
  float far = distance(p, a + ab * t), wide = mix(r.x, r.y, t);
  // even a hard edge is smoothed over one px
  float edge = max(grain, wide * (1.0 - hardness));
  float k = clamp((wide + grain * 0.5 - far) / edge, 0.0, 1.0);
  color = vec4(k * k * (3.0 - 2.0 * k) * min(1.0, wide * 2.0 / grain) * most);
}`;

// the modes of a brush, in the order of MODES
export const PAINT = `${COMMON}
uniform sampler2D base, cover; uniform mat3 toPicture; uniform vec2 corner, from, a, b;
uniform vec4 tint, last; uniform float amount, step_; uniform int mode;
uniform bool single, round;
vec4 was(vec2 px) {
  vec2 whole = vec2(textureSize(base, 0));
  if (any(lessThan(px, vec2(0.0))) || any(greaterThan(px, whole))) return vec4(0.0);
  vec4 c = texture(base, px / whole);
  return single ? vec4(c.rrr, 1.0) : c;
}
vec4 soft(vec2 px) {
  vec4 sum = vec4(0.0); float all = 0.0;
  for (int y = -3; y <= 3; y++) for (int x = -3; x <= 3; x++) {
    float w = exp(-float(x * x + y * y) / 6.0);
    sum += was(px + vec2(x, y) * step_) * w; all += w;
  }
  return sum / all;
}
vec4 over(vec4 o, vec3 c, float k) { return vec4(c * k, k) + o * (1.0 - k); }
void main() {
  vec2 px = gl_FragCoord.xy;
  vec4 o = was(px);
  vec2 p = (toPicture * vec3(px + corner, 1.0)).xy;
  float k = texelFetch(cover, ivec2(px), 0).r * amount;
  vec3 c = o.rgb / max(o.a, 1e-5);
  if (mode == 0) o = over(o, tint.rgb, tint.a * k);
  else if (mode == 1) o = single ? vec4(o.rgb * (1.0 - k), 1.0) : o * (1.0 - k);
  else if (mode == 2) o = mix(o, was(px + from), k);
  else if (mode == 3) o.rgb = pow(c, vec3(1.0 / (1.0 + k))) * o.a;
  else if (mode == 4) o.rgb = pow(c, vec3(1.0 + k)) * o.a;
  else if (mode == 5) o = mix(o, soft(px), k);
  else if (mode == 6) o.rgb = clamp(o.rgb + (o.rgb - soft(px).rgb) * k * 1.5, 0.0, o.a);
  else if (mode == 7 || mode == 8) {
    float y = dot(c, LUMA);
    o.rgb = clamp(mix(vec3(y), c, mode == 7 ? 1.0 + k : 1.0 - k), 0.0, 1.0) * o.a;
  } else {
    vec2 ab = b - a;
    float t = round ? distance(p, a) / max(length(ab), 1e-6) : dot(p - a, ab) / max(dot(ab, ab), 1e-9);
    t = clamp(t, 0.0, 1.0);
    float see = mix(tint.a, last.a, t);
    o = over(o, mix(tint.rgb * tint.a, last.rgb * last.a, t) / max(see, 1e-5), see * k);
  }
  color = o;
}`;
