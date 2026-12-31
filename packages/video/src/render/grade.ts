import { type Chroma, type Grade, reachOf } from "../model/look";
import { board, draw, type Program, programOf, put } from "./gl";

// everything is worked out against the picture's height, so a small preview and a large export
// come out the same
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv; out vec4 color;
uniform sampler2D pic;
uniform vec2 size;
uniform vec4 red, green, blue;
uniform float contrast, high, low, fade, sharpness, vignette, blur, reach, soft;
uniform vec3 shadows, lights, screen;
uniform bool keyed;
const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

vec4 at(vec2 where, float level) { return textureLod(pic, clamp(where, 0.0, 1.0), level); }

// points on a spiral, each read from a smaller copy, so a wide blur costs no more than a narrow one
vec4 soften(float radius) {
  float level = max(0.0, log2(radius / 3.0));
  vec4 sum = at(uv, level); float all = 1.0;
  for (int i = 1; i < 40; i++) {
    float r = sqrt(float(i) / 40.0), a = float(i) * 2.39996;
    float w = exp(-2.5 * r * r);
    sum += at(uv + vec2(cos(a), sin(a)) * r * radius / size, level) * w; all += w;
  }
  return sum / all;
}
vec2 chroma(vec3 c) {
  return vec2(dot(c, vec3(-0.1687, -0.3313, 0.5)), dot(c, vec3(0.5, -0.4187, -0.0813)));
}
void main() {
  vec4 c = blur > 0.0 ? soften(blur) : at(uv, 0.0);
  if (sharpness > 0.0) {
    vec2 d = size.y / 900.0 / size;
    vec4 near = at(uv + vec2(d.x, 0.0), 0.0) + at(uv - vec2(d.x, 0.0), 0.0)
      + at(uv + vec2(0.0, d.y), 0.0) + at(uv - vec2(0.0, d.y), 0.0);
    c.rgb = clamp(c.rgb + (c.rgb - near.rgb / 4.0) * sharpness * 2.0, 0.0, c.a);
  }
  if (c.a <= 0.0) { color = vec4(0.0); return; }
  vec3 v = c.rgb / c.a;
  float a = c.a;
  if (keyed) {
    vec2 k = chroma(screen), here = chroma(v);
    a *= smoothstep(reach, reach + soft + 0.001, distance(here, k));
    // the screen's colour is taken out of what it shines on
    float spill = max(0.0, dot(here, normalize(k + 1e-5)) - length(k) * 0.12);
    vec3 dir = screen - vec3(dot(screen, LUMA));
    v = clamp(v - dir * spill * 1.6 * step(0.02, length(k)), 0.0, 1.0);
  }
  vec4 one = vec4(v, 1.0);
  v = clamp(vec3(dot(red, one), dot(green, one), dot(blue, one)), 0.0, 1.0);
  // an s-curve, so neither end is cut off
  v += contrast * 2.4 * v * (1.0 - v) * (v - 0.5) * 2.0;
  float l = dot(v, LUMA);
  // by the light around each part of the range, with its colour kept
  float to = l + high * 0.5 * l * l * (1.0 - l) * 2.4 + low * 0.5 * (1.0 - l) * (1.0 - l) * l * 2.4;
  v = clamp(v * (max(to, 0.0) / max(l, 1e-4)), 0.0, 1.0);
  l = dot(v, LUMA);
  v += shadows * (1.0 - l) * (1.0 - l) * 1.6 + lights * l * l * 1.2;
  v = mix(v, 0.16 + v * 0.82, fade);
  if (vignette != 0.0) {
    vec2 q = (uv - 0.5) * vec2(min(1.0, size.x / size.y), min(1.0, size.y / size.x));
    v *= 1.0 - vignette * smoothstep(0.25, 0.78, length(q) * 1.25);
  }
  color = vec4(clamp(v, 0.0, 1.0) * a, a);
}`;

let made: { gl: WebGL2RenderingContext; program: Program } | null | undefined;

function open() {
  const gl = board(() => {
    made = undefined;
  });
  const program = gl && programOf(gl, FRAGMENT);
  if (!gl || !program) return null;
  gl.useProgram(program.use);
  return { gl, program };
}

// a picture with its colours worked out, in the top left of the canvas it answers with and only
// until the next call; null where the device has no way to do it
export function graded(
  picture: OffscreenCanvas,
  g: Grade,
  chroma?: Chroma,
): OffscreenCanvas | null {
  if (made === undefined) made = open();
  if (!made) return null;
  const { gl, program } = made;
  const { at } = program;
  const { width: w, height: h } = picture;
  const canvas = put(gl, picture);
  gl.uniform2f(at.size!, w, h);
  for (const [i, row] of ["red", "green", "blue"].entries())
    gl.uniform4fv(at[row]!, g.matrix.slice(i * 4, i * 4 + 4));
  for (const k of ["contrast", "high", "low", "fade", "sharpness", "vignette"] as const)
    gl.uniform1f(at[k]!, g[k]);
  gl.uniform1f(at.blur!, reachOf(g, h));
  gl.uniform3fv(at.shadows!, g.shadows);
  gl.uniform3fv(at.lights!, g.lights);
  gl.uniform1i(at.keyed!, chroma ? 1 : 0);
  if (chroma) {
    const n = Number.parseInt(chroma.color.slice(1, 7), 16);
    const [r, g, b] = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    // counted against how strong the colour is, so grey never goes with a pale one
    const strong = Math.hypot(b / 2 - r * 0.1687 - g * 0.3313, r / 2 - g * 0.4187 - b * 0.0813);
    gl.uniform3f(at.screen!, r, g, b);
    gl.uniform1f(at.reach!, (chroma.reach / 100) * 1.6 * strong);
    gl.uniform1f(at.soft!, (chroma.soft / 100) * 1.6 * strong);
  }
  draw(gl, g.blur > 0);
  return canvas;
}
