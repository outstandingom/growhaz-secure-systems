"use client";

import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

declare global {
  interface Window {
    am5?: any;
    am5map?: any;
    am5geodata_worldLow?: any;
    am5themes_Animated?: any;
  }
}

const AMCHARTS_SCRIPTS = [
  "https://cdn.amcharts.com/lib/5/index.js",
  "https://cdn.amcharts.com/lib/5/map.js",
  "https://cdn.amcharts.com/lib/5/geodata/worldLow.js",
  "https://cdn.amcharts.com/lib/5/themes/Animated.js",
];

let amChartsLoadPromise: Promise<void> | null = null;

function loadScriptSequential(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === "true") {
        resolve();
        return;
      }
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error(`Failed to load ${src}`)), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.src = src;
    script.async = false;
    script.addEventListener(
      "load",
      () => {
        script.dataset.loaded = "true";
        resolve();
      },
      { once: true }
    );
    script.addEventListener("error", () => reject(new Error(`Failed to load ${src}`)), {
      once: true,
    });
    document.head.appendChild(script);
  });
}

function ensureAmChartsLoaded(): Promise<void> {
  if (
    window.am5 &&
    window.am5map &&
    window.am5geodata_worldLow &&
    window.am5themes_Animated
  ) {
    return Promise.resolve();
  }
  if (!amChartsLoadPromise) {
    amChartsLoadPromise = AMCHARTS_SCRIPTS.reduce(
      (chain, src) => chain.then(() => loadScriptSequential(src)),
      Promise.resolve()
    ).catch((err) => {
      amChartsLoadPromise = null;
      throw err;
    });
  }
  return amChartsLoadPromise;
}

const ML_LAYERS = [
  { title: "MESSAGES", nodes: ["WhatsApp", "Web Chat", "Instagram", "Lead Form"] },
  { title: "AI + DNA", nodes: ["NLP Intent", "DNA Memory", "CRM Graph"] },
  { title: "AUTOMATION", nodes: ["Auto Quote", "Book Slot", "Follow-Up"] },
  { title: "GROWTH", nodes: ["<2s Reply", "Hot Lead", "Closed Deal"] },
];

interface MorphParticle {
  sx: number;
  sy: number;
  sz: number;
  layerIdx: number;
  nodeIdx: number;
  accent: boolean;
  jitterX: number;
  jitterY: number;
  size: number;
}

interface SignalPulse {
  fromLayer: number;
  fromNode: number;
  toLayer: number;
  toNode: number;
  progress: number;
  speed: number;
  accent: boolean;
}

type BgScene = "home" | "automation" | "minimal";

/**
 * Persistent site-wide background mounted once above <Routes> in App.tsx.
 * - On `/` (Home): displays the amCharts 5 3D World Globe on the right side.
 * - Navigating to `/automation`: smoothly dissolves the globe into 3D particles that
 *   morph across the background into the Brain-Freeze-ML neural automation network
 *   (Messages -> AI + DNA -> Automation -> Growth) with live Fuchsia signal pulses.
 * - Navigating back to `/`: morphs the neural particles back into the globe seamlessly.
 * - On other routes: fades calmly into the clean #D8E2EB Ice Blue + grid surface.
 */
