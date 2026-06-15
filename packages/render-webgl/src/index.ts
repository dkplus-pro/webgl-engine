export type WebGLRendererContext =
  | WebGL2RenderingContext
  | WebGLRenderingContext;

export type WebGLContextKind = "webgl2" | "webgl";

export interface WebGLSupportStatus {
  readonly supported: boolean;
  readonly contextType?: WebGLContextType;
  readonly error?: string;
}

export interface RendererOptions {
  readonly canvas: HTMLCanvasElement;
  readonly preferWebGL2?: boolean;
  readonly clearColor?: ColorRGBA;
}

export interface ShaderProgramSource {
  readonly vertexSource: string;
  readonly fragmentSource: string;
  readonly label?: string;
}

export interface BufferHandle {
  readonly buffer: WebGLBuffer;
  readonly target: number;
  readonly usage: number;
  readonly length: number;
  dispose(): void;
}

export interface DrawPrimitive {
  draw(): void;
  dispose(): void;
}

export interface RenderFrameInfo {
  readonly frameCount: number;
  readonly contextType: WebGLContextType;
  readonly time: number;
}

export interface RenderBootstrapOptions extends RendererOptions {
  readonly onFrame?: (info: RenderFrameInfo) => void;
  readonly onError?: (error: Error) => void;
}

export interface RenderBootstrapController {
  readonly renderer: WebGLRenderer;
  readonly contextType: WebGLContextType;
  readonly status: 'running' | 'disposed';
  readonly frameCount: number;
  dispose(): void;
}

const DEFAULT_CONTEXT_ATTRIBUTES: WebGLContextAttributes = {
  alpha: true,
  antialias: true,
  depth: true,
  stencil: false,
  preserveDrawingBuffer: false,
};

const DEFAULT_VERTEX_SHADER = `
attribute vec2 a_position;
attribute vec3 a_color;
varying vec3 v_color;

void main() {
  v_color = a_color;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const DEFAULT_FRAGMENT_SHADER = `
precision mediump float;
varying vec3 v_color;

