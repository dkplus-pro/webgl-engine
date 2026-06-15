export type Color = readonly [
  red: number,
  green: number,
  blue: number,
  alpha: number,
];

export interface ColorRGBA {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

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

const DEFAULT_CLEAR_COLOR: Color = [0.05, 0.07, 0.12, 1];
const TRIANGLE_VERTICES = new Float32Array([
  0, 0.65, 1, 0.25, 0.25, -0.65, -0.55, 0.25, 1, 0.45, 0.65, -0.55, 0.25, 0.45,
  1,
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
`,
};

export class WebGLEngineError extends Error {
  constructor(message: string, readonly cause?: unknown) {
    super(message);
    this.name = 'WebGLEngineError';
  }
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
    const context = getWebGLContext(options.canvas, options.preferWebGL2 ?? true);

  constructor(
    canvas: HTMLCanvasElement,
    gl: WebGLRenderingContext | WebGL2RenderingContext,
    version: "webgl2" | "webgl1",
  ) {
    this.canvas = canvas;
    this.gl = gl;
    this.capabilities = readCapabilities(gl, version);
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
    this.#assertActive();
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
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(this.clearColor.r, this.clearColor.g, this.clearColor.b, this.clearColor.a);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }

  createProgram(sources: ShaderSources): WebGLProgram {
    this.#assertActive();
    const vertexShader = compileShader(
      this.gl,
      this.gl.VERTEX_SHADER,
      sources.vertex,
      "vertex",
    );
    const fragmentShader = compileShader(
      this.gl,
      this.gl.FRAGMENT_SHADER,
      sources.fragment,
      "fragment",
    );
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
      const log =
        this.gl.getProgramInfoLog(program) || "No linker log was provided.";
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
      const location = this.gl.getAttribLocation(
        options.program,
        attribute.name,
      );
      if (location < 0) {
        throw new Error(
          `WebGL attribute '${attribute.name}' was not found in the linked program.`,
        );
      }
      this.gl.enableVertexAttribArray(location);
      this.gl.vertexAttribPointer(
        location,
        attribute.size,
        this.gl.FLOAT,
        false,
        attribute.stride ?? 0,
        attribute.offset ?? 0,
      );
    }

    this.gl.drawArrays(
      options.mode ?? this.gl.TRIANGLES,
      0,
      options.vertexCount,
    );
    this.#stats.drawCalls += 1;
  }

  drawTriangle(): void {
    this.#assertActive();
    this.resizeToDisplaySize();
    this.clear();
    this.#triangle ??= {
      program: this.createProgram(TRIANGLE_SHADERS),
      vertexBuffer: this.createVertexBuffer(TRIANGLE_VERTICES),
    };
    this.drawArrays({
      program: this.#triangle.program,
      vertexBuffer: this.#triangle.vertexBuffer,
      vertexCount: 3,
      attributes: [
        { name: "a_position", size: 2, stride: 20, offset: 0 },
        { name: "a_color", size: 3, stride: 20, offset: 8 },
      ],
    });
    this.#stats.frame += 1;
  }

  dispose(): void {
    this.disposed = true;
  }

  private assertActive(): void {
    if (this.disposed) {
      throw new WebGLEngineError('WebGL renderer has already been disposed.');
    }
  }
}

export function detectWebGLSupport(
  canvas: HTMLCanvasElement,
  preferWebGL2 = true,
): WebGLSupportResult {
  const { gl, version, error } = getWebGLContext(canvas, preferWebGL2);
  return {
    supported: gl !== null,
    version,
    error,
  };
}

export function createWebGLRenderer(options: RendererOptions): WebGLRenderer {
  const { gl, version, error } = getWebGLContext(
    options.canvas,
    options.preferWebGL2 ?? true,
    options.attributes,
  );
  if (!gl || !version) {
    throw new Error(error ?? "This browser does not expose a WebGL context.");
  }

  let disposed = false;
  return {
    draw() {
      if (disposed) {
        throw new WebGLEngineError('Cannot draw a disposed primitive.');
      }

      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer.buffer);
      gl.enableVertexAttribArray(positionLocation);
      gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 5 * Float32Array.BYTES_PER_ELEMENT, 0);
      gl.enableVertexAttribArray(colorLocation);
      gl.vertexAttribPointer(
        colorLocation,
        3,
        gl.FLOAT,
        false,
        5 * Float32Array.BYTES_PER_ELEMENT,
        2 * Float32Array.BYTES_PER_ELEMENT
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
    }
  };
}

export function startTriangleRenderLoop(
  canvas: HTMLCanvasElement,
  callbacks: TriangleLoopCallbacks = {},
): TriangleLoopHandle {
  const renderer = createWebGLRenderer({ canvas });
  let animationFrame = 0;
  let disposed = false;
  let frameHandle: number | undefined;

  const scheduleFrame = (callback: FrameRequestCallback): number => {
    if (typeof globalThis.requestAnimationFrame === 'function') {
      return globalThis.requestAnimationFrame(callback);
    }

    return globalThis.setTimeout(() => callback(Date.now()), 16) as unknown as number;
  };

  const cancelFrame = (handle: number): void => {
    if (typeof globalThis.cancelAnimationFrame === 'function') {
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
      options.onFrame?.({ frameCount: renderer.frameCount, contextType: renderer.contextType, time });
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
    dispose() {
      if (disposed) {
        return;
      }
      disposed = true;
      cancelAnimationFrame(animationFrame);
      renderer.dispose();
    },
  };
}

function getWebGLContext(
  canvas: HTMLCanvasElement,
  preferWebGL2 = true,
  attributes?: WebGLContextAttributes,
): {
  gl: WebGLRenderingContext | WebGL2RenderingContext | null;
  version: "webgl2" | "webgl1" | null;
  error: string | null;
} {
  try {
    if (preferWebGL2) {
      const webgl2 = canvas.getContext(
        "webgl2",
        attributes,
      ) as WebGL2RenderingContext | null;
      if (webgl2) {
        return { gl: webgl2, version: "webgl2", error: null };
      }
    }

    const webgl1 = canvas.getContext(
      "webgl",
      attributes,
    ) as WebGLRenderingContext | null;
    if (webgl1) {
      return { gl: webgl1, version: "webgl1", error: null };
    }

    const experimental = canvas.getContext(
      "experimental-webgl",
      attributes,
    ) as WebGLRenderingContext | null;
    if (experimental) {
      return { gl: experimental, version: "webgl1", error: null };
    }
  } catch (error) {
    return {
      gl: null,
      version: null,
      error: `WebGL context creation failed: ${toError(error).message}`,
    };
  }

  return {
    gl: null,
    version: null,
    error: "WebGL is not supported by this browser or GPU.",
  };
}

function readCapabilities(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  version: "webgl2" | "webgl1",
): WebGLCapabilities {
  return {
    version,
    maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE) as number,
    maxVertexAttribs: gl.getParameter(gl.MAX_VERTEX_ATTRIBS) as number,
    renderer: gl.getParameter(gl.RENDERER) as string | null,
    vendor: gl.getParameter(gl.VENDOR) as string | null,
  };
}

function compileShader(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  type: number,
  source: string,
  label: "vertex" | "fragment",
): WebGLShader {
  const shader = gl.createShader(type);

  if (!shader) {
    throw new WebGLEngineError(`Unable to allocate ${shaderTypeName(gl, type)} shader for ${label}.`);
  }

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) || 'Unknown shader compile error.';
    gl.deleteShader(shader);
    throw new WebGLEngineError(`Failed to compile ${shaderTypeName(gl, type)} shader for ${label}: ${info}`);
  }

  return shader;
}

function shaderTypeName(gl: WebGLContext, type: number): 'vertex' | 'fragment' | 'unknown' {
  if (type === gl.VERTEX_SHADER) {
    return 'vertex';
  }
  if (type === gl.FRAGMENT_SHADER) {
    return 'fragment';
  }
  return 'unknown';
}

function getWebGLContext(
  canvas: HTMLCanvasElement,
  preferWebGL2: boolean
): { gl: WebGLContext; type: WebGLContextType } | undefined {
  const candidates: readonly WebGLContextType[] = preferWebGL2
    ? ['webgl2', 'webgl', 'experimental-webgl']
    : ['webgl', 'webgl2', 'experimental-webgl'];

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
