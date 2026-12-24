import { useEffect, type RefObject } from "react";

/** Keep in step with the "Ring backdrop" media query in homepage-system.css. */
const BACKDROP_QUERY = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";
/** Ring brightness behind the sections, once the hero has scrolled away. */
const AMBIENT = 0.3;

type RingWindow = Window & { particleRing?: { stop(): void; play(): void } };

const ramp = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/**
 * Carries the hero ring down the page: full strength in the hero, dimmed behind
 * the sections, gone (and paused) by the time the CTA waves take over.
 * Dark theme on tablet and desktop only; elsewhere the ring stays in the hero.
 */
export function useRingBackdrop(frameRef: RefObject<HTMLIFrameElement | null>, ready: boolean) {
  useEffect(() => {
    const frame = frameRef.current;
    const hero = frame?.parentElement;
    const cta = document.querySelector<HTMLElement>(".home-page .cta-banner");
    if (!frame || !hero || !ready) return;

    const query = window.matchMedia(BACKDROP_QUERY);
    let raf = 0;
    let paused = false;

    const setPaused = (next: boolean) => {
      const ring = (frame.contentWindow as RingWindow | null)?.particleRing;
      if (next === paused || !ring) return;
      paused = next;
      if (next) ring.stop();
      else ring.play();
    };

    const update = () => {
      raf = 0;
      if (!query.matches || document.documentElement.dataset.theme === "light") {
        frame.style.removeProperty("--ring-opacity");
        frame.style.removeProperty("visibility");
        setPaused(false);
        return;
      }
      const vh = window.innerHeight;
      const heroBottom = hero.getBoundingClientRect().bottom;
      const ctaTop = cta ? cta.getBoundingClientRect().top : Infinity;

      // Dim before the first section's text reaches the middle of the screen.
      const leaving = ramp(0, 0.6, 1 - heroBottom / hero.offsetHeight);
      const beforeCta = ramp(vh * 0.7, vh * 1.3, ctaTop);
      const opacity = (1 - (1 - AMBIENT) * leaving) * beforeCta;

      frame.style.setProperty("--ring-opacity", opacity.toFixed(3));
      frame.style.visibility = opacity < 0.005 ? "hidden" : "visible";
      setPaused(opacity < 0.005);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    query.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      query.removeEventListener("change", schedule);
    };
  }, [frameRef, ready]);
}
