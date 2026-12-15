import type { ReactNode } from "react";
import { GemmaLogo, MoonshotLogo, NvidiaLogo, QwenLogo } from "@/features/token-factory/ModelIcons";

/**
 * The four Token Factory models shown as towers in the hero. Names and slugs
 * match the token factory list (src/features/token-factory/SupportedModelsSection.tsx).
 */
export interface HeroModel {
  id: string;
  /** API model id, as used in the playground snippet. */
  slug: string;
  name: string;
  /** Label text, one entry per line. */
  lines: string[];
  icon: ReactNode;
  /** Optional brand word shown beside the icon (Gemma's wordmark in the design). */
  brand?: string;
  /** Tower footprint position on the floor (x, z) and height, in scene units. */
  x: number;
  z: number;
  height: number;
  /** Label position relative to the tower's top, in CSS pixels. */
  labelDx: number;
  labelDy: number;
}

export const HERO_MODELS: HeroModel[] = [
  {
    id: "nemotron-3.5-lightning-30b",
    slug: "nvidia/nemotron-3.5-lightning-30b",
    name: "NVIDIA Nemotron 3.5 Lightning 30B",
    lines: ["NVIDIA", "Nemotron 3.5", "Lightning 30B"],
    icon: <NvidiaLogo size={30} />,
    x: 1.75,
    z: 1.55,
    height: 1.9,
    labelDx: 0,
    labelDy: -26,
  },
  {
    id: "qwen-3.8-27b",
    slug: "qwen/qwen-3.8-27b",
    name: "Qwen3.8 27B",
    lines: ["Qwen3.8", "27B"],
    icon: <QwenLogo size={34} />,
    x: -2.25,
    z: 1.15,
    height: 3.3,
    labelDx: -22,
    labelDy: -52,
  },
  {
    id: "gemma-3-1b-it",
    slug: "google/gemma-3-1b-it",
    name: "Gemma 3 1B IT",
    lines: ["Gemma 3", "1B IT"],
    brand: "Gemma 3",
    icon: <GemmaLogo size={28} />,
    x: -0.55,
    z: -1.55,
    height: 4.9,
    labelDx: 88,
    labelDy: 2,
  },
  {
    id: "kimi-vl-a3b-thinking",
    slug: "moonshot/kimi-vl-a3b-thinking",
    name: "Kimi-VL-A3B-Thinking",
    lines: ["Kimi-VL-", "A3B-Thinking"],
    icon: <MoonshotLogo size={34} />,
    x: 2.05,
    z: -1.35,
    height: 3.9,
    labelDx: 56,
    labelDy: -24,
  },
];
