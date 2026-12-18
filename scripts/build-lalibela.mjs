import path from 'node:path';
import * as THREE from 'three';
import { Document } from '@gltf-transform/core';
import {
  applyTriplanarUVs,
  buildAksumiteWindowAssembly,
  buildOrganicRock,
  buildTerrainMesh,
  createGreekCrossShape,
  createOgeeArchShape,
  extrudeVertical,
  fbm2D,
  mergeParts,
} from './lib/geometryHelpers.mjs';
import {
  addGeometryNode,
  createPBRMaterial,
  exportOptimizedGLB,
} from './lib/glbCompiler.mjs';

function buildOgeeWindowParts({
  width = 0.95,
  height = 1.65,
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

  // Hollow carved ogee arch surround (true perforated stone frame)
  const outerShape = createOgeeArchShape(width + 0.26, height + 0.24);
  const cutoutShape = createOgeeArchShape(width - 0.14, height - 0.16);
  outerShape.holes.push(cutoutShape);

  const frameGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelSize: 0.025,
    bevelThickness: 0.025,
    curveSegments: 14,
  });
  frameGeo.translate(0, -height / 2, 0.0);
  frameGeo.applyMatrix4(m);
  frameMatParts.push(frameGeo);

  // Recessed interior shadow cavity sitting inside the stone cutout
  const innerShape = createOgeeArchShape(width - 0.14, height - 0.16);
  const innerGeo = new THREE.ExtrudeGeometry(innerShape, {
    depth: 0.08,
    bevelEnabled: false,
    curveSegments: 12,
  });
  innerGeo.translate(0, -height / 2, -0.02);
  innerGeo.applyMatrix4(m);
  recessMatParts.push(innerGeo);

  // Carved cruciform tracery mullion inside the ogee arch
  const vBar = new THREE.BoxGeometry(0.11, height * 0.72, 0.1);
  vBar.translate(0, -0.05, 0.11);
  vBar.applyMatrix4(m);
  frameMatParts.push(vBar);

  const hBar = new THREE.BoxGeometry(width * 0.72, 0.11, 0.1);
  hBar.translate(0, 0.08, 0.11);
  hBar.applyMatrix4(m);
  frameMatParts.push(hBar);

  // Ornamental Aksumite cross finial above arch apex
  const finialV = new THREE.BoxGeometry(0.12, 0.34, 0.12);
  finialV.translate(0, height / 2 + 0.34, 0.04);
  finialV.applyMatrix4(m);
  frameMatParts.push(finialV);

  const finialH = new THREE.BoxGeometry(0.32, 0.11, 0.12);
  finialH.translate(0, height / 2 + 0.36, 0.04);
  finialH.applyMatrix4(m);
  frameMatParts.push(finialH);

  // Lower projecting sill
  const sill = new THREE.BoxGeometry(width + 0.38, 0.12, 0.22);
  sill.translate(0, -height / 2 - 0.05, 0.06);
  sill.applyMatrix4(m);
  frameMatParts.push(sill);
}

function buildCrossRoofRelief(stoneParts, trimParts) {
  const roofBaseY = 12.16;

  // Three nested Greek-cross relief borders carved into the monolithic roof
  const crossRings = [
    { outerSpan: 5.55, outerArm: 2.02, innerSpan: 5.05, innerArm: 1.56, height: 0.24 },
    { outerSpan: 4.45, outerArm: 1.24, innerSpan: 3.95, innerArm: 0.84, height: 0.32 },
    { outerSpan: 3.15, outerArm: 0.56, innerSpan: 2.55, innerArm: 0.24, height: 0.42 },
  ];

  for (const ring of crossRings) {
    const outer = createGreekCrossShape(ring.outerSpan, ring.outerArm);
    const hole = createGreekCrossShape(ring.innerSpan, ring.innerArm);
    outer.holes.push(hole);

    const geo = extrudeVertical(outer, ring.height, 0.03, 0.03);
    geo.translate(0, roofBaseY, 0);
    trimParts.push(geo);
  }

  // Central summit carved stone cross spine
  const centerCross = createGreekCrossShape(1.9, 0.16);
  const centerGeo = extrudeVertical(centerCross, 0.48, 0.02, 0.02);
  centerGeo.translate(0, roofBaseY, 0);
  trimParts.push(centerGeo);

  // Subtle diagonal rain-spout channels at inner cross corners
  const cornerSpouts = [
    [2.1, 2.1],
    [-2.1, 2.1],
    [2.1, -2.1],
    [-2.1, -2.1],
  ];
  for (const [sx, sz] of cornerSpouts) {
    const spout = new THREE.BoxGeometry(0.45, 0.2, 0.45);
    spout.translate(sx, roofBaseY + 0.08, sz);
    stoneParts.push(spout);
  }
}