export function NeuralBackground() {
  const location = useLocation();
  const scene: BgScene =
    location.pathname === "/"
      ? "home"
      : location.pathname.startsWith("/automation")
      ? "automation"
      : "minimal";

  const sceneRef = useRef<BgScene>(scene);
  const globeRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    sceneRef.current = scene;
  }, [scene]);

  // 1. Persistent amCharts 5 3D World Globe (mounted once, never destroyed on route switch)
  useEffect(() => {
    let disposed = false;
    let root: any = null;
    const timers: number[] = [];
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    ensureAmChartsLoaded()
      .then(() => {
        if (disposed || !globeRef.current) return;

        const am5 = window.am5;
        const am5map = window.am5map;
        const am5geodata_worldLow = window.am5geodata_worldLow;
        const am5themes_Animated = window.am5themes_Animated;

        root = am5.Root.new(globeRef.current);
        root.setThemes([am5themes_Animated.new(root)]);

        const deepBlue = am5.color(0x134371);
        const fuchsia = am5.color(0xdb0d75);
        const pureWhite = am5.color(0xffffff);
        const oceanIce = am5.color(0xc8d8e6);

        const chart = root.container.children.push(
          am5map.MapChart.new(root, {
            panX: "none",
            panY: "none",
            wheelY: "none",
            projection: am5map.geoOrthographic(),
            rotationX: -72,
            rotationY: -18,
            zoomLevel: 0.96,
          })
        );

        const bgSeries = chart.series.push(am5map.MapPolygonSeries.new(root, {}));
        bgSeries.mapPolygons.template.setAll({
          fill: oceanIce,
          fillOpacity: 0.55,
          stroke: deepBlue,
          strokeWidth: 1,
          strokeOpacity: 0.22,
        });
        bgSeries.data.push({
          geometry: am5map.getGeoRectangle(90, 180, -90, -180),
        });

        const graticuleSeries = chart.series.push(am5map.GraticuleSeries.new(root, {}));
        graticuleSeries.mapLines.template.setAll({
          stroke: deepBlue,
          strokeOpacity: 0.14,
          strokeWidth: 0.6,
        });

        const polygonSeries = chart.series.push(
          am5map.MapPolygonSeries.new(root, {
            geoJSON: am5geodata_worldLow,
          })
        );
        polygonSeries.mapPolygons.template.setAll({
          fill: pureWhite,
          fillOpacity: 0.85,
          stroke: deepBlue,
          strokeWidth: 0.5,
          strokeOpacity: 0.28,
        });

        const coreHubs = ["IN", "US", "DE", "GB"];
        const relayNodes = ["AE", "JP", "NL", "FR", "CA", "AU", "BR", "CH"];

        polygonSeries.events.on("datavalidated", () => {
          am5.array.each(polygonSeries.dataItems, (di: any) => {
            const id = di.get("id");
            if (id && coreHubs.includes(id)) {
              di.get("mapPolygon").setAll({ fill: deepBlue, fillOpacity: 0.55 });
            } else if (id && relayNodes.includes(id)) {
              di.get("mapPolygon").setAll({ fill: am5.color(0x88a8c7), fillOpacity: 0.6 });
            }
          });
        });

        const sankeySeries = chart.series.push(
          am5map.MapSankeySeries.new(root, {
            polygonSeries,
            maxWidth: 2,
            controlPointDistance: 0.42,
            resolution: 50,
            nodePadding: 0.3,
          })
        );

        sankeySeries.mapPolygons.template.setAll({
          fill: fuchsia,
          fillOpacity: 0.42,
          strokeOpacity: 0,
        });

        sankeySeries.nodes.mapPolygons.template.setAll({
          fill: deepBlue,
          stroke: fuchsia,
          strokeWidth: 1.4,
          fillOpacity: 0.85,
          strokeOpacity: 0.9,
        });

        sankeySeries.bullets.push(() =>
          am5.Bullet.new(root, {
            locationX: 0,
            autoRotate: true,
            sprite: am5.Circle.new(root, {
              radius: 3.2,
              fill: fuchsia,
              stroke: pureWhite,
              strokeWidth: 1,
              visible: false,
            }),
          })
        );

        sankeySeries.data.setAll([
          { sourceId: "IN", targetId: "US", value: 420 },
          { sourceId: "IN", targetId: "DE", value: 310 },
          { sourceId: "IN", targetId: "GB", value: 260 },
          { sourceId: "IN", targetId: "AE", value: 240 },
          { sourceId: "IN", targetId: "JP", value: 190 },
          { sourceId: "IN", targetId: "AU", value: 160 },
          { sourceId: "DE", targetId: "FR", value: 130 },
          { sourceId: "DE", targetId: "NL", value: 120 },
          { sourceId: "US", targetId: "CA", value: 170 },
          { sourceId: "US", targetId: "BR", value: 140 },
          { sourceId: "US", targetId: "GB", value: 180 },
        ]);

        if (!reducedMotion) {
          sankeySeries.events.on("datavalidated", () => {
            am5.array.each(sankeySeries.dataItems, (dataItem: any) => {
              const bullets = dataItem.bullets;
              if (bullets) {
                am5.array.each(bullets, (bullet: any) => {
                  const randomDur = 2100 + Math.random() * 1900;
                  const delay = Math.random() * randomDur;
                  const tid = window.setTimeout(() => {
                    if (disposed) return;
                    const sprite = bullet.get("sprite");
                    if (sprite) sprite.set("visible", true);
                    bullet.animate({
                      key: "locationX",
                      from: 0,
                      to: 1,
                      duration: randomDur,
                      easing: am5.ease.linear,
                      loops: Infinity,
                    });
                  }, delay);
                  timers.push(tid);
                });
              }
            });
          });

          chart.animate({
            key: "rotationX",
            from: -72,
            to: -72 + 360,
            duration: 55000,
            loops: Infinity,
            easing: am5.ease.linear,
          });
        }

        chart.appear(800, 100);
      })
      .catch((err) => {
        console.warn("Background globe load warning:", err);
      });

    return () => {
      disposed = true;
      timers.forEach((id) => window.clearTimeout(id));
      if (root) {
        root.dispose();
        root = null;
      }
    };
  }, []);

  // 2. Persistent Particle Morph Canvas: seamlessly morphs from Globe sphere -> ML Neural Automation Network on /automation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let width = 0;
    let height = 0;

    const PARTICLE_COUNT = 160;
    const particles: MorphParticle[] = [];
    const flatNodes: { layerIdx: number; nodeIdx: number }[] = [];
    ML_LAYERS.forEach((l, li) => l.nodes.forEach((_, ni) => flatNodes.push({ layerIdx: li, nodeIdx: ni })));

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const phi = Math.acos(-1 + (2 * i) / PARTICLE_COUNT);
      const theta = Math.sqrt(PARTICLE_COUNT * Math.PI) * phi;
      const target = flatNodes[i % flatNodes.length];
      const angle = (i * 2.39996) % (Math.PI * 2);
      const spread = (i % 6) * 2.8;
      particles.push({
        sx: Math.cos(theta) * Math.sin(phi),
        sy: Math.sin(theta) * Math.sin(phi),
        sz: Math.cos(phi),
        layerIdx: target.layerIdx,
        nodeIdx: target.nodeIdx,
        accent: i % 5 === 0,
        jitterX: Math.cos(angle) * spread,
        jitterY: Math.sin(angle) * spread,
        size: i % 5 === 0 ? 3.2 : 2.1,
      });
    }

    let pulses: SignalPulse[] = [];
    let morph = sceneRef.current === "automation" ? 1 : 0; // 0 = sphere at right-side globe position, 1 = full ML network
    let visibility = sceneRef.current === "automation" ? 1 : 0; // canvas opacity (visible during transition & on /automation)
    let rotY = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const getNodePos = (layerIdx: number, nodeIdx: number) => {
      const padX = Math.max(70, width * 0.1);
      const padTop = Math.max(110, height * 0.18);
      const padBottom = Math.max(80, height * 0.14);
      const usableW = Math.max(200, width - padX * 2);
      const usableH = Math.max(200, height - padTop - padBottom);
      const x = padX + (usableW * layerIdx) / (ML_LAYERS.length - 1);
      const count = ML_LAYERS[layerIdx].nodes.length;
      const y = padTop + ((nodeIdx + 0.5) / count) * usableH;
      return { x, y };
    };

    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      const currentScene = sceneRef.current;
      const targetMorph = currentScene === "automation" ? 1 : 0;
      const morphStep = reducedMotion ? 1 : 0.045;
      morph += (targetMorph - morph) * morphStep;

      // Keep canvas visible on /automation AND while particles are actively morphing between 0 and 1
      const isTransitioning = Math.abs(targetMorph - morph) > 0.02;
      const targetVisibility =
        currentScene === "automation" ? 1 : isTransitioning ? 0.9 : 0;
      visibility += (targetVisibility - visibility) * 0.08;

      ctx.clearRect(0, 0, width, height);

      if (visibility > 0.01) {
        rotY += reducedMotion ? 0 : 0.014;
        const eased =
          morph < 0.5 ? 2 * morph * morph : 1 - Math.pow(-2 * morph + 2, 2) / 2;

        // Globe center aligns with the right-side amCharts 5 globe
        const globeRadius = Math.min(width * 0.28, height * 0.34, 240);
        const gxCenter = width >= 1024 ? width - globeRadius * 0.85 : width * 0.72;
        const gyCenter = height * 0.5;

        // 1. Synaptic neural network connections (Brain-Freeze-ML style)
        if (eased > 0.22) {
          const lineAlpha = Math.min(1, (eased - 0.22) / 0.6) * visibility;
          for (let l = 0; l < ML_LAYERS.length - 1; l++) {
            for (let i = 0; i < ML_LAYERS[l].nodes.length; i++) {
              const p1 = getNodePos(l, i);
              for (let j = 0; j < ML_LAYERS[l + 1].nodes.length; j++) {
                const p2 = getNodePos(l + 1, j);
                const midX = (p1.x + p2.x) / 2;
                ctx.beginPath();
                ctx.moveTo(p1.x, p1.y);
                ctx.bezierCurveTo(midX, p1.y, midX, p2.y, p2.x, p2.y);
                const isPinkPath = (i + j) % 4 === 0;
                ctx.strokeStyle = isPinkPath
                  ? `rgba(219, 13, 117, ${(0.22 * lineAlpha).toFixed(3)})`
                  : `rgba(19, 67, 113, ${(0.14 * lineAlpha).toFixed(3)})`;
                ctx.lineWidth = isPinkPath ? 1.5 : 1;
                ctx.stroke();
              }
            }
          }
        }

        // 2. Morphing particles (3D globe sphere -> ML node clusters)
        const cosR = Math.cos(rotY);
        const sinR = Math.sin(rotY);
        const pts: { x: number; y: number; accent: boolean; depth: number; size: number }[] = [];

        for (const p of particles) {
          const rx = p.sx * cosR - p.sz * sinR;
          const rz = p.sx * sinR + p.sz * cosR;
          const ry = p.sy;
          const persp = 480 / (480 - rz * globeRadius * 0.55);
          const gx = gxCenter + rx * globeRadius * persp;
          const gy = gyCenter + ry * globeRadius * persp;

          const node = getNodePos(p.layerIdx, p.nodeIdx);
          const tx = node.x + p.jitterX;
          const ty = node.y + p.jitterY;

          pts.push({
            x: gx + (tx - gx) * eased,
            y: gy + (ty - gy) * eased,
            accent: p.accent,
            depth: (rz + 1) / 2,
            size: p.size,
          });
        }

        // Globe lattice lines while dissolving/reforming sphere
        if (eased < 0.72) {
          const latticeAlpha = (1 - eased / 0.72) * 0.25 * visibility;
          ctx.lineWidth = 0.9;
          for (let i = 0; i < pts.length; i += 2) {
            const a = pts[i];
            for (let j = i + 1; j < pts.length; j += 3) {
              const b = pts[j];
              const d = Math.hypot(a.x - b.x, a.y - b.y);
              if (d < 62) {
                ctx.strokeStyle =
                  a.accent || b.accent
                    ? `rgba(219, 13, 117, ${(latticeAlpha * (1 - d / 62)).toFixed(3)})`
                    : `rgba(19, 67, 113, ${(latticeAlpha * (1 - d / 62)).toFixed(3)})`;
                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
                ctx.stroke();
              }
            }
          }
        }

        for (const pt of pts) {
          const alpha = (0.35 + pt.depth * 0.5) * visibility * (1 - eased * 0.3);
          ctx.fillStyle = pt.accent
            ? `rgba(219, 13, 117, ${alpha.toFixed(3)})`
            : `rgba(19, 67, 113, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
        }

        // 3. ML Node rings + labels + live traveling Fuchsia message pulses
        if (eased > 0.45) {
          const uiAlpha = Math.min(1, (eased - 0.45) / 0.45) * visibility;

          if (!reducedMotion && Math.random() < 0.14 && pulses.length < 22) {
            const l = Math.floor(Math.random() * 3);
            pulses.push({
              fromLayer: l,
              fromNode: Math.floor(Math.random() * ML_LAYERS[l].nodes.length),
              toLayer: l + 1,
              toNode: Math.floor(Math.random() * ML_LAYERS[l + 1].nodes.length),
              progress: 0,
              speed: 0.015 + Math.random() * 0.012,
              accent: Math.random() < 0.72,
            });
          }

          pulses = pulses.filter((pl) => pl.progress <= 1.02);
          for (const pl of pulses) {
            pl.progress += pl.speed;
            if (pl.progress < 0 || pl.progress > 1) continue;
            const p1 = getNodePos(pl.fromLayer, pl.fromNode);
            const p2 = getNodePos(pl.toLayer, pl.toNode);
            const t = pl.progress;
            const inv = 1 - t;
            const midX = (p1.x + p2.x) / 2;
            const px =
              inv * inv * inv * p1.x +
              3 * inv * inv * t * midX +
              3 * inv * t * t * midX +
              t * t * t * p2.x;
            const py =
              inv * inv * inv * p1.y +
              3 * inv * inv * t * p1.y +
              3 * inv * t * t * p2.y +
              t * t * t * p2.y;

            ctx.fillStyle = pl.accent
              ? `rgba(219, 13, 117, ${(0.85 * uiAlpha).toFixed(3)})`
              : `rgba(19, 67, 113, ${(0.75 * uiAlpha).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(px, py, pl.accent ? 4.2 : 3, 0, Math.PI * 2);
            ctx.fill();
          }

          // Subtle node circles + captions in background
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          for (let l = 0; l < ML_LAYERS.length; l++) {
            const topNode = getNodePos(l, 0);
            ctx.font = "700 10px Inter, system-ui, sans-serif";
            ctx.fillStyle = `rgba(19, 67, 113, ${(0.45 * uiAlpha).toFixed(3)})`;
            ctx.fillText(ML_LAYERS[l].title, topNode.x, Math.max(88, height * 0.13));

            ML_LAYERS[l].nodes.forEach((label, ni) => {
              const { x, y } = getNodePos(l, ni);
              ctx.fillStyle = `rgba(255, 255, 255, ${(0.78 * uiAlpha).toFixed(3)})`;
              ctx.strokeStyle =
                ni === 0
                  ? `rgba(219, 13, 117, ${(0.65 * uiAlpha).toFixed(3)})`
                  : `rgba(19, 67, 113, ${(0.38 * uiAlpha).toFixed(3)})`;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.arc(x, y, 16, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();

              ctx.fillStyle =
                ni === 0
                  ? `rgba(219, 13, 117, ${(0.85 * uiAlpha).toFixed(3)})`
                  : `rgba(19, 67, 113, ${(0.75 * uiAlpha).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(x, y, 4.5, 0, Math.PI * 2);
              ctx.fill();

              ctx.font = "700 10px Inter, system-ui, sans-serif";
              ctx.fillStyle = `rgba(19, 67, 113, ${(0.55 * uiAlpha).toFixed(3)})`;
              ctx.fillText(label, x, y + 27);
            });
          }
        }
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.removeEventListener("resize", resize);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse at 25% 20%, #E7EFF6 0%, #D8E2EB 60%, #CEDBE7 100%)",
      }}
      aria-hidden="true"
    >
      <div className="absolute inset-0 grid-pattern opacity-45" />

      {/* Persistent amCharts 5 3D World Globe — smoothly cross-fades out when morphing on /automation */}
      <div
        ref={globeRef}
        className="absolute top-1/2 -translate-y-1/2 -right-24 sm:-right-20 lg:-right-10 w-[520px] h-[520px] sm:w-[680px] sm:h-[680px] lg:w-[820px] lg:h-[820px] transition-all duration-700 ease-in-out"
        style={{
          opacity: scene === "home" ? 0.78 : 0,
          transform:
            scene === "home"
              ? "translateY(-50%) scale(1)"
              : "translateY(-50%) scale(0.92)",
        }}
      />

      {/* Persistent Particle Morph Canvas — dissolves globe into Brain-Freeze-ML neural network on /automation */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