void main() {
  gl_FragColor = vec4(v_color, 1.0);
}
`;

const TRIANGLE_VERTICES = new Float32Array([
  0, 0.72, 1, 0.25, 0.25, -0.72, -0.58, 0.25, 1, 0.45, 0.72, -0.58, 0.35, 0.55,
  1,
]);

export function isWebGLSupported(
  canvasFactory?: () => HTMLCanvasElement,
): WebGLSupportStatus {
  try {
    const canvas = canvasFactory?.() ?? document.createElement("canvas");
    const result = createWebGLContext(canvas);
    return {
      supported: result.gl !== null,
      contextKind: result.contextKind,
      reason: result.error?.message,
    };
  } catch (error) {
    return {
      supported: false,
      contextKind: null,
      reason: error instanceof Error ? error.message : String(error),
    };
  }
}

export function createWebGLContext(
  canvas: HTMLCanvasElement,
  options: CreateContextOptions = {},
): WebGLContextResult {
  const attributes: WebGLContextAttributes = {
    ...DEFAULT_CONTEXT_ATTRIBUTES,
    alpha: options.alpha ?? DEFAULT_CONTEXT_ATTRIBUTES.alpha,
    antialias: options.antialias ?? DEFAULT_CONTEXT_ATTRIBUTES.antialias,
    depth: options.depth ?? DEFAULT_CONTEXT_ATTRIBUTES.depth,
    stencil: options.stencil ?? DEFAULT_CONTEXT_ATTRIBUTES.stencil,
    preserveDrawingBuffer:
      options.preserveDrawingBuffer ??
      DEFAULT_CONTEXT_ATTRIBUTES.preserveDrawingBuffer,
  };

  const preferWebGL2 = options.preferWebGL2 ?? true;
  const names: WebGLContextKind[] = preferWebGL2
    ? ["webgl2", "webgl"]
    : ["webgl", "webgl2"];

  for (const name of names) {
    const gl = canvas.getContext(
      name,
      attributes,
    ) as WebGLRendererContext | null;
    if (gl) {
      return { gl, contextKind: name };
    }
  }

  return {
    gl: null,
    contextKind: null,
    error: new Error(
      "WebGL is not supported by this browser or context creation was blocked.",
    ),
  };
}

export function compileShader(
  gl: WebGLRendererContext,
  type: number,
  source: string,
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error("Unable to allocate WebGL shader.");
  }

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log =
      gl.getShaderInfoLog(shader) ?? "No shader compiler log was provided.";
    gl.deleteShader(shader);
    throw new Error(`WebGL shader compile failed: ${log}`);
  }

  return shader;
}

export function createProgram(
  gl: WebGLRendererContext,
  vertexSource: string,
  fragmentSource: string,
): WebGLProgram {
  const vertexShader = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
  const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();

  if (!program) {
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    throw new Error("Unable to allocate WebGL program.");
  }

  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log =
      gl.getProgramInfoLog(program) ?? "No program linker log was provided.";
    gl.deleteProgram(program);
    throw new Error(`WebGL program link failed: ${log}`);
  }

  return program;
}

export function createVertexBuffer(
  gl: WebGLRendererContext,
  data: Float32Array,
  usage: number = gl.STATIC_DRAW,
): WebGLBuffer {
  const buffer = gl.createBuffer();
  if (!buffer) {
    throw new Error("Unable to allocate WebGL buffer.");
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, usage);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  return buffer;
}

export class WebGLRenderer {
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGLContext;
  readonly contextType: WebGLContextType;
  private disposed = false;
  private frames = 0;
  private clearColor: ColorRGBA;

  constructor(canvas: HTMLCanvasElement, options: RendererOptions = {}) {
    const context = createWebGLContext(canvas, options);
    if (!context.gl || !context.contextKind) {
      throw context.error ?? new Error("Unable to create WebGL context.");
    }

    this.gl = context.gl;
    this.contextKind = context.contextKind;
    this.clearColor = options.clearColor ?? [0.04, 0.055, 0.085, 1];
    this.program = createProgram(
      this.gl,
      TRIANGLE_VERTEX_SHADER,
      TRIANGLE_FRAGMENT_SHADER,
    );
    this.triangleBuffer = createVertexBuffer(this.gl, TRIANGLE_VERTICES);
  }

  get frameCount(): number {
    return this.frames;
  }

  get isDisposed(): boolean {
    return this.disposed;
  }

  setClearColor(color: ColorRGBA): void {
    this.assertActive();
    this.clearColor = color;
  }

  resizeToDisplaySize(
    devicePixelRatio = globalThis.devicePixelRatio || 1,
  ): boolean {
    this.assertActive();
    const width = Math.max(
      1,
      Math.floor(this.canvas.clientWidth * devicePixelRatio),
    );
    const height = Math.max(
      1,
      Math.floor(this.canvas.clientHeight * devicePixelRatio),
    );

    if (this.canvas.width === width && this.canvas.height === height) {
      return false;
    }

    this.canvas.width = width;
    this.canvas.height = height;
    return true;
  }

  clear(): void {
    this.assertActive();
    const { gl } = this;
    gl.useProgram(options.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, options.vertexBuffer);

    for (const attribute of options.geometry.attributes) {
      const location = gl.getAttribLocation(options.program, attribute.name);
      if (location < 0) {
        throw new Error(
          `WebGL attribute '${attribute.name}' was not found in the program.`,
        );
      }
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(
        location,
        attribute.size,
        gl.FLOAT,
        false,
        attribute.stride,
        attribute.offset,
      );
    }

    gl.drawArrays(
      options.geometry.drawMode ?? gl.TRIANGLES,
      0,
      options.geometry.vertexCount,
    );
    this.stats.drawCalls += 1;
  }

  draw(primitive: DrawPrimitive): void {
    this.assertActive();
    this.resizeToDisplaySize();
    this.clear();
    this.drawPrimitive({
      program: this.program,
      vertexBuffer: this.triangleBuffer,
      geometry: {
        vertices: TRIANGLE_VERTICES,
        vertexCount: 3,
        attributes: [
          {
            name: "a_position",
            size: 2,
            stride: 5 * Float32Array.BYTES_PER_ELEMENT,
            offset: 0,
          },
          {
            name: "a_color",
            size: 3,
            stride: 5 * Float32Array.BYTES_PER_ELEMENT,
            offset: 2 * Float32Array.BYTES_PER_ELEMENT,
          },
        ],
      },
    });
    this.stats.frame += 1;
    return this.getStats();
  }

  dispose(): void {
    this.disposed = true;
  }

  private assertActive(): void {
    if (this.disposed) {
      throw new Error("WebGLRenderer has been disposed.");
    }
  }
}

export function createRenderer(
  canvas: HTMLCanvasElement,
  options?: RendererOptions,
): WebGLRenderer {
  return new WebGLRenderer(canvas, options);
}
