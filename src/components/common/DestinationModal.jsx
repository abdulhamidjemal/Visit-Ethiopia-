import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Compass, MapPin, Mountain, Sparkles, X } from 'lucide-react';
import { DESTINATIONS } from '../../data/destinations';
import { scrollToJourneyChapter, scrollToTarget, usePrefersReducedMotion } from '../../utils/webglSupport';

export function DestinationModal({ destination, onClose, onFocusMap }) {
  const prefersReduced = usePrefersReducedMotion();

  useEffect(() => {
    if (!destination) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [destination, onClose]);

  const handleJumpToJourney = () => {
    if (!destination) return;
    const idx = DESTINATIONS.findIndex((item) => item.id === destination.id);
    onClose();
    setTimeout(() => {
      scrollToJourneyChapter(Math.max(idx, 0), DESTINATIONS.length);
    }, 120);
  };

  const handleLocateOnMap = () => {
    if (!destination) return;
    onFocusMap?.(destination.id);
    onClose();
    setTimeout(() => {
      scrollToTarget('#about');
    }, 120);
  };

  return (
    <AnimatePresence>
      {destination && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0C0B]/88 p-4 sm:p-6 md:p-10 backdrop-blur-md"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="destination-modal-title"
        >
          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 24 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90svh] w-full max-w-4xl overflow-y-auto border border-[#C89D54]/30 bg-[#141210] text-[#F4EFE6] shadow-2xl"
          >
            {/* Sticky Modal Close Header */}
            <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[#C89D54]/20 bg-[#141210]/95 px-6 py-4 backdrop-blur-md sm:px-8">
              <div className="flex items-center gap-3 font-mono text-[10px] sm:text-xs uppercase tracking-[0.24em] text-[#C89D54]">
                <span>Archive Dossier {destination.index}</span>
                <span className="text-[#C89D54]/40">•</span>
                <span>UNESCO {destination.unescoYear}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-2 border border-[#C89D54]/30 px-3 py-1.5 text-xs uppercase tracking-[0.18em] text-[#F4EFE6]/85 transition-colors hover:border-[#C89D54] hover:text-[#C89D54]"
                aria-label="Close destination dossier"
              >
                <span className="hidden sm:inline">Close</span>
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Hero Photography Banner */}
            <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[#C89D54]/20 bg-[#0D0C0B]">
              <img
                src={destination.image}
                alt={`${destination.name} — ${destination.subtitle}`}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#141210] via-[#141210]/30 to-transparent" />
              <div className="absolute bottom-5 left-6 right-6 sm:bottom-8 sm:left-8 sm:right-8">
                <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#E2BE7C]">
                  {destination.location}
                </p>
                <div className="mt-1 flex flex-wrap items-baseline gap-3">
                  <h2
                    id="destination-modal-title"
                    className="font-display text-4xl sm:text-5xl font-normal text-[#F4EFE6]"
                  >
                    {destination.name}
                  </h2>
                  <span className="text-lg text-[#C89D54]">{destination.nativeName}</span>
                </div>
                <p className="mt-1 font-display text-xl italic text-[#E8DFCF]">
                  {destination.subtitle}
                </p>
              </div>
            </div>

            {/* Content Body */}
            <div className="grid grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <div>
                  <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#C89D54]">
                    Historical Significance
                  </h3>
                  <p className="text-sm sm:text-base font-light leading-relaxed text-[#E8DFCF]/90">
                    {destination.historicalSignificance}
                  </p>
                </div>

                <div>
                  <h3 className="mb-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#C89D54]">
                    Architectural Engineering
                  </h3>
                  <p className="text-sm sm:text-base font-light leading-relaxed text-[#C9BFA9]">
                    {destination.architecturalNotes}
                  </p>
                </div>

                <div>
                  <h3 className="mb-3 font-mono text-[11px] uppercase tracking-[0.22em] text-[#C89D54]">
                    Key Heritage Landmarks
                  </h3>
                  <ul className="space-y-2.5 border-t border-[#C89D54]/15 pt-3">
                    {destination.highlights.map((highlight) => (
                      <li
                        key={highlight}
                        className="flex items-start gap-2.5 text-sm font-light text-[#E8DFCF]"
                      >
                        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C89D54]" />
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Metadata & Navigation Actions */}
              <div className="flex flex-col justify-between border-t border-[#C89D54]/20 pt-6 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
                <div className="space-y-4">
                  <div className="border border-[#C89D54]/20 bg-[#0D0C0B]/70 p-4">
                    <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#C89D54]">
                      Era &amp; Provenance
                    </span>
                    <span className="mt-1 block text-sm font-normal text-[#F4EFE6]">
                      {destination.era}
                    </span>
                  </div>

                  <div className="border border-[#C89D54]/20 bg-[#0D0C0B]/70 p-4">
                    <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#C89D54]">
                      <MapPin className="h-3 w-3" /> Coordinates
                    </span>
                    <span className="mt-1 block font-mono text-xs text-[#F4EFE6]">
                      {destination.coordinates}
                    </span>
                  </div>

                  <div className="border border-[#C89D54]/20 bg-[#0D0C0B]/70 p-4">
                    <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#C89D54]">
                      <Mountain className="h-3 w-3" /> Highland Elevation
                    </span>
                    <span className="mt-1 block font-mono text-xs text-[#F4EFE6]">
                      {destination.elevation}
                    </span>
                  </div>
                </div>

                <div className="mt-8 space-y-3">
                  <button
                    type="button"
                    onClick={handleJumpToJourney}
                    className="flex w-full items-center justify-center gap-2.5 bg-[#C89D54] px-5 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-[#0D0C0B] transition-colors hover:bg-[#E2BE7C]"
                  >
                    <span>Experience in 3D Journey</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={handleLocateOnMap}
                    className="flex w-full items-center justify-center gap-2.5 border border-[#C89D54]/45 px-5 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-[#F4EFE6] transition-colors hover:border-[#C89D54] hover:text-[#E2BE7C]"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    <span>Locate on Geography Map</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
