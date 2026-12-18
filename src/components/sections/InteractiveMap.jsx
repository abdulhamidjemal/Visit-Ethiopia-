import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Compass, Layers, MapPin, Mountain } from 'lucide-react';
import {
  CIRCUIT_FILTERS,
  DESTINATIONS,
  MAP_CAPITAL_REFERENCE,
} from '../../data/destinations';
import { scrollToJourneyChapter, usePrefersReducedMotion } from '../../utils/webglSupport';

/**
 * Geographic projection helper mapping real Ethiopian lat/lng coordinates
 * consistently onto our SVG topographic viewBox (600x500).
 *
 * Longitude span: 32.5°E -> 48.5°E
 * Latitude span: 3.0°N -> 15.3°N
 */
function projectCoords(lat, lng) {
  const minLng = 32.5;
  const maxLng = 48.5;
  const minLat = 3.0;
  const maxLat = 15.3;

  const x = 36 + ((lng - minLng) / (maxLng - minLng)) * 528;
  const y = 468 - ((lat - minLat) / (maxLat - minLat)) * 432;
  return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
}

// Accurate Ethiopia boundary coordinates [lat, lng] projected via the same coordinate transform
const ETHIOPIA_BORDER_LATLNG = [
  [14.88, 37.9],
  [14.55, 39.2],
  [14.4, 40.35],
  [13.4, 41.4],
  [12.45, 42.3],
  [11.5, 41.8],
  [10.95, 42.95],
  [9.95, 43.3],
  [8.95, 44.2],
  [8.0, 47.95],
  [6.95, 46.6],
  [5.4, 45.0],
  [4.2, 42.05],
  [3.95, 41.2],
  [3.42, 39.05],
  [3.65, 37.5],
  [4.45, 35.95],
  [5.4, 35.3],
  [6.35, 34.4],
  [7.75, 33.05],
  [8.45, 33.1],
  [9.25, 34.15],
  [10.45, 34.7],
  [11.5, 35.15],
  [12.75, 36.05],
  [13.85, 36.55],
  [14.55, 36.9],
];

// Great Rift Valley topographic corridor line across Ethiopia
const RIFT_VALLEY_LATLNG = [
  [13.8, 40.6],
  [11.6, 40.2],
  [9.4, 39.6],
  [8.2, 38.7],
  [6.8, 38.1],
  [4.8, 37.1],
];

