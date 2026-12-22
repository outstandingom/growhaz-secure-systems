import type React from "react";
import { useEffect, useRef } from "react";
import { readMobileHeroSlot } from "@/lib/mobileHeroSlot";

export type MentorshipMapMode = "globe" | "flat" | "hidden";

interface GlobeToMentorshipMorphProps {
  active: boolean;
  onMapModeChange?: (mode: MentorshipMapMode) => void;
  globeContainerRef?: React.RefObject<HTMLDivElement | null>;
  globeChartRef?: React.RefObject<any>;
}

type FieldKind = "security" | "ai" | "blockchain" | "code" | "meet";

interface GeoPeer {
  id: string;
  lon: number;
  lat: number;
  field: FieldKind;
  isCandidate: boolean;
  isTopMatch: boolean;
  bubbleSide?: "top" | "left" | "right";
}

interface MultiWaveLink {
  fromId: string;
  toId: string;
  field: FieldKind;
  delay: number;
  microLabel?: string;
}

interface WebPerson {
  id: string;
  nx: number;
  ny: number;
  field: FieldKind;
  isExpert: boolean;
  isCore?: boolean;
}

interface SphereNode {
  x: number;
  y: number;
  z: number;
  isHub: boolean;
  activation: number;
}

interface SphereEdge {
  from: number;
  to: number;
  isAccent: boolean;
}

interface SpherePulse {
  edgeIdx: number;
  t: number;
  speed: number;
  isAccent: boolean;
}

interface ProjectedPoint {
  x: number;
  y: number;
  z: number;
  depthNorm: number;
}

interface GeoScreenPoint {
  x: number;
  y: number;
  visible: boolean;
}

const CYCLE_DURATION = 22.0;
const SPHERE_NODE_COUNT = 110;
const SPHERE_PULSE_COUNT = 36;
const SPHERE_TILT_X = 0.31;
const DEG = Math.PI / 180;
let allowMentorshipShadows = true;

// India anchor
const INDIA_GEO = { id: "in", lon: 78.96, lat: 20.59 };

// 8 global peers spanning all 6 continents with clean spacing around India & Europe
const GLOBAL_PEERS: GeoPeer[] = [
  { id: "us", lon: -98.5, lat: 39.8, field: "security", isCandidate: true, isTopMatch: false, bubbleSide: "top" },
  { id: "br", lon: -51.9, lat: -14.2, field: "code", isCandidate: false, isTopMatch: false, bubbleSide: "top" },
  { id: "za", lon: 24.0, lat: -29.0, field: "ai", isCandidate: false, isTopMatch: false, bubbleSide: "top" },
  { id: "de", lon: 10.45, lat: 51.16, field: "security", isCandidate: true, isTopMatch: true, bubbleSide: "right" },
  { id: "eg", lon: 31.2, lat: 26.8, field: "blockchain", isCandidate: false, isTopMatch: false, bubbleSide: "left" },
  { id: "sg", lon: 103.8, lat: 1.35, field: "security", isCandidate: true, isTopMatch: false, bubbleSide: "top" },
  { id: "jp", lon: 138.2, lat: 36.2, field: "ai", isCandidate: false, isTopMatch: false, bubbleSide: "left" },
  { id: "au", lon: 133.8, lat: -25.3, field: "blockchain", isCandidate: false, isTopMatch: false, bubbleSide: "left" },
];

const PEER_BY_ID: Record<string, { lon: number; lat: number }> = {
  in: INDIA_GEO,
  ...Object.fromEntries(GLOBAL_PEERS.map((p) => [p.id, { lon: p.lon, lat: p.lat }])),
};

// 4 simultaneous global connections across the full Flat World Map (Stage 4)
const MULTI_WAVE_LINKS: MultiWaveLink[] = [
  { fromId: "in", toId: "us", field: "security", delay: 0.0, microLabel: "Audit Live" },
  { fromId: "in", toId: "jp", field: "ai", delay: 0.25, microLabel: "AI Agent?" },
  { fromId: "br", toId: "de", field: "blockchain", delay: 0.45, microLabel: "Solidity Fix" },
  { fromId: "za", toId: "sg", field: "security", delay: 0.65 },
];

// 12 well-spaced people with different skills for the final interconnected matching web (Stage 5)
const WEB_PEOPLE: WebPerson[] = [
  // Inner core (5 people)
  { id: "c0", nx: 0.0, ny: -0.02, field: "security", isExpert: true, isCore: true },
  { id: "c1", nx: -0.34, ny: -0.26, field: "ai", isExpert: false, isCore: true },
  { id: "c2", nx: 0.34, ny: -0.24, field: "blockchain", isExpert: true, isCore: true },
  { id: "c3", nx: -0.32, ny: 0.28, field: "code", isExpert: true, isCore: true },
  { id: "c4", nx: 0.34, ny: 0.28, field: "meet", isExpert: false, isCore: true },
  // Outer ring (7 people)
  { id: "o0", nx: -0.04, ny: -0.68, field: "security", isExpert: false },
  { id: "o1", nx: -0.78, ny: -0.44, field: "code", isExpert: false },
  { id: "o2", nx: 0.78, ny: -0.42, field: "ai", isExpert: true },
  { id: "o3", nx: -0.84, ny: 0.08, field: "blockchain", isExpert: false },
  { id: "o4", nx: 0.84, ny: 0.10, field: "security", isExpert: true },
  { id: "o5", nx: -0.56, ny: 0.68, field: "meet", isExpert: true },
  { id: "o6", nx: 0.56, ny: 0.66, field: "code", isExpert: false },
];

// Interconnected web edges linking people directly to each other (same-skill & cross-skill)
const WEB_LINKS: [number, number][] = [
  // Core ring & spokes
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [1, 2],
  [2, 4],
  [4, 3],
  [3, 1],
  // Same-skill direct matches across core & outer
  [0, 5], // security <-> security
  [0, 9], // security <-> security
  [1, 7], // ai <-> ai
  [2, 8], // blockchain <-> blockchain
  [3, 6], // code <-> code
  [3, 11], // code <-> code
  [4, 10], // meet <-> meet
  // Outer web & cross-skill collaboration links
  [5, 1],
  [5, 2],
  [6, 1],
  [6, 8],
  [7, 2],
  [7, 9],
  [8, 3],
  [8, 10],
  [9, 4],
  [10, 3],
  [10, 11],
  [11, 4],
];

function getMatchingGlobeMetrics(w: number, h: number) {
  const isLg = w >= 1024;
  if (!isLg) {
    return { cx: w * 0.5, cy: h * 0.52, radius: Math.min(w * 0.36, 150) };
  }
  const size = 820;
  const rightOffset = -40;
  const cx = w - rightOffset - size / 2;
  const cy = h * 0.5;
  const radius = size * 0.37;
  return { cx, cy, radius };
}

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

/**
 * Projects a geographic coordinate (lon, lat) directly onto the live amCharts
 * Flat Map (Natural Earth) or 3D Orthographic Globe, accounting for CSS scale transforms.
 */
