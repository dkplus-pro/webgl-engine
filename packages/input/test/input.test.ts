import { describe, expect, it } from "vitest";
import { createInputState } from "../src/index";

describe("@webgl-engine/input", () => {
  it("tracks pressed, held, released, and clears transient state", () => {
    const input = createInputState();
    input.keyDown("KeyW");
    expect(input.wasPressed("KeyW")).toBe(true);
    expect(input.isHeld("KeyW")).toBe(true);
    input.nextFrame();
    expect(input.wasPressed("KeyW")).toBe(false);
    input.keyUp("KeyW");
    expect(input.wasReleased("KeyW")).toBe(true);
    expect(input.isHeld("KeyW")).toBe(false);
  });

  it("prevents stuck keys on blur and tracks pointer", () => {
    const input = createInputState();
    input.keyDown("Space");
    input.setPointer(10, 20, true);
    input.blur();
    expect(input.wasReleased("Space")).toBe(true);
    expect(input.isHeld("Space")).toBe(false);
    expect(input.pointer()).toEqual({ x: 10, y: 20, down: false });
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
      listener(event as unknown as Event);
    }
  }
}
