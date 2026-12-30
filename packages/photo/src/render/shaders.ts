// the px of the view that is drawn becomes a px of the picture: at = uv * span + corner
const COMMON = `
const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
`;

// a layer as it lies on the picture. `to` turns px of the view into px of the layer; the texture
// covers only `box` of it (x, y, w, h), and past that there is nothing
export const PLACE = `
uniform sampler2D pic; uniform mat3 to; uniform vec4 box; uniform vec2 view; uniform bool crisp;
void main() {
  vec2 at = (to * vec3(uv * view, 1.0)).xy;
  vec2 q = (at - box.xy) / box.zw;
  vec2 px = max(fwidth(at), 1e-6);
  // a turned edge is smoothed over one px of the screen
  vec2 near = min(at - box.xy, box.xy + box.zw - at) / px + 0.5;
  float inside = clamp(min(near.x, near.y), 0.0, 1.0);
  if (inside <= 0.0) { color = vec4(0.0); return; }
  if (crisp) q = (floor(q * box.zw) + 0.5) / box.zw;
  color = textureGrad(pic, clamp(q, 0.0, 1.0), dFdx(at) / box.zw, dFdy(at) / box.zw) * inside;
}`;

// one colour, or a run of them kept as a row of 256
export const FILL = `
uniform sampler2D run; uniform mat3 to; uniform vec2 view, size, dir; uniform bool round;
void main() {
  vec2 at = (to * vec3(uv * view, 1.0)).xy - size / 2.0;
  float half_ = (abs(size.x * dir.x) + abs(size.y * dir.y)) / 2.0;
  float t = round ? length(at) / (max(size.x, size.y) / 2.0) : dot(at, dir) / max(half_, 1e-6) / 2.0 + 0.5;
  vec4 c = texture(run, vec2((clamp(t, 0.0, 1.0) * 255.0 + 0.5) / 256.0, 0.5));
  color = vec4(c.rgb * c.a, c.a);
}`;

export const COPY = `
uniform sampler2D pic;
void main() { color = texture(pic, uv); }`;

// one way at a time; a wide one is worked out on a smaller copy
export const BLUR = `
uniform sampler2D pic; uniform vec2 dir; uniform float sigma;
void main() {
  vec4 sum = texture(pic, uv); float all = 1.0;
  int n = int(ceil(sigma * 3.0));
  // two px with one read, between them
  for (int i = 1; i <= n; i += 2) {
    float a = float(i), b = a + 1.0;
    float wa = exp(-a * a / (2.0 * sigma * sigma)), wb = exp(-b * b / (2.0 * sigma * sigma));
    float w = wa + wb, o = (a * wa + b * wb) / max(w, 1e-8);
    sum += (texture(pic, uv + dir * o) + texture(pic, uv - dir * o)) * w; all += 2.0 * w;
  }
  color = sum / all;
}`;

export const PIXELATE = `
uniform sampler2D pic; uniform vec2 span, corner; uniform float block;
void main() {
  vec2 at = (floor((uv * span + corner) / block) + 0.5) * block;
  color = texture(pic, clamp((at - corner) / span, 0.0, 1.0));
}`;

// noise is taken out where nothing changes much; then small and wide differences are made stronger
export const DETAIL = `${COMMON}
uniform sampler2D pic, near, wide; uniform vec2 px; uniform float smooth_, sharpen, clarity;
void main() {
  vec4 c = texture(pic, uv);
  if (smooth_ > 0.0) {
    vec4 sum = c; float all = 1.0;
    for (int y = -3; y <= 3; y++) for (int x = -3; x <= 3; x++) {
      if (x == 0 && y == 0) continue;
      vec4 o = texture(pic, uv + vec2(x, y) * px);
      float far = distance(o.rgb, c.rgb) / (0.02 + smooth_ * 0.12);
      float w = exp(-float(x * x + y * y) / 9.0 - far * far);
      sum += o * w; all += w;
    }
    c = mix(c, sum / all, min(1.0, smooth_ * 1.6));
  }
  float y = dot(c.rgb, LUMA);
  if (sharpen > 0.0) {
    float d = y - dot(texture(near, uv).rgb, LUMA);
    // edges only, so grain is left alone
    c.rgb += d * sharpen * 2.2 * smoothstep(0.004, 0.03, abs(d));
  }
  if (clarity != 0.0) {
    float d = y - dot(texture(wide, uv).rgb, LUMA);
    float mid = 1.0 - abs(y * 2.0 - 1.0) * 0.7;
    c.rgb += d * clarity * mid * (clarity > 0.0 ? 0.9 : 0.6);
  }
  color = vec4(clamp(c.rgb, 0.0, c.a), c.a);
}`;

