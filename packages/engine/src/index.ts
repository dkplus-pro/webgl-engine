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
  return new Engine(options);
}

function scheduleFrame(callback: FrameRequestCallback): number {
  if (typeof globalThis.requestAnimationFrame === "function") return globalThis.requestAnimationFrame(callback);
  return globalThis.setTimeout(() => callback(Date.now()), 16) as unknown as number;
}

function cancelFrame(handle: number): void {
  if (typeof globalThis.cancelAnimationFrame === "function") globalThis.cancelAnimationFrame(handle);
  else globalThis.clearTimeout(handle);
}
