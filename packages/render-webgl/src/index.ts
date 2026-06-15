export type Color = readonly [red: number, green: number, blue: number, alpha: number];

export interface WebGLCapabilities {
  readonly version: "webgl2" | "webgl1";
  readonly maxTextureSize: number;
  readonly maxVertexAttribs: number;
  readonly renderer: string | null;
  readonly vendor: string | null;
}

export interface WebGLSupportResult {
  readonly supported: boolean;
  readonly version: "webgl2" | "webgl1" | null;
  readonly error: string | null;
}

export interface RendererOptions {
  readonly canvas: HTMLCanvasElement;
  readonly preferWebGL2?: boolean;
  readonly attributes?: WebGLContextAttributes;
}

export interface ShaderSources {
  readonly vertex: string;
  readonly fragment: string;
}

export interface VertexAttributeLayout {
  readonly name: string;
  readonly size: 1 | 2 | 3 | 4;
  readonly stride?: number;
  readonly offset?: number;
}

export interface DrawArraysOptions {
  readonly program: WebGLProgram;
  readonly vertexBuffer: WebGLBuffer;
  readonly attributes: readonly VertexAttributeLayout[];
  readonly vertexCount: number;
  readonly mode?: number;
}

export interface RenderStats {
  readonly frame: number;
  readonly drawCalls: number;
}

export interface WebGLRenderer {
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGLRenderingContext | WebGL2RenderingContext;
  readonly capabilities: WebGLCapabilities;
  readonly stats: RenderStats;
  resizeToDisplaySize(devicePixelRatio?: number): boolean;
  clear(color?: Color): void;
  createProgram(sources: ShaderSources): WebGLProgram;
  createVertexBuffer(data: Float32Array): WebGLBuffer;
  drawArrays(options: DrawArraysOptions): void;
  drawTriangle(): void;
  dispose(): void;
}

export interface TriangleLoopCallbacks {
  readonly onFrame?: (stats: RenderStats) => void;
  readonly onError?: (error: Error) => void;
}

export interface TriangleLoopHandle {
  readonly renderer: WebGLRenderer;
  dispose(): void;
}

const DEFAULT_CLEAR_COLOR: Color = [0.05, 0.07, 0.12, 1];
const TRIANGLE_VERTICES = new Float32Array([
  0, 0.65, 1, 0.25, 0.25,
  -0.65, -0.55, 0.25, 1, 0.45,
  0.65, -0.55, 0.25, 0.45, 1
]);

const TRIANGLE_SHADERS: ShaderSources = {
  vertex: `
attribute vec2 a_position;
attribute vec3 a_color;
varying vec3 v_color;

void main() {
  v_color = a_color;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`,
  fragment: `
precision mediump float;
varying vec3 v_color;

void main() {
  gl_FragColor = vec4(v_color, 1.0);
}
`
};

class WebGLRendererImpl implements WebGLRenderer {
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGLRenderingContext | WebGL2RenderingContext;
  readonly capabilities: WebGLCapabilities;

  #stats: { frame: number; drawCalls: number } = { frame: 0, drawCalls: 0 };
  #resources: {
    programs: WebGLProgram[];
    buffers: WebGLBuffer[];
  } = { programs: [], buffers: [] };
  #triangle: { program: WebGLProgram; vertexBuffer: WebGLBuffer } | null = null;
  #disposed = false;

  constructor(canvas: HTMLCanvasElement, gl: WebGLRenderingContext | WebGL2RenderingContext, version: "webgl2" | "webgl1") {
    this.canvas = canvas;
    this.gl = gl;
    this.capabilities = readCapabilities(gl, version);
  }

  get stats(): RenderStats {
    return { frame: this.#stats.frame, drawCalls: this.#stats.drawCalls };
  }

  resizeToDisplaySize(devicePixelRatio = globalThis.devicePixelRatio || 1): boolean {
    this.#assertActive();
    const width = Math.max(1, Math.floor(this.canvas.clientWidth * devicePixelRatio));
    const height = Math.max(1, Math.floor(this.canvas.clientHeight * devicePixelRatio));
    if (this.canvas.width === width && this.canvas.height === height) {
      return false;
    }
    this.canvas.width = width;
    this.canvas.height = height;
    this.gl.viewport(0, 0, width, height);
    return true;
  }

  clear(color: Color = DEFAULT_CLEAR_COLOR): void {
    this.#assertActive();
    const [red, green, blue, alpha] = color;
    this.gl.clearColor(red, green, blue, alpha);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT);
  }

  createProgram(sources: ShaderSources): WebGLProgram {
    this.#assertActive();
    const vertexShader = compileShader(this.gl, this.gl.VERTEX_SHADER, sources.vertex, "vertex");
    const fragmentShader = compileShader(this.gl, this.gl.FRAGMENT_SHADER, sources.fragment, "fragment");
    const program = this.gl.createProgram();
    if (!program) {
      throw new Error("Unable to allocate WebGL program.");
    }

    this.gl.attachShader(program, vertexShader);
    this.gl.attachShader(program, fragmentShader);
    this.gl.linkProgram(program);
    this.gl.deleteShader(vertexShader);
    this.gl.deleteShader(fragmentShader);

    if (!this.gl.getProgramParameter(program, this.gl.LINK_STATUS)) {
      const log = this.gl.getProgramInfoLog(program) || "No linker log was provided.";
      this.gl.deleteProgram(program);
      throw new Error(`WebGL program link failed: ${log}`);
    }

    this.#resources.programs.push(program);
    return program;
  }

  createVertexBuffer(data: Float32Array): WebGLBuffer {
    this.#assertActive();
    if (data.length === 0) {
      throw new Error("Vertex buffer data must not be empty.");
    }
    const buffer = this.gl.createBuffer();
    if (!buffer) {
      throw new Error("Unable to allocate WebGL vertex buffer.");
    }
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, buffer);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, data, this.gl.STATIC_DRAW);
    this.#resources.buffers.push(buffer);
    return buffer;
  }

  drawArrays(options: DrawArraysOptions): void {
    this.#assertActive();
    if (options.vertexCount <= 0) {
      throw new Error("drawArrays vertexCount must be greater than zero.");
    }

    this.gl.useProgram(options.program);
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, options.vertexBuffer);

    for (const attribute of options.attributes) {
      const location = this.gl.getAttribLocation(options.program, attribute.name);
      if (location < 0) {
        throw new Error(`WebGL attribute '${attribute.name}' was not found in the linked program.`);
      }
      this.gl.enableVertexAttribArray(location);
      this.gl.vertexAttribPointer(
        location,
        attribute.size,
        this.gl.FLOAT,
        false,
        attribute.stride ?? 0,
        attribute.offset ?? 0
      );
    }

    this.gl.drawArrays(options.mode ?? this.gl.TRIANGLES, 0, options.vertexCount);
    this.#stats.drawCalls += 1;
  }

  drawTriangle(): void {
    this.#assertActive();
    this.resizeToDisplaySize();
    this.clear();
    this.#triangle ??= {
      program: this.createProgram(TRIANGLE_SHADERS),
      vertexBuffer: this.createVertexBuffer(TRIANGLE_VERTICES)
    };
    this.drawArrays({
      program: this.#triangle.program,
      vertexBuffer: this.#triangle.vertexBuffer,
      vertexCount: 3,
      attributes: [
        { name: "a_position", size: 2, stride: 20, offset: 0 },
        { name: "a_color", size: 3, stride: 20, offset: 8 }
      ]
    });
    this.#stats.frame += 1;
  }

  dispose(): void {
    if (this.#disposed) {
      return;
    }
    for (const buffer of this.#resources.buffers.splice(0)) {
      this.gl.deleteBuffer(buffer);
    }
    for (const program of this.#resources.programs.splice(0)) {
      this.gl.deleteProgram(program);
    }
    this.#triangle = null;
    this.#disposed = true;
  }

  #assertActive(): void {
    if (this.#disposed) {
      throw new Error("WebGL renderer has been disposed.");
    }
  }
}

