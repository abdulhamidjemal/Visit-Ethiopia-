import path from 'node:path';
import * as THREE from 'three';
import { Document } from '@gltf-transform/core';
import {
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
 * Generates the historic Jugol Fortified Gatehouse with a real pierced pointed arch.
 */
function buildJugolGatehouse(coralWallParts, plasterTrimParts, woodDoorParts) {
  // Perforated Gate Wall Face with pointed archway cutout
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-6.5, 0);
  wallShape.lineTo(6.5, 0);
  wallShape.lineTo(6.5, 7.6);
  wallShape.lineTo(-6.5, 7.6);
  wallShape.closePath();

  const archHole = new THREE.Path();
  archHole.moveTo(-2.1, 0);
  archHole.lineTo(2.1, 0);
  archHole.lineTo(2.1, 3.2);
  archHole.quadraticCurveTo(2.1, 5.1, 0, 5.7);
  archHole.quadraticCurveTo(-2.1, 5.1, -2.1, 3.2);
  archHole.closePath();
  wallShape.holes.push(archHole);

  const gateWallGeo = new THREE.ExtrudeGeometry(wallShape, {
    depth: 2.6,
    bevelEnabled: true,
    bevelSize: 0.04,
    bevelThickness: 0.04,
    curveSegments: 16,
  });
  gateWallGeo.translate(0, 0, -1.3);
  coralWallParts.push(gateWallGeo);

  // Flanking Semi-Cylindrical Bastion Towers guarding the gate
  for (const side of [-1, 1]) {
    const tower = new THREE.CylinderGeometry(2.1, 2.35, 8.6, 16);
    tower.translate(side * 6.8, 4.3, 0.35);
    coralWallParts.push(tower);

    // Crenellated coral-stone merlons crowning gate & bastions
    for (let m = 0; m < 7; m += 1) {
      const ang = (m / 6) * Math.PI;
      const mx = side * 6.8 + Math.cos(ang) * 1.9;
      const mz = 0.35 + Math.sin(ang) * 1.9;
      const merlon = new THREE.BoxGeometry(0.45, 0.65, 0.45);
      merlon.translate(mx, 8.9, mz);
      plasterTrimParts.push(merlon);
    }
  }

  // Gate top crenellation row
  for (let gx = -4.2; gx <= 4.2; gx += 1.4) {
    const merlon = new THREE.BoxGeometry(0.75, 0.72, 0.55);
    merlon.translate(gx, 7.98, 1.05);
    plasterTrimParts.push(merlon);
  }

  // Slightly ajar Heavy Carved Timber Gate Leaves inside the portal
  const leftDoor = new THREE.BoxGeometry(1.95, 4.4, 0.22);
  leftDoor.translate(0.95, 2.2, 0);
  leftDoor.rotateY(0.55);
  leftDoor.translate(-2.05, 0, -0.5);
  woodDoorParts.push(leftDoor);

  const rightDoor = new THREE.BoxGeometry(1.95, 4.4, 0.22);
  rightDoor.translate(-0.95, 2.2, 0);
  rightDoor.rotateY(-0.48);
  rightDoor.translate(2.05, 0, -0.5);
  woodDoorParts.push(rightDoor);

  // Extended Jugol Perimeter Coral-Stone Fortification Walls curving outward
  for (const side of [-1, 1]) {
    const wing = new THREE.BoxGeometry(11.5, 6.2, 1.8);
    wing.rotateY(side * -0.18);
    wing.translate(side * 13.2, 3.1, -1.2);
    coralWallParts.push(wing);
  }
}

/**
 * Generates traditional Harari Ge Gar courtyard townhouses flanking the cobbled lane.
 */
function buildGeGarHouse({
  x,
  z,
  rotY,
  width = 5.4,
  depth = 5.6,
  height = 5.2,
  wallParts,
  woodParts,
  coralTrimParts,
}) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(x, 0, z),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY),
    new THREE.Vector3(1, 1, 1)
  );

  // Main house volume
  const body = new THREE.BoxGeometry(width, height, depth);
  body.translate(0, height / 2, 0);
  body.applyMatrix4(m);
  wallParts.push(body);

  // Stepped rooftop parapet rim
  const parapet = new THREE.BoxGeometry(width + 0.16, 0.45, depth + 0.16);
  parapet.translate(0, height + 0.22, 0);
  parapet.applyMatrix4(m);
  coralTrimParts.push(parapet);

  // Traditional exterior stepped sitting bench (Nadaba threshold)
  const bench = new THREE.BoxGeometry(width * 0.72, 0.42, 0.65);
  bench.translate(0, 0.21, depth / 2 + 0.32);
  bench.applyMatrix4(m);
  coralTrimParts.push(bench);

  // Carved timber arched doorway & shutters facing alley (+Z local)
  const door = new THREE.BoxGeometry(1.15, 2.35, 0.16);
  door.translate(-0.7, 1.55, depth / 2 + 0.04);
  door.applyMatrix4(m);
  woodParts.push(door);

  const shutter = new THREE.BoxGeometry(0.95, 1.25, 0.14);
  shutter.translate(1.25, 3.05, depth / 2 + 0.04);
  shutter.applyMatrix4(m);
  woodParts.push(shutter);

  // Projecting wooden roof drainage gargoyles / beams
  for (const bx of [-1.4, 1.4]) {
    const beam = new THREE.BoxGeometry(0.16, 0.16, 0.55);
    beam.translate(bx, height - 0.35, depth / 2 + 0.22);
    beam.applyMatrix4(m);
    woodParts.push(beam);
  }
}

