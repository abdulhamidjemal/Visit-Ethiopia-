/**
 * Central GLTF/GLB Model Registry & Local Draco Configuration.
 *
 * Kept free of top-level Three.js / Drei imports so the 3D bundle remains cleanly
 * lazy-loaded until the Historical Journey canvas initializes.
 */

// Local Draco WASM decoder copied from three/examples/jsm/libs/draco/gltf/
export const DRACO_DECODER_PATH = '/draco/';

export function hasExternalModel(destination) {
  return Boolean(destination?.threeConfig?.modelUrl);
}
