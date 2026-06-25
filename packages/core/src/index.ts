export type Entity = number;

export interface ComponentType<T> {
  readonly id: symbol;
  readonly name: string;
  readonly kind: "component";
  readonly __value?: T;
}

export interface ResourceType<T> {
  readonly id: symbol;
  readonly name: string;
  readonly kind: "resource";
  readonly __value?: T;
}

export type ComponentValue<T> =
  T extends ComponentType<infer Value> ? Value : never;

export type QueryComponents<T extends readonly ComponentType<unknown>[]> = {
  readonly [Index in keyof T]: ComponentValue<T[Index]>;
};

export interface QueryResult<
  T extends readonly ComponentType<unknown>[] =
    readonly ComponentType<unknown>[],
> {
  readonly entity: Entity;
  readonly components: QueryComponents<T>;
}

export interface SystemContext {
  readonly world: World;
  readonly deltaTime: number;
  readonly elapsedTime: number;
  readonly step: number;
}

export type System = (context: SystemContext) => void;
export type LegacySystem = (world: World, deltaTime: number) => void;

export interface ScheduledSystem {
  readonly label: string;
  readonly run: System;
}

export interface EventReader<T> {
  readonly events: readonly T[];
  clear(): void;
}

export class EventQueue<T> implements EventReader<T> {
  private readonly pending: T[] = [];

  publish(event: T): void {
    this.pending.push(event);
  }

  get events(): readonly T[] {
    return [...this.pending];
  }

  drain(): readonly T[] {
    const events = [...this.pending];
    this.pending.length = 0;
    return events;
  }

  clear(): void {
    this.pending.length = 0;
  }
}

export function createEventQueue<T>(): EventQueue<T> {
  return new EventQueue<T>();
}

export class ECSCoreError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ECSCoreError";
  }
}

export function createComponentType<T>(name: string): ComponentType<T> {
  assertName(name, "component");
  return { id: Symbol(name), name, kind: "component" };
}

export const defineComponent = createComponentType;

export function createResourceType<T>(name: string): ResourceType<T> {
  assertName(name, "resource");
  return { id: Symbol(name), name, kind: "resource" };
}

export const defineResource = createResourceType;

export function createWorld(): World {
  return new World();
}

export function createSchedule(): Schedule {
  return new Schedule();
}

export class World {
  private nextEntityId = 1;
  private readonly aliveEntities = new Set<Entity>();
  private readonly componentStores = new Map<symbol, Map<Entity, unknown>>();
  private readonly resources = new Map<symbol, unknown>();

  createEntity(): Entity {
    const entity = this.nextEntityId as Entity;
    this.nextEntityId += 1;
    this.aliveEntities.add(entity);
    return entity;
  }

  destroyEntity(entity: Entity): boolean {
    if (!this.aliveEntities.delete(entity)) {
      return false;
    }

    for (const store of this.componentStores.values()) {
      store.delete(entity);
    }
    return true;
  }

  hasEntity(entity: Entity): boolean {
    return this.aliveEntities.has(entity);
  }

  get entityCount(): number {
    return this.aliveEntities.size;
  }

  entities(): readonly Entity[] {
    return [...this.aliveEntities].sort(compareEntity);
  }

  clear(): void {
    this.aliveEntities.clear();
    this.componentStores.clear();
    this.resources.clear();
  }

  addComponent<T>(entity: Entity, type: ComponentType<T>, component: T): this {
    this.assertEntityAlive(entity);
    this.storeFor(type).set(entity, component);
    return this;
  }

  getComponent<T>(entity: Entity, type: ComponentType<T>): T | undefined {
    if (!this.hasEntity(entity)) {
      return undefined;
    }
    return this.storeFor(type).get(entity) as T | undefined;
  }

  requireComponent<T>(entity: Entity, type: ComponentType<T>): T {
    const component = this.getComponent(entity, type);
    if (component === undefined) {
      throw new ECSCoreError(
        `Entity ${entity} does not have component ${type.name}.`,
      );
    }
    return component;
  }

  hasComponent<T>(entity: Entity, type: ComponentType<T>): boolean {
    return this.getComponent(entity, type) !== undefined;
  }

