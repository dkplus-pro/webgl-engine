import { afterEach, describe, expect, it, vi } from "vitest";
import {
  WebGLEngineError,
  createColoredTrianglePrimitive,
  createRenderBootstrap,
  createRenderer,
  createShaderProgram,
  detectWebGLSupport,
} from "../src/index";
import { FakeWebGLContext, createFakeCanvas } from "./fake-webgl";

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

describe("@webgl-engine/render-webgl", () => {
  it("reports unsupported canvases without throwing", () => {
    const canvas = createFakeCanvas({ context: null });

    expect(detectWebGLSupport(canvas)).toEqual({
      supported: false,
      error: "WebGL context creation returned null.",
    });

    expect(() => compileShader(gl, gl.VERTEX_SHADER, "bad shader")).toThrow(
      /WebGL shader compile failed: line 1: syntax error/,
    );
  });

  it("creates a renderer from a WebGL2 context and clears a frame", () => {
    const gl = new FakeWebGLContext();
    const renderer = createRenderer({
      canvas: createFakeCanvas({ context: gl }),
    });

    renderer.resizeToDisplaySize(1);
    renderer.clear();

    expect(renderer.contextType).toBe("webgl2");
    expect(gl.calls).toContain("enable");
    expect(gl.calls).toContain("viewport");
    expect(gl.calls).toContain("clearColor");
    expect(gl.calls).toContain("clear");
  });

  it("includes readable shader compile errors", () => {
    const gl = new FakeWebGLContext({
      shaderCompileOk: false,
      shaderInfoLog: "bad vertex source",
    });

    expect(() =>
      createShaderProgram(gl as unknown as WebGLRenderingContext, {
        label: "unit test shader",
        vertexSource: "bad",
        fragmentSource: "void main() {}",
      }),
    ).toThrow(
      /Failed to compile vertex shader for unit test shader: bad vertex source/,
    );
  });

  it("uploads vertex data, draws a triangle, and disposes GPU handles", () => {
    const gl = new FakeWebGLContext();
    const renderer = createRenderer({
      canvas: createFakeCanvas({ context: gl }),
    });
    const primitive = createColoredTrianglePrimitive(renderer);

    renderer.draw(primitive);
    primitive.dispose();

    expect(renderer.frameCount).toBe(1);
    expect(gl.calls).toContain("bufferData");
    expect(gl.calls).toContain("drawArrays");
    expect(gl.calls).toContain("deleteBuffer");
    expect(gl.calls).toContain("deleteProgram");
  });

  it("runs the render bootstrap loop and cancels it on dispose", () => {
    const gl = new FakeWebGLContext();
    const frames: FrameRequestCallback[] = [];
    const cancelled: number[] = [];
    globalThis.requestAnimationFrame = vi.fn(
      (callback: FrameRequestCallback) => {
        frames.push(callback);
        return frames.length;
      },
    );
    globalThis.cancelAnimationFrame = vi.fn((handle: number) => {
      cancelled.push(handle);
    });
    const onFrame = vi.fn();

    const controller = createRenderBootstrap({
      canvas: createFakeCanvas({ context: gl }),
      onFrame,
    });
    frames[0]?.(16);
    controller.dispose();

    expect(controller.frameCount).toBe(1);
    expect(controller.status).toBe("disposed");
    expect(onFrame).toHaveBeenCalledWith({
      frameCount: 1,
      contextType: "webgl2",
      time: 16,
    });
    expect(cancelled).toEqual([2]);
  });
});