function projectGeoPoint(
  lon: number,
  lat: number,
  containerEl: HTMLDivElement | null | undefined,
  chart: any,
  isFlatMap: boolean,
  fallback: { cx: number; cy: number; radius: number }
): GeoScreenPoint {
  if (chart && containerEl && typeof chart.convert === "function") {
    try {
      if (!isFlatMap) {
        const rawRotX = chart.get("rotationX");
        const rawRotY = chart.get("rotationY");
        const rotX = typeof rawRotX === "number" && Number.isFinite(rawRotX) ? rawRotX : -72;
        const rotY = typeof rawRotY === "number" && Number.isFinite(rawRotY) ? rawRotY : -18;
        const lon0 = -rotX * DEG;
        const lat0 = -rotY * DEG;
        const phi = lat * DEG;
        const lam = lon * DEG;
        const cosC =
          Math.sin(lat0) * Math.sin(phi) +
          Math.cos(lat0) * Math.cos(phi) * Math.cos(lam - lon0);
        if (cosC <= 0.08) {
          return { x: 0, y: 0, visible: false };
        }
      }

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
      // Fall through to deterministic math
    }
  }

  if (isFlatMap) {
    if (containerEl) {
      const rect = containerEl.getBoundingClientRect();
      return {
        x: rect.left + ((lon + 180) / 360) * rect.width * 0.92 + rect.width * 0.04,
        y: rect.top + ((90 - lat) / 180) * rect.height * 0.54 + rect.height * 0.23,
        visible: true,
      };
    }
    const mapW = fallback.radius * 2.15;
    const mapH = fallback.radius * 1.15;
    return {
      x: fallback.cx - mapW * 0.5 + ((lon + 180) / 360) * mapW,
      y: fallback.cy - mapH * 0.5 + ((90 - lat) / 180) * mapH,
      visible: true,
    };
  }

  // Fallback orthographic projection centered around (-72, -18)
  const lon0 = 72 * DEG;
  const lat0 = 18 * DEG;
  const phi = lat * DEG;
  const lam = lon * DEG;
  const cosC =
    Math.sin(lat0) * Math.sin(phi) +
    Math.cos(lat0) * Math.cos(phi) * Math.cos(lam - lon0);
  if (cosC <= 0.08) {
    return { x: 0, y: 0, visible: false };
  }
  const rx = Math.cos(phi) * Math.sin(lam - lon0);
  const ry =
    Math.cos(lat0) * Math.sin(phi) -
    Math.sin(lat0) * Math.cos(phi) * Math.cos(lam - lon0);
  const r = fallback.radius * 0.96;
  return {
    x: fallback.cx + rx * r,
    y: fallback.cy - ry * r,
    visible: true,
  };
}

function buildFibonacciKgSphere(count: number): {
  nodes: SphereNode[];
  edges: SphereEdge[];
  pulses: SpherePulse[];
} {
  const nodes: SphereNode[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    nodes.push({
      x: Math.cos(theta) * r,
      y,
      z: Math.sin(theta) * r,
      isHub: i < 5 || i % 7 === 0,
      activation: i % 6 === 0 ? 0.8 : 0.2,
    });
  }

  const degrees = new Array<number>(count).fill(0);
  const edgeSet = new Set<string>();
  const edges: SphereEdge[] = [];

  for (let i = 0; i < count; i++) {
    const candidates: { j: number; d: number }[] = [];
    for (let j = 0; j < count; j++) {
      if (i === j) continue;
      const dx = nodes[i].x - nodes[j].x;
      const dy = nodes[i].y - nodes[j].y;
      const dz = nodes[i].z - nodes[j].z;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d < 0.48) {
        candidates.push({ j, d });
      }
    }
    candidates.sort((a, b) => a.d - b.d);

    for (const c of candidates) {
      if (degrees[i] >= 6 || degrees[c.j] >= 6) continue;
      const a = Math.min(i, c.j);
      const b = Math.max(i, c.j);
      const key = `${a}-${b}`;
      if (edgeSet.has(key)) continue;
      edgeSet.add(key);
      degrees[a]++;
      degrees[b]++;
      edges.push({
        from: a,
        to: b,
        isAccent: (nodes[a].isHub && nodes[b].isHub) || edges.length % 6 === 0,
      });
    }
  }

  const pulses: SpherePulse[] = [];
  if (edges.length > 0) {
    for (let i = 0; i < SPHERE_PULSE_COUNT; i++) {
      const edgeIdx = (i * 4) % edges.length;
      pulses.push({
        edgeIdx,
        t: (i * 0.27) % 1,
        speed: 0.34 + (i % 5) * 0.08,
        isAccent: i % 3 === 0 || edges[edgeIdx].isAccent,
      });
    }
  }

  return { nodes, edges, pulses };
}

function projectSpherePoint(
  p: SphereNode,
  cx: number,
  cy: number,
  radius: number,
  cosY: number,
  sinY: number,
  cosX: number,
  sinX: number
): ProjectedPoint {
  const rx = p.x * cosY + p.z * sinY;
  const rz1 = -p.x * sinY + p.z * cosY;
  const ry = p.y * cosX - rz1 * sinX;
  const rz = p.y * sinX + rz1 * cosX;
  const persp = 1 / (1 - rz * 0.14);
  return {
    x: cx + rx * radius * persp,
    y: cy + ry * radius * persp,
    z: rz,
    depthNorm: Math.max(0, Math.min(1, (rz + 1) * 0.5)),
  };
}

/**
 * Large open-silhouette Google-Material-style Person vector icon.
 * Crisp white halo stroke + soft shadow — NO enclosing circle!
 */
function drawStandalonePerson(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fillColor: string,
  alpha: number
) {
  if (alpha <= 0.02 || size <= 1) return;
  const headR = size * 0.21;
  const headY = cy - size * 0.24;
  const torsoW = size * 0.44;
  const torsoTop = cy + size * 0.02;
  const torsoBot = cy + size * 0.46;
  const haloW = Math.max(3, size * 0.14);

  const traceSilhouette = () => {
    // Head
    ctx.beginPath();
    ctx.arc(cx, headY, headR, 0, Math.PI * 2);
    // Rounded shoulders torso
    ctx.moveTo(cx - torsoW, torsoBot - size * 0.08);
    ctx.quadraticCurveTo(cx - torsoW, torsoTop, cx, torsoTop);
    ctx.quadraticCurveTo(cx + torsoW, torsoTop, cx + torsoW, torsoBot - size * 0.08);
    ctx.quadraticCurveTo(cx + torsoW, torsoBot, cx + torsoW - size * 0.12, torsoBot);
    ctx.lineTo(cx - torsoW + size * 0.12, torsoBot);
    ctx.quadraticCurveTo(cx - torsoW, torsoBot, cx - torsoW, torsoBot - size * 0.08);
    ctx.closePath();
  };

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // Soft elevation shadow (desktop only to keep mobile buttery smooth)
  if (allowMentorshipShadows) {
    ctx.shadowColor = "rgba(19, 67, 113, 0.24)";
    ctx.shadowBlur = Math.max(8, size * 0.28);
    ctx.shadowOffsetY = Math.max(2, size * 0.08);
  }

  // Clean white halo outline (keeps icon crisp over maps & pink ribbons)
  traceSilhouette();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.94)";
  ctx.lineWidth = haloW;
  ctx.stroke();

  // Clear shadow before sharp colored fill
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  traceSilhouette();
  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.restore();
}

/**
 * Large standalone domain Field vector icon with white halo stroke — NO enclosing circle!
 */
