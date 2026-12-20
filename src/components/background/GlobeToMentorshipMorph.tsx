import type React from "react";
import { useEffect, useRef } from "react";

interface GlobeToMentorshipMorphProps {
  active: boolean;
  onGlobeVisibilityChange?: (visible: boolean) => void;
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

interface KgHub {
  id: string;
  field: FieldKind;
  nx: number;
  ny: number;
}

interface KgLeaf {
  id: string;
  hubIdx: number;
  nx: number;
  ny: number;
  isExpert: boolean;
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

const CYCLE_DURATION = 20.0;
const SPHERE_NODE_COUNT = 110;
const SPHERE_PULSE_COUNT = 36;
const SPHERE_TILT_X = 0.31;
const DEG = Math.PI / 180;

// India anchor matching the amCharts globe orientation (rotationX: -76, rotationY: -18)
const INDIA_GEO = { id: "in", lon: 78.96, lat: 20.59 };

// Peers positioned across the India-centered front hemisphere (matching Image 2)
const GLOBAL_PEERS: GeoPeer[] = [
  { id: "de", lon: 10.45, lat: 51.16, field: "security", isCandidate: true, isTopMatch: true, bubbleSide: "right" },
  { id: "uk", lon: -1.5, lat: 52.8, field: "security", isCandidate: true, isTopMatch: false, bubbleSide: "top" },
  { id: "ae", lon: 54.4, lat: 24.4, field: "ai", isCandidate: false, isTopMatch: false, bubbleSide: "left" },
  { id: "sg", lon: 103.8, lat: 1.35, field: "security", isCandidate: true, isTopMatch: false, bubbleSide: "top" },
  { id: "jp", lon: 138.2, lat: 36.2, field: "code", isCandidate: false, isTopMatch: false, bubbleSide: "left" },
  { id: "au", lon: 133.8, lat: -25.3, field: "blockchain", isCandidate: false, isTopMatch: false, bubbleSide: "left" },
  { id: "kz", lon: 66.9, lat: 48.0, field: "ai", isCandidate: false, isTopMatch: false, bubbleSide: "top" },
];

const PEER_BY_ID: Record<string, { lon: number; lat: number }> = {
  in: INDIA_GEO,
  ...Object.fromEntries(GLOBAL_PEERS.map((p) => [p.id, { lon: p.lon, lat: p.lat }])),
};

// 4 simultaneous global connections (Stage 4)
const MULTI_WAVE_LINKS: MultiWaveLink[] = [
  { fromId: "in", toId: "de", field: "security", delay: 0.0, microLabel: "Audit Live" },
  { fromId: "in", toId: "jp", field: "ai", delay: 0.25, microLabel: "AI Agent?" },
  { fromId: "in", toId: "au", field: "blockchain", delay: 0.45, microLabel: "Solidity Fix" },
  { fromId: "ae", toId: "sg", field: "security", delay: 0.65 },
];

// 5 standalone Field-Icon Knowledge Graph hubs (Stage 5)
const KG_HUBS: KgHub[] = [
  { id: "security", field: "security", nx: -0.46, ny: -0.34 },
  { id: "ai", field: "ai", nx: 0.44, ny: -0.32 },
  { id: "blockchain", field: "blockchain", nx: 0.0, ny: 0.02 },
  { id: "code", field: "code", nx: -0.44, ny: 0.38 },
  { id: "meet", field: "meet", nx: 0.44, ny: 0.36 },
];

// 8 standalone orbiting Person nodes (Stage 5)
const KG_LEAVES: KgLeaf[] = [
  { id: "l0", hubIdx: 0, nx: -0.82, ny: -0.60, isExpert: true },
  { id: "l1", hubIdx: 0, nx: -0.14, ny: -0.66, isExpert: false },
  { id: "l2", hubIdx: 1, nx: 0.16, ny: -0.64, isExpert: true },
  { id: "l3", hubIdx: 1, nx: 0.80, ny: -0.54, isExpert: false },
  { id: "l4", hubIdx: 2, nx: -0.78, ny: 0.02, isExpert: true },
  { id: "l5", hubIdx: 2, nx: 0.78, ny: 0.04, isExpert: true },
  { id: "l6", hubIdx: 3, nx: -0.76, ny: 0.68, isExpert: false },
  { id: "l7", hubIdx: 4, nx: 0.78, ny: 0.64, isExpert: true },
];

function getMatchingGlobeMetrics(w: number, h: number) {
  const isLg = w >= 1024;
  const isSm = w >= 640;
  const size = isLg ? 820 : isSm ? 680 : 520;
  const rightOffset = isLg ? -40 : isSm ? -80 : -96;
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
 * orthographic globe when mounted, with a clean spherical orthographic fallback.
 */
function projectGeoPoint(
  lon: number,
  lat: number,
  containerEl: HTMLDivElement | null | undefined,
  chart: any,
  fallback: { cx: number; cy: number; radius: number }
): GeoScreenPoint {
  if (chart && containerEl && typeof chart.convert === "function") {
    try {
      const rawRotX = chart.get("rotationX");
      const rawRotY = chart.get("rotationY");
      const rotX = typeof rawRotX === "number" && Number.isFinite(rawRotX) ? rawRotX : -76;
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

      const pt = chart.convert({ longitude: lon, latitude: lat });
      if (pt && Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
        const rect = containerEl.getBoundingClientRect();
        return {
          x: rect.left + pt.x,
          y: rect.top + pt.y,
          visible: true,
        };
      }
    } catch {
      // Fall through to deterministic orthographic math
    }
  }

  // Fallback orthographic projection centered around (-76, -18) -> lon0 = 76E, lat0 = 18N
  const lon0 = 76 * DEG;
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

  // Soft elevation shadow
  ctx.shadowColor = "rgba(19, 67, 113, 0.24)";
  ctx.shadowBlur = Math.max(8, size * 0.28);
  ctx.shadowOffsetY = Math.max(2, size * 0.08);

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

  ctx.shadowColor = "rgba(19, 67, 113, 0.16)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;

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
  ctx.shadowColor = "rgba(19, 67, 113, 0.18)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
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
  ctx.shadowColor = "rgba(19, 67, 113, 0.14)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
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
 * 20-second Mentorship storytelling loop anchored to the India-centered amCharts globe
 * (matching the sweeping pink flow of the Home globe), using LARGE standalone vector
 * Person & Field icons (NO circle covers!), flying envelopes, and crisp short messages
 * & live 2-message Learner <-> Expert conversation.
 *
 * Scroll-down morphs into the dense rotating 110-node 3D Knowledge Graph Globe.
 */
export function GlobeToMentorshipMorph({
  active,
  onGlobeVisibilityChange,
  globeContainerRef,
  globeChartRef,
}: GlobeToMentorshipMorphProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRef = useRef(active);
  const callbackRef = useRef(onGlobeVisibilityChange);
  const containerPropRef = useRef(globeContainerRef);
  const chartPropRef = useRef(globeChartRef);
  const fadeRef = useRef(active ? 1 : 0);
  const targetScrollRef = useRef(0);
  const scrollMorphRef = useRef(0);
  const lastGlobeVisRef = useRef<boolean | null>(null);
  const storyClockRef = useRef(0);

  useEffect(() => {
    callbackRef.current = onGlobeVisibilityChange;
  }, [onGlobeVisibilityChange]);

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
      lastGlobeVisRef.current = null;
      if (typeof window !== "undefined" && window.scrollY < 40) {
        targetScrollRef.current = 0;
        scrollMorphRef.current = 0;
      }
    } else {
      lastGlobeVisRef.current = null;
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
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let globeMetrics = getMatchingGlobeMetrics(width, height);
    const kgSphere = buildFibonacciKgSphere(SPHERE_NODE_COUNT);

    const updateScrollTarget = () => {
      targetScrollRef.current = Math.max(0, Math.min(1, (window.scrollY - 60) / 300));
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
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

    const reportGlobeVis = (visible: boolean) => {
      if (!activeRef.current) return;
      if (lastGlobeVisRef.current !== visible) {
        lastGlobeVisRef.current = visible;
        callbackRef.current?.(visible);
      }
    };

    const tick = (now: number) => {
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
        rafId = requestAnimationFrame(tick);
        return;
      }

      if (activeRef.current && !reducedMotion) {
        storyClockRef.current = (storyClockRef.current + dt) % CYCLE_DURATION;
      }
      const cycleTime = reducedMotion ? 9.5 : storyClockRef.current;
      const sm = easeInOutCubic(Math.max(0, Math.min(1, scrollMorphRef.current)));
      const flatAlpha = Math.max(0, 1 - sm * 2.4) * masterFade;

      const isDesktop = width >= 1024;
      const stageAlpha = isDesktop ? 1 : 0.22;
      const timeSec = now * 0.001;

      // Sync amCharts World Globe visibility with story stages & scroll
      if (sm > 0.08) {
        reportGlobeVis(false);
      } else if (cycleTime < 7.5 || (cycleTime >= 12.5 && cycleTime < 16.0)) {
        reportGlobeVis(true);
      } else {
        reportGlobeVis(false);
      }

      const stageCx = isDesktop ? width * 0.74 : globeMetrics.cx;
      const stageCy = height * 0.50;
      const stageW = isDesktop ? Math.min(width * 0.44, 560) : width * 0.76;
      const stageH = Math.min(height * 0.66, 480);

      const containerEl = containerPropRef.current?.current;
      const chart = chartPropRef.current?.current;

      const getGeo = (lon: number, lat: number) =>
        projectGeoPoint(lon, lat, containerEl, chart, globeMetrics);

      const minBubbleX = isDesktop ? width * 0.49 : 16;
      const maxBubbleX = width - 16;

      // -----------------------------------------------------------
      // HERO STORY STAGES (when not scrolled down into 3D KG Globe)
      // -----------------------------------------------------------
      if (flatAlpha > 0.02) {
        const sFade = flatAlpha * stageAlpha;
        const indiaPt = getGeo(INDIA_GEO.lon, INDIA_GEO.lat);

        // ---- STAGE 1 (0.0 -> 4.0s): Broadcast Message from India (Globe VISIBLE) ----
        if (cycleTime < 4.0 && indiaPt.visible) {
          const st = cycleTime;
          const enter = Math.min(1, st / 0.4);
          const exit = Math.min(1, (4.0 - st) / 0.38);
          const a = sFade * enter * exit;

          // Subtle pulsing fuchsia broadcast rings around India
          for (let r = 0; r < 2; r++) {
            const rp = (st * 0.65 + r * 0.5) % 1;
            ctx.save();
            ctx.beginPath();
            ctx.arc(indiaPt.x, indiaPt.y, 18 + rp * globeMetrics.radius * 0.46, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(219, 13, 117, ${(1 - rp) * 0.38 * a})`;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
          }

          // Sweeping pink translucent ribbons carrying large flying envelopes
          GLOBAL_PEERS.forEach((peer, idx) => {
            const pPt = getGeo(peer.lon, peer.lat);
            if (!pPt.visible) return;
            const delay = idx * 0.16;
            const arcT = Math.max(0, Math.min(1, (st - delay) / 1.05));
            const easeT = easeOutCubic(arcT);

            if (arcT > 0.02) {
              const lift = 28 + (idx % 3) * 16;
              ctx.save();
              ctx.globalAlpha = a;
              const { mx, my } = drawQuadraticArc(ctx, indiaPt.x, indiaPt.y, pPt.x, pPt.y, lift);
              ctx.strokeStyle = peer.isCandidate
                ? "rgba(219, 13, 117, 0.50)"
                : "rgba(219, 13, 117, 0.32)";
              ctx.lineWidth = peer.isCandidate ? 3.2 : 2.3;
              ctx.lineCap = "round";
              ctx.stroke();
              ctx.restore();

              // Larger crisp envelope flying along the sweeping ribbon
              if (arcT < 0.99) {
                const envPt = evalQuadBezier(indiaPt.x, indiaPt.y, mx, my, pPt.x, pPt.y, easeT);
                drawEnvelopeIcon(ctx, envPt.x, envPt.y, 1.3, peer.isCandidate, a);
              }
            }

            // Large standalone Person icon (NO circle!)
            drawStandalonePerson(
              ctx,
              pPt.x,
              pPt.y,
              isDesktop ? 28 : 19,
              peer.isCandidate ? "#134371" : "#2B4563",
              a
            );

            // Standalone Field icon floating beside right shoulder (NO circle!)
            if (isDesktop) {
              drawStandaloneFieldIcon(
                ctx,
                peer.field,
                pPt.x + 19,
                pPt.y - 10,
                16,
                peer.isCandidate ? "#DB0D75" : "#134371",
                a
              );
            }

            // Small arrived envelope pop beside peer once arc lands
            if (arcT > 0.9 && isDesktop) {
              const pop = easeOutBack(Math.min(1, (st - delay - 0.85) / 0.32));
              drawEnvelopeIcon(ctx, pPt.x, pPt.y - 26, pop * 1.05, peer.isCandidate, a);
            }
          });

          // Large standalone India Learner Person icon
          drawStandalonePerson(ctx, indiaPt.x, indiaPt.y, isDesktop ? 38 : 24, "#134371", a);

          // Crisp short message speech bubble above India
          if (isDesktop) {
            const bScale = easeOutBack(Math.min(1, st / 0.42));
            drawSpeechBubble(ctx, indiaPt.x, indiaPt.y - 24, "Need Security Audit", {
              tailSide: "bottom",
              bg: "#FFFFFF",
              border: "#DB0D75",
              textColor: "#134371",
              fontSize: 11.5,
              fontWeight: 800,
              alpha: a,
              scale: bScale,
              minLeft: minBubbleX,
              maxRight: maxBubbleX,
            });
          }
        }

        // ---- STAGE 2 (4.0 -> 7.5s): Smart Filter & Expert Reply (Globe VISIBLE) ----
        if (cycleTime >= 4.0 && cycleTime < 7.5 && indiaPt.visible) {
          const st = cycleTime - 4.0;
          const enter = Math.min(1, st / 0.35);
          const exit = Math.min(1, (3.5 - st) / 0.35);
          const a = sFade * enter * exit;
          const locked = st >= 1.6;

          GLOBAL_PEERS.forEach((peer) => {
            const pPt = getGeo(peer.lon, peer.lat);
            if (!pPt.visible) return;

            if (!peer.isCandidate) {
              drawStandalonePerson(ctx, pPt.x, pPt.y, isDesktop ? 23 : 16, "#7A91A8", a * 0.22);
              return;
            }

            const isHeroMatch = locked && peer.isTopMatch;
            const peerAlpha = locked && !peer.isTopMatch ? a * 0.35 : a;

            if (isHeroMatch) {
              // Glowing sweeping ribbon connecting India <-> Germany
              ctx.save();
              ctx.globalAlpha = a;
              const { mx, my } = drawQuadraticArc(ctx, indiaPt.x, indiaPt.y, pPt.x, pPt.y, 40);
              ctx.strokeStyle = "rgba(219, 13, 117, 0.26)";
              ctx.lineWidth = 9;
              ctx.lineCap = "round";
              ctx.stroke();

              ctx.strokeStyle = "#DB0D75";
              ctx.lineWidth = 3.1;
              ctx.stroke();

              // Bidirectional message pulses
              const ptOut = evalQuadBezier(indiaPt.x, indiaPt.y, mx, my, pPt.x, pPt.y, (st * 0.95) % 1);
              const ptIn = evalQuadBezier(pPt.x, pPt.y, mx, my, indiaPt.x, indiaPt.y, (st * 0.95 + 0.5) % 1);
              drawEnvelopeIcon(ctx, ptIn.x, ptIn.y, 1.05, true, a);
              ctx.beginPath();
              ctx.arc(ptOut.x, ptOut.y, 4.4, 0, Math.PI * 2);
              ctx.fillStyle = "#FFFFFF";
              ctx.fill();
              ctx.strokeStyle = "#DB0D75";
              ctx.lineWidth = 1.8;
              ctx.stroke();
              ctx.restore();
            } else {
              ctx.save();
              ctx.globalAlpha = peerAlpha * 0.52;
              drawQuadraticArc(ctx, indiaPt.x, indiaPt.y, pPt.x, pPt.y, 26);
              ctx.strokeStyle = "rgba(19, 67, 113, 0.55)";
              ctx.lineWidth = 1.6;
              ctx.setLineDash([5, 5]);
              ctx.stroke();
              ctx.restore();
            }

            // Soft ground pulse ring around matched expert
            if (isHeroMatch) {
              const pulseR = 24 + Math.sin(timeSec * 7.5) * 4;
              ctx.save();
              ctx.globalAlpha = a;
              ctx.beginPath();
              ctx.arc(pPt.x, pPt.y, pulseR, 0, Math.PI * 2);
              ctx.strokeStyle = "rgba(219, 13, 117, 0.45)";
              ctx.lineWidth = 2;
              ctx.stroke();
              ctx.restore();
            }

            // Large standalone Expert Person icon (NO circle!)
            drawStandalonePerson(
              ctx,
              pPt.x,
              pPt.y,
              isHeroMatch ? (isDesktop ? 40 : 26) : (isDesktop ? 32 : 21),
              isHeroMatch ? "#DB0D75" : "#134371",
              peerAlpha
            );

            // Standalone Shield icon beside shoulder (NO circle!)
            if (isDesktop) {
              drawStandaloneFieldIcon(
                ctx,
                peer.field,
                pPt.x + (isHeroMatch ? 26 : 21),
                pPt.y - 12,
                isHeroMatch ? 20 : 17,
                isHeroMatch ? "#134371" : "#DB0D75",
                peerAlpha
              );
            }

            // Bouncing reading dots while filtering; reply bubble when matched
            if (isDesktop) {
              if (!locked) {
                drawReadingDots(ctx, pPt.x, pPt.y - 30, timeSec, peerAlpha);
              } else if (isHeroMatch) {
                const replyPop = easeOutBack(Math.min(1, (st - 1.6) / 0.38));
                drawSpeechBubble(ctx, pPt.x, pPt.y - 26, "I can help! Join live?", {
                  tailSide: "bottom",
                  bg: "#134371",
                  border: "#DB0D75",
                  textColor: "#FFFFFF",
                  fontSize: 11.5,
                  fontWeight: 700,
                  alpha: a,
                  scale: replyPop,
                  minLeft: minBubbleX,
                  maxRight: maxBubbleX,
                });
              }
            }
          });

          // India Learner standalone icon
          drawStandalonePerson(ctx, indiaPt.x, indiaPt.y, isDesktop ? 38 : 24, "#134371", a);
        }

        // ---- STAGE 3 (7.5 -> 12.5s): Short Live Conversation Between Two Large People (Globe HIDDEN) ----
        if (cycleTime >= 7.5 && cycleTime < 12.5 && isDesktop) {
          const st = cycleTime - 7.5;
          const enter = easeOutCubic(Math.min(1, st / 0.5));
          const exit = Math.min(1, (5.0 - st) / 0.45);
          const a = sFade * enter * exit;

          const spread = Math.min(stageW * 0.38, 198) * (0.72 + 0.28 * enter);
          const leftX = stageCx - spread;
          const rightX = stageCx + spread;
          const peopleY = stageCy + 18;
          const meetY = stageCy - 118;

          // Subtle concentric ambient pulses around top-center Meet Video icon
          for (let i = 0; i < 2; i++) {
            const rp = (timeSec * 0.45 + i * 0.5) % 1;
            ctx.save();
            ctx.beginPath();
            ctx.arc(stageCx, meetY, 18 + rp * 44, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(219, 13, 117, ${(1 - rp) * 0.24 * a})`;
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.restore();
          }

          // Live multi-bar audio waveform flanking the top-center Meet Video icon
          const barOffsets = [-68, -56, -44, -32, 32, 44, 56, 68];
          ctx.save();
          ctx.globalAlpha = a;
          barOffsets.forEach((dx, idx) => {
            const bx = stageCx + dx;
            const amp = 4 + Math.abs(Math.sin(timeSec * 7.4 + idx * 0.85)) * 15;
            ctx.fillStyle = idx % 2 === 0 ? "#DB0D75" : "#134371";
            ctx.beginPath();
            ctx.roundRect(bx - 2.2, meetY - amp, 4.4, amp * 2, 2.2);
            ctx.fill();
          });
          ctx.restore();

          // Standalone Video Camera (Meet) icon at top center (NO circle!)
          drawStandaloneFieldIcon(ctx, "meet", stageCx, meetY, 30, "#DB0D75", a);

          // Subtle flowing arcs linking Learner <-> Expert beneath the bubbles
          ctx.save();
          ctx.globalAlpha = a * 0.34;
          drawQuadraticArc(ctx, leftX + 26, peopleY + 26, rightX - 26, peopleY + 26, -54);
          ctx.strokeStyle = "#DB0D75";
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 6]);
          ctx.stroke();
          drawQuadraticArc(ctx, rightX - 26, peopleY - 12, leftX + 26, peopleY - 12, 92);
          ctx.strokeStyle = "#134371";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 6]);
          ctx.stroke();
          ctx.restore();

          // Traveling knowledge orbs along the lower arc
          const orbT1 = (st * 0.45) % 1;
          const orbT2 = (st * 0.45 + 0.5) % 1;
          const orbA = evalQuadBezier(leftX + 26, peopleY + 26, stageCx, peopleY + 80, rightX - 26, peopleY + 26, orbT1);
          const orbB = evalQuadBezier(rightX - 26, peopleY + 26, stageCx, peopleY + 80, leftX + 26, peopleY + 26, orbT2);
          [
            { pt: orbA, c: "#DB0D75" },
            { pt: orbB, c: "#134371" },
          ].forEach(({ pt, c }) => {
            ctx.save();
            ctx.globalAlpha = a;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 7.5, 0, Math.PI * 2);
            ctx.fillStyle = c === "#DB0D75" ? "rgba(219, 13, 117, 0.24)" : "rgba(19, 67, 113, 0.20)";
            ctx.fill();
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 3.8, 0, Math.PI * 2);
            ctx.fillStyle = c;
            ctx.fill();
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 1.5, 0, Math.PI * 2);
            ctx.fillStyle = "#FFFFFF";
            ctx.fill();
            ctx.restore();
          });

