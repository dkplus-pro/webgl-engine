export type WebGLContext = WebGLRenderingContext | WebGL2RenderingContext;
export type WebGLContextType = "webgl2" | "webgl" | "experimental-webgl";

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
  readonly status: "running" | "disposed";
  readonly frameCount: number;
  dispose(): void;
}

const DEFAULT_CLEAR_COLOR: ColorRGBA = { r: 0.04, g: 0.07, b: 0.12, a: 1 };
const DEFAULT_TRIANGLE_VERTICES = new Float32Array([
  0, 0.72, 1, 0.35, 0.25, -0.72, -0.58, 0.2, 0.75, 1, 0.72, -0.58, 0.45, 1,
  0.45,
]);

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

export class WebGLEngineError extends Error {
  constructor(
    message: string,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = "WebGLEngineError";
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

  constructor(options: RendererOptions) {
    this.canvas = options.canvas;
    this.clearColor = options.clearColor ?? DEFAULT_CLEAR_COLOR;
    const context = getWebGLContext(
      options.canvas,
      options.preferWebGL2 ?? true,
    );

    if (!context) {
      throw new WebGLEngineError(
        "WebGL is not supported by this browser or canvas.",
      );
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
      Math.floor(
        (this.canvas.clientWidth || this.canvas.width || 1) * devicePixelRatio,
      ),
    );
    const height = Math.max(
      1,
      Math.floor(
        (this.canvas.clientHeight || this.canvas.height || 1) *
          devicePixelRatio,
      ),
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
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(
      this.clearColor.r,
      this.clearColor.g,
      this.clearColor.b,
      this.clearColor.a,
    );
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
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
      throw new WebGLEngineError("WebGL renderer has already been disposed.");
    }
  }
}

export function detectWebGLSupport(
  canvas: HTMLCanvasElement,
  preferWebGL2 = true,
): WebGLSupportStatus {
  try {
    const context = getWebGLContext(canvas, preferWebGL2);
    if (!context) {
      return {
        supported: false,
        error: "WebGL context creation returned null.",
      };
    }

    return { supported: true, contextType: context.type };
  } catch (error) {
    return { supported: false, error: toError(error).message };
  }
}

export function createRenderer(options: RendererOptions): WebGLRenderer {
  return new WebGLRenderer(options);
}

export function createShaderProgram(
  gl: WebGLContext,
  source: ShaderProgramSource,
): WebGLProgram {
  const vertexShader = compileShader(
    gl,
    gl.VERTEX_SHADER,
    source.vertexSource,
    source.label ?? "program",
  );
  const fragmentShader = compileShader(
    gl,
    gl.FRAGMENT_SHADER,
    source.fragmentSource,
    source.label ?? "program",
  );
  const program = gl.createProgram();

  if (!program) {
    throw new WebGLEngineError(
      `Unable to allocate WebGL program for ${source.label ?? "program"}.`,
    );
  }

  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program) || "Unknown program link error.";
    gl.deleteProgram(program);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    throw new WebGLEngineError(
      `Failed to link shader program ${source.label ?? "program"}: ${info}`,
    );
  }

  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);
  return program;
}

export function createArrayBuffer(
  gl: WebGLContext,
  data: Float32Array,
  usage = gl.STATIC_DRAW,
): BufferHandle {
  const buffer = gl.createBuffer();

  if (!buffer) {
    throw new WebGLEngineError("Unable to allocate WebGL buffer.");
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, usage);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);

  let disposed = false;
  return {
    buffer,
    target: gl.ARRAY_BUFFER,
    usage,
    length: data.length,
    dispose() {
      if (!disposed) {
        disposed = true;
        gl.deleteBuffer(buffer);
      }
    },
  };
}

