export interface PointerState {
  readonly x: number;
  readonly y: number;
  readonly down: boolean;
}

export class InputState {
  private readonly held = new Set<string>();
  private readonly pressedThisFrame = new Set<string>();
  private readonly releasedThisFrame = new Set<string>();
  private pointerState: PointerState = { x: 0, y: 0, down: false };

  keyDown(code: string): void {
    if (!this.held.has(code)) this.pressedThisFrame.add(code);
    this.held.add(code);
  }

  keyUp(code: string): void {
    if (this.held.has(code)) this.releasedThisFrame.add(code);
    this.held.delete(code);
  }

  blur(): void {
    for (const code of this.held) this.releasedThisFrame.add(code);
    this.held.clear();
    this.pointerState = { ...this.pointerState, down: false };
  }

  setPointer(x: number, y: number, down = this.pointerState.down): void {
    this.pointerState = { x, y, down };
  }

  isHeld(code: string): boolean {
    return this.held.has(code);
  }
  wasPressed(code: string): boolean {
    return this.pressedThisFrame.has(code);
  }
  wasReleased(code: string): boolean {
    return this.releasedThisFrame.has(code);
  }
  pointer(): PointerState {
    return this.pointerState;
  }
  heldKeys(): string[] {
    return [...this.held].sort();
  }

  nextFrame(): void {
    this.pressedThisFrame.clear();
    this.releasedThisFrame.clear();
  }

  beginFrame(): void {
    this.nextFrame();
  }

  snapshot(): InputSnapshot {
    return snapshotInput(this);
  }
}

export interface KeyboardTarget {
  addEventListener(
    type: "keydown" | "keyup" | "blur",
    listener: (event: KeyboardEvent | Event) => void,
  ): void;
  removeEventListener(
    type: "keydown" | "keyup" | "blur",
    listener: (event: KeyboardEvent | Event) => void,
  ): void;
}

export function bindKeyboardInput(
  input: InputState,
  target: KeyboardTarget,
): () => void {
  const onDown = (event: KeyboardEvent | Event) =>
    input.keyDown((event as KeyboardEvent).code);
  const onUp = (event: KeyboardEvent | Event) =>
    input.keyUp((event as KeyboardEvent).code);
  const onBlur = () => input.blur();
  target.addEventListener("keydown", onDown);
  target.addEventListener("keyup", onUp);
  target.addEventListener("blur", onBlur);
  return () => {
    target.removeEventListener("keydown", onDown);
    target.removeEventListener("keyup", onUp);
    target.removeEventListener("blur", onBlur);
  };
}

export function createInputState(): InputState {
  return new InputState();
}

export interface InputSnapshot {
  readonly heldKeys: readonly string[];
  readonly pressedKeys: readonly string[];
  readonly releasedKeys: readonly string[];
  readonly pointer: {
    readonly x: number;
    readonly y: number;
    readonly buttons: readonly number[];
    readonly moved: boolean;
  };
}

export interface DomInputTarget {
  addEventListener(
    type: string,
    listener: EventListener,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListener,
    options?: EventListenerOptions,
  ): void;
}

export interface DomInputBinding {
  readonly state: InputState;
  dispose(): void;
}

export function createMovementVector(
  input: InputState | InputSnapshot,
  bindings: Partial<Record<"left" | "right" | "up" | "down", string>> = {},
): { readonly x: number; readonly y: number } {
  const held = new Set(
    input instanceof InputState ? input.heldKeys() : input.heldKeys,
  );
  const left = bindings.left ?? "ArrowLeft";
  const right = bindings.right ?? "ArrowRight";
  const up = bindings.up ?? "ArrowUp";
  const down = bindings.down ?? "ArrowDown";
  return {
    x: (held.has(right) ? 1 : 0) - (held.has(left) ? 1 : 0),
    y: (held.has(down) ? 1 : 0) - (held.has(up) ? 1 : 0),
  };
}

export function attachDomInput(
  target: DomInputTarget,
  state = createInputState(),
): DomInputBinding {
  const onKeyDown: EventListener = (event) => {
    const keyboard = event as KeyboardEvent;
    state.keyDown(keyboard.code || keyboard.key);
  };
  const onKeyUp: EventListener = (event) => {
    const keyboard = event as KeyboardEvent;
    state.keyUp(keyboard.code || keyboard.key);
  };
  const onPointerMove: EventListener = (event) => {
    const pointer = event as PointerEvent;
    state.setPointer(pointer.clientX, pointer.clientY);
  };
  const onPointerDown: EventListener = (event) => {
    const pointer = event as PointerEvent;
    state.setPointer(pointer.clientX, pointer.clientY, true);
  };
  const onPointerUp: EventListener = (event) => {
    const pointer = event as PointerEvent;
    state.setPointer(pointer.clientX, pointer.clientY, false);
  };
  const onBlur: EventListener = () => state.blur();
  target.addEventListener("keydown", onKeyDown);
  target.addEventListener("keyup", onKeyUp);
  target.addEventListener("pointermove", onPointerMove);
  target.addEventListener("pointerdown", onPointerDown);
  target.addEventListener("pointerup", onPointerUp);
  target.addEventListener("blur", onBlur);
  return {
    state,
    dispose() {
      target.removeEventListener("keydown", onKeyDown);
      target.removeEventListener("keyup", onKeyUp);
      target.removeEventListener("pointermove", onPointerMove);
      target.removeEventListener("pointerdown", onPointerDown);
      target.removeEventListener("pointerup", onPointerUp);
      target.removeEventListener("blur", onBlur);
    },
  };
}

export function snapshotInput(input: InputState): InputSnapshot {
  const pointer = input.pointer();
  return {
    heldKeys: input.heldKeys(),
    pressedKeys: [],
    releasedKeys: [],
    pointer: {
      x: pointer.x,
      y: pointer.y,
      buttons: pointer.down ? [0] : [],
      moved: false,
    },
  };
}
