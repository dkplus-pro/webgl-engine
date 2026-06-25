export type AssetState = "loading" | "ready" | "error" | "disposed";

export interface AssetHandle<T> {
  readonly id: string;
  readonly kind: string;
  readonly url: string;
  readonly __assetType?: T;
}

export interface AssetRecord<T = unknown> {
  readonly handle: AssetHandle<T>;
  readonly state: AssetState;
  readonly value?: T;
  readonly error?: Error;
  readonly refCount: number;
}

export interface AssetSnapshot {
  readonly total: number;
  readonly loading: number;
  readonly ready: number;
  readonly error: number;
  readonly disposed: number;
}

export interface AssetLoader<T> {
  readonly kind: string;
  load(url: string): Promise<T> | T;
  dispose?(value: T): void;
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
  readonly texture?: AssetHandle<TextureDescriptor>;
  readonly roughness?: number;
  readonly metallic?: number;
}

export class AssetError extends Error {
  constructor(message: string, readonly cause?: unknown) {
    super(message);
    this.name = "AssetError";
  }
}

export class AssetServer {
  private readonly loaders = new Map<string, AssetLoader<unknown>>();
  private readonly records = new Map<string, MutableAssetRecord<unknown>>();

  registerLoader<T>(loader: AssetLoader<T>): void {
    if (this.loaders.has(loader.kind)) {
      throw new AssetError(`Asset loader already registered for kind ${loader.kind}.`);
    }
    this.loaders.set(loader.kind, loader as AssetLoader<unknown>);
  }

  load<T>(kind: string, url: string): AssetHandle<T> {
    const loader = this.loaders.get(kind);
    if (!loader) {
      throw new AssetError(`No asset loader registered for kind ${kind}.`);
    }

    const id = `${kind}:${url}`;
    const existing = this.records.get(id) as MutableAssetRecord<T> | undefined;
    if (existing && existing.state !== "disposed") {
      existing.refCount += 1;
      return existing.handle;
    }

    const handle: AssetHandle<T> = { id, kind, url };
    const record: MutableAssetRecord<T> = {
      handle,
      state: "loading",
      refCount: 1,
    };
    this.records.set(id, record as MutableAssetRecord<unknown>);

    Promise.resolve()
      .then(() => loader.load(url) as Promise<T> | T)
      .then((value) => {
        if (record.state === "disposed") {
          loader.dispose?.(value);
          return;
        }
        record.value = value;
        record.state = "ready";
      })
      .catch((error: unknown) => {
        if (record.state === "disposed") {
          return;
        }
        record.error = toError(error);
        record.state = "error";
      });

    return handle;
  }

  get<T>(handle: AssetHandle<T>): AssetRecord<T> {
    const record = this.records.get(handle.id) as MutableAssetRecord<T> | undefined;
    if (!record) {
      throw new AssetError(`Unknown asset handle ${handle.id}.`);
    }
    return freezeRecord(record);
  }

  tryGet<T>(handle: AssetHandle<T>): AssetRecord<T> | undefined {
    const record = this.records.get(handle.id) as MutableAssetRecord<T> | undefined;
    return record ? freezeRecord(record) : undefined;
  }

  release<T>(handle: AssetHandle<T>): AssetRecord<T> {
    const record = this.records.get(handle.id) as MutableAssetRecord<T> | undefined;
    if (!record) {
      throw new AssetError(`Unknown asset handle ${handle.id}.`);
    }
    if (record.refCount > 0) {
      record.refCount -= 1;
    }
    if (record.refCount === 0 && record.state !== "disposed") {
      this.disposeRecord(record);
    }
    return freezeRecord(record);
  }

  snapshot(): AssetSnapshot {
    const counts = {
      total: this.records.size,
      loading: 0,
      ready: 0,
      error: 0,
      disposed: 0,
    };
    for (const record of this.records.values()) {
      counts[record.state] += 1;
    }
    return counts;
  }

  dispose(): void {
    for (const record of this.records.values()) {
      this.disposeRecord(record);
    }
  }

  private disposeRecord<T>(record: MutableAssetRecord<T>): void {
    const loader = this.loaders.get(record.handle.kind) as AssetLoader<T> | undefined;
    if (record.state === "ready" && record.value !== undefined) {
      loader?.dispose?.(record.value);
    }
    record.state = "disposed";
    record.refCount = 0;
  }
}

export function createAssetServer(loaders: readonly AssetLoader<unknown>[] = []): AssetServer {
  const server = new AssetServer();
  for (const loader of loaders) {
    server.registerLoader(loader);
  }
  return server;
}

export function createJsonAssetLoader<T>(assets: Readonly<Record<string, T>>): AssetLoader<T> {
  return {
    kind: "json",
    load(url: string): T {
      const value = assets[url];
      if (value === undefined) {
        throw new AssetError(`Missing json asset ${url}.`);
      }
      return value;
    },
  };
}

export function createMaterial(name: string, options: Omit<MaterialDescriptor, "name">): MaterialDescriptor {
  return {
    name,
    baseColor: options.baseColor,
    texture: options.texture,
    roughness: options.roughness ?? 1,
    metallic: options.metallic ?? 0,
  };
}

type MutableAssetRecord<T> = {
  handle: AssetHandle<T>;
  state: AssetState;
  value?: T;
  error?: Error;
  refCount: number;
};

function freezeRecord<T>(record: MutableAssetRecord<T>): AssetRecord<T> {
  return {
    handle: record.handle,
    state: record.state,
    value: record.value,
    error: record.error,
    refCount: record.refCount,
  };
}

function toError(error: unknown): Error {
  if (error instanceof Error) {
    return error;
  }
  return new Error(String(error));
}
