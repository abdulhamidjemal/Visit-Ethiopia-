import { useEffect, useState } from 'react';

/**
 * Detects whether WebGL / WebGL2 rendering is safely supported by the browser.
 */
export function detectWebGLSupport() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('experimental-webgl');
    return Boolean(gl && typeof gl.getParameter === 'function');
  } catch {
    return false;
  }
}

/**
 * Tracks OS/user prefers-reduced-motion preference cleanly.
 */
export function usePrefersReducedMotion() {
  const [prefersReduced, setPrefersReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event) => setPrefersReduced(event.matches);

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, []);

  return prefersReduced;
}

/**
 * Smoothly scrolls to a section ID, or a specific chapter inside the Historical Journey.
 */
export function scrollToTarget(targetId) {
  if (typeof document === 'undefined') return;
  const cleanId = targetId.startsWith('#') ? targetId.slice(1) : targetId;
  const el = document.getElementById(cleanId);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * Scrolls smoothly to a specific destination stop inside the pinned/scroll-tracked Historical Journey.
 */
export function scrollToJourneyChapter(chapterIndex, totalChapters) {
  if (typeof document === 'undefined') return;
  const track = document.getElementById('history-scroll-track');
  if (!track) {
    scrollToTarget('history');
    return;
  }

  const rect = track.getBoundingClientRect();
  const trackTop = window.scrollY + rect.top;
  const scrollableDistance = Math.max(track.offsetHeight - window.innerHeight, 0);
  const count = Math.max(totalChapters, 1);
  // Target the monument's centered architectural focus inside its equal-length chapter slice
  const clampedRatio =
    chapterIndex === 0
      ? 0
      : Math.min(Math.max((chapterIndex + 0.22) / count, 0), 0.96);

  window.scrollTo({
    top: trackTop + scrollableDistance * clampedRatio,
    behavior: 'smooth',
  });
}
