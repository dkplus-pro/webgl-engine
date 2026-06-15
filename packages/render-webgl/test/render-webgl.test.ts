import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  WebGLEngineError,
  createColoredTrianglePrimitive,
  createRenderBootstrap,
  createRenderer,
  createShaderProgram,
  detectWebGLSupport
} from '../src/index';
import { FakeWebGLContext, createFakeCanvas } from './fake-webgl';

const originalRequestAnimationFrame = globalThis.requestAnimationFrame;
const originalCancelAnimationFrame = globalThis.cancelAnimationFrame;

  constructor(
    private readonly context: FakeGL | null,
    private readonly throwOnGetContext = false,
  ) {}

  getContext(name: string): FakeGL | null {
    if (this.throwOnGetContext) {
      throw new Error("blocked by browser policy");
    }
    return name === "webgl2" ||
      name === "webgl" ||
      name === "experimental-webgl"
      ? this.context
      : null;
  }
}

type Shader = { type: number; source: string; compiled: boolean };
type Program = { linked: boolean };
type BufferObject = { id: number };

class FakeGL {
  readonly VERTEX_SHADER = 0x8b31;
  readonly FRAGMENT_SHADER = 0x8b30;
  readonly COMPILE_STATUS = 0x8b81;
  readonly LINK_STATUS = 0x8b82;
  readonly ARRAY_BUFFER = 0x8892;
  readonly STATIC_DRAW = 0x88e4;
  readonly COLOR_BUFFER_BIT = 0x4000;
  readonly DEPTH_BUFFER_BIT = 0x0100;
  readonly DEPTH_TEST = 0x0b71;
  readonly MAX_TEXTURE_SIZE = 0x0d33;
  readonly MAX_VERTEX_ATTRIBS = 0x8869;
  readonly RENDERER = 0x1f01;
  readonly VENDOR = 0x1f00;
  readonly FLOAT = 0x1406;
  readonly TRIANGLES = 0x0004;

  readonly clearColor = vi.fn();
  readonly clear = vi.fn();
  readonly viewport = vi.fn();
  readonly enable = vi.fn();
  readonly attachShader = vi.fn();
  readonly deleteShader = vi.fn();
  readonly shaderSource = vi.fn((shader: Shader, source: string) => {
    shader.source = source;
  });
  readonly compileShader = vi.fn((shader: Shader) => {
    shader.compiled = !this.failCompile;
  });
  readonly linkProgram = vi.fn((program: Program) => {
    program.linked = !this.failLink;
  });
  readonly bindBuffer = vi.fn();
  readonly bufferData = vi.fn();
  readonly useProgram = vi.fn();
  readonly enableVertexAttribArray = vi.fn();
  readonly vertexAttribPointer = vi.fn();
  readonly drawArrays = vi.fn();
  readonly deleteBuffer = vi.fn();
  readonly deleteProgram = vi.fn();

  failCompile = false;
  failLink = false;

  createShader(type: number): Shader {
    return { type, source: "", compiled: false };
  }

  createProgram(): Program {
    return { linked: false };
  }

  createBuffer(): BufferObject {
    return { id: 1 };
  }

  getShaderParameter(shader: Shader, parameter: number): boolean {
    return parameter === this.COMPILE_STATUS && shader.compiled;
  }

  getShaderInfoLog(): string {
    return "mock shader log";
  }

  getProgramParameter(program: Program, parameter: number): boolean {
    return parameter === this.LINK_STATUS && program.linked;
  }

  getProgramInfoLog(): string {
    return "mock linker log";
  }

  getAttribLocation(_program: Program, name: string): number {
    return name === "missing" ? -1 : name.length;
  }

  getParameter(parameter: number): number | string {
    if (parameter === this.MAX_TEXTURE_SIZE) return 4096;
    if (parameter === this.MAX_VERTEX_ATTRIBS) return 16;
    if (parameter === this.RENDERER) return "FakeGL";
    if (parameter === this.VENDOR) return "TestVendor";
    return 0;
  }
}

describe("render-webgl public API", () => {
  it("detects unsupported WebGL without throwing", () => {
    const result = detectWebGLSupport(
      new FakeCanvas(null) as unknown as HTMLCanvasElement,
    );

    expect(result.supported).toBe(false);
    expect(result.version).toBeNull();
    expect(result.error).toContain("not supported");
  });

  it("returns readable context creation errors", () => {
    const result = detectWebGLSupport(
      new FakeCanvas(null, true) as unknown as HTMLCanvasElement,
    );

    renderer.resizeToDisplaySize(1);
    renderer.clear();

    expect(renderer.contextType).toBe('webgl2');
    expect(gl.calls).toContain('enable');
    expect(gl.calls).toContain('viewport');
    expect(gl.calls).toContain('clearColor');
    expect(gl.calls).toContain('clear');
  });

  it("draws a triangle and updates frame/draw stats", () => {
    const gl = new FakeGL();
    const renderer = createWebGLRenderer({
      canvas: new FakeCanvas(gl) as unknown as HTMLCanvasElement,
    });

    expect(() =>
      createShaderProgram(gl as unknown as WebGLRenderingContext, {
        label: 'unit test shader',
        vertexSource: 'bad',
        fragmentSource: 'void main() {}'
      })
    ).toThrow(/Failed to compile vertex shader for unit test shader: bad vertex source/);
  });

  it("surfaces shader compile logs", () => {
    const gl = new FakeGL();
    gl.failCompile = true;
    const renderer = createWebGLRenderer({
      canvas: new FakeCanvas(gl) as unknown as HTMLCanvasElement,
    });

    expect(() =>
      renderer.createProgram({ vertex: "bad", fragment: "bad" }),
    ).toThrow(/shader compile failed: mock shader log/);
  });

  it("surfaces program link logs", () => {
    const gl = new FakeGL();
    gl.failLink = true;
    const renderer = createWebGLRenderer({
      canvas: new FakeCanvas(gl) as unknown as HTMLCanvasElement,
    });

    expect(() =>
      renderer.createProgram({ vertex: "ok", fragment: "ok" }),
    ).toThrow(/program link failed: mock linker log/);
  });

  it("validates buffers, missing attributes, and idempotent dispose", () => {
    const gl = new FakeGL();
    const renderer = createWebGLRenderer({
      canvas: new FakeCanvas(gl) as unknown as HTMLCanvasElement,
    });
    const program = renderer.createProgram({ vertex: "ok", fragment: "ok" });

    expect(() => renderer.createVertexBuffer(new Float32Array())).toThrow(
      /must not be empty/,
    );

    const buffer = renderer.createVertexBuffer(
      new Float32Array([0, 0, 1, 1, 1]),
    );
    expect(() =>
      renderer.drawArrays({
        program,
        vertexBuffer: buffer,
        vertexCount: 1,
        attributes: [{ name: "missing", size: 2 }],
      }),
    ).toThrow(/missing/);

    renderer.dispose();
    renderer.dispose();

    expect(gl.deleteBuffer).toHaveBeenCalledTimes(1);
    expect(gl.deleteProgram).toHaveBeenCalledTimes(1);
    expect(() => renderer.clear()).toThrow(/disposed/);
  });
});
