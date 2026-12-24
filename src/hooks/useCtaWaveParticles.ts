import { useEffect, type RefObject } from "react";
import * as THREE from "three";
import { T } from "@/lib/theme";

/**
 * CTA waves drawn with the hero ring's particle language: fine soft grains that
 * stream along each wave, assemble from dust, part around the cursor, speed up
 * on hover and carry a shockwave on click.
 *
 * Everything is in CSS pixels, y down, so the wave numbers read like canvas code.
 */

const CONFIG = {
  particles: 52000, // at referenceWidth and above; narrower banners draw fewer
  referenceWidth: 1920,
  maxPixelRatio: 2,
  waveSpeed: 0.78, // wave time units per second
  introSeconds: 1.75,
  hoverSpeed: 2,
  hoverEase: 0.45,
  hoverBand: 90, // px above and below the baseline that count as hovering the waves
};

// amp px, spatial frequency, speed, phase, and `share` of the particles.
const WAVES = [
  { amp: 30, fr: 0.008, spd: 1.0, ph: 0, share: 0.38 },
  { amp: 18, fr: 0.014, spd: 1.7, ph: 2.1, share: 0.22 },
  { amp: 42, fr: 0.005, spd: 0.65, ph: 4.3, share: 0.26 },
  { amp: 14, fr: 0.02, spd: 2.2, ph: 1.0, share: 0.14 },
];

const VERTEX_SHADER = /* glsl */ `
  uniform vec2 uSize;
  uniform float uTime;
  uniform float uBaseY;
  uniform float uAmp;
  uniform float uPointSize;
  uniform float uExposure;
  uniform float uCopyDim;   // particle brightness behind centred copy (1 = no dimming)
  uniform float uIntro;     // 0 = scattered dust, 1 = waves assembled
  uniform vec3 uPointer;    // xy px, z strength
  uniform vec4 uRipple;     // xy px, z age in seconds, w strength
  uniform vec3 uColors[4];
  uniform vec3 uHighlight;

  attribute vec4 aWave;     // amp, frequency, speed, phase
  attribute vec4 aSeed;     // x position along wave 0..1, y ribbon -1..1, z random, w brightness
  attribute vec2 aKind;     // x wave index, y looseness 0..1

  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    float t = uTime;
    float loose = aKind.y;

    // Stream along the wave; the seam is hidden by the side fade.
    float span = uSize.x + 80.0;
    float x = mod(aSeed.x * span + t * (10.0 + 22.0 * aSeed.z), span) - 40.0;

    // The original CTA wave shape.
    float carrier = x * aWave.y + t * aWave.z + aWave.w;
    float wave = sin(carrier) * aWave.x
               + sin(x * aWave.y * 1.8 + t * aWave.z * 0.55) * aWave.x * 0.35;

    // A thin membrane that slowly twists around the wave's centre line.
    float twist = sin(x * aWave.y * 0.9 - t * 0.7 + aWave.w * 2.0);
    float ribbon = aSeed.y * (2.0 + 9.0 * twist) * (1.0 + 1.6 * loose);
    float shimmer = sin(x * 0.045 + t * 2.4 + aSeed.z * 40.0) * (0.5 + 5.0 * loose);
    vec2 p = vec2(x, uBaseY + wave * uAmp + ribbon + shimmer);

    // Intro: dust settles onto the waves, each grain with its own delay.
    float it = clamp(uIntro * 1.7 - 0.7 * fract(aSeed.z * 7.13), 0.0, 1.0);
    float gone = pow(1.0 - it, 3.0);
    p += gone * vec2(sin(aSeed.z * 91.0) * 130.0, (fract(aSeed.z * 53.7) - 0.5) * 240.0);

    // Cursor: particles part and swirl around it, then close behind it.
    vec2 toP = p - uPointer.xy;
    float dp = length(toP);
    float touch = uPointer.z * exp(-dp * dp / 5200.0);
    vec2 np = toP / (dp + 14.0);
    p += touch * (np * 34.0 + vec2(np.y, -np.x) * (16.0 + 14.0 * aSeed.z));

    // Click or tap: one shockwave runs along the waves.
    vec2 toR = p - uRipple.xy;
    float dr = length(toR);
    float front = (dr - uRipple.z * 520.0) / 38.0;
    float shock = uRipple.w * exp(-front * front) * exp(-uRipple.z * 1.3);
    p += toR / (dr + 12.0) * shock * (22.0 + 12.0 * aSeed.z);

    // Travelling crests of brightness, like the energy chasing round the ring.
    float crest = 0.5 + 0.5 * sin(x * 0.0065 - t * 1.1 + aWave.w);
    crest *= crest; crest *= crest;

    int k = int(aKind.x + 0.5);
    vec3 color = k == 0 ? uColors[0] : k == 1 ? uColors[1] : k == 2 ? uColors[2] : uColors[3];
    float hot = smoothstep(1.6, 4.0, aSeed.w) * 0.45 + crest * 0.25 + touch * 0.3 + shock * 0.65;
    vColor = mix(color, uHighlight, clamp(hot, 0.0, 0.8));

    float side = smoothstep(0.0, 0.1, x / uSize.x) * smoothstep(1.0, 0.9, x / uSize.x);
    // Like the hero, dim the grains behind the text so it stays readable.
    float copy = mix(uCopyDim, 1.0, smoothstep(230.0, 430.0, abs(p.x - uSize.x * 0.5)));
    vAlpha = min(uExposure * aSeed.w * side * copy * mix(1.0, 0.4, loose)
           * (0.75 + 0.8 * crest + 0.75 * touch + 1.45 * shock) * it * it, 1.0);

    gl_PointSize = uPointSize * (0.85 + 0.4 * aSeed.z);
    gl_Position = vec4(p.x / uSize.x * 2.0 - 1.0, 1.0 - p.y / uSize.y * 2.0, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float disc = 1.0 - smoothstep(0.2, 1.0, r);
    if (disc <= 0.0) discard;
    gl_FragColor = vec4(vColor, vAlpha * disc);
  }
`;