export function InteractiveMap({
  selectedDestinationId,
  onChangeDestinationId,
  onSelectDestination,
}) {
  const [circuitFilter, setCircuitFilter] = useState('All Destinations');
  const [hoveredId, setHoveredId] = useState(null);
  const prefersReduced = usePrefersReducedMotion();

  const borderPath = useMemo(() => {
    return (
      ETHIOPIA_BORDER_LATLNG.map(([lat, lng], idx) => {
        const pt = projectCoords(lat, lng);
        return `${idx === 0 ? 'M' : 'L'}${pt.x},${pt.y}`;
      }).join(' ') + ' Z'
    );
  }, []);

  const riftPath = useMemo(() => {
    return RIFT_VALLEY_LATLNG.map(([lat, lng], idx) => {
      const pt = projectCoords(lat, lng);
      return `${idx === 0 ? 'M' : 'L'}${pt.x},${pt.y}`;
    }).join(' ');
  }, []);

  const visibleDestinations = useMemo(() => {
    if (circuitFilter === 'All Destinations') return DESTINATIONS;
    return DESTINATIONS.filter((dest) => dest.circuit === circuitFilter);
  }, [circuitFilter]);

  const activeDestination = useMemo(() => {
    const match = DESTINATIONS.find((dest) => dest.id === selectedDestinationId);
    return match || visibleDestinations[0] || DESTINATIONS[0];
  }, [selectedDestinationId, visibleDestinations]);

  const capitalPoint = useMemo(
    () => projectCoords(MAP_CAPITAL_REFERENCE.lat, MAP_CAPITAL_REFERENCE.lng),
    []
  );

  const handleJumpTo3D = (destId) => {
    const idx = DESTINATIONS.findIndex((item) => item.id === destId);
    scrollToJourneyChapter(Math.max(idx, 0), DESTINATIONS.length);
  };

  return (
    <section
      id="about"
      className="relative border-t border-[#C89D54]/20 bg-[#0D0C0B] py-24 text-[#F4EFE6] sm:py-32"
    >
      <div className="mx-auto max-w-[1400px] px-6 sm:px-10 lg:px-14">
        {/* Section Header + About Editorial Context */}
        <div className="grid grid-cols-1 gap-8 border-b border-[#C89D54]/20 pb-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.28em] text-[#C89D54]">
              04 / Geography &amp; About This Archive
            </p>
            <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-light tracking-wide text-[#F4EFE6]">
              Mapping the Highland &amp; Rift Sanctuary
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="text-sm sm:text-base font-light leading-relaxed text-[#C9BFA9]">
              Explore Ethiopia is an independent digital documentary platform designed to unite architectural history, cultural anthropology, and spatial exploration across Ethiopia’s diverse altitudes.
            </p>
          </div>
        </div>

        {/* Filter & Terrain Architecture Status Row */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {CIRCUIT_FILTERS.map((circuit) => {
              const isSelected = circuitFilter === circuit;
              return (
                <button
                  key={circuit}
                  type="button"
                  onClick={() => {
                    setCircuitFilter(circuit);
                    const nextList =
                      circuit === 'All Destinations'
                        ? DESTINATIONS
                        : DESTINATIONS.filter((d) => d.circuit === circuit);
                    if (nextList.length > 0) {
                      onChangeDestinationId?.(nextList[0].id);
                    }
                  }}
                  className={`px-3.5 py-2 text-[11px] uppercase tracking-[0.18em] transition-colors ${
                    isSelected
                      ? 'bg-[#C89D54] font-medium text-[#0D0C0B]'
                      : 'border border-[#C89D54]/25 text-[#C9BFA9] hover:border-[#C89D54] hover:text-[#F4EFE6]'
                  }`}
                >
                  {circuit}
                </button>
              );
            })}
          </div>

          {/* Prepared hook indicator for future 3D DEM terrain map */}
          <div className="inline-flex items-center gap-2 border border-[#C89D54]/25 bg-[#141210] px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#C9BFA9]">
            <Layers className="h-3.5 w-3.5 text-[#C89D54]" />
            <span>Geographic Projection • 3D Terrain Slot Ready</span>
          </div>
        </div>

        {/* Interactive Map Stage + Destination Preview Card */}
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Interactive SVG Topographic Ethiopia Map */}
          <div className="relative overflow-hidden border border-[#C89D54]/25 bg-[#141210] p-4 sm:p-8 lg:col-span-7">
            {/* Subtle Coordinate Grid Lines */}
            <div className="pointer-events-none absolute inset-0 editorial-grain opacity-60" />

            <div className="relative flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.22em] text-[#C9BFA9]/70">
              <span>Horn of Africa • Geodetic Survey</span>
              <span>3°N–15°N / 33°E–48°E</span>
            </div>

            <div className="relative mt-2 w-full">
              <svg
                viewBox="0 0 600 500"
                className="h-auto w-full select-none"
                role="img"
                aria-label="Interactive geographical map of Ethiopia showing historical destinations"
              >
                <defs>
                  <radialGradient id="highlandGlow" cx="42%" cy="46%" r="48%">
                    <stop offset="0%" stopColor="#C89D54" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#141210" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Subtle lat/lng graticule */}
                {[100, 200, 300, 400].map((yPos) => (
                  <line
                    key={`lat-${yPos}`}
                    x1="20"
                    y1={yPos}
                    x2="580"
                    y2={yPos}
                    stroke="#C89D54"
                    strokeOpacity="0.08"
                    strokeDasharray="3 6"
                  />
                ))}
                {[120, 240, 360, 480].map((xPos) => (
                  <line
                    key={`lng-${xPos}`}
                    x1={xPos}
                    y1="20"
                    x2={xPos}
                    y2="480"
                    stroke="#C89D54"
                    strokeOpacity="0.08"
                    strokeDasharray="3 6"
                  />
                ))}

                {/* Ethiopia Border Silhouette */}
                <path
                  d={borderPath}
                  fill="url(#highlandGlow)"
                  stroke="#C89D54"
                  strokeWidth="1.6"
                  strokeOpacity="0.72"
                />

                {/* Great Rift Valley Axis */}
                <path
                  d={riftPath}
                  fill="none"
                  stroke="#E2BE7C"
                  strokeWidth="1.1"
                  strokeOpacity="0.28"
                  strokeDasharray="5 5"
                />

                {/* Lake Tana subtle topographic feature */}
                <ellipse
                  cx={projectCoords(12.0, 37.3).x}
                  cy={projectCoords(12.0, 37.3).y}
                  rx="7"
                  ry="9"
                  fill="#C89D54"
                  fillOpacity="0.16"
                  stroke="#C89D54"
                  strokeOpacity="0.4"
                  strokeWidth="0.8"
                />

                {/* Connecting route line across visible heritage sites */}
                {visibleDestinations.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#C89D54"
                    strokeOpacity="0.35"
                    strokeWidth="1"
                    strokeDasharray="2 4"
                    points={visibleDestinations
                      .map((dest) => {
                        const pt = projectCoords(dest.lat, dest.lng);
                        return `${pt.x},${pt.y}`;
                      })
                      .join(' ')}
                  />
                )}

                {/* Capital Gateway Reference: Addis Ababa */}
                <g transform={`translate(${capitalPoint.x}, ${capitalPoint.y})`}>
                  <rect
                    x="-3"
                    y="-3"
                    width="6"
                    height="6"
                    fill="#141210"
                    stroke="#C9BFA9"
                    strokeWidth="1.2"
                  />
                  <text
                    x="10"
                    y="3"
                    fill="#C9BFA9"
                    fillOpacity="0.75"
                    fontSize="10"
                    fontFamily="monospace"
                    letterSpacing="1.5"
                  >
                    ADDIS ABABA
                  </text>
                </g>

                {/* Interactive Historical Destination Beacons */}
                {DESTINATIONS.map((dest) => {
                  const isVisible = visibleDestinations.some((v) => v.id === dest.id);
                  const isActive = activeDestination.id === dest.id;
                  const isHovered = hoveredId === dest.id;
                  const pt = projectCoords(dest.lat, dest.lng);
                  const labelOffsetX = dest.id === 'gondar' ? -72 : 12;
                  const labelOffsetY = dest.id === 'tiya' ? 16 : -6;

                  return (
                    <g
                      key={dest.id}
                      transform={`translate(${pt.x}, ${pt.y})`}
                      className={`cursor-pointer transition-opacity duration-300 ${
                        isVisible ? 'opacity-100' : 'opacity-25'
                      }`}
                      onClick={() => onChangeDestinationId?.(dest.id)}
                      onMouseEnter={() => setHoveredId(dest.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      role="button"
                      tabIndex={0}
                      aria-label={`Select ${dest.name} on map`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onChangeDestinationId?.(dest.id);
                        }
                      }}
                    >
                      {/* Outer Selection Ring */}
                      <circle
                        r={isActive ? 14 : isHovered ? 11 : 7}
                        fill="none"
                        stroke="#C89D54"
                        strokeWidth={isActive ? 1.5 : 1}
                        strokeOpacity={isActive ? 0.9 : 0.45}
                      />

                      {/* Core Beacon */}
                      <circle
                        r={isActive ? 5.5 : 4}
                        fill={isActive ? '#C89D54' : '#F4EFE6'}
                        stroke="#0D0C0B"
                        strokeWidth="1.5"
                      />

                      {/* Label */}
                      <text
                        x={labelOffsetX}
                        y={labelOffsetY}
                        fill={isActive ? '#E2BE7C' : '#F4EFE6'}
                        fontSize={isActive ? '12' : '11'}
                        fontWeight={isActive ? '600' : '400'}
                        fontFamily="sans-serif"
                        letterSpacing="1.6"
                      >
                        {dest.name.toUpperCase()}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#C89D54]/15 pt-4 font-mono text-[10px] uppercase tracking-[0.18em] text-[#C9BFA9]/75">
              <span>Click any destination marker to inspect coordinates &amp; provenance</span>
              <span className="text-[#C89D54]">Dashed Axis: Great Rift Valley</span>
            </div>
          </div>

          {/* Right Selected Location Dossier Panel */}
          <div className="flex flex-col justify-between border border-[#C89D54]/25 bg-[#141210] p-6 sm:p-8 lg:col-span-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeDestination.id}
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
                animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="flex h-full flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.22em] text-[#C89D54]">
                    <span>Selected Waypoint {activeDestination.index}</span>
                    <span>{activeDestination.circuit}</span>
                  </div>

                  <div className="mt-4 overflow-hidden border border-[#C89D54]/20">
                    <div className="aspect-[16/9] w-full overflow-hidden">
                      <img
                        src={activeDestination.image}
                        alt={activeDestination.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>

                  <div className="mt-5 flex items-baseline gap-3">
                    <h3 className="font-display text-3xl sm:text-4xl font-normal text-[#F4EFE6]">
                      {activeDestination.name}
                    </h3>
                    <span className="text-base text-[#C89D54]">
                      {activeDestination.nativeName}
                    </span>
                  </div>

                  <p className="mt-1 font-display text-lg italic text-[#E2BE7C]">
                    {activeDestination.subtitle}
                  </p>

                  <p className="mt-4 text-sm font-light leading-relaxed text-[#E8DFCF]/85">
                    {activeDestination.shortDescription}
                  </p>

                  <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[#C89D54]/15 pt-5">
                    <div>
                      <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#C89D54]">
                        <MapPin className="h-3 w-3" /> Coordinates
                      </span>
                      <span className="mt-1 block font-mono text-xs text-[#E8DFCF]">
                        {activeDestination.coordinates}
                      </span>
                    </div>
                    <div>
                      <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#C89D54]">
                        <Mountain className="h-3 w-3" /> Elevation
                      </span>
                      <span className="mt-1 block font-mono text-xs text-[#E8DFCF]">
                        {activeDestination.elevation}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => onSelectDestination?.(activeDestination)}
                    className="inline-flex flex-1 items-center justify-center gap-2 bg-[#C89D54] px-4 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-[#0D0C0B] transition-colors hover:bg-[#E2BE7C]"
                  >
                    <span>Full Dossier</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleJumpTo3D(activeDestination.id)}
                    className="inline-flex flex-1 items-center justify-center gap-2 border border-[#C89D54]/45 px-4 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-[#F4EFE6] transition-colors hover:border-[#C89D54] hover:text-[#E2BE7C]"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    <span>3D Stage</span>
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
