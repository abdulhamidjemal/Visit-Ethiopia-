import React, { useEffect } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { DRACO_DECODER_PATH } from '../../utils/modelRegistry';
import { JourneyScene } from './JourneyScene';

export default function JourneyCanvas({
  destinations,
  activeIndex,
  progressRef,
  prefersReduced,
  onContextLost,
}) {
  // Preload active and next destination Draco GLBs progressively
  useEffect(() => {
    const candidates = [destinations?.[activeIndex], destinations?.[activeIndex + 1]].filter(Boolean);
    candidates.forEach((destination) => {
      const url = destination?.threeConfig?.modelUrl;
      if (url) {
        useGLTF.preload(url, destination.threeConfig.dracoEnabled ? DRACO_DECODER_PATH : false);
      }
    });
  }, [destinations, activeIndex]);

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ fov: 45, near: 0.1, far: 180, position: [6.8, 8.2, 8.4] }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.15,
      }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (event) => {
          event.preventDefault();
          onContextLost?.();
        });
      }}
    >
      <JourneyScene
        destinations={destinations}
        activeIndex={activeIndex}
        progressRef={progressRef}
        prefersReduced={prefersReduced}
      />
    </Canvas>
  );
}