          // Large standalone LEARNER Person icon (NO circle!)
          drawStandalonePerson(ctx, leftX, peopleY, 68, "#134371", a);
          ctx.save();
          ctx.globalAlpha = a;
          ctx.font = "800 10.5px Inter, system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#134371";
          ctx.fillText("LEARNER", leftX, peopleY + 49);
          ctx.restore();

          // Large standalone EXPERT Person icon + Shield icon beside shoulder (NO circle!)
          drawStandalonePerson(ctx, rightX, peopleY, 68, "#DB0D75", a);
          drawStandaloneFieldIcon(ctx, "security", rightX + 34, peopleY - 22, 22, "#134371", a);
          ctx.save();
          ctx.globalAlpha = a;
          ctx.font = "800 10.5px Inter, system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#DB0D75";
          ctx.fillText("EXPERT", rightX, peopleY + 49);
          ctx.restore();

          // Sequential 2-message chat conversation floating cleanly between Learner & Expert
          if (st >= 0.45) {
            const m1Scale = easeOutBack(Math.min(1, (st - 0.45) / 0.36));
            drawSpeechBubble(ctx, leftX + 36, peopleY - 26, "How do we fix JWT & IDOR flaws?", {
              tailSide: "left",
              bg: "#FFFFFF",
              border: "#134371",
              textColor: "#134371",
              fontSize: 12.5,
              fontWeight: 600,
              alpha: a,
              scale: m1Scale,
              minLeft: minBubbleX,
              maxRight: maxBubbleX,
            });
          }