export function createColoredTrianglePrimitive(
  renderer: WebGLRenderer,
  vertices = DEFAULT_TRIANGLE_VERTICES,
): DrawPrimitive {
  const { gl } = renderer;
  const program = createShaderProgram(gl, {
    vertexSource: DEFAULT_VERTEX_SHADER,
    fragmentSource: DEFAULT_FRAGMENT_SHADER,
    label: "colored triangle",
  });
  const vertexBuffer = createArrayBuffer(gl, vertices);
  const positionLocation = gl.getAttribLocation(program, "a_position");
  const colorLocation = gl.getAttribLocation(program, "a_color");

  if (positionLocation < 0 || colorLocation < 0) {
    vertexBuffer.dispose();
    gl.deleteProgram(program);
    throw new WebGLEngineError(
      "Colored triangle shader attributes are unavailable.",
    );
  }

  let disposed = false;
  return {
    draw() {
      if (disposed) {
        throw new WebGLEngineError("Cannot draw a disposed primitive.");
      }

      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer.buffer);
      gl.enableVertexAttribArray(positionLocation);
      gl.vertexAttribPointer(
        positionLocation,
        2,
        gl.FLOAT,
        false,
        5 * Float32Array.BYTES_PER_ELEMENT,
        0,
      );
      gl.enableVertexAttribArray(colorLocation);
      gl.vertexAttribPointer(
        colorLocation,
        3,
        gl.FLOAT,
        false,
        5 * Float32Array.BYTES_PER_ELEMENT,
        2 * Float32Array.BYTES_PER_ELEMENT,
      );
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
    },
    dispose() {
      if (!disposed) {
        disposed = true;
        vertexBuffer.dispose();
        gl.deleteProgram(program);
      }
    },
  };
}

export function createRenderBootstrap(
  options: RenderBootstrapOptions,
): RenderBootstrapController {
  const renderer = createRenderer(options);
  const primitive = createColoredTrianglePrimitive(renderer);
  let disposed = false;
  let frameHandle: number | undefined;

  const scheduleFrame = (callback: FrameRequestCallback): number => {
    if (typeof globalThis.requestAnimationFrame === "function") {
      return globalThis.requestAnimationFrame(callback);
    }

    return globalThis.setTimeout(
      () => callback(Date.now()),
      16,
    ) as unknown as number;
  };

  const cancelFrame = (handle: number): void => {
    if (typeof globalThis.cancelAnimationFrame === "function") {
      globalThis.cancelAnimationFrame(handle);
      return;
    }

    globalThis.clearTimeout(handle);
  };

  const dispose = (): void => {
    if (disposed) {
      return;
    }

    disposed = true;
    if (frameHandle !== undefined) {
      cancelFrame(frameHandle);
      frameHandle = undefined;
    }
    primitive.dispose();
    renderer.dispose();
  };

  const frame: FrameRequestCallback = (time) => {
    if (disposed) {
      return;
    }

    try {
      renderer.resizeToDisplaySize();
      renderer.clear();
      renderer.draw(primitive);
      options.onFrame?.({
        frameCount: renderer.frameCount,
        contextType: renderer.contextType,
        time,
      });
      frameHandle = scheduleFrame(frame);
    } catch (error) {
      const normalized = toError(error);
      options.onError?.(normalized);
      dispose();
    }
  };

  frameHandle = scheduleFrame(frame);

  return {
    renderer,
    contextType: renderer.contextType,
    get status() {
      return disposed ? "disposed" : "running";
    },
    get frameCount() {
      return renderer.frameCount;
    },
    dispose,
  };
}

function compileShader(
  gl: WebGLContext,
  type: number,
  source: string,
  label: string,
): WebGLShader {
  const shader = gl.createShader(type);

  if (!shader) {
    throw new WebGLEngineError(
      `Unable to allocate ${shaderTypeName(gl, type)} shader for ${label}.`,
    );
  }

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) || "Unknown shader compile error.";
    gl.deleteShader(shader);
    throw new WebGLEngineError(
      `Failed to compile ${shaderTypeName(gl, type)} shader for ${label}: ${info}`,
    );
  }

  return shader;
}

function shaderTypeName(
  gl: WebGLContext,
  type: number,
): "vertex" | "fragment" | "unknown" {
  if (type === gl.VERTEX_SHADER) {
    return "vertex";
  }
  if (type === gl.FRAGMENT_SHADER) {
    return "fragment";
  }
  return "unknown";
}

function getWebGLContext(
  canvas: HTMLCanvasElement,
  preferWebGL2: boolean,
): { gl: WebGLContext; type: WebGLContextType } | undefined {
  const candidates: readonly WebGLContextType[] = preferWebGL2
    ? ["webgl2", "webgl", "experimental-webgl"]
    : ["webgl", "webgl2", "experimental-webgl"];

  for (const type of candidates) {
    const context = canvas.getContext(type, { antialias: true, alpha: false });
    if (context) {
      return { gl: context as WebGLContext, type };
    }
  }

  return undefined;
}

function toError(error: unknown): Error {
  if (error instanceof Error) {
    return error;
  }

  return new Error(String(error));
}
