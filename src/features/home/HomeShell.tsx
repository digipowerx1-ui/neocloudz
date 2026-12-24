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
import "./section-spacing.css";

export function HomeShell() {
  const rootRef = useRef<HTMLDivElement>(null);

  useScrollReveal(rootRef);
  useFaqAccordion(rootRef);

  return (
    <div className="home-page" ref={rootRef}>
      <HeroSection />
      <div className="section-divider" />
      <HomeAIModels />
      <div className="section-divider" />
      <HomePartners />
      <div className="section-divider" />
      <HomeWhy />
      <div className="section-divider" />
      <HomeGpuCatalog />
      <div className="section-divider" />
      <HomeRack />
      <div className="section-divider" />

      <HomeStorage />
      <div className="section-divider" />
      <HomeFaq />
      <div className="section-divider" />
      <HomeCta />
      <div className="section-divider" />
    </div>
  );
}
