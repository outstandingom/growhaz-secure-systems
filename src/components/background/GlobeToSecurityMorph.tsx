import type React from "react";
import { useEffect, useRef } from "react";
import { readMobileHeroSlot } from "@/lib/mobileHeroSlot";

interface GlobeToSecurityMorphProps {
  active: boolean;
  globeContainerRef?: React.RefObject<HTMLDivElement | null>;
}

interface DefectSpec {
  code: string;
  label: string;
  severity: "CRIT" | "HIGH" | "MED";
}

interface ActiveDefect {
  code: string;
  label: string;
  severity: "CRIT" | "HIGH" | "MED";
  nx: number;
  ny: number;
  seed: number;
}

const CYCLE_DURATION = 18.0;
const DEFECT_COUNT = 4;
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

// 6 well-separated front-hemisphere normalized slots inside Earth (sqrt(nx^2 + ny^2) <= 0.62)
const SURFACE_SLOTS: { nx: number; ny: number }[] = [
  { nx: -0.34, ny: -0.30 },
  { nx: 0.30, ny: -0.28 },
  { nx: -0.40, ny: 0.14 },
  { nx: 0.34, ny: 0.16 },
  { nx: -0.06, ny: -0.06 },
  { nx: 0.04, ny: 0.40 },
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

function clampToSphere(nx: number, ny: number, maxR = 0.62): { nx: number; ny: number } {
  const len = Math.hypot(nx, ny);
  if (len <= maxR || len === 0) return { nx, ny };
  return { nx: (nx / len) * maxR, ny: (ny / len) * maxR };
}

function pseudoRand(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Picks 4 distinct defects & 4 distinct well-separated surface locations per cycle
 * with subtle deterministic jitter so every loop surfaces fresh random bugs.
 */
function buildCycleDefects(cycleIndex: number): ActiveDefect[] {
  const defectIndices = DEFECT_POOL.map((_, i) => i);
  const slotIndices = SURFACE_SLOTS.map((_, i) => i);

  // Deterministic Fisher-Yates shuffle keyed by cycleIndex
  for (let i = defectIndices.length - 1; i > 0; i--) {
    const j = Math.floor(pseudoRand(cycleIndex * 31 + i * 17 + 3) * (i + 1));
    [defectIndices[i], defectIndices[j]] = [defectIndices[j], defectIndices[i]];
  }
  for (let i = slotIndices.length - 1; i > 0; i--) {
    const j = Math.floor(pseudoRand(cycleIndex * 43 + i * 23 + 11) * (i + 1));
    [slotIndices[i], slotIndices[j]] = [slotIndices[j], slotIndices[i]];
  }

  const chosen: ActiveDefect[] = [];
  for (let k = 0; k < DEFECT_COUNT; k++) {
    const spec = DEFECT_POOL[defectIndices[k]];
    const slot = SURFACE_SLOTS[slotIndices[k]];
    const jx = (pseudoRand(cycleIndex * 19 + k * 7 + 1) - 0.5) * 0.1;
    const jy = (pseudoRand(cycleIndex * 29 + k * 13 + 5) - 0.5) * 0.1;
    const clamped = clampToSphere(slot.nx + jx, slot.ny + jy, 0.62);
    chosen.push({
      code: spec.code,
      label: spec.label,
      severity: spec.severity,
      nx: clamped.nx,
      ny: clamped.ny,
      seed: cycleIndex * 101 + k * 37 + 9,
    });
  }
  return chosen;
}

/** Draws a spreading crimson/fuchsia damage patch with fracture cracks & glitch bars. */
function drawDamagePatch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  damageAlpha: number,
  timeSec: number,
  seed: number
) {
  if (damageAlpha <= 0.02 || r <= 1) return;

  ctx.save();
  ctx.globalAlpha = damageAlpha;

  // Radial corrosion blotch
  const grad = ctx.createRadialGradient(x, y, r * 0.08, x, y, r * 1.45);
  grad.addColorStop(0, "rgba(220, 38, 38, 0.52)");
  grad.addColorStop(0.45, "rgba(219, 13, 117, 0.28)");
  grad.addColorStop(1, "rgba(220, 38, 38, 0)");
  ctx.beginPath();
  ctx.arc(x, y, r * 1.45, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Pulsing warning ripple ring
  const pulse = (timeSec * 1.15 + seed * 0.13) % 1;
  ctx.beginPath();
  ctx.arc(x, y, r * (0.45 + pulse * 1.05), 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(220, 38, 38, ${(1 - pulse) * 0.58})`;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // 4 jagged radiating fracture crack polylines
  ctx.strokeStyle = "rgba(185, 28, 28, 0.88)";
  ctx.lineWidth = Math.max(1.2, r * 0.06);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let c = 0; c < 4; c++) {
    const baseAngle = (c * Math.PI) / 2 + pseudoRand(seed + c * 5) * 0.65;
    const len1 = r * (0.42 + pseudoRand(seed + c * 11) * 0.22);
    const len2 = r * (0.82 + pseudoRand(seed + c * 17) * 0.26);
    const midAngle = baseAngle + (pseudoRand(seed + c * 23) - 0.5) * 0.48;
    const endAngle = baseAngle + (pseudoRand(seed + c * 31) - 0.5) * 0.36;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(midAngle) * len1, y + Math.sin(midAngle) * len1);
    ctx.lineTo(x + Math.cos(endAngle) * len2, y + Math.sin(endAngle) * len2);
    ctx.stroke();
  }

  // Small horizontal glitch bars flickering subtly
  const glitchFlicker = Math.sin(timeSec * 11 + seed) > 0.3 ? 1 : 0.45;
  ctx.fillStyle = `rgba(220, 38, 38, ${0.58 * glitchFlicker})`;
  ctx.fillRect(x - r * 0.68, y - r * 0.16, r * 0.42, 2);
  ctx.fillStyle = `rgba(219, 13, 117, ${0.52 * glitchFlicker})`;
  ctx.fillRect(x + r * 0.22, y + r * 0.22, r * 0.46, 2);

  ctx.restore();
}

/** Pure vector crimson bug icon with white halo — zero emojis. */
function drawBugIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  alpha: number
) {
  if (alpha <= 0.02 || size <= 1) return;
  const s = size * 0.55;
  const lw = Math.max(1.5, size * 0.095);

  const traceBug = () => {
    ctx.beginPath();
    // 6 angled legs
    [-0.22, 0.08, 0.38].forEach((ly, i) => {
      const spread = i === 1 ? 0.92 : 0.78;
      const tipY = i === 0 ? ly - 0.22 : i === 2 ? ly + 0.26 : ly;
      ctx.moveTo(cx - s * 0.34, cy + s * ly);
      ctx.lineTo(cx - s * spread, cy + s * tipY);
      ctx.moveTo(cx + s * 0.34, cy + s * ly);
      ctx.lineTo(cx + s * spread, cy + s * tipY);
    });
    // 2 antennae
    ctx.moveTo(cx - s * 0.18, cy - s * 0.54);
    ctx.lineTo(cx - s * 0.44, cy - s * 0.84);
    ctx.moveTo(cx + s * 0.18, cy - s * 0.54);
    ctx.lineTo(cx + s * 0.44, cy - s * 0.84);
  };

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // White halo behind legs & antennae
  traceBug();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.96)";
  ctx.lineWidth = lw + 3;
  ctx.stroke();

  // White halo behind head & body
  ctx.beginPath();
  ctx.arc(cx, cy - s * 0.42, s * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.14, s * 0.46, s * 0.54, 0, 0, Math.PI * 2);
  ctx.fill();

  if (allowSecurityShadows) {
    ctx.shadowColor = "rgba(220, 38, 38, 0.35)";
    ctx.shadowBlur = 8;
  }

  // Colored legs & antennae
  traceBug();
  ctx.strokeStyle = "#DC2626";
  ctx.lineWidth = lw;
  ctx.stroke();

  // Head
  ctx.beginPath();
  ctx.arc(cx, cy - s * 0.42, s * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = "#991B1B";
  ctx.fill();

  // Body
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.14, s * 0.38, s * 0.46, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#DC2626";
  ctx.fill();

  ctx.shadowBlur = 0;

  // Segmented shell center seam + stripe
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.lineWidth = Math.max(1, size * 0.055);
  ctx.beginPath();
  ctx.moveTo(cx, cy - s * 0.22);
  ctx.lineTo(cx, cy + s * 0.54);
  ctx.moveTo(cx - s * 0.28, cy + s * 0.12);
  ctx.lineTo(cx + s * 0.28, cy + s * 0.12);
  ctx.stroke();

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

  // White halo
  traceShield();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.96)";
  ctx.lineWidth = Math.max(4, size * 0.18);
  ctx.stroke();

  if (allowSecurityShadows) {
    ctx.shadowColor = "rgba(16, 185, 129, 0.35)";
    ctx.shadowBlur = 10;
  }

  // Emerald fill with subtle navy rim
  traceShield();
  ctx.fillStyle = "#10B981";
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#134371";
  ctx.lineWidth = Math.max(1.2, size * 0.055);
  ctx.stroke();

  // Crisp white checkmark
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
  const angle = Math.PI * 0.23; // ~42 deg down-right handle

  ctx.save();
  ctx.globalAlpha = alpha;

  // Handle extending down-right from outer rim
  const hStart = lensR * 0.98;
  const hLen = lensR * 1.18;
  const hx1 = cx + Math.cos(angle) * hStart;
  const hy1 = cy + Math.sin(angle) * hStart;
  const hx2 = cx + Math.cos(angle) * (hStart + hLen);
  const hy2 = cy + Math.sin(angle) * (hStart + hLen);

  // Soft elevation shadow under lens & handle
  if (allowSecurityShadows) {
    ctx.shadowColor = "rgba(13, 47, 82, 0.28)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
  }

  // Handle shaft (deep navy metallic gradient)
  ctx.save();
  ctx.translate(hx1, hy1);
  ctx.rotate(angle);
  const hW = Math.max(7, lensR * 0.28);
  const hGrad = ctx.createLinearGradient(0, -hW / 2, 0, hW / 2);
  hGrad.addColorStop(0, "#225587");
  hGrad.addColorStop(0.42, "#134371");
  hGrad.addColorStop(1, "#0D2F52");

  // Collar band connecting rim to handle
  ctx.fillStyle = "#DB0D75";
  ctx.beginPath();
  ctx.roundRect(-2, -hW * 0.56, lensR * 0.22, hW * 1.12, 3);
  ctx.fill();

  // Main grip
  ctx.fillStyle = hGrad;
  ctx.beginPath();
  ctx.roundRect(lensR * 0.14, -hW * 0.5, hLen - lensR * 0.14, hW, hW * 0.45);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // White specular highlight strip along handle
  ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
  ctx.beginPath();
  ctx.roundRect(lensR * 0.22, -hW * 0.3, hLen - lensR * 0.34, hW * 0.18, 2);
  ctx.fill();
  ctx.restore();

  // Frosted lens interior + clipped sweeping scan beam
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, lensR * 0.92, 0, Math.PI * 2);
  ctx.fillStyle = lockedOn ? "rgba(254, 242, 242, 0.26)" : "rgba(255, 255, 255, 0.22)";
  ctx.fill();
  ctx.clip();

  // Sweeping horizontal scanner beam inside lens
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

  // Lens curved glass glare arc
  ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
  ctx.lineWidth = Math.max(2, lensR * 0.085);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx, cy, lensR * 0.7, Math.PI * 1.12, Math.PI * 1.46);
  ctx.stroke();

  // Crisp crosshair reticle ticks inside lens
  ctx.strokeStyle = lockedOn ? "rgba(220, 38, 38, 0.75)" : "rgba(19, 67, 113, 0.45)";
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

  // Double metallic outer rim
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

  // Inner metallic highlight ring
  ctx.beginPath();
  ctx.arc(cx, cy, lensR * 0.91, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Rotating fuchsia / crimson lock-on arc
  const arcStart = timeSec * (lockedOn ? 4.2 : 2.1);
  ctx.beginPath();
  ctx.arc(cx, cy, lensR + 4.5, arcStart, arcStart + (lockedOn ? Math.PI * 1.35 : Math.PI * 0.75));
  ctx.strokeStyle = lockedOn ? "#DC2626" : "#DB0D75";
  ctx.lineWidth = lockedOn ? 2.6 : 1.9;
  ctx.lineCap = "round";
  ctx.stroke();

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

  // Pulsing live indicator dot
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
 * Animated Earth Security Scanner overlay mounted inside NeuralBackground on /security-tools.
 * Tracks the slightly reduced live amCharts Earth globe and tells a 5-stage loop:
 *  1. 0.0-3.4s: Random defects damage areas of the Earth surface
 *  2. 3.4-10.6s: Magnifying glass scans each damaged area & detects bugs (SQLi, XSS, IDOR, etc.)
 *  3. 10.6-14.6s: Verification sweep patches every defect -> emerald shield checks
 *  4. 14.6-18.0s: Earth secured inside a protective shield dome before cycling fresh random bugs
 */
export function GlobeToSecurityMorph({
  active,
  globeContainerRef,
}: GlobeToSecurityMorphProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRef = useRef(active);
  const containerPropRef = useRef(globeContainerRef);
  const fadeRef = useRef(active ? 1 : 0);
  const storyClockRef = useRef(0);
  const cycleIndexRef = useRef(0);
  const defectsRef = useRef<ActiveDefect[]>(buildCycleDefects(0));
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    containerPropRef.current = globeContainerRef;
  }, [globeContainerRef]);

  useEffect(() => {
    activeRef.current = active;
    if (active) {
      storyClockRef.current = 0;
      cycleIndexRef.current += 1;
      defectsRef.current = buildCycleDefects(cycleIndexRef.current);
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

      if (activeRef.current && !reducedMotion) {
        const nextClock = storyClockRef.current + dt;
        if (nextClock >= CYCLE_DURATION) {
          storyClockRef.current = nextClock % CYCLE_DURATION;
          cycleIndexRef.current += 1;
          defectsRef.current = buildCycleDefects(cycleIndexRef.current);
        } else {
          storyClockRef.current = nextClock;
        }
      }

      const t = reducedMotion ? 15.8 : storyClockRef.current;
      const isDesktop = width >= 1024;
      const slot = isDesktop ? null : readMobileHeroSlot(width, height);
      const scrollSoften = isDesktop
        ? 1 - Math.max(0, Math.min(1, (window.scrollY - 80) / 300)) * 0.75
        : slot
        ? 0.2 + slot.visibleRatio * 0.8
        : 0.2;

      // Cycle-end gentle fade so new random bugs enter smoothly
      const cycleFade = t > 17.3 ? Math.max(0, (CYCLE_DURATION - t) / 0.7) : 1;
      const globalAlpha = masterFade * scrollSoften * cycleFade;
      if (globalAlpha <= 0.01) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      // Track exact live bounds of the reduced amCharts Earth globe
      let cx = isDesktop ? width - 416 : slot ? slot.cx : width * 0.5;
      let cy = isDesktop ? height * 0.5 : slot ? slot.cy : height * 0.52;
      let radius = isDesktop ? 242 : Math.min(width * 0.3, 118);

      const el = containerPropRef.current?.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 20 && rect.height > 20) {
          cx = rect.left + rect.width * 0.5;
          cy = rect.top + rect.height * 0.5;
          radius = Math.min(rect.width, rect.height) * 0.37;
        }
      }

      const timeSec = now * 0.001;
      const uiScale = isDesktop ? 1 : Math.max(0.68, Math.min(0.84, width / 460));
      const minCalloutX = isDesktop ? width * 0.46 : 8;
      const maxCalloutX = isDesktop ? width - 10 : width - 8;
      const defects = defectsRef.current;

      const pts = defects.map((d) => ({
        ...d,
        x: cx + d.nx * radius,
        y: cy + d.ny * radius,
      }));

      // Compute per-defect states across the 18s narrative
      let bugsFound = 0;
      let bugsFixed = 0;
      const defectStates = pts.map((_, i) => {
        const appearStart = i * 0.55;
        const damageIn = Math.max(0, Math.min(1, (t - appearStart) / 0.55));
        const scanStart = 3.4 + i * 1.8;
        const found = t >= scanStart + 0.78;
        if (found) bugsFound += 1;

        const patchStart = 11.0 + i * 0.65;
        const patchT = Math.max(0, Math.min(1, (t - patchStart) / 0.75));
        if (patchT >= 0.85) bugsFixed += 1;

        const patchEase = easeInOutCubic(patchT);
        const damageAlpha = damageIn * (1 - patchEase);
        return { damageIn, found, patchT, patchEase, damageAlpha, scanStart, patchStart };
      });

      // Stage 1-4: Surface damage patches, bug icons, healing rings & shield checks
      pts.forEach((p, i) => {
        const st = defectStates[i];
        if (st.damageIn <= 0.01) return;

        // Damage patch (fades out cleanly as defect is patched)
        if (st.damageAlpha > 0.02) {
          drawDamagePatch(
            ctx,
            p.x,
            p.y,
            radius * 0.2 * (0.4 + 0.6 * easeOutCubic(st.damageIn)),
            globalAlpha * st.damageAlpha,
            timeSec,
            p.seed
          );
        }

        // Healing emerald ripple ring during patch transition
        if (st.patchT > 0.02 && st.patchT < 0.98) {
          const ringR = radius * (0.08 + st.patchEase * 0.34);
          ctx.save();
          ctx.globalAlpha = globalAlpha * (1 - st.patchT) * 0.85;
          ctx.beginPath();
          ctx.arc(p.x, p.y, ringR, 0, Math.PI * 2);
          ctx.strokeStyle = "#10B981";
          ctx.lineWidth = 2.6;
          ctx.stroke();
          ctx.restore();
        }

        // Bug icon revealed when magnifying glass locks on -> cross-fades to Shield Check on fix
        const bugSize = (isDesktop ? 30 : 21) * uiScale;
        if (st.found && st.patchT < 0.99) {
          const pop = easeOutBack(Math.min(1, (t - (st.scanStart + 0.78)) / 0.28));
          drawBugIcon(ctx, p.x, p.y, bugSize * pop, globalAlpha * (1 - st.patchEase));
        }

        if (st.patchT > 0.15) {
          const shieldPop = easeOutBack(Math.min(1, (st.patchT - 0.15) / 0.85));
          drawShieldCheckIcon(
            ctx,
            p.x,
            p.y,
            bugSize * 1.02 * shieldPop,
            globalAlpha * Math.min(1, (st.patchT - 0.15) / 0.6)
          );
        }

        // Compact callout pill beside each detected bug (`SQLi · CRIT` -> `SQLi · FIXED`)
        if (st.found) {
          const calloutAlpha =
            globalAlpha *
            Math.min(1, (t - (st.scanStart + 0.82)) / 0.24) *
            (t >= 14.8 ? Math.max(0, 1 - (t - 14.8) / 0.5) : 1);
          const isFixed = st.patchT >= 0.55;
          drawDefectCallout(
            ctx,
            p.x,
            p.y - (isDesktop ? 28 : 21) * uiScale,
            p.code,
            isFixed ? "FIXED" : p.severity,
            isFixed,
            calloutAlpha,
            uiScale,
            minCalloutX,
            maxCalloutX
          );
        }
      });

      // Stage 4: Verification sweep arc across Earth (10.6 -> 14.6s)
      if (t >= 10.6 && t < 14.6) {
        const sp = (t - 10.6) / 4.0;
        const sweepAngle = -Math.PI * 0.5 + sp * Math.PI * 2;
        ctx.save();
        ctx.globalAlpha = globalAlpha * Math.sin(sp * Math.PI) * 0.9;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 1.03, sweepAngle - 0.7, sweepAngle);
        ctx.strokeStyle = "#10B981";
        ctx.lineWidth = 3.2;
        ctx.lineCap = "round";
        ctx.stroke();

        // Vertical light sweep line clipped to sphere
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.clip();
        const sx = cx - radius + sp * radius * 2;
        const sGrad = ctx.createLinearGradient(sx - 34, cy, sx + 12, cy);
        sGrad.addColorStop(0, "rgba(16, 185, 129, 0)");
        sGrad.addColorStop(0.75, "rgba(16, 185, 129, 0.26)");
        sGrad.addColorStop(1, "rgba(19, 67, 113, 0.08)");
        ctx.fillStyle = sGrad;
        ctx.fillRect(sx - 34, cy - radius, 46, radius * 2);
        ctx.restore();
      }

      // Stage 2 & 3: Magnifying scan glass gliding smoothly across damaged Earth areas
      if (t >= 3.2 && t < 11.25) {
        const lensR = (isDesktop ? 48 : 30) * uiScale;
        const entryX = cx + radius * 1.15;
        const entryY = cy + radius * 0.95;

        let mx = entryX;
        let my = entryY;
        let mAlpha = globalAlpha;
        let lockedOn = false;
        let scanProgress = 0;

        if (t < 3.4) {
          mAlpha = globalAlpha * ((t - 3.2) / 0.2);
        } else if (t < 10.6) {
          const segFloat = (t - 3.4) / 1.8;
          const idx = Math.min(DEFECT_COUNT - 1, Math.floor(segFloat));
          const localT = (t - 3.4 - idx * 1.8) / 1.8;
          const fromPt = idx === 0 ? { x: entryX, y: entryY } : pts[idx - 1];
          const toPt = pts[idx];

          if (localT < 0.42) {
            const moveT = easeInOutCubic(localT / 0.42);
            mx = fromPt.x + (toPt.x - fromPt.x) * moveT;
            my = fromPt.y + (toPt.y - fromPt.y) * moveT;
            scanProgress = localT;
          } else {
            // Dwell smoothly over the damaged region with subtle scan jitter
            mx = toPt.x + Math.sin(timeSec * 5.2) * 2.5;
            my = toPt.y + Math.cos(timeSec * 4.4) * 2.0;
            lockedOn = true;
            scanProgress = (localT - 0.42) / 0.58;
          }
        } else {
          // Glide cleanly out (10.6 -> 11.25s)
          const outT = easeInOutCubic((t - 10.6) / 0.65);
          const lastPt = pts[DEFECT_COUNT - 1];
          mx = lastPt.x + (entryX - lastPt.x) * outT;
          my = lastPt.y + (entryY - lastPt.y) * outT;
          mAlpha = globalAlpha * (1 - outT);
        }

        drawMagnifyingGlass(ctx, mx, my, lensR, mAlpha, scanProgress, lockedOn, timeSec);
      }

      // Stage 5 (14.6 -> 18.0s): Earth Secured inside protective Shield Dome
      if (t >= 14.5) {
        const secT = Math.min(1, (t - 14.5) / 0.65);
        const secEase = easeOutCubic(secT);
        const domeAlpha = globalAlpha * secEase;

        ctx.save();
        // Protective emerald-ice outer halo
        const domeGrad = ctx.createRadialGradient(
          cx,
          cy,
          radius * 0.72,
          cx,
          cy,
          radius * (1.16 + Math.sin(timeSec * 3.2) * 0.02)
        );
        domeGrad.addColorStop(0, "rgba(16, 185, 129, 0)");
        domeGrad.addColorStop(0.65, `rgba(16, 185, 129, ${0.14 * domeAlpha})`);
        domeGrad.addColorStop(1, "rgba(19, 67, 113, 0)");
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 1.18, 0, Math.PI * 2);
        ctx.fillStyle = domeGrad;
        ctx.fill();

        // Crisp inner shield rim
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 1.02, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(16, 185, 129, ${0.72 * domeAlpha})`;
        ctx.lineWidth = isDesktop ? 2.6 : 1.9;
        ctx.stroke();

        // Rotating dashed orbital shield ring
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(timeSec * 0.45);
        ctx.beginPath();
        ctx.arc(0, 0, radius * 1.08, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(19, 67, 113, ${0.42 * domeAlpha})`;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([10, 10]);
        ctx.stroke();
        ctx.restore();

        // 4 cardinal shield ticks
        ctx.strokeStyle = `rgba(16, 185, 129, ${0.85 * domeAlpha})`;
        ctx.lineWidth = 2.2;
        ctx.lineCap = "round";
        [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].forEach((a) => {
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * radius * 0.99, cy + Math.sin(a) * radius * 0.99);
          ctx.lineTo(cx + Math.cos(a) * radius * 1.12, cy + Math.sin(a) * radius * 1.12);
          ctx.stroke();
        });
        ctx.restore();

        // Clean pulsing center shield-check crest
        const crestScale = (1 + Math.sin(timeSec * 3.8) * 0.04) * easeOutBack(secT);
        drawShieldCheckIcon(
          ctx,
          cx,
          cy,
          (isDesktop ? 76 : 48) * crestScale,
          domeAlpha * 0.95
        );
      }

      // Live narrative status pill cleanly above Earth's north rim
      let statusText = "VULNERABILITIES DAMAGING SURFACE";
      let statusDot = "#DC2626";
      if (t >= 3.4 && t < 10.6) {
        statusText = `SCANNING EARTH · ${bugsFound}/${DEFECT_COUNT} BUGS FOUND`;
        statusDot = "#DB0D75";
      } else if (t >= 10.6 && t < 14.6) {
        statusText = `PATCHING DEFECTS · ${bugsFixed}/${DEFECT_COUNT} FIXED`;
        statusDot = "#10B981";
      } else if (t >= 14.6) {
        statusText = "EARTH SECURED · 0 THREATS";
        statusDot = "#10B981";
      }

      drawStatusPill(
        ctx,
        cx,
        cy - radius - (isDesktop ? 22 : 16),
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
