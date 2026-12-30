const VERTEX = `#version 300 es
in vec2 p; out vec2 uv;
void main() { uv = vec2(p.x, 1.0 - p.y); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

type Gl = WebGL2RenderingContext;
export interface Program {
  use: WebGLProgram;
  at: Record<string, WebGLUniformLocation | null>;
}

// a context that draws one picture over another of the same size; null where there is none
export function board(lost: () => void): Gl | null {
  const gl = new OffscreenCanvas(1, 1).getContext("webgl2", { preserveDrawingBuffer: false });
  if (!gl) return null;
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
  gl.canvas.addEventListener("webglcontextlost", lost);
  return gl;
}

let able: boolean | undefined;
// without it effects, looks and green screens draw nothing
export function canShade() {
  if (able === undefined) {
    const gl = new OffscreenCanvas(1, 1).getContext("webgl2");
    able = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return able;
}

export function programOf(gl: Gl, fragment: string): Program | null {
  const use = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const s = gl.createShader(kind)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(use, s);
  }
  gl.bindAttribLocation(use, 0, "p");
  gl.linkProgram(use);
  if (!gl.getProgramParameter(use, gl.LINK_STATUS)) return null;
  const at: Program["at"] = {};
  for (const [, list] of fragment.matchAll(/uniform \w+ ([\w, ]+);/g))
    for (const n of list!.split(", ")) at[n] = gl.getUniformLocation(use, n);
  return { use, at };
}

// puts a picture where the next draw reads it, and makes the canvas big enough for the answer
export function put(gl: Gl, picture: OffscreenCanvas) {
  const { width: w, height: h } = picture;
  const canvas = gl.canvas as OffscreenCanvas;
  // it only ever grows, since a new size for every clip of a frame is slow
  if (canvas.width < w) canvas.width = w;
  if (canvas.height < h) canvas.height = h;
  gl.viewport(0, canvas.height - h, w, h);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  return canvas;
}

// `soft` also makes the smaller copies that wide blurs read from
export function draw(gl: Gl, soft: boolean) {
  if (soft) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    soft ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR,
  );
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
