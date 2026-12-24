"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uMotion;
  uniform vec3 uWhite;
  uniform vec3 uGreen;
  uniform vec3 uEmerald;
  uniform vec3 uDeep;
  uniform vec3 uPointer; // xy NDC (-1..1), z strength
  uniform vec4 uRipple;  // xy NDC origin, z age seconds, w strength

  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    vec3 p = position;

    // Flowing organic wave field across the terrain horizon.
    float t = uTime * uMotion;
    float w1 = sin(p.x * 0.44 + t * 0.52) * cos(p.z * 0.34 - t * 0.34) * 0.68;
    float w2 = sin(p.x * 0.26 + p.z * 0.50 - t * 0.42) * 0.44;
    float w3 = cos(p.x * 0.88 - p.z * 0.42 + t * 0.28) * 0.16;
    float crestCurve = w1 + w2 + w3;

    // Lift slightly toward the far back to create a graceful horizon silhouette.
    float backRise = smoothstep(-2.0, -11.5, p.z) * 0.9;
    p.y = crestCurve + backRise;

    // Gentle side-to-side drift along rows keeps the surface silky and alive.
    p.x += sin(p.z * 0.45 + t * 0.3) * 0.12;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vec4 clipPos = projectionMatrix * mvPos;
    vec2 ndc = clipPos.xy / max(clipPos.w, 1e-4);

    // Soft screen-space cursor lift and illumination.
    vec2 toP = ndc - uPointer.xy;
    toP.x *= 1.35;
    float dp = length(toP);
    float touch = uPointer.z * exp(-dp * dp / 0.11);
    p.y += touch * 0.38;

    // Expanding click shockwave across the wave plane.
    vec2 toR = ndc - uRipple.xy;
    toR.x *= 1.35;
    float dr = length(toR);
    float front = (dr - uRipple.z * 0.72) / 0.11;
    float shock = uRipple.w * exp(-front * front) * exp(-uRipple.z * 1.15);
    p.y += shock * 0.42;

    // Re-project displaced height.
    mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;

    // Height factor drives colour & luminance: deep emerald valleys, soft mint-white crests.
    float hNorm = clamp((crestCurve + 1.15) / 2.25, 0.0, 1.0);
    float crest = smoothstep(0.42, 0.98, hNorm);

    vec3 body = mix(uDeep, uEmerald, smoothstep(0.05, 0.55, hNorm));
    body = mix(body, uGreen, smoothstep(0.35, 0.85, hNorm) * smoothstep(-9.0, 9.0, p.x));
    float highlight = clamp(crest * 0.72 + touch * 0.45 + shock * 0.6, 0.0, 0.9);
    vColor = mix(body, uWhite, highlight);

    // Smooth edge fades on all four sides so there are zero hard rectangular boundaries.
    float distFade = smoothstep(-13.5, -6.5, p.z) * smoothstep(5.8, 1.2, p.z);
    float sideFade = 1.0 - smoothstep(5.8, 12.2, abs(p.x));
    float alpha = (0.16 + 0.62 * hNorm) * distFade * sideFade;
    vAlpha = clamp(alpha + touch * 0.32 + shock * 0.42, 0.0, 0.92);

    // Natural perspective sizing with subtle crest boost.
    float dist = max(-mvPos.z, 1.0);
    gl_PointSize = clamp((19.5 * uPixelRatio) / dist * (0.85 + 0.45 * crest + 0.35 * touch), 1.35, 4.4);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float disc = 1.0 - smoothstep(0.18, 1.0, r);
    if (disc <= 0.0) discard;
    gl_FragColor = vec4(vColor, vAlpha * disc);
  }
