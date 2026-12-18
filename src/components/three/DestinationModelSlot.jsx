import React, { Suspense, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { GltfModelSlot } from './GltfModelSlot';

/**
 * Minimal architectural 3D compass wireframe displayed briefly while a GLB streams.
 * Contains zero flat image planes or fake building geometry.
 */
function ArchitecturalStreamingMarker({ position, accentColor = '#C89D54' }) {
  const ringRef = useRef(null);

  useFrame((_, delta) => {
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.65;
    }
  });

  return (
    <group position={position}>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.4, 1.46, 48]} />
        <meshBasicMaterial color={accentColor} transparent opacity={0.55} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.75, 0.78, 32]} />
        <meshBasicMaterial color="#F4EFE6" transparent opacity={0.25} />
      </mesh>
    </group>
  );
}

/**
 * Destination 3D Model Slot.
 * Streams optimized Draco GLB heritage models inside an ErrorBoundary and Suspense.
 */
export function DestinationModelSlot({
  destination,
  stationPosition,
  index,
  progressRef,
  totalStations,
}) {
  const { threeConfig } = destination;
  const modelUrl = threeConfig?.modelUrl;

  if (!modelUrl) {
    return (
      <ArchitecturalStreamingMarker
        position={stationPosition}
        accentColor={threeConfig?.accentColor}
      />
    );
  }

  return (
    <ErrorBoundary
      fallback={
        <ArchitecturalStreamingMarker
          position={stationPosition}
          accentColor={threeConfig?.accentColor}
        />
      }
    >
      <Suspense
        fallback={
          <ArchitecturalStreamingMarker
            position={stationPosition}
            accentColor={threeConfig?.accentColor}
          />
        }
      >
        <GltfModelSlot
          modelUrl={modelUrl}
          dracoEnabled={threeConfig?.dracoEnabled ?? true}
          stationPosition={stationPosition}
          targetSpan={threeConfig?.targetSpan ?? 12.5}
          targetScale={threeConfig?.scale ?? 1}
          rotation={threeConfig?.plateRotation ?? [0, 0, 0]}
          index={index}
          progressRef={progressRef}
          totalStations={totalStations}
        />
      </Suspense>
    </ErrorBoundary>
  );
}
