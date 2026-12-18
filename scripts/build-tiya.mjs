import path from 'node:path';
import * as THREE from 'three';
import { Document } from '@gltf-transform/core';
import {
  buildOrganicRock,
  buildTerrainMesh,
  fbm2D,
  mergeParts,
} from './lib/geometryHelpers.mjs';
import {
  addGeometryNode,
  createPBRMaterial,
  exportOptimizedGLB,
} from './lib/glbCompiler.mjs';

/**
 * Generates an upright sculpted volcanic basalt Tiya monolith with subtle stone
 * asymmetry, stone funerary ring base, and optional carved sword/emblem low reliefs.
 */
function buildTiyaMonolith({
  height = 4.6,
  width = 1.05,
  thickness = 0.38,
  position = [0, 0, 0],
  rotY = 0,
  tiltX = 0,
  tiltZ = 0,
  hasSwordRelief = true,
  numSwords = 7,
  stoneParts,
  reliefParts,
}) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...position),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, rotY, tiltZ)),
    new THREE.Vector3(1, 1, 1)
  );

  // Irregular hand-hewn tapered monolith silhouette
  const slab = new THREE.BoxGeometry(width, height, thickness, 6, 14, 2);
  const pos = slab.getAttribute('position');
  for (let i = 0; i < pos.count; i += 1) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const t = (py + height / 2) / height;

    // Slight rounding near summit + natural carved rock chisel unevenness
    const topRound = t > 0.85 ? Math.cos(((t - 0.85) / 0.15) * (Math.PI / 2)) * 0.45 + 0.55 : 1;
    const widthCurve = (1 - t * 0.12) * topRound;
    const stoneNoise = fbm2D(px * 3.1 + py * 1.6, pz * 3.1 + position[0], 3) * 0.045;

    pos.setXYZ(i, px * widthCurve + stoneNoise, py, pz + stoneNoise * 0.6);
  }
  slab.computeVertexNormals();
  slab.translate(0, height / 2 - 0.2, 0);
  slab.applyMatrix4(m);
  stoneParts.push(slab);

  // Funerary basal stone ring around stele footing
  for (let k = 0; k < 6; k += 1) {
    const ang = (k / 6) * Math.PI * 2;
    const cobble = buildOrganicRock(0.24, k + Math.round(position[0] * 10), 0.55);
    cobble.translate(Math.cos(ang) * (width * 0.65), 0.06, Math.sin(ang) * (width * 0.55));
    cobble.applyMatrix4(m);
    stoneParts.push(cobble);
  }

  // Carved low-relief ceremonial swords & iconic branched Tiya emblem on front (+Z)
  if (hasSwordRelief) {
    const zFront = thickness / 2 + 0.03;

    // Row of vertical low-relief swords (points facing up, crossguards below)
    const rowY = height * 0.62;
    for (let s = 0; s < numSwords; s += 1) {
      const sx = -width * 0.34 + (s / Math.max(numSwords - 1, 1)) * (width * 0.68);
      const bladeH = height * 0.2;

      const blade = new THREE.BoxGeometry(0.048, bladeH, 0.05);
      blade.translate(sx, rowY + bladeH * 0.35, zFront);
      blade.applyMatrix4(m);
      reliefParts.push(blade);

      const guard = new THREE.BoxGeometry(0.11, 0.035, 0.055);
      guard.translate(sx, rowY - bladeH * 0.14, zFront);
      guard.applyMatrix4(m);
      reliefParts.push(guard);

      const pommel = new THREE.CylinderGeometry(0.025, 0.025, 0.055, 8);
      pommel.rotateX(Math.PI / 2);
      pommel.translate(sx, rowY - bladeH * 0.25, zFront);
      pommel.applyMatrix4(m);
      reliefParts.push(pommel);
    }

    // Iconic horizontal dividing molding + mysterious W-branched emblem & circle below
    const divider = new THREE.BoxGeometry(width * 0.72, 0.055, 0.055);
    divider.translate(0, height * 0.44, zFront);
    divider.applyMatrix4(m);
    reliefParts.push(divider);

    const emblemStem = new THREE.BoxGeometry(0.075, height * 0.14, 0.055);
    emblemStem.translate(0, height * 0.33, zFront);
    emblemStem.applyMatrix4(m);
    reliefParts.push(emblemStem);

    const emblemArms = new THREE.BoxGeometry(width * 0.46, 0.065, 0.055);
    emblemArms.translate(0, height * 0.3, zFront);
    emblemArms.applyMatrix4(m);
    reliefParts.push(emblemArms);

    const ringCircle = new THREE.TorusGeometry(width * 0.13, 0.032, 8, 18);
    ringCircle.translate(0, height * 0.2, zFront);
    ringCircle.applyMatrix4(m);
    reliefParts.push(ringCircle);
  }
}