function buildLalibelaTerrainAndPit() {
  const terrainGeo = buildTerrainMesh({
    size: 46,
    segments: 132,
    uvScale: 0.14,
    heightFn: (x, z) => {
      const ax = Math.abs(x);
      const az = Math.abs(z);
      const pitDist = Math.max(ax, az);

      // Western carved entry trench leading toward western portal (-x axis)
      const inTrench = x < -9.5 && Math.abs(z) < 2.2;

      if (pitDist < 10.6) {
        // Sunken courtyard floor with gentle drainage slope away from church
        const distFromCenter = Math.hypot(x, z);
        const microStone = fbm2D(x * 0.65, z * 0.65, 2) * 0.05;
        return Math.max(0, 0.06 - distFromCenter * 0.004 + microStone);
      }

      if (inTrench) {
        // Stepped descending pilgrim access ramp cut through west cliff
        const rampProgress = Math.min(Math.max((-x - 10.4) / 11.5, 0), 1);
        const stepped = Math.floor(rampProgress * 18) / 18;
        return stepped * 12.2 + fbm2D(x * 0.9, z * 0.9, 2) * 0.08;
      }

      if (pitDist < 12.4) {
        // Steep stratified volcanic rock pit walls
        const wallT = (pitDist - 10.6) / 1.8;
        const smoothWall = wallT * wallT * (3 - 2 * wallT);
        const strata = Math.sin(smoothWall * Math.PI * 6) * 0.16;
        const crag = fbm2D(x * 0.45, z * 0.45, 3) * 0.32;
        return Math.max(0, smoothWall * 12.3 + strata + crag);
      }

      // Upper Lasta highland volcanic scoria plateau
      const plateauNoise = fbm2D(x * 0.11 + 4.2, z * 0.11 - 2.7, 4);
      const ridge = Math.max(0, pitDist - 13.5) * 0.18;
      const rockyUndulation = plateauNoise * 1.45 + ridge;
      return 12.25 + rockyUndulation;
    },
  });

  return terrainGeo;
}

