"use client";

import { type CSSProperties, type MutableRefObject, useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { GlobeToNeuralMorph } from "./GlobeToNeuralMorph";
import { GlobeToBlockchainMorph } from "./GlobeToBlockchainMorph";
import { GlobeToMentorshipMorph, type MentorshipMapMode } from "./GlobeToMentorshipMorph";
import { GlobeToSecurityMorph } from "./GlobeToSecurityMorph";
import { readMobileHeroSlot, invalidateMobileHeroSlotCache } from "@/lib/mobileHeroSlot";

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

type BgScene = "home" | "security" | "blockchain" | "automation" | "mentorship" | "inner";

function getSceneStyle(
  scene: BgScene,
  mentorshipMapMode: MentorshipMapMode,
  isDesktop: boolean
): CSSProperties {
  if (!isDesktop) {
    // Mobile: same real amCharts Globe / Flat Map resized cleanly & centered in [data-mobile-hero-slot]
    const tx = "translateX(-50%) translateY(-50%)";
    switch (scene) {
      case "home":
        return {
          opacity: 0.84,
          visibility: "visible",
          transform: `${tx} scale(0.92)`,
          transition:
            "transform 550ms cubic-bezier(0.22, 1, 0.36, 1), opacity 380ms ease, visibility 0ms linear 0ms",
        };
      case "security":
        return {
          opacity: 0.9,
          visibility: "visible",
          transform: `${tx} scale(0.80)`,
          transition:
            "transform 550ms cubic-bezier(0.22, 1, 0.36, 1), opacity 380ms ease, visibility 0ms linear 0ms",
        };
      case "blockchain":
      case "automation":
        return {
          opacity: 0,
          visibility: "hidden",
          transform: `${tx} scale(0.05)`,
          transition:
            "transform 420ms cubic-bezier(0.4, 0, 0.2, 1), opacity 220ms ease 120ms, visibility 0ms linear 360ms",
        };
      case "mentorship":
        if (mentorshipMapMode === "flat") {
          return {
            opacity: 0.95,
            visibility: "visible",
            transform: `${tx} scale(1.02)`,
            transition:
              "transform 580ms cubic-bezier(0.22, 1, 0.36, 1), opacity 380ms ease, visibility 0ms linear 0ms",
          };
        }
        if (mentorshipMapMode === "hidden") {
          return {
            opacity: 0,
            visibility: "hidden",
            transform: `${tx} scale(0.84)`,
            transition:
              "transform 360ms ease-in-out, opacity 260ms ease, visibility 0ms linear 280ms",
          };
        }
        return {
          opacity: 0.84,
          visibility: "visible",
          transform: `${tx} scale(0.92)`,
          transition:
            "transform 580ms cubic-bezier(0.22, 1, 0.36, 1), opacity 380ms ease, visibility 0ms linear 0ms",
        };
      default:
        return {
          opacity: 0.24,
          visibility: "visible",
          transform: `${tx} scale(0.9)`,
          transition: "transform 480ms ease-out, opacity 380ms ease, visibility 0ms linear 0ms",
        };
    }
  }

  switch (scene) {
    case "home":
      return {
        opacity: 0.78,
        visibility: "visible",
        transform: "translateY(-50%) scale(1)",
        transition:
          "transform 650ms cubic-bezier(0.22, 1, 0.36, 1), opacity 450ms ease, visibility 0ms linear 0ms",
      };
    case "security":
      return {
        opacity: 0.9,
        visibility: "visible",
        transform: "translateY(-50%) translateX(-46px) scale(0.80)",
        transition:
          "transform 650ms cubic-bezier(0.22, 1, 0.36, 1), opacity 450ms ease, visibility 0ms linear 0ms",
      };
    case "blockchain":
      // Stage 1: Smoothly shrink the 3D World Globe down into the right-half Genesis Block origin
      return {
        opacity: 0,
        visibility: "hidden",
        transform: "translateY(-50%) translateX(-18px) scale(0.05)",
        transition:
          "transform 420ms cubic-bezier(0.4, 0, 0.2, 1), opacity 220ms ease 120ms, visibility 0ms linear 360ms",
      };
    case "automation":
      // Stage 1: Smoothly shrink the 3D World Globe down into the right-half Neural Block origin
      return {
        opacity: 0,
        visibility: "hidden",
        transform: "translateY(-50%) translateX(-18px) scale(0.05)",
        transition:
          "transform 420ms cubic-bezier(0.4, 0, 0.2, 1), opacity 220ms ease 120ms, visibility 0ms linear 360ms",
      };
    case "mentorship":
      if (mentorshipMapMode === "flat") {
        return {
          opacity: 0.95,
          visibility: "visible",
          transform: "translateY(-50%) translateX(-56px) scale(0.96)",
          transition:
            "transform 650ms cubic-bezier(0.22, 1, 0.36, 1), opacity 480ms ease, visibility 0ms linear 0ms",
        };
      }
      if (mentorshipMapMode === "hidden") {
        return {
          opacity: 0,
          visibility: "hidden",
          transform: "translateY(-50%) translateX(-24px) scale(0.74)",
          transition:
            "transform 380ms ease-in-out, opacity 260ms ease, visibility 0ms linear 280ms",
        };
      }
      return {
        opacity: 0.78,
        visibility: "visible",
        transform: "translateY(-50%) scale(1)",
        transition:
          "transform 650ms cubic-bezier(0.22, 1, 0.36, 1), opacity 480ms ease, visibility 0ms linear 0ms",
      };
    default:
      return {
        opacity: 0.36,
        visibility: "visible",
        transform: "translateY(-50%) translateX(32px) scale(0.92)",
        transition: "transform 550ms ease-out, opacity 450ms ease, visibility 0ms linear 0ms",
      };
  }
}

/**
 * Persistent background mounted once above <Routes> in App.tsx:
 * Keeps the amCharts 5 3D World Globe smoothly alive across all pages so it
 * never disappears during navigation, subtly adjusting opacity/scale per route.
 */
export function NeuralBackground() {
  const location = useLocation();
  const pathname = location.pathname;
  const scene: BgScene =
    pathname === "/"
      ? "home"
      : pathname.startsWith("/security-tools")
      ? "security"
      : pathname.startsWith("/blockchain") || pathname.startsWith("/verify")
      ? "blockchain"
      : pathname.startsWith("/automation")
      ? "automation"
      : pathname.startsWith("/mentorship") || pathname.startsWith("/learning-requests")
      ? "mentorship"
      : "inner";

  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.matchMedia("(min-width: 1024px)").matches : true
  );
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const [mentorshipMapMode, setMentorshipMapMode] = useState<MentorshipMapMode>("globe");
  useEffect(() => {
    if (scene !== "mentorship") {
      setMentorshipMapMode("globe");
    }
  }, [scene]);

  const handleMentorshipMapMode = useCallback((mode: MentorshipMapMode) => {
    setMentorshipMapMode(mode);
  }, []);

  const globeStyle = getSceneStyle(scene, mentorshipMapMode, isDesktop);

  const globeWrapRef = useRef<HTMLDivElement | null>(null);
  const globeRef = useRef<HTMLDivElement | null>(null);

  // Smoothly align the outer globe wrapper into [data-mobile-hero-slot] on <1024px
  // without ever touching the inner globeRef's React-controlled opacity/visibility.
  useEffect(() => {
    const syncMobilePosition = () => {
      const wrap = globeWrapRef.current;
      if (!wrap) return;
      invalidateMobileHeroSlotCache();
      if (isDesktop) {
        wrap.style.top = "";
        wrap.style.opacity = "";
        return;
      }
      const slot = readMobileHeroSlot(window.innerWidth, window.innerHeight);
      if (slot) {
        wrap.style.top = `${slot.cy}px`;
        const mult = 0.2 + slot.visibleRatio * 0.8;
        wrap.style.opacity = String(mult);
      } else {
        wrap.style.top = "52%";
        wrap.style.opacity = "0.32";
      }
    };

    syncMobilePosition();
    const tid = window.setTimeout(syncMobilePosition, 120);
    window.addEventListener("scroll", syncMobilePosition, { passive: true });
    window.addEventListener("resize", syncMobilePosition);
    return () => {
      window.clearTimeout(tid);
      window.removeEventListener("scroll", syncMobilePosition);
      window.removeEventListener("resize", syncMobilePosition);
    };
  }, [isDesktop, scene, mentorshipMapMode]);
  const chartRef = useRef<any>(null);
  const bgSeriesRef = useRef<any>(null);
  const graticuleSeriesRef = useRef<any>(null);
  const sankeySeriesRef = useRef<any>(null);
  const currentProjRef = useRef<"globe" | "flat">("globe");
  const rotationAnimRef = useRef<any>(null);
  const sceneRef = useRef<BgScene>(scene);

  useEffect(() => {
    sceneRef.current = scene;
  }, [scene]);

  const startContinuousSpin = useCallback((chart: any, am5: any) => {
    if (!chart || !am5) return;
    if (rotationAnimRef.current && typeof rotationAnimRef.current.stop === "function") {
      rotationAnimRef.current.stop();
      rotationAnimRef.current = null;
    }
    const rawRot = chart.get("rotationX");
    const startRot = typeof rawRot === "number" && Number.isFinite(rawRot) ? rawRot : -72;
    rotationAnimRef.current = chart.animate({
      key: "rotationX",
      from: startRot,
      to: startRot + 360,
      duration: 55000,
      loops: Infinity,
      easing: am5.ease.linear,
    });
  }, []);

  // Switch seamlessly between 3D Orthographic Globe and Flat Natural Earth Map on /mentorship
  useEffect(() => {
    const chart = chartRef.current;
    const am5 = window.am5;
    const am5map = window.am5map;
    if (!chart || !am5 || !am5map) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isGlobeHidden =
      scene === "automation" ||
      scene === "blockchain" ||
      (scene === "mentorship" && mentorshipMapMode === "hidden");

    if (isGlobeHidden) {
      // Pause idle spin when hidden and never flip projection back to 3D globe during fade-out
      if (rotationAnimRef.current && typeof rotationAnimRef.current.stop === "function") {
        rotationAnimRef.current.stop();
        rotationAnimRef.current = null;
      }
      return;
    }

    const desiredProj: "globe" | "flat" =
      scene === "mentorship" && mentorshipMapMode === "flat" ? "flat" : "globe";

    if (desiredProj === "flat" && currentProjRef.current !== "flat") {
      if (rotationAnimRef.current && typeof rotationAnimRef.current.stop === "function") {
        rotationAnimRef.current.stop();
        rotationAnimRef.current = null;
      }
      try {
        const flatProj =
          typeof am5map.geoNaturalEarth1 === "function"
            ? am5map.geoNaturalEarth1()
            : am5map.geoEquirectangular();
        chart.set("projection", flatProj);
        chart.set("rotationX", 0);
        chart.set("rotationY", 0);
        chart.set("zoomLevel", 0.98);
      } catch (err) {
        console.warn("Flat map projection switch warning:", err);
      }
      bgSeriesRef.current?.set("visible", false);
      graticuleSeriesRef.current?.set("visible", false);
      sankeySeriesRef.current?.set("visible", false);
      currentProjRef.current = "flat";
    } else if (desiredProj === "globe") {
      const needsReset = currentProjRef.current !== "globe";
      if (needsReset) {
        try {
          chart.set("projection", am5map.geoOrthographic());
          chart.set("rotationX", -72);
          chart.set("rotationY", -18);
          chart.set("zoomLevel", 0.96);
        } catch (err) {
          console.warn("Globe projection restore warning:", err);
        }
        bgSeriesRef.current?.set("visible", true);
        graticuleSeriesRef.current?.set("visible", true);
        sankeySeriesRef.current?.set("visible", true);
        currentProjRef.current = "globe";
      }
      if (!reducedMotion && (needsReset || !rotationAnimRef.current)) {
        startContinuousSpin(chart, am5);
      }
    }
  }, [scene, mentorshipMapMode, startContinuousSpin]);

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
        chartRef.current = chart;
        currentProjRef.current = "globe";

        const bgSeries = chart.series.push(am5map.MapPolygonSeries.new(root, {}));
        bgSeriesRef.current = bgSeries;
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
        graticuleSeriesRef.current = graticuleSeries;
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
          fillOpacity: 0.92,
          stroke: deepBlue,
          strokeWidth: 0.65,
          strokeOpacity: 0.34,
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
        sankeySeriesRef.current = sankeySeries;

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

          startContinuousSpin(chart, am5);
        }

        chart.appear(800, 100);
      })
      .catch((err) => {
        console.warn("Background globe load warning:", err);
      });

    return () => {
      disposed = true;
      timers.forEach((id) => window.clearTimeout(id));
      if (rotationAnimRef.current && typeof rotationAnimRef.current.stop === "function") {
        rotationAnimRef.current.stop();
        rotationAnimRef.current = null;
      }
      bgSeriesRef.current = null;
      graticuleSeriesRef.current = null;
      sankeySeriesRef.current = null;
      currentProjRef.current = "globe";
      chartRef.current = null;
      if (root) {
        root.dispose();
        root = null;
      }
    };
  }, [startContinuousSpin]);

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

      {/* Persistent amCharts 5 3D World Globe — same core element resized cleanly for mobile & desktop */}
      <div
        ref={globeWrapRef}
        className="absolute top-[52%] left-1/2 lg:left-auto lg:top-1/2 lg:-right-10 w-[260px] h-[260px] sm:w-[340px] sm:h-[340px] lg:w-[820px] lg:h-[820px]"
      >
        <div ref={globeRef} className="w-full h-full" style={globeStyle} />
      </div>

      {/* Globe Shrink -> AI Neural Block -> Replicating Business Task Neural Network on /automation */}
      <GlobeToNeuralMorph active={scene === "automation"} />

      {/* Reduced Earth -> On-Globe Bomb Blasts -> Full Scan -> Full-Earth Shield Dome on /security-tools */}
      <GlobeToSecurityMorph
        active={scene === "security"}
        globeContainerRef={globeRef}
        globeChartRef={chartRef as MutableRefObject<any>}
      />

      {/* Globe Shrink -> 3D Isometric Genesis Block -> Replicating Blockchain on /blockchain, /blockchain-enterprise, /verify */}
      <GlobeToBlockchainMorph active={scene === "blockchain"} />

      {/* Globe -> Flat World Map Process -> Live 1-on-1 Meet -> Knowledge Graph -> Normal Globe on /mentorship */}
      <GlobeToMentorshipMorph
        active={scene === "mentorship"}
        onMapModeChange={handleMentorshipMapMode}
        globeContainerRef={globeRef}
        globeChartRef={chartRef as MutableRefObject<any>}
      />
    </div>
  );
}
