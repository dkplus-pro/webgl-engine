type WebGLContext = WebGLRenderingContext | WebGL2RenderingContext;
type WebGLContextType = 'webgl2' | 'webgl' | 'experimental-webgl';
interface ColorRGBA {
    readonly r: number;
    readonly g: number;
    readonly b: number;
    readonly a: number;
}
interface WebGLSupportStatus {
    readonly supported: boolean;
    readonly contextType?: WebGLContextType;
    readonly error?: string;
}
interface RendererOptions {
    readonly canvas: HTMLCanvasElement;
    readonly preferWebGL2?: boolean;
    readonly clearColor?: ColorRGBA;
}
interface ShaderProgramSource {
    readonly vertexSource: string;
    readonly fragmentSource: string;
    readonly label?: string;
}
interface BufferHandle {
    readonly buffer: WebGLBuffer;
    readonly target: number;
    readonly usage: number;
    readonly length: number;
    dispose(): void;
}
interface DrawPrimitive {
    draw(): void;
    dispose(): void;
}
interface RenderFrameInfo {
    readonly frameCount: number;
    readonly contextType: WebGLContextType;
    readonly time: number;
}
interface RenderBootstrapOptions extends RendererOptions {
    readonly onFrame?: (info: RenderFrameInfo) => void;
    readonly onError?: (error: Error) => void;
}
interface RenderBootstrapController {
    readonly renderer: WebGLRenderer;
    readonly contextType: WebGLContextType;
    readonly status: 'running' | 'disposed';
    readonly frameCount: number;
    dispose(): void;
}
declare class WebGLEngineError extends Error {
    readonly cause?: unknown | undefined;
    constructor(message: string, cause?: unknown | undefined);
}
declare class WebGLRenderer {
    readonly canvas: HTMLCanvasElement;
    readonly gl: WebGLContext;
    readonly contextType: WebGLContextType;
    private disposed;
    private frames;
    private clearColor;
    constructor(options: RendererOptions);
    get frameCount(): number;
    get isDisposed(): boolean;
    setClearColor(color: ColorRGBA): void;
    resizeToDisplaySize(devicePixelRatio?: number): boolean;
    clear(): void;
    draw(primitive: DrawPrimitive): void;
    dispose(): void;
    private assertActive;
}
declare function detectWebGLSupport(canvas: HTMLCanvasElement, preferWebGL2?: boolean): WebGLSupportStatus;
declare function createRenderer(options: RendererOptions): WebGLRenderer;
declare function createShaderProgram(gl: WebGLContext, source: ShaderProgramSource): WebGLProgram;
declare function createArrayBuffer(gl: WebGLContext, data: Float32Array, usage?: 35044): BufferHandle;
declare function createColoredTrianglePrimitive(renderer: WebGLRenderer, vertices?: Float32Array<ArrayBuffer>): DrawPrimitive;
declare function createRenderBootstrap(options: RenderBootstrapOptions): RenderBootstrapController;

export { WebGLEngineError, WebGLRenderer, createArrayBuffer, createColoredTrianglePrimitive, createRenderBootstrap, createRenderer, createShaderProgram, detectWebGLSupport };
export type { BufferHandle, ColorRGBA, DrawPrimitive, RenderBootstrapController, RenderBootstrapOptions, RenderFrameInfo, RendererOptions, ShaderProgramSource, WebGLContext, WebGLContextType, WebGLSupportStatus };
