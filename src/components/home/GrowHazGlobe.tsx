"use client";

import { useEffect, useRef, useState } from "react";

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

export function GrowHazGlobe() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let disposed = false;
    let root: any = null;
    const timers: number[] = [];

    ensureAmChartsLoaded()
      .then(() => {
        if (disposed || !containerRef.current) return;

        const am5 = window.am5;
        const am5map = window.am5map;
        const am5geodata_worldLow = window.am5geodata_worldLow;
        const am5themes_Animated = window.am5themes_Animated;

        root = am5.Root.new(containerRef.current);

        // GrowHaz Ice Blue + Deep Blue + Fuchsia Pink theme
        const growhazTheme = am5.Theme.new(root);
        growhazTheme.rule("InterfaceColors").setAll({
          primaryButton: am5.color(0xdb0d75),
          primaryButtonHover: am5.color(0xb80a62),
          primaryButtonDown: am5.color(0x134371),
          primaryButtonActive: am5.color(0xdb0d75),
          primaryButtonText: am5.color(0xffffff),
          secondaryButton: am5.color(0xf4f7fa),
          secondaryButtonHover: am5.color(0xd8e2eb),
          secondaryButtonDown: am5.color(0x134371),
          secondaryButtonText: am5.color(0x134371),
          background: am5.color(0xd8e2eb),
          text: am5.color(0x134371),
        });

        root.setThemes([am5themes_Animated.new(root), growhazTheme]);

        const deepBlue = am5.color(0x134371);
        const slateNavy = am5.color(0x2b4563);
        const mutedNavy = am5.color(0x546e8a);
        const fuchsia = am5.color(0xdb0d75);
        const softIce = am5.color(0xf4f7fa);
        const pureWhite = am5.color(0xffffff);
        const oceanIce = am5.color(0xc8d8e6);

        // Create orthographic 3D globe chart
        const chart = root.container.children.push(
          am5map.MapChart.new(root, {
            panX: "rotateX",
            panY: "rotateY",
            projection: am5map.geoOrthographic(),
            rotationX: -72,
            rotationY: -18,
            minZoomLevel: 0.7,
            zoomLevel: 0.95,
          })
        );

        // Ocean sphere fill
        const bgSeries = chart.series.push(am5map.MapPolygonSeries.new(root, {}));
        bgSeries.mapPolygons.template.setAll({
          fill: oceanIce,
          fillOpacity: 0.92,
          stroke: deepBlue,
          strokeWidth: 1,
          strokeOpacity: 0.25,
        });
        bgSeries.data.push({
          geometry: am5map.getGeoRectangle(90, 180, -90, -180),
        });

        // Graticule grid lines
        const graticuleSeries = chart.series.push(am5map.GraticuleSeries.new(root, {}));
        graticuleSeries.mapLines.template.setAll({
          stroke: deepBlue,
          strokeOpacity: 0.14,
          strokeWidth: 0.6,
        });

        // World country polygons
        const polygonSeries = chart.series.push(
          am5map.MapPolygonSeries.new(root, {
            geoJSON: am5geodata_worldLow,
          })
        );
        polygonSeries.mapPolygons.template.setAll({
          fill: pureWhite,
          stroke: deepBlue,
          strokeWidth: 0.5,
          strokeOpacity: 0.28,
        });

        // Highlight GrowHaz verification hubs & active regions
        const coreHubs = ["IN", "US", "DE", "GB"];
        const relayNodes = ["AE", "JP", "NL", "FR", "CA", "AU", "BR", "CH"];

        polygonSeries.events.on("datavalidated", () => {
          am5.array.each(polygonSeries.dataItems, (di: any) => {
            const id = di.get("id");
            if (id && coreHubs.includes(id)) {
              di.get("mapPolygon").setAll({ fill: am5.color(0x134371), fillOpacity: 0.85 });
            } else if (id && relayNodes.includes(id)) {
              di.get("mapPolygon").setAll({ fill: am5.color(0x88a8c7), fillOpacity: 0.8 });
            }
          });
        });

        // Map Sankey series for global security & trust verification flows
        const sankeySeries = chart.series.push(
          am5map.MapSankeySeries.new(root, {
            polygonSeries,
            maxWidth: 2.2,
            controlPointDistance: 0.42,
            resolution: 60,
            nodePadding: 0.3,
          })
        );

        sankeySeries.mapPolygons.template.setAll({
          fill: fuchsia,
          fillOpacity: 0.55,
          strokeOpacity: 0,
          tooltipText: "{sourceNode.name} → {targetNode.name}\n{value}k verifications",
        });

        sankeySeries.nodes.mapPolygons.template.setAll({
          fill: deepBlue,
          stroke: fuchsia,
          strokeWidth: 1.5,
          fillOpacity: 0.95,
          strokeOpacity: 1,
          tooltipText: "{name}\n{sum}k verifications",
        });

        // Animated fuchsia security pulse bullets traveling along routes
        sankeySeries.bullets.push(() =>
          am5.Bullet.new(root, {
            locationX: 0,
            autoRotate: true,
            sprite: am5.Circle.new(root, {
              radius: 3.5,
              fill: fuchsia,
              stroke: pureWhite,
              strokeWidth: 1.2,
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
          { sourceId: "DE", targetId: "CH", value: 110 },
          { sourceId: "US", targetId: "CA", value: 170 },
          { sourceId: "US", targetId: "BR", value: 140 },
          { sourceId: "US", targetId: "GB", value: 180 },
        ]);

        const countryNames: Record<string, string> = {
          IN: "India (GrowHaz Core)",
          US: "United States",
          DE: "Germany",
          GB: "United Kingdom",
          AE: "UAE",
          JP: "Japan",
          AU: "Australia",
          FR: "France",
          NL: "Netherlands",
          CH: "Switzerland",
          CA: "Canada",
          BR: "Brazil",
        };

        sankeySeries.events.on("datavalidated", () => {
          am5.array.each(sankeySeries.nodes.dataItems, (di: any) => {
            const id = di.get("id");
            if (id && countryNames[id]) {
              di.set("name", countryNames[id]);
            }
          });

          am5.array.each(sankeySeries.dataItems, (dataItem: any) => {
            const bullets = dataItem.bullets;
            if (bullets) {
              am5.array.each(bullets, (bullet: any) => {
                const randomDur = 2600 + Math.random() * 2600;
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

        // Globe / Map toggle control
        const switchCont = chart.children.push(
          am5.Container.new(root, {
            layout: root.horizontalLayout,
            x: 16,
            y: 16,
            background: am5.RoundedRectangle.new(root, {
              fill: softIce,
              fillOpacity: 0.9,
              stroke: deepBlue,
              strokeOpacity: 0.18,
              cornerRadiusTL: 8,
              cornerRadiusTR: 8,
              cornerRadiusBL: 8,
              cornerRadiusBR: 8,
            }),
            paddingTop: 5,
            paddingBottom: 5,
            paddingLeft: 10,
            paddingRight: 10,
          })
        );

        switchCont.children.push(
          am5.Label.new(root, {
            centerY: am5.p50,
            text: "Globe",
            fill: deepBlue,
            fontSize: 12,
            fontWeight: "600",
          })
        );

        const switchButton = switchCont.children.push(
          am5.Button.new(root, {
            themeTags: ["switch"],
            centerY: am5.p50,
            icon: am5.Circle.new(root, {
              themeTags: ["icon"],
            }),
          })
        );

        const easing = am5.ease.inOut(am5.ease.cubic);
        const duration = 1200;
        const fadeDuration = 250;

        const zoomToGlobe = () => {
          chart.set("projection", am5map.geoOrthographic());
          chart.set("panX", "rotateX");
          chart.set("panY", "rotateY");
          chart.animate({ key: "rotationX", to: -72, duration, easing });
          chart.animate({ key: "rotationY", to: -18, duration, easing });
          bgSeries.mapPolygons.template.set("fillOpacity", 0.92);
          chart.set("minZoomLevel", 0.7);
          chart.animate({ key: "zoomLevel", to: 0.95, duration, easing });
        };

        const zoomToMap = () => {
          chart.set("projection", am5map.geoMercator());
          chart.set("panX", "translateX");
          chart.set("panY", "translateY");
          chart.animate({ key: "rotationX", to: 0, duration, easing });
          chart.animate({ key: "rotationY", to: 0, duration, easing });
          bgSeries.mapPolygons.template.set("fillOpacity", 0);
          chart.set("minZoomLevel", 1);
          chart.animate({ key: "zoomLevel", to: 1.5, duration, easing });
        };

        switchButton.on("active", () => {
          chart.goHome(duration);
          timers.push(
            window.setTimeout(() => {
              if (!disposed) {
                chart.seriesContainer.animate({ key: "opacity", to: 0, duration: fadeDuration });
              }
            }, duration - fadeDuration)
          );
          timers.push(
            window.setTimeout(() => {
              if (disposed) return;
              if (switchButton.get("active")) {
                zoomToMap();
              } else {
                zoomToGlobe();
              }
              chart.seriesContainer.animate({ key: "opacity", to: 1, duration: fadeDuration });
            }, duration)
          );
        });

        switchCont.children.push(
          am5.Label.new(root, {
            centerY: am5.p50,
            text: "Map",
            fill: deepBlue,
            fontSize: 12,
            fontWeight: "600",
          })
        );

        // Subtitle badge at bottom
        const titleCont = chart.children.push(
          am5.Container.new(root, {
            layout: root.verticalLayout,
            x: am5.p50,
            centerX: am5.p50,
            y: am5.p100,
            centerY: am5.p100,
            position: "absolute",
            paddingBottom: 10,
          })
        );

        titleCont.children.push(
          am5.Label.new(root, {
            text: "Global Security & Trust Network",
            fontSize: 13,
            fontWeight: "700",
            fill: slateNavy,
            x: am5.p50,
            centerX: am5.p50,
          })
        );

        titleCont.children.push(
          am5.Label.new(root, {
            text: "Drag to rotate • Live Arbitrum & Scanner Nodes",
            fontSize: 10,
            fill: mutedNavy,
            x: am5.p50,
            centerX: am5.p50,
          })
        );

        // Zoom controls
        const zoomControl = chart.set("zoomControl", am5map.ZoomControl.new(root, {}));
        zoomControl.homeButton.set("visible", true);

        // Smooth auto-rotation until user interacts
        let rotationAnimation = chart.animate({
          key: "rotationX",
          from: -72,
          to: -72 + 360,
          duration: 110000,
          loops: Infinity,
          easing: am5.ease.linear,
        });

        chart.chartContainer.events.on("pointerdown", () => {
          if (rotationAnimation) {
            rotationAnimation.stop();
            rotationAnimation = null;
          }
        });

        chart.appear(800, 100);
        setReady(true);
      })
      .catch((err) => {
        console.warn("GrowHazGlobe load warning:", err);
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

  return (
    <div className="tech-corner-card relative w-full overflow-hidden p-2 sm:p-3">
      <div
        ref={containerRef}
        className="w-full h-[360px] sm:h-[440px] lg:h-[520px]"
        aria-label="Interactive GrowHaz Global Security and Trust Network 3D Globe"
      />
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#F4F7FA]/70 pointer-events-none">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#134371]">
            <span className="w-2 h-2 rounded-full bg-[#DB0D75] animate-ping" />
            Loading Global Trust Globe…
          </div>
        </div>
      )}
    </div>
  );
}
