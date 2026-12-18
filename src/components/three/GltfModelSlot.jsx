import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { DRACO_DECODER_PATH } from '../../utils/modelRegistry';

/**
 * Optimized Draco GLB Architectural Environment Loader.
 *
 * Fits the entire monument + terrain stage cleanly around the station origin
 * without cloning heavy GPU buffers, enables soft shadow casting/receiving,
 * and applies smooth focus visibility across adjacent journey chapters.
 */
export function GltfModelSlot({
  modelUrl,
  dracoEnabled = true,
  stationPosition = [0, 0, 0],
  targetSpan = 12,
  targetScale = 1,
  rotation = [0, 0, 0],
  index = 0,
  progressRef,
  totalStations = 5,
}) {
  const groupRef = useRef(null);
  const { scene } = useGLTF(modelUrl, dracoEnabled ? DRACO_DECODER_PATH : false);

  const { fitScale, centerOffset } = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxHoriz = Math.max(size.x, size.z, 0.001);
    const computedScale = (targetSpan / maxHoriz) * targetScale;

    scene.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) {
          child.material.envMapIntensity = 0.85;
        }
      }
    });

    return {
      fitScale: computedScale,
      centerOffset: [
        -center.x * computedScale,
        -box.min.y * computedScale - 0.85,
        -center.z * computedScale,
      ],
    };
  }, [scene, targetSpan, targetScale]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;

    const currentProgress = progressRef?.current ?? 0;
    const continuousIndex = currentProgress * Math.max(totalStations - 1, 1);
    const distanceFromActive = Math.abs(continuousIndex - index);
    const focusWeight = THREE.MathUtils.clamp(1 - distanceFromActive * 0.65, 0.25, 1);

    const desiredScale = THREE.MathUtils.lerp(0.9, 1.0, focusWeight);
    const damped = THREE.MathUtils.damp(groupRef.current.scale.x, desiredScale, 4.5, delta);
    groupRef.current.scale.setScalar(damped);
  });

  return (
    <group ref={groupRef} position={stationPosition} rotation={rotation}>
      <group position={centerOffset} scale={fitScale}>
        <primitive object={scene} />
      </group>
    </group>
  );
}
