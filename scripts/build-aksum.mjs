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
 * Builds a single carved Aksumite multi-story granite stele with false doors,
 * monkey-head crossbeam projections, recessed window registers, and rounded apex.
 */
function buildAksumStele({
  height = 20,
  baseWidth = 2.4,
  baseDepth = 1.15,
  stories = 8,
  position = [0, 0, 0],
  tiltZ = 0,
  graniteParts,
  carvedDetailParts,
  recessParts,
}) {
  const groupMat = new THREE.Matrix4().compose(
    new THREE.Vector3(...position),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, tiltZ)),
    new THREE.Vector3(1, 1, 1)
  );

  // Stepped granite base plinth
  const plinthA = new THREE.BoxGeometry(baseWidth + 1.8, 0.55, baseDepth + 1.6);
  plinthA.translate(0, 0.275, 0);
  plinthA.applyMatrix4(groupMat);
  graniteParts.push(plinthA);

  const plinthB = new THREE.BoxGeometry(baseWidth + 1.0, 0.45, baseDepth + 0.9);
  plinthB.translate(0, 0.775, 0);
  plinthB.applyMatrix4(groupMat);
  graniteParts.push(plinthB);

  // Tapered main granite monolith shaft (built using CylinderGeometry with 4 sides or tapered Box)
  const shaftH = height - 1.6;
  const shaftGeo = new THREE.BoxGeometry(baseWidth, shaftH, baseDepth, 2, Math.max(stories, 4), 1);
  const posAttr = shaftGeo.getAttribute('position');
  for (let i = 0; i < posAttr.count; i += 1) {
    const py = posAttr.getY(i);
    const t = (py + shaftH / 2) / shaftH; // 0 at bottom, 1 at top
    const taperX = 1 - t * 0.28;
    const taperZ = 1 - t * 0.24;
    posAttr.setX(i, posAttr.getX(i) * taperX);
    posAttr.setZ(i, posAttr.getZ(i) * taperZ);
  }
  shaftGeo.computeVertexNormals();
  shaftGeo.translate(0, 1.0 + shaftH / 2, 0);
  shaftGeo.applyMatrix4(groupMat);
  graniteParts.push(shaftGeo);

  // Semicircular Aksumite rounded crown apex
  const topW = baseWidth * 0.72;
  const topD = baseDepth * 0.76;
  const crownShape = new THREE.Shape();
  crownShape.absarc(0, 0, topW / 2, 0, Math.PI, false);
  crownShape.closePath();

  const crownGeo = new THREE.ExtrudeGeometry(crownShape, {
    depth: topD,
    bevelEnabled: true,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    curveSegments: 16,
  });
  crownGeo.translate(0, 1.0 + shaftH - 0.05, -topD / 2);
  crownGeo.applyMatrix4(groupMat);
  graniteParts.push(crownGeo);

  // Carved frontal crescent / solar disc boss on apex
  const boss = new THREE.CylinderGeometry(topW * 0.22, topW * 0.22, 0.12, 18);
  boss.rotateX(Math.PI / 2);
  boss.translate(0, 1.0 + shaftH + topW * 0.24, topD / 2 + 0.04);
  boss.applyMatrix4(groupMat);
  carvedDetailParts.push(boss);

  // Story registers: horizontal crossbeam bands + circular monkey-head bosses + recessed windows
  const storyH = (shaftH - 2.4) / stories;
  for (let s = 0; s < stories; s += 1) {
    const sy = 2.6 + s * storyH;
    const t = (sy - 1.0) / shaftH;
    const curW = baseWidth * (1 - t * 0.28);
    const curD = baseDepth * (1 - t * 0.24);

    // Horizontal timber-imitation Aksumite string course
    const band = new THREE.BoxGeometry(curW + 0.12, 0.18, curD + 0.12);
    band.translate(0, sy, 0);
    band.applyMatrix4(groupMat);
    carvedDetailParts.push(band);

    // Row of 4 projecting round monkey-head beam ends along front & back
    const numBosses = 4;
    for (let b = 0; b < numBosses; b += 1) {
      const bx = -curW * 0.36 + (b / (numBosses - 1)) * (curW * 0.72);
      const stud = new THREE.CylinderGeometry(0.08, 0.08, curD + 0.24, 10);
      stud.rotateX(Math.PI / 2);
      stud.translate(bx, sy, 0);
      stud.applyMatrix4(groupMat);
      carvedDetailParts.push(stud);
    }

    // Recessed window frames on upper stories (s >= 1)
    if (s >= 1 && s < stories - 1) {
      const winY = sy + storyH * 0.5;
      for (const side of [-1, 1]) {
        const winPanel = new THREE.BoxGeometry(curW * 0.48, storyH * 0.48, 0.08);
        winPanel.translate(0, winY, side * (curD / 2 + 0.01));
        winPanel.applyMatrix4(groupMat);
        recessParts.push(winPanel);

        const mullion = new THREE.BoxGeometry(0.09, storyH * 0.48, 0.11);
        mullion.translate(0, winY, side * (curD / 2 + 0.02));
        mullion.applyMatrix4(groupMat);
        carvedDetailParts.push(mullion);
      }
    }
  }

  // Iconic False Door carved at the base of front & rear faces
  for (const side of [-1, 1]) {
    const doorZ = side * (baseDepth / 2 + 0.03);
    const doorRecess = new THREE.BoxGeometry(baseWidth * 0.46, 2.1, 0.08);
    doorRecess.translate(0, 2.05, doorZ);
    doorRecess.applyMatrix4(groupMat);
    recessParts.push(doorRecess);

    // Door frame jambs & lintel
    const lintel = new THREE.BoxGeometry(baseWidth * 0.68, 0.22, 0.14);
    lintel.translate(0, 3.1, doorZ + side * 0.03);
    lintel.applyMatrix4(groupMat);
    carvedDetailParts.push(lintel);

    const doorLock = new THREE.BoxGeometry(0.24, 0.24, 0.16);
    doorLock.translate(0, 2.0, doorZ + side * 0.04);
    doorLock.applyMatrix4(groupMat);
    carvedDetailParts.push(doorLock);
  }
}

