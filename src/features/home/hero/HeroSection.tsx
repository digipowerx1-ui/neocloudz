"use client";

import { SIGN_UP_URL } from "@/lib/constants";
import { HeroRing } from "./HeroRing";
import "./hero.css";

export function HeroSection() {
  return (
    <section className="nh-hero" aria-labelledby="nh-hero-title">
      <HeroRing />

      <div className="nh-inner">
        <div className="nh-copy">
          <p className="nh-eyebrow nh-rise">
            <span className="nh-eyebrow-dot" aria-hidden="true" />
            Token Factory: open models, one API
          </p>
          <h1 id="nh-hero-title" className="nh-title nh-rise">
            Power your AI.
            <br />
            <span className="nh-accent">Scale without limits.</span>
          </h1>
          <p className="nh-lede nh-rise nh-d1">
            Deploy high-performance GPU infrastructure and run leading AI models from one
            powerful cloud platform.
          </p>
          <HeroActions />
        </div>
      </div>
    </section>
  );
}

/** Sign-up lives on the NeoCloudz console; the second button opens the Token Factory page. */
function HeroActions() {
  return (
    <div className="nh-actions nh-rise nh-d2">
      <a href={SIGN_UP_URL} className="nh-btn nh-btn-primary">
        Get started
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </a>
      <a href="/token-factory" className="nh-btn nh-btn-ghost">
        Explore Token Factory
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </a>
    </div>
  );
}
