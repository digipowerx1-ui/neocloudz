"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import "./model-carousel.css";

export interface CarouselModel {
  name: string;
  provider: string;
  icon: ReactNode;
  iconBg: string;
  context: string;
  latency: string;
  quality: number;
  /** "$input / $output" per 1M tokens, as in AI_MODELS. */
  pricing: { rate: string; cached: string };
  tags: { label: string; variant: string }[];
}

/** Card size at full scale; everything shrinks with narrow screens. */
const CARD_W = 340;
const CARD_H = 300;
const GAP = 20;
/** Scale by distance from the centre card. */
const SCALES = [1, 0.76, 0.64, 0.56];
const AUTOPLAY_MS = 4500;
/** Extra room above and below the cards so their glow is not clipped into a line. */
const GLOW_ROOM = 90;

/** Centre x of the card at each distance, so scaled cards sit GAP apart. */
const OFFSETS = SCALES.reduce<number[]>((acc, s, i) => {
  if (i === 0) return [0];
  const prev = SCALES[i - 1];
  acc.push(acc[i - 1] + (CARD_W * prev) / 2 + (CARD_W * s) / 2 + GAP);
  return acc;
}, []);

/** Signed distance from the active card, wrapping around both ends. */
function circularOffset(i: number, active: number, n: number) {
  const half = Math.floor(n / 2);
  return ((((i - active + half) % n) + n) % n) - half;
}

export function ModelCarousel({ models }: { models: CarouselModel[] }) {
  const n = models.length;
  // prev is the card that was centred before, to spot cards that wrap around.
  const [{ active, prev }, setPos] = useState({ active: 0, prev: 0 });
  const [unit, setUnit] = useState(1);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<number | null>(null);

  const select = useCallback((i: number) => setPos((p) => (p.active === i ? p : { active: i, prev: p.active })), []);
  const go = useCallback(
    (delta: number) => setPos((p) => ({ active: (p.active + delta + n) % n, prev: p.active })),
    [n],
  );

  // Shrink the whole carousel on narrow screens.
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const fit = () => setUnit(Math.min(1, (stage.clientWidth * 0.8) / CARD_W));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Autoplay, paused on hover/focus and off for reduced motion.
  useEffect(() => {
    if (paused || reducedMotion) return;
    const id = window.setInterval(() => go(1), AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [paused, reducedMotion, go, active]);

  const offsets = models.map((_, i) => circularOffset(i, active, n));
  // Same number of cards on each side; with an even count the extra one waits hidden at the edge.
  const side = Math.floor((n - 1) / 2);
  // A card that wraps from one end to the other jumps without sliding across.
  // Every card shifts by -step; one that moved any other way wrapped around.
  const step = circularOffset(active, prev, n);
  const wrapped = offsets.map((off, i) => off - circularOffset(i, prev, n) !== -step);

  const cardStyle = (off: number, jump: boolean): CSSProperties => {
    const dist = Math.min(Math.abs(off), SCALES.length - 1);
    const x = Math.sign(off) * OFFSETS[dist] * unit;
    return {
      width: CARD_W * unit,
      height: CARD_H * unit,
      transform: `translate(-50%, -50%) translateX(${x}px) scale(${SCALES[dist]})`,
      zIndex: 10 - dist,
      opacity: Math.abs(off) > side ? 0 : 1,
      pointerEvents: Math.abs(off) > side ? "none" : undefined,
      transition: jump ? "none" : undefined,
      "--mc-unit": unit,
    } as CSSProperties;
  };

  const current = models[active];

  return (
    <div
      className="mc"
      role="region"
      aria-roledescription="carousel"
      aria-label="Supported models"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === "ArrowRight") go(1);
      }}
    >
      <div
        className="mc-stage"
        ref={stageRef}
        style={{ height: CARD_H * unit + 40 + GLOW_ROOM * 2, margin: `-${GLOW_ROOM}px 0` }}
        onPointerDown={(e) => {
          dragStart.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (dragStart.current === null) return;
          const dx = e.clientX - dragStart.current;
          dragStart.current = null;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        }}
      >
        {models.map((model, i) => {
          const off = offsets[i];
          const isActive = off === 0;
          return (
            <button
              type="button"
              key={model.name}
              className={`mc-card${isActive ? " is-active" : ""}`}
              style={cardStyle(off, wrapped[i])}
              onClick={() => select(i)}
              aria-current={isActive ? "true" : undefined}
              aria-label={`${model.name} by ${model.provider}`}
              tabIndex={Math.abs(off) <= 1 ? 0 : -1}
              aria-hidden={Math.abs(off) > side ? true : undefined}
            >
              <span className="mc-wave" aria-hidden="true" />
              <span className="mc-head">
                <span className="mc-logo" style={{ background: model.iconBg }} aria-hidden="true">
                  {model.icon}
                </span>
                <span className="mc-title">
                  <span className="mc-name">{model.name}</span>
                  <span className="mc-provider">by {model.provider}</span>
                </span>
              </span>
              <span className="mc-tags">
                {model.tags.map((tag) => (
                  <span key={tag.label} className={`mc-tag mc-tag-${tag.variant}`}>
                    {tag.label}
                  </span>
                ))}
              </span>
              <span className="mc-stats">
                {model.context} · {model.latency} · <span className="mc-quality">quality {model.quality}</span>
              </span>
              <span className="mc-pricing">
                <span className="mc-pricing-label">Pricing</span>
                <span className="mc-rate">{model.pricing.rate}</span>
                <span className="mc-cached">
                  Cached <span className="mc-cached-value">{model.pricing.cached}</span>
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mc-controls">
        <button type="button" className="mc-arrow" onClick={() => go(-1)} aria-label="Previous model">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5M11 18l-6-6 6-6" />
          </svg>
        </button>
        <div className="mc-progress" aria-hidden="true">
          <span
            className="mc-progress-bar"
            style={{ width: `calc((100% - 36px) / ${n})`, transform: `translateX(${active * 100}%)` }}
          />
        </div>
        <button type="button" className="mc-arrow" onClick={() => go(1)} aria-label="Next model">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </div>

      <p className="mc-status" aria-live={paused ? "polite" : "off"}>
        {current.name}, {active + 1} of {n}
      </p>
    </div>
  );
}