export async function buildAksumModel() {
  const doc = new Document();
  const scene = doc.createScene('Aksum_Stelae_Field');

  const graniteMat = await createPBRMaterial(doc, {
    name: 'Aksum_Carved_Granite',
    polyhavenId: 'granite_wall',
    tint: [1.24, 1.16, 1.06],
    roughnessFactor: 0.84,
    normalScale: 1.35,
  });

  const carvedReliefMat = await createPBRMaterial(doc, {
    name: 'Aksum_Relief_Stone',
    polyhavenId: 'granite_wall',
    tint: [1.3, 1.22, 1.12],
    roughnessFactor: 0.8,
    normalScale: 1.45,
  });

  const recessMat = await createPBRMaterial(doc, {
    name: 'Aksum_Shadow_Carving',
    polyhavenId: 'granite_wall',
    tint: [0.68, 0.62, 0.56],
    roughnessFactor: 0.94,
    normalScale: 1.15,
  });

  const plazaGroundMat = await createPBRMaterial(doc, {
    name: 'Aksum_Archaeological_Earth',
    polyhavenId: 'aerial_ground_rock',
    tint: [1.08, 0.94, 0.8],
    roughnessFactor: 0.96,
    normalScale: 1.25,
  });

  const graniteParts = [];
  const carvedDetailParts = [];
  const recessParts = [];
  const boulderParts = [];

  // 1. Central Standing King Ezana Stele (~21m tall landmark)
  buildAksumStele({
    height: 21,
    baseWidth: 2.35,
    baseDepth: 1.15,
    stories: 9,
    position: [0, 0, 0],
    tiltZ: 0.02,
    graniteParts,
    carvedDetailParts,
    recessParts,
  });

  // 2. Second Slender Stele flanking East
  buildAksumStele({
    height: 14.5,
    baseWidth: 1.75,
    baseDepth: 0.85,
    stories: 6,
    position: [6.5, 0.05, -3.2],
    tiltZ: -0.025,
    graniteParts,
    carvedDetailParts,
    recessParts,
  });

  // 3. Smaller Rough-Hewn Companion Stele West
  buildAksumStele({
    height: 10.2,
    baseWidth: 1.4,
    baseDepth: 0.72,
    stories: 4,
    position: [-5.8, 0.08, -4.5],
    tiltZ: 0.03,
    graniteParts,
    carvedDetailParts,
    recessParts,
  });

  // 4. Collapsed Great Stele fractured granite segments resting across plaza foreground
  const fallenBase = new THREE.BoxGeometry(3.4, 0.8, 2.2);
  fallenBase.translate(-4.6, 0.3, 4.2);
  graniteParts.push(fallenBase);

  const fallenSegmentA = new THREE.BoxGeometry(6.8, 1.4, 2.4);
  fallenSegmentA.rotateY(0.32);
  fallenSegmentA.rotateZ(-0.08);
  fallenSegmentA.translate(-1.2, 0.72, 6.2);
  graniteParts.push(fallenSegmentA);

  const fallenSegmentB = new THREE.BoxGeometry(5.2, 1.25, 2.1);
  fallenSegmentB.rotateY(0.46);
  fallenSegmentB.rotateZ(0.05);
  fallenSegmentB.translate(5.0, 0.64, 4.6);
  graniteParts.push(fallenSegmentB);

  // 5. Low Dry-Stone Terrace Wall framing the archaeological stelae plaza
  const rearWall = new THREE.BoxGeometry(22, 1.15, 0.9);
  rearWall.translate(0, 0.55, -8.5);
  graniteParts.push(rearWall);

  // 6. Sculpted Tigray Archaeological Landscape
  const terrainGeo = buildTerrainMesh({
    size: 46,
    segments: 96,
    uvScale: 0.16,
    heightFn: (x, z) => {
      const dist = Math.hypot(x, z);
      if (dist < 10.5) {
        return fbm2D(x * 0.4, z * 0.4, 2) * 0.08;
      }
      const edgeT = Math.min((dist - 10.5) / 14, 1);
      return edgeT * edgeT * 2.8 + fbm2D(x * 0.12 + 3.1, z * 0.12 - 1.9, 4) * 1.15;
    },
  });

  // Scattered Tigray granite boulders along the hills
  const rockSpots = [
    [-12.5, 0.8, 8.2, 1.4],
    [12.8, 0.9, 6.8, 1.25],
    [11.2, 1.2, -10.5, 1.6],
    [-11.8, 1.1, -11.4, 1.5],
    [15.4, 1.7, -2.5, 1.9],
  ];
  rockSpots.forEach(([rx, ry, rz, sc], idx) => {
    const r = buildOrganicRock(sc, idx + 15, 0.62);
    r.translate(rx, ry, rz);
    boulderParts.push(r);
  });

  addGeometryNode(doc, scene, {
    name: 'Aksum_GraniteStelae',
    geometry: mergeParts(graniteParts, 0.28),
    material: graniteMat,
  });
  addGeometryNode(doc, scene, {
    name: 'Aksum_CarvedReliefs',
    geometry: mergeParts(carvedDetailParts, 0.4),
    material: carvedReliefMat,
  });
  addGeometryNode(doc, scene, {
    name: 'Aksum_RecessedCarvings',
    geometry: mergeParts(recessParts, 0.4),
    material: recessMat,
  });
  addGeometryNode(doc, scene, {
    name: 'Aksum_ArchaeologicalTerrain',
    geometry: terrainGeo,
    material: plazaGroundMat,
  });
  addGeometryNode(doc, scene, {
    name: 'Aksum_FieldBoulders',
    geometry: mergeParts(boulderParts, 0.35),
    material: graniteMat,
  });

  await exportOptimizedGLB(doc, path.resolve('public/models/aksum/aksum-stelae.glb'));
}

if (process.argv[1]?.endsWith('build-aksum.mjs')) {
  buildAksumModel().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
