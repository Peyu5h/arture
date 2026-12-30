import type { Matrix } from "../model/place";

export type Gl = WebGL2RenderingContext;
export const mat3 = (m: Matrix) => new Float32Array([m[0], m[1], 0, m[2], m[3], 0, m[4], m[5], 1]);

// everything is kept with its first row at the top; only the last step onto the screen turns over
const VERTEX = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`;
const HEAD = `#version 300 es
precision highp float;
in vec2 uv; out vec4 color;
`;

type Value = number | boolean | readonly number[] | Float32Array | WebGLTexture;
type Setter = (at: WebGLUniformLocation, v: never) => void;

// a fragment shader that is made when it is first used, with its settings by name
export class Pass {
  private made: { program: WebGLProgram; set: Map<string, (v: Value) => void> } | null = null;
  constructor(
    private gl: Gl,
    private source: string,
    private vertex = VERTEX,
  ) {}

  private make() {
    const { gl, source, vertex } = this;
    const program = gl.createProgram();
    for (const [kind, text] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, HEAD + source],
    ] as const) {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(program, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      const shaders = gl.getAttachedShaders(program) ?? [];
      const why = shaders.map((s) => gl.getShaderInfoLog(s)).join("");
      throw new Error(`A drawing step does not work here: ${why || gl.getProgramInfoLog(program)}`);
    }
    const set = new Map<string, (v: Value) => void>();
    let unit = 0;
    const n = (gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number) ?? 0;
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(program, i)!;
      const name = info.name.replace("[0]", "");
      const at = gl.getUniformLocation(program, name)!;
      if (info.type === gl.SAMPLER_2D) {
        const own = unit++;
        set.set(name, (v) => {
          gl.activeTexture(gl.TEXTURE0 + own);
          gl.bindTexture(gl.TEXTURE_2D, v as WebGLTexture);
          gl.uniform1i(at, own);
        });
      } else {
        const to = this.setter(info.type);
        set.set(name, (v) => to(at, v as never));
      }
    }
    return { program, set };
  }
  private setter(type: number): Setter {
    const { gl } = this;
    const by: Record<number, Setter> = {
      [gl.FLOAT]: (at, v) => gl.uniform1f(at, v),
      [gl.INT]: (at, v) => gl.uniform1i(at, v),
      [gl.BOOL]: (at, v) => gl.uniform1i(at, Number(v)),
      [gl.FLOAT_VEC2]: (at, v) => gl.uniform2fv(at, v),
      [gl.FLOAT_VEC3]: (at, v) => gl.uniform3fv(at, v),
      [gl.FLOAT_VEC4]: (at, v) => gl.uniform4fv(at, v),
      [gl.FLOAT_MAT3]: (at, v) => gl.uniformMatrix3fv(at, false, v),
    };
    return by[type]!;
  }

  use(values: Record<string, Value>) {
    this.made ??= this.make();
    this.gl.useProgram(this.made.program);
    for (const k in values) this.made.set.get(k)?.(values[k]!);
  }
  // over all of whatever is being drawn on
  run(values: Record<string, Value>) {
    this.use(values);
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
  }
  forget() {
    if (this.made) this.gl.deleteProgram(this.made.program);
    this.made = null;
  }
}

export type Format = "rgba" | "half" | "one";
export type Target = { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number; as: Format };

function formatOf(gl: Gl, as: Format): [inside: number, outside: number, type: number] {
  if (as === "one") return [gl.R8, gl.RED, gl.UNSIGNED_BYTE];
  if (as === "half") return [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT];
  return [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
}

export function texture(gl: Gl, w: number, h: number, as: Format, levels = 1): WebGLTexture {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, levels, formatOf(gl, as)[0], w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR,
  );
  return tex;
}
export const levelsOf = (w: number, h: number) => Math.floor(Math.log2(Math.max(w, h))) + 1;

export function target(gl: Gl, w: number, h: number, as: Format, levels = 1): Target {
  const tex = texture(gl, w, h, as, levels);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  return { tex, fbo, w, h, as };
}
export function drop(gl: Gl, t: Target | null) {
  if (!t) return;
  gl.deleteFramebuffer(t.fbo);
  gl.deleteTexture(t.tex);
}

// targets that are lent out for a step and used again, so a frame makes no new ones
export class Pool {
  private free: Target[] = [];
  constructor(
    private gl: Gl,
    private as: Format,
  ) {}
  take(w: number, h: number): Target {
    const i = this.free.findIndex((t) => t.w === w && t.h === h);
    return i >= 0 ? this.free.splice(i, 1)[0]! : target(this.gl, w, h, this.as);
  }
  give(t: Target | null) {
    if (t) this.free.push(t);
    // sizes nobody asks for any more go first
    while (this.free.length > 8) drop(this.gl, this.free.shift()!);
  }
  empty() {
    for (const t of this.free.splice(0)) drop(this.gl, t);
  }
}

export function onto(gl: Gl, t: Target, clear = false) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
  gl.viewport(0, 0, t.w, t.h);
  if (!clear) return;
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
}
