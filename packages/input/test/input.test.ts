import { describe, expect, it } from "vitest";
import {
  attachDomInput,
  createInputState,
  createMovementVector,
  type DomInputTarget,
} from "../src/index";

describe("@webgl-engine/input", () => {
  it("tracks pressed, held, released, and frame transitions deterministically", () => {
    const input = createInputState();

    input.keyDown("KeyW");
    expect(input.keyPhase("KeyW")).toBe("pressed");
    expect(input.snapshot()).toMatchObject({
      heldKeys: ["KeyW"],
      pressedKeys: ["KeyW"],
      releasedKeys: [],
    });

    input.beginFrame();
    expect(input.keyPhase("KeyW")).toBe("held");

    input.keyUp("KeyW");
    expect(input.keyPhase("KeyW")).toBe("released");
    input.beginFrame();
    expect(input.keyPhase("KeyW")).toBe("idle");
  });

  it("computes movement vectors from arrow or custom bindings", () => {
    const input = createInputState();
    input.keyDown("ArrowRight");
    input.keyDown("ArrowUp");

    expect(createMovementVector(input)).toEqual({ x: 1, y: -1 });
    expect(createMovementVector(input, { right: "KeyD" })).toEqual({ x: 0, y: -1 });
  });

  it("clears stuck keys and buttons on blur", () => {
    const input = createInputState();
    input.keyDown("Space");
    input.pointerDown(0, { x: 10, y: 20 });
    input.blur();

    expect(input.snapshot()).toEqual({
      heldKeys: [],
      pressedKeys: ["Space"],
      releasedKeys: ["Space"],
      pointer: { x: 10, y: 20, buttons: [], moved: true },
    });
  });

  it("attaches and disposes DOM-style listeners without framework dependencies", () => {
    const target = new FakeTarget();
    const binding = attachDomInput(target);

    target.dispatch("keydown", { code: "KeyA", key: "a" });
    target.dispatch("pointermove", { clientX: 12, clientY: 34 });
    expect(binding.state.snapshot()).toMatchObject({
      heldKeys: ["KeyA"],
      pointer: { x: 12, y: 34, moved: true },
    });

    binding.dispose();
    target.dispatch("keyup", { code: "KeyA", key: "a" });
    expect(binding.state.isKeyHeld("KeyA")).toBe(true);
  });
});

class FakeTarget implements DomInputTarget {
  private readonly listeners = new Map<string, Set<EventListener>>();

  addEventListener(type: string, listener: EventListener): void {
    const listeners = this.listeners.get(type) ?? new Set<EventListener>();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type: string, listener: EventListener): void {
    this.listeners.get(type)?.delete(listener);
  }

  dispatch(type: string, event: Record<string, unknown>): void {
    for (const listener of this.listeners.get(type) ?? []) {
      listener(event as Event);
    }
  }
}
