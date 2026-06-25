import type { Entity, World } from "@webgl-engine/core";
import { defineComponent } from "@webgl-engine/core";
import type { ColorRGBA, Mat4, Transform3D, Vec3 } from "@webgl-engine/math";
import {
  color,
  composeMat4,
  lookAtMat4,
  perspectiveMat4,
  transform,
  vec3,
} from "@webgl-engine/math";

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

export const TransformComponent =
  defineComponent<Transform3D>("scene.Transform");
export const CameraComponent = defineComponent<Camera>("scene.Camera");
export const MeshComponent = defineComponent<Mesh>("scene.Mesh");
export const MaterialComponent = defineComponent<Material>("scene.Material");

export function createTransform(
  partial: Partial<Transform3D> = {},
): Transform3D {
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

export function createMaterial(
  options: {
    readonly color?: ColorRGBA;
    readonly textureId?: string;
    readonly wireframe?: boolean;
  } = {},
): Material {
  return {
    color: options.color ?? color(0.2, 0.72, 0.95, 1),
    ...(options.textureId === undefined
      ? {}
      : { textureId: options.textureId }),
    ...(options.wireframe === undefined
      ? {}
      : { wireframe: options.wireframe }),
  };
}

export function createCubeMesh(id = "cube"): Mesh {
  return {
    id,
    vertices: [
      -1, -1, -1, 1, -1, -1, 1, 1, -1, -1, 1, -1, -1, -1, 1, 1, -1, 1, 1, 1, 1,
      -1, 1, 1,
    ],
    indices: [
      0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 3, 2, 6, 3, 6, 7, 1,
      5, 6, 1, 6, 2, 0, 3, 7, 0, 7, 4,
    ],
  };
}

export function createQuadMesh(id = "quad"): Mesh {
  return {
    id,
    vertices: [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0],
    indices: [0, 1, 2, 0, 2, 3],
  };
}

export function extractRenderPacket(world: World): RenderPacket {
  const cameraResult = world.query(TransformComponent, CameraComponent)[0];
  const cameraPayload = cameraResult
    ? createCameraPayload(
        cameraResult.components[0],
        cameraResult.components[1],
      )
    : undefined;

  const commands = world
    .query(TransformComponent, MeshComponent, MaterialComponent)
    .map(({ entity, components }) => ({
      entity,
      mesh: components[1],
      material: components[2],
      modelMatrix: composeMat4(components[0]),
    }));

  return {
    ...(cameraPayload === undefined ? {} : { camera: cameraPayload }),
    commands,
  };
}

export function spawnRenderableCube(
  world: World,
  options: { readonly position?: Vec3; readonly color?: ColorRGBA } = {},
): Entity {
  const entity = world.createEntity();
  world.addComponent(
    entity,
    TransformComponent,
    createTransform({ position: options.position ?? vec3() }),
  );
  world.addComponent(entity, MeshComponent, createCubeMesh(`cube-${entity}`));
  world.addComponent(
    entity,
    MaterialComponent,
    createMaterial(options.color === undefined ? {} : { color: options.color }),
  );
  return entity;
}

function createCameraPayload(
  transform3d: Transform3D,
  camera: Camera,
): NonNullable<RenderPacket["camera"]> {
  return {
    projectionMatrix: perspectiveMat4(
      camera.fovRadians,
      camera.aspect,
      camera.near,
      camera.far,
    ),
    viewMatrix: lookAtMat4(transform3d.position, camera.target),
  };
}
