import type { Schedule, World } from "@webgl-engine/core";
import { createSchedule, createWorld } from "@webgl-engine/core";
import { createInputState, type InputState } from "@webgl-engine/input";

export interface TickInfo {
  readonly deltaSeconds: number;
  readonly elapsedSeconds: number;
  readonly frame: number;
}

export interface EngineOptions {
  readonly world?: World;
  readonly schedule?: Schedule;
  readonly input?: InputState;
  readonly maxDeltaSeconds?: number;
  readonly onTick?: (info: TickInfo) => void;
}

export class Engine {
  readonly world: World;
  readonly schedule: Schedule;
  readonly input: InputState;
  private frame = 0;
  private elapsedSeconds = 0;
  private running = false;
  private lastTimeMs: number | undefined;
  private handle: number | undefined;
  private readonly maxDeltaSeconds: number;
  private readonly onTick: ((info: TickInfo) => void) | undefined;

  constructor(options: EngineOptions = {}) {
    this.world = options.world ?? createWorld();
    this.schedule = options.schedule ?? createSchedule();
    this.input = options.input ?? createInputState();
    this.maxDeltaSeconds = options.maxDeltaSeconds ?? 0.05;
    this.onTick = options.onTick;
  }

  tick(deltaSeconds: number): TickInfo {
    const clamped = Math.min(Math.max(deltaSeconds, 0), this.maxDeltaSeconds);
    this.schedule.run(this.world, clamped);
    this.input.nextFrame();
    this.frame += 1;
    this.elapsedSeconds += clamped;
    const info = { deltaSeconds: clamped, elapsedSeconds: this.elapsedSeconds, frame: this.frame };
    this.onTick?.(info);
    return info;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    const step = (time: number) => {
      if (!this.running) return;
      const delta = this.lastTimeMs === undefined ? 0 : (time - this.lastTimeMs) / 1000;
      this.lastTimeMs = time;
      this.tick(delta);
      this.handle = scheduleFrame(step);
    };
    this.handle = scheduleFrame(step);
  }

  pause(): void {
    this.running = false;
    this.lastTimeMs = undefined;
    if (this.handle !== undefined) cancelFrame(this.handle);
    this.handle = undefined;
  }

  dispose(): void {
    this.pause();
    this.world.clear();
  }

  get isRunning(): boolean { return this.running; }
  get frameCount(): number { return this.frame; }
}

export function createEngine(options: EngineOptions = {}): Engine {
  const scene = createSceneWorld(options.initialEntities ?? []);
  const renderer = options.canvas
    ? createRenderer(toRendererOptions(options))
    : undefined;
  let status: "idle" | "running" | "disposed" = "idle";
  let latestFrame: EngineFrame | undefined;
  let frameNumber = 0;
  let frameHandle: number | undefined;
  let lastTime: number | undefined;

  const tick = (deltaMs: number, timeMs = now()): EngineFrame => {
    assertActive(status);
    const renderPackets = scene.extractRenderPackets();

    if (renderer) {
      renderer.resizeToDisplaySize();
      renderer.clear();
      submitPackets(renderer, renderPackets);
    }

    latestFrame = {
      frameNumber: ++frameNumber,
      deltaMs,
      timeMs,
      renderPackets,
    };
    options.onFrame?.(latestFrame);
    return latestFrame;
  };

  const scheduleLoop = (): void => {
    frameHandle = scheduleFrame((time) => {
      if (status !== "running") {
        return;
      }

      try {
        const deltaMs = lastTime === undefined ? FRAME_MS : time - lastTime;
        lastTime = time;
        tick(deltaMs, time);
        scheduleLoop();
      } catch (error) {
        status = "idle";
        options.onError?.(toError(error));
      }
    });
  };

  const engine: Engine = {
    scene,
    get status() {
      return status;
    },
    get latestFrame() {
      return latestFrame;
    },
    upsertEntity(entity: SceneEntity): void {
      assertActive(status);
      scene.upsert(entity);
    },
    removeEntity(id: SceneEntityId): boolean {
      assertActive(status);
      return scene.remove(id);
    },
    setEntities(entities: readonly SceneEntity[]): void {
      assertActive(status);
      for (const entity of scene.list()) {
        scene.remove(entity.id);
      }
      for (const entity of entities) {
        scene.upsert(entity);
      }
    },
    tick,
    start(): void {
      assertActive(status);
      if (status === "running") {
        return;
      }
      status = "running";
      lastTime = undefined;
      scheduleLoop();
    },
    stop(): void {
      if (status !== "running") {
        return;
      }
      status = "idle";
      if (frameHandle !== undefined) {
        cancelFrame(frameHandle);
        frameHandle = undefined;
      }
    },
    dispose(): void {
      if (status === "disposed") {
        return;
      }
      engine.stop();
      renderer?.dispose();
      status = "disposed";
    },
  };

  return engine;
}

export function createMiniGameController(): MiniGameController {
  const initial = createInitialMiniGameState();
  let state = initial;
  let snapshot = toMiniGameSnapshot(state);

  return {
    get snapshot() {
      return snapshot;
    },
    step(input: MiniGameInput = {}, deltaMs = FRAME_MS): MiniGameSnapshot {
      if (input.restart && state.status !== "playing") {
        state = createInitialMiniGameState();
      }
      state = updateMiniGame(state, input, deltaMs);
      snapshot = toMiniGameSnapshot(state);
      return snapshot;
    },
  };
}

