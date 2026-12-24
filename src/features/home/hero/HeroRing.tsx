"use client";

import { useEffect, useRef, useState } from "react";
import { useRingBackdrop } from "./useRingBackdrop";

const SRC = "/hero/particle-ring-neocloudz.html";

/**
 * The particle ring animation, served unchanged from /public/hero.
 * It fades in once its page has loaded, so there is no flash of empty frame.
 */
export function HeroRing() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);

  // The page can finish loading before React attaches onLoad, so check on mount too.
  useEffect(() => {
    const doc = frame.current?.contentDocument;
    if (doc && doc.readyState === "complete" && doc.location.pathname === SRC) setReady(true);
  }, []);

  useRingBackdrop(frame, ready);

  return (
    <iframe
      ref={frame}
      className="nh-field nh-ring"
      src={SRC}
      title="Particle ring animation"
      aria-hidden="true"
      tabIndex={-1}
      loading="eager"
      data-ready={ready ? "" : undefined}
      onLoad={() => setReady(true)}
    />
  );
}