export async function buildHararModel() {
  const doc = new Document();
  const scene = doc.createScene('Harar_Jugol_Walled_City');

  const coralStoneMat = await createPBRMaterial(doc, {
    name: 'Harar_Coral_Stone',
    polyhavenId: 'coral_stone_wall',
    tint: [1.12, 0.96, 0.82],
    roughnessFactor: 0.9,
    normalScale: 1.4,
  });

  const ochrePlasterMat = await createPBRMaterial(doc, {
    name: 'Harar_Ochre_Limewash',
    polyhavenId: 'clay_plaster',
    tint: [1.22, 0.88, 0.56],
    roughnessFactor: 0.88,
    normalScale: 1.2,
  });

  const terracottaPlasterMat = await createPBRMaterial(doc, {
    name: 'Harar_Terracotta_Limewash',
    polyhavenId: 'clay_plaster',
    tint: [1.18, 0.65, 0.45],
    roughnessFactor: 0.88,
    normalScale: 1.2,
  });

  const indigoPlasterMat = await createPBRMaterial(doc, {
    name: 'Harar_Turquoise_Limewash',
    polyhavenId: 'clay_plaster',
    tint: [0.56, 0.82, 0.84],
    roughnessFactor: 0.88,
    normalScale: 1.15,
  });

  const carvedTimberMat = await createPBRMaterial(doc, {
    name: 'Harar_Carved_Timber',
    polyhavenId: 'weathered_brown_planks',
    tint: [0.78, 0.6, 0.44],
    roughnessFactor: 0.86,
    normalScale: 1.25,
  });

  const alleyCobbleMat = await createPBRMaterial(doc, {
    name: 'Harar_Cobblestone_Lane',
    polyhavenId: 'aerial_ground_rock',
    tint: [0.95, 0.82, 0.68],
    roughnessFactor: 0.92,
    normalScale: 1.35,
  });

  const coralParts = [];
  const ochreParts = [];
  const terracottaParts = [];
  const indigoParts = [];
  const woodParts = [];

  // 1. Fortified Jugol Gatehouse at center z = 3.2
  buildJugolGatehouse(coralParts, ochreParts, woodParts);

  // 2. Narrow Historic Alleyway flanked by painted Harari Ge Gar Houses behind & before Gate
  buildGeGarHouse({
    x: -5.4,
    z: -4.2,
    rotY: Math.PI / 2,
    width: 6.2,
    depth: 4.8,
    height: 5.4,
    wallParts: ochreParts,
    woodParts,
    coralTrimParts: coralParts,
  });

  buildGeGarHouse({
    x: 5.4,
    z: -4.6,
    rotY: -Math.PI / 2,
    width: 6.4,
    depth: 4.8,
    height: 5.8,
    wallParts: terracottaParts,
    woodParts,
    coralTrimParts: coralParts,
  });

  buildGeGarHouse({
    x: -5.2,
    z: -11.2,
    rotY: Math.PI / 2,
    width: 5.8,
    depth: 4.6,
    height: 4.9,
    wallParts: indigoParts,
    woodParts,
    coralTrimParts: coralParts,
  });

  buildGeGarHouse({
    x: 5.2,
    z: -11.5,
    rotY: -Math.PI / 2,
    width: 6.0,
    depth: 4.6,
    height: 6.2,
    wallParts: ochreParts,
    woodParts,
    coralTrimParts: coralParts,
  });

  // 3. Sculpted Escarpment Terrain & Gently Sloped Cobblestone Alleyway
  const terrainGeo = buildTerrainMesh({
    size: 46,
    segments: 88,
    uvScale: 0.22,
    heightFn: (x, z) => {
      const inAlley = Math.abs(x) < 3.4 && z > -16 && z < 14;
      if (inAlley) {
        // Gentle sloped cobble path dipping slightly down the center drainage spine
        const crown = Math.abs(x) * 0.04;
        const slope = Math.max(0, -z) * 0.045;
        return crown + slope + fbm2D(x * 1.4, z * 1.4, 2) * 0.03;
      }
      return fbm2D(x * 0.14 + 2.1, z * 0.14 - 4.2, 3) * 0.55;
    },
  });

  addGeometryNode(doc, scene, {
    name: 'Harar_CoralWallsAndGate',
    geometry: mergeParts(coralParts, 0.28),
    material: coralStoneMat,
  });
  addGeometryNode(doc, scene, {
    name: 'Harar_OchreFacades',
    geometry: mergeParts(ochreParts, 0.32),
    material: ochrePlasterMat,
  });
  addGeometryNode(doc, scene, {
    name: 'Harar_TerracottaFacades',
    geometry: mergeParts(terracottaParts, 0.32),
    material: terracottaPlasterMat,
  });
  addGeometryNode(doc, scene, {
    name: 'Harar_IndigoFacades',
    geometry: mergeParts(indigoParts, 0.32),
    material: indigoPlasterMat,
  });
  addGeometryNode(doc, scene, {
    name: 'Harar_CarvedWoodwork',
    geometry: mergeParts(woodParts, 0.45),
    material: carvedTimberMat,
  });
  addGeometryNode(doc, scene, {
    name: 'Harar_CobblestoneGround',
    geometry: terrainGeo,
    material: alleyCobbleMat,
  });

  await exportOptimizedGLB(doc, path.resolve('public/models/harar/harar-jugol.glb'));
}

if (process.argv[1]?.endsWith('build-harar.mjs')) {
  buildHararModel().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
