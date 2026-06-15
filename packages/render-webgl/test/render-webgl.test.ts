import { describe, expect, it } from "vitest";
import {
  compileShader,
  createProgram,
  createVertexBuffer,
  createWebGLContext,
} from "../src/index";

function makeShaderGl(
  overrides: Partial<WebGLRenderingContext> = {},
): WebGLRenderingContext {
  const shader = {} as WebGLShader;
  const program = {} as WebGLProgram;
  return {
    VERTEX_SHADER: 35633,
    FRAGMENT_SHADER: 35632,
    COMPILE_STATUS: 35713,
    LINK_STATUS: 35714,
    createShader: () => shader,
    shaderSource: () => undefined,
    compileShader: () => undefined,
    getShaderParameter: () => true,
    getShaderInfoLog: () => null,
    deleteShader: () => undefined,
    createProgram: () => program,
    attachShader: () => undefined,
    linkProgram: () => undefined,
    getProgramParameter: () => true,
    getProgramInfoLog: () => null,
    deleteProgram: () => undefined,
    ...overrides,
  } as unknown as WebGLRenderingContext;
}

describe("createWebGLContext", () => {
  it("prefers WebGL2 and falls back to WebGL when unavailable", () => {
    const calls: string[] = [];
    const webgl = {} as WebGLRenderingContext;
    const canvas = {
      getContext(name: string) {
        calls.push(name);
        return name === "webgl" ? webgl : null;
      },
    } as unknown as HTMLCanvasElement;

    const result = createWebGLContext(canvas);

    expect(result.gl).toBe(webgl);
    expect(result.contextKind).toBe("webgl");
    expect(calls).toEqual(["webgl2", "webgl"]);
  });

  it("returns a readable error when no context can be created", () => {
    const canvas = {
      getContext: () => null,
    } as unknown as HTMLCanvasElement;

    const result = createWebGLContext(canvas);

    expect(result.gl).toBeNull();
    expect(result.contextKind).toBeNull();
    expect(result.error?.message).toContain("WebGL is not supported");
  });
});

describe("compileShader", () => {
  it("throws shader compiler logs in error messages", () => {
    const gl = makeShaderGl({
      getShaderParameter: () => false,
      getShaderInfoLog: () => "line 1: syntax error",
    });

    expect(() => compileShader(gl, gl.VERTEX_SHADER, "bad shader")).toThrow(
      /WebGL shader compile failed: line 1: syntax error/,
    );
  });

describe("createProgram", () => {
  it("throws linker logs in error messages", () => {
    const gl = makeShaderGl({
      getProgramParameter: () => false,
      getProgramInfoLog: () => "varying mismatch",
    });
    globalThis.cancelAnimationFrame = vi.fn((handle: number) => {
      cancelled.push(handle);
    });
    const onFrame = vi.fn();

    expect(() => createProgram(gl, "vertex", "fragment")).toThrow(
      /WebGL program link failed: varying mismatch/,
    );
  });
});

describe("createVertexBuffer", () => {
  it("uploads data and unbinds the ARRAY_BUFFER target", () => {
    const buffer = {} as WebGLBuffer;
    const bindCalls: Array<WebGLBuffer | null> = [];
    let uploaded: Float32Array | null = null;
    const gl = {
      ARRAY_BUFFER: 34962,
      STATIC_DRAW: 35044,
      createBuffer: () => buffer,
      bindBuffer: (_target: number, value: WebGLBuffer | null) => {
        bindCalls.push(value);
      },
      bufferData: (
        _target: number,
        data: BufferSource | null,
        _usage: number,
      ) => {
        uploaded = data as Float32Array;
      },
    } as unknown as WebGLRenderingContext;
    const data = new Float32Array([0, 1, 2]);

    const result = createVertexBuffer(gl, data);

    expect(result).toBe(buffer);
    expect(uploaded).toBe(data);
    expect(bindCalls).toEqual([buffer, null]);
  });
});
