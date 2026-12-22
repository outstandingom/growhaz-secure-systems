import type React from "react";
import { useEffect, useRef } from "react";
import { readMobileHeroSlot } from "@/lib/mobileHeroSlot";

interface GlobeToSecurityMorphProps {
  active: boolean;
  globeContainerRef?: React.RefObject<HTMLDivElement | null>;
  globeChartRef?: React.RefObject<any>;
}

interface DefectSpec {
  code: string;
  label: string;
  severity: "CRIT" | "HIGH" | "MED";
}

interface LandTarget {
  id: string;
  lon: number;
  lat: number;
}

interface ActiveTarget {
  id: string;
  lon: number;
  lat: number;
  code: string;
  label: string;
  severity: "CRIT" | "HIGH" | "MED";
  seed: number;
}

interface SphereBounds {
  cx: number;
  cy: number;
  radius: number;
}

const CYCLE_DURATION = 19.0;
const TARGET_COUNT = 4;
const DEG = Math.PI / 180;
const SPIN_DEG_PER_SEC = 360 / 55; // matches NeuralBackground.tsx 55000ms rotationX spin
let allowSecurityShadows = true;

const DEFECT_POOL: DefectSpec[] = [
  { code: "SQLi", label: "SQL Injection", severity: "CRIT" },
  { code: "XSS", label: "Cross-Site Script", severity: "HIGH" },
  { code: "IDOR", label: "Broken Access", severity: "HIGH" },
  { code: "CORS", label: "CORS Leak", severity: "MED" },
  { code: "ENV", label: ".env Exposed", severity: "CRIT" },
  { code: "SSL", label: "TLS Weakness", severity: "MED" },
  { code: "JWT", label: "Auth Bypass", severity: "CRIT" },
  { code: "CSRF", label: "Token Flaw", severity: "HIGH" },
];