  removeComponent<T>(entity: Entity, type: ComponentType<T>): boolean {
    return this.storeFor(type).delete(entity);
  }

  query<T extends readonly ComponentType<unknown>[]>(
    types: T,
  ): readonly Entity[];
  query<T extends readonly ComponentType<unknown>[]>(
    ...types: T
  ): readonly QueryResult<T>[];
  query<T extends readonly ComponentType<unknown>[]>(
    ...input: [T] | T
  ): readonly Entity[] | readonly QueryResult<T>[] {
    const arrayMode = Array.isArray(input[0]);
    const types = (
      arrayMode ? input[0] : input
    ) as readonly ComponentType<unknown>[];

    if (types.length === 0) {
      return arrayMode
        ? this.entities()
        : this.entities().map((entity) => ({
            entity,
            components: [] as unknown as QueryComponents<T>,
          }));
    }

    const firstType = types[0] as ComponentType<unknown>;
    const remainingTypes = types.slice(1);
    const firstStore = this.storeFor(firstType);
    const matchingEntities: Entity[] = [];
    const results: QueryResult<T>[] = [];

    for (const entity of [...firstStore.keys()].sort(compareEntity)) {
      if (!this.hasEntity(entity)) {
        continue;
      }

      const componentValues: unknown[] = [firstStore.get(entity)];
      let matches = true;

      for (const type of remainingTypes) {
        const component = this.storeFor(type).get(entity);
        if (component === undefined) {
          matches = false;
          break;
        }
        componentValues.push(component);
      }

      if (matches) {
        matchingEntities.push(entity);
        results.push({
          entity,
          components: componentValues as QueryComponents<T>,
        });
      }
    }

    return arrayMode ? matchingEntities : results;
  }

  setResource<T>(type: ResourceType<T>, value: T): this {
    this.resources.set(type.id, value);
    return this;
  }

  getResource<T>(type: ResourceType<T>): T | undefined {
    return this.resources.get(type.id) as T | undefined;
  }

  requireResource<T>(type: ResourceType<T>): T {
    const value = this.getResource(type);
    if (value === undefined) {
      throw new ECSCoreError(`Resource ${type.name} is not set.`);
    }
    return value;
  }

  removeResource<T>(type: ResourceType<T>): boolean {
    return this.resources.delete(type.id);
  }

  private storeFor<T>(type: ComponentType<T>): Map<Entity, T> {
    let store = this.componentStores.get(type.id) as Map<Entity, T> | undefined;
    if (!store) {
      store = new Map<Entity, T>();
      this.componentStores.set(type.id, store);
    }
    return store;
  }

  private assertEntityAlive(entity: Entity): void {
    if (!this.hasEntity(entity)) {
      throw new ECSCoreError(`Entity ${entity} is not alive in this world.`);
    }
  }
}

export class Schedule {
  private readonly systems: ScheduledSystem[] = [];
  private elapsedTime = 0;
  private stepCount = 0;

  addSystem(label: string, run: System): this;
  addSystem(label: string, run: LegacySystem): this;
  addSystem(label: string, run: System | LegacySystem): this {
    assertName(label, "system");
    const wrapped: System = (context) => {
      if (run.length >= 2) {
        (run as LegacySystem)(context.world, context.deltaTime);
        return;
      }
      (run as System)(context);
    };
    this.systems.push({ label, run: wrapped });
    return this;
  }

  get size(): number {
    return this.systems.length;
  }

  systemLabels(): readonly string[] {
    return this.systems.map((system) => system.label);
  }

  run(world: World, deltaTime: number): void {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) {
      throw new ECSCoreError(
        "Schedule deltaTime must be a finite non-negative number.",
      );
    }

    this.elapsedTime += deltaTime;
    this.stepCount += 1;

    const context: SystemContext = {
      world,
      deltaTime,
      elapsedTime: this.elapsedTime,
      step: this.stepCount,
    };

    for (const system of this.systems) {
      system.run(context);
    }
  }
}

function assertName(name: string, kind: string): void {
  if (name.trim().length === 0) {
    throw new ECSCoreError(`ECS ${kind} name must not be empty.`);
  }
}

function compareEntity(a: Entity, b: Entity): number {
  return a - b;
}
