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
 * Generates an egg-domed Gondarine corner turret (signature of Fasilides' Castle).
 */
function buildGondarCornerTower(x, z, radius, height, stoneParts, trimParts) {
  // Cylindrical basalt tower shaft
  const shaft = new THREE.CylinderGeometry(radius, radius * 1.06, height, 20);
  shaft.translate(x, height / 2, z);
  stoneParts.push(shaft);

  // Projecting stone string-course collar below battlements
  const collar = new THREE.CylinderGeometry(radius * 1.1, radius * 1.06, 0.35, 20);
  collar.translate(x, height - 0.85, z);
  trimParts.push(collar);

  // Crenellated merlons around tower parapet
  const merlonCount = 10;
  for (let m = 0; m < merlonCount; m += 1) {
    const angle = (m / merlonCount) * Math.PI * 2;
    const mx = x + Math.cos(angle) * (radius * 0.92);
    const mz = z + Math.sin(angle) * (radius * 0.92);
    const merlon = new THREE.BoxGeometry(0.45, 0.65, 0.38);
    merlon.rotateY(-angle);
    merlon.translate(mx, height + 0.32, mz);
    trimParts.push(merlon);
  }

  // Lathe-turned iconic Gondarine egg-shaped cupola dome
  const domePts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(radius * 0.82, 0),
    new THREE.Vector2(radius * 0.88, 0.55),
    new THREE.Vector2(radius * 0.72, 1.45),
    new THREE.Vector2(radius * 0.36, 2.25),
    new THREE.Vector2(0.06, 2.75),
    new THREE.Vector2(0.0, 2.95),
  ];
  const dome = new THREE.LatheGeometry(domePts, 20);
  dome.translate(x, height - 0.1, z);
  trimParts.push(dome);
}

/**
 * Generates an arched castle window surround + recessed interior shadow box.
 */
function buildCastleArchWindow(pos, rotY, trimParts, recessParts) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...pos),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY),
    new THREE.Vector3(1, 1, 1)
  );

  const outer = new THREE.Shape();
  outer.moveTo(-0.58, 0);
  outer.lineTo(0.58, 0);
  outer.lineTo(0.58, 1.05);
  outer.absarc(0, 1.05, 0.58, 0, Math.PI, false);
  outer.closePath();

  const inner = new THREE.Shape();
  inner.moveTo(-0.38, 0.12);
  inner.lineTo(0.38, 0.12);
  inner.lineTo(0.38, 1.02);
  inner.absarc(0, 1.02, 0.38, 0, Math.PI, false);
  inner.closePath();

  outer.holes.push(inner);

  const frame = new THREE.ExtrudeGeometry(outer, {
    depth: 0.2,
    bevelEnabled: true,
    bevelSize: 0.025,
    bevelThickness: 0.025,
    curveSegments: 14,
  });
  frame.applyMatrix4(m);
  trimParts.push(frame);

  const recess = new THREE.ExtrudeGeometry(inner, {
    depth: 0.08,
    bevelEnabled: false,
    curveSegments: 12,
  });
  recess.translate(0, 0, -0.02);
  recess.applyMatrix4(m);
  recessParts.push(recess);
}