/** Particles are in random order, so drawing only the first M thins every wave evenly. */
function buildGeometry(count: number) {
  const wave = new Float32Array(count * 4);
  const seed = new Float32Array(count * 4);
  const kind = new Float32Array(count * 2);

  for (let i = 0; i < count; i++) {
    let pick = Math.random();
    let k = 0;
    while (k < WAVES.length - 1 && pick > WAVES[k].share) pick -= WAVES[k++].share;
    const w = WAVES[k];

    // Mostly fine strands inside the ribbon, some soft fill, a little stray dust.
    const loose = Math.random() < 0.07 ? 1 : 0;
    const strand = Math.random() < 0.6;
    const ribbon = strand
      ? (Math.floor(Math.random() * 6) / 5) * 2 - 1 + (Math.random() - 0.5) * 0.08
      : Math.random() * 2 - 1;
    // Skewed brightness, mean 1: mostly faint grains, few highlights.
    const bright = Math.min(6, -Math.log(1 - Math.random()));

    wave.set([w.amp, w.fr, w.spd, w.ph], i * 4);
    seed.set([Math.random(), ribbon, Math.random(), bright], i * 4);
    kind.set([k, loose], i * 2);
  }

  const geometry = new THREE.BufferGeometry();
  // Three needs a position attribute; the shader derives the real one.
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("aWave", new THREE.BufferAttribute(wave, 4));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
  geometry.setAttribute("aKind", new THREE.BufferAttribute(kind, 2));
  return geometry;
}

/** "39, 252, 115" to a 0..1 vector, bypassing three's colour management. */
function rgb(triplet: string) {
  const [r, g, b] = triplet.split(",").map((c) => Number(c) / 255);
  return new THREE.Vector3(r, g, b);
}

/**
 * `placement` applies to the dark theme: "low" runs flatter waves under the
 * buttons, "center" runs them behind the copy. The light theme is always centred.
 */
