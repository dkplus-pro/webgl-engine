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
    controller.dispose();

    expect(controller.frameCount).toBe(1);
    expect(controller.status).toBe("disposed");
    expect(onFrame).toHaveBeenCalledWith({
      frameCount: 1,
      contextType: "webgl2",
      time: 16,
    });
    expect(cancelled).toEqual([2]);
    expect(gl.calls).toContain("deleteBuffer");
    expect(gl.calls).toContain("deleteProgram");
  });
});