export async function buildGondarModel() {
  const doc = new Document();
  const scene = doc.createScene('Gondar_Fasil_Ghebbi');

  const basaltMasonryMat = await createPBRMaterial(doc, {
    name: 'Gondar_Basalt_Masonry',
    polyhavenId: 'medieval_blocks_03',
    tint: [0.76, 0.72, 0.68],
    roughnessFactor: 0.9,
    normalScale: 1.4,
  });

  const trimStoneMat = await createPBRMaterial(doc, {
    name: 'Gondar_Arch_Trim_Stone',
    polyhavenId: 'rustic_stone_wall_02',
    tint: [1.08, 0.94, 0.78],
    roughnessFactor: 0.86,
    normalScale: 1.35,
  });

  const recessDarkMat = await createPBRMaterial(doc, {
    name: 'Gondar_Window_Recess',
    polyhavenId: 'dark_rock_02',
    tint: [0.28, 0.25, 0.24],
    roughnessFactor: 0.95,
  });

  const lawnTerrainMat = await createPBRMaterial(doc, {
    name: 'Gondar_Highland_Lawn',
    polyhavenId: 'aerial_grass_rock',
    tint: [0.92, 0.95, 0.82],
    roughnessFactor: 0.94,
    normalScale: 1.2,
  });

  const masonryParts = [];
  const trimParts = [];
  const recessParts = [];
  const boulderParts = [];

  // 1. Main Emperor Fasilides Castle Rectangular Keep (13m x 10.5m, 10.5m tall)
  const keepW = 13.0;
  const keepD = 10.2;
  const keepH = 10.2;

  const plinth = new THREE.BoxGeometry(keepW + 0.9, 1.1, keepD + 0.9);
  plinth.translate(0, 0.55, 0);
  masonryParts.push(plinth);

  const keepBody = new THREE.BoxGeometry(keepW, keepH, keepD);
  keepBody.translate(0, keepH / 2 + 0.8, 0);
  masonryParts.push(keepBody);

  // Horizontal stone string-courses dividing castle stories
  for (const bandY of [4.4, 7.6, 10.85]) {
    const band = new THREE.BoxGeometry(keepW + 0.36, 0.28, keepD + 0.36);
    band.translate(0, bandY, 0);
    trimParts.push(band);
  }

  // Crenellated parapet merlons along top of main castle keep
  for (let x = -keepW / 2 + 0.6; x <= keepW / 2 - 0.6; x += 1.25) {
    for (const zSign of [-1, 1]) {
      const m = new THREE.BoxGeometry(0.65, 0.78, 0.42);
      m.translate(x, keepH + 1.18, zSign * (keepD / 2 - 0.25));
      trimParts.push(m);
    }
  }
  for (let z = -keepD / 2 + 0.9; z <= keepD / 2 - 0.9; z += 1.25) {
    for (const xSign of [-1, 1]) {
      const m = new THREE.BoxGeometry(0.42, 0.78, 0.65);
      m.translate(xSign * (keepW / 2 - 0.25), keepH + 1.18, z);
      trimParts.push(m);
    }
  }

  // 2. Signature Four Corner Cylindrical Towers with Egg-Shaped Domes
  const towerH = 12.2;
  const towerR = 2.05;
  buildGondarCornerTower(-keepW / 2 - 0.25, keepD / 2 + 0.25, towerR, towerH, masonryParts, trimParts);
  buildGondarCornerTower(keepW / 2 + 0.25, keepD / 2 + 0.25, towerR, towerH, masonryParts, trimParts);
  buildGondarCornerTower(-keepW / 2 - 0.25, -keepD / 2 - 0.25, towerR, towerH, masonryParts, trimParts);
  buildGondarCornerTower(keepW / 2 + 0.25, -keepD / 2 - 0.25, towerR, towerH, masonryParts, trimParts);

  // 3. Elevated Central Rectangular Belvedere / Prayer Tower rising above Keep
  const belvedere = new THREE.BoxGeometry(4.4, 4.2, 4.4);
  belvedere.translate(-1.8, keepH + 2.8, -0.5);
  masonryParts.push(belvedere);

  const belvedereCornice = new THREE.BoxGeometry(4.7, 0.3, 4.7);
  belvedereCornice.translate(-1.8, keepH + 4.95, -0.5);
  trimParts.push(belvedereCornice);

  // Small cupola crowning belvedere
  const miniDome = new THREE.SphereGeometry(1.15, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6);
  miniDome.scale(1, 1.35, 1);
  miniDome.translate(-1.8, keepH + 5.0, -0.5);
  trimParts.push(miniDome);

  // 4. Grand Ceremonial Exterior Stone Staircase & Balcony on Front (+Z) Facade
  const stairLanding = new THREE.BoxGeometry(4.8, 0.55, 2.2);
  stairLanding.translate(0, 4.35, keepD / 2 + 1.05);
  masonryParts.push(stairLanding);

  for (let s = 0; s < 12; s += 1) {
    const step = new THREE.BoxGeometry(2.6, 0.36, 0.42);
    step.translate(2.2 + s * 0.32, 0.2 + s * 0.34, keepD / 2 + 1.15);
    trimParts.push(step);
  }

  // Arched windows across North/South/East/West Castle Facades
  for (const wx of [-3.2, 0, 3.2]) {
    buildCastleArchWindow([wx, 8.2, keepD / 2 + 0.02], 0, trimParts, recessParts);
    buildCastleArchWindow([wx, 5.1, keepD / 2 + 0.02], 0, trimParts, recessParts);
    buildCastleArchWindow([wx, 8.2, -keepD / 2 - 0.02], Math.PI, trimParts, recessParts);
    buildCastleArchWindow([wx, 5.1, -keepD / 2 - 0.02], Math.PI, trimParts, recessParts);
  }
  for (const wz of [-2.0, 2.0]) {
    buildCastleArchWindow([keepW / 2 + 0.02, 8.2, wz], Math.PI / 2, trimParts, recessParts);
    buildCastleArchWindow([-keepW / 2 - 0.02, 8.2, wz], -Math.PI / 2, trimParts, recessParts);
  }

  // 5. Royal Compound Perimeter Curtain Wall & Arched Gatehouse
  const wallH = 3.2;
  const backRampart = new THREE.BoxGeometry(34, wallH, 1.1);
  backRampart.translate(0, wallH / 2, -14.5);
  masonryParts.push(backRampart);

  const westRampart = new THREE.BoxGeometry(1.1, wallH, 28);
  westRampart.translate(-16.5, wallH / 2, -1);
  masonryParts.push(westRampart);

  const eastRampart = new THREE.BoxGeometry(1.1, wallH, 28);
  eastRampart.translate(16.5, wallH / 2, -1);
  masonryParts.push(eastRampart);

  // Sculpted Highland Compound Terrain
  const terrainGeo = buildTerrainMesh({
    size: 48,
    segments: 90,
    uvScale: 0.15,
    heightFn: (x, z) => {
      const dist = Math.hypot(x, z);
      if (dist < 15.5) {
        return fbm2D(x * 0.3, z * 0.3, 2) * 0.06;
      }
      const edgeT = Math.min((dist - 15.5) / 14, 1);
      return edgeT * edgeT * 2.2 + fbm2D(x * 0.14 + 5.2, z * 0.14 - 3.3, 4) * 0.9;
    },
  });

  const boulderSpots = [
    [-13.5, 0.35, 11.2, 1.15],
    [13.8, 0.4, 10.6, 1.3],
    [14.2, 0.5, -11.5, 1.2],
  ];
  boulderSpots.forEach(([bx, by, bz, sc], idx) => {
    const r = buildOrganicRock(sc, idx + 41, 0.62);
    r.translate(bx, by, bz);
    boulderParts.push(r);
  });

  addGeometryNode(doc, scene, {
    name: 'Gondar_BasaltCastle',
    geometry: mergeParts(masonryParts, 0.28),
    material: basaltMasonryMat,
  });
  addGeometryNode(doc, scene, {
    name: 'Gondar_StoneTrimAndDomes',
    geometry: mergeParts(trimParts, 0.34),
    material: trimStoneMat,
  });
  addGeometryNode(doc, scene, {
    name: 'Gondar_WindowCavities',
    geometry: mergeParts(recessParts, 0.4),
    material: recessDarkMat,
  });
  addGeometryNode(doc, scene, {
    name: 'Gondar_CompoundTerrain',
    geometry: terrainGeo,
    material: lawnTerrainMat,
  });
  addGeometryNode(doc, scene, {
    name: 'Gondar_CompoundBoulders',
    geometry: mergeParts(boulderParts, 0.35),
    material: trimStoneMat,
  });

  await exportOptimizedGLB(doc, path.resolve('public/models/gondar/fasil-ghebbi.glb'));
}

if (process.argv[1]?.endsWith('build-gondar.mjs')) {
  buildGondarModel().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