function drawStandaloneFieldIcon(
  ctx: CanvasRenderingContext2D,
  kind: FieldKind,
  cx: number,
  cy: number,
  size: number,
  color: string,
  alpha: number
) {
  if (alpha <= 0.02 || size <= 1) return;
  const s = size * 0.56;
  const baseLine = Math.max(1.8, size * 0.1);
  const haloLine = baseLine + Math.max(3, size * 0.18);

  const traceIcon = () => {
    ctx.beginPath();
    switch (kind) {
      case "security": {
        ctx.moveTo(cx, cy - s * 0.82);
        ctx.lineTo(cx + s * 0.66, cy - s * 0.48);
        ctx.lineTo(cx + s * 0.56, cy + s * 0.14);
        ctx.quadraticCurveTo(cx + s * 0.34, cy + s * 0.64, cx, cy + s * 0.86);
        ctx.quadraticCurveTo(cx - s * 0.34, cy + s * 0.64, cx - s * 0.56, cy + s * 0.14);
        ctx.lineTo(cx - s * 0.66, cy - s * 0.48);
        ctx.closePath();
        // Checkmark
        ctx.moveTo(cx - s * 0.24, cy + s * 0.02);
        ctx.lineTo(cx - s * 0.04, cy + s * 0.25);
        ctx.lineTo(cx + s * 0.30, cy - s * 0.20);
        break;
      }
      case "ai": {
        const pts = [
          { x: cx, y: cy - s * 0.66 },
          { x: cx - s * 0.58, y: cy - s * 0.14 },
          { x: cx + s * 0.58, y: cy - s * 0.14 },
          { x: cx - s * 0.36, y: cy + s * 0.58 },
          { x: cx + s * 0.36, y: cy + s * 0.58 },
        ];
        ctx.moveTo(pts[0].x, pts[0].y);
        ctx.lineTo(pts[1].x, pts[1].y);
        ctx.lineTo(pts[3].x, pts[3].y);
        ctx.lineTo(pts[4].x, pts[4].y);
        ctx.lineTo(pts[2].x, pts[2].y);
        ctx.closePath();
        pts.forEach((p) => {
          ctx.moveTo(cx, cy);
          ctx.lineTo(p.x, p.y);
        });
        break;
      }
      case "blockchain": {
        const rx = s * 0.7;
        const ry = s * 0.4;
        const h = s * 0.76;
        ctx.moveTo(cx, cy - ry - h * 0.35);
        ctx.lineTo(cx + rx, cy - h * 0.35);
        ctx.lineTo(cx + rx, cy + h * 0.35);
        ctx.lineTo(cx, cy + ry + h * 0.35);
        ctx.lineTo(cx - rx, cy + h * 0.35);
        ctx.lineTo(cx - rx, cy - h * 0.35);
        ctx.closePath();
        ctx.moveTo(cx - rx, cy - h * 0.35);
        ctx.lineTo(cx, cy + ry - h * 0.35);
        ctx.lineTo(cx + rx, cy - h * 0.35);
        ctx.moveTo(cx, cy + ry - h * 0.35);
        ctx.lineTo(cx, cy + ry + h * 0.35);
        break;
      }
      case "code": {
        ctx.moveTo(cx - s * 0.36, cy - s * 0.4);
        ctx.lineTo(cx - s * 0.76, cy);
        ctx.lineTo(cx - s * 0.36, cy + s * 0.4);
        ctx.moveTo(cx + s * 0.36, cy - s * 0.4);
        ctx.lineTo(cx + s * 0.76, cy);
        ctx.lineTo(cx + s * 0.36, cy + s * 0.4);
        ctx.moveTo(cx + s * 0.16, cy - s * 0.52);
        ctx.lineTo(cx - s * 0.16, cy + s * 0.52);
        break;
      }
      case "meet": {
        ctx.roundRect(cx - s * 0.76, cy - s * 0.44, s * 1.0, s * 0.88, s * 0.18);
        ctx.moveTo(cx + s * 0.28, cy - s * 0.18);
        ctx.lineTo(cx + s * 0.78, cy - s * 0.44);
        ctx.lineTo(cx + s * 0.78, cy + s * 0.44);
        ctx.lineTo(cx + s * 0.28, cy + s * 0.18);
        ctx.closePath();
        break;
      }
    }
  };

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // White halo
  traceIcon();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.96)";
  ctx.lineWidth = haloLine;
  ctx.stroke();

  // Sharp colored stroke
  traceIcon();
  ctx.strokeStyle = color;
  ctx.lineWidth = baseLine;
  ctx.stroke();

  // Subtle solid nodes for AI circuit icon
  if (kind === "ai") {
    const pts = [
      { x: cx, y: cy },
      { x: cx, y: cy - s * 0.66 },
      { x: cx - s * 0.58, y: cy - s * 0.14 },
      { x: cx + s * 0.58, y: cy - s * 0.14 },
      { x: cx - s * 0.36, y: cy + s * 0.58 },
      { x: cx + s * 0.36, y: cy + s * 0.58 },
    ];
    ctx.fillStyle = color;
    pts.forEach((p, idx) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, idx === 0 ? s * 0.2 : s * 0.16, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  ctx.restore();
}

/**
 * Clean rounded chat speech bubble with a directional pointer tail. Zero emojis.
 */
function drawSpeechBubble(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  text: string,
  opts: {
    tailSide: "bottom" | "left" | "right";
    bg: string;
    border: string;
    textColor: string;
    fontSize?: number;
    fontWeight?: number;
    alpha: number;
    scale?: number;
    maxRight?: number;
    minLeft?: number;
  }
) {
  if (opts.alpha <= 0.02 || (opts.scale ?? 1) <= 0.05) return;
  const fSize = opts.fontSize ?? 11;
  const fWeight = opts.fontWeight ?? 700;
  const padX = Math.round(fSize * 1.05);
  const padY = Math.round(fSize * 0.62);
  const radius = 10;
  const tailSize = 6;
  const scale = opts.scale ?? 1;

  ctx.save();
  ctx.globalAlpha = opts.alpha;
  ctx.font = `${fWeight} ${fSize}px Inter, system-ui, sans-serif`;
  const textW = ctx.measureText(text).width;
  const bw = textW + padX * 2;
  const bh = fSize + padY * 2;

  let bx = anchorX;
  let by = anchorY;
  if (opts.tailSide === "bottom") {
    bx = anchorX - bw * 0.5;
    by = anchorY - bh - tailSize;
  } else if (opts.tailSide === "left") {
    bx = anchorX + tailSize;
    by = anchorY - bh * 0.5;
  } else {
    bx = anchorX - bw - tailSize;
    by = anchorY - bh * 0.5;
  }

  // Keep bubbles cleanly within visible viewport bounds
  if (opts.minLeft !== undefined && bx < opts.minLeft) bx = opts.minLeft;
  if (opts.maxRight !== undefined && bx + bw > opts.maxRight) bx = opts.maxRight - bw;

  // Apply pop scale around anchor
  ctx.translate(anchorX, anchorY);
  ctx.scale(scale, scale);
  ctx.translate(-anchorX, -anchorY);

  if (allowMentorshipShadows) {
    ctx.shadowColor = "rgba(19, 67, 113, 0.16)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
  }

  // Bubble body
  ctx.fillStyle = opts.bg;
  ctx.strokeStyle = opts.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, radius);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.stroke();

  // Pointer tail
  ctx.beginPath();
  if (opts.tailSide === "bottom") {
    const tx = Math.max(bx + 12, Math.min(bx + bw - 12, anchorX));
    ctx.moveTo(tx - tailSize, by + bh - 0.5);
    ctx.lineTo(tx, by + bh + tailSize);
    ctx.lineTo(tx + tailSize, by + bh - 0.5);
  } else if (opts.tailSide === "left") {
    const ty = anchorY;
    ctx.moveTo(bx + 0.5, ty - tailSize);
    ctx.lineTo(bx - tailSize, ty);
    ctx.lineTo(bx + 0.5, ty + tailSize);
  } else {
    const ty = anchorY;
    ctx.moveTo(bx + bw - 0.5, ty - tailSize);
    ctx.lineTo(bx + bw + tailSize, ty);
    ctx.lineTo(bx + bw - 0.5, ty + tailSize);
  }
  ctx.closePath();
  ctx.fillStyle = opts.bg;
  ctx.fill();
  ctx.strokeStyle = opts.border;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Crisp seam cover over tail base
  ctx.fillStyle = opts.bg;
  if (opts.tailSide === "bottom") {
    const tx = Math.max(bx + 12, Math.min(bx + bw - 12, anchorX));
    ctx.fillRect(tx - tailSize + 1, by + bh - 2, tailSize * 2 - 2, 3);
  } else if (opts.tailSide === "left") {
    ctx.fillRect(bx - 1, anchorY - tailSize + 1, 3, tailSize * 2 - 2);
  } else {
    ctx.fillRect(bx + bw - 2, anchorY - tailSize + 1, 3, tailSize * 2 - 2);
  }

  // Message text
  ctx.fillStyle = opts.textColor;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, bx + padX, by + bh * 0.5 + 0.5);
  ctx.restore();
}

