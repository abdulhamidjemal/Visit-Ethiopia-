import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { BrandMark } from '../common/BrandMark';
import { DESTINATIONS } from '../../data/destinations';
import { FOOTER_DISCOVERY_LINKS, NAV_LINKS, SOCIAL_LINKS } from '../../data/navigation';
import { scrollToJourneyChapter, scrollToTarget } from '../../utils/webglSupport';

export function Footer() {
  const handleAnchor = (event, href) => {
    event.preventDefault();
    scrollToTarget(href);
  };

  return (
    <footer className="border-t border-[#C89D54]/20 bg-[#090807] text-[#F4EFE6]">
      <div className="mx-auto max-w-[1400px] px-6 py-16 sm:px-10 sm:py-20 lg:px-14">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Brand Colophon */}
          <div className="lg:col-span-5">
            <a
              href="#home"
              onClick={(e) => handleAnchor(e, '#home')}
              className="inline-flex items-center gap-3 focus:outline-none"
            >
              <BrandMark className="h-8 w-8 text-[#C89D54]" />
              <span className="font-sans text-sm font-medium tracking-[0.28em] text-[#F4EFE6]">
                EXPLORE ETHIOPIA
              </span>
            </a>

            <p className="mt-5 max-w-md text-sm font-light leading-relaxed text-[#C9BFA9]">
              An immersive digital cultural archive celebrating Ethiopia’s living sanctuaries, ancient dynasties, artisanal traditions, and highland geography through spatial storytelling.
            </p>

            <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.24em] text-[#C89D54]/85">
              Adwa • Lalibela • Aksum • Gondar • Harar Jugol • Tiya
            </p>
          </div>

          {/* Navigation Column */}
          <div className="sm:col-span-4 lg:col-span-2">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#C89D54]">
              Navigation
            </h3>
            <ul className="mt-4 space-y-3">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={(e) => handleAnchor(e, link.href)}
                    className="text-sm font-light text-[#E8DFCF]/80 transition-colors hover:text-[#C89D54]"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Destinations Column */}
          <div className="sm:col-span-4 lg:col-span-3">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#C89D54]">
              Historical Waypoints
            </h3>
            <ul className="mt-4 space-y-3">
              {DESTINATIONS.map((dest, idx) => (
                <li key={dest.id}>
                  <button
                    type="button"
                    onClick={() => scrollToJourneyChapter(idx, DESTINATIONS.length)}
                    className="inline-flex items-center gap-2 text-left text-sm font-light text-[#E8DFCF]/80 transition-colors hover:text-[#C89D54]"
                  >
                    <span className="font-mono text-[10px] text-[#C89D54]/70">
                      {dest.index}
                    </span>
                    <span>{dest.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Journal & Discovery */}
          <div className="sm:col-span-4 lg:col-span-2">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#C89D54]">
              Archive &amp; Social
            </h3>
            <ul className="mt-4 space-y-3">
              {SOCIAL_LINKS.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    onClick={(e) => handleAnchor(e, item.href)}
                    className="group inline-flex items-center gap-1.5 text-sm font-light text-[#E8DFCF]/80 transition-colors hover:text-[#C89D54]"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="h-3 w-3 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                </li>
              ))}
              {FOOTER_DISCOVERY_LINKS.slice(0, 1).map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    onClick={(e) => handleAnchor(e, item.href)}
                    className="text-xs font-mono uppercase tracking-[0.16em] text-[#C89D54]/90 transition-colors hover:text-[#E2BE7C]"
                  >
                    Return to 3D Journey
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-[#C89D54]/15 pt-8 sm:flex-row sm:items-center">
          <p className="font-mono text-[11px] tracking-[0.16em] text-[#C9BFA9]/65">
            &copy; {new Date().getFullYear()} EXPLORE ETHIOPIA — CULTURAL &amp; HISTORICAL EXPERIENCE
          </p>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C89D54]/70">
            Phase I Foundation • GLB Spatial Architecture Ready
          </p>
        </div>
      </div>
    </footer>
  );
}
