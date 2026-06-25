import type { Schedule, World } from "@webgl-engine/core";
import { createSchedule, createWorld } from "@webgl-engine/core";
import { createInputState, type InputState } from "@webgl-engine/input";

export interface Vec2Like {
  readonly x: number;
  readonly y: number;
}

export interface ColorLike {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a?: number;
}

export type SceneEntityId = string;

export interface SceneEntity {
  readonly id: SceneEntityId;
  readonly name?: string;
  readonly transform?: {
    readonly position?: Vec2Like;
    readonly rotation?: number;
    readonly scale?: Vec2Like;
  };
  readonly sprite?: {
    readonly size?: Vec2Like;
    readonly color?: ColorLike;
    readonly layer?: number;
    readonly visible?: boolean;
    readonly opacity?: number;
  };
  readonly camera?: {
    readonly position?: Vec2Like;
    readonly zoom?: number;
  };
  readonly disabled?: boolean;
}

export interface RenderPacket2D {
  readonly entityId: SceneEntityId;
  readonly label?: string;
  readonly layer: number;
  readonly position: Vec2Like;
  readonly rotation: number;
  readonly scale: Vec2Like;
  readonly size: Vec2Like;
  readonly color: Required<ColorLike>;
}

export interface TickInfo {
  readonly deltaSeconds: number;
  readonly elapsedSeconds: number;
  readonly frame: number;
}

export interface EngineFrame extends TickInfo {
  readonly frameNumber: number;
  readonly deltaMs: number;
  readonly timeMs: number;
  readonly renderPackets: readonly RenderPacket2D[];
}

export interface EngineOptions {
  readonly world?: World;
  readonly schedule?: Schedule;
  readonly input?: InputState;
  readonly maxDeltaSeconds?: number;
  readonly onTick?: (info: TickInfo) => void;
  readonly onFrame?: (frame: EngineFrame) => void;
  readonly onError?: (error: Error) => void;
  readonly initialEntities?: readonly SceneEntity[];
  readonly canvas?: HTMLCanvasElement;
  readonly clearColor?: ColorLike;
  readonly preferWebGL2?: boolean;
}

export type EngineStatus = "idle" | "running" | "disposed";

export class Engine {
  readonly world: World;
  readonly schedule: Schedule;
  readonly input: InputState;
  readonly scene: SceneWorld;

  private frame = 0;
  private elapsedSeconds = 0;
  private statusValue: EngineStatus = "idle";
  private lastTimeMs: number | undefined;
  private handle: number | undefined;
  private latestFrameValue: EngineFrame | undefined;

  private readonly maxDeltaSeconds: number;
  private readonly onTick: ((info: TickInfo) => void) | undefined;
  private readonly onFrame: ((frame: EngineFrame) => void) | undefined;
  private readonly onError: ((error: Error) => void) | undefined;

  constructor(options: EngineOptions = {}) {
    this.world = options.world ?? createWorld();
    this.schedule = options.schedule ?? createSchedule();
    this.input = options.input ?? createInputState();
    this.scene = createSceneWorld(options.initialEntities ?? []);
    this.maxDeltaSeconds = options.maxDeltaSeconds ?? 0.05;
    this.onTick = options.onTick;
    this.onFrame = options.onFrame;
    this.onError = options.onError;
    void options.canvas;
    void options.clearColor;
    void options.preferWebGL2;
  }

  tick(delta: number, timeMs = now()): EngineFrame {
    this.assertActive();
    const deltaSeconds = normalizeDeltaSeconds(delta, this.maxDeltaSeconds);
    this.schedule.run(this.world, deltaSeconds);
    this.input.nextFrame();
    this.frame += 1;
    this.elapsedSeconds += deltaSeconds;

    const frame: EngineFrame = {
      deltaSeconds,
      elapsedSeconds: this.elapsedSeconds,
      frame: this.frame,
      frameNumber: this.frame,
      deltaMs: deltaSeconds * 1000,
      timeMs,
      renderPackets: this.scene.extractRenderPackets(),
    };

    this.latestFrameValue = frame;
    this.onTick?.(frame);
    this.onFrame?.(frame);
    return frame;
  }