export function useCtaWaveParticles(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  placement: "center" | "low" = "center",
) {
  useEffect(() => {
    const canvas = canvasRef.current;
    const banner = canvas?.parentElement;
    if (!canvas || !banner) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
    } catch {
      return; // no WebGL: the banner simply has no waves
    }
    renderer.setClearColor(0x000000, 0);

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.35 : 1;
    const geometry = buildGeometry(CONFIG.particles);
    const uniforms = {
      uSize: { value: new THREE.Vector2(1, 1) },
      uTime: { value: 0 },
      uBaseY: { value: 0 },
      uAmp: { value: 1 },
      uPointSize: { value: 1.6 },
      uExposure: { value: 0.4 },
      uCopyDim: { value: 1 },
      uIntro: { value: motion < 1 ? 1 : 0 },
      uPointer: { value: new THREE.Vector3() },
      uRipple: { value: new THREE.Vector4(0, 0, 99, 0) },
      uColors: { value: WAVES.map(() => new THREE.Vector3(1, 1, 1)) },
      uHighlight: { value: new THREE.Vector3(1, 1, 1) },
    };
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(points);
    const camera = new THREE.Camera(); // unused by the shader

    const layout = () => {
      const W = canvas.offsetWidth;
      const H = canvas.offsetHeight;
      if (!W || !H) return;
      const light = document.documentElement.dataset.theme === "light";
      const dpr = Math.min(window.devicePixelRatio || 1, CONFIG.maxPixelRatio);
      renderer.setPixelRatio(dpr);
      renderer.setSize(W, H, false);
      geometry.setDrawRange(
        0,
        Math.floor(CONFIG.particles * Math.min(1, W / CONFIG.referenceWidth)),
      );

      uniforms.uSize.value.set(W, H);
      const low = placement === "low" && !light;
      uniforms.uBaseY.value = low ? H * 0.82 : H / 2;
      uniforms.uAmp.value = low ? 0.72 : 1;
      uniforms.uCopyDim.value = low ? 1 : 0.35;
      uniforms.uPointSize.value = 1.6 * dpr;
      uniforms.uExposure.value = light ? 0.34 : 0.42;

      // Additive light on black like the hero; plain blending on a light page.
      material.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
      uniforms.uColors.value = (
        light
          ? [T.green, T.green, T.blue, T.amber]
          : ["39, 252, 115", "30, 214, 99", "181, 181, 181", "181, 181, 181"]
      ).map(rgb);
      uniforms.uHighlight.value = rgb(light ? T.green : "255, 255, 255");
    };

    const aim = new THREE.Vector2();
    let inside = false;
    let onWaves = false;
    const track = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      aim.set(e.clientX - rect.left, e.clientY - rect.top);
      inside = true;
      onWaves = Math.abs(aim.y - uniforms.uBaseY.value) < CONFIG.hoverBand;
    };
    const release = () => {
      inside = false;
      onWaves = false;
    };
    const press = (e: PointerEvent) => {
      track(e);
      uniforms.uRipple.value.set(aim.x, aim.y, 0, motion);
    };
    const lift = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") release();
    };

    let raf = 0;
    let last: number | null = null;
    let speed = 1;
    let introStarted = false;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const step = last === null ? 0 : Math.min(now - last, 100) / 1000;
      last = now;

      // Time is accumulated, so a speed change never makes the particles jump.
      speed += ((onWaves ? CONFIG.hoverSpeed : 1) - speed) * (1 - Math.exp(-step / CONFIG.hoverEase));
      uniforms.uTime.value += step * CONFIG.waveSpeed * speed * motion;
      if (introStarted) {
        uniforms.uIntro.value = Math.min(1, uniforms.uIntro.value + step / CONFIG.introSeconds);
      }

      const p = uniforms.uPointer.value;
      if (p.z < 0.02) {
        p.x = aim.x; // appear at the cursor, not fly to it
        p.y = aim.y;
      }
      const follow = 1 - Math.exp(-step / 0.09);
      p.x += (aim.x - p.x) * follow;
      p.y += (aim.y - p.y) * follow;
      p.z += ((inside ? motion : 0) - p.z) * (1 - Math.exp(-step / 0.25));
      uniforms.uRipple.value.z += step;

      renderer.render(scene, camera);
    };

    // Render only while on screen; assemble once the waves are properly in view.
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (entry.intersectionRatio >= 0.4) introStarted = true;
        if (entry.isIntersecting && !raf) {
          last = null;
          raf = requestAnimationFrame(frame);
        } else if (!entry.isIntersecting && raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { threshold: [0, 0.4] },
    );
    const ro = new ResizeObserver(layout);
    const themeObserver = new MutationObserver(layout);

    layout();
    io.observe(canvas);
    ro.observe(canvas);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    banner.addEventListener("pointermove", track, { passive: true });
    banner.addEventListener("pointerdown", press, { passive: true });
    banner.addEventListener("pointerup", lift);
    banner.addEventListener("pointercancel", release);
    banner.addEventListener("pointerleave", release);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      themeObserver.disconnect();
      banner.removeEventListener("pointermove", track);
      banner.removeEventListener("pointerdown", press);
      banner.removeEventListener("pointerup", lift);
      banner.removeEventListener("pointercancel", release);
      banner.removeEventListener("pointerleave", release);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [canvasRef, placement]);
}
