"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { HeroModel } from "./heroModels";

interface HeroTowersProps {
  models: HeroModel[];
  active: number;
  onActivate: (index: number) => void;
  /** True while the pointer or focus is on the towers, so autoplay can hold. */
  onHoldChange: (hold: boolean) => void;
}

const TOWER_W = 1.55;
/** Height of the glass cap above the tower body. */
const CAP_TOP = 0.56;
/** Visible scene height in world units; the width follows the canvas. */
const VIEW_H = 8.6;
/** Narrowest scene width that must stay visible (phones). */
const MIN_VIEW_W = 8.2;
const TARGET = new THREE.Vector3(0.1, 2.65, 0);
const CAMERA_DIR = new THREE.Vector3(1, 0.8, 1).normalize();

/** Dark server fins: thin bright ridges on near-black metal. */
function makeFinTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 4;
  const g = c.getContext("2d")!;
  g.fillStyle = "#1b2321";
  g.fillRect(0, 0, 256, 4);
  for (let x = 0; x < 256; x += 8) {
    g.fillStyle = "#66726f";
    g.fillRect(x, 0, 2, 4);
    g.fillStyle = "#050807";
    g.fillRect(x + 2, 0, 2, 4);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Green light spilling down from the cap and up from the floor, through the fins. */
function makeGlowTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d")!;
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, "rgb(60,235,135)");
  grd.addColorStop(0.05, "rgb(22,115,58)");
  grd.addColorStop(0.17, "rgb(3,22,11)");
  grd.addColorStop(0.3, "rgb(0,0,0)");
  grd.addColorStop(0.9, "rgb(0,0,0)");
  grd.addColorStop(0.97, "rgb(8,60,30)");
  grd.addColorStop(1, "rgb(30,170,90)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(0,0,0,0.55)";
  for (let x = 2; x < 256; x += 8) g.fillRect(x, 0, 5, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeRadialTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.25, "rgba(255,255,255,0.45)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

interface TowerParts {
  body: THREE.Mesh;
  cap: THREE.Group;
  glass: THREE.MeshStandardMaterial;
  plate: THREE.MeshStandardMaterial;
  edges: THREE.LineBasicMaterial;
  halo: THREE.SpriteMaterial;
  floor: THREE.SpriteMaterial;
  light: THREE.PointLight;
  /** 0 → 1, eased towards the active state each frame. */
  lift: number;
}

export function HeroTowers({ models, active, onActivate, onHoldChange }: HeroTowersProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const dotRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const lineRefs = useRef<(SVGLineElement | null)[]>([]);
  const activeRef = useRef(active);
  const activateRef = useRef(onActivate);
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    activeRef.current = active;
    activateRef.current = onActivate;
  });

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      wrap.dataset.fallback = "true";
      return;
    }
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 0.22;

    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    camera.position.copy(TARGET).addScaledVector(CAMERA_DIR, 30);
    camera.lookAt(TARGET);

    scene.add(new THREE.AmbientLight(0xa8c4b8, 0.35));
    const key = new THREE.DirectionalLight(0xffffff, 2.8);
    key.position.set(-3, 9, 10);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x6dffb0, 0.5);
    rim.position.set(8, 3, -6);
    scene.add(rim);

    const finTex = makeFinTexture();
    const glowTex = makeGlowTexture();
    const radialTex = makeRadialTexture();

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: finTex,
      bumpMap: finTex,
      bumpScale: 3,
      metalness: 0.55,
      roughness: 0.5,
      emissive: 0x2dff7a,
      emissiveMap: glowTex,
      emissiveIntensity: 0.85,
    });
    const plinthMat = new THREE.MeshStandardMaterial({ color: 0x0c1411, metalness: 0.9, roughness: 0.35 });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0x6dffa8 });

    const world = new THREE.Group();
    scene.add(world);

    const pickables: THREE.Object3D[] = [];
    const towers: TowerParts[] = models.map((m, i) => {
      const tower = new THREE.Group();
      tower.position.set(m.x, 0, m.z);
      world.add(tower);

      const body = new THREE.Mesh(new THREE.BoxGeometry(TOWER_W, m.height, TOWER_W), bodyMat);
      body.position.y = m.height / 2;
      body.userData.index = i;
      tower.add(body);
      pickables.push(body);

      const cap = new THREE.Group();
      cap.position.y = m.height;
      tower.add(cap);

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(TOWER_W + 0.06, 0.08, TOWER_W + 0.06), plinthMat);
      plinth.position.y = 0.04;
      cap.add(plinth);

      const glass = new THREE.MeshStandardMaterial({
        color: 0x16703f,
        emissive: 0x2dff7a,
        emissiveIntensity: 0.5,
        metalness: 0.1,
        roughness: 0.12,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      });
      const glassGeo = new THREE.BoxGeometry(TOWER_W + 0.32, 0.3, TOWER_W + 0.32);
      const glassMesh = new THREE.Mesh(glassGeo, glass);
      glassMesh.position.y = 0.27;
      glassMesh.renderOrder = 2;
      glassMesh.userData.index = i;
      cap.add(glassMesh);
      pickables.push(glassMesh);

      const core = new THREE.Mesh(new THREE.BoxGeometry(TOWER_W * 0.84, 0.05, TOWER_W * 0.84), coreMat);
      core.position.y = 0.27;
      cap.add(core);

      const plate = new THREE.MeshStandardMaterial({
        color: 0x1f8a4f,
        emissive: 0x2dff7a,
        emissiveIntensity: 0.7,
        metalness: 0.1,
        roughness: 0.1,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
      });
      const plateGeo = new THREE.BoxGeometry(TOWER_W + 0.14, 0.08, TOWER_W + 0.14);
      const plateMesh = new THREE.Mesh(plateGeo, plate);
      plateMesh.position.y = 0.5;
      plateMesh.renderOrder = 3;
      cap.add(plateMesh);

      const edges = new THREE.LineBasicMaterial({
        color: 0xa8ffcb,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const glassEdges = new THREE.LineSegments(new THREE.EdgesGeometry(glassGeo), edges);
      glassEdges.position.y = glassMesh.position.y;
      const plateEdges = new THREE.LineSegments(new THREE.EdgesGeometry(plateGeo), edges);
      plateEdges.position.y = plateMesh.position.y;
      cap.add(glassEdges, plateEdges);

      const halo = new THREE.SpriteMaterial({
        map: radialTex,
        color: 0x2dff7a,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const haloSprite = new THREE.Sprite(halo);
      haloSprite.scale.set(TOWER_W * 2.6, TOWER_W * 1.3, 1);
      haloSprite.position.y = 0.32;
      haloSprite.renderOrder = 4;
      cap.add(haloSprite);

      const light = new THREE.PointLight(0x2dff7a, 2.5, 3, 2);
      light.position.y = 0.9;
      cap.add(light);

      const floor = new THREE.SpriteMaterial({
        map: radialTex,
        color: 0x1fd86a,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const floorSprite = new THREE.Sprite(floor);
      floorSprite.scale.set(TOWER_W * 3.4, TOWER_W * 1.3, 1);
      floorSprite.position.y = 0.1;
      tower.add(floorSprite);

      return { body, cap, glass, plate, edges, halo, floor, light, lift: i === activeRef.current ? 1 : 0 };
    });

    // ── Size ──
    let width = 0;
    let height = 0;
    const resize = () => {
      width = wrap.clientWidth;
      height = wrap.clientHeight;
      if (!width || !height) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height, false);
      const aspect = width / height;
      const viewH = Math.max(VIEW_H, MIN_VIEW_W / aspect);
      camera.left = (-viewH * aspect) / 2;
      camera.right = (viewH * aspect) / 2;
      camera.top = viewH / 2;
      camera.bottom = -viewH / 2;
      camera.updateProjectionMatrix();
      draw(performance.now());
    };

    // ── Labels follow the towers ──
    const anchor = new THREE.Vector3();
    const placeLabels = () => {
      towers.forEach((t, i) => {
        anchor.set(0, CAP_TOP, 0);
        t.cap.localToWorld(anchor);
        anchor.project(camera);
        const x = (anchor.x * 0.5 + 0.5) * width;
        const y = (-anchor.y * 0.5 + 0.5) * height;
        const m = models[i];
        const lx = x + m.labelDx;
        const ly = y + m.labelDy;
        const label = labelRefs.current[i];
        const dot = dotRefs.current[i];
        const line = lineRefs.current[i];
        if (label) label.style.transform = `translate(${lx}px, ${ly}px) translate(-50%, -100%)`;
        if (dot) dot.style.transform = `translate(${x}px, ${y}px)`;
        if (line) {
          line.setAttribute("x1", String(x));
          line.setAttribute("y1", String(y));
          line.setAttribute("x2", String(lx));
          line.setAttribute("y2", String(ly + 2));
        }
      });
    };

    // ── Pointer: hover picks a tower, the scene leans towards the pointer ──
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let lean = 0;
    let leanTarget = 0;
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      if (!reduced) leanTarget = ndc.x * 0.07;
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster.intersectObjects(pickables, false)[0];
      canvas.style.cursor = hit ? "pointer" : "";
      if (hit) {
        const index = hit.object.userData.index as number;
        if (index !== activeRef.current) activateRef.current(index);
      }
    };
    const onLeave = () => {
      leanTarget = 0;
      canvas.style.cursor = "";
    };
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);

    // ── Frame ──
    let last = performance.now();
    function draw(now: number) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const t = now / 1000;
      const ease = reduced ? 1 : 1 - Math.exp(-dt * 7);
      lean += (leanTarget - lean) * (reduced ? 1 : 1 - Math.exp(-dt * 3));
      world.rotation.y = lean;

      towers.forEach((tw, i) => {
        const on = i === activeRef.current ? 1 : 0;
        tw.lift += (on - tw.lift) * ease;
        const pulse = reduced ? 0 : Math.sin(t * 1.6 + i * 1.3);
        const bob = reduced ? 0 : Math.sin(t * 1.1 + i * 0.9) * 0.035;
        tw.cap.position.y = models[i].height + bob + tw.lift * 0.16;
        tw.glass.emissiveIntensity = 0.32 + tw.lift * 0.4 + pulse * 0.04;
        tw.plate.emissiveIntensity = 0.42 + tw.lift * 0.45 + pulse * 0.05;
        tw.edges.opacity = 0.6 + tw.lift * 0.4;
        tw.halo.opacity = 0.14 + tw.lift * 0.3 + pulse * 0.04;
        tw.floor.opacity = 0.18 + tw.lift * 0.2;
        tw.light.intensity = 1.6 + tw.lift * 3 + pulse * 0.3;
      });

      renderer.render(scene, camera);
      placeLabels();
    }

    // Only animate while the hero is on screen and the tab is visible.
    let onScreen = true;
    const sync = () => {
      const run = onScreen && !document.hidden;
      renderer.setAnimationLoop(run ? draw : null);
    };
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    io.observe(wrap);
    document.addEventListener("visibilitychange", sync);

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();
    wrap.dataset.ready = "true";

    return () => {
      renderer.setAnimationLoop(null);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", sync);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments || obj instanceof THREE.Sprite) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((mat) => mat.dispose());
        }
      });
      [finTex, glowTex, radialTex, envTexture].forEach((tex) => tex.dispose());
      pmrem.dispose();
      renderer.dispose();
    };
  }, [models]);

  return (
    <div
      ref={wrapRef}
      className={`nh-towers${hovering ? " is-hovering" : ""}`}
      onPointerEnter={() => {
        setHovering(true);
        onHoldChange(true);
      }}
      onPointerLeave={() => {
        setHovering(false);
        onHoldChange(false);
      }}
      onFocus={() => onHoldChange(true)}
      onBlur={() => onHoldChange(false)}
    >
      <canvas ref={canvasRef} className="nh-towers-canvas" aria-hidden="true" />

      <svg className="nh-towers-lines" aria-hidden="true">
        {models.map((m, i) => (
          <line
            key={m.id}
            ref={(el) => {
              lineRefs.current[i] = el;
            }}
            className={i === active ? "is-active" : undefined}
          />
        ))}
      </svg>

      {models.map((m, i) => (
        <span
          key={m.id}
          ref={(el) => {
            dotRefs.current[i] = el;
          }}
          className={`nh-tower-dot${i === active ? " is-active" : ""}`}
          aria-hidden="true"
        />
      ))}

      <div className="nh-tower-labels" role="group" aria-label="Token Factory models">
        {models.map((m, i) => (
          <button
            key={m.id}
            type="button"
            ref={(el) => {
              labelRefs.current[i] = el;
            }}
            className={`nh-tower-label${i === active ? " is-active" : ""}`}
            aria-pressed={i === active}
            aria-label={`Show ${m.name} in the playground`}
            onClick={() => onActivate(i)}
            onPointerEnter={() => onActivate(i)}
          >
            <span className="nh-tower-icon">
              {m.icon}
              {m.brand && <span className="nh-tower-brand">{m.brand}</span>}
            </span>
            {m.lines.map((line) => (
              <span key={line} className="nh-tower-line">
                {line}
              </span>
            ))}
          </button>
        ))}
      </div>
    </div>
  );
}