  start(): void {
    this.assertActive();
    if (this.statusValue === "running") {
      return;
    }
    this.statusValue = "running";
    this.lastTimeMs = undefined;

    const step = (time: number): void => {
      if (this.statusValue !== "running") {
        return;
      }
      try {
        const delta =
          this.lastTimeMs === undefined
            ? 1 / 60
            : (time - this.lastTimeMs) / 1000;
        this.lastTimeMs = time;
        this.tick(delta, time);
        this.handle = scheduleFrame(step);
      } catch (error) {
        this.statusValue = "idle";
        this.onError?.(toError(error));
      }
    };

    this.handle = scheduleFrame(step);
  }

  pause(): void {
    if (this.statusValue !== "running") {
      return;
    }
    this.statusValue = "idle";
    this.lastTimeMs = undefined;
    if (this.handle !== undefined) {
      cancelFrame(this.handle);
      this.handle = undefined;
    }
  }

  stop(): void {
    this.pause();
  }

  dispose(): void {
    if (this.statusValue === "disposed") {
      return;
    }
    this.pause();
    this.world.clear();
    this.scene.clear();
    this.statusValue = "disposed";
  }

  upsertEntity(entity: SceneEntity): void {
    this.assertActive();
    this.scene.upsert(entity);
  }

  removeEntity(id: SceneEntityId): boolean {
    this.assertActive();
    return this.scene.remove(id);
  }

  setEntities(entities: readonly SceneEntity[]): void {
    this.assertActive();
    this.scene.clear();
    for (const entity of entities) {
      this.scene.upsert(entity);
    }
  }

  get isRunning(): boolean {
    return this.statusValue === "running";
  }

  get frameCount(): number {
    return this.frame;
  }

  get status(): EngineStatus {
    return this.statusValue;
  }

  get latestFrame(): EngineFrame | undefined {
    return this.latestFrameValue;
  }

  private assertActive(): void {
    if (this.statusValue === "disposed") {
      throw new Error("Engine has been disposed.");
    }
  }
}

export function createEngine(options: EngineOptions = {}): Engine {
  return new Engine(options);
}

export function createSpriteEntity(options: {
  readonly id: SceneEntityId;
  readonly name?: string;
  readonly position: Vec2Like;
  readonly size: Vec2Like;
  readonly color: ColorLike;
  readonly layer?: number;
  readonly rotation?: number;
  readonly scale?: Vec2Like;
  readonly visible?: boolean;
}): SceneEntity {
  return {
    id: options.id,
    ...(options.name === undefined ? {} : { name: options.name }),
    transform: {
      position: options.position,
      ...(options.rotation === undefined ? {} : { rotation: options.rotation }),
      ...(options.scale === undefined ? {} : { scale: options.scale }),
    },
    sprite: {
      size: options.size,
      color: options.color,
      ...(options.layer === undefined ? {} : { layer: options.layer }),
      ...(options.visible === undefined ? {} : { visible: options.visible }),
    },
  };
}

export class SceneWorld {
  private readonly entities = new Map<SceneEntityId, SceneEntity>();

  constructor(initialEntities: readonly SceneEntity[] = []) {
    for (const entity of initialEntities) {
      this.upsert(entity);
    }
  }

  upsert(entity: SceneEntity): void {
    this.entities.set(entity.id, entity);
  }

  remove(id: SceneEntityId): boolean {
    return this.entities.delete(id);
  }

  list(): readonly SceneEntity[] {
    return [...this.entities.values()];
  }

  clear(): void {
    this.entities.clear();
  }

  extractRenderPackets(): readonly RenderPacket2D[] {
    return this.list()
      .flatMap(entityToPacket)
      .sort(
        (a, b) =>
          a.layer - b.layer ||
          String(a.entityId).localeCompare(String(b.entityId)),
      );
  }
}

