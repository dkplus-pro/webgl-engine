import type { Entity, World } from "@webgl-engine/core";
import { defineComponent } from "@webgl-engine/core";
import type { ColorRGBA, Mat4, Transform3D, Vec3 } from "@webgl-engine/math";
import { color, composeMat4, lookAtMat4, perspectiveMat4, transform, vec3 } from "@webgl-engine/math";

export interface Camera {
  readonly fovRadians: number;
  readonly aspect: number;
  readonly near: number;
  readonly far: number;
  readonly target: Vec3;
}

export interface Mesh {
  readonly id: string;
  readonly vertices: readonly number[];
  readonly indices?: readonly number[];
}

export interface Material {
  readonly color: ColorRGBA;
  readonly textureId?: string;
  readonly wireframe?: boolean;
}

export interface RenderCommand {
  readonly entity: Entity;
  readonly mesh: Mesh;
  readonly material: Material;
  readonly modelMatrix: Mat4;
}

export interface RenderPacket {
  readonly camera?: {
    readonly projectionMatrix: Mat4;
    readonly viewMatrix: Mat4;
  };
  readonly commands: readonly RenderCommand[];
}

export const TransformComponent = defineComponent<Transform3D>("scene.Transform");
export const CameraComponent = defineComponent<Camera>("scene.Camera");
export const MeshComponent = defineComponent<Mesh>("scene.Mesh");
export const MaterialComponent = defineComponent<Material>("scene.Material");

export function createTransform(partial: Partial<Transform3D> = {}): Transform3D {
  return transform(partial);
}

export function createPerspectiveCamera(partial: Partial<Camera> = {}): Camera {
  return {
    fovRadians: partial.fovRadians ?? Math.PI / 3,
    aspect: partial.aspect ?? 16 / 9,
    near: partial.near ?? 0.1,
    far: partial.far ?? 100,
    target: partial.target ?? vec3(0, 0, 0),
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
  const transform: Transform2DComponent = {
    position: options.position,
    ...(options.rotation === undefined ? {} : { rotation: options.rotation }),
    ...(options.scale === undefined ? {} : { scale: options.scale }),
  };
  const sprite: Sprite2DComponent = {
    size: options.size,
    color: options.color,
    ...(options.layer === undefined ? {} : { layer: options.layer }),
    ...(options.visible === undefined ? {} : { visible: options.visible }),
  };

  return {
    id: options.id,
    ...(options.name === undefined ? {} : { name: options.name }),
    transform,
    sprite,
  };
}

export function createCubeMesh(id = "cube"): Mesh {
  return {
    id,
    vertices: [
      -1, -1, -1, 1, -1, -1, 1, 1, -1, -1, 1, -1,
      -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1,
    ],
    indices: [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 3, 2, 6, 3, 6, 7, 1, 5, 6, 1, 6, 2, 0, 3, 7, 0, 7, 4],
  };
}

export function createQuadMesh(id = "quad"): Mesh {
  return { id, vertices: [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], indices: [0, 1, 2, 0, 2, 3] };
}

export function extractRenderPacket(world: World): RenderPacket {
  const cameraEntity = world.query([TransformComponent, CameraComponent])[0];
  const cameraTransform = cameraEntity ? world.getComponent(cameraEntity, TransformComponent) : undefined;
  const camera = cameraEntity ? world.getComponent(cameraEntity, CameraComponent) : undefined;
  const commands = world.query([TransformComponent, MeshComponent, MaterialComponent]).map((entity) => {
    const entityTransform = world.getComponent(entity, TransformComponent);
    const mesh = world.getComponent(entity, MeshComponent);
    const material = world.getComponent(entity, MaterialComponent);
    if (!entityTransform || !mesh || !material) {
      throw new Error(`Entity ${entity} lost render components during extraction.`);
    }
    return { entity, mesh, material, modelMatrix: composeMat4(entityTransform) };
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

  const packet: RenderPacket2D = {
    entityId: entity.id,
    ...(entity.name === undefined ? {} : { label: entity.name }),
    layer: sprite.layer ?? 0,
    position: applyCamera(position, camera),
    rotation: transform?.rotation ?? 0,
    scale,
    size: sprite.size ?? DEFAULT_SIZE,
    color: normalizeColor(sprite.color, sprite.opacity),
  };

  return [packet];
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
    ...(camera && cameraTransform ? { camera: {
      projectionMatrix: perspectiveMat4(camera.fovRadians, camera.aspect, camera.near, camera.far),
      viewMatrix: lookAtMat4(cameraTransform.position, camera.target),
    } } : {}),
    commands,
  };
}

export function spawnRenderableCube(world: World, options: { readonly position?: Vec3; readonly color?: ColorRGBA } = {}): Entity {
  const entity = world.createEntity();
  world.addComponent(entity, TransformComponent, createTransform({ position: options.position ?? vec3() }));
  world.addComponent(entity, MeshComponent, createCubeMesh(`cube-${entity}`));
  world.addComponent(entity, MaterialComponent, createMaterial(options.color === undefined ? {} : { color: options.color }));
  return entity;
}