// 18 real geographic land coordinates spanning all 6 continents
const WORLD_LAND_TARGETS: LandTarget[] = [
  { id: "IN", lon: 77.4, lat: 23.2 },
  { id: "IN-S", lon: 77.6, lat: 12.9 },
  { id: "AE", lon: 55.3, lat: 25.2 },
  { id: "DE", lon: 10.4, lat: 51.1 },
  { id: "GB", lon: -1.5, lat: 52.4 },
  { id: "ES", lon: -3.7, lat: 40.4 },
  { id: "EG", lon: 31.2, lat: 26.8 },
  { id: "ZA", lon: 24.0, lat: -29.0 },
  { id: "KE", lon: 36.8, lat: -1.3 },
  { id: "SG", lon: 103.8, lat: 1.35 },
  { id: "JP", lon: 138.2, lat: 36.2 },
  { id: "AU", lon: 133.8, lat: -25.3 },
  { id: "UZ", lon: 69.2, lat: 41.3 },
  { id: "US-E", lon: -77.0, lat: 38.9 },
  { id: "US-W", lon: -118.2, lat: 34.0 },
  { id: "CA", lon: -96.0, lat: 52.0 },
  { id: "BR", lon: -47.9, lat: -15.8 },
  { id: "AR", lon: -64.0, lat: -34.0 },
];

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutBack(t: number) {
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function pseudoRand(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function sphericalCosC(lon: number, lat: number, centerLon: number, centerLat: number): number {
  const phi0 = centerLat * DEG;
  const phi = lat * DEG;
  const dLam = (lon - centerLon) * DEG;
  return Math.sin(phi0) * Math.sin(phi) + Math.cos(phi0) * Math.cos(phi) * Math.cos(dLam);
}

function angularDistDeg(a: { lon: number; lat: number }, b: { lon: number; lat: number }): number {
  const cos = Math.max(-1, Math.min(1, sphericalCosC(a.lon, a.lat, b.lon, b.lat)));
  return Math.acos(cos) / DEG;
}

/**
 * Picks 4 distinct real-world land coordinates that remain visible on the front
 * hemisphere of the spinning Earth throughout the cycle, paired with 4 random AlphaG5 defects.
 */
function buildCycleTargets(cycleIndex: number, rotX: number, rotY: number): ActiveTarget[] {
  const defectIndices = DEFECT_POOL.map((_, i) => i);
  for (let i = defectIndices.length - 1; i > 0; i--) {
    const j = Math.floor(pseudoRand(cycleIndex * 31 + i * 17 + 3) * (i + 1));
    [defectIndices[i], defectIndices[j]] = [defectIndices[j], defectIndices[i]];
  }

  const landPool = WORLD_LAND_TARGETS.map((t, i) => ({ ...t, order: pseudoRand(cycleIndex * 53 + i * 19 + 7) }));
  landPool.sort((a, b) => a.order - b.order);

  const centerLonNow = -rotX;
  const centerLatNow = -rotY;
  const centerLonMid = -(rotX + SPIN_DEG_PER_SEC * 5);
  const centerLonAhead = -(rotX + SPIN_DEG_PER_SEC * 10);

  const picked: LandTarget[] = [];

  // Pass 1: Strictly visible now, mid-cycle, and 10s ahead (cosC > 0.26) & well-separated
  for (const cand of landPool) {
    if (picked.length >= TARGET_COUNT) break;
    const c0 = sphericalCosC(cand.lon, cand.lat, centerLonNow, centerLatNow);
    const c1 = sphericalCosC(cand.lon, cand.lat, centerLonMid, centerLatNow);
    const c2 = sphericalCosC(cand.lon, cand.lat, centerLonAhead, centerLatNow);
    if (c0 > 0.26 && c1 > 0.26 && c2 > 0.26) {
      if (picked.every((p) => angularDistDeg(p, cand) >= 22)) {
        picked.push({ id: cand.id, lon: cand.lon, lat: cand.lat });
      }
    }
  }

  // Pass 2: Any visible front-hemisphere land target (cosC > 0.14) with separation >= 18 deg
  if (picked.length < TARGET_COUNT) {
    for (const cand of landPool) {
      if (picked.length >= TARGET_COUNT) break;
      if (picked.some((p) => p.id === cand.id)) continue;
      const c0 = sphericalCosC(cand.lon, cand.lat, centerLonNow, centerLatNow);
      const c1 = sphericalCosC(cand.lon, cand.lat, centerLonMid, centerLatNow);
      if (c0 > 0.14 && c1 > 0.12 && picked.every((p) => angularDistDeg(p, cand) >= 18)) {
        picked.push({ id: cand.id, lon: cand.lon, lat: cand.lat });
      }
    }
  }

  // Pass 3: Guaranteed front-hemisphere geographic fallback offsets relative to viewer center
  const fallbackOffsets = [
    { dLon: -24, dLat: 16 },
    { dLon: 18, dLat: 18 },
    { dLon: -20, dLat: -18 },
    { dLon: 20, dLat: -14 },
  ];
  while (picked.length < TARGET_COUNT) {
    const off = fallbackOffsets[picked.length];
    picked.push({
      id: `PT-${picked.length}`,
      lon: centerLonMid + off.dLon,
      lat: Math.max(-55, Math.min(55, centerLatNow + off.dLat)),
    });
  }

  return picked.map((t, k) => {
    const spec = DEFECT_POOL[defectIndices[k]];
    return {
      id: t.id,
      lon: t.lon,
      lat: t.lat,
      code: spec.code,
      label: spec.label,
      severity: spec.severity,
      seed: cycleIndex * 101 + k * 37 + 9,
    };
  });
}

/**
 * Measures the exact live amCharts orthographic sphere center & radius in viewport pixels.
 */
function measureExactEarthSphere(
  containerEl: HTMLDivElement | null | undefined,
  chart: any,
  fallback: SphereBounds
): SphereBounds {
  if (!containerEl) return fallback;
  const rect = containerEl.getBoundingClientRect();
  if (rect.width <= 20 || rect.height <= 20) return fallback;

  const scaleX = containerEl.offsetWidth > 0 ? rect.width / containerEl.offsetWidth : 1;
  const scaleY = containerEl.offsetHeight > 0 ? rect.height / containerEl.offsetHeight : 1;

  if (chart && typeof chart.convert === "function") {
    try {
      const rawRotX = chart.get("rotationX");
      const rawRotY = chart.get("rotationY");
      const rotX = typeof rawRotX === "number" && Number.isFinite(rawRotX) ? rawRotX : -72;
      const rotY = typeof rawRotY === "number" && Number.isFinite(rawRotY) ? rawRotY : -18;
      const centerLon = -rotX;
      const centerLat = -rotY;

      const cPt = chart.convert({ longitude: centerLon, latitude: centerLat });
      const latA = Math.min(85, centerLat + 45);
      const latB = Math.max(-85, centerLat - 45);
      const pA = chart.convert({ longitude: centerLon, latitude: latA });
      const pB = chart.convert({ longitude: centerLon, latitude: latB });

      if (
        cPt &&
        pA &&
        pB &&
        Number.isFinite(cPt.x) &&
        Number.isFinite(cPt.y) &&
        Number.isFinite(pA.y) &&
        Number.isFinite(pB.y)
      ) {
        const dLatRad = (latA - latB) * DEG;
        const denom = 2 * Math.sin(dLatRad / 2);
        const radius = denom > 0.1 ? (Math.abs(pB.y - pA.y) * scaleY) / denom : Math.min(rect.width, rect.height) * 0.37;
        if (radius > 30 && radius < Math.max(rect.width, rect.height) * 0.9) {
          return {
            cx: rect.left + cPt.x * scaleX,
            cy: rect.top + cPt.y * scaleY,
            radius,
          };
        }
      }
    } catch {
      // Fall through to rect bounds estimate
    }
  }

  return {
    cx: rect.left + rect.width * 0.5,
    cy: rect.top + rect.height * 0.5,
    radius: Math.min(rect.width, rect.height) * 0.37,
  };
}

/** Projects a geographic (lon, lat) directly onto the rotating amCharts Earth globe surface. */
function projectGeoOnEarth(
  lon: number,
  lat: number,
  containerEl: HTMLDivElement | null | undefined,
  chart: any,
  sphere: SphereBounds
): { x: number; y: number; visible: boolean } {
  const rawRotX = chart && typeof chart.get === "function" ? chart.get("rotationX") : -72;
  const rawRotY = chart && typeof chart.get === "function" ? chart.get("rotationY") : -18;
  const rotX = typeof rawRotX === "number" && Number.isFinite(rawRotX) ? rawRotX : -72;
  const rotY = typeof rawRotY === "number" && Number.isFinite(rawRotY) ? rawRotY : -18;
  const cosC = sphericalCosC(lon, lat, -rotX, -rotY);

  if (cosC <= 0.08) {
    return { x: 0, y: 0, visible: false };
  }

  if (chart && containerEl && typeof chart.convert === "function") {
    try {
      const pt = chart.convert({ longitude: lon, latitude: lat });
      if (pt && Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
        const rect = containerEl.getBoundingClientRect();
        const scaleX = containerEl.offsetWidth > 0 ? rect.width / containerEl.offsetWidth : 1;
        const scaleY = containerEl.offsetHeight > 0 ? rect.height / containerEl.offsetHeight : 1;
        return {
          x: rect.left + pt.x * scaleX,
          y: rect.top + pt.y * scaleY,
          visible: true,
        };
      }
    } catch {
      // Fall through to deterministic orthographic math
    }
  }

  const lon0 = -rotX * DEG;
  const lat0 = -rotY * DEG;
  const phi = lat * DEG;
  const lam = lon * DEG;
  const rx = Math.cos(phi) * Math.sin(lam - lon0);
  const ry = Math.cos(lat0) * Math.sin(phi) - Math.sin(lat0) * Math.cos(phi) * Math.cos(lam - lon0);
  return {
    x: sphere.cx + rx * sphere.radius,
    y: sphere.cy - ry * sphere.radius,
    visible: true,
  };
}

/**
 * Draws an intense on-map bomb blast flash, expanding shockwave rings, flying sparks,
 * and persistent smoldering crater strictly ON the Earth's continents.
 */
function drawBombBlastOnMap(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  detonateT: number,
  craterAlpha: number,
  timeSec: number,
  seed: number
) {
  // 1) Persistent smoldering crater + hazard cracks
  if (craterAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = craterAlpha;

    // Outer crimson/fuchsia scorched glow
    const scorchGrad = ctx.createRadialGradient(x, y, r * 0.05, x, y, r * 1.45);
    scorchGrad.addColorStop(0, "rgba(127, 29, 29, 0.72)");
    scorchGrad.addColorStop(0.32, "rgba(220, 38, 38, 0.48)");
    scorchGrad.addColorStop(0.65, "rgba(219, 13, 117, 0.22)");
    scorchGrad.addColorStop(1, "rgba(220, 38, 38, 0)");
    ctx.beginPath();
    ctx.arc(x, y, r * 1.45, 0, Math.PI * 2);
    ctx.fillStyle = scorchGrad;
    ctx.fill();

    // Dark charred epicenter ring
    ctx.beginPath();
    ctx.arc(x, y, r * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(69, 10, 10, 0.65)";
    ctx.fill();

    // Pulsing hazard ripple ring
    const pulse = (timeSec * 1.2 + seed * 0.13) % 1;
    ctx.beginPath();
    ctx.arc(x, y, r * (0.4 + pulse * 1.05), 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(220, 38, 38, ${(1 - pulse) * 0.62})`;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // 4 jagged surface fracture lines radiating across the map
    ctx.strokeStyle = "rgba(153, 27, 27, 0.9)";
    ctx.lineWidth = Math.max(1.2, r * 0.06);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let c = 0; c < 4; c++) {
      const baseAngle = (c * Math.PI) / 2 + pseudoRand(seed + c * 5) * 0.65;
      const len1 = r * (0.45 + pseudoRand(seed + c * 11) * 0.22);
      const len2 = r * (0.85 + pseudoRand(seed + c * 17) * 0.3);
      const midAngle = baseAngle + (pseudoRand(seed + c * 23) - 0.5) * 0.45;
      const endAngle = baseAngle + (pseudoRand(seed + c * 31) - 0.5) * 0.35;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(midAngle) * len1, y + Math.sin(midAngle) * len1);
      ctx.lineTo(x + Math.cos(endAngle) * len2, y + Math.sin(endAngle) * len2);
      ctx.stroke();
    }

    ctx.restore();
  }

  // 2) Active fiery bomb detonation burst (0 -> 1)
  if (detonateT > 0.01 && detonateT < 0.99) {
    const ease = easeOutCubic(detonateT);
    const fade = 1 - detonateT;
    ctx.save();

    // Core hot flash (#FEF08A -> #F97316 -> #DC2626)
    if (detonateT < 0.55) {
      const flashA = Math.sin((detonateT / 0.55) * Math.PI);
      const flashR = r * (0.35 + detonateT * 1.65);
      const fGrad = ctx.createRadialGradient(x, y, 0, x, y, flashR);
      fGrad.addColorStop(0, `rgba(254, 240, 138, ${0.95 * flashA})`);
      fGrad.addColorStop(0.45, `rgba(249, 115, 22, ${0.85 * flashA})`);
      fGrad.addColorStop(0.8, `rgba(220, 38, 38, ${0.48 * flashA})`);
      fGrad.addColorStop(1, "rgba(220, 38, 38, 0)");
      ctx.beginPath();
      ctx.arc(x, y, flashR, 0, Math.PI * 2);
      ctx.fillStyle = fGrad;
      ctx.fill();
    }

    // 2 expanding shockwave rings
    for (let ring = 0; ring < 2; ring++) {
      const rp = Math.max(0, Math.min(1, detonateT * 1.15 - ring * 0.2));
      if (rp <= 0.02 || rp >= 1) continue;
      ctx.beginPath();
      ctx.arc(x, y, r * (0.28 + easeOutCubic(rp) * 1.65), 0, Math.PI * 2);
      ctx.strokeStyle =
        ring === 0
          ? `rgba(249, 115, 22, ${(1 - rp) * 0.9})`
          : `rgba(220, 38, 38, ${(1 - rp) * 0.72})`;
      ctx.lineWidth = Math.max(1.4, (1 - rp) * 4.2);
      ctx.stroke();
    }

    // 8 radial spark streaks flying outward from the epicenter
    ctx.strokeStyle = `rgba(254, 215, 170, ${fade * 0.95})`;
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    for (let s = 0; s < 8; s++) {
      const ang = (s * Math.PI) / 4 + pseudoRand(seed + s * 13) * 0.4;
      const d1 = r * (0.2 + ease * 0.85);
      const d2 = d1 + r * (0.22 + pseudoRand(seed + s * 7) * 0.18) * fade;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(ang) * d1, y + Math.sin(ang) * d1);
      ctx.lineTo(x + Math.cos(ang) * d2, y + Math.sin(ang) * d2);
      ctx.stroke();
    }

    ctx.restore();
  }
}

/**
 * Pure vector Bomb + Bug icon with white halo, burning fuse spark & subtle bug legs.
 * Visually communicates "major bomb on Earth acting as a security bug" with zero emojis.
 */
function drawBombBugIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  alpha: number,
  timeSec: number
) {
  if (alpha <= 0.02 || size <= 1) return;
  const r = size * 0.36;
  const bodyY = cy + size * 0.06;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 6 subtle crimson bug legs around the bomb body
  const traceLegs = () => {
    ctx.beginPath();
    [-0.32, 0.02, 0.34].forEach((ly, i) => {
      const spread = i === 1 ? 1.48 : 1.32;
      const tipY = i === 0 ? ly - 0.34 : i === 2 ? ly + 0.32 : ly;
      ctx.moveTo(cx - r * 0.78, bodyY + r * ly);
      ctx.lineTo(cx - r * spread, bodyY + r * tipY);
      ctx.moveTo(cx + r * 0.78, bodyY + r * ly);
      ctx.lineTo(cx + r * spread, bodyY + r * tipY);
    });
  };

  // White halo behind legs & bomb body
  traceLegs();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.96)";
  ctx.lineWidth = Math.max(3.5, size * 0.14);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, bodyY, r + 2.5, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
  ctx.fill();

  if (allowSecurityShadows) {
    ctx.shadowColor = "rgba(220, 38, 38, 0.36)";
    ctx.shadowBlur = 10;
  }

  // Colored crimson bug legs
  traceLegs();
  ctx.strokeStyle = "#DC2626";
  ctx.lineWidth = Math.max(1.5, size * 0.075);
  ctx.stroke();

  // Metallic dark navy/crimson bomb sphere
  const bGrad = ctx.createRadialGradient(cx - r * 0.32, bodyY - r * 0.32, r * 0.1, cx, bodyY, r);
  bGrad.addColorStop(0, "#475569");
  bGrad.addColorStop(0.38, "#134371");
  bGrad.addColorStop(1, "#0B1F36");
  ctx.beginPath();
  ctx.arc(cx, bodyY, r, 0, Math.PI * 2);
  ctx.fillStyle = bGrad;
  ctx.fill();
  ctx.shadowBlur = 0;

  // Crimson outer rim accent
  ctx.strokeStyle = "#DC2626";
  ctx.lineWidth = Math.max(1.1, size * 0.045);
  ctx.stroke();

  // Metallic crescent specular sheen
  ctx.beginPath();
  ctx.arc(cx, bodyY, r * 0.68, Math.PI * 1.12, Math.PI * 1.48);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
  ctx.lineWidth = Math.max(1.2, size * 0.055);
  ctx.stroke();

  // Pulsing crimson warning core dot on bomb face
  const corePulse = 0.72 + Math.sin(timeSec * 8.5) * 0.28;
  ctx.beginPath();
  ctx.arc(cx, bodyY + r * 0.08, r * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(220, 38, 38, ${corePulse})`;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, bodyY + r * 0.08, r * 0.12, 0, Math.PI * 2);
  ctx.fillStyle = "#FEF08A";
  ctx.fill();

  // Top steel fuse cap
  ctx.fillStyle = "#334155";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(cx - r * 0.28, bodyY - r * 1.16, r * 0.56, r * 0.34, 2);
  ctx.fill();
  ctx.stroke();

  // Curved burning fuse
  const fx = cx + r * 0.56;
  const fy = bodyY - r * 1.42;
  ctx.beginPath();
  ctx.moveTo(cx, bodyY - r * 1.16);
  ctx.quadraticCurveTo(cx + r * 0.12, bodyY - r * 1.56, fx, fy);
  ctx.strokeStyle = "#F59E0B";
  ctx.lineWidth = Math.max(1.6, size * 0.065);
  ctx.stroke();

  // Animated amber-orange spark star at fuse tip
  const sparkR = size * (0.14 + Math.abs(Math.sin(timeSec * 14)) * 0.06);
  ctx.strokeStyle = "#FEF08A";
  ctx.lineWidth = Math.max(1.3, size * 0.05);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4 + timeSec * 4;
    ctx.beginPath();
    ctx.moveTo(fx - Math.cos(a) * sparkR, fy - Math.sin(a) * sparkR);
    ctx.lineTo(fx + Math.cos(a) * sparkR, fy + Math.sin(a) * sparkR);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(fx, fy, sparkR * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = "#F97316";
  ctx.fill();

  ctx.restore();
}

/** Crisp emerald shield with white halo, navy rim accent, and sharp white checkmark. */
function drawShieldCheckIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  alpha: number
) {
  if (alpha <= 0.02 || size <= 1) return;
  const s = size * 0.56;

  const traceShield = () => {
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.9);
    ctx.lineTo(cx + s * 0.72, cy - s * 0.56);
    ctx.lineTo(cx + s * 0.62, cy + s * 0.12);
    ctx.quadraticCurveTo(cx + s * 0.38, cy + s * 0.64, cx, cy + s * 0.92);
    ctx.quadraticCurveTo(cx - s * 0.38, cy + s * 0.64, cx - s * 0.62, cy + s * 0.12);
    ctx.lineTo(cx - s * 0.72, cy - s * 0.56);
    ctx.closePath();
  };

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  traceShield();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.96)";
  ctx.lineWidth = Math.max(4, size * 0.18);
  ctx.stroke();

  if (allowSecurityShadows) {
    ctx.shadowColor = "rgba(16, 185, 129, 0.38)";
    ctx.shadowBlur = 12;
  }

  traceShield();
  ctx.fillStyle = "#10B981";
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#134371";
  ctx.lineWidth = Math.max(1.2, size * 0.055);
  ctx.stroke();

  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = Math.max(1.8, size * 0.12);
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.28, cy + s * 0.04);
  ctx.lineTo(cx - s * 0.06, cy + s * 0.28);
  ctx.lineTo(cx + s * 0.32, cy - s * 0.22);
  ctx.stroke();

  ctx.restore();
}

/** High-craft metallic magnifying scan glass with sweeping scanner beam & crosshair reticle. */
function drawMagnifyingGlass(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  lensR: number,
  alpha: number,
  scanProgress: number,
  lockedOn: boolean,
  timeSec: number
) {
  if (alpha <= 0.02 || lensR <= 4) return;
  const angle = Math.PI * 0.23;

  ctx.save();
  ctx.globalAlpha = alpha;

  const hStart = lensR * 0.98;
  const hLen = lensR * 1.18;
  const hx1 = cx + Math.cos(angle) * hStart;
  const hy1 = cy + Math.sin(angle) * hStart;

  if (allowSecurityShadows) {
    ctx.shadowColor = "rgba(13, 47, 82, 0.28)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
  }

  // Handle shaft
  ctx.save();
  ctx.translate(hx1, hy1);
  ctx.rotate(angle);
  const hW = Math.max(7, lensR * 0.28);
  const hGrad = ctx.createLinearGradient(0, -hW / 2, 0, hW / 2);
  hGrad.addColorStop(0, "#225587");
  hGrad.addColorStop(0.42, "#134371");
  hGrad.addColorStop(1, "#0D2F52");

  ctx.fillStyle = "#DB0D75";
  ctx.beginPath();
  ctx.roundRect(-2, -hW * 0.56, lensR * 0.22, hW * 1.12, 3);
  ctx.fill();

  ctx.fillStyle = hGrad;
  ctx.beginPath();
  ctx.roundRect(lensR * 0.14, -hW * 0.5, hLen - lensR * 0.14, hW, hW * 0.45);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
  ctx.beginPath();
  ctx.roundRect(lensR * 0.22, -hW * 0.3, hLen - lensR * 0.34, hW * 0.18, 2);
  ctx.fill();
  ctx.restore();

  // Lens interior + sweeping beam
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, lensR * 0.92, 0, Math.PI * 2);
  ctx.fillStyle = lockedOn ? "rgba(254, 242, 242, 0.26)" : "rgba(255, 255, 255, 0.22)";
  ctx.fill();
  ctx.clip();

  const beamNorm = (scanProgress * 2.2) % 1;
  const beamY = cy - lensR * 0.88 + beamNorm * lensR * 1.76;
  const beamColor = lockedOn ? "220, 38, 38" : "219, 13, 117";
  const beamGrad = ctx.createLinearGradient(cx, beamY - 12, cx, beamY + 12);
  beamGrad.addColorStop(0, `rgba(${beamColor}, 0)`);
  beamGrad.addColorStop(0.5, `rgba(${beamColor}, 0.45)`);
  beamGrad.addColorStop(1, `rgba(${beamColor}, 0)`);
  ctx.fillStyle = beamGrad;
  ctx.fillRect(cx - lensR, beamY - 12, lensR * 2, 24);
  ctx.strokeStyle = `rgba(${beamColor}, 0.9)`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - lensR, beamY);
  ctx.lineTo(cx + lensR, beamY);
  ctx.stroke();

  // Glass glare arc
  ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
  ctx.lineWidth = Math.max(2, lensR * 0.085);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx, cy, lensR * 0.7, Math.PI * 1.12, Math.PI * 1.46);
  ctx.stroke();

  // Reticle ticks
  ctx.strokeStyle = lockedOn ? "rgba(220, 38, 38, 0.78)" : "rgba(19, 67, 113, 0.45)";
  ctx.lineWidth = 1.2;
  const tIn = lensR * 0.48;
  const tOut = lensR * 0.78;
  [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].forEach((a) => {
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * tIn, cy + Math.sin(a) * tIn);
    ctx.lineTo(cx + Math.cos(a) * tOut, cy + Math.sin(a) * tOut);
    ctx.stroke();
  });

  ctx.restore();

  if (allowSecurityShadows) {
    ctx.shadowColor = "rgba(19, 67, 113, 0.28)";
    ctx.shadowBlur = 12;
  }
  ctx.beginPath();
  ctx.arc(cx, cy, lensR, 0, Math.PI * 2);
  ctx.strokeStyle = "#134371";
  ctx.lineWidth = Math.max(4.5, lensR * 0.14);
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.beginPath();
  ctx.arc(cx, cy, lensR * 0.91, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  const arcStart = timeSec * (lockedOn ? 4.2 : 2.1);
  ctx.beginPath();
  ctx.arc(cx, cy, lensR + 4.5, arcStart, arcStart + (lockedOn ? Math.PI * 1.35 : Math.PI * 0.75));
  ctx.strokeStyle = lockedOn ? "#DC2626" : "#DB0D75";
  ctx.lineWidth = lockedOn ? 2.6 : 1.9;
  ctx.lineCap = "round";
  ctx.stroke();

  ctx.restore();
}

