import type { World } from "@webgl-engine/core";

export interface DebugSnapshot {
  readonly entityCount: number;
  readonly systemNames: readonly string[];
  readonly frame: number;
  readonly deltaSeconds: number;
  readonly drawCalls?: number;
}

export interface OverlayState {
  readonly visible: boolean;
  readonly boundsVisible: boolean;
  readonly wireframeVisible: boolean;
}

export function createDebugSnapshot(input: {
  readonly world: World;
  readonly systemNames?: readonly string[];
  readonly frame?: number;
  readonly deltaSeconds?: number;
  readonly drawCalls?: number;
}): DebugSnapshot {
  return {
    entityCount: input.world.entityCount,
    systemNames: input.systemNames ?? [],
    frame: input.frame ?? 0,
    deltaSeconds: input.deltaSeconds ?? 0,
    ...(input.drawCalls === undefined ? {} : { drawCalls: input.drawCalls }),
  };
}

export function toggleOverlay(state: OverlayState, key: keyof OverlayState): OverlayState {
  return { ...state, [key]: !state[key] };
}

export const defaultOverlayState: OverlayState = Object.freeze({ visible: true, boundsVisible: false, wireframeVisible: false });
