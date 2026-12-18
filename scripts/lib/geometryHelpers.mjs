import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Deterministic 2D value/FBM noise for repeatable terrain & rock strata sculpting.
 */
export function hash2D(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function noise2D(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm2D(x, y, octaves = 4) {
  let value = 0;
  let amplitude = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i += 1) {
    value += amplitude * (noise2D(x * freq, y * freq) * 2 - 1);
    freq *= 2.04;
    amplitude *= 0.5;
  }
  return value;
}

/**
 * Applies clean box/triplanar UVs to any BufferGeometry so PBR stone/rock textures
 * wrap without distortion across vertical walls, beveled moldings, and horizontal roofs.
 */
export function applyTriplanarUVs(geometry, uvScale = 0.25) {
  const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry;
  nonIndexed.computeVertexNormals();

  const pos = nonIndexed.getAttribute('position');
  const norm = nonIndexed.getAttribute('normal');
  const uvArray = new Float32Array(pos.count * 2);

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));

    let u = 0;
    let v = 0;
    if (ny >= nx && ny >= nz) {
      u = x * uvScale;
      v = z * uvScale;
    } else if (nx >= ny && nx >= nz) {
      u = z * uvScale;
      v = y * uvScale;
    } else {
      u = x * uvScale;
      v = y * uvScale;
    }

    uvArray[i * 2] = u;
    uvArray[i * 2 + 1] = v;
  }

  nonIndexed.setAttribute('uv', new THREE.BufferAttribute(uvArray, 2));
  return nonIndexed;
}

/**
 * Transforms and collects multiple geometries into one clean merged BufferGeometry.
 */
export function mergeParts(geometries, uvScale = 0.25) {
  const prepared = geometries.map((geo) => {
    const nonIdx = geo.index ? geo.toNonIndexed() : geo.clone();
    // Ensure consistent attributes before merging
    if (!nonIdx.getAttribute('normal')) nonIdx.computeVertexNormals();
    if (!nonIdx.getAttribute('uv')) {
      applyTriplanarUVs(nonIdx, uvScale);
    }
    // Strip vertex colors if mismatched across parts
    if (nonIdx.getAttribute('color')) nonIdx.deleteAttribute('color');
    if (nonIdx.getAttribute('tangent')) nonIdx.deleteAttribute('tangent');
    return nonIdx;
  });

  const merged = mergeGeometries(prepared, false);
  if (!merged) {
    throw new Error('mergeGeometries returned null — attribute mismatch');
  }
  return applyTriplanarUVs(merged, uvScale);
}

/**
 * Creates a symmetric Greek-cross 2D Shape (12 outer vertices) centered at (0,0).
 */
export function createGreekCrossShape(halfSpan, halfArmWidth) {
  const s = new THREE.Shape();
  const L = halfSpan;
  const W = halfArmWidth;

  s.moveTo(-W, L);
  s.lineTo(W, L);
  s.lineTo(W, W);
  s.lineTo(L, W);
  s.lineTo(L, -W);
  s.lineTo(W, -W);
  s.lineTo(W, -L);
  s.lineTo(-W, -L);
  s.lineTo(-W, -W);
  s.lineTo(-L, -W);
  s.lineTo(-L, W);
  s.lineTo(-W, W);
  s.closePath();
  return s;
}

/**
 * Extrudes a 2D shape vertically along +Y (sitting cleanly on Y=0..height).
 */
export function extrudeVertical(shape, height, bevelSize = 0.03, bevelThickness = 0.03) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: bevelSize > 0,
    bevelSegments: 2,
    steps: 1,
    bevelSize,
    bevelThickness,
    curveSegments: 12,
  });
  // Rotate from +Z extrusion to +Y upright
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/**
 * Creates a pointed ogee arch shape (characteristic of Lalibela upper windows).
 */
export function createOgeeArchShape(width, height) {
  const hw = width / 2;
  const springY = height * 0.56;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, springY);
  shape.bezierCurveTo(hw, height * 0.8, hw * 0.25, height * 0.86, 0, height);
  shape.bezierCurveTo(-hw * 0.25, height * 0.86, -hw, height * 0.8, -hw, springY);
  shape.closePath();
  return shape;
}

/**
 * Creates an Aksumite-style window frame with projecting corner ("monkey-head") squares.
 */