export const DEVELOP = `${COMMON}
uniform sampler2D pic, wide, table, bands;
uniform vec2 span, corner, size; uniform vec3 gain, tintLow, tintHigh, toneLow, toneHigh;
uniform float contrast, highlights, shadows, whites, blacks, vibrance, saturation, hue;
uniform float split, grey, tones, posterize, threshold, fade, vignette, grain, speck;
uniform bool local, tabled, banded, invert, cut;
vec3 linear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 seen(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec3 toHsl(vec3 c) {
  float a = max(c.r, max(c.g, c.b)), b = min(c.r, min(c.g, c.b)), l = (a + b) / 2.0, d = a - b;
  if (d < 1e-5) return vec3(0.0, 0.0, l);
  float s = d / (1.0 - abs(2.0 * l - 1.0) + 1e-5);
  float h = a == c.r ? mod((c.g - c.b) / d, 6.0) : a == c.g ? (c.b - c.r) / d + 2.0 : (c.r - c.g) / d + 4.0;
  return vec3(h / 6.0, min(s, 1.0), l);
}
vec3 toRgb(vec3 q) {
  vec3 k = clamp(abs(mod(q.x * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  return q.z + q.y * (k - 0.5) * (1.0 - abs(2.0 * q.z - 1.0));
}
float noise(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
void main() {
  vec4 p = texture(pic, uv);
  if (p.a <= 0.0) { color = vec4(0.0); return; }
  vec3 c = p.rgb / p.a;
  c = seen(linear(c) * gain);
  float y = dot(c, LUMA);
  if (highlights != 0.0 || shadows != 0.0) {
    float near = y;
    if (local) {
      vec4 w = texture(wide, uv);
      near = mix(y, dot(seen(linear(w.rgb / max(w.a, 1e-4)) * gain), LUMA), 0.6);
    }
    float to = clamp(y, 0.0, 4.0);
    float low = 1.0 - smoothstep(0.0, 0.6, near), high = smoothstep(0.35, 1.0, near);
    to = mix(to, pow(to, shadows > 0.0 ? 1.0 / (1.0 + shadows) : 1.0 - shadows * 0.8), low);
    float up = max(0.0, 1.0 - to);
    float bent = 1.0 - pow(up, highlights < 0.0 ? 1.0 / (1.0 - highlights) : 1.0 + highlights * 0.8);
    // what was brighter than white comes back into view
    if (to > 1.0) bent = highlights < 0.0 ? mix(to, 1.0 - 0.06 / to, -highlights) : to;
    to = mix(to, bent, high);
    c *= to / max(y, 1e-4);
  }
  float black = -blacks * 0.12, white = 1.0 - whites * 0.18;
  c = (c - black) / (white - black);
  vec3 s = clamp(c, 0.0, 1.0);
  c = s + contrast * s * (1.0 - s) * (s - 0.5) * (contrast > 0.0 ? 4.0 : 2.4);
  y = dot(c, LUMA);
  if (saturation != 0.0 || vibrance != 0.0) {
    float has = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
    c = mix(vec3(y), c, max(0.0, 1.0 + saturation + vibrance * (1.0 - has) * (1.0 - has)));
  }
  if (hue != 0.0 || banded) {
    vec3 q = toHsl(clamp(c, 0.0, 1.0));
    q.x = fract(q.x + hue);
    if (banded) {
      vec4 m = texture(bands, vec2((floor(q.x * 255.0) + 0.5) / 256.0, 0.5));
      float k = smoothstep(0.02, 0.18, q.y);
      q = vec3(fract(q.x + m.x * k), clamp(q.y * (1.0 + m.y), 0.0, 1.0), clamp(q.z + m.z * k * (1.0 - abs(2.0 * q.z - 1.0)), 0.0, 1.0));
    }
    c = toRgb(q);
  }
  c = clamp(c, 0.0, 1.0);
  if (tabled) {
    vec3 t = (c * 255.0 + 0.5) / 256.0;
    c = vec3(texture(table, vec2(t.r, 0.5)).r, texture(table, vec2(t.g, 0.5)).g, texture(table, vec2(t.b, 0.5)).b);
  }
  y = dot(c, LUMA);
  c = mix(c, vec3(y), grey);
  if (split > 0.0) {
    vec3 t = mix(tintLow, tintHigh, smoothstep(0.1, 0.9, y));
    c += (t - dot(t, LUMA)) * split * (1.0 - abs(2.0 * y - 1.0) * 0.5);
  }
  c = mix(c, mix(toneLow, toneHigh, y), tones);
  if (invert) c = 1.0 - c;
  if (posterize > 0.0) c = floor(clamp(c, 0.0, 0.9999) * posterize) / (posterize - 1.0);
  if (cut) c = vec3(step(threshold, dot(c, LUMA)));
  c = mix(c, 0.13 + c * 0.82, fade);
  vec2 at = uv * span + corner;
  if (vignette != 0.0) {
    vec2 q = (at / size - 0.5) * vec2(min(1.0, size.x / size.y), min(1.0, size.y / size.x));
    float k = smoothstep(0.2, 0.75, length(q) * 1.3);
    c = vignette < 0.0 ? c * (1.0 + vignette * k) : mix(c, vec3(1.0), vignette * k);
  }
  if (grain > 0.0) {
    float n = noise(floor(at / speck)) + noise(floor(at / speck * 0.5) + 17.0) - 1.0;
    c += n * grain * 0.22 * (1.0 - abs(2.0 * y - 1.0) * 0.6);
  }
  color = vec4(clamp(c, 0.0, 1.0) * p.a, p.a);
}`;

