import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { DestinationModelSlot } from './DestinationModelSlot';

export const STATION_POSITIONS = [
  [0, 0, 0],       // 01 Lalibela
  [26, 0.4, -7],   // 02 Aksum
  [52, 0.7, 2],    // 03 Gondar
  [78, 0.2, -6],   // 04 Harar Jugol
  [104, 0.5, 0],   // 05 Tiya
];

export function getStationPosition(index) {
  return STATION_POSITIONS[index] || [index * 26, 0, 0];
}

function smoothstep01(t) {
  const c = THREE.MathUtils.clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

/**
 * Lightweight drifting highland dust particles spanning the active corridor.
 */
function AtmosphericParticles({ count = 260, prefersReduced = false }) {
  const pointsRef = useRef(null);

  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = -12 + Math.random() * 130;
      positions[i * 3 + 1] = -1 + Math.random() * 10;
      positions[i * 3 + 2] = -16 + Math.random() * 24;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [count]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state, delta) => {
    if (!pointsRef.current || prefersReduced) return;
    pointsRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.25) * 0.18;
    pointsRef.current.rotation.x += delta * 0.002;
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        color="#E8C988"
        size={0.048}
        transparent
        opacity={0.38}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

/**
 * Per-Destination Local Curve + Cross-Horizon Flight Camera & Atmosphere Rig.
 */
function JourneyRig({ destinations, progressRef, prefersReduced }) {
  const { camera, size } = useThree();
  const keyLightRef = useRef(null);
  const rimLightRef = useRef(null);
  const hemiLightRef = useRef(null);
  const fogRef = useRef(null);
  const bgRef = useRef(null);

  const lookTargetRef = useRef(new THREE.Vector3(0, 1.05, 0));
  const desiredCamPos = useMemo(() => new THREE.Vector3(), []);
  const desiredTarget = useMemo(() => new THREE.Vector3(), []);
  const splinePoint = useMemo(() => new THREE.Vector3(), []);
  const splineTarget = useMemo(() => new THREE.Vector3(), []);
  const nextEntryPoint = useMemo(() => new THREE.Vector3(), []);
  const nextEntryTarget = useMemo(() => new THREE.Vector3(), []);
  const viewForward = useMemo(() => new THREE.Vector3(), []);
  const camRight = useMemo(() => new THREE.Vector3(), []);
  const worldUp = useMemo(() => new THREE.Vector3(0, 1, 0), []);

  const tempKeyColor = useMemo(() => new THREE.Color(), []);
  const tempRimColor = useMemo(() => new THREE.Color(), []);
  const tempFogColor = useMemo(() => new THREE.Color(), []);
  const tempSkyColor = useMemo(() => new THREE.Color(), []);

  // Build individual smooth CatmullRomCurve3 camera arcs for each destination
  const stationCurves = useMemo(() => {
    return destinations.map((dest, idx) => {
      const base = getStationPosition(idx);
      const arc = dest.threeConfig?.cameraArc || [
        { pos: [3.6, 4.4, 4.8], target: [0, 1.2, 0] },
        { pos: [-3.2, 2.8, 4.4], target: [0, 1.1, 0] },
        { pos: [3.8, 4.0, -3.8], target: [0, 1.2, 0] },
      ];

      const camPts = arc.map(
        (wp) => new THREE.Vector3(base[0] + wp.pos[0], base[1] + wp.pos[1], base[2] + wp.pos[2])
      );
      const tgtPts = arc.map(
        (wp) => new THREE.Vector3(base[0] + wp.target[0], base[1] + wp.target[1], base[2] + wp.target[2])
      );

      return {
        camCurve: new THREE.CatmullRomCurve3(camPts, false, 'centripetal', 0.5),
        tgtCurve: new THREE.CatmullRomCurve3(tgtPts, false, 'centripetal', 0.5),
        entryPos: camPts[0],
        entryTarget: tgtPts[0],
        exitPos: camPts[camPts.length - 1],
        exitTarget: tgtPts[tgtPts.length - 1],
      };
    });
  }, [destinations]);

  useFrame((state, delta) => {
    const count = destinations.length;
    const progress = THREE.MathUtils.clamp(progressRef.current || 0, 0, 1);

    // Divide total scroll cleanly into N equal chapter segments
    const rawSeg = progress * count;
    const segIdx = Math.min(count - 1, Math.floor(rawSeg));
    const segT = segIdx === count - 1 ? THREE.MathUtils.clamp(rawSeg - segIdx, 0, 1) : rawSeg - segIdx;
    const activeCurve = stationCurves[segIdx];

    let blendToNext = 0;

    if (segIdx < count - 1) {
      const orbitLimit = 0.72;
      if (segT <= orbitLimit) {
        const localU = smoothstep01(segT / orbitLimit);
        activeCurve.camCurve.getPoint(localU, splinePoint);
        activeCurve.tgtCurve.getPoint(localU, splineTarget);
      } else {
        // Cross-horizon flight transition between Monument i and Monument i+1
        const flyT = smoothstep01((segT - orbitLimit) / (1 - orbitLimit));
        blendToNext = flyT;
        const nextCurve = stationCurves[segIdx + 1];

        nextEntryPoint.copy(nextCurve.entryPos);
        nextEntryTarget.copy(nextCurve.entryTarget);

        splinePoint.lerpVectors(activeCurve.exitPos, nextEntryPoint, flyT);
        splinePoint.y += Math.sin(flyT * Math.PI) * 1.65;
        splineTarget.lerpVectors(activeCurve.exitTarget, nextEntryTarget, flyT);
      }
    } else {
      const localU = smoothstep01(segT);
      activeCurve.camCurve.getPoint(localU, splinePoint);
      activeCurve.tgtCurve.getPoint(localU, splineTarget);
    }

    // Responsive distance & screen-right framing so left HUD stays unobstructed at every orbit angle
    const isDesktop = size.width >= 1024;
    const distScale = isDesktop ? 1.02 : size.width >= 640 ? 1.18 : 1.34;
    const offsetFromTarget = splinePoint.clone().sub(splineTarget).multiplyScalar(distScale);

    desiredCamPos.copy(splineTarget).add(offsetFromTarget);
    desiredTarget.copy(splineTarget);

    if (isDesktop) {
      viewForward.copy(desiredTarget).sub(desiredCamPos).normalize();
      camRight.crossVectors(viewForward, worldUp).normalize();
      // Shift view frustum slightly left along screen-right axis so monument renders right-of-center
      desiredCamPos.addScaledVector(camRight, -1.65);
      desiredTarget.addScaledVector(camRight, -1.65);
    } else {
      desiredTarget.y -= 0.48;
      desiredCamPos.y -= 0.15;
    }

    // Subtle idle breathing & desktop pointer parallax
    const elapsed = state.clock.elapsedTime;
    const idleX = prefersReduced ? 0 : Math.sin(elapsed * 0.35) * 0.14;
    const idleY = prefersReduced ? 0 : Math.cos(elapsed * 0.28) * 0.07;
    const pointerX = prefersReduced || !isDesktop ? 0 : state.pointer.x * 0.25;
    const pointerY = prefersReduced || !isDesktop ? 0 : state.pointer.y * 0.14;

    desiredCamPos.x += idleX + pointerX;
    desiredCamPos.y += idleY + pointerY;

    const dampFactor = prefersReduced ? 16 : 4.5;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.x, dampFactor, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.y, dampFactor, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.z, dampFactor, delta);

    lookTargetRef.current.x = THREE.MathUtils.damp(lookTargetRef.current.x, desiredTarget.x, dampFactor, delta);
    lookTargetRef.current.y = THREE.MathUtils.damp(lookTargetRef.current.y, desiredTarget.y, dampFactor, delta);
    lookTargetRef.current.z = THREE.MathUtils.damp(lookTargetRef.current.z, desiredTarget.z, dampFactor, delta);

    camera.lookAt(lookTargetRef.current);

    // Smooth atmospheric lighting, fog & sky transition synchronized with flight progress
    const cfgA = destinations[segIdx]?.threeConfig;
    const cfgB = destinations[Math.min(segIdx + 1, count - 1)]?.threeConfig;

    if (cfgA && cfgB) {
      if (keyLightRef.current) {
        tempKeyColor.set(cfgA.keyLightColor).lerp(new THREE.Color(cfgB.keyLightColor), blendToNext);
        keyLightRef.current.color.copy(tempKeyColor);

        const sunAzimuthX = THREE.MathUtils.lerp(
          cfgA.sunOffset?.[0] ?? 9,
          cfgB.sunOffset?.[0] ?? 9,
          blendToNext
        );
        const sunElevY = THREE.MathUtils.lerp(
          cfgA.sunOffset?.[1] ?? 11,
          cfgB.sunOffset?.[1] ?? 11,
          blendToNext
        );
        const sunZ = THREE.MathUtils.lerp(
          cfgA.sunOffset?.[2] ?? 7,
          cfgB.sunOffset?.[2] ?? 7,
          blendToNext
        );

        keyLightRef.current.position.set(
          lookTargetRef.current.x + sunAzimuthX,
          lookTargetRef.current.y + sunElevY,
          lookTargetRef.current.z + sunZ
        );
        keyLightRef.current.target.position.copy(lookTargetRef.current);
        keyLightRef.current.target.updateMatrixWorld();
      }

      if (rimLightRef.current) {
        tempRimColor.set(cfgA.rimLightColor).lerp(new THREE.Color(cfgB.rimLightColor), blendToNext);
        rimLightRef.current.color.copy(tempRimColor);
        rimLightRef.current.position.set(
          lookTargetRef.current.x - 6,
          lookTargetRef.current.y + 3.5,
          lookTargetRef.current.z - 6
        );
      }

      if (fogRef.current) {
        tempFogColor.set(cfgA.fogColor).lerp(new THREE.Color(cfgB.fogColor), blendToNext);
        fogRef.current.color.copy(tempFogColor);
      }

      if (bgRef.current) {
        tempSkyColor
          .set(cfgA.skyColor || cfgA.fogColor)
          .lerp(new THREE.Color(cfgB.skyColor || cfgB.fogColor), blendToNext);
        bgRef.current.copy(tempSkyColor);
      }
    }
  });

  const isDesktop = size.width >= 1024;

  return (
    <>
      <color ref={bgRef} attach="background" args={['#2B1B15']} />
      <fogExp2 ref={fogRef} attach="fog" args={['#261813', 0.015]} />

      <hemisphereLight
        ref={hemiLightRef}
        args={['#FFF0D8', '#443228', 1.05]}
      />

      <directionalLight
        ref={keyLightRef}
        intensity={3.1}
        color="#FFE0B2"
        castShadow
        shadow-mapSize-width={isDesktop ? 2048 : 1024}
        shadow-mapSize-height={isDesktop ? 2048 : 1024}
        shadow-camera-near={1}
        shadow-camera-far={50}
        shadow-camera-left={-13}
        shadow-camera-right={13}
        shadow-camera-top={13}
        shadow-camera-bottom={-13}
        shadow-bias={-0.0004}
      />

      <pointLight
        ref={rimLightRef}
        intensity={2.2}
        distance={32}
        decay={1.6}
        color="#C46442"
      />
    </>
  );
}

/**
 * Full 3D Heritage Environment Scene.
 * Mounts only the active destination and immediate neighbors so GPU memory stays bounded.
 */
export function JourneyScene({
  destinations,
  activeIndex = 0,
  progressRef,
  prefersReduced,
}) {
  return (
    <>
      <JourneyRig
        destinations={destinations}
        progressRef={progressRef}
        prefersReduced={prefersReduced}
      />

      <ErrorBoundary fallback={null}>
        <Suspense fallback={null}>
          <Environment files="/hdris/highland-dawn.hdr" environmentIntensity={0.92} />
        </Suspense>
      </ErrorBoundary>

      <AtmosphericParticles count={240} prefersReduced={prefersReduced} />

      {destinations.map((destination, index) => {
        const shouldMount = Math.abs(index - activeIndex) <= 1;
        if (!shouldMount) return null;

        return (
          <DestinationModelSlot
            key={destination.id}
            destination={destination}
            stationPosition={getStationPosition(index)}
            index={index}
            progressRef={progressRef}
            totalStations={destinations.length}
          />
        );
      })}
    </>
  );
}
