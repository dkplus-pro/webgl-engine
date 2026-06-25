export type InputPhase = "pressed" | "held" | "released" | "idle";

export interface PointerPosition {
  readonly x: number;
  readonly y: number;
}

export interface PointerSnapshot extends PointerPosition {
  readonly buttons: readonly number[];
  readonly moved: boolean;
}

export interface InputSnapshot {
  readonly heldKeys: readonly string[];
  readonly pressedKeys: readonly string[];
  readonly releasedKeys: readonly string[];
  readonly pointer: PointerSnapshot;
}

export interface DomInputTarget {
  addEventListener(type: string, listener: EventListener, options?: AddEventListenerOptions): void;
  removeEventListener(type: string, listener: EventListener, options?: EventListenerOptions): void;
}

export interface DomInputBinding {
  readonly state: InputState;
  dispose(): void;
}

export class InputState {
  private readonly heldKeys = new Set<string>();
  private readonly pressedKeys = new Set<string>();
  private readonly releasedKeys = new Set<string>();
  private readonly heldButtons = new Set<number>();
  private pointerPosition: PointerPosition = { x: 0, y: 0 };
  private pointerMoved = false;

  beginFrame(): void {
    this.pressedKeys.clear();
    this.releasedKeys.clear();
    this.pointerMoved = false;
  }

  keyDown(code: string): void {
    if (!this.heldKeys.has(code)) {
      this.pressedKeys.add(code);
    }
    this.heldKeys.add(code);
  }

  keyUp(code: string): void {
    if (this.heldKeys.delete(code)) {
      this.releasedKeys.add(code);
    }
  }

  blur(): void {
    for (const code of this.heldKeys) {
      this.releasedKeys.add(code);
    }
    this.heldKeys.clear();
    this.heldButtons.clear();
  }

  pointerMove(position: PointerPosition): void {
    this.pointerPosition = position;
    this.pointerMoved = true;
  }

  pointerDown(button: number, position = this.pointerPosition): void {
    this.pointerMove(position);
    this.heldButtons.add(button);
  }

  pointerUp(button: number, position = this.pointerPosition): void {
    this.pointerMove(position);
    this.heldButtons.delete(button);
  }

  keyPhase(code: string): InputPhase {
    if (this.pressedKeys.has(code)) {
      return "pressed";
    }
    if (this.releasedKeys.has(code)) {
      return "released";
    }
    if (this.heldKeys.has(code)) {
      return "held";
    }
    return "idle";
  }

  isKeyHeld(code: string): boolean {
    return this.heldKeys.has(code);
  }

  snapshot(): InputSnapshot {
    return {
      heldKeys: sorted(this.heldKeys),
      pressedKeys: sorted(this.pressedKeys),
      releasedKeys: sorted(this.releasedKeys),
      pointer: {
        x: this.pointerPosition.x,
        y: this.pointerPosition.y,
        buttons: sortedNumbers(this.heldButtons),
        moved: this.pointerMoved,
      },
    };
  }
}

export function createInputState(): InputState {
  return new InputState();
}

export function createMovementVector(
  input: InputState | InputSnapshot,
  bindings: Partial<Record<"left" | "right" | "up" | "down", string>> = {},
): { readonly x: number; readonly y: number } {
  const snapshot = input instanceof InputState ? input.snapshot() : input;
  const held = new Set(snapshot.heldKeys);
  const left = bindings.left ?? "ArrowLeft";
  const right = bindings.right ?? "ArrowRight";
  const up = bindings.up ?? "ArrowUp";
  const down = bindings.down ?? "ArrowDown";

  return {
    x: (held.has(right) ? 1 : 0) - (held.has(left) ? 1 : 0),
    y: (held.has(down) ? 1 : 0) - (held.has(up) ? 1 : 0),
  };
}

export function attachDomInput(target: DomInputTarget, state = createInputState()): DomInputBinding {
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
    state.pointerMove({ x: pointer.clientX, y: pointer.clientY });
  };
  const onPointerDown: EventListener = (event) => {
    const pointer = event as PointerEvent;
    state.pointerDown(pointer.button, { x: pointer.clientX, y: pointer.clientY });
  };
  const onPointerUp: EventListener = (event) => {
    const pointer = event as PointerEvent;
    state.pointerUp(pointer.button, { x: pointer.clientX, y: pointer.clientY });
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

function sorted(values: ReadonlySet<string>): string[] {
  return [...values].sort((a, b) => a.localeCompare(b));
}

function sortedNumbers(values: ReadonlySet<number>): number[] {
  return [...values].sort((a, b) => a - b);
}
