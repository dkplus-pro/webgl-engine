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

  isHeld(code: string): boolean { return this.held.has(code); }
  wasPressed(code: string): boolean { return this.pressedThisFrame.has(code); }
  wasReleased(code: string): boolean { return this.releasedThisFrame.has(code); }
  pointer(): PointerState { return this.pointerState; }
  heldKeys(): string[] { return [...this.held].sort(); }

  nextFrame(): void {
    this.pressedThisFrame.clear();
    this.releasedThisFrame.clear();
  }
}

export interface KeyboardTarget {
  addEventListener(type: "keydown" | "keyup" | "blur", listener: (event: KeyboardEvent | Event) => void): void;
  removeEventListener(type: "keydown" | "keyup" | "blur", listener: (event: KeyboardEvent | Event) => void): void;
}

export function bindKeyboardInput(input: InputState, target: KeyboardTarget): () => void {
  const onDown = (event: KeyboardEvent | Event) => input.keyDown((event as KeyboardEvent).code);
  const onUp = (event: KeyboardEvent | Event) => input.keyUp((event as KeyboardEvent).code);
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
