import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Compass, MapPin } from 'lucide-react';
import { CIRCUIT_FILTERS, DESTINATIONS } from '../../data/destinations';
import { scrollToJourneyChapter, usePrefersReducedMotion } from '../../utils/webglSupport';

export function DestinationExplorer({ onSelectDestination }) {
  const [activeCircuit, setActiveCircuit] = useState('All Destinations');
  const prefersReduced = usePrefersReducedMotion();

  const filteredDestinations = useMemo(() => {
    if (activeCircuit === 'All Destinations') return DESTINATIONS;
    return DESTINATIONS.filter((dest) => dest.circuit === activeCircuit);
  }, [activeCircuit]);

  const jumpToJourneyStop = (destId) => {
    const idx = DESTINATIONS.findIndex((item) => item.id === destId);
    scrollToJourneyChapter(Math.max(idx, 0), DESTINATIONS.length);
  };

  return (
    <section
      id="destinations"
      className="relative bg-[#F4EFE6] py-24 text-[#141210] sm:py-32"
    >
      <div className="mx-auto max-w-[1400px] px-6 sm:px-10 lg:px-14">
        {/* Editorial Header */}
        <div className="grid grid-cols-1 gap-8 border-b border-[#141210]/15 pb-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.28em] text-[#8C682C]">
              02 / Destination Explorer
            </p>
            <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-light tracking-tight text-[#141210]">
              Sacred Citadels &amp; Megalithic Horizons
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="text-sm sm:text-base font-light leading-relaxed text-[#463F36]">
              Each Ethiopian heritage site anchors an unbroken chapter of architecture, faith, and artistry—preserved across highland plateaus and ancient rift corridors.
            </p>
          </div>
        </div>

        {/* Circuit Filter Strip */}
        <div className="mt-8 flex flex-wrap items-center gap-2 border-b border-[#141210]/10 pb-8">
          {CIRCUIT_FILTERS.map((circuit) => {
            const isActive = activeCircuit === circuit;
            return (
              <button
                key={circuit}
                type="button"
                onClick={() => setActiveCircuit(circuit)}
                className={`px-4 py-2 text-xs uppercase tracking-[0.18em] transition-all duration-300 ${
                  isActive
                    ? 'bg-[#141210] text-[#F4EFE6]'
                    : 'border border-[#141210]/20 bg-transparent text-[#463F36] hover:border-[#8C682C] hover:text-[#141210]'
                }`}
              >
                {circuit}
              </button>
            );
          })}
        </div>

        {/* Editorial Asymmetric Exhibition Grid */}
        <div className="mt-14 grid grid-cols-1 gap-x-10 gap-y-16 lg:grid-cols-12">
          {filteredDestinations.map((dest, idx) => {
            const isLeadPlate = idx === 0 && filteredDestinations.length > 2;

            if (isLeadPlate) {
              return (
                <motion.article
                  key={dest.id}
                  initial={prefersReduced ? false : { opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  className="group grid grid-cols-1 gap-8 border-b border-[#141210]/15 pb-14 lg:col-span-12 lg:grid-cols-12 lg:items-center"
                >
                  {/* Lead Wide Photography Plate */}
                  <div className="relative overflow-hidden border border-[#141210]/15 bg-[#141210] lg:col-span-7">
                    <div className="aspect-[16/10] w-full overflow-hidden">
                      <img
                        src={dest.image}
                        alt={`${dest.name} — ${dest.subtitle}`}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="absolute top-4 left-4 border border-[#F4EFE6]/30 bg-[#0D0C0B]/75 px-3 py-1 backdrop-blur-sm">
                      <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#E2BE7C]">
                        Featured Plate • {dest.index}
                      </span>
                    </div>
                  </div>

                  {/* Lead Editorial Column */}
                  <div className="flex flex-col justify-between lg:col-span-5 lg:pl-4">
                    <div>
                      <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-[#8C682C]">
                        <MapPin className="h-3.5 w-3.5" />
                        <span>{dest.location}</span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-baseline gap-3">
                        <h3 className="font-display text-4xl sm:text-5xl font-normal text-[#141210]">
                          {dest.name}
                        </h3>
                        <span className="text-base text-[#8C682C]">{dest.nativeName}</span>
                      </div>

                      <p className="mt-1 font-display text-xl italic text-[#5B4930]">
                        {dest.subtitle}
                      </p>

                      <p className="mt-5 text-sm sm:text-base font-light leading-relaxed text-[#2F2A24]">
                        {dest.shortDescription}
                      </p>

                      <div className="mt-6 border-l-2 border-[#C89D54] pl-4">
                        <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#8C682C]">
                          Historical Significance
                        </span>
                        <p className="mt-1.5 text-sm font-light leading-relaxed text-[#463F36]">
                          {dest.historicalSignificance}
                        </p>
                      </div>
                    </div>

                    <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-[#141210]/15 pt-6">
                      <button
                        type="button"
                        onClick={() => onSelectDestination?.(dest)}
                        className="inline-flex items-center gap-2.5 bg-[#141210] px-6 py-3.5 text-xs uppercase tracking-[0.2em] text-[#F4EFE6] transition-colors hover:bg-[#8C682C]"
                      >
                        <span>Explore</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => jumpToJourneyStop(dest.id)}
                        className="inline-flex items-center gap-2 border border-[#141210]/25 px-5 py-3.5 text-xs uppercase tracking-[0.2em] text-[#141210] transition-colors hover:border-[#8C682C] hover:text-[#8C682C]"
                      >
                        <Compass className="h-3.5 w-3.5" />
                        <span>3D Journey</span>
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            }

            return (
              <motion.article
                key={dest.id}
                initial={prefersReduced ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.65, delay: (idx % 2) * 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="group flex flex-col justify-between border-b border-[#141210]/15 pb-12 lg:col-span-6"
              >
                <div>
                  {/* Photographic Frame */}
                  <div className="relative overflow-hidden border border-[#141210]/15 bg-[#141210]">
                    <div className="aspect-[16/10] w-full overflow-hidden">
                      <img
                        src={dest.image}
                        alt={`${dest.name} — ${dest.subtitle}`}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="flex items-center justify-between border-t border-[#141210]/15 bg-[#E8DFCF]/65 px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#463F36]">
                      <span>{dest.index} — UNESCO {dest.unescoYear}</span>
                      <span>{dest.elevation}</span>
                    </div>
                  </div>

                  {/* Metadata & Copy */}
                  <div className="mt-6">
                    <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[#8C682C]">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>{dest.location}</span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-baseline gap-3">
                      <h3 className="font-display text-3xl sm:text-4xl font-normal text-[#141210]">
                        {dest.name}
                      </h3>
                      <span className="text-sm text-[#8C682C]">{dest.nativeName}</span>
                    </div>

                    <p className="mt-2 text-sm sm:text-base font-light leading-relaxed text-[#2F2A24]">
                      {dest.shortDescription}
                    </p>

                    <div className="mt-4 border-l border-[#8C682C]/55 pl-3.5">
                      <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#8C682C]">
                        Significance
                      </span>
                      <p className="mt-1 text-xs sm:text-sm font-light leading-relaxed text-[#463F36]">
                        {dest.historicalSignificance}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Action Row */}
                <div className="mt-7 flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onSelectDestination?.(dest)}
                    className="inline-flex items-center gap-2 bg-[#141210] px-5 py-3 text-xs uppercase tracking-[0.2em] text-[#F4EFE6] transition-colors hover:bg-[#8C682C]"
                  >
                    <span>Explore</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => jumpToJourneyStop(dest.id)}
                    className="inline-flex items-center gap-2 border border-[#141210]/25 px-4 py-3 text-xs uppercase tracking-[0.2em] text-[#141210] transition-colors hover:border-[#8C682C] hover:text-[#8C682C]"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    <span>3D Stage</span>
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
