export type SceneEntityId = string | number;

export interface Vec2Like {
  readonly x: number;
  readonly y: number;
}

export interface ColorLike {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a?: number;
}

export interface Transform2DComponent {
  readonly position: Vec2Like;
  readonly rotation?: number;
  readonly scale?: Vec2Like;
}

export interface Sprite2DComponent {
  readonly size: Vec2Like;
  readonly color: ColorLike;
  readonly layer?: number;
  readonly visible?: boolean;
  readonly opacity?: number;
}

export interface Camera2DComponent {
  readonly target?: Vec2Like;
  readonly zoom?: number;
}

export interface SceneEntity {
  readonly id: SceneEntityId;
  readonly name?: string;
  readonly transform?: Transform2DComponent;
  readonly sprite?: Sprite2DComponent;
  readonly camera?: Camera2DComponent;
  readonly disabled?: boolean;
}

export interface RenderPacket2D {
  readonly entityId: SceneEntityId;
  readonly label?: string;
  readonly layer: number;
  readonly position: Vec2Like;
  readonly rotation: number;
  readonly scale: Vec2Like;
  readonly size: Vec2Like;
  readonly color: Required<ColorLike>;
}

export interface RenderExtractionOptions {
  readonly activeCameraId?: SceneEntityId;
  readonly camera?: Camera2DComponent;
}

export interface SceneWorld {
  upsert(entity: SceneEntity): void;
  remove(id: SceneEntityId): boolean;
  get(id: SceneEntityId): SceneEntity | undefined;
  list(): readonly SceneEntity[];
  extractRenderPackets(options?: RenderExtractionOptions): readonly RenderPacket2D[];
}

const DEFAULT_POSITION: Vec2Like = Object.freeze({ x: 0, y: 0 });
const DEFAULT_SCALE: Vec2Like = Object.freeze({ x: 1, y: 1 });
const DEFAULT_SIZE: Vec2Like = Object.freeze({ x: 1, y: 1 });
const DEFAULT_COLOR: Required<ColorLike> = Object.freeze({
  r: 1,
  g: 1,
  b: 1,
  a: 1,
});

export function createSceneWorld(initialEntities: readonly SceneEntity[] = []): SceneWorld {
  const entities = new Map<SceneEntityId, SceneEntity>();

  for (const entity of initialEntities) {
    entities.set(entity.id, entity);
  }

  return {
    upsert(entity: SceneEntity): void {
      entities.set(entity.id, entity);
    },
    remove(id: SceneEntityId): boolean {
      return entities.delete(id);
    },
    get(id: SceneEntityId): SceneEntity | undefined {
      return entities.get(id);
    },
    list(): readonly SceneEntity[] {
      return [...entities.values()];
    },
    extractRenderPackets(options?: RenderExtractionOptions): readonly RenderPacket2D[] {
      return extractRenderPackets([...entities.values()], options);
    },
  };
}

export function createSpriteEntity(options: {
  readonly id: SceneEntityId;
  readonly name?: string;
  readonly position: Vec2Like;
  readonly size: Vec2Like;
  readonly color: ColorLike;
  readonly layer?: number;
  readonly rotation?: number;
  readonly scale?: Vec2Like;
  readonly visible?: boolean;
}): SceneEntity {
  return {
    id: options.id,
    name: options.name,
    transform: {
      position: options.position,
      rotation: options.rotation,
      scale: options.scale,
    },
    sprite: {
      size: options.size,
      color: options.color,
      layer: options.layer,
      visible: options.visible,
    },
  };
}

export function extractRenderPackets(
  entities: readonly SceneEntity[],
  options: RenderExtractionOptions = {},
): readonly RenderPacket2D[] {
  const camera = resolveCamera(entities, options);
  const packets = entities.flatMap((entity) => extractEntityPacket(entity, camera));

  return packets.sort((left, right) => {
    const layerDelta = left.layer - right.layer;
    if (layerDelta !== 0) {
      return layerDelta;
    }
    return String(left.entityId).localeCompare(String(right.entityId));
  });
}

function extractEntityPacket(
  entity: SceneEntity,
  camera: Required<Camera2DComponent>,
): RenderPacket2D[] {
  if (entity.disabled || !entity.sprite || entity.sprite.visible === false) {
    return [];
  }

  const transform = entity.transform;
  const position = transform?.position ?? DEFAULT_POSITION;
  const scale = transform?.scale ?? DEFAULT_SCALE;
  const sprite = entity.sprite;

  return [
    {
      entityId: entity.id,
      label: entity.name,
      layer: sprite.layer ?? 0,
      position: applyCamera(position, camera),
      rotation: transform?.rotation ?? 0,
      scale,
      size: sprite.size ?? DEFAULT_SIZE,
      color: normalizeColor(sprite.color, sprite.opacity),
    },
  ];
}

function resolveCamera(
  entities: readonly SceneEntity[],
  options: RenderExtractionOptions,
): Required<Camera2DComponent> {
  if (options.camera) {
    return normalizeCamera(options.camera);
  }

  const activeCamera =
    options.activeCameraId === undefined
      ? entities.find((entity) => entity.camera)?.camera
      : entities.find((entity) => entity.id === options.activeCameraId)?.camera;

  return normalizeCamera(activeCamera ?? {});
}

function normalizeCamera(camera: Camera2DComponent): Required<Camera2DComponent> {
  return {
    target: camera.target ?? DEFAULT_POSITION,
    zoom: camera.zoom ?? 1,
  };
}

function applyCamera(position: Vec2Like, camera: Required<Camera2DComponent>): Vec2Like {
  return {
    x: (position.x - camera.target.x) * camera.zoom,
    y: (position.y - camera.target.y) * camera.zoom,
  };
}

function normalizeColor(
  color: ColorLike = DEFAULT_COLOR,
  opacity = color.a ?? DEFAULT_COLOR.a,
): Required<ColorLike> {
  return {
    r: clamp01(color.r),
    g: clamp01(color.g),
    b: clamp01(color.b),
    a: clamp01(opacity),
  };
}

function clamp01(value: number): number {
  if (Number.isNaN(value)) {
    return 0;
  }
  return Math.min(1, Math.max(0, value));
}
