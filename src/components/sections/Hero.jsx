import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight, Compass } from 'lucide-react';
import { scrollToTarget, usePrefersReducedMotion } from '../../utils/webglSupport';

gsap.registerPlugin(ScrollTrigger);

export function Hero() {
  const heroRef = useRef(null);
  const bgRef = useRef(null);
  const contentRef = useRef(null);
  const prefersReduced = usePrefersReducedMotion();

  useEffect(() => {
    if (prefersReduced || !heroRef.current) return undefined;

    const ctx = gsap.context(() => {
      // Initial entrance choreography
      gsap.from('.hero-reveal', {
        y: 34,
        opacity: 0,
        duration: 1.15,
        stagger: 0.13,
        ease: 'power3.out',
        clearProps: 'transform',
      });

      // Subtle atmospheric Ken Burns settle
      gsap.fromTo(
        bgRef.current,
        { scale: 1.1 },
        { scale: 1.0, duration: 2.4, ease: 'power2.out' }
      );

      // Gentle parallax drift as user scrolls past hero
      gsap.to(bgRef.current, {
        yPercent: 18,
        ease: 'none',
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });

      gsap.to(contentRef.current, {
        yPercent: -10,
        opacity: 0.2,
        ease: 'none',
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
    }, heroRef);

    return () => ctx.revert();
  }, [prefersReduced]);

  return (
    <section
      id="home"
      ref={heroRef}
      className="relative flex min-h-[100svh] w-full items-center justify-center overflow-hidden bg-[#0D0C0B] pt-20"
    >
      {/* Full-Screen Cinematic Landscape Backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          ref={bgRef}
          src="/images/hero-highlands.jpg"
          alt="Simien Mountains highland escarpment in Ethiopia bathed in golden dawn light"
          className="h-full w-full object-cover object-center will-change-transform"
        />

        {/* Atmospheric chiaroscuro overlays */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(13,12,11,0.22) 0%, rgba(13,12,11,0.72) 68%, rgba(13,12,11,0.96) 100%)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D0C0B] via-[#0D0C0B]/35 to-[#0D0C0B]/65" />

        {/* Subtle golden highland horizon haze */}
        <div
          className="absolute inset-x-0 bottom-0 h-1/2 opacity-35"
          style={{
            background:
              'radial-gradient(ellipse at 50% 100%, rgba(200,157,84,0.22) 0%, rgba(13,12,11,0) 70%)',
          }}
        />
      </div>

      {/* Editorial Foreground */}
      <div
        ref={contentRef}
        className="relative z-10 mx-auto flex w-full max-w-[1400px] flex-col items-center px-6 text-center sm:px-10 lg:px-14"
      >
        {/* Coordinates / Prologue Tag */}
        <div className="hero-reveal mb-6 flex items-center gap-3 border border-[#C89D54]/30 bg-[#0D0C0B]/55 px-4 py-1.5 backdrop-blur-sm">
          <Compass className="h-3.5 w-3.5 text-[#C89D54]" />
          <span className="font-mono text-[10px] sm:text-xs uppercase tracking-[0.28em] text-[#E2BE7C]">
            Horn of Africa • 13°N — 38°E • Cradle of Humanity
          </span>
        </div>

        {/* Monumental Display Heading */}
        <h1 className="hero-reveal font-display text-[clamp(4.1rem,11.5vw,9.5rem)] font-light leading-[0.88] tracking-[0.14em] text-[#F4EFE6] uppercase">
          ETHIOPIA
        </h1>

        {/* Poetic Subtitle */}
        <p className="hero-reveal mt-5 font-display text-2xl sm:text-3xl md:text-4xl font-normal italic tracking-wide text-[#E2BE7C]">
          An Ancient Land. A Timeless Story.
        </p>

        {/* Hairline Divider */}
        <div className="hero-reveal my-7 flex items-center gap-4">
          <span className="h-px w-12 bg-[#C89D54]/45" />
          <span className="h-1.5 w-1.5 rotate-45 bg-[#C89D54]" />
          <span className="h-px w-12 bg-[#C89D54]/45" />
        </div>

        {/* Description */}
        <p className="hero-reveal max-w-xl text-sm sm:text-base md:text-lg font-light leading-relaxed text-[#E8DFCF]/90">
          Discover the extraordinary history, cultural heritage, and breathtaking landscapes of Ethiopia.
        </p>

        {/* Primary Action Pair */}
        <div className="hero-reveal mt-10 flex flex-col sm:flex-row items-center gap-4 sm:gap-5">
          <button
            type="button"
            onClick={() => scrollToTarget('#history')}
            className="group inline-flex w-full sm:w-auto items-center justify-center gap-3 bg-[#C89D54] px-8 py-4 text-xs font-medium uppercase tracking-[0.22em] text-[#0D0C0B] transition-all duration-300 hover:bg-[#E2BE7C]"
          >
            <span>Explore Ethiopia</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </button>

          <button
            type="button"
            onClick={() => scrollToTarget('#destinations')}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-3 border border-[#F4EFE6]/35 bg-[#0D0C0B]/45 px-8 py-4 text-xs font-medium uppercase tracking-[0.22em] text-[#F4EFE6] backdrop-blur-sm transition-all duration-300 hover:border-[#C89D54] hover:text-[#E2BE7C]"
          >
            <span>Discover Our History</span>
          </button>
        </div>
      </div>

      {/* Bottom Scroll Indicator */}
      <button
        type="button"
        onClick={() => scrollToTarget('#history')}
        aria-label="Scroll to Historical Journey"
        className="group absolute bottom-8 left-1/2 z-10 -translate-x-1/2 flex flex-col items-center gap-2 text-[#C9BFA9]/75 transition-colors hover:text-[#E2BE7C]"
      >
        <span className="font-mono text-[9px] uppercase tracking-[0.3em]">
          Scroll to Begin
        </span>
        <div className="flex h-9 w-px flex-col items-center overflow-hidden bg-[#C89D54]/25">
          <span className="h-4 w-px bg-[#C89D54] animate-bounce" />
        </div>
        <ArrowDown className="h-3.5 w-3.5 text-[#C89D54]/80 transition-transform duration-300 group-hover:translate-y-0.5" />
      </button>
    </section>
  );
}