export function buildAksumiteWindowAssembly({
  width = 0.9,
  height = 1.25,
  frameDepth = 0.14,
  frameThickness = 0.11,
  recessMatParts,
  frameMatParts,
  position = [0, 0, 0],
  rotationY = 0,
}) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...position),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotationY),
    new THREE.Vector3(1, 1, 1)
  );

  // Dark carved stone recess interior
  const recess = new THREE.BoxGeometry(width - frameThickness * 1.4, height - frameThickness * 1.4, 0.08);
  recess.translate(0, 0, -0.02);
  recess.applyMatrix4(m);
  recessMatParts.push(recess);

  // Top & bottom horizontal lintels extending slightly past jambs
  const lintelW = width + frameThickness * 2.1;
  const topLintel = new THREE.BoxGeometry(lintelW, frameThickness, frameDepth);
  topLintel.translate(0, height / 2 - frameThickness / 2, frameDepth / 2 - 0.02);
  topLintel.applyMatrix4(m);
  frameMatParts.push(topLintel);

  const botSill = new THREE.BoxGeometry(lintelW, frameThickness, frameDepth);
  botSill.translate(0, -height / 2 + frameThickness / 2, frameDepth / 2 - 0.02);
  botSill.applyMatrix4(m);
  frameMatParts.push(botSill);

  // Left & right vertical jambs
  const jambH = height - frameThickness * 2;
  const leftJamb = new THREE.BoxGeometry(frameThickness, jambH, frameDepth * 0.85);
  leftJamb.translate(-width / 2 + frameThickness / 2, 0, frameDepth / 2 - 0.03);
  leftJamb.applyMatrix4(m);
  frameMatParts.push(leftJamb);

  const rightJamb = new THREE.BoxGeometry(frameThickness, jambH, frameDepth * 0.85);
  rightJamb.translate(width / 2 - frameThickness / 2, 0, frameDepth / 2 - 0.03);
  rightJamb.applyMatrix4(m);
  frameMatParts.push(rightJamb);

  // 4 signature Aksumite projecting corner beam ends ("monkey heads")
  const cornerSize = frameThickness * 1.55;
  const corners = [
    [-width / 2 - frameThickness * 0.3, height / 2 + frameThickness * 0.12],
    [width / 2 + frameThickness * 0.3, height / 2 + frameThickness * 0.12],
    [-width / 2 - frameThickness * 0.3, -height / 2 - frameThickness * 0.12],
    [width / 2 + frameThickness * 0.3, -height / 2 - frameThickness * 0.12],
  ];
  for (const [cx, cy] of corners) {
    const boss = new THREE.BoxGeometry(cornerSize, cornerSize, frameDepth * 1.25);
    boss.translate(cx, cy, frameDepth * 0.52);
    boss.applyMatrix4(m);
    frameMatParts.push(boss);
  }

  // Interior vertical & horizontal cross mullion inside window
  const vMullion = new THREE.BoxGeometry(frameThickness * 0.55, jambH, frameDepth * 0.45);
  vMullion.translate(0, 0, 0.02);
  vMullion.applyMatrix4(m);
  frameMatParts.push(vMullion);

  const hMullion = new THREE.BoxGeometry(width - frameThickness * 2, frameThickness * 0.55, frameDepth * 0.45);
  hMullion.translate(0, 0, 0.02);
  hMullion.applyMatrix4(m);
  frameMatParts.push(hMullion);
}

/**
 * Creates a displaced organic rock boulder using subdivided Icosahedron + multi-octave FBM noise.
 */
export function buildOrganicRock(radius = 1, seed = 1, squashY = 0.65) {
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i += 1) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n = fbm2D(vx * 1.4 + seed * 17.3, vz * 1.4 + vy * 1.1 + seed * 9.7, 3);
    const factor = 1 + n * 0.28;
    pos.setXYZ(i, vx * factor, vy * factor * squashY, vz * factor);
  }
  geo.computeVertexNormals();
  return applyTriplanarUVs(geo, 0.6);
}

/**
 * Builds a displaced terrain mesh from a custom height function `(x, z) => y`.
 */
export function buildTerrainMesh({ size = 40, segments = 110, heightFn, uvScale = 0.16 }) {
  const geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = heightFn(x, z);
    pos.setY(i, y);
  }
  geo.computeVertexNormals();
  return applyTriplanarUVs(geo, uvScale);
}
