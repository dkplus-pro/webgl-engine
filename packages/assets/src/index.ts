export type AssetState = "loading" | "ready" | "error" | "released";
export type AssetLoader<T> = (id: string) => Promise<T> | T;
export type AssetDisposer<T> = (asset: T) => void;

export interface AssetRecord<T> {
  readonly id: string;
  readonly state: AssetState;
  readonly asset?: T;
  readonly value?: T;
  readonly error?: Error;
  readonly refCount: number;
}

export interface AssetHandle<T = unknown> {
  readonly type: string;
  readonly id: string;
  readonly key: string;
  readonly __asset?: T;
}

export interface AssetServerSnapshot {
  readonly total: number;
  readonly loading: number;
  readonly ready: number;
  readonly error: number;
  readonly released: number;
}

export interface TextureDescriptor {
  readonly width: number;
  readonly height: number;
  readonly source: string;
  readonly colorSpace?: "srgb" | "linear";
}

export interface MaterialDescriptor {
  readonly name: string;
  readonly baseColor: readonly [number, number, number, number];
  readonly roughness: number;
  readonly metallic: number;
  readonly texture?: TextureDescriptor;
  readonly textureId?: string;
}

interface MutableRecord<T> {
  id: string;
  state: AssetState;
  promise: Promise<T> | undefined;
  asset: T | undefined;
  error: Error | undefined;
  refCount: number;
}

export class AssetCache<T> {
  private readonly records = new Map<string, MutableRecord<T>>();

  constructor(
    private readonly loader: AssetLoader<T>,
    private readonly disposeAsset?: AssetDisposer<T>,
  ) {}

  load(id: string): Promise<T> {
    const existing = this.records.get(id);
    if (existing && existing.state !== "released") {
      existing.refCount += 1;
      if (existing.state === "ready" && existing.asset !== undefined) {
        return Promise.resolve(existing.asset);
      }
      if (existing.state === "error" && existing.error) {
        return Promise.reject(existing.error);
      }
      if (existing.promise) {
        return existing.promise;
      }
    }

    const record: MutableRecord<T> = {
      id,
      state: "loading",
      promise: undefined,
      asset: undefined,
      error: undefined,
      refCount: 1,
    };

    record.promise = Promise.resolve()
      .then(() => this.loader(id))
      .then((asset) => {
        record.asset = asset;
        record.state = "ready";
        return asset;
      })
      .catch((cause: unknown) => {
        record.error =
          cause instanceof Error ? cause : new Error(String(cause));
        record.state = "error";
        throw record.error;
      });

    this.records.set(id, record);
    return record.promise;
  }

  get(id: string): AssetRecord<T> | undefined {
    const record = this.records.get(id);
    return record ? snapshotRecord(record) : undefined;
  }

  release(id: string): boolean {
    const record = this.records.get(id);
    if (!record || record.state === "released") {
      return false;
    }

    record.refCount = Math.max(0, record.refCount - 1);
    if (record.refCount > 0) {
      return false;
    }

    this.releaseFully(id);
    return true;
  }

  snapshot(): AssetServerSnapshot {
    return countRecords(this.records.values());
  }

  clear(): void {
    for (const id of this.records.keys()) {
      this.releaseFully(id);
    }
    this.records.clear();
  }

  private releaseFully(id: string): void {
    const record = this.records.get(id);
    if (!record || record.state === "released") {
      return;
    }
    if (record.asset !== undefined) {
      this.disposeAsset?.(record.asset);
    }
    record.state = "released";
    record.asset = undefined;
    record.promise = undefined;
    record.refCount = 0;
  }
}

export function createJsonAssetLoader<T>(
  assets: Readonly<Record<string, T>>,
  fallback?: T,
): AssetLoader<T> {
  return async (id) => {
    if (Object.prototype.hasOwnProperty.call(assets, id)) {
      return assets[id] as T;
    }
    if (fallback !== undefined) {
      return fallback;
    }
    throw new Error(`Asset ${id} was not found.`);
  };
}

export function createMaterial(
  name: string,
  options: Omit<MaterialDescriptor, "name" | "roughness" | "metallic"> &
    Partial<Pick<MaterialDescriptor, "roughness" | "metallic">>,
): MaterialDescriptor {
  return {
    name,
    baseColor: options.baseColor,
    roughness: options.roughness ?? 1,
    metallic: options.metallic ?? 0,
    ...(options.texture === undefined ? {} : { texture: options.texture }),
    ...(options.textureId === undefined
      ? {}
      : { textureId: options.textureId }),
  };
}

export function createAssetServer(
  loaders: readonly AssetLoader<unknown>[] = [],
): AssetServer {
  return new AssetServer(loaders);
}

export class AssetServer {
  private readonly loaders = new Map<string, AssetCache<unknown>>();

  constructor(loaders: readonly AssetLoader<unknown>[] = []) {
    loaders.forEach((loader, index) => {
      this.register(index === 0 ? "json" : `loader-${index}`, loader);
    });
  }

  register<T>(
    type: string,
    loader: AssetLoader<T>,
    disposer?: AssetDisposer<T>,
  ): this {
    this.loaders.set(
      type,
      new AssetCache(
        loader as AssetLoader<unknown>,
        disposer as AssetDisposer<unknown> | undefined,
      ),
    );
    return this;
  }

  load<T>(type: string, id: string): AssetHandle<T> {
    const cache = this.requireCache(type);
    cache.load(id).catch(() => undefined);
    return { type, id, key: `${type}:${id}` };
  }

  get<T>(handle: AssetHandle<T>): AssetRecord<T> {
    const record = this.requireCache(handle.type).get(handle.id);
    return (record ?? {
      id: handle.id,
      state: "loading",
      refCount: 0,
    }) as AssetRecord<T>;
  }

  release(handle: AssetHandle): boolean {
    const cache = this.loaders.get(handle.type);
    return cache?.release(handle.id) ?? false;
  }

  snapshot(): AssetServerSnapshot {
    const totals = {
      total: 0,
      loading: 0,
      ready: 0,
      error: 0,
      released: 0,
    };

    for (const cache of this.loaders.values()) {
      const next = cache.snapshot();
      totals.total += next.total;
      totals.loading += next.loading;
      totals.ready += next.ready;
      totals.error += next.error;
      totals.released += next.released;
    }

    return totals;
  }

  private requireCache(type: string): AssetCache<unknown> {
    const cache = this.loaders.get(type);
    if (!cache) {
      throw new Error(`Asset loader ${type} is not registered.`);
    }
    return cache;
  }
}

function snapshotRecord<T>(record: MutableRecord<T>): AssetRecord<T> {
  return {
    id: record.id,
    state: record.state,
    refCount: record.refCount,
    ...(record.asset === undefined
      ? {}
      : { asset: record.asset, value: record.asset }),
    ...(record.error === undefined ? {} : { error: record.error }),
  };
}

function countRecords(
  records: Iterable<MutableRecord<unknown>>,
): AssetServerSnapshot {
  const snapshot = {
    total: 0,
    loading: 0,
    ready: 0,
    error: 0,
    released: 0,
  };

  for (const record of records) {
    snapshot.total += 1;
    snapshot[record.state] += 1;
  }

  return snapshot;
}
