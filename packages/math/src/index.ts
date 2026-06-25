export type Vec3 = readonly [number, number, number];
export type Quat = readonly [number, number, number, number];
export type Mat4 = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

export interface ColorRGBA {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

export interface Transform3D {
  readonly position: Vec3;
  readonly rotation: Quat;
  readonly scale: Vec3;
}

export const vec3 = (x = 0, y = 0, z = 0): Vec3 => [x, y, z];
export const quatIdentity = (): Quat => [0, 0, 0, 1];
export const mat4Identity = (): Mat4 => [
  1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1,
];
export const color = (r: number, g: number, b: number, a = 1): ColorRGBA => ({
  r,
  g,
  b,
  a,
});
export const transform = (partial: Partial<Transform3D> = {}): Transform3D => ({
  position: partial.position ?? vec3(),
  rotation: partial.rotation ?? quatIdentity(),
  scale: partial.scale ?? vec3(1, 1, 1),
});

export function addVec3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function subVec3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

export function scaleVec3(v: Vec3, scalar: number): Vec3 {
  return [v[0] * scalar, v[1] * scalar, v[2] * scalar];
}

export function dotVec3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function crossVec3(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export function lengthVec3(v: Vec3): number {
  return Math.hypot(v[0], v[1], v[2]);
}

export function normalizeVec3(v: Vec3): Vec3 {
  const length = lengthVec3(v);
  return length === 0 ? vec3() : scaleVec3(v, 1 / length);
}

export function quatFromAxisAngle(axis: Vec3, radians: number): Quat {
  const normalized = normalizeVec3(axis);
  const half = radians / 2;
  const s = Math.sin(half);
  return [
    normalized[0] * s,
    normalized[1] * s,
    normalized[2] * s,
    Math.cos(half),
  ];
}

export function multiplyQuat(a: Quat, b: Quat): Quat {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
}

export function multiplyMat4(a: Mat4, b: Mat4): Mat4 {
  const at = (matrix: Mat4, index: number): number => matrix[index] ?? 0;
  const out = new Array<number>(16).fill(0);
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      out[col * 4 + row] =
        at(a, 0 * 4 + row) * at(b, col * 4 + 0) +
        at(a, 1 * 4 + row) * at(b, col * 4 + 1) +
        at(a, 2 * 4 + row) * at(b, col * 4 + 2) +
        at(a, 3 * 4 + row) * at(b, col * 4 + 3);
    }
  }
  return out as unknown as Mat4;
}

export function translationMat4(v: Vec3): Mat4 {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, v[0], v[1], v[2], 1];
}

export function scaleMat4(v: Vec3): Mat4 {
  return [v[0], 0, 0, 0, 0, v[1], 0, 0, 0, 0, v[2], 0, 0, 0, 0, 1];
}

export function rotationMat4(q: Quat): Mat4 {
  const [x, y, z, w] = q;
  const x2 = x + x;
  const y2 = y + y;
  const z2 = z + z;
  const xx = x * x2;
  const xy = x * y2;
  const xz = x * z2;
  const yy = y * y2;
  const yz = y * z2;
  const zz = z * z2;
  const wx = w * x2;
  const wy = w * y2;
  const wz = w * z2;
  return [
    1 - (yy + zz),
    xy + wz,
    xz - wy,
    0,
    xy - wz,
    1 - (xx + zz),
    yz + wx,
    0,
    xz + wy,
    yz - wx,
    1 - (xx + yy),
    0,
    0,
    0,
    0,
    1,
  ];
}

export function composeMat4(t: Transform3D): Mat4 {
  return multiplyMat4(
    translationMat4(t.position),
    multiplyMat4(rotationMat4(t.rotation), scaleMat4(t.scale)),
  );
}

export function perspectiveMat4(
  fovyRadians: number,
  aspect: number,
  near: number,
  far: number,
): Mat4 {
  if (aspect <= 0 || near <= 0 || far <= near) {
    throw new Error("Invalid perspective camera parameters.");
  }
  const f = 1 / Math.tan(fovyRadians / 2);
  const nf = 1 / (near - far);
  return [
    f / aspect,
    0,
    0,
    0,
    0,
    f,
    0,
    0,
    0,
    0,
    (far + near) * nf,
    -1,
    0,
    0,
    2 * far * near * nf,
    0,
  ];
}

export function lookAtMat4(
  eye: Vec3,
  target: Vec3,
  up: Vec3 = vec3(0, 1, 0),
): Mat4 {
  const z = normalizeVec3(subVec3(eye, target));
  const x = normalizeVec3(crossVec3(up, z));
  const y = crossVec3(z, x);
  return [
    x[0],
    y[0],
    z[0],
    0,
    x[1],
    y[1],
    z[1],
    0,
    x[2],
    y[2],
    z[2],
    0,
    -dotVec3(x, eye),
    -dotVec3(y, eye),
    -dotVec3(z, eye),
    1,
  ];
}

export function transformPoint(matrix: Mat4, point: Vec3): Vec3 {
  const [x, y, z] = point;
  const w = matrix[3] * x + matrix[7] * y + matrix[11] * z + matrix[15];
  const invW = w === 0 ? 1 : 1 / w;
  return [
    (matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12]) * invW,
    (matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13]) * invW,
    (matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14]) * invW,
  ];
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