/** Larger crisp envelope vector icon flying along message arcs. */
function drawEnvelopeIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  accent: boolean,
  alpha: number
) {
  if (alpha <= 0.02 || scale <= 0.05) return;
  const w = 18 * scale;
  const h = 12.5 * scale;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (allowMentorshipShadows) {
    ctx.shadowColor = "rgba(19, 67, 113, 0.18)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
  }
  ctx.fillStyle = accent ? "#DB0D75" : "#FFFFFF";
  ctx.strokeStyle = accent ? "#FFFFFF" : "#134371";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 3.2 * scale);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - w * 0.39, cy - h * 0.25);
  ctx.lineTo(cx, cy + h * 0.16);
  ctx.lineTo(cx + w * 0.39, cy - h * 0.25);
  ctx.strokeStyle = accent ? "#FFFFFF" : "#134371";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

/** Compact bouncing reading dots bubble ("• • •"). */
function drawReadingDots(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  timeSec: number,
  alpha: number
) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const w = 34;
  const h = 17;
  if (allowMentorshipShadows) {
    ctx.shadowColor = "rgba(19, 67, 113, 0.14)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
  }
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#134371";
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 999);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.stroke();

  for (let i = -1; i <= 1; i++) {
    const bounce = Math.sin(timeSec * 8 + i * 1.1) * 2.2;
    ctx.beginPath();
    ctx.arc(cx + i * 8, cy + bounce, 2.3, 0, Math.PI * 2);
    ctx.fillStyle = i === 0 ? "#DB0D75" : "#134371";
    ctx.fill();
  }
  ctx.restore();
}

function drawQuadraticArc(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  lift: number
) {
  const mx = (x1 + x2) * 0.5;
  const my = (y1 + y2) * 0.5 - lift;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(mx, my, x2, y2);
  return { mx, my };
}

function evalQuadBezier(
  x1: number,
  y1: number,
  mx: number,
  my: number,
  x2: number,
  y2: number,
  t: number
) {
  const inv = 1 - t;
  return {
    x: inv * inv * x1 + 2 * inv * t * mx + t * t * x2,
    y: inv * inv * y1 + 2 * inv * t * my + t * t * y2,
  };
}

function drawMini3DHubBlock(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  alpha: number
) {
  const rx = size;
  const ry = size * 0.58;
  const h = size * 1.1;
  const topY = cy - h * 0.5;
  const botY = topY + h;

  ctx.save();
  ctx.globalAlpha = alpha;

  ctx.fillStyle = "#0D2F52";
  ctx.beginPath();
  ctx.moveTo(cx - rx, topY);
  ctx.lineTo(cx, topY + ry);
  ctx.lineTo(cx, botY + ry);
  ctx.lineTo(cx - rx, botY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#134371";
  ctx.beginPath();
  ctx.moveTo(cx, topY + ry);
  ctx.lineTo(cx + rx, topY);
  ctx.lineTo(cx + rx, botY);
  ctx.lineTo(cx, botY + ry);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#22619C";
  ctx.beginPath();
  ctx.moveTo(cx, topY - ry);
  ctx.lineTo(cx + rx, topY);
  ctx.lineTo(cx, topY + ry);
  ctx.lineTo(cx - rx, topY);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(219, 13, 117, 0.9)";
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(cx - rx, topY);
  ctx.lineTo(cx, topY + ry);
  ctx.lineTo(cx + rx, topY);
  ctx.moveTo(cx, topY + ry);
  ctx.lineTo(cx, botY + ry);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, topY, Math.max(1.5, size * 0.27), 0, Math.PI * 2);
  ctx.fillStyle = "#DB0D75";
  ctx.fill();

  ctx.restore();
}

/**
 * 22-second Mentorship storytelling loop:
 * 0.0–1.4s: Normal spinning 3D World Globe -> subtle flattening transition
 * 1.4–5.2s: Flat World Map — India broadcasts message to 8 global standalone Person icons
 * 5.2–8.8s: Flat World Map — Smart filter dims crowd; 3 Security experts read; DE locks on & replies
 * 8.8–13.4s: Map hidden — Large standalone LEARNER & EXPERT live 1-on-1 Meet conversation
 * 13.4–16.8s: Flat World Map — 4 simultaneous global connections across all continents
 * 16.8–19.6s: Map hidden — Open-icon Knowledge Graph (5 Field icons + 8 Person icons)
 * 19.6–22.0s: Normal spinning 3D World Globe returns!
 *
 * Scroll-down morphs into the dense rotating 110-node 3D Knowledge Graph Globe.
 */