/**
 * Full-Earth 3D translucent energy shield dome enveloping 100% of the globe,
 * rising smoothly from south pole to north pole with curved lat/lon force-field mesh.
 */
function drawFullEarthShieldDome(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  shieldProgress: number,
  timeSec: number,
  alpha: number,
  isDesktop: boolean
) {
  if (shieldProgress <= 0.01 || alpha <= 0.02) return;
  const shieldR = radius * 1.03;
  const shieldRise = easeOutCubic(Math.max(0, Math.min(1, shieldProgress)));
  const waveY = cy + shieldR * 1.04 - shieldRise * shieldR * 2.08;

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1) Outer emerald-ice protective aura glow
  const outerGrad = ctx.createRadialGradient(cx, cy, shieldR * 0.85, cx, cy, shieldR * 1.19);
  outerGrad.addColorStop(0, "rgba(16, 185, 129, 0.16)");
  outerGrad.addColorStop(0.55, "rgba(16, 185, 129, 0.10)");
  outerGrad.addColorStop(1, "rgba(19, 67, 113, 0)");
  ctx.beginPath();
  ctx.arc(cx, cy, shieldR * 1.19, 0, Math.PI * 2);
  ctx.fillStyle = outerGrad;
  ctx.fill();

  // 2) Full-globe rising shield dome clipped to Earth circle + rising south->north mask
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, shieldR, 0, Math.PI * 2);
  ctx.clip();

  ctx.beginPath();
  ctx.rect(cx - shieldR - 4, waveY, shieldR * 2 + 8, shieldR * 2.2);
  ctx.clip();

  // Glassy 3D translucent energy dome gradient across ENTIRE Earth
  const domeGrad = ctx.createRadialGradient(
    cx - shieldR * 0.28,
    cy - shieldR * 0.28,
    shieldR * 0.06,
    cx,
    cy,
    shieldR
  );
  domeGrad.addColorStop(0, "rgba(255, 255, 255, 0.22)");
  domeGrad.addColorStop(0.45, "rgba(16, 185, 129, 0.18)");
  domeGrad.addColorStop(0.82, "rgba(16, 185, 129, 0.30)");
  domeGrad.addColorStop(1, "rgba(16, 185, 129, 0.48)");
  ctx.fillStyle = domeGrad;
  ctx.fillRect(cx - shieldR, cy - shieldR, shieldR * 2, shieldR * 2);

  // 5 curved latitude shield bands spanning the whole sphere
  const latFracs = [-0.62, -0.32, 0, 0.32, 0.62];
  ctx.strokeStyle = "rgba(16, 185, 129, 0.38)";
  ctx.lineWidth = isDesktop ? 1.35 : 1.0;
  latFracs.forEach((f) => {
    const ly = cy + f * shieldR;
    const rx = Math.sqrt(Math.max(0, 1 - f * f)) * shieldR;
    const ry = rx * 0.2;
    ctx.beginPath();
    ctx.ellipse(cx, ly, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 6 rotating elliptical longitude shield arcs
  const lonCount = 6;
  const spin = timeSec * 0.28;
  for (let i = 0; i < lonCount; i++) {
    const ang = spin + (i * Math.PI) / lonCount;
    const rx = Math.max(2, shieldR * Math.abs(Math.sin(ang)));
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, shieldR, 0, 0, Math.PI * 2);
    ctx.strokeStyle = i % 2 === 0 ? "rgba(16, 185, 129, 0.42)" : "rgba(19, 67, 113, 0.26)";
    ctx.lineWidth = isDesktop ? 1.3 : 0.95;
    ctx.stroke();
  }

  // Glowing force-field intersection nodes across the curved grid
  const nodePulse = 0.65 + Math.sin(timeSec * 4.5) * 0.35;
  ctx.fillStyle = `rgba(236, 253, 245, ${0.85 * nodePulse})`;
  for (let i = 0; i < lonCount; i++) {
    const ang = spin + (i * Math.PI) / lonCount;
    const sinA = Math.sin(ang);
    const cosA = Math.cos(ang);
    if (cosA < -0.1) continue; // front-side emphasis
    [-0.32, 0, 0.32].forEach((f) => {
      const rLat = Math.sqrt(Math.max(0, 1 - f * f)) * shieldR;
      const nx = cx + rLat * sinA;
      const ny = cy + f * shieldR;
      ctx.beginPath();
      ctx.arc(nx, ny, isDesktop ? 2.4 : 1.7, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Rising energy wavefront line while enveloping Earth
  if (shieldRise < 0.99) {
    ctx.beginPath();
    ctx.moveTo(cx - shieldR, waveY);
    ctx.lineTo(cx + shieldR, waveY);
    ctx.strokeStyle = "#A7F3D0";
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  ctx.restore(); // end rising shield dome clip

  // 3) Armored full-perimeter barrier ring + rotating dashed Navy orbital ring
  ctx.beginPath();
  ctx.arc(cx, cy, shieldR, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(16, 185, 129, ${0.82 * shieldRise})`;
  ctx.lineWidth = isDesktop ? 2.8 : 2.0;
  ctx.stroke();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(timeSec * 0.38);
  ctx.beginPath();
  ctx.arc(0, 0, shieldR + (isDesktop ? 10 : 7), 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(19, 67, 113, ${0.46 * shieldRise})`;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([12, 10]);
  ctx.stroke();
  ctx.restore();

  // 4 cardinal shield lock brackets
  const bIn = shieldR - 2;
  const bOut = shieldR + (isDesktop ? 15 : 10);
  ctx.strokeStyle = `rgba(16, 185, 129, ${0.9 * shieldRise})`;
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].forEach((a) => {
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * bIn, cy + Math.sin(a) * bIn);
    ctx.lineTo(cx + Math.cos(a) * bOut, cy + Math.sin(a) * bOut);
    ctx.stroke();
  });

  // 4) Semi-translucent centered GrowHaz Shield Check crest on top of the fully shielded Earth
  if (shieldProgress > 0.35) {
    const crestT = Math.min(1, (shieldProgress - 0.35) / 0.65);
    const crestPulse = (1 + Math.sin(timeSec * 3.6) * 0.04) * easeOutBack(crestT);
    drawShieldCheckIcon(
      ctx,
      cx,
      cy,
      (isDesktop ? 76 : 48) * crestPulse,
      alpha * 0.88 * crestT
    );
  }

  ctx.restore();
}

/** Clean status pill positioned above Earth's north rim showing the live scan narrative phase. */
function drawStatusPill(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  dotColor: string,
  text: string,
  alpha: number,
  isDesktop: boolean,
  timeSec: number,
  viewportW: number
) {
  if (alpha <= 0.02) return;
  const fSize = isDesktop ? 11 : 9;
  const padX = isDesktop ? 13 : 10;
  const pillH = isDesktop ? 26 : 21;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `800 ${fSize}px Inter, system-ui, sans-serif`;
  const textW = ctx.measureText(text).width;
  const pillW = textW + padX * 2 + 12;
  const clampedCx = Math.max(pillW * 0.5 + 10, Math.min(viewportW - pillW * 0.5 - 10, cx));
  const rx = clampedCx - pillW * 0.5;
  const ry = Math.max(isDesktop ? 76 : 64, topY - pillH * 0.5);

  if (allowSecurityShadows) {
    ctx.shadowColor = "rgba(19, 67, 113, 0.14)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 3;
  }

  ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
  ctx.strokeStyle = "#134371";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(rx, ry, pillW, pillH, 999);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.stroke();

  const dotPulse = 0.65 + Math.sin(timeSec * 6.5) * 0.35;
  ctx.beginPath();
  ctx.arc(rx + padX, ry + pillH * 0.5, isDesktop ? 3.8 : 3.0, 0, Math.PI * 2);
  ctx.fillStyle = dotColor;
  ctx.globalAlpha = alpha * dotPulse;
  ctx.fill();

  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#134371";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, rx + padX + 10, ry + pillH * 0.5 + 0.5);
  ctx.restore();
}

/** Compact defect callout pill beside each detected bug (`SQLi · CRIT` -> `SQLi · FIXED`). */
function drawDefectCallout(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  code: string,
  status: string,
  fixed: boolean,
  alpha: number,
  uiScale: number,
  minX: number,
  maxX: number
) {
  if (alpha <= 0.02) return;
  const label = `${code} · ${status}`;
  const fSize = Math.max(8, 9.5 * uiScale);
  const padX = Math.round(fSize * 0.75);
  const pillH = Math.round(fSize * 1.9);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `800 ${fSize}px Inter, system-ui, sans-serif`;
  const textW = ctx.measureText(label).width;
  const pillW = textW + padX * 2;

  let bx = x - pillW * 0.5;
  if (bx < minX) bx = minX;
  if (bx + pillW > maxX) bx = maxX - pillW;
  const by = y - pillH * 0.5;

  if (allowSecurityShadows) {
    ctx.shadowColor = "rgba(19, 67, 113, 0.14)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
  }

  ctx.fillStyle = fixed ? "#ECFDF5" : "#FEF2F2";
  ctx.strokeStyle = fixed ? "#10B981" : "#DC2626";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.roundRect(bx, by, pillW, pillH, 999);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.stroke();

  ctx.fillStyle = fixed ? "#065F46" : "#991B1B";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, bx + pillW * 0.5, by + pillH * 0.5 + 0.5);
  ctx.restore();
}

/**
 * Animated On-Globe Security Scanner story mounted inside NeuralBackground on /security-tools:
 *  - Stage 1 (0.0-3.4s): Random bomb blasts detonate strictly ON real Earth continents (clipped & rotating with Earth)
 *  - Stage 2 (3.4-6.0s): Full-Earth radar scan sweeps across the entire globe as the magnifying glass enters
 *  - Stage 3 (6.0-11.4s): Magnifying glass locks onto each rotating bomb-bug crater & flags its vulnerability
 *  - Stage 4 (11.4-14.8s): Every bomb-bug is defused & patched into an emerald shield-check
 *  - Stage 5 (14.8-19.0s): Full translucent 3D protective Shield Dome covers the ENTIRE Earth globe
 */
export function GlobeToSecurityMorph({
  active,
  globeContainerRef,
  globeChartRef,
}: GlobeToSecurityMorphProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRef = useRef(active);
  const containerPropRef = useRef(globeContainerRef);
  const chartPropRef = useRef(globeChartRef);
  const fadeRef = useRef(active ? 1 : 0);
  const storyClockRef = useRef(0);
  const cycleIndexRef = useRef(0);
  const targetsRef = useRef<ActiveTarget[]>(buildCycleTargets(0, -72, -18));
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    containerPropRef.current = globeContainerRef;
  }, [globeContainerRef]);

  useEffect(() => {
    chartPropRef.current = globeChartRef;
  }, [globeChartRef]);

  useEffect(() => {
    activeRef.current = active;
    if (active) {
      storyClockRef.current = 0;
      cycleIndexRef.current += 1;
      const chart = chartPropRef.current?.current;
      const rotX = chart && typeof chart.get === "function" ? chart.get("rotationX") : -72;
      const rotY = chart && typeof chart.get === "function" ? chart.get("rotationY") : -18;
      targetsRef.current = buildCycleTargets(
        cycleIndexRef.current,
        typeof rotX === "number" && Number.isFinite(rotX) ? rotX : -72,
        typeof rotY === "number" && Number.isFinite(rotY) ? rotY : -18
      );
      wakeRef.current?.();
    }
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    allowSecurityShadows = width >= 1024;
    let dpr = Math.min(window.devicePixelRatio || 1, width >= 1024 ? 2 : 1.25);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      allowSecurityShadows = width >= 1024;
      dpr = Math.min(window.devicePixelRatio || 1, width >= 1024 ? 2 : 1.25);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (width < 1024 && now - lastTime < 30 && activeRef.current) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const fadeTarget = activeRef.current ? 1 : 0;
      if (reducedMotion) {
        fadeRef.current = fadeTarget;
      } else {
        fadeRef.current += (fadeTarget - fadeRef.current) * Math.min(1, dt * 6);
        if (Math.abs(fadeTarget - fadeRef.current) < 0.004) {
          fadeRef.current = fadeTarget;
        }
      }

      ctx.clearRect(0, 0, width, height);

      const masterFade = fadeRef.current;
      if (masterFade <= 0.01 && !activeRef.current) {
        rafId = 0;
        return;
      }

      const containerEl = containerPropRef.current?.current;
      const chart = chartPropRef.current?.current;

      if (activeRef.current && !reducedMotion) {
        const nextClock = storyClockRef.current + dt;
        if (nextClock >= CYCLE_DURATION) {
          storyClockRef.current = nextClock % CYCLE_DURATION;
          cycleIndexRef.current += 1;
          const rotX = chart && typeof chart.get === "function" ? chart.get("rotationX") : -72;
          const rotY = chart && typeof chart.get === "function" ? chart.get("rotationY") : -18;
          targetsRef.current = buildCycleTargets(
            cycleIndexRef.current,
            typeof rotX === "number" && Number.isFinite(rotX) ? rotX : -72,
            typeof rotY === "number" && Number.isFinite(rotY) ? rotY : -18
          );
        } else {
          storyClockRef.current = nextClock;
        }
      }

      const t = reducedMotion ? 16.4 : storyClockRef.current;
      const isDesktop = width >= 1024;
      const slot = isDesktop ? null : readMobileHeroSlot(width, height);
      const scrollSoften = isDesktop
        ? 1 - Math.max(0, Math.min(1, (window.scrollY - 80) / 300)) * 0.75
        : slot
        ? 0.2 + slot.visibleRatio * 0.8
        : 0.2;

      const cycleFade = t > 18.35 ? Math.max(0, (CYCLE_DURATION - t) / 0.65) : 1;
      const globalAlpha = masterFade * scrollSoften * cycleFade;
      if (globalAlpha <= 0.01) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      // Measure the exact live amCharts Earth sphere bounds
      const fallbackBounds: SphereBounds = {
        cx: isDesktop ? width - 416 : slot ? slot.cx : width * 0.5,
        cy: isDesktop ? height * 0.5 : slot ? slot.cy : height * 0.52,
        radius: isDesktop ? 242 : Math.min(width * 0.3, 118),
      };
      const sphere = measureExactEarthSphere(containerEl, chart, fallbackBounds);
      const { cx, cy, radius } = sphere;

      const timeSec = now * 0.001;
      const uiScale = isDesktop ? 1 : Math.max(0.68, Math.min(0.84, width / 460));
      const minCalloutX = isDesktop ? width * 0.46 : 8;
      const maxCalloutX = isDesktop ? width - 10 : width - 8;

      const targets = targetsRef.current;
      const projectedTargets = targets.map((tg) => ({
        ...tg,
        ...projectGeoOnEarth(tg.lon, tg.lat, containerEl, chart, sphere),
      }));

      // Per-target narrative progress
      let bugsFound = 0;
      let bugsFixed = 0;
      const targetStates = projectedTargets.map((_, i) => {
        const blastStart = i * 0.65;
        const detonateT = Math.max(0, Math.min(1, (t - blastStart) / 0.85));
        const craterIn = Math.max(0, Math.min(1, (t - (blastStart + 0.12)) / 0.4));

        const scanStart = 6.0 + i * 1.35;
        const found = t >= scanStart + 0.58;
        if (found) bugsFound += 1;

        const patchStart = 11.6 + i * 0.65;
        const patchT = Math.max(0, Math.min(1, (t - patchStart) / 0.7));
        if (patchT >= 0.85) bugsFixed += 1;

        const patchEase = easeInOutCubic(patchT);
        const craterAlpha = craterIn * (1 - patchEase);
        return { blastStart, detonateT, craterIn, found, scanStart, patchStart, patchT, patchEase, craterAlpha };
      });

      // ------------------------------------------------------------------
      // CLIPPED INSIDE THE EARTH GLOBE: Bomb Blasts, Craters & Full-Earth Scan Sweep
      // ------------------------------------------------------------------
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      // Stage 1-4: On-continent bomb blasts, scorched craters & emerald healing rings
      projectedTargets.forEach((pt, i) => {
        if (!pt.visible) return;
        const st = targetStates[i];
        if (t < st.blastStart) return;

        drawBombBlastOnMap(
          ctx,
          pt.x,
          pt.y,
          radius * 0.21,
          st.detonateT,
          globalAlpha * st.craterAlpha,
          timeSec,
          pt.seed
        );

        // Emerald neutralization ring during defuse/fix
        if (st.patchT > 0.02 && st.patchT < 0.98) {
          const ringR = radius * (0.08 + st.patchEase * 0.34);
          ctx.save();
          ctx.globalAlpha = globalAlpha * (1 - st.patchT) * 0.9;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, ringR, 0, Math.PI * 2);
          ctx.strokeStyle = "#10B981";
          ctx.lineWidth = 2.6;
          ctx.stroke();
          ctx.restore();
        }
      });

      // Stage 2 (3.4 -> 6.0s): Full-Earth glowing fuchsia-navy radar scan wave sweeping left -> right
      if (t >= 3.4 && t < 6.0) {
        const sp = (t - 3.4) / 2.6;
        const sweepX = cx - radius + sp * radius * 2.15;
        const bandW = radius * 0.42;

        // Subtle scanline grid illumination behind sweep edge
        const gridGrad = ctx.createLinearGradient(sweepX - bandW, cy, sweepX + 10, cy);
        gridGrad.addColorStop(0, "rgba(219, 13, 117, 0)");
        gridGrad.addColorStop(0.7, `rgba(219, 13, 117, ${0.22 * globalAlpha})`);
        gridGrad.addColorStop(1, `rgba(19, 67, 113, ${0.34 * globalAlpha})`);
        ctx.fillStyle = gridGrad;
        ctx.fillRect(sweepX - bandW, cy - radius, bandW + 10, radius * 2);

        // Crisp glowing vertical radar leading edge
        ctx.strokeStyle = `rgba(219, 13, 117, ${0.9 * globalAlpha})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(sweepX, cy - radius);
        ctx.lineTo(sweepX, cy + radius);
        ctx.stroke();

        // Subtle horizontal scanlines inside the illuminated band
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.26 * globalAlpha})`;
        ctx.lineWidth = 1;
        for (let ly = cy - radius + 12; ly < cy + radius; ly += 16) {
          ctx.beginPath();
          ctx.moveTo(Math.max(cx - radius, sweepX - bandW * 0.8), ly);
          ctx.lineTo(sweepX, ly);
          ctx.stroke();
        }
      }

      ctx.restore(); // end Earth sphere clip

      // ------------------------------------------------------------------
      // ON-SURFACE UNCLIPPED ICONS & CALLOUTS (kept sharp near limb)
      // ------------------------------------------------------------------
      projectedTargets.forEach((pt, i) => {
        if (!pt.visible) return;
        const st = targetStates[i];
        const iconSize = (isDesktop ? 34 : 23) * uiScale;

        // Bomb-Bug icon revealed when magnifying glass locks on -> morphs into emerald Shield Check
        if (st.found && st.patchT < 0.99) {
          const pop = easeOutBack(Math.min(1, (t - (st.scanStart + 0.58)) / 0.25));
          drawBombBugIcon(
            ctx,
            pt.x,
            pt.y,
            iconSize * pop,
            globalAlpha * (1 - st.patchEase),
            timeSec
          );
        }

        if (st.patchT > 0.15) {
          const shieldPop = easeOutBack(Math.min(1, (st.patchT - 0.15) / 0.85));
          drawShieldCheckIcon(
            ctx,
            pt.x,
            pt.y,
            iconSize * 0.96 * shieldPop,
            globalAlpha * Math.min(1, (st.patchT - 0.15) / 0.55)
          );
        }

        // Defect callout pill (`SQLi · CRIT` -> `SQLi · FIXED`)
        if (st.found) {
          const calloutAlpha =
            globalAlpha *
            Math.min(1, (t - (st.scanStart + 0.62)) / 0.22) *
            (t >= 14.9 ? Math.max(0, 1 - (t - 14.9) / 0.45) : 1);
          const isFixed = st.patchT >= 0.55;
          drawDefectCallout(
            ctx,
            pt.x,
            pt.y - (isDesktop ? 30 : 22) * uiScale,
            pt.code,
            isFixed ? "FIXED" : pt.severity,
            isFixed,
            calloutAlpha,
            uiScale,
            minCalloutX,
            maxCalloutX
          );
        }
      });

      // Stage 2 & 3 (3.8 -> 12.0s): Magnifying Scan Glass sweeping & locking onto rotating bomb-bugs
      if (t >= 3.8 && t < 12.0) {
        const lensR = (isDesktop ? 48 : 30) * uiScale;
        const entryX = cx + radius * 1.12;
        const entryY = cy + radius * 0.92;

        const safePt = (idx: number) =>
          projectedTargets[idx]?.visible
            ? { x: projectedTargets[idx].x, y: projectedTargets[idx].y }
            : { x: cx, y: cy };

        let mx = entryX;
        let my = entryY;
        let mAlpha = globalAlpha;
        let lockedOn = false;
        let scanProgress = 0;

        if (t < 6.0) {
          // Enter smoothly and sweep across Earth during full-Earth scan
          const sp = (t - 3.8) / 2.2;
          mx = cx - radius * 0.58 + sp * radius * 1.16;
          my = cy + Math.sin(sp * Math.PI * 2) * radius * 0.34;
          mAlpha = globalAlpha * Math.min(1, (t - 3.8) / 0.35);
          scanProgress = sp;
        } else if (t < 11.4) {
          // Lock sequentially onto each rotating bomb-bug crater (1.35s per target)
          const segFloat = (t - 6.0) / 1.35;
          const idx = Math.min(TARGET_COUNT - 1, Math.floor(segFloat));
          const localT = (t - 6.0 - idx * 1.35) / 1.35;
          const fromPt =
            idx === 0
              ? { x: cx + radius * 0.58, y: cy }
              : safePt(idx - 1);
          const toPt = safePt(idx);

          if (localT < 0.4) {
            const moveT = easeInOutCubic(localT / 0.4);
            mx = fromPt.x + (toPt.x - fromPt.x) * moveT;
            my = fromPt.y + (toPt.y - fromPt.y) * moveT;
            scanProgress = localT;
          } else {
            mx = toPt.x + Math.sin(timeSec * 5.2) * 2.4;
            my = toPt.y + Math.cos(timeSec * 4.4) * 2.0;
            lockedOn = true;
            scanProgress = (localT - 0.4) / 0.6;
          }
        } else {
          // Glide cleanly out (11.4 -> 12.0s)
          const outT = easeInOutCubic((t - 11.4) / 0.6);
          const lastPt = safePt(TARGET_COUNT - 1);
          mx = lastPt.x + (entryX - lastPt.x) * outT;
          my = lastPt.y + (entryY - lastPt.y) * outT;
          mAlpha = globalAlpha * (1 - outT);
        }

        drawMagnifyingGlass(ctx, mx, my, lensR, mAlpha, scanProgress, lockedOn, timeSec);
      }

      // Stage 5 (14.8 -> 19.0s): Full Protective 3D Shield Dome Covering the ENTIRE Earth
      if (t >= 14.8) {
        const shieldProgress = Math.max(0, Math.min(1, (t - 14.8) / 0.9));
        drawFullEarthShieldDome(ctx, cx, cy, radius, shieldProgress, timeSec, globalAlpha, isDesktop);
      }

      // Live narrative status pill above Earth's north rim
      let statusText = "ATTACKS STRIKING GLOBAL INFRASTRUCTURE";
      let statusDot = "#DC2626";
      if (t >= 3.4 && t < 6.0) {
        statusText = "SCANNING ENTIRE INFRASTRUCTURE...";
        statusDot = "#DB0D75";
      } else if (t >= 6.0 && t < 11.4) {
        statusText = `CRITICAL BUGS FOUND · ${bugsFound}/${TARGET_COUNT} THREATS`;
        statusDot = "#DC2626";
      } else if (t >= 11.4 && t < 14.8) {
        statusText = `DEFUSING & PATCHING · ${bugsFixed}/${TARGET_COUNT} FIXED`;
        statusDot = "#10B981";
      } else if (t >= 14.8) {
        statusText = "FULL SHIELD ACTIVE · INFRASTRUCTURE SECURED";
        statusDot = "#10B981";
      }

      drawStatusPill(
        ctx,
        cx,
        cy - radius - (isDesktop ? 24 : 18),
        statusDot,
        statusText,
        globalAlpha,
        isDesktop,
        timeSec,
        width
      );

      rafId = requestAnimationFrame(tick);
    };

    wakeRef.current = () => {
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    if (activeRef.current) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      wakeRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    />
  );
}