// what a layer adds to what is under it. for a layer that changes what is there (`over`) the top
// is the changed picture, and only how much of it shows is decided here
export const BLEND = `${COMMON}
uniform sampler2D under, top, mask, clip; uniform mat3 toMask; uniform vec4 maskBox; uniform vec2 view;
uniform int mode; uniform float opacity, maskBase; uniform bool masked, maskFlip, clipped, over;
float lum(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
vec3 keepIn(vec3 c) {
  float l = lum(c), n = min(c.r, min(c.g, c.b)), x = max(c.r, max(c.g, c.b));
  if (n < 0.0) c = l + (c - l) * l / max(l - n, 1e-5);
  if (x > 1.0) c = l + (c - l) * (1.0 - l) / max(x - l, 1e-5);
  return c;
}
vec3 withLum(vec3 c, float l) { return keepIn(c + l - lum(c)); }
float sat(vec3 c) { return max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); }
vec3 withSat(vec3 c, float s) {
  float n = min(c.r, min(c.g, c.b)), x = max(c.r, max(c.g, c.b));
  return x > n ? (c - n) * s / (x - n) : vec3(0.0);
}
vec3 soft(vec3 b, vec3 s) {
  vec3 d = mix(sqrt(b), ((16.0 * b - 12.0) * b + 4.0) * b, step(b, vec3(0.25)));
  return mix(b - (1.0 - 2.0 * s) * b * (1.0 - b), b + (2.0 * s - 1.0) * (d - b), step(0.5, s));
}
vec3 hard(vec3 b, vec3 s) { return mix(2.0 * b * s, 1.0 - 2.0 * (1.0 - b) * (1.0 - s), step(0.5, s)); }
vec3 mixed(vec3 b, vec3 s) {
  if (mode == 1) return min(b, s);
  if (mode == 2) return b * s;
  if (mode == 3) return mix(1.0 - min(vec3(1.0), (1.0 - b) / max(s, 1e-5)), vec3(1.0), step(1.0, b));
  if (mode == 4) return max(b, s);
  if (mode == 5) return b + s - b * s;
  if (mode == 6) return mix(min(vec3(1.0), b / max(1.0 - s, 1e-5)), vec3(0.0), step(b, vec3(0.0)));
  if (mode == 7) return min(vec3(1.0), b + s);
  if (mode == 8) return hard(s, b);
  if (mode == 9) return soft(b, s);
  if (mode == 10) return hard(b, s);
  if (mode == 11) return abs(b - s);
  if (mode == 12) return b + s - 2.0 * b * s;
  if (mode == 13) return withLum(withSat(s, sat(b)), lum(b));
  if (mode == 14) return withLum(withSat(b, sat(s)), lum(b));
  if (mode == 15) return withLum(s, lum(b));
  if (mode == 16) return withLum(b, lum(s));
  return s;
}
void main() {
  vec4 b = texture(under, uv), t = texture(top, uv);
  float k = opacity;
  if (masked) {
    vec2 at = (toMask * vec3(uv * view, 1.0)).xy;
    vec2 q = (at - maskBox.xy) / maskBox.zw;
    bool in_ = all(greaterThanEqual(q, vec2(0.0))) && all(lessThanEqual(q, vec2(1.0)));
    float m = in_ ? textureGrad(mask, q, dFdx(at) / maskBox.zw, dFdy(at) / maskBox.zw).r : maskBase;
    k *= maskFlip ? 1.0 - m : m;
  }
  if (clipped) k *= texture(clip, uv).a;
  vec3 cb = b.a > 0.0 ? clamp(b.rgb / b.a, 0.0, 1.0) : vec3(0.0);
  vec3 cs = t.a > 0.0 ? clamp(t.rgb / t.a, 0.0, 1.0) : vec3(0.0);
  if (over) { color = vec4(mix(b.rgb, mixed(cb, cs) * b.a, k), b.a); return; }
  float a = t.a * k;
  if (mode == 0) { color = vec4(cs * a + b.rgb * (1.0 - a), a + b.a * (1.0 - a)); return; }
  color = vec4(cs * a * (1.0 - b.a) + b.rgb * (1.0 - a) + mixed(cb, cs) * a * b.a, a + b.a * (1.0 - a));
}`;

