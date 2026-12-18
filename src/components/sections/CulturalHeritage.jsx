import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { CULTURAL_HERITAGE } from '../../data/culture';
import { usePrefersReducedMotion } from '../../utils/webglSupport';

export function CulturalHeritage() {
  const [activeIndex, setActiveIndex] = useState(0);
  const prefersReduced = usePrefersReducedMotion();

  const activeCulture = CULTURAL_HERITAGE[activeIndex] || CULTURAL_HERITAGE[0];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? CULTURAL_HERITAGE.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === CULTURAL_HERITAGE.length - 1 ? 0 : prev + 1));
  };

  return (
    <section
      id="culture"
      className="relative border-t border-[#C89D54]/20 bg-[#141210] py-24 text-[#F4EFE6] sm:py-32"
    >
      <div className="mx-auto max-w-[1400px] px-6 sm:px-10 lg:px-14">
        {/* Section Heading */}
        <div className="grid grid-cols-1 gap-8 border-b border-[#C89D54]/20 pb-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.28em] text-[#C89D54]">
              03 / Ethiopian Cultural Heritage
            </p>
            <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-light tracking-wide text-[#F4EFE6]">
              Living Rituals of Craft, Sound &amp; Hospitality
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="text-sm sm:text-base font-light leading-relaxed text-[#C9BFA9]">
              Beyond monumental stone lies Ethiopia’s living soul—ceremonial coffee roasting, handwoven cotton geometry, ancient pentatonic music, and unbroken literary heritage.
            </p>
          </div>
        </div>

        {/* Interactive Split Showcase */}
        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left Cultural Index List */}
          <div className="lg:col-span-5">
            <div className="divide-y divide-[#C89D54]/15 border-y border-[#C89D54]/15">
              {CULTURAL_HERITAGE.map((item, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`group flex w-full items-start justify-between gap-4 py-5 text-left transition-all duration-300 ${
                      isSelected ? 'pl-3 border-l-2 border-[#C89D54]' : 'pl-0 hover:pl-2'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`font-mono text-xs ${
                            isSelected ? 'text-[#C89D54]' : 'text-[#C9BFA9]/55'
                          }`}
                        >
                          {item.index}
                        </span>
                        <h3
                          className={`font-display text-2xl sm:text-3xl transition-colors ${
                            isSelected
                              ? 'text-[#F4EFE6]'
                              : 'text-[#C9BFA9]/80 group-hover:text-[#F4EFE6]'
                          }`}
                        >
                          {item.title}
                        </h3>
                      </div>
                      <p className="mt-1 pl-7 font-mono text-[11px] uppercase tracking-[0.18em] text-[#C89D54]/80">
                        {item.localTerm}
                      </p>
                    </div>
                    <span
                      className={`mt-2 h-px shrink-0 transition-all duration-300 ${
                        isSelected
                          ? 'w-8 bg-[#C89D54]'
                          : 'w-4 bg-[#C9BFA9]/25 group-hover:w-6'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Step Controls */}
            <div className="mt-6 flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#C9BFA9]/70">
                Plate {activeCulture.index} / 0{CULTURAL_HERITAGE.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous cultural tradition"
                  className="border border-[#C89D54]/30 p-2.5 text-[#F4EFE6] transition-colors hover:border-[#C89D54] hover:text-[#C89D54]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Next cultural tradition"
                  className="border border-[#C89D54]/30 p-2.5 text-[#F4EFE6] transition-colors hover:border-[#C89D54] hover:text-[#C89D54]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Exhibition Plate & Narrative */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeCulture.id}
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
                animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="relative overflow-hidden border border-[#C89D54]/25 bg-[#0D0C0B]">
                  <div className="aspect-[16/10] w-full overflow-hidden">
                    <img
                      src={activeCulture.image}
                      alt={`${activeCulture.title} — ${activeCulture.subtitle}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#C89D54]/20 bg-[#0D0C0B]/90 px-5 py-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[#E2BE7C]">
                    <span>{activeCulture.localTerm}</span>
                    <span className="inline-flex items-center gap-1.5 text-[#C9BFA9]">
                      <MapPin className="h-3 w-3 text-[#C89D54]" />
                      {activeCulture.originRegion}
                    </span>
                  </div>
                </div>

                <div className="mt-7">
                  <p className="font-display text-2xl sm:text-3xl italic text-[#E2BE7C]">
                    {activeCulture.subtitle}
                  </p>
                  <p className="mt-4 text-sm sm:text-base font-light leading-relaxed text-[#E8DFCF]/90">
                    {activeCulture.story}
                  </p>

                  {/* Three Key Cultural Attributes */}
                  <div className="mt-7 grid grid-cols-1 gap-4 border-t border-[#C89D54]/15 pt-6 sm:grid-cols-3">
                    {activeCulture.keyElements.map((element, elementIdx) => (
                      <div
                        key={element}
                        className="border border-[#C89D54]/15 bg-[#0D0C0B]/55 p-4"
                      >
                        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C89D54]">
                          Element 0{elementIdx + 1}
                        </span>
                        <p className="mt-2 text-xs sm:text-sm font-light leading-relaxed text-[#E8DFCF]">
                          {element}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