export function createMiniGameEngine(options: EngineOptions = {}): {
  readonly engine: Engine;
  readonly game: MiniGameController;
  step(input?: MiniGameInput, deltaMs?: number, timeMs?: number): EngineFrame;
} {
  const game = createMiniGameController();
  const engine = createEngine({
    ...options,
    initialEntities: game.snapshot.entities,
  });

  return {
    engine,
    game,
    step(input?: MiniGameInput, deltaMs = FRAME_MS, timeMs = now()): EngineFrame {
      const snapshot = game.step(input, deltaMs);
      engine.setEntities(snapshot.entities);
      return engine.tick(deltaMs, timeMs);
    },
  };
}

function toRendererOptions(options: EngineOptions): RendererOptions {
  const rendererOptions: RendererOptions = {
    canvas: options.canvas as HTMLCanvasElement,
    clearColor: options.clearColor ?? DEFAULT_CLEAR_COLOR,
  };

  if (options.preferWebGL2 !== undefined) {
    return { ...rendererOptions, preferWebGL2: options.preferWebGL2 };
  }

  return rendererOptions;
}

function submitPackets(
  renderer: WebGLRenderer,
  packets: readonly RenderPacket2D[],
): void {
  const primitives: DrawPrimitive[] = packets
    .slice(0, 24)
    .map((packet) => createColoredTrianglePrimitive(renderer, packetToTriangle(packet)));

  try {
    for (const primitive of primitives) {
      renderer.draw(primitive);
    }
  } finally {
    for (const primitive of primitives) {
      primitive.dispose();
    }
  }
}

function packetToTriangle(packet: RenderPacket2D): Float32Array<ArrayBuffer> {
  const halfWidth = clamp(packet.size.x * packet.scale.x * 0.5, 0.03, 0.5);
  const halfHeight = clamp(packet.size.y * packet.scale.y * 0.5, 0.03, 0.5);
  const x = clamp(packet.position.x, -0.95, 0.95);
  const y = clamp(packet.position.y, -0.95, 0.95);
  const { r, g, b } = packet.color;

  return new Float32Array([
    x,
    y + halfHeight,
    r,
    g,
    b,
    x - halfWidth,
    y - halfHeight,
    r,
    g,
    b,
    x + halfWidth,
    y - halfHeight,
    r,
    g,
    b,
  ]) as Float32Array<ArrayBuffer>;
}

function createInitialMiniGameState(): MiniGameState {
  return {
    paddleX: 0,
    ball: { x: 0, y: -0.15 },
    velocity: { x: 0.46, y: 0.58 },
    score: 0,
    lives: 3,
    status: "playing",
  };
}

function updateMiniGame(
  state: MiniGameState,
  input: MiniGameInput,
  deltaMs: number,
): MiniGameState {
  if (state.status !== "playing") {
    return state;
  }

  const dt = Math.min(0.05, Math.max(0, deltaMs / 1000));
  const inputAxis = (input.moveRight ? 1 : 0) - (input.moveLeft ? 1 : 0);
  const paddleX = clamp(state.paddleX + inputAxis * 1.5 * dt, -0.78, 0.78);
  let ball = {
    x: state.ball.x + state.velocity.x * dt,
    y: state.ball.y + state.velocity.y * dt,
  };
  let velocity = state.velocity;
  let score = state.score;
  let lives = state.lives;
  let status: MiniGameState["status"] = state.status;

  if (ball.x > 0.92 || ball.x < -0.92) {
    velocity = { ...velocity, x: -velocity.x };
    ball = { ...ball, x: clamp(ball.x, -0.92, 0.92) };
  }

  if (ball.y > 0.86) {
    velocity = { ...velocity, y: -Math.abs(velocity.y) };
    ball = { ...ball, y: 0.86 };
  }

  const paddleHit = ball.y < -0.72 && Math.abs(ball.x - paddleX) < 0.24;
  if (paddleHit) {
    velocity = {
      x: (ball.x - paddleX) * 1.8,
      y: Math.abs(velocity.y) + 0.05,
    };
    ball = { ...ball, y: -0.72 };
    score += 1;
  }

  if (ball.y < -0.98) {
    lives -= 1;
    ball = { x: paddleX, y: -0.2 };
    velocity = { x: 0.42, y: 0.58 };
    if (lives <= 0) {
      status = "lost";
    }
  }

  if (score >= 5) {
    status = "won";
  }

  return { paddleX, ball, velocity, score, lives, status };
}

function toMiniGameSnapshot(state: MiniGameState): MiniGameSnapshot {
  const entities: SceneEntity[] = [
    createSpriteEntity({
      id: "arena",
      name: "Arena bounds",
      position: { x: 0, y: 0 },
      size: { x: 1.9, y: 1.8 },
      color: { r: 0.08, g: 0.16, b: 0.28, a: 0.7 },
      layer: -10,
    }),
    createSpriteEntity({
      id: "paddle",
      name: "Player paddle",
      position: { x: state.paddleX, y: -0.84 },
      size: { x: 0.46, y: 0.08 },
      color: { r: 0.3, g: 0.9, b: 1 },
      layer: 5,
    }),
    createSpriteEntity({
      id: "ball",
      name: "Energy ball",
      position: state.ball,
      size: { x: 0.12, y: 0.12 },
      color: state.status === "lost" ? { r: 1, g: 0.24, b: 0.24 } : { r: 1, g: 0.85, b: 0.28 },
      layer: 8,
    }),
  ];

  return {
    score: state.score,
    lives: state.lives,
    status: state.status,
    entities,
  };
}

function scheduleFrame(callback: FrameRequestCallback): number {
  if (typeof globalThis.requestAnimationFrame === "function") return globalThis.requestAnimationFrame(callback);
  return globalThis.setTimeout(() => callback(Date.now()), 16) as unknown as number;
}

function cancelFrame(handle: number): void {
  if (typeof globalThis.cancelAnimationFrame === "function") globalThis.cancelAnimationFrame(handle);
  else globalThis.clearTimeout(handle);
}
