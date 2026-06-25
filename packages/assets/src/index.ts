export type AssetState = "loading" | "ready" | "error" | "released";
export type AssetLoader<T> = (id: string) => Promise<T>;
export type AssetDisposer<T> = (asset: T) => void;

export interface AssetRecord<T> {
  readonly id: string;
  readonly state: AssetState;
  readonly asset?: T;
  readonly error?: Error;
  readonly refCount: number;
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

  constructor(private readonly loader: AssetLoader<T>, private readonly disposeAsset?: AssetDisposer<T>) {}

  load(id: string): Promise<T> {
    const existing = this.records.get(id);
    if (existing && existing.state !== "released") {
      existing.refCount += 1;
      if (existing.state === "ready" && existing.asset !== undefined) return Promise.resolve(existing.asset);
      if (existing.state === "error" && existing.error) return Promise.reject(existing.error);
      if (existing.promise) return existing.promise;
    }
    const record: MutableRecord<T> = { id, state: "loading", promise: undefined, asset: undefined, error: undefined, refCount: 1 };
    record.promise = this.loader(id).then((asset) => {
      record.asset = asset;
      record.state = "ready";
      return asset;
    }).catch((cause: unknown) => {
      record.error = cause instanceof Error ? cause : new Error(String(cause));
      record.state = "error";
      throw record.error;
    });
    this.records.set(id, record);
    return record.promise;
  }

  get(id: string): AssetRecord<T> | undefined {
    const record = this.records.get(id);
    return record ? snapshot(record) : undefined;
  }

  release(id: string): boolean {
    const record = this.records.get(id);
    if (!record || record.state === "released") return false;
    record.refCount = Math.max(0, record.refCount - 1);
    if (record.refCount > 0) return false;
    if (record.asset !== undefined) this.disposeAsset?.(record.asset);
    record.state = "released";
    record.asset = undefined;
    record.promise = undefined;
    return true;
  }

  clear(): void {
    for (const id of this.records.keys()) this.releaseFully(id);
    this.records.clear();
  }

  private releaseFully(id: string): void {
    const record = this.records.get(id);
    if (!record || record.state === "released") return;
    if (record.asset !== undefined) this.disposeAsset?.(record.asset);
    record.state = "released";
    record.asset = undefined;
    record.promise = undefined;
    record.refCount = 0;
  }
}

export function createJsonAssetLoader<T>(assets: Readonly<Record<string, T>>, fallback?: T): AssetLoader<T> {
  return async (id) => {
    if (Object.prototype.hasOwnProperty.call(assets, id)) return assets[id] as T;
    if (fallback !== undefined) return fallback;
    throw new Error(`Asset ${id} was not found.`);
  };
}

export function createMaterial(name: string, options: Omit<MaterialDescriptor, "name">): MaterialDescriptor {
  const material: MaterialDescriptor = {
    name,
    baseColor: options.baseColor,
    roughness: options.roughness ?? 1,
    metallic: options.metallic ?? 0,
  };

  if (options.texture !== undefined) {
    return { ...material, texture: options.texture };
  }

  return material;
}

type MutableAssetRecord<T> = {
  handle: AssetHandle<T>;
  state: AssetState;
  value?: T;
  error?: Error;
  refCount: number;
};

function freezeRecord<T>(record: MutableAssetRecord<T>): AssetRecord<T> {
  const frozen: AssetRecord<T> = {
    handle: record.handle,
    state: record.state,
    refCount: record.refCount,
  };

  if (record.value !== undefined) {
    return { ...frozen, value: record.value };
  }
  if (record.error !== undefined) {
    return { ...frozen, error: record.error };
  }

  return frozen;
}
