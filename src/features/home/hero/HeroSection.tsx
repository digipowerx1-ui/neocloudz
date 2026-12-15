"use client";

import { useEffect, useState } from "react";
import { SIGN_UP_URL } from "@/lib/constants";
import { GoogleLogo } from "@/features/token-factory/ModelIcons";
import { HERO_MODELS } from "./heroModels";
import { HeroTowers } from "./HeroTowers";
import { HeroPlayground } from "./HeroPlayground";
import "./hero.css";

/** How long each model stays selected while the hero runs on its own. */
const CYCLE_MS = 4200;

export function HeroSection() {
  const [active, setActive] = useState(0);
  const [hold, setHold] = useState(false);

  // Step through the models on their own, unless the visitor is pointing at
  // them or prefers reduced motion.
  useEffect(() => {
    if (hold || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(() => setActive((a) => (a + 1) % HERO_MODELS.length), CYCLE_MS);
    return () => window.clearTimeout(id);
  }, [active, hold]);

  return (
    <section className="nh-hero" aria-labelledby="nh-hero-title">
      <div className="nh-grid-dots" aria-hidden="true" />

      <div className="nh-inner">
        <div className="nh-top">
          <div className="nh-copy">
            <h1 id="nh-hero-title" className="nh-title nh-rise">
              Power your AI.
              <br />
              <span className="nh-accent">Scale without limits.</span>
            </h1>
            <p className="nh-lede nh-rise nh-d1">
              Deploy high-performance GPU infrastructure and run leading AI models from one
              powerful cloud platform.
            </p>
            <HeroSignup />
          </div>

          <div className="nh-visual nh-rise nh-d2">
            <HeroTowers models={HERO_MODELS} active={active} onActivate={setActive} onHoldChange={setHold} />
          </div>
        </div>

        <div className="nh-rise nh-d3">
          <HeroPlayground model={HERO_MODELS[active]} />
        </div>
      </div>
    </section>
  );
}

/**
 * Sign-up lives on the NeoCloudz console, so this is a plain GET to the
 * console sign-up page (works without JavaScript), passing the email as
 * ?email=. Google sign-in is offered on that same page.
 */
function HeroSignup() {
  return (
    <div className="nh-signup nh-rise nh-d2">
      <form className="nh-form" action={SIGN_UP_URL} method="get">
        <label htmlFor="nh-email" className="nh-label">
          Work email
        </label>
        <div className="nh-form-row">
          <input
            id="nh-email"
            name="email"
            type="email"
            className="nh-input"
            placeholder="name@company.com"
            autoComplete="email"
            inputMode="email"
            required
          />
          <button type="submit" className="nh-btn nh-btn-primary">
            Create your account
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </form>

      <div className="nh-or" role="separator">
        <span>or</span>
      </div>

      <a href={SIGN_UP_URL} className="nh-btn nh-btn-google">
        <GoogleLogo size={22} />
        Continue with Google
      </a>
    </div>
  );
}
