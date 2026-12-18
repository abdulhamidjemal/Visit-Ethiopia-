import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { BrandMark } from '../common/BrandMark';
import { NAV_LINKS } from '../../data/navigation';
import { scrollToTarget, usePrefersReducedMotion } from '../../utils/webglSupport';

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const prefersReduced = usePrefersReducedMotion();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 40);

      const sectionIds = ['home', 'history', 'destinations', 'culture', 'about'];
      const viewportMarker = window.scrollY + window.innerHeight * 0.35;

      for (let i = sectionIds.length - 1; i >= 0; i -= 1) {
        const el = document.getElementById(sectionIds[i]);
        if (el && el.offsetTop <= viewportMarker) {
          setActiveSection(sectionIds[i]);
          break;
        }
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const handleNavClick = (event, href) => {
    event.preventDefault();
    setMobileMenuOpen(false);
    scrollToTarget(href);
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          isScrolled
            ? 'bg-[#0D0C0B]/82 backdrop-blur-md border-b border-[#C89D54]/20 py-3.5'
            : 'bg-gradient-to-b from-[#0D0C0B]/75 via-[#0D0C0B]/35 to-transparent border-b border-white/10 py-5'
        }`}
      >
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-6 sm:px-10 lg:px-14">
          {/* Logo */}
          <a
            href="#home"
            onClick={(e) => handleNavClick(e, '#home')}
            className="group flex items-center gap-3 focus:outline-none"
            aria-label="Explore Ethiopia Home"
          >
            <BrandMark className="h-7 w-7 text-[#C89D54] transition-transform duration-500 group-hover:rotate-45" />
            <div className="flex flex-col">
              <span className="font-sans text-xs sm:text-sm font-medium tracking-[0.28em] text-[#F4EFE6]">
                EXPLORE ETHIOPIA
              </span>
              <span className="hidden sm:block font-mono text-[9px] tracking-[0.22em] text-[#C89D54]/80 uppercase">
                Living Heritage Archive
              </span>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8 lg:gap-10" aria-label="Primary Navigation">
            {NAV_LINKS.map((link) => {
              const targetId = link.href.replace('#', '');
              const isActive = activeSection === targetId;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className={`relative py-1 text-xs uppercase tracking-[0.2em] transition-colors duration-300 ${
                    isActive ? 'text-[#C89D54]' : 'text-[#F4EFE6]/80 hover:text-[#F4EFE6]'
                  }`}
                >
                  {link.label}
                  <span
                    className={`absolute left-0 bottom-0 h-px bg-[#C89D54] transition-all duration-300 ${
                      isActive ? 'w-full opacity-100' : 'w-0 opacity-0'
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          {/* Desktop Action & Mobile Toggle */}
          <div className="flex items-center gap-4">
            <a
              href="#history"
              onClick={(e) => handleNavClick(e, '#history')}
              className="hidden md:inline-flex items-center gap-2 border border-[#C89D54]/60 bg-[#0D0C0B]/40 px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-[#F4EFE6] transition-all duration-300 hover:border-[#C89D54] hover:bg-[#C89D54] hover:text-[#0D0C0B]"
            >
              <span>Explore</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex md:hidden items-center justify-center border border-[#C89D54]/30 bg-[#141210]/80 p-2.5 text-[#F4EFE6] transition-colors hover:border-[#C89D54]"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-40 flex flex-col justify-between bg-[#0D0C0B]/98 px-6 pt-28 pb-10 backdrop-blur-xl md:hidden"
          >
            <div>
              <p className="mb-6 font-mono text-[10px] uppercase tracking-[0.28em] text-[#C89D54]">
                Navigation — 09°01&apos;N 38°44&apos;E
              </p>
              <nav className="flex flex-col divide-y divide-[#C89D54]/15 border-y border-[#C89D54]/15">
                {NAV_LINKS.map((link, idx) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={(e) => handleNavClick(e, link.href)}
                    className="flex items-center justify-between py-5 font-display text-3xl text-[#F4EFE6] transition-colors hover:text-[#C89D54]"
                  >
                    <span>{link.label}</span>
                    <span className="font-mono text-xs text-[#C89D54]/70">
                      0{idx + 1}
                    </span>
                  </a>
                ))}
              </nav>
            </div>

            <div className="space-y-4">
              <button
                type="button"
                onClick={(e) => handleNavClick(e, '#history')}
                className="flex w-full items-center justify-center gap-3 bg-[#C89D54] py-4 text-xs font-medium uppercase tracking-[0.22em] text-[#0D0C0B] transition-colors hover:bg-[#E2BE7C]"
              >
                <span>Begin 3D Historical Journey</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
              <p className="text-center font-mono text-[10px] tracking-[0.2em] text-[#C9BFA9]/60">
                HIGHLANDS • MONOLITHS • LIVING TRADITION
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