export function GlobeToMentorshipMorph({
  active,
  onMapModeChange,
  globeContainerRef,
  globeChartRef,
}: GlobeToMentorshipMorphProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRef = useRef(active);
  const modeCallbackRef = useRef(onMapModeChange);
  const containerPropRef = useRef(globeContainerRef);
  const chartPropRef = useRef(globeChartRef);
  const fadeRef = useRef(active ? 1 : 0);
  const targetScrollRef = useRef(0);
  const scrollMorphRef = useRef(0);
  const lastModeRef = useRef<MentorshipMapMode | null>(null);
  const storyClockRef = useRef(0);
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    modeCallbackRef.current = onMapModeChange;
  }, [onMapModeChange]);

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
      lastModeRef.current = null;
      if (typeof window !== "undefined" && window.scrollY < 40) {
        targetScrollRef.current = 0;
        scrollMorphRef.current = 0;
      }
      wakeRef.current?.();
    } else {
      lastModeRef.current = null;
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
    allowMentorshipShadows = width >= 1024;
    let dpr = Math.min(window.devicePixelRatio || 1, width >= 1024 ? 2 : 1.25);

    let globeMetrics = getMatchingGlobeMetrics(width, height);
    const kgSphere = buildFibonacciKgSphere(SPHERE_NODE_COUNT);

    const updateScrollTarget = () => {
      const startY = width >= 1024 ? 60 : 260;
      targetScrollRef.current = Math.max(0, Math.min(1, (window.scrollY - startY) / 300));
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      allowMentorshipShadows = width >= 1024;
      dpr = Math.min(window.devicePixelRatio || 1, width >= 1024 ? 2 : 1.25);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      globeMetrics = getMatchingGlobeMetrics(width, height);
      updateScrollTarget();
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", updateScrollTarget, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();

    const reportMapMode = (mode: MentorshipMapMode) => {
      if (!activeRef.current) return;
      if (lastModeRef.current !== mode) {
        lastModeRef.current = mode;
        modeCallbackRef.current?.(mode);
      }
    };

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
        scrollMorphRef.current = activeRef.current ? targetScrollRef.current : 0;
      } else {
        fadeRef.current += (fadeTarget - fadeRef.current) * Math.min(1, dt * 6);
        if (Math.abs(fadeTarget - fadeRef.current) < 0.004) {
          fadeRef.current = fadeTarget;
        }
        const scrollTarget = activeRef.current ? targetScrollRef.current : 0;
        scrollMorphRef.current +=
          (scrollTarget - scrollMorphRef.current) * Math.min(1, dt * 7.5);
        if (Math.abs(scrollTarget - scrollMorphRef.current) < 0.001) {
          scrollMorphRef.current = scrollTarget;
        }
      }

      ctx.clearRect(0, 0, width, height);

      const masterFade = fadeRef.current;
      if (masterFade <= 0.01 && !activeRef.current) {
        rafId = 0;
        return;
      }

      if (activeRef.current && !reducedMotion) {
        storyClockRef.current = (storyClockRef.current + dt) % CYCLE_DURATION;
      }
      const cycleTime = reducedMotion ? 10.5 : storyClockRef.current;
      const sm = easeInOutCubic(Math.max(0, Math.min(1, scrollMorphRef.current)));
      const flatAlpha = Math.max(0, 1 - sm * 2.4) * masterFade;

      const isDesktop = width >= 1024;
      const slot = isDesktop ? null : readMobileHeroSlot(width, height);
      const uiScale = isDesktop ? 1 : Math.max(0.60, Math.min(0.76, width / 520));
      const stageAlpha = isDesktop ? 1 : slot ? 0.2 + slot.visibleRatio * 0.8 : 0.22;
      const timeSec = now * 0.001;

      // Sync amCharts background mode: Globe -> Flat Map Process -> Hidden (Conversation & People Web)
      let desiredMode: MentorshipMapMode = "globe";
      if (sm > 0.08) {
        desiredMode = "hidden";
      } else if (cycleTime < 1.2) {
        desiredMode = "globe";
      } else if (
        (cycleTime >= 1.2 && cycleTime < 8.4) ||
        (cycleTime >= 13.2 && cycleTime < 16.2)
      ) {
        desiredMode = "flat";
      } else {
        desiredMode = "hidden";
      }
      reportMapMode(desiredMode);

      const isFlatMap = desiredMode === "flat";
      const stageCx = isDesktop ? width * 0.71 : slot ? slot.cx : width * 0.5;
      const stageCy = isDesktop ? height * 0.50 : slot ? slot.cy : height * 0.55;
      const stageW = isDesktop ? Math.min(width * 0.48, 600) : Math.min(width * 0.92, 400);
      const stageH = isDesktop
        ? Math.min(height * 0.66, 480)
        : slot
        ? Math.min(slot.height * 0.88, 255)
        : 255;

      const containerEl = containerPropRef.current?.current;
      const chart = chartPropRef.current?.current;

      const getGeo = (lon: number, lat: number) =>
        projectGeoPoint(lon, lat, containerEl, chart, isFlatMap, globeMetrics);

      const minBubbleX = isDesktop ? width * 0.49 : 10;
      const maxBubbleX = isDesktop ? width - 16 : width - 10;

      // -----------------------------------------------------------
      // HERO STORY STAGES (when not scrolled down into 3D KG Globe)
      // -----------------------------------------------------------
      if (flatAlpha > 0.02) {
        const sFade = flatAlpha * stageAlpha;
        const indiaPt = getGeo(INDIA_GEO.lon, INDIA_GEO.lat);

        // ---- INTRO (0.0 -> 1.2s): Normal 3D Globe -> subtle flattening ring ----
        if (cycleTime < 1.2) {
          const p = cycleTime / 1.2;
          const ringAlpha = sFade * Math.sin(p * Math.PI) * 0.45;
          if (ringAlpha > 0.02) {
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(
              globeMetrics.cx,
              globeMetrics.cy,
              globeMetrics.radius * (0.45 + p * 0.65),
              globeMetrics.radius * (0.45 + p * 0.18),
              0,
              0,
              Math.PI * 2
            );
            ctx.strokeStyle = `rgba(219, 13, 117, ${ringAlpha})`;
            ctx.lineWidth = 2.2;
            ctx.setLineDash([8, 8]);
            ctx.stroke();
            ctx.restore();
          }
        }

        // ---- STAGE 1 (1.55 -> 5.0s): Broadcast Message Across Full Flat World Map ----
        if (cycleTime >= 1.55 && cycleTime < 5.0 && indiaPt.visible) {
          const st = cycleTime - 1.55;
          const enter = Math.min(1, st / 0.4);
          const exit = Math.min(1, (3.45 - st) / 0.35);
          const a = sFade * enter * exit;

          // Subtle pulsing broadcast rings around India
          for (let r = 0; r < 2; r++) {
            const rp = (st * 0.65 + r * 0.5) % 1;
            ctx.save();
            ctx.beginPath();
            ctx.arc(indiaPt.x, indiaPt.y, 16 + rp * globeMetrics.radius * 0.38, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(219, 13, 117, ${(1 - rp) * 0.38 * a})`;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
          }

          // Sweeping pink ribbons carrying flying envelopes to all 8 global peers
          GLOBAL_PEERS.forEach((peer, idx) => {
            const pPt = getGeo(peer.lon, peer.lat);
            if (!pPt.visible) return;
            const delay = idx * 0.14;
            const arcT = Math.max(0, Math.min(1, (st - delay) / 0.95));
            const easeT = easeOutCubic(arcT);

            if (arcT > 0.02) {
              const lift = 22 + (idx % 3) * 14;
              ctx.save();
              ctx.globalAlpha = a;
              const { mx, my } = drawQuadraticArc(ctx, indiaPt.x, indiaPt.y, pPt.x, pPt.y, lift);
              ctx.strokeStyle = peer.isCandidate
                ? "rgba(219, 13, 117, 0.52)"
                : "rgba(219, 13, 117, 0.30)";
              ctx.lineWidth = peer.isCandidate ? 3.0 : 2.1;
              ctx.lineCap = "round";
              ctx.stroke();
              ctx.restore();

              if (arcT < 0.99) {
                const envPt = evalQuadBezier(indiaPt.x, indiaPt.y, mx, my, pPt.x, pPt.y, easeT);
                drawEnvelopeIcon(ctx, envPt.x, envPt.y, 1.25, peer.isCandidate, a);
              }
            }

            // Large standalone Person icon (NO circle!)
            drawStandalonePerson(
              ctx,
              pPt.x,
              pPt.y,
              isDesktop ? 30 : 20,
              peer.isCandidate ? "#134371" : "#2B4563",
              a
            );

            // Standalone Field icon floating beside right shoulder (NO circle!)
            drawStandaloneFieldIcon(
              ctx,
              peer.field,
              pPt.x + 18 * uiScale,
              pPt.y - 10 * uiScale,
              15 * uiScale,
              peer.isCandidate ? "#DB0D75" : "#134371",
              a
            );

            if (arcT > 0.9) {
              const pop = easeOutBack(Math.min(1, (st - delay - 0.78) / 0.32));
              drawEnvelopeIcon(ctx, pPt.x, pPt.y - 24 * uiScale, pop * uiScale, peer.isCandidate, a);
            }
          });

          // Large standalone India Learner Person icon
          drawStandalonePerson(ctx, indiaPt.x, indiaPt.y, isDesktop ? 40 : 26, "#134371", a);

          const bScale = easeOutBack(Math.min(1, st / 0.42));
          drawSpeechBubble(ctx, indiaPt.x, indiaPt.y - 24 * uiScale, "Need Security Audit", {
            tailSide: "bottom",
            bg: "#FFFFFF",
            border: "#DB0D75",
            textColor: "#134371",
            fontSize: isDesktop ? 11.5 : 9.2,
            fontWeight: 800,
            alpha: a,
            scale: bScale,
            minLeft: minBubbleX,
            maxRight: maxBubbleX,
          });
        }

        // ---- STAGE 2 (5.0 -> 8.4s): Smart Filter & Expert Reply on Flat Map ----
        if (cycleTime >= 5.0 && cycleTime < 8.4 && indiaPt.visible) {
          const st = cycleTime - 5.0;
          const enter = Math.min(1, st / 0.35);
          const exit = Math.min(1, (3.4 - st) / 0.35);
          const a = sFade * enter * exit;
          const locked = st >= 1.5;

          GLOBAL_PEERS.forEach((peer) => {
            const pPt = getGeo(peer.lon, peer.lat);
            if (!pPt.visible) return;

            if (!peer.isCandidate) {
              drawStandalonePerson(ctx, pPt.x, pPt.y, isDesktop ? 21 : 15, "#7A91A8", a * 0.22);
              return;
            }

            const isHeroMatch = locked && peer.isTopMatch;
            const peerAlpha = locked && !peer.isTopMatch ? a * 0.34 : a;

            if (isHeroMatch) {
              ctx.save();
              ctx.globalAlpha = a;
              const { mx, my } = drawQuadraticArc(ctx, indiaPt.x, indiaPt.y, pPt.x, pPt.y, 38);
              ctx.strokeStyle = "rgba(219, 13, 117, 0.26)";
              ctx.lineWidth = 8.5;
              ctx.lineCap = "round";
              ctx.stroke();

              ctx.strokeStyle = "#DB0D75";
              ctx.lineWidth = 3.0;
              ctx.stroke();

              const ptOut = evalQuadBezier(indiaPt.x, indiaPt.y, mx, my, pPt.x, pPt.y, (st * 0.95) % 1);
              const ptIn = evalQuadBezier(pPt.x, pPt.y, mx, my, indiaPt.x, indiaPt.y, (st * 0.95 + 0.5) % 1);
              drawEnvelopeIcon(ctx, ptIn.x, ptIn.y, 1.05, true, a);
              ctx.beginPath();
              ctx.arc(ptOut.x, ptOut.y, 4.2, 0, Math.PI * 2);
              ctx.fillStyle = "#FFFFFF";
              ctx.fill();
              ctx.strokeStyle = "#DB0D75";
              ctx.lineWidth = 1.8;
              ctx.stroke();
              ctx.restore();
            } else {
              ctx.save();
              ctx.globalAlpha = peerAlpha * 0.5;
              drawQuadraticArc(ctx, indiaPt.x, indiaPt.y, pPt.x, pPt.y, 24);
              ctx.strokeStyle = "rgba(19, 67, 113, 0.52)";
              ctx.lineWidth = 1.5;
              ctx.setLineDash([5, 5]);
              ctx.stroke();
              ctx.restore();
            }

            if (isHeroMatch) {
              const pulseR = 23 + Math.sin(timeSec * 7.5) * 4;
              ctx.save();
              ctx.globalAlpha = a;
              ctx.beginPath();
              ctx.arc(pPt.x, pPt.y, pulseR, 0, Math.PI * 2);
              ctx.strokeStyle = "rgba(219, 13, 117, 0.45)";
              ctx.lineWidth = 2;
              ctx.stroke();
              ctx.restore();
            }

            drawStandalonePerson(
              ctx,
              pPt.x,
              pPt.y,
              isHeroMatch ? (isDesktop ? 44 : 28) : (isDesktop ? 32 : 21),
              isHeroMatch ? "#DB0D75" : "#134371",
              peerAlpha
            );

            drawStandaloneFieldIcon(
              ctx,
              peer.field,
              pPt.x + (isHeroMatch ? 24 : 20) * uiScale,
              pPt.y - 12 * uiScale,
              (isHeroMatch ? 19 : 16) * uiScale,
              isHeroMatch ? "#134371" : "#DB0D75",
              peerAlpha
            );

            if (!locked) {
              drawReadingDots(ctx, pPt.x, pPt.y - 28 * uiScale, timeSec, peerAlpha);
            } else if (isHeroMatch) {
              const replyPop = easeOutBack(Math.min(1, (st - 1.5) / 0.38));
              drawSpeechBubble(ctx, pPt.x, pPt.y - 24 * uiScale, "I can help! Join live?", {
                tailSide: "bottom",
                bg: "#134371",
                border: "#DB0D75",
                textColor: "#FFFFFF",
                fontSize: isDesktop ? 11.5 : 9.2,
                fontWeight: 700,
                alpha: a,
                scale: replyPop,
                minLeft: minBubbleX,
                maxRight: maxBubbleX,
              });
            }
          });

          drawStandalonePerson(ctx, indiaPt.x, indiaPt.y, isDesktop ? 40 : 26, "#134371", a);
        }

        // ---- STAGE 3 (8.4 -> 13.2s): Short Live Conversation Between Two Large People (Map HIDDEN) ----
        if (cycleTime >= 8.4 && cycleTime < 13.2) {
          const st = cycleTime - 8.4;
          const enter = easeOutCubic(Math.min(1, st / 0.5));
          const exit = Math.min(1, (4.8 - st) / 0.42);
          const a = sFade * enter * exit;

          const spread = isDesktop
            ? Math.min(stageW * 0.38, 198) * (0.72 + 0.28 * enter)
            : Math.min(stageW * 0.36, 132) * (0.72 + 0.28 * enter);
          const leftX = stageCx - spread;
          const rightX = stageCx + spread;
          const peopleY = stageCy + (isDesktop ? 18 : 16);
          const meetY = stageCy - (isDesktop ? 118 : 82);
          const personSz = isDesktop ? 68 : 44;
          const labelOffset = isDesktop ? 49 : 34;

          for (let i = 0; i < 2; i++) {
            const rp = (timeSec * 0.45 + i * 0.5) % 1;
            ctx.save();
            ctx.beginPath();
            ctx.arc(stageCx, meetY, (18 + rp * 44) * uiScale, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(219, 13, 117, ${(1 - rp) * 0.24 * a})`;
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.restore();
          }

          const barOffsets = [-68, -56, -44, -32, 32, 44, 56, 68].map((d) => d * uiScale);
          ctx.save();
          ctx.globalAlpha = a;
          barOffsets.forEach((dx, idx) => {
            const bx = stageCx + dx;
            const amp = (4 + Math.abs(Math.sin(timeSec * 7.4 + idx * 0.85)) * 15) * uiScale;
            ctx.fillStyle = idx % 2 === 0 ? "#DB0D75" : "#134371";
            ctx.beginPath();
            ctx.roundRect(bx - 2.2 * uiScale, meetY - amp, 4.4 * uiScale, amp * 2, 2.2);
            ctx.fill();
          });
          ctx.restore();

          drawStandaloneFieldIcon(ctx, "meet", stageCx, meetY, isDesktop ? 30 : 21, "#DB0D75", a);

          ctx.save();
          ctx.globalAlpha = a * 0.34;
          drawQuadraticArc(ctx, leftX + 22 * uiScale, peopleY + 22 * uiScale, rightX - 22 * uiScale, peopleY + 22 * uiScale, -54 * uiScale);
          ctx.strokeStyle = "#DB0D75";
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 6]);
          ctx.stroke();
          drawQuadraticArc(ctx, rightX - 22 * uiScale, peopleY - 10 * uiScale, leftX + 22 * uiScale, peopleY - 10 * uiScale, 92 * uiScale);
          ctx.strokeStyle = "#134371";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 6]);
          ctx.stroke();
          ctx.restore();

          const orbT1 = (st * 0.45) % 1;
          const orbT2 = (st * 0.45 + 0.5) % 1;
          const orbA = evalQuadBezier(leftX + 22 * uiScale, peopleY + 22 * uiScale, stageCx, peopleY + 72 * uiScale, rightX - 22 * uiScale, peopleY + 22 * uiScale, orbT1);
          const orbB = evalQuadBezier(rightX - 22 * uiScale, peopleY + 22 * uiScale, stageCx, peopleY + 72 * uiScale, leftX + 22 * uiScale, peopleY + 22 * uiScale, orbT2);
          [
            { pt: orbA, c: "#DB0D75" },
            { pt: orbB, c: "#134371" },
          ].forEach(({ pt, c }) => {
            ctx.save();
            ctx.globalAlpha = a;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 7.5 * uiScale, 0, Math.PI * 2);
            ctx.fillStyle = c === "#DB0D75" ? "rgba(219, 13, 117, 0.24)" : "rgba(19, 67, 113, 0.20)";
            ctx.fill();
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 3.8 * uiScale, 0, Math.PI * 2);
            ctx.fillStyle = c;
            ctx.fill();
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 1.5 * uiScale, 0, Math.PI * 2);
            ctx.fillStyle = "#FFFFFF";
            ctx.fill();
            ctx.restore();
          });

          drawStandalonePerson(ctx, leftX, peopleY, personSz, "#134371", a);
          ctx.save();
          ctx.globalAlpha = a;
          ctx.font = `800 ${isDesktop ? 10.5 : 8.5}px Inter, system-ui, sans-serif`;
          ctx.textAlign = "center";
          ctx.fillStyle = "#134371";
          ctx.fillText("LEARNER", leftX, peopleY + labelOffset);
          ctx.restore();

          drawStandalonePerson(ctx, rightX, peopleY, personSz, "#DB0D75", a);
          drawStandaloneFieldIcon(ctx, "security", rightX + 34 * uiScale, peopleY - 22 * uiScale, isDesktop ? 22 : 15, "#134371", a);
          ctx.save();
          ctx.globalAlpha = a;
          ctx.font = `800 ${isDesktop ? 10.5 : 8.5}px Inter, system-ui, sans-serif`;
          ctx.textAlign = "center";
          ctx.fillStyle = "#DB0D75";
          ctx.fillText("EXPERT", rightX, peopleY + labelOffset);
          ctx.restore();

          if (st >= 0.45) {
            const m1Scale = easeOutBack(Math.min(1, (st - 0.45) / 0.36));
            drawSpeechBubble(
              ctx,
              leftX + (isDesktop ? 36 : 22),
              peopleY - (isDesktop ? 26 : 18),
              isDesktop ? "How do we fix JWT & IDOR flaws?" : "Fix JWT & IDOR?",
              {
                tailSide: "left",
                bg: "#FFFFFF",
                border: "#134371",
                textColor: "#134371",
                fontSize: isDesktop ? 12.5 : 9.5,
                fontWeight: 600,
                alpha: a,
                scale: m1Scale,
                minLeft: minBubbleX,
                maxRight: maxBubbleX,
              }
            );
          }

          if (st >= 1.65) {
            const m2Scale = easeOutBack(Math.min(1, (st - 1.65) / 0.36));
            drawSpeechBubble(
              ctx,
              rightX - (isDesktop ? 36 : 22),
              peopleY + (isDesktop ? 26 : 18),
              isDesktop ? "Joining Meet — let's patch it live!" : "Joining Meet live!",
              {
                tailSide: "right",
                bg: "#134371",
                border: "#DB0D75",
                textColor: "#FFFFFF",
                fontSize: isDesktop ? 12.5 : 9.5,
                fontWeight: 600,
                alpha: a,
                scale: m2Scale,
                minLeft: minBubbleX,
                maxRight: maxBubbleX,
              }
            );
          }
        }

        // ---- STAGE 4 (13.45 -> 16.2s): Multiple Global Connections on Flat Map ----
        if (cycleTime >= 13.45 && cycleTime < 16.2) {
          const st = cycleTime - 13.45;
          const enter = Math.min(1, st / 0.35);
          const exit = Math.min(1, (2.75 - st) / 0.35);
          const a = sFade * enter * exit;

          MULTI_WAVE_LINKS.forEach((lk, idx) => {
            const fromGeo = PEER_BY_ID[lk.fromId];
            const toGeo = PEER_BY_ID[lk.toId];
            if (!fromGeo || !toGeo) return;
            const p1 = getGeo(fromGeo.lon, fromGeo.lat);
            const p2 = getGeo(toGeo.lon, toGeo.lat);
            if (!p1.visible || !p2.visible) return;

            const progress = Math.max(0, Math.min(1, (st - lk.delay) / 0.85));
            const easeP = easeOutCubic(progress);
            const isPink = idx % 2 === 0;

            if (progress > 0.02) {
              ctx.save();
              ctx.globalAlpha = a * 0.88;
              const { mx, my } = drawQuadraticArc(ctx, p1.x, p1.y, p2.x, p2.y, 26 + (idx % 2) * 18);
              ctx.strokeStyle = isPink ? "rgba(219, 13, 117, 0.56)" : "rgba(19, 67, 113, 0.45)";
              ctx.lineWidth = isPink ? 3.0 : 2.3;
              ctx.lineCap = "round";
              ctx.stroke();

              const envPt = evalQuadBezier(p1.x, p1.y, mx, my, p2.x, p2.y, (st * 0.8 + idx * 0.21) % 1);
              drawEnvelopeIcon(ctx, envPt.x, envPt.y, 1.0, isPink, a);
              ctx.restore();
            }

            drawStandalonePerson(ctx, p1.x, p1.y, isDesktop ? 30 : 20, isPink ? "#DB0D75" : "#134371", a);
            drawStandalonePerson(ctx, p2.x, p2.y, isDesktop ? 30 : 20, isPink ? "#134371" : "#DB0D75", a);

            if (lk.microLabel && easeP > 0.78) {
              const pop = easeOutBack(Math.min(1, (st - lk.delay - 0.62) / 0.34));
              drawSpeechBubble(ctx, p2.x, p2.y - 20 * uiScale, lk.microLabel, {
                tailSide: "bottom",
                bg: isPink ? "#134371" : "#FFFFFF",
                border: isPink ? "#DB0D75" : "#134371",
                textColor: isPink ? "#FFFFFF" : "#134371",
                fontSize: isDesktop ? 10.5 : 8.5,
                fontWeight: 700,
                alpha: a,
                scale: pop,
                minLeft: minBubbleX,
                maxRight: maxBubbleX,
              });
            }
          });
        }

        // ---- STAGE 5 (16.2 -> 22.0s): Interconnected People-with-Different-Skills Matching Web (Map HIDDEN) ----
        if (cycleTime >= 16.2 && cycleTime < 22.0) {
          const st = cycleTime - 16.2;
          const enter = easeOutCubic(Math.min(1, st / 0.6));
          const exit = Math.min(1, (5.8 - st) / 0.45);
          const a = sFade * enter * exit;

          const gW = stageW * 0.48;
          const gH = stageH * 0.46;

          const peopleCoords = WEB_PEOPLE.map((p, idx) => {
            const driftX = reducedMotion ? 0 : Math.sin(timeSec * 1.1 + idx * 1.3) * 2.5;
            const driftY = reducedMotion ? 0 : Math.cos(timeSec * 0.95 + idx * 1.7) * 2.5;
            return {
              x: stageCx + p.nx * gW * (0.22 + 0.78 * enter) + driftX,
              y: stageCy + p.ny * gH * (0.22 + 0.78 * enter) + driftY,
              field: p.field,
              isExpert: p.isExpert,
              isCore: Boolean(p.isCore),
            };
          });

          // Draw cross-connecting web links directly between people
          WEB_LINKS.forEach(([u, v], idx) => {
            const p1 = peopleCoords[u];
            const p2 = peopleCoords[v];
            const isSameSkill = p1.field === p2.field;

            ctx.save();
            ctx.globalAlpha = a * (isSameSkill ? 0.68 : 0.34);
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = isSameSkill ? "#DB0D75" : "#134371";
            ctx.lineWidth = isSameSkill ? 2.0 : 1.4;
            ctx.stroke();

            if (!reducedMotion) {
              const pt = (st * 0.55 + idx * 0.17) % 1;
              const px = p1.x + (p2.x - p1.x) * pt;
              const py = p1.y + (p2.y - p1.y) * pt;
              ctx.globalAlpha = a * (isSameSkill ? 0.95 : 0.72);
              ctx.beginPath();
              ctx.arc(px, py, isSameSkill ? 4.2 : 3.0, 0, Math.PI * 2);
              ctx.fillStyle = isSameSkill ? "#DB0D75" : "#134371";
              ctx.fill();
              ctx.beginPath();
              ctx.arc(px, py, isSameSkill ? 1.8 : 1.2, 0, Math.PI * 2);
              ctx.fillStyle = "#FFFFFF";
              ctx.fill();
            }
            ctx.restore();
          });

          // Subtle pulsing match rings behind active matched core people
          if (!reducedMotion) {
            for (let idx = 0; idx < 5; idx++) {
              const pc = peopleCoords[idx];
              const rp = (timeSec * 0.45 + idx * 0.22) % 1;
              ctx.save();
              ctx.beginPath();
              ctx.arc(pc.x, pc.y, (16 + rp * 22) * uiScale, 0, Math.PI * 2);
              ctx.strokeStyle = `rgba(${pc.isExpert ? "219, 13, 117" : "19, 67, 113"}, ${(1 - rp) * 0.26 * a})`;
              ctx.lineWidth = 1.5;
              ctx.stroke();
              ctx.restore();
            }
          }

          // Render all 12 standalone People icons + their standalone skill icons beside their shoulder
          peopleCoords.forEach((p) => {
            const personSz = p.isCore
              ? isDesktop
                ? 34
                : 23
              : isDesktop
              ? 28
              : 19;
            const iconSz = (p.isCore ? 17 : 14.5) * uiScale;
            const offsetX = (p.isCore ? 21 : 17.5) * uiScale;
            const offsetY = (p.isCore ? 12 : 10) * uiScale;

            drawStandalonePerson(
              ctx,
              p.x,
              p.y,
              personSz,
              p.isExpert ? "#DB0D75" : "#134371",
              a
            );
            drawStandaloneFieldIcon(
              ctx,
              p.field,
              p.x + offsetX,
              p.y - offsetY,
              iconSz,
              p.isExpert ? "#134371" : "#DB0D75",
              a
            );
          });
        }
      }

      // -----------------------------------------------------------
      // SCROLL-DOWN 110-NODE 3D KNOWLEDGE GRAPH GLOBE (sm > 0.01)
      // -----------------------------------------------------------
      if (sm > 0.01) {
        const sphereFade = sm * masterFade * (isDesktop ? 1 : 0.48);
        const rotY = reducedMotion ? 0.4 : timeSec * 0.22;
        const cosY = Math.cos(rotY);
        const sinY = Math.sin(rotY);
        const cosX = Math.cos(SPHERE_TILT_X);
        const sinX = Math.sin(SPHERE_TILT_X);

        const projected = kgSphere.nodes.map((sn) =>
          projectSpherePoint(
            sn,
            globeMetrics.cx,
            globeMetrics.cy,
            globeMetrics.radius,
            cosY,
            sinY,
            cosX,
            sinX
          )
        );

        // Ocean-ice translucent sphere backdrop + rim
        ctx.save();
        const bgGrad = ctx.createRadialGradient(
          globeMetrics.cx - globeMetrics.radius * 0.22,
          globeMetrics.cy - globeMetrics.radius * 0.22,
          globeMetrics.radius * 0.08,
          globeMetrics.cx,
          globeMetrics.cy,
          globeMetrics.radius
        );
        bgGrad.addColorStop(0, `rgba(235, 243, 250, ${0.30 * sphereFade})`);
        bgGrad.addColorStop(0.66, `rgba(200, 216, 230, ${0.24 * sphereFade})`);
        bgGrad.addColorStop(1, `rgba(19, 67, 113, ${0.14 * sphereFade})`);

        ctx.beginPath();
        ctx.arc(globeMetrics.cx, globeMetrics.cy, globeMetrics.radius, 0, Math.PI * 2);
        ctx.fillStyle = bgGrad;
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = `rgba(19, 67, 113, ${0.20 * sphereFade})`;
        ctx.stroke();
        ctx.restore();

        // Dense geodesic Knowledge Graph edges
        ctx.save();
        for (let i = 0; i < kgSphere.edges.length; i++) {
          const se = kgSphere.edges[i];
          const a = projected[se.from];
          const b = projected[se.to];
          const depthFactor = (a.depthNorm + b.depthNorm) * 0.5;
          const eAlpha = sphereFade * (0.13 + depthFactor * 0.34);
          if (eAlpha <= 0.015) continue;

          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = se.isAccent
            ? `rgba(219, 13, 117, ${eAlpha})`
            : `rgba(19, 67, 113, ${eAlpha})`;
          ctx.lineWidth = se.isAccent ? 1.25 : 0.85;
          ctx.stroke();
        }
        ctx.restore();

        // Traveling knowledge pulses
        for (let i = 0; i < kgSphere.nodes.length; i++) {
          const floor = kgSphere.nodes[i].isHub ? 0.35 : 0.16;
          kgSphere.nodes[i].activation = Math.max(floor, kgSphere.nodes[i].activation - dt * 0.72);
        }

        for (let i = 0; i < kgSphere.pulses.length; i++) {
          const sp = kgSphere.pulses[i];
          if (!reducedMotion) {
            sp.t += dt * sp.speed;
            if (sp.t >= 1) {
              const finished = kgSphere.edges[sp.edgeIdx];
              if (finished && kgSphere.nodes[finished.to]) {
                kgSphere.nodes[finished.to].activation = 1;
              }
              sp.t = 0;
              sp.edgeIdx = (sp.edgeIdx + 1 + (i % 3)) % kgSphere.edges.length;
            }
          }
          const se = kgSphere.edges[sp.edgeIdx];
          if (!se) continue;
          const a = projected[se.from];
          const b = projected[se.to];
          const px = a.x + (b.x - a.x) * sp.t;
          const py = a.y + (b.y - a.y) * sp.t;
          const depthFactor = a.depthNorm + (b.depthNorm - a.depthNorm) * sp.t;
          const pAlpha = sphereFade * (0.22 + depthFactor * 0.65);

          ctx.beginPath();
          ctx.arc(px, py, 2.0 + depthFactor * 1.4, 0, Math.PI * 2);
          ctx.fillStyle = sp.isAccent
            ? `rgba(219, 13, 117, ${pAlpha})`
            : `rgba(19, 67, 113, ${pAlpha})`;
          ctx.fill();
        }

        // Depth-sorted 3D beveled topic hubs & mentor/learner nodes
        const order = projected.map((_, idx) => idx).sort((u, v) => projected[u].z - projected[v].z);
        for (const idx of order) {
          const sn = kgSphere.nodes[idx];
          const pt = projected[idx];
          const nAlpha = sphereFade * (0.20 + pt.depthNorm * 0.56);
          if (nAlpha <= 0.02) continue;

          if (sn.isHub) {
            const hubSize = (6.8 + pt.depthNorm * 4.2 + sn.activation * 1.1) * Math.min(1, sm * 1.15);
            drawMini3DHubBlock(ctx, pt.x, pt.y, hubSize, Math.min(0.92, nAlpha * 1.2));
          } else {
            const baseR = (2.4 + pt.depthNorm * 2.5 + sn.activation * 1.0) * Math.min(1, sm * 1.15);
            const isHot = sn.activation > 0.55;
            ctx.save();
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, baseR, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.95, nAlpha * 1.4)})`;
            ctx.fill();
            ctx.lineWidth = 1.3;
            ctx.strokeStyle = isHot
              ? `rgba(219, 13, 117, ${Math.min(0.9, nAlpha * 1.35)})`
              : `rgba(19, 67, 113, ${Math.min(0.85, nAlpha * 1.25)})`;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(pt.x, pt.y, Math.max(1.0, baseR * 0.36), 0, Math.PI * 2);
            ctx.fillStyle = isHot
              ? `rgba(219, 13, 117, ${Math.min(0.9, nAlpha * 1.3)})`
              : `rgba(19, 67, 113, ${Math.min(0.8, nAlpha * 1.15)})`;
            ctx.fill();
            ctx.restore();
          }
        }
      }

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
      window.removeEventListener("scroll", updateScrollTarget);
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