// onto the screen, over squares where it is see-through, with walking ants round what is chosen
export const SHOW = `
uniform sampler2D pic, chosen; uniform vec2 view, span, corner, size; uniform vec4 frame; uniform vec3 paper, squares;
uniform float time, unit, dim; uniform bool ants;
float at(vec2 p) {
  vec2 q = p / size;
  return all(greaterThanEqual(q, vec2(0.0))) && all(lessThan(q, vec2(1.0))) ? step(0.5, texture(chosen, q).r) : 0.0;
}
void main() {
  vec2 q = vec2(uv.x, 1.0 - uv.y);
  vec2 p = q * span + corner;
  vec4 c = texture(pic, q);
  bool inside = all(greaterThanEqual(p, frame.xy)) && all(lessThan(p, frame.xy + frame.zw));
  vec2 s = floor(q * view / (8.0 * unit));
  vec3 under = inside ? mix(vec3(1.0), squares, mod(s.x + s.y, 2.0)) : paper;
  vec3 o = c.rgb + under * (1.0 - c.a);
  if (!inside) o = mix(o, paper, dim);
  if (ants) {
    vec2 px = span / view * unit;
    float here = at(p);
    if (at(p + vec2(px.x, 0.0)) != here || at(p + vec2(0.0, px.y)) != here) {
      vec2 v = q * view / unit;
      o = vec3(step(0.5, fract((v.x + v.y * 0.62) / 8.0 - time)));
    }
  }
  color = vec4(o, 1.0);
}`;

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
