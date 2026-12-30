import type { Effect, EffectType } from "../../model/effect";
import { board, draw, type Program, programOf, put } from "../gl";
import { ART } from "./art";
import { LIGHT } from "./light";
import { MOTION } from "./motion";
import { SCREEN } from "./screen";

const BODIES: Record<EffectType, string> = { ...SCREEN, ...LIGHT, ...MOTION, ...ART };
// the ones that read smaller copies of the picture, which take time to make
const SOFT = new Set(
  Object.entries(BODIES).flatMap(([type, body]) => (/mip\(|edges\(/.test(body) ? [type] : [])),
);

// chance comes from whole numbers, so a frame is the same each time it is drawn, and lengths are
// parts of the picture, so a small preview and a large export are the same as well
const fragment = (body: string) => `#version 300 es
precision highp float;
precision highp int;
in vec2 uv; out vec4 color;
uniform sampler2D pic;
uniform vec2 size;
uniform float t, k, turn;

vec4 mip(vec2 p, float level) {
  p = clamp(p, 0.0, 1.0);
  return textureLod(pic, vec2(p.x, mix(p.y, 1.0 - p.y, turn)), max(0.0, level));
}
vec4 at(vec2 p) { return mip(p, 0.0); }
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float hash(float x, float y) {
  uvec2 q = uvec2(ivec2(floor(vec2(x, y)))) * uvec2(1597334677u, 3812015801u);
  uint n = (q.x ^ q.y) * 1597334677u;
  n ^= n >> 15u; n *= 2246822519u; n ^= n >> 13u;
  return float(n >> 8u) / 16777216.0;
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i.x, i.y), hash(i.x + 1.0, i.y), f.x),
    mix(hash(i.x, i.y + 1.0), hash(i.x + 1.0, i.y + 1.0), f.x), f.y);
}
// specks, this many from top to bottom and new this often
float grains(float tall, float often) {
  vec2 p = floor(uv * vec2(size.x / size.y, 1.0) * tall);
  return hash(p.x + floor(t * often) * 131.0, p.y);
}
// how much of this many lines can be seen, since fewer pixels than that only make patterns
float lines(float many) { return smoothstep(1.6, 3.0, size.y / many); }
// from the middle, with the short side one long
vec2 mid(vec2 p) { return (p - 0.5) * size / min(size.x, size.y); }
vec2 turned(vec2 p, float a, float zoom) {
  vec2 q = (p - 0.5) * size / size.y;
  q = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a)) / zoom;
  return q * size.y / size + 0.5;
}
// red to one side and blue to the other
vec4 parted(vec2 p, vec2 by) {
  vec4 r = at(p + by), g = at(p), b = at(p - by);
  return vec4(r.r, g.g, b.b, max(g.a, max(r.a, b.a)));
}
vec4 lit(vec4 c, vec3 light) { return vec4(c.rgb + clamp(light, 0.0, 1.0) * (c.a - c.rgb), c.a); }
float edges(vec2 p, float wide) {
  vec2 d = wide * size.y / 720.0 / size;
  float level = log2(max(1.0, size.y / 720.0));
  float a = luma(mip(p - d, level).rgb), b = luma(mip(p + vec2(d.x, -d.y), level).rgb);
  float c = luma(mip(p + vec2(-d.x, d.y), level).rgb), e = luma(mip(p + d, level).rgb);
  return length(vec2(a + c - b - e, a + b - c - e));
}
vec4 shown() {${body}
}
void main() {
  vec4 c = shown();
  color = vec4(clamp(c.rgb, 0.0, c.a), c.a);
}`;

type Made = { gl: WebGL2RenderingContext; programs: Map<EffectType, Program | null> };
let made: Made | null | undefined;

function open(): Made | null {
  const gl = board(() => {
    made = undefined;
  });
  return gl && { gl, programs: new Map() };
}

// a picture with effects over it, `seconds` into its clip. it is in the top left of the canvas
// this answers with and only until the next call; null where the device has no way to do it
export function affected(picture: OffscreenCanvas, effects: readonly Effect[], seconds: number) {
  if (made === undefined) made = open();
  if (!made) return null;
  const { gl, programs } = made;
  const { width: w, height: h } = picture;
  const canvas = put(gl, picture);
  let drawn = false;
  for (const { type, amount } of effects) {
    if (!programs.has(type)) programs.set(type, programOf(gl, fragment(BODIES[type])));
    const program = programs.get(type);
    if (!program) continue;
    // the next one starts from what the last one left, which lies the other way up
    if (drawn) gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 0, canvas.height - h, w, h, 0);
    const { use, at } = program;
    gl.useProgram(use);
    gl.uniform2f(at.size!, w, h);
    gl.uniform1f(at.t!, seconds);
    gl.uniform1f(at.k!, amount / 100);
    gl.uniform1f(at.turn!, drawn ? 1 : 0);
    draw(gl, SOFT.has(type));
    drawn = true;
  }
  return drawn ? canvas : null;
}
