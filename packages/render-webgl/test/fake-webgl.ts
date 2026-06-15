export interface FakeWebGLContextOptions {
  readonly shaderCompileOk?: boolean;
  readonly programLinkOk?: boolean;
  readonly shaderInfoLog?: string;
  readonly programInfoLog?: string;
}

export interface FakeCanvasOptions {
  readonly context: FakeWebGLContext | null;
  readonly supportedContext?: string;
}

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
  private readonly options: Required<FakeWebGLContextOptions>;

  constructor(options: FakeWebGLContextOptions = {}) {
    this.options = {
      shaderCompileOk: options.shaderCompileOk ?? true,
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

  clearColor(): void {
    this.calls.push("clearColor");
  }

  clear(): void {
    this.calls.push("clear");
  }

  createShader(): WebGLShader {
    this.calls.push("createShader");
    return {} as WebGLShader;
  }

  shaderSource(): void {
    this.calls.push("shaderSource");
  }

  compileShader(): void {
    this.calls.push("compileShader");
  }

  getShaderParameter(): boolean {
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

  bufferData(): void {
    this.calls.push("bufferData");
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

  vertexAttribPointer(): void {
    this.calls.push("vertexAttribPointer");
  }

  drawArrays(): void {
    this.calls.push("drawArrays");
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
      return contextType === supportedContext ? options.context : null;
    },
  } as HTMLCanvasElement;
}