export function createSceneWorld(
  initialEntities: readonly SceneEntity[] = [],
): SceneWorld {
  return new SceneWorld(initialEntities);
}

export interface MiniGameInput {
  readonly moveLeft?: boolean;
  readonly moveRight?: boolean;
  readonly restart?: boolean;
}

export interface MiniGameSnapshot {
  readonly entities: readonly SceneEntity[];
  readonly score: number;
  readonly lives: number;
  readonly status: "playing" | "won" | "lost";
}

export interface MiniGameController {
  readonly snapshot: MiniGameSnapshot;
  step(input?: MiniGameInput, deltaMs?: number): MiniGameSnapshot;
}

interface MiniGameState {
  readonly paddleX: number;
  readonly ball: Vec2Like;
  readonly velocity: Vec2Like;
  readonly score: number;
  readonly lives: number;
  readonly status: "playing" | "won" | "lost";
}

export function createMiniGameController(): MiniGameController {
  let state = createInitialMiniGameState();
  let snapshot = toMiniGameSnapshot(state);

  return {
    get snapshot() {
      return snapshot;
    },
    step(input: MiniGameInput = {}, deltaMs = 1000 / 60): MiniGameSnapshot {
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
    step(
      input?: MiniGameInput,
      deltaMs = 1000 / 60,
      timeMs = now(),
    ): EngineFrame {
      const snapshot = game.step(input, deltaMs);
      engine.setEntities(snapshot.entities);
      return engine.tick(deltaMs, timeMs);
    },
  };
}

function entityToPacket(entity: SceneEntity): readonly RenderPacket2D[] {
  if (entity.disabled || !entity.sprite || entity.sprite.visible === false) {
    return [];
  }

  const position = entity.transform?.position ?? { x: 0, y: 0 };
  const scale = entity.transform?.scale ?? { x: 1, y: 1 };
  const size = entity.sprite.size ?? { x: 0.1, y: 0.1 };
  const spriteColor = entity.sprite.color ?? { r: 1, g: 1, b: 1, a: 1 };

  return [
    {
      entityId: entity.id,
      ...(entity.name === undefined ? {} : { label: entity.name }),
      layer: entity.sprite.layer ?? 0,
      position,
      rotation: entity.transform?.rotation ?? 0,
      scale,
      size,
      color: {
        r: spriteColor.r,
        g: spriteColor.g,
        b: spriteColor.b,
        a: spriteColor.a ?? entity.sprite.opacity ?? 1,
      },
    },
  ];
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
      color: { r: 0.08, g: 0.12, b: 0.22, a: 0.85 },
      layer: -10,
    }),
    createSpriteEntity({
      id: "paddle",
      name: "Player paddle",
      position: { x: state.paddleX, y: -0.78 },
      size: { x: 0.46, y: 0.08 },
      color: { r: 0.16, g: 0.8, b: 1, a: 1 },
      layer: 2,
    }),
    createSpriteEntity({
      id: "ball",
      name: "Ball",
      position: state.ball,
      size: { x: 0.12, y: 0.12 },
      color: { r: 1, g: 0.8, b: 0.2, a: 1 },
      layer: 4,
    }),
  ];

  return {
    entities,
    score: state.score,
    lives: state.lives,
    status: state.status,
  };
}

function normalizeDeltaSeconds(delta: number, maxDeltaSeconds: number): number {
  const seconds = delta > 1 ? delta / 1000 : delta;
  return Math.min(Math.max(seconds, 0), maxDeltaSeconds);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function now(): number {
  return typeof performance === "undefined" ? Date.now() : performance.now();
}

function scheduleFrame(callback: FrameRequestCallback): number {
  if (typeof requestAnimationFrame === "function") {
    return requestAnimationFrame(callback);
  }
  return setTimeout(() => callback(now()), 1000 / 60) as unknown as number;
}

function cancelFrame(handle: number): void {
  if (typeof cancelAnimationFrame === "function") {
    cancelAnimationFrame(handle);
    return;
  }
  clearTimeout(handle as unknown as ReturnType<typeof setTimeout>);
}

function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}