          if (st >= 1.65) {
            const m2Scale = easeOutBack(Math.min(1, (st - 1.65) / 0.36));
            drawSpeechBubble(ctx, rightX - 36, peopleY + 26, "Joining Meet — let's patch it live!", {
              tailSide: "right",
              bg: "#134371",
              border: "#DB0D75",
              textColor: "#FFFFFF",
              fontSize: 12.5,
              fontWeight: 600,
              alpha: a,
              scale: m2Scale,
              minLeft: minBubbleX,
              maxRight: maxBubbleX,
            });
          }
        }

        // ---- STAGE 4 (12.5 -> 16.0s): Multiple Global Conversations (Globe VISIBLE) ----
        if (cycleTime >= 12.5 && cycleTime < 16.0) {
          const st = cycleTime - 12.5;
          const enter = Math.min(1, st / 0.35);
          const exit = Math.min(1, (3.5 - st) / 0.35);
          const a = sFade * enter * exit;

          MULTI_WAVE_LINKS.forEach((lk, idx) => {
            const fromGeo = PEER_BY_ID[lk.fromId];
            const toGeo = PEER_BY_ID[lk.toId];
            if (!fromGeo || !toGeo) return;
            const p1 = getGeo(fromGeo.lon, fromGeo.lat);
            const p2 = getGeo(toGeo.lon, toGeo.lat);
            if (!p1.visible || !p2.visible) return;

            const progress = Math.max(0, Math.min(1, (st - lk.delay) / 0.9));
            const easeP = easeOutCubic(progress);
            const isPink = idx % 2 === 0;

            if (progress > 0.02) {
              ctx.save();
              ctx.globalAlpha = a * 0.88;
              const { mx, my } = drawQuadraticArc(ctx, p1.x, p1.y, p2.x, p2.y, 28 + (idx % 2) * 18);
              ctx.strokeStyle = isPink ? "rgba(219, 13, 117, 0.56)" : "rgba(19, 67, 113, 0.45)";
              ctx.lineWidth = isPink ? 3.0 : 2.3;
              ctx.lineCap = "round";
              ctx.stroke();

              const envPt = evalQuadBezier(p1.x, p1.y, mx, my, p2.x, p2.y, (st * 0.8 + idx * 0.21) % 1);
              drawEnvelopeIcon(ctx, envPt.x, envPt.y, 1.0, isPink, a);
              ctx.restore();
            }

            // Large standalone Person endpoints (NO circles!)
            drawStandalonePerson(ctx, p1.x, p1.y, isDesktop ? 28 : 19, isPink ? "#DB0D75" : "#134371", a);
            drawStandalonePerson(ctx, p2.x, p2.y, isDesktop ? 28 : 19, isPink ? "#134371" : "#DB0D75", a);

            // 3 crisp short micro-bubbles
            if (isDesktop && lk.microLabel && easeP > 0.78) {
              const pop = easeOutBack(Math.min(1, (st - lk.delay - 0.65) / 0.35));
              drawSpeechBubble(ctx, p2.x, p2.y - 20, lk.microLabel, {
                tailSide: "bottom",
                bg: isPink ? "#134371" : "#FFFFFF",
                border: isPink ? "#DB0D75" : "#134371",
                textColor: isPink ? "#FFFFFF" : "#134371",
                fontSize: 10.5,
                fontWeight: 700,
                alpha: a,
                scale: pop,
                minLeft: minBubbleX,
                maxRight: maxBubbleX,
              });
            }
          });
        }

