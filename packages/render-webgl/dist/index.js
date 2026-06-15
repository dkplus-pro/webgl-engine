const DEFAULT_CLEAR_COLOR = { r: 0.04, g: 0.07, b: 0.12, a: 1 };
const DEFAULT_TRIANGLE_VERTICES = new Float32Array([
    0, 0.72, 1, 0.35, 0.25,
    -0.72, -0.58, 0.2, 0.75, 1,
    0.72, -0.58, 0.45, 1, 0.45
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
class WebGLEngineError extends Error {
    cause;
    constructor(message, cause) {
        super(message);
        this.cause = cause;
        this.name = 'WebGLEngineError';
    }
}
class WebGLRenderer {
    canvas;
    gl;
    contextType;
    disposed = false;
    frames = 0;
    clearColor;
    constructor(options) {
        this.canvas = options.canvas;
        this.clearColor = options.clearColor ?? DEFAULT_CLEAR_COLOR;
        const context = getWebGLContext(options.canvas, options.preferWebGL2 ?? true);
        if (!context) {
            throw new WebGLEngineError('WebGL is not supported by this browser or canvas.');
        }
        this.gl = context.gl;
        this.contextType = context.type;
        this.gl.enable(this.gl.DEPTH_TEST);
    }
    get frameCount() {
        return this.frames;
    }
    get isDisposed() {
        return this.disposed;
    }
    setClearColor(color) {
        this.assertActive();
        this.clearColor = color;
    }
    resizeToDisplaySize(devicePixelRatio = globalThis.devicePixelRatio || 1) {
        this.assertActive();
        const width = Math.max(1, Math.floor((this.canvas.clientWidth || this.canvas.width || 1) * devicePixelRatio));
        const height = Math.max(1, Math.floor((this.canvas.clientHeight || this.canvas.height || 1) * devicePixelRatio));
        if (this.canvas.width === width && this.canvas.height === height) {
            return false;
        }
        this.canvas.width = width;
        this.canvas.height = height;
        return true;
    }
    clear() {
        this.assertActive();
        const { gl } = this;
        gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        gl.clearColor(this.clearColor.r, this.clearColor.g, this.clearColor.b, this.clearColor.a);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    }
    draw(primitive) {
        this.assertActive();
        primitive.draw();
        this.frames += 1;
    }
    dispose() {
        this.disposed = true;
    }
    assertActive() {
        if (this.disposed) {
            throw new WebGLEngineError('WebGL renderer has already been disposed.');
        }
    }
}
function detectWebGLSupport(canvas, preferWebGL2 = true) {
    try {
        const context = getWebGLContext(canvas, preferWebGL2);
        if (!context) {
            return { supported: false, error: 'WebGL context creation returned null.' };
        }
        return { supported: true, contextType: context.type };
    }
    catch (error) {
        return { supported: false, error: toError(error).message };
    }
}
function createRenderer(options) {
    return new WebGLRenderer(options);
}
function createShaderProgram(gl, source) {
    const vertexShader = compileShader(gl, gl.VERTEX_SHADER, source.vertexSource, source.label ?? 'program');
    const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, source.fragmentSource, source.label ?? 'program');
    const program = gl.createProgram();
    if (!program) {
        throw new WebGLEngineError(`Unable to allocate WebGL program for ${source.label ?? 'program'}.`);
    }
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const info = gl.getProgramInfoLog(program) || 'Unknown program link error.';
        gl.deleteProgram(program);
        gl.deleteShader(vertexShader);
        gl.deleteShader(fragmentShader);
        throw new WebGLEngineError(`Failed to link shader program ${source.label ?? 'program'}: ${info}`);
    }
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    return program;
}
function createArrayBuffer(gl, data, usage = gl.STATIC_DRAW) {
    const buffer = gl.createBuffer();
    if (!buffer) {
        throw new WebGLEngineError('Unable to allocate WebGL buffer.');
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
        }
    };
}
function createColoredTrianglePrimitive(renderer, vertices = DEFAULT_TRIANGLE_VERTICES) {
    const { gl } = renderer;
    const program = createShaderProgram(gl, {
        vertexSource: DEFAULT_VERTEX_SHADER,
        fragmentSource: DEFAULT_FRAGMENT_SHADER,
        label: 'colored triangle'
    });
    const vertexBuffer = createArrayBuffer(gl, vertices);
    const positionLocation = gl.getAttribLocation(program, 'a_position');
    const colorLocation = gl.getAttribLocation(program, 'a_color');
    if (positionLocation < 0 || colorLocation < 0) {
        vertexBuffer.dispose();
        gl.deleteProgram(program);
        throw new WebGLEngineError('Colored triangle shader attributes are unavailable.');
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
            gl.vertexAttribPointer(colorLocation, 3, gl.FLOAT, false, 5 * Float32Array.BYTES_PER_ELEMENT, 2 * Float32Array.BYTES_PER_ELEMENT);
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
function createRenderBootstrap(options) {
    const renderer = createRenderer(options);
    const primitive = createColoredTrianglePrimitive(renderer);
    let disposed = false;
    let frameHandle;
    const scheduleFrame = (callback) => {
        if (typeof globalThis.requestAnimationFrame === 'function') {
            return globalThis.requestAnimationFrame(callback);
        }
        return globalThis.setTimeout(() => callback(Date.now()), 16);
    };
    const cancelFrame = (handle) => {
        if (typeof globalThis.cancelAnimationFrame === 'function') {
            globalThis.cancelAnimationFrame(handle);
            return;
        }
        globalThis.clearTimeout(handle);
    };
    const dispose = () => {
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
    const frame = (time) => {
        if (disposed) {
            return;
        }
        try {
            renderer.resizeToDisplaySize();
            renderer.clear();
            renderer.draw(primitive);
            options.onFrame?.({ frameCount: renderer.frameCount, contextType: renderer.contextType, time });
            frameHandle = scheduleFrame(frame);
        }
        catch (error) {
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
            return disposed ? 'disposed' : 'running';
        },
        get frameCount() {
            return renderer.frameCount;
        },
        dispose
    };
}
function compileShader(gl, type, source, label) {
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
function shaderTypeName(gl, type) {
    if (type === gl.VERTEX_SHADER) {
        return 'vertex';
    }
    if (type === gl.FRAGMENT_SHADER) {
        return 'fragment';
    }
    return 'unknown';
}
function getWebGLContext(canvas, preferWebGL2) {
    const candidates = preferWebGL2
        ? ['webgl2', 'webgl', 'experimental-webgl']
        : ['webgl', 'webgl2', 'experimental-webgl'];
    for (const type of candidates) {
        const context = canvas.getContext(type, { antialias: true, alpha: false });
        if (context) {
            return { gl: context, type };
        }
    }
    return undefined;
}
function toError(error) {
    if (error instanceof Error) {
        return error;
    }
    return new Error(String(error));
}

export { WebGLEngineError, WebGLRenderer, createArrayBuffer, createColoredTrianglePrimitive, createRenderBootstrap, createRenderer, createShaderProgram, detectWebGLSupport };
//# sourceMappingURL=index.js.map
