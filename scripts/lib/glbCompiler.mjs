import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, draco, weld } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';

const CACHE_TEX_DIR = path.resolve('.cache/polyhaven/textures');

/**
 * Loads a Poly Haven 1k PBR set (`diff`, `nor_gl`, `rough`, `ao`), resizes to 512x512
 * for fast web streaming, applies optional RGB albedo calibration, and returns glTF textures.
 */
export async function createPBRMaterial(
  doc,
  {
    name,
    polyhavenId,
    tint = [1, 1, 1],
    roughnessFactor = 0.9,
    metalnessFactor = 0.0,
    normalScale = 1.15,
    baseColorOverride = null,
    size = 512,
    doubleSided = false,
  }
) {
  const mat = doc
    .createMaterial(name)
    .setRoughnessFactor(roughnessFactor)
    .setMetallicFactor(metalnessFactor)
    .setDoubleSided(doubleSided);

  if (baseColorOverride) {
    mat.setBaseColorFactor([...baseColorOverride, 1]);
  }

  if (!polyhavenId) {
    return mat;
  }

  const texDir = path.join(CACHE_TEX_DIR, polyhavenId);

  // 1. Diffuse / Albedo (JPEG 512x512)
  const diffPath = path.join(texDir, 'diff.jpg');
  try {
    let img = sharp(diffPath).resize(size, size);
    if (tint[0] !== 1 || tint[1] !== 1 || tint[2] !== 1) {
      img = img.linear(tint, [0, 0, 0]);
    }
    const diffBuf = await img.jpeg({ quality: 84, mozjpeg: true }).toBuffer();
    const diffTex = doc.createTexture(`${name}_albedo`).setImage(diffBuf).setMimeType('image/jpeg');
    mat.setBaseColorTexture(diffTex);
  } catch {
    // fallback to solid factor if missing
  }

  // 2. Normal Map (glTF OpenGL tangent-space normal)
  const norPath = path.join(texDir, 'nor_gl.jpg');
  try {
    const norBuf = await sharp(norPath)
      .resize(size, size)
      .jpeg({ quality: 86, mozjpeg: true })
      .toBuffer();
    const norTex = doc.createTexture(`${name}_normal`).setImage(norBuf).setMimeType('image/jpeg');
    mat.setNormalTexture(norTex).setNormalScale(normalScale);
  } catch {
    // optional
  }

  // 3. Combined Occlusion + Roughness + Metallic (R=AO, G=Roughness, B=0)
  const roughPath = path.join(texDir, 'rough.jpg');
  const aoPath = path.join(texDir, 'ao.jpg');
  try {
    const roughRaw = await sharp(roughPath).resize(size, size).grayscale().raw().toBuffer();
    let aoRaw = null;
    try {
      aoRaw = await sharp(aoPath).resize(size, size).grayscale().raw().toBuffer();
    } catch {
      // use uniform 255 AO
    }

    const pixelCount = size * size;
    const ormRaw = Buffer.alloc(pixelCount * 3);
    for (let i = 0; i < pixelCount; i += 1) {
      ormRaw[i * 3] = aoRaw ? aoRaw[i] : 255; // R = AO
      ormRaw[i * 3 + 1] = roughRaw[i];        // G = Roughness
      ormRaw[i * 3 + 2] = 0;                  // B = Metalness (0 for stone/earth)
    }

    const ormBuf = await sharp(ormRaw, { raw: { width: size, height: size, channels: 3 } })
      .png({ compressionLevel: 8 })
      .toBuffer();

    const ormTex = doc.createTexture(`${name}_orm`).setImage(ormBuf).setMimeType('image/png');
    mat.setMetallicRoughnessTexture(ormTex);
    mat.setOcclusionTexture(ormTex).setOcclusionStrength(0.65);
  } catch {
    // optional
  }

  return mat;
}

/**
 * Converts a Three.js BufferGeometry into a glTF Mesh primitive attached to a Scene Node.
 */
export function addGeometryNode(doc, scene, { name, geometry, material, translation = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1] }) {
  const buffer = doc.getRoot().listBuffers()[0] || doc.createBuffer('main_buffer');
  const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry;
  if (!nonIndexed.getAttribute('normal')) {
    nonIndexed.computeVertexNormals();
  }

  const posAttr = nonIndexed.getAttribute('position');
  const normAttr = nonIndexed.getAttribute('normal');
  const uvAttr = nonIndexed.getAttribute('uv');

  const posAccessor = doc
    .createAccessor(`${name}_pos`)
    .setType('VEC3')
    .setArray(new Float32Array(posAttr.array))
    .setBuffer(buffer);

  const normAccessor = doc
    .createAccessor(`${name}_norm`)
    .setType('VEC3')
    .setArray(new Float32Array(normAttr.array))
    .setBuffer(buffer);

  const prim = doc
    .createPrimitive()
    .setAttribute('POSITION', posAccessor)
    .setAttribute('NORMAL', normAccessor)
    .setMaterial(material);

  if (uvAttr) {
    const uvAccessor = doc
      .createAccessor(`${name}_uv`)
      .setType('VEC2')
      .setArray(new Float32Array(uvAttr.array))
      .setBuffer(buffer);
    prim.setAttribute('TEXCOORD_0', uvAccessor);
  }

  const mesh = doc.createMesh(name).addPrimitive(prim);
  const node = doc
    .createNode(name)
    .setMesh(mesh)
    .setTranslation(translation)
    .setRotation(rotation)
    .setScale(scale);

  scene.addChild(node);
  return node;
}

/**
 * Optimizes (dedup + weld + quantize + Draco compression) and writes a `.glb` file.
 */
export async function exportOptimizedGLB(doc, outputPath) {
  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'draco3d.decoder': await draco3d.createDecoderModule(),
      'draco3d.encoder': await draco3d.createEncoderModule(),
    });

  await doc.transform(
    dedup(),
    weld({ tolerance: 0.0005 }),
    draco({ method: 'edgebreaker', encodeSpeed: 5, decodeSpeed: 5 })
  );

  const glbBytes = await io.writeBinary(doc);
  await fs.writeFile(outputPath, glbBytes);
  const kb = (glbBytes.byteLength / 1024).toFixed(1);
  console.log(`Exported ${outputPath} (${kb} KB)`);
}