`;

/**
 * Builds a structured grid of points forming parallel flowing topographic rows.
 */
function buildWaveGeometry(cols: number, rows: number) {
  const count = cols * rows;
  const positions = new Float32Array(count * 3);

  const width = 25;
  const depth = 19;
  const zNear = 5.4;

  let ptr = 0;
  for (let r = 0; r < rows; r++) {
    const rz = r / (rows - 1);
    const z = zNear - rz * depth;
    for (let c = 0; c < cols; c++) {
      const cx = c / (cols - 1);
      const x = (cx - 0.5) * width;
      positions[ptr++] = x;
      positions[ptr++] = 0;
      positions[ptr++] = z;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return geometry;
}

export function CtaWaveCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let renderer: THREE.WebGLRenderer | null = null;
    let geometry: THREE.BufferGeometry | null = null;
    let material: THREE.ShaderMaterial | null = null;
    let raf = 0;
    let initialized = false;
    let visible = false;
    let destroyed = false;

    const restartLoopRef = { current: () => { } };
    const cleanupRef = { current: () => { } };

    const init = () => {
      if (initialized || destroyed) return;
      initialized = true;

      try {
        THREE.ColorManagement.enabled = false;
        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: false,
          alpha: false,
          powerPreference: "high-performance",
        });
      } catch {
        return;
      }

      renderer.setClearColor(0x000000, 1);
      renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 45);
      camera.position.set(0, 2.55, 6.4);
      camera.lookAt(0, 0.45, -3.8);

      const isSmall = window.innerWidth < 640;
      const isTablet = !isSmall && window.matchMedia("(pointer: coarse)").matches;
      const cols = isSmall ? 105 : isTablet ? 150 : 210;
      const rows = isSmall ? 64 : isTablet ? 86 : 112;

      geometry = buildWaveGeometry(cols, rows);

      const uniforms = {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uMotion: { value: reducedMotion ? 0.25 : 1 },
        uWhite: { value: new THREE.Color("#e6fff0") },
        uGreen: { value: new THREE.Color("#4ee49d") },
        uEmerald: { value: new THREE.Color("#22b982") },
        uDeep: { value: new THREE.Color("#0c6244") },
        uPointer: { value: new THREE.Vector3(0, 0, 0) },
        uRipple: { value: new THREE.Vector4(0, 0, 99, 0) },
      };

      material = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });

      const points = new THREE.Points(geometry, material);
      points.frustumCulled = false;
      scene.add(points);

      let width = 1;
      let height = 1;
      let hover = false;
      const aim = new THREE.Vector2(0, -0.35);

      const resize = () => {
        if (!renderer) return;
        const rect = container.getBoundingClientRect();
        width = Math.max(1, rect.width);
        height = Math.max(1, rect.height);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        renderer.setPixelRatio(dpr);
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        uniforms.uPixelRatio.value = dpr;
      };

      const onPointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        const lx = e.clientX - rect.left;
        const ly = e.clientY - rect.top;
        aim.set((lx / width) * 2 - 1, -((ly / height) * 2 - 1));
        hover = lx >= 0 && lx <= width && ly >= 0 && ly <= height;
      };

      const onPointerDown = (e: PointerEvent) => {
        onPointerMove(e);
        if (hover) {
          uniforms.uRipple.value.set(aim.x, aim.y, 0, reducedMotion ? 0.3 : 1);
        }
      };

      const onPointerLeave = () => {
        hover = false;
      };

      const onContextLost = (e: Event) => {
        e.preventDefault();
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      };

      canvas.addEventListener("webglcontextlost", onContextLost, false);
      container.addEventListener("pointermove", onPointerMove, { passive: true });
      container.addEventListener("pointerdown", onPointerDown, { passive: true });
      container.addEventListener("pointerleave", onPointerLeave, { passive: true });

      const ro = new ResizeObserver(resize);
      ro.observe(container);
      resize();

      let time = 0;
      let last: number | null = null;

      const tick = (now: number) => {
        if (destroyed || !visible || !renderer) {
          raf = 0;
          return;
        }
        raf = requestAnimationFrame(tick);
        const dt = last === null ? 0.016 : Math.min(now - last, 100) / 1000;
        last = now;
        time += dt;
        uniforms.uTime.value = time;

        const p = uniforms.uPointer.value;
        if (p.z < 0.02) {
          p.x = aim.x;
          p.y = aim.y;
        }
        const follow = 1 - Math.exp(-dt / 0.12);
        p.x += (aim.x - p.x) * follow;
        p.y += (aim.y - p.y) * follow;
        p.z += ((hover ? 1 : 0) - p.z) * (1 - Math.exp(-dt / 0.32));
        uniforms.uRipple.value.z += dt;

        renderer.render(scene, camera);
      };

      renderer.render(scene, camera);
      setReady(true);
      if (visible) {
        last = null;
        raf = requestAnimationFrame(tick);
      }

      restartLoopRef.current = () => {
        if (!raf && visible && !destroyed) {
          last = null;
          raf = requestAnimationFrame(tick);
        }
      };

      cleanupRef.current = () => {
        ro.disconnect();
        canvas.removeEventListener("webglcontextlost", onContextLost);
        container.removeEventListener("pointermove", onPointerMove);
        container.removeEventListener("pointerdown", onPointerDown);
        container.removeEventListener("pointerleave", onPointerLeave);
      };
    };

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? false;
        if (visible) {
          if (!initialized) init();
          else restartLoopRef.current();
        } else if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { rootMargin: "600px 0px", threshold: 0.01 },
    );

    io.observe(container);

    return () => {
      destroyed = true;
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
      cleanupRef.current();
      geometry?.dispose();
      material?.dispose();
      renderer?.dispose();
    };
  }, []);

  return (
    <div ref={containerRef} className="nh-cta-field" aria-hidden="true">
      <canvas
        ref={canvasRef}
        className="nh-cta-canvas"
        data-ready={ready ? "" : undefined}
      />
    </div>
  );
}