        // ---- STAGE 5 (16.0 -> 20.0s): Open-Icon Knowledge Graph (Globe HIDDEN) ----
        if (cycleTime >= 16.0) {
          const st = cycleTime - 16.0;
          const enter = easeOutCubic(Math.min(1, st / 0.65));
          const exit = Math.min(1, (4.0 - st) / 0.42);
          const a = sFade * enter * exit;

          const gW = stageW * 0.46;
          const gH = stageH * 0.42;

          const hubCoords = KG_HUBS.map((h) => ({
            x: stageCx + h.nx * gW * (0.25 + 0.75 * enter),
            y: stageCy + h.ny * gH * (0.25 + 0.75 * enter),
            field: h.field,
          }));
          const leafCoords = KG_LEAVES.map((l) => ({
            x: stageCx + l.nx * gW * (0.15 + 0.85 * enter),
            y: stageCy + l.ny * gH * (0.15 + 0.85 * enter),
            hubIdx: l.hubIdx,
            isExpert: l.isExpert,
          }));

          // Cross-hub backbone links
          const hubLinks = [
            [0, 1],
            [0, 2],
            [1, 2],
            [3, 2],
            [4, 2],
            [0, 3],
            [1, 4],
            [3, 4],
          ];

          hubLinks.forEach(([u, v], idx) => {
            const p1 = hubCoords[u];
            const p2 = hubCoords[v];
            ctx.save();
            ctx.globalAlpha = a * 0.56;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = idx % 2 === 0 ? "#DB0D75" : "#134371";
            ctx.lineWidth = idx < 5 ? 2.1 : 1.4;
            ctx.stroke();

            if (!reducedMotion) {
              const pt = (st * 0.55 + idx * 0.19) % 1;
              ctx.beginPath();
              ctx.arc(p1.x + (p2.x - p1.x) * pt, p1.y + (p2.y - p1.y) * pt, 3.4, 0, Math.PI * 2);
              ctx.fillStyle = idx % 2 === 0 ? "#DB0D75" : "#134371";
              ctx.fill();
            }
            ctx.restore();
          });

          // Hub -> Leaf edges
          leafCoords.forEach((lf, idx) => {
            const h = hubCoords[lf.hubIdx];
            ctx.save();
            ctx.globalAlpha = a * 0.48;
            ctx.beginPath();
            ctx.moveTo(h.x, h.y);
            ctx.lineTo(lf.x, lf.y);
            ctx.strokeStyle = lf.isExpert ? "#134371" : "#546E8A";
            ctx.lineWidth = 1.4;
            ctx.stroke();

            if (!reducedMotion) {
              const pt = (st * 0.72 + idx * 0.14) % 1;
              ctx.beginPath();
              ctx.arc(h.x + (lf.x - h.x) * pt, h.y + (lf.y - h.y) * pt, 2.8, 0, Math.PI * 2);
              ctx.fillStyle = lf.isExpert ? "#DB0D75" : "#134371";
              ctx.fill();
            }
            ctx.restore();
          });

          // 8 standalone orbiting Person icons (NO circles!)
          leafCoords.forEach((lf) => {
            drawStandalonePerson(
              ctx,
              lf.x,
              lf.y,
              isDesktop ? 28 : 20,
              lf.isExpert ? "#DB0D75" : "#134371",
              a
            );
          });

          // 5 large standalone Field icons (NO circles!)
          hubCoords.forEach((h) => {
            drawStandaloneFieldIcon(
              ctx,
              h.field,
              h.x,
              h.y,
              isDesktop ? 36 : 24,
              h.field === "blockchain" || h.field === "meet" ? "#DB0D75" : "#134371",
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

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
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
