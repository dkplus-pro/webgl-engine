import { afterEach, describe, expect, it, vi } from "vitest";
import {
  WebGLEngineError,
  createArrayBuffer,
  createColoredTrianglePrimitive,
  createRenderBootstrap,
  createRenderer,
  createShaderProgram,
  detectWebGLSupport,
} from "../src/index";
import { FakeWebGLContext, createFakeCanvas } from "./fake-webgl";

const originalRequestAnimationFrame = globalThis.requestAnimationFrame;
const originalCancelAnimationFrame = globalThis.cancelAnimationFrame;

afterEach(() => {
  globalThis.requestAnimationFrame = originalRequestAnimationFrame;
  globalThis.cancelAnimationFrame = originalCancelAnimationFrame;
  vi.restoreAllMocks();
});

describe("@webgl-engine/render-webgl", () => {
  it("reports unsupported canvases without throwing", () => {
    const canvas = createFakeCanvas({ context: null });

    expect(detectWebGLSupport(canvas)).toEqual({
      supported: false,
      error: "WebGL context creation returned null.",
    });
    expect(() => createRenderer({ canvas })).toThrow(WebGLEngineError);
  });

  it("reports readable context creation exceptions", () => {
    const canvas = createFakeCanvas({
      context: null,
      throwOnGetContext: new Error("GPU process unavailable"),
    });

    expect(detectWebGLSupport(canvas)).toEqual({
      supported: false,
      error: "GPU process unavailable",
    });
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

  it("includes readable fragment shader compile errors", () => {
    const gl = new FakeWebGLContext({
      fragmentShaderCompileOk: false,
      shaderInfoLog: "bad fragment source",
    });

    expect(() =>
      createShaderProgram(gl as unknown as WebGLRenderingContext, {
        label: "fragment unit test shader",
        vertexSource: "void main() {}",
        fragmentSource: "bad",
      }),
    ).toThrow(
      /Failed to compile fragment shader for fragment unit test shader: bad fragment source/,
    );
  });

  it("falls back to a WebGL1 context when WebGL2 is unavailable", () => {
    const gl = new FakeWebGLContext();
    const canvas = createFakeCanvas({ context: gl, supportedContext: "webgl" });

    expect(detectWebGLSupport(canvas)).toEqual({
      supported: true,
      contextType: "webgl",
    });

    const renderer = createRenderer({ canvas });

    expect(renderer.contextType).toBe("webgl");
  });

  it("includes readable program link errors and cleans temporary shaders", () => {
    const gl = new FakeWebGLContext({
      programLinkOk: false,
      programInfoLog: "varying mismatch",
    });

    expect(() =>
      createShaderProgram(gl as unknown as WebGLRenderingContext, {
        label: "link failure shader",
        vertexSource: "void main() {}",
        fragmentSource: "void main() {}",
      }),
    ).toThrow(
      /Failed to link shader program link failure shader: varying mismatch/,
    );
    expect(gl.calls).toContain("deleteProgram");
    expect(gl.calls.filter((call) => call === "deleteShader")).toHaveLength(2);
  });

  it("rejects empty vertex buffers before issuing GPU uploads", () => {
    const gl = new FakeWebGLContext();

    expect(() =>
      createArrayBuffer(
        gl as unknown as WebGLRenderingContext,
        new Float32Array(),
      ),
    ).toThrow(/array buffer data must not be empty/);
    expect(gl.calls).not.toContain("createBuffer");
    expect(gl.calls).not.toContain("bufferData");
  });

  it("uploads vertex data, draws a triangle, and disposes GPU handles", () => {
    const gl = new FakeWebGLContext();
    const renderer = createRenderer({
      canvas: createFakeCanvas({ context: gl }),
    });
    const primitiveVertices = new Float32Array([
      0, 0.72, 1, 0.35, 0.25, -0.72, -0.58, 0.2, 0.75, 1, 0.72, -0.58, 0.45, 1,
      0.45,
    ]);
    const primitive = createColoredTrianglePrimitive(
      renderer,
      primitiveVertices,
    );

    renderer.draw(primitive);
    primitive.dispose();
    primitive.dispose();

    expect(renderer.frameCount).toBe(1);
    expect(gl.bufferDataCalls).toEqual([
      {
        target: gl.ARRAY_BUFFER,
        data: primitiveVertices,
        usage: gl.STATIC_DRAW,
      },
    ]);
    expect(gl.drawArraysCalls).toEqual([
      { mode: gl.TRIANGLES, first: 0, count: 3 },
    ]);
    expect(gl.vertexAttribPointerCalls).toEqual([
      {
        index: 0,
        size: 2,
        type: gl.FLOAT,
        normalized: false,
        stride: 20,
        offset: 0,
      },
      {
        index: 1,
        size: 3,
        type: gl.FLOAT,
        normalized: false,
        stride: 20,
        offset: 8,
      },
    ]);
    expect(gl.calls.filter((call) => call === "deleteBuffer")).toHaveLength(1);
    expect(gl.calls.filter((call) => call === "deleteProgram")).toHaveLength(1);
  });

  it("resizes using device pixel ratio and preserves configured clear colors", () => {
    const gl = new FakeWebGLContext();
    const renderer = createRenderer({
      canvas: createFakeCanvas({ context: gl }),
      clearColor: { r: 0.1, g: 0.2, b: 0.3, a: 0.4 },
    });

    expect(renderer.resizeToDisplaySize(2)).toBe(true);
    expect(renderer.canvas.width).toBe(640);
    expect(renderer.canvas.height).toBe(360);
    expect(renderer.resizeToDisplaySize(2)).toBe(false);

    renderer.clear();
    renderer.setClearColor({ r: 0.7, g: 0.6, b: 0.5, a: 1 });
    renderer.clear();

    expect(gl.clearColorCalls).toEqual([
      { r: 0.1, g: 0.2, b: 0.3, a: 0.4 },
      { r: 0.7, g: 0.6, b: 0.5, a: 1 },
    ]);
  });

  it("rejects renderer use after dispose", () => {
    const renderer = createRenderer({
      canvas: createFakeCanvas({ context: new FakeWebGLContext() }),
    });

    renderer.dispose();

    expect(() => renderer.clear()).toThrow(/already been disposed/);
  });

  it("reports render-loop errors and disposes the bootstrap controller", () => {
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
    const onError = vi.fn();

    const controller = createRenderBootstrap({
      canvas: createFakeCanvas({ context: gl }),
      onError,
    });
    controller.renderer.dispose();
    frames[0]?.(16);

    expect(controller.status).toBe("disposed");
    expect(controller.frameCount).toBe(0);
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "WebGL renderer has already been disposed.",
      }),
    );
    expect(cancelled).toEqual([1]);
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
