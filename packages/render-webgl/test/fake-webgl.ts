export interface FakeWebGLContextOptions {
  readonly shaderCompileOk?: boolean;
  readonly vertexShaderCompileOk?: boolean;
  readonly fragmentShaderCompileOk?: boolean;
  readonly programLinkOk?: boolean;
  readonly shaderInfoLog?: string;
  readonly programInfoLog?: string;
}

export interface FakeCanvasOptions {
  readonly context: FakeWebGLContext | null;
  readonly supportedContext?: string;
  readonly throwOnGetContext?: Error;
}

type FakeShader = WebGLShader & { readonly type: number };

export class FakeWebGLContext {
  readonly DEPTH_TEST = 0x0b71;
  readonly COLOR_BUFFER_BIT = 0x4000;
  readonly DEPTH_BUFFER_BIT = 0x0100;
  readonly VERTEX_SHADER = 0x8b31;
  readonly FRAGMENT_SHADER = 0x8b30;
  readonly COMPILE_STATUS = 0x8b81;
  readonly LINK_STATUS = 0x8b82;
  readonly ARRAY_BUFFER = 0x8892;
  readonly STATIC_DRAW = 0x88e4;
  readonly FLOAT = 0x1406;
  readonly TRIANGLES = 0x0004;

  readonly calls: string[] = [];
  readonly bufferDataCalls: Array<{
    readonly target: number;
    readonly data: Float32Array;
    readonly usage: number;
  }> = [];
  readonly drawArraysCalls: Array<{
    readonly mode: number;
    readonly first: number;
    readonly count: number;
  }> = [];
  readonly clearColorCalls: Array<{
    readonly r: number;
    readonly g: number;
    readonly b: number;
    readonly a: number;
  }> = [];
  readonly vertexAttribPointerCalls: Array<{
    readonly index: number;
    readonly size: number;
    readonly type: number;
    readonly normalized: boolean;
    readonly stride: number;
    readonly offset: number;
  }> = [];

  private readonly options: Required<FakeWebGLContextOptions>;

  constructor(options: FakeWebGLContextOptions = {}) {
    const shaderCompileOk = options.shaderCompileOk ?? true;
    this.options = {
      shaderCompileOk,
      vertexShaderCompileOk: options.vertexShaderCompileOk ?? shaderCompileOk,
      fragmentShaderCompileOk:
        options.fragmentShaderCompileOk ?? shaderCompileOk,
      programLinkOk: options.programLinkOk ?? true,
      shaderInfoLog: options.shaderInfoLog ?? "shader failed",
      programInfoLog: options.programInfoLog ?? "link failed",
    };
  }

  enable(): void {
    this.calls.push("enable");
  }

  viewport(): void {
    this.calls.push("viewport");
  }

  clearColor(r: number, g: number, b: number, a: number): void {
    this.calls.push("clearColor");
    this.clearColorCalls.push({ r, g, b, a });
  }

  clear(): void {
    this.calls.push("clear");
  }

  createShader(type: number): WebGLShader {
    this.calls.push("createShader");
    return { type } as FakeShader;
  }

  shaderSource(): void {
    this.calls.push("shaderSource");
  }

  compileShader(): void {
    this.calls.push("compileShader");
  }

  getShaderParameter(shader: WebGLShader): boolean {
    const fakeShader = shader as FakeShader;
    if (fakeShader.type === this.VERTEX_SHADER) {
      return this.options.vertexShaderCompileOk;
    }
    if (fakeShader.type === this.FRAGMENT_SHADER) {
      return this.options.fragmentShaderCompileOk;
    }
    return this.options.shaderCompileOk;
  }

  getShaderInfoLog(): string {
    return this.options.shaderInfoLog;
  }

  deleteShader(): void {
    this.calls.push("deleteShader");
  }

  createProgram(): WebGLProgram {
    this.calls.push("createProgram");
    return {} as WebGLProgram;
  }

  attachShader(): void {
    this.calls.push("attachShader");
  }

  linkProgram(): void {
    this.calls.push("linkProgram");
  }

  getProgramParameter(): boolean {
    return this.options.programLinkOk;
  }

  getProgramInfoLog(): string {
    return this.options.programInfoLog;
  }

  deleteProgram(): void {
    this.calls.push("deleteProgram");
  }

  createBuffer(): WebGLBuffer {
    this.calls.push("createBuffer");
    return {} as WebGLBuffer;
  }

  bindBuffer(): void {
    this.calls.push("bindBuffer");
  }

  bufferData(target: number, data: Float32Array, usage: number): void {
    this.calls.push("bufferData");
    this.bufferDataCalls.push({ target, data, usage });
  }

  deleteBuffer(): void {
    this.calls.push("deleteBuffer");
  }

  getAttribLocation(_program: WebGLProgram, name: string): number {
    return name === "a_position" ? 0 : 1;
  }

  useProgram(): void {
    this.calls.push("useProgram");
  }

  enableVertexAttribArray(): void {
    this.calls.push("enableVertexAttribArray");
  }

  vertexAttribPointer(
    index: number,
    size: number,
    type: number,
    normalized: boolean,
    stride: number,
    offset: number,
  ): void {
    this.calls.push("vertexAttribPointer");
    this.vertexAttribPointerCalls.push({
      index,
      size,
      type,
      normalized,
      stride,
      offset,
    });
  }

  drawArrays(mode: number, first: number, count: number): void {
    this.calls.push("drawArrays");
    this.drawArraysCalls.push({ mode, first, count });
  }
}

export function createFakeCanvas(
  options: FakeCanvasOptions,
): HTMLCanvasElement {
  const supportedContext = options.supportedContext ?? "webgl2";
  return {
    width: 320,
    height: 180,
    clientWidth: 320,
    clientHeight: 180,
    getContext(contextType: string) {
      if (options.throwOnGetContext) {
        throw options.throwOnGetContext;
      }
      return contextType === supportedContext ? options.context : null;
    },
  } as HTMLCanvasElement;
}