export function detectWebGLSupport(canvas: HTMLCanvasElement, preferWebGL2 = true): WebGLSupportResult {
  const { gl, version, error } = getWebGLContext(canvas, preferWebGL2);
  return {
    supported: gl !== null,
    version,
    error
  };
}

export function createWebGLRenderer(options: RendererOptions): WebGLRenderer {
  const { gl, version, error } = getWebGLContext(options.canvas, options.preferWebGL2 ?? true, options.attributes);
  if (!gl || !version) {
    throw new Error(error ?? "This browser does not expose a WebGL context.");
  }
  gl.enable(gl.DEPTH_TEST);
  return new WebGLRendererImpl(options.canvas, gl, version);
}

export function startTriangleRenderLoop(canvas: HTMLCanvasElement, callbacks: TriangleLoopCallbacks = {}): TriangleLoopHandle {
  const renderer = createWebGLRenderer({ canvas });
  let animationFrame = 0;
  let disposed = false;

  const render = () => {
    if (disposed) {
      return;
    }
    try {
      renderer.drawTriangle();
      callbacks.onFrame?.(renderer.stats);
      animationFrame = requestAnimationFrame(render);
    } catch (error) {
      callbacks.onError?.(toError(error));
    }
  };

  animationFrame = requestAnimationFrame(render);

  return {
    renderer,
    dispose() {
      if (disposed) {
        return;
      }
      disposed = true;
      cancelAnimationFrame(animationFrame);
      renderer.dispose();
    }
  };
}

function getWebGLContext(
  canvas: HTMLCanvasElement,
  preferWebGL2 = true,
  attributes?: WebGLContextAttributes
): { gl: WebGLRenderingContext | WebGL2RenderingContext | null; version: "webgl2" | "webgl1" | null; error: string | null } {
  try {
    if (preferWebGL2) {
      const webgl2 = canvas.getContext("webgl2", attributes) as WebGL2RenderingContext | null;
      if (webgl2) {
        return { gl: webgl2, version: "webgl2", error: null };
      }
    }

    const webgl1 = canvas.getContext("webgl", attributes) as WebGLRenderingContext | null;
    if (webgl1) {
      return { gl: webgl1, version: "webgl1", error: null };
    }

    const experimental = canvas.getContext("experimental-webgl", attributes) as WebGLRenderingContext | null;
    if (experimental) {
      return { gl: experimental, version: "webgl1", error: null };
    }
  } catch (error) {
    return { gl: null, version: null, error: `WebGL context creation failed: ${toError(error).message}` };
  }

  return { gl: null, version: null, error: "WebGL is not supported by this browser or GPU." };
}

function readCapabilities(gl: WebGLRenderingContext | WebGL2RenderingContext, version: "webgl2" | "webgl1"): WebGLCapabilities {
  return {
    version,
    maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE) as number,
    maxVertexAttribs: gl.getParameter(gl.MAX_VERTEX_ATTRIBS) as number,
    renderer: gl.getParameter(gl.RENDERER) as string | null,
    vendor: gl.getParameter(gl.VENDOR) as string | null
  };
}

function compileShader(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  type: number,
  source: string,
  label: "vertex" | "fragment"
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error(`Unable to allocate ${label} shader.`);
  }

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) || "No compiler log was provided.";
    gl.deleteShader(shader);
    throw new Error(`WebGL ${label} shader compile failed: ${log}`);
  }

  return shader;
}

function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}