export async function buildLalibelaModel() {
  const doc = new Document();
  const scene = doc.createScene('Lalibela_Bete_Giyorgis');

  const churchRockMat = await createPBRMaterial(doc, {
    name: 'Lalibela_Volcanic_Tuff',
    polyhavenId: 'red_sandstone_wall',
    tint: [1.18, 0.72, 0.58],
    roughnessFactor: 0.92,
    normalScale: 1.35,
  });

  const carvedTrimMat = await createPBRMaterial(doc, {
    name: 'Lalibela_Carved_Trim',
    polyhavenId: 'red_sandstone_wall',
    tint: [1.28, 0.8, 0.63],
    roughnessFactor: 0.86,
    normalScale: 1.45,
  });

  const recessDarkMat = await createPBRMaterial(doc, {
    name: 'Lalibela_Shadow_Recess',
    polyhavenId: 'cliff_side',
    tint: [0.35, 0.24, 0.2],
    roughnessFactor: 0.96,
    normalScale: 1.1,
  });

  const plateauRockMat = await createPBRMaterial(doc, {
    name: 'Lalibela_Plateau_Ground',
    polyhavenId: 'red_laterite_soil_stones',
    tint: [1.05, 0.74, 0.6],
    roughnessFactor: 0.95,
    normalScale: 1.3,
  });

  const woodDoorMat = await createPBRMaterial(doc, {
    name: 'Lalibela_Cedar_Portal',
    polyhavenId: 'weathered_brown_planks',
    tint: [0.65, 0.52, 0.42],
    roughnessFactor: 0.88,
    normalScale: 1.2,
  });

  const foliageMat = await createPBRMaterial(doc, {
    name: 'Lalibela_Highland_Scrub',
    polyhavenId: null,
    baseColorOverride: [0.22, 0.27, 0.16],
    roughnessFactor: 0.92,
  });

  const stoneParts = [];
  const trimParts = [];
  const recessParts = [];
  const woodParts = [];
  const boulderParts = [];
  const scrubParts = [];

  // 1. Triple-Stepped Cruciform Plinth (Stylobate)
  const plinthTiers = [
    { span: 7.05, arm: 3.15, y: 0.0, h: 0.46 },
    { span: 6.65, arm: 2.82, y: 0.46, h: 0.46 },
    { span: 6.28, arm: 2.52, y: 0.92, h: 0.46 },
  ];
  for (const tier of plinthTiers) {
    const geo = extrudeVertical(createGreekCrossShape(tier.span, tier.arm), tier.h, 0.04, 0.04);
    geo.translate(0, tier.y, 0);
    stoneParts.push(geo);
  }

  // 2. Three Tapered Monolithic Story Tiers (from y=1.38 to y=12.15)
  const wallTiers = [
    { span: 5.95, arm: 2.25, y: 1.38, h: 3.75 },
    { span: 5.82, arm: 2.18, y: 5.38, h: 3.45 },
    { span: 5.7, arm: 2.12, y: 9.08, h: 3.05 },
  ];
  for (const wt of wallTiers) {
    const geo = extrudeVertical(createGreekCrossShape(wt.span, wt.arm), wt.h, 0.025, 0.025);
    geo.translate(0, wt.y, 0);
    stoneParts.push(geo);
  }

  // 3. Wrap-around Aksumite Horizontal Cornice String-Courses
  const corniceHeights = [5.13, 8.83, 11.96];
  for (let i = 0; i < corniceHeights.length; i += 1) {
    const cy = corniceHeights[i];
    const spanOffset = 6.12 - i * 0.12;
    const armOffset = 2.4 - i * 0.06;
    const cornice = extrudeVertical(createGreekCrossShape(spanOffset, armOffset), 0.25, 0.035, 0.035);
    cornice.translate(0, cy, 0);
    trimParts.push(cornice);
  }

  // 4. Rooftop Iconic Three-Cross Relief
  buildCrossRoofRelief(stoneParts, trimParts);

  // 5. Facade Windows & Western Portal across all 4 Cruciform Arms
  const endFaces = [
    { dir: [0, 0, 1], rotY: 0, span: 5.95, upperSpan: 5.7, isPortal: false },          // South arm end
    { dir: [0, 0, -1], rotY: Math.PI, span: 5.95, upperSpan: 5.7, isPortal: false },   // North arm end
    { dir: [1, 0, 0], rotY: Math.PI / 2, span: 5.95, upperSpan: 5.7, isPortal: false },// East arm end
    { dir: [-1, 0, 0], rotY: -Math.PI / 2, span: 5.95, upperSpan: 5.7, isPortal: true }, // West portal arm
  ];

  for (const face of endFaces) {
    // Upper Ogee Window on all 4 arm ends
    buildOgeeWindowParts({
      width: 1.05,
      height: 1.75,
      recessMatParts: recessParts,
      frameMatParts: trimParts,
      position: [face.dir[0] * (face.upperSpan + 0.02), 10.55, face.dir[2] * (face.upperSpan + 0.02)],
      rotationY: face.rotY,
    });

    // Middle story Aksumite blind window on all 4 arm ends
    buildAksumiteWindowAssembly({
      width: 0.92,
      height: 1.25,
      recessMatParts: recessParts,
      frameMatParts: trimParts,
      position: [face.dir[0] * 5.84, 7.1, face.dir[2] * 5.84],
      rotationY: face.rotY,
    });

    if (!face.isPortal) {
      // Lower story Aksumite blind window
      buildAksumiteWindowAssembly({
        width: 0.95,
        height: 1.32,
        recessMatParts: recessParts,
        frameMatParts: trimParts,
        position: [face.dir[0] * 5.96, 3.2, face.dir[2] * 5.96],
        rotationY: face.rotY,
      });
    } else {
      // Western Carved Entrance Portal + Cedar Door + Steps
      const portalFrame = new THREE.BoxGeometry(0.24, 2.35, 1.55);
      portalFrame.translate(-6.02, 2.55, 0);
      trimParts.push(portalFrame);

      const portalDoor = new THREE.BoxGeometry(0.12, 2.05, 1.15);
      portalDoor.translate(-5.98, 2.4, 0);
      woodParts.push(portalDoor);

      // Stepped approach stairs cutting through plinth on West side
      for (let s = 0; s < 5; s += 1) {
        const step = new THREE.BoxGeometry(0.45, 0.28, 2.1);
        step.translate(-7.15 + s * 0.24, 0.14 + s * 0.27, 0);
        stoneParts.push(step);
      }
    }
  }

  // Side walls of each cross arm (8 side flanks)
  const armFlanks = [
    // North & South arms (+/-X flanks)
    { upper: [2.14, 10.55, 4.05], lower: [2.27, 3.2, 4.1], rotY: Math.PI / 2 },
    { upper: [-2.14, 10.55, 4.05], lower: [-2.27, 3.2, 4.1], rotY: -Math.PI / 2 },
    { upper: [2.14, 10.55, -4.05], lower: [2.27, 3.2, -4.1], rotY: Math.PI / 2 },
    { upper: [-2.14, 10.55, -4.05], lower: [-2.27, 3.2, -4.1], rotY: -Math.PI / 2 },
    // East & West arms (+/-Z flanks)
    { upper: [4.05, 10.55, 2.14], lower: [4.1, 3.2, 2.27], rotY: 0 },
    { upper: [4.05, 10.55, -2.14], lower: [4.1, 3.2, -2.27], rotY: Math.PI },
    { upper: [-4.05, 10.55, 2.14], lower: [-4.1, 3.2, 2.27], rotY: 0 },
    { upper: [-4.05, 10.55, -2.14], lower: [-4.1, 3.2, -2.27], rotY: Math.PI },
  ];

  for (const flank of armFlanks) {
    buildOgeeWindowParts({
      width: 0.9,
      height: 1.58,
      recessMatParts: recessParts,
      frameMatParts: trimParts,
      position: flank.upper,
      rotationY: flank.rotY,
    });

    buildAksumiteWindowAssembly({
      width: 0.85,
      height: 1.15,
      recessMatParts: recessParts,
      frameMatParts: trimParts,
      position: flank.lower,
      rotationY: flank.rotY,
    });
  }

  // 6. Sculpted Sunken Volcanic Courtyard & Plateau Environment
  const terrainGeo = buildLalibelaTerrainAndPit();

  // Scattered volcanic rim boulders & highland olive/acacia scrub around upper rim
  const rimSpots = [
    [15.2, 12.6, 13.5, 1.35],
    [-16.4, 12.8, 12.8, 1.55],
    [14.8, 12.5, -14.2, 1.2],
    [-15.1, 12.7, -15.6, 1.4],
    [18.2, 13.1, -4.2, 1.8],
    [4.5, 12.5, 16.5, 1.15],
    [-6.2, 12.6, -15.8, 1.3],
  ];

  rimSpots.forEach(([bx, by, bz, scale], idx) => {
    const rock = buildOrganicRock(scale, idx + 3, 0.58);
    rock.translate(bx, by, bz);
    boulderParts.push(rock);

    // Subtle olive shrub clusters near select boulders
    if (idx % 2 === 0) {
      for (let k = 0; k < 3; k += 1) {
        const bush = buildOrganicRock(0.45 + k * 0.14, idx * 10 + k, 0.72);
        bush.translate(bx + 1.4 + k * 0.35, by + 0.25, bz - 0.8 + k * 0.25);
        scrubParts.push(bush);
      }
    }
  });

  // Merge geometries cleanly by material
  addGeometryNode(doc, scene, {
    name: 'BeteGiyorgis_Monolith',
    geometry: mergeParts(stoneParts, 0.28),
    material: churchRockMat,
  });
  addGeometryNode(doc, scene, {
    name: 'BeteGiyorgis_CarvedTrim',
    geometry: mergeParts(trimParts, 0.35),
    material: carvedTrimMat,
  });
  addGeometryNode(doc, scene, {
    name: 'BeteGiyorgis_WindowRecesses',
    geometry: mergeParts(recessParts, 0.4),
    material: recessDarkMat,
  });
  addGeometryNode(doc, scene, {
    name: 'BeteGiyorgis_CedarPortal',
    geometry: mergeParts(woodParts, 0.45),
    material: woodDoorMat,
  });
  addGeometryNode(doc, scene, {
    name: 'Lalibela_PlateauAndPit',
    geometry: terrainGeo,
    material: plateauRockMat,
  });
  addGeometryNode(doc, scene, {
    name: 'Lalibela_RimBoulders',
    geometry: mergeParts(boulderParts, 0.35),
    material: plateauRockMat,
  });
  addGeometryNode(doc, scene, {
    name: 'Lalibela_HighlandScrub',
    geometry: mergeParts(scrubParts, 0.4),
    material: foliageMat,
  });

  const outFile = path.resolve('public/models/lalibela/bete-giyorgis.glb');
  await exportOptimizedGLB(doc, outFile);
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1].endsWith('build-lalibela.mjs')) {
  buildLalibelaModel().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
