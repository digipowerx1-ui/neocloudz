"use client";

import { useRef } from "react";
import { useFaqAccordion, useScrollReveal } from "./effects";
import { HeroSection } from "./hero/HeroSection";
import {
  HomeAIModels,
  HomeCta,
  HomeFaq,
  HomeGpuCatalog,
  HomePartners,
  HomeRack,
  HomeStorage,
  HomeWhy,
} from "./HomeSections";
import "./homepage-system.css";
import "./rack.css";

export function HomeShell() {
  const rootRef = useRef<HTMLDivElement>(null);

  useScrollReveal(rootRef);
  useFaqAccordion(rootRef);

  return (
    <div className="home-page" ref={rootRef}>
      <HeroSection />
      <HomeAIModels />
      <div className="section-divider" />
      <HomePartners />
      <HomeWhy />
      <div className="section-divider" />
      <HomeGpuCatalog />
      <div className="section-divider" />
      <HomeRack />
      <div className="anim-divider" />

      <HomeStorage />
      <div className="section-divider" />
      <HomeFaq />
      <HomeCta />
    </div>
  );
}
