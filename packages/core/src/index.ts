export type Entity = number;
export type ComponentType<T> = Readonly<{ name: string }>;
export type ResourceKey<T> = Readonly<{ name: string }>;
export type System = (world: World, deltaSeconds: number) => void;

interface EntityRecord {
  readonly components: Map<string, unknown>;
}

export function defineComponent<T>(name: string): ComponentType<T> {
  return Object.freeze({ name });
}

export function defineResource<T>(name: string): ResourceKey<T> {
  return Object.freeze({ name });
}

export class World {
  private nextEntity = 1;
  private readonly entities = new Map<Entity, EntityRecord>();
  private readonly resources = new Map<string, unknown>();

  createEntity(): Entity {
    const entity = this.nextEntity;
    this.nextEntity += 1;
    this.entities.set(entity, { components: new Map() });
    return entity;
  }

  destroyEntity(entity: Entity): boolean {
    return this.entities.delete(entity);
  }

  get entityCount(): number {
    return this.entities.size;
  }

  hasEntity(entity: Entity): boolean {
    return this.entities.has(entity);
  }

  addComponent<T>(entity: Entity, type: ComponentType<T>, value: T): this {
    this.requireEntity(entity).components.set(type.name, value);
    return this;
  }

  removeComponent<T>(entity: Entity, type: ComponentType<T>): boolean {
    return this.requireEntity(entity).components.delete(type.name);
  }

  getComponent<T>(entity: Entity, type: ComponentType<T>): T | undefined {
    return this.requireEntity(entity).components.get(type.name) as T | undefined;
  }

  hasComponent<T>(entity: Entity, type: ComponentType<T>): boolean {
    return this.requireEntity(entity).components.has(type.name);
  }

  query(types: readonly ComponentType<unknown>[]): Entity[] {
    const result: Entity[] = [];
    for (const [entity, record] of this.entities) {
      if (types.every((type) => record.components.has(type.name))) {
        result.push(entity);
      }
    }
    return result;
  }

  setResource<T>(key: ResourceKey<T>, value: T): this {
    this.resources.set(key.name, value);
    return this;
  }

  getResource<T>(key: ResourceKey<T>): T | undefined {
    return this.resources.get(key.name) as T | undefined;
  }

  clear(): void {
    this.entities.clear();
    this.resources.clear();
  }

  private requireEntity(entity: Entity): EntityRecord {
    const record = this.entities.get(entity);
    if (!record) {
      throw new Error(`Entity ${entity} does not exist.`);
    }
    return record;
  }
}

export class Schedule {
  private readonly systems: Array<{ readonly name: string; readonly system: System }> = [];

  addSystem(name: string, system: System): this {
    if (this.systems.some((entry) => entry.name === name)) {
      throw new Error(`System ${name} is already registered.`);
    }
    this.systems.push({ name, system });
    return this;
  }

  run(world: World, deltaSeconds: number): void {
    for (const { system } of this.systems) {
      system(world, deltaSeconds);
    }
  }

  listSystems(): string[] {
    return this.systems.map(({ name }) => name);
  }
}

export function createWorld(): World {
  return new World();
}

export function createSchedule(): Schedule {
  return new Schedule();
}
