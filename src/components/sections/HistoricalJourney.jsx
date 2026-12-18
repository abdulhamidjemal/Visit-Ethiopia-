import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Box, ChevronDown, MapPin, Mountain, Sparkles } from 'lucide-react';
import { DESTINATIONS } from '../../data/destinations';
import { hasExternalModel } from '../../utils/modelRegistry';
import {
  detectWebGLSupport,
  scrollToJourneyChapter,
  usePrefersReducedMotion,
} from '../../utils/webglSupport';
import { ErrorBoundary } from '../common/ErrorBoundary';

gsap.registerPlugin(ScrollTrigger);

const LazyJourneyCanvas = lazy(() => import('../three/JourneyCanvas'));

/**
 * Graceful non-WebGL / Low-Graphics Archival Exhibition Fallback.
 * Also serves as the immediate visual placeholder while the 3D bundle lazy-loads.
 */
function ArchivalStageFallback({ activeDestination, prefersReduced }) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0D0C0B]">
      <AnimatePresence mode="wait">
        <motion.div
          key={activeDestination.id}
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 1.04 }}
          animate={prefersReduced ? { opacity: 1 } : { opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 flex items-center justify-end lg:pr-20 xl:pr-28"
        >
          <div className="relative mx-6 mt-12 aspect-[16/9] w-full max-w-3xl overflow-hidden border border-[#C89D54]/30 bg-[#141210] shadow-2xl lg:mt-0">
            <img
              src={activeDestination.image}
              alt={`${activeDestination.name} — ${activeDestination.subtitle}`}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D0C0B]/70 via-transparent to-transparent" />
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function HistoricalJourney({ onSelectDestination }) {
  const trackRef = useRef(null);
  const progressRef = useRef(0);

  const [activeIndex, setActiveIndex] = useState(0);
  const [showFactsPanel, setShowFactsPanel] = useState(false);
  const [webglReady, setWebglReady] = useState(false);
  const [canvasFailed, setCanvasFailed] = useState(false);
  const [useFallbackMode, setUseFallbackMode] = useState(false);
  const prefersReduced = usePrefersReducedMotion();

  useEffect(() => {
    setWebglReady(detectWebGLSupport());
  }, []);

  useEffect(() => {
    if (!trackRef.current) return undefined;

    const trigger = ScrollTrigger.create({
      trigger: trackRef.current,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        progressRef.current = self.progress;
        const nextIndex = Math.min(
          DESTINATIONS.length - 1,
          Math.max(0, Math.floor(self.progress * DESTINATIONS.length + 0.14))
        );
        setActiveIndex((prev) => (prev === nextIndex ? prev : nextIndex));
      },
    });

    return () => {
      trigger.kill();
    };
  }, []);

  const activeDestination = DESTINATIONS[activeIndex] || DESTINATIONS[0];
  const isModelLoaded = hasExternalModel(activeDestination);
  const showThreeCanvas = webglReady && !canvasFailed && !useFallbackMode;

  return (
    <section id="history" className="relative bg-[#0D0C0B] text-[#F4EFE6]">
      {/* Editorial Prologue Header */}
      <div className="mx-auto max-w-[1400px] border-t border-[#C89D54]/20 px-6 pt-24 pb-14 sm:px-10 lg:px-14">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.28em] text-[#C89D54]">
              01 / Scroll-Driven Historical Odyssey
            </p>
            <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-light tracking-wide text-[#F4EFE6]">
              Three Millennia Carved in Stone &amp; Memory
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="text-sm sm:text-base font-light leading-relaxed text-[#C9BFA9]">
              Scroll continuously to travel across five sacred and imperial sanctuaries—from the sunken monoliths of Lalibela to the Rift Valley stelae of Tiya.
            </p>
          </div>
        </div>
      </div>

      {/* Pinned / Sticky Scroll Track */}
      <div
        id="history-scroll-track"
        ref={trackRef}
        className="relative h-[560vh] w-full"
      >
        <div className="sticky top-0 h-[100svh] w-full overflow-hidden border-y border-[#C89D54]/15 bg-[#0D0C0B]">
          {/* Lazy-Loaded 3D Canvas Layer or Graceful Fallback */}
          <div className="absolute inset-0">
            {showThreeCanvas ? (
              <ErrorBoundary
                onError={() => setCanvasFailed(true)}
                fallback={
                  <ArchivalStageFallback
                    activeDestination={activeDestination}
                    prefersReduced={prefersReduced}
                  />
                }
              >
                <Suspense
                  fallback={
                    <ArchivalStageFallback
                      activeDestination={activeDestination}
                      prefersReduced={prefersReduced}
                    />
                  }
                >
                  <LazyJourneyCanvas
                    destinations={DESTINATIONS}
                    activeIndex={activeIndex}
                    progressRef={progressRef}
                    prefersReduced={prefersReduced}
                    onContextLost={() => setCanvasFailed(true)}
                  />
                </Suspense>
              </ErrorBoundary>
            ) : (
              <ArchivalStageFallback
                activeDestination={activeDestination}
                prefersReduced={prefersReduced}
              />
            )}
          </div>

          {/* Subtle Left Scrim for Crisp Editorial Legibility */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(13,12,11,0.86) 0%, rgba(13,12,11,0.52) 34%, rgba(13,12,11,0.06) 66%, rgba(13,12,11,0.32) 100%)',
            }}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0C0B]/68 via-transparent to-[#0D0C0B]/35" />

          {/* Unified HUD Column: Top Chapter Status + Bottom Narrative & Progress Rail */}
          <div className="relative z-20 mx-auto flex h-full max-w-[1400px] flex-col justify-between px-6 pt-20 pb-8 sm:px-10 sm:pt-24 sm:pb-12 lg:px-14 lg:pb-14">
            {/* Top Bar Inside Sticky Stage */}
            <div className="flex shrink-0 items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="font-mono text-[10px] sm:text-xs uppercase tracking-[0.26em] text-[#C89D54]">
                  Chapter {activeDestination.index} / 0{DESTINATIONS.length}
                </span>
                <span className="hidden sm:inline-block h-px w-8 bg-[#C89D54]/35" />
                <span className="hidden sm:inline-block font-mono text-[10px] uppercase tracking-[0.22em] text-[#C9BFA9]/75">
                  {activeDestination.threeConfig.lightingMood}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className="hidden sm:inline-flex items-center gap-1.5 border border-[#C89D54]/25 bg-[#141210]/75 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#C9BFA9] backdrop-blur-sm"
                  title={
                    isModelLoaded
                      ? 'Draco-compressed 3D architectural environment active'
                      : '3D destination stage initializing'
                  }
                >
                  <Box className="h-3 w-3 text-[#C89D54]" />
                  <span>
                    {isModelLoaded
                      ? '3D Reconstruction • Draco GLB'
                      : '3D Stage • Streaming'}
                  </span>
                </span>

                {webglReady && !canvasFailed && (
                  <button
                    type="button"
                    onClick={() => setUseFallbackMode((prev) => !prev)}
                    className="border border-[#C89D54]/25 bg-[#141210]/75 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#F4EFE6]/85 backdrop-blur-sm transition-colors hover:border-[#C89D54] hover:text-[#E2BE7C]"
                  >
                    {useFallbackMode ? 'Enable 3D Stage' : '2D Plate Mode'}
                  </button>
                )}
              </div>
            </div>

            {/* Bottom Left Editorial Overlay + Right Progress Rail */}
            <div className="mt-4 flex flex-col justify-end lg:flex-row lg:items-end lg:justify-between">
            {/* Active Destination Narrative */}
            <div className="max-w-lg">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeDestination.id}
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 18 }}
                  animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="mb-3 flex flex-wrap items-center gap-3 text-[11px] font-mono uppercase tracking-[0.22em] text-[#E2BE7C]">
                    <span>UNESCO {activeDestination.unescoYear}</span>
                    <span className="text-[#C89D54]/50">•</span>
                    <span>{activeDestination.era}</span>
                  </div>

                  <div className="flex items-baseline gap-4">
                    <h3 className="font-display text-4xl sm:text-5xl lg:text-6xl font-normal tracking-wide text-[#F4EFE6]">
                      {activeDestination.name}
                    </h3>
                    <span className="font-sans text-base sm:text-lg text-[#C89D54]/85">
                      {activeDestination.nativeName}
                    </span>
                  </div>

                  <p className="mt-1.5 font-display text-xl sm:text-2xl italic text-[#E2BE7C]">
                    {activeDestination.subtitle}
                  </p>

                  <p className="mt-4 text-sm sm:text-base font-light leading-relaxed text-[#E8DFCF]/90">
                    {activeDestination.journeyNarrative}
                  </p>

                  {/* Location, Coordinates & Elevation Bar */}
                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#C89D54]/20 pt-4 font-mono text-[11px] text-[#C9BFA9]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#C89D54]" />
                      {activeDestination.location}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Mountain className="h-3.5 w-3.5 text-[#C89D54]" />
                      Elev. {activeDestination.elevation}
                    </span>
                  </div>

                  {/* Collapsible Significance & Interesting Facts (non-obstructive) */}
                  <AnimatePresence initial={false}>
                    {showFactsPanel && (
                      <motion.div
                        initial={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                        animate={prefersReduced ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
                        exit={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-4 border border-[#C89D54]/25 bg-[#0D0C0B]/85 p-4 backdrop-blur-md">
                          <p className="text-xs font-light leading-relaxed text-[#E8DFCF]/90">
                            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#C89D54]">
                              Significance:{' '}
                            </span>
                            {activeDestination.historicalSignificance}
                          </p>
                          <ul className="mt-2.5 space-y-1.5 border-t border-[#C89D54]/15 pt-2.5">
                            {activeDestination.highlights.slice(0, 2).map((fact) => (
                              <li
                                key={fact}
                                className="flex items-start gap-2 text-[11px] font-light text-[#C9BFA9]"
                              >
                                <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-[#C89D54]" />
                                <span>{fact}</span>
                              </li>
                            ))}
                          </ul>
                          {activeDestination.threeConfig?.modelNote && (
                            <p className="mt-2.5 border-t border-[#C89D54]/10 pt-2 font-mono text-[9px] uppercase tracking-[0.14em] text-[#C9BFA9]/60">
                              {activeDestination.threeConfig.modelNote}
                            </p>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectDestination?.(activeDestination)}
                      className="group inline-flex items-center gap-2.5 border border-[#C89D54]/60 bg-[#141210]/80 px-5 py-3 text-xs uppercase tracking-[0.2em] text-[#F4EFE6] backdrop-blur-sm transition-all duration-300 hover:bg-[#C89D54] hover:text-[#0D0C0B]"
                    >
                      <span>Read Historical Dossier</span>
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowFactsPanel((prev) => !prev)}
                      className="inline-flex items-center gap-2 border border-white/15 bg-[#141210]/70 px-4 py-3 text-[11px] uppercase tracking-[0.18em] text-[#E8DFCF] backdrop-blur-sm transition-colors hover:border-[#C89D54] hover:text-[#E2BE7C]"
                      aria-expanded={showFactsPanel}
                    >
                      <span>{showFactsPanel ? 'Hide Facts' : 'Significance & Facts'}</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform duration-300 ${
                          showFactsPanel ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Journey Waypoint Progress Rail */}
            <nav
              aria-label="Historical Journey Chapters"
              className="mt-8 flex items-center gap-2 overflow-x-auto pb-1 lg:mt-0 lg:flex-col lg:items-end lg:gap-3 lg:overflow-visible"
            >
              {DESTINATIONS.map((dest, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => scrollToJourneyChapter(idx, DESTINATIONS.length)}
                    className={`group flex shrink-0 items-center gap-3 px-3 py-2 text-left transition-all duration-300 lg:px-0 lg:py-1 ${
                      isActive
                        ? 'border border-[#C89D54]/60 bg-[#141210]/85 text-[#F4EFE6] lg:border-0 lg:bg-transparent'
                        : 'border border-white/10 bg-[#141210]/45 text-[#C9BFA9]/65 hover:text-[#F4EFE6] lg:border-0 lg:bg-transparent'
                    }`}
                  >
                    <span
                      className={`font-mono text-[10px] tracking-[0.2em] ${
                        isActive ? 'text-[#C89D54]' : 'text-[#C9BFA9]/55'
                      }`}
                    >
                      {dest.index}
                    </span>
                    <span
                      className={`text-xs uppercase tracking-[0.18em] transition-colors ${
                        isActive ? 'text-[#F4EFE6]' : 'text-[#C9BFA9]/65 group-hover:text-[#F4EFE6]'
                      }`}
                    >
                      {dest.name}
                    </span>
                    <span
                      className={`hidden lg:block h-px transition-all duration-500 ${
                        isActive ? 'w-10 bg-[#C89D54]' : 'w-4 bg-[#C9BFA9]/25 group-hover:w-7'
                      }`}
                    />
                  </button>
                );
              })}
            </nav>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
