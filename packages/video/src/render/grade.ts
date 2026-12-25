import type { Chroma, Grade } from "../model/look";

const VERTEX = `#version 300 es
in vec2 p; out vec2 uv;
void main() { uv = vec2(p.x, 1.0 - p.y); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

// everything is worked out against the picture's height, so a small preview and a large export
// come out the same
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv; out vec4 color;
uniform sampler2D pic;
uniform vec2 size;
uniform vec4 red, green, blue;
uniform float contrast, fade, sharpness, vignette, blur, reach, soft;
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
  v += shadows * (1.0 - l) * (1.0 - l) * 1.6 + lights * l * l * 1.2;
  v = mix(v, 0.16 + v * 0.82, fade);
  if (vignette != 0.0) {
    vec2 q = (uv - 0.5) * vec2(min(1.0, size.x / size.y), min(1.0, size.y / size.x));
    v *= 1.0 - vignette * smoothstep(0.25, 0.78, length(q) * 1.25);
  }
  color = vec4(clamp(v, 0.0, 1.0) * a, a);
}`;

// pixels a blur reaches in a picture this high
export const reachOf = (g: Grade, h: number) => g.blur * g.blur * h * 0.12;

type Uniforms = Record<string, WebGLUniformLocation | null>;
let made: { gl: WebGL2RenderingContext; at: Uniforms } | null | undefined;

function open() {
  const gl = new OffscreenCanvas(1, 1).getContext("webgl2", { preserveDrawingBuffer: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const s = gl.createShader(kind)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.bindAttribLocation(program, 0, "p");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
  ] as const)
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.canvas.addEventListener("webglcontextlost", () => {
    made = undefined;
  });
  const names = FRAGMENT.matchAll(/uniform \w+ ([\w, ]+);/g);
  const at: Uniforms = {};
  for (const [, list] of names)
    for (const n of list!.split(", ")) at[n] = gl.getUniformLocation(program, n);
  return { gl, at };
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
  const { gl, at } = made;
  const { width: w, height: h } = picture;
  const canvas = gl.canvas as OffscreenCanvas;
  // it only ever grows, since a new size for every clip of a frame is slow
  if (canvas.width < w) canvas.width = w;
  if (canvas.height < h) canvas.height = h;
  gl.viewport(0, canvas.height - h, w, h);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  if (g.blur) gl.generateMipmap(gl.TEXTURE_2D);
  const small = g.blur ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, small);
  gl.uniform2f(at.size!, w, h);
  for (const [i, row] of ["red", "green", "blue"].entries())
    gl.uniform4fv(at[row]!, g.matrix.slice(i * 4, i * 4 + 4));
  for (const k of ["contrast", "fade", "sharpness", "vignette"] as const)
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
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  return canvas;
}