export async function buildTiyaModel() {
  const doc = new Document();
  const scene = doc.createScene('Tiya_Megalithic_Site');

  const basaltMat = await createPBRMaterial(doc, {
    name: 'Tiya_Weathered_Basalt',
    polyhavenId: 'dark_rock_02',
    tint: [0.85, 0.82, 0.76],
    roughnessFactor: 0.9,
    normalScale: 1.4,
  });

  const reliefMat = await createPBRMaterial(doc, {
    name: 'Tiya_Carved_Relief',
    polyhavenId: 'granite_wall',
    tint: [0.95, 0.88, 0.78],
    roughnessFactor: 0.84,
    normalScale: 1.3,
  });

  const meadowTerrainMat = await createPBRMaterial(doc, {
    name: 'Tiya_Highland_Meadow',
    polyhavenId: 'aerial_grass_rock',
    tint: [0.98, 0.92, 0.74],
    roughnessFactor: 0.94,
    normalScale: 1.2,
  });

  const stoneParts = [];
  const reliefParts = [];
  const boulderParts = [];

  // Alignment of 9 megalithic stelae across the Rift Valley burial ridge
  const stelaeLayout = [
    { h: 4.9, w: 1.15, t: 0.42, pos: [0, 0.1, 0], ry: 0.08, tx: 0.02, tz: -0.03, swords: 9, relief: true },
    { h: 3.8, w: 0.95, t: 0.36, pos: [-2.1, 0.08, 0.4], ry: 0.14, tx: -0.03, tz: 0.04, swords: 7, relief: true },
    { h: 3.2, w: 0.88, t: 0.34, pos: [2.0, 0.06, -0.35], ry: -0.06, tx: 0.04, tz: 0.02, swords: 5, relief: true },
    { h: 2.55, w: 0.82, t: 0.32, pos: [-4.0, 0.12, 0.9], ry: 0.18, tx: 0.02, tz: -0.06, swords: 4, relief: true },
    { h: 2.9, w: 0.85, t: 0.34, pos: [3.95, 0.08, -0.9], ry: -0.1, tx: -0.04, tz: -0.02, swords: 5, relief: true },
    { h: 2.1, w: 0.75, t: 0.3, pos: [-5.8, 0.15, 1.5], ry: 0.22, tx: 0.06, tz: 0.05, swords: 0, relief: false },
    { h: 1.9, w: 0.72, t: 0.3, pos: [5.75, 0.1, -1.5], ry: -0.14, tx: -0.05, tz: 0.06, swords: 0, relief: false },
    { h: 2.35, w: 0.78, t: 0.32, pos: [-1.4, 0.05, -3.4], ry: 0.05, tx: -0.02, tz: 0.03, swords: 3, relief: true },
    { h: 1.75, w: 0.68, t: 0.28, pos: [2.6, 0.06, 3.2], ry: -0.18, tx: 0.08, tz: -0.04, swords: 0, relief: false },
  ];

  stelaeLayout.forEach((st) => {
    buildTiyaMonolith({
      height: st.h,
      width: st.w,
      thickness: st.t,
      position: st.pos,
      rotY: st.ry,
      tiltX: st.tx,
      tiltZ: st.tz,
      hasSwordRelief: st.relief,
      numSwords: st.swords,
      stoneParts,
      reliefParts,
    });
  });

  // Gentle rolling Rift Valley highland grassland ridge
  const terrainGeo = buildTerrainMesh({
    size: 40,
    segments: 88,
    uvScale: 0.18,
    heightFn: (x, z) => {
      const dist = Math.hypot(x, z);
      const centralMound = Math.exp(-(dist * dist) / 140) * 0.25;
      const undulation = fbm2D(x * 0.12 + 1.4, z * 0.12 + 3.8, 3) * 0.65;
      return centralMound + undulation * Math.min(dist / 12, 1);
    },
  });

  // Outlying weathered volcanic boundary boulders
  const rockSpots = [
    [-8.5, 0.15, 5.2, 0.85],
    [9.2, 0.2, 4.6, 0.95],
    [7.8, 0.1, -6.8, 0.78],
    [-9.6, 0.2, -5.9, 1.05],
  ];
  rockSpots.forEach(([rx, ry, rz, sc], idx) => {
    const r = buildOrganicRock(sc, idx + 77, 0.55);
    r.translate(rx, ry, rz);
    boulderParts.push(r);
  });

  addGeometryNode(doc, scene, {
    name: 'Tiya_BasaltMonoliths',
    geometry: mergeParts(stoneParts, 0.35),
    material: basaltMat,
  });
  addGeometryNode(doc, scene, {
    name: 'Tiya_SculptedSwordReliefs',
    geometry: mergeParts(reliefParts, 0.45),
    material: reliefMat,
  });
  addGeometryNode(doc, scene, {
    name: 'Tiya_RiftMeadowTerrain',
    geometry: terrainGeo,
    material: meadowTerrainMat,
  });
  addGeometryNode(doc, scene, {
    name: 'Tiya_FieldBoulders',
    geometry: mergeParts(boulderParts, 0.4),
    material: basaltMat,
  });

  await exportOptimizedGLB(doc, path.resolve('public/models/tiya/tiya-stelae.glb'));
}

if (process.argv[1]?.endsWith('build-tiya.mjs')) {
  buildTiyaModel().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
