import { useEffect, useRef } from "react";

interface GlobeToMentorshipMorphProps {
  active: boolean;
  onGlobeVisibilityChange?: (visible: boolean) => void;
}

type FieldKind = "security" | "ai" | "blockchain" | "code" | "meet";

interface GlobalPeer {
  id: string;
  ox: number;
  oy: number;
  field: FieldKind;
  isCandidate: boolean;
  isTopMatch: boolean;
}

interface MultiWaveLink {
  fromOx: number;
  fromOy: number;
  toOx: number;
  toOy: number;
  field: FieldKind;
  delay: number;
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

const CYCLE_DURATION = 20.0;
const SPHERE_NODE_COUNT = 110;
const SPHERE_PULSE_COUNT = 36;
const SPHERE_TILT_X = 0.31;

// India origin position on the right-side globe silhouette
const INDIA_ORIGIN = { ox: 0.04, oy: 0.08 };

// 10 global users represented purely with crisp Person & Field vector icons (no text labels)
const GLOBAL_PEERS: GlobalPeer[] = [
  { id: "p0", ox: -0.72, oy: -0.34, field: "code", isCandidate: false, isTopMatch: false },
  { id: "p1", ox: -0.62, oy: -0.58, field: "ai", isCandidate: false, isTopMatch: false },
  { id: "p2", ox: -0.38, oy: -0.62, field: "security", isCandidate: true, isTopMatch: false },
  { id: "p3", ox: -0.22, oy: -0.40, field: "blockchain", isCandidate: false, isTopMatch: false },
  { id: "p4", ox: -0.02, oy: -0.58, field: "security", isCandidate: true, isTopMatch: true },
  { id: "p5", ox: -0.26, oy: 0.16, field: "code", isCandidate: false, isTopMatch: false },
  { id: "p6", ox: 0.34, oy: 0.34, field: "security", isCandidate: true, isTopMatch: false },
  { id: "p7", ox: 0.56, oy: -0.20, field: "ai", isCandidate: false, isTopMatch: false },
  { id: "p8", ox: 0.54, oy: 0.48, field: "blockchain", isCandidate: false, isTopMatch: false },
  { id: "p9", ox: -0.54, oy: 0.42, field: "meet", isCandidate: false, isTopMatch: false },
];

// 6 simultaneous multi-user peer-to-expert connections (Stage 4)
const MULTI_WAVE_LINKS: MultiWaveLink[] = [
  { fromOx: 0.04, fromOy: 0.08, toOx: -0.02, toOy: -0.58, field: "security", delay: 0.0 },
  { fromOx: -0.72, fromOy: -0.34, toOx: 0.04, toOy: 0.08, field: "code", delay: 0.25 },
  { fromOx: -0.38, fromOy: -0.62, toOx: 0.34, toOy: 0.34, field: "blockchain", delay: 0.45 },
  { fromOx: 0.56, fromOy: -0.20, toOx: -0.26, toOy: 0.16, field: "ai", delay: 0.65 },
  { fromOx: -0.62, fromOy: -0.58, toOx: 0.04, toOy: 0.08, field: "ai", delay: 0.85 },
  { fromOx: -0.54, fromOy: 0.42, toOx: -0.38, toOy: -0.62, field: "meet", delay: 1.05 },
];

// 5 pure-icon Knowledge Graph hubs (Stage 5)
const KG_HUBS: KgHub[] = [
  { id: "security", field: "security", nx: -0.46, ny: -0.36 },
  { id: "ai", field: "ai", nx: 0.44, ny: -0.34 },
  { id: "blockchain", field: "blockchain", nx: 0.0, ny: 0.02 },
  { id: "code", field: "code", nx: -0.44, ny: 0.40 },
  { id: "meet", field: "meet", nx: 0.44, ny: 0.38 },
];

// 10 orbiting Person icon nodes (Stage 5)
const KG_LEAVES: KgLeaf[] = [
  { id: "l0", hubIdx: 0, nx: -0.82, ny: -0.62, isExpert: true },
  { id: "l1", hubIdx: 0, nx: -0.16, ny: -0.68, isExpert: false },
  { id: "l2", hubIdx: 1, nx: 0.16, ny: -0.66, isExpert: true },
  { id: "l3", hubIdx: 1, nx: 0.82, ny: -0.56, isExpert: false },
  { id: "l4", hubIdx: 2, nx: -0.78, ny: 0.02, isExpert: true },
  { id: "l5", hubIdx: 2, nx: 0.78, ny: 0.04, isExpert: true },
  { id: "l6", hubIdx: 3, nx: -0.80, ny: 0.68, isExpert: false },
  { id: "l7", hubIdx: 3, nx: -0.12, ny: 0.72, isExpert: true },
  { id: "l8", hubIdx: 4, nx: 0.14, ny: 0.72, isExpert: false },
  { id: "l9", hubIdx: 4, nx: 0.82, ny: 0.66, isExpert: true },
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

/** Crisp Google-Material-style Person vector icon (head + shoulders arc). */
function drawPersonIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  fgColor: string
) {
  ctx.save();
  ctx.fillStyle = fgColor;
  // Head circle
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.24, r * 0.31, 0, Math.PI * 2);
  ctx.fill();
  // Rounded shoulders arc
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.58, r * 0.54, Math.PI * 1.12, Math.PI * 1.88);
  ctx.quadraticCurveTo(cx + r * 0.52, cy + r * 0.64, cx, cy + r * 0.66);
  ctx.quadraticCurveTo(cx - r * 0.52, cy + r * 0.64, cx - r * 0.5, cy + r * 0.38);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Pure vector domain icon (no text, no emojis). */
function drawFieldIcon(
  ctx: CanvasRenderingContext2D,
  kind: FieldKind,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.2, size * 0.15);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  switch (kind) {
    case "security": {
      ctx.beginPath();
      ctx.moveTo(cx, cy - size * 0.72);
      ctx.lineTo(cx + size * 0.58, cy - size * 0.42);
      ctx.lineTo(cx + size * 0.5, cy + size * 0.12);
      ctx.quadraticCurveTo(cx + size * 0.3, cy + size * 0.56, cx, cy + size * 0.74);
      ctx.quadraticCurveTo(cx - size * 0.3, cy + size * 0.56, cx - size * 0.5, cy + size * 0.12);
      ctx.lineTo(cx - size * 0.58, cy - size * 0.42);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - size * 0.22, cy + size * 0.02);
      ctx.lineTo(cx - size * 0.04, cy + size * 0.22);
      ctx.lineTo(cx + size * 0.26, cy - size * 0.18);
      ctx.stroke();
      break;
    }
    case "ai": {
      // Minimal circuit brain / neural node cluster
      const pts = [
        { x: cx, y: cy - size * 0.56 },
        { x: cx - size * 0.5, y: cy - size * 0.12 },
        { x: cx + size * 0.5, y: cy - size * 0.12 },
        { x: cx - size * 0.32, y: cy + size * 0.5 },
        { x: cx + size * 0.32, y: cy + size * 0.5 },
      ];
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[3].x, pts[3].y);
      ctx.lineTo(pts[4].x, pts[4].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.closePath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(pts[0].x, pts[0].y);
      ctx.moveTo(cx, cy);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.moveTo(cx, cy);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.moveTo(cx, cy);
      ctx.lineTo(pts[3].x, pts[3].y);
      ctx.moveTo(cx, cy);
      ctx.lineTo(pts[4].x, pts[4].y);
      ctx.stroke();
      pts.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, size * 0.13, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.16, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "blockchain": {
      const rx = size * 0.6;
      const ry = size * 0.34;
      const h = size * 0.66;
      ctx.beginPath();
      ctx.moveTo(cx, cy - ry - h * 0.35);
      ctx.lineTo(cx + rx, cy - h * 0.35);
      ctx.lineTo(cx + rx, cy + h * 0.35);
      ctx.lineTo(cx, cy + ry + h * 0.35);
      ctx.lineTo(cx - rx, cy + h * 0.35);
      ctx.lineTo(cx - rx, cy - h * 0.35);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - rx, cy - h * 0.35);
      ctx.lineTo(cx, cy + ry - h * 0.35);
      ctx.lineTo(cx + rx, cy - h * 0.35);
      ctx.moveTo(cx, cy + ry - h * 0.35);
      ctx.lineTo(cx, cy + ry + h * 0.35);
      ctx.stroke();
      break;
    }
    case "code": {
      // < / >
      ctx.beginPath();
      ctx.moveTo(cx - size * 0.34, cy - size * 0.34);
      ctx.lineTo(cx - size * 0.68, cy);
      ctx.lineTo(cx - size * 0.34, cy + size * 0.34);
      ctx.moveTo(cx + size * 0.34, cy - size * 0.34);
      ctx.lineTo(cx + size * 0.68, cy);
      ctx.lineTo(cx + size * 0.34, cy + size * 0.34);
      ctx.moveTo(cx + size * 0.14, cy - size * 0.44);
      ctx.lineTo(cx - size * 0.14, cy + size * 0.44);
      ctx.stroke();
      break;
    }
    case "meet": {
      // Video camera icon
      ctx.beginPath();
      ctx.roundRect(
        cx - size * 0.66,
        cy - size * 0.38,
        size * 0.88,
        size * 0.76,
        size * 0.16
      );
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + size * 0.24, cy - size * 0.16);
      ctx.lineTo(cx + size * 0.66, cy - size * 0.38);
      ctx.lineTo(cx + size * 0.66, cy + size * 0.38);
      ctx.lineTo(cx + size * 0.24, cy + size * 0.16);
      ctx.closePath();
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

function drawEnvelopeIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  accent: boolean,
  alpha: number
) {
  if (alpha <= 0.02 || scale <= 0.05) return;
  const w = 16 * scale;
  const h = 11.5 * scale;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = accent ? "#DB0D75" : "#FFFFFF";
  ctx.strokeStyle = accent ? "#FFFFFF" : "#134371";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 3 * scale);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - w * 0.38, cy - h * 0.24);
  ctx.lineTo(cx, cy + h * 0.14);
  ctx.lineTo(cx + w * 0.38, cy - h * 0.24);
  ctx.strokeStyle = accent ? "#FFFFFF" : "#134371";
  ctx.lineWidth = 1.05;
  ctx.stroke();
  ctx.restore();
}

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
  const w = 28;
  const h = 14;
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#134371";
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 999);
  ctx.fill();
  ctx.stroke();

  for (let i = -1; i <= 1; i++) {
    const bounce = Math.sin(timeSec * 8 + i * 1.1) * 1.9;
    ctx.beginPath();
    ctx.arc(cx + i * 6.5, cy + bounce, 2.0, 0, Math.PI * 2);
    ctx.fillStyle = i === 0 ? "#DB0D75" : "#134371";
    ctx.fill();
  }
  ctx.restore();
}

function drawFieldBadge(
  ctx: CanvasRenderingContext2D,
  kind: FieldKind,
  cx: number,
  cy: number,
  r: number,
  bg: string,
  border: string,
  iconColor: string,
  alpha: number
) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = border;
  ctx.stroke();
  drawFieldIcon(ctx, kind, cx, cy, r * 0.62, iconColor);
  ctx.restore();
}

function drawPersonMedallion(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  opts: {
    bg: string;
    stroke: string;
    fg: string;
    alpha: number;
    field?: FieldKind;
    badgeBg?: string;
    badgeFg?: string;
    lineWidth?: number;
    shadow?: boolean;
  }
) {
  if (opts.alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = opts.alpha;
  if (opts.shadow) {
    ctx.shadowColor = "rgba(19, 67, 113, 0.16)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = opts.bg;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = opts.lineWidth ?? 1.8;
  ctx.strokeStyle = opts.stroke;
  ctx.stroke();

  drawPersonIcon(ctx, cx, cy, r * 0.72, opts.fg);

  if (opts.field) {
    const br = Math.max(7.5, r * 0.42);
    drawFieldBadge(
      ctx,
      opts.field,
      cx + r * 0.68,
      cy - r * 0.62,
      br,
      opts.badgeBg ?? "#DB0D75",
      "#FFFFFF",
      opts.badgeFg ?? "#FFFFFF",
      opts.alpha
    );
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
 * Pure-icon 20-second Mentorship storytelling loop on the right half-screen
 * + scroll-driven morph into a dense rotating 110-node 3D Knowledge Graph Globe.
 *
 * Zero rectangular text banners, zero country codes, zero emojis —
 * strictly crisp Google-Material-style vector Person & Field icons.
 *
 * Stages (hero top):
 * 1) 0.0–3.5s: Broadcast from India Person icon to 10 global Person icons (Globe VISIBLE)
 * 2) 3.5–6.5s: Smart filtering dims crowd; 3 experts show bouncing dots; top match locks (Globe VISIBLE)
 * 3) 6.5–10.5s: Two floating Person medallions + Meet Camera icon + live waveform (Globe HIDDEN)
 * 4) 10.5–14.5s: 6 simultaneous global Person <-> Expert arcs with field badges (Globe VISIBLE)
 * 5) 14.5–20.0s: Pure Icon Knowledge Graph: 5 Field hubs + 10 orbiting Person nodes (Globe HIDDEN)
 */
export function GlobeToMentorshipMorph({
  active,
  onGlobeVisibilityChange,
}: GlobeToMentorshipMorphProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRef = useRef(active);
  const callbackRef = useRef(onGlobeVisibilityChange);
  const fadeRef = useRef(active ? 1 : 0);
  const targetScrollRef = useRef(0);
  const scrollMorphRef = useRef(0);
  const lastGlobeVisRef = useRef<boolean | null>(null);
  const storyClockRef = useRef(0);

  useEffect(() => {
    callbackRef.current = onGlobeVisibilityChange;
  }, [onGlobeVisibilityChange]);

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
      const cycleTime = reducedMotion ? 16.5 : storyClockRef.current;
      const sm = easeInOutCubic(Math.max(0, Math.min(1, scrollMorphRef.current)));
      const flatAlpha = Math.max(0, 1 - sm * 2.4) * masterFade;

      const isDesktop = width >= 1024;
      const stageAlpha = isDesktop ? 1 : 0.22;
      const timeSec = now * 0.001;

      // Sync amCharts World Globe visibility with story stages & scroll
      if (sm > 0.08) {
        reportGlobeVis(false);
      } else if (cycleTime < 6.5 || (cycleTime >= 10.5 && cycleTime < 14.5)) {
        reportGlobeVis(true);
      } else {
        reportGlobeVis(false);
      }

      // Right-half stage metrics
      const stageCx = isDesktop ? width * 0.74 : globeMetrics.cx;
      const stageCy = height * 0.50;
      const stageW = isDesktop ? Math.min(width * 0.41, 520) : width * 0.76;
      const stageH = Math.min(height * 0.66, 480);

      const mapRadius = Math.min(globeMetrics.radius * 0.78, stageW * 0.52);
      const mapCx = isDesktop ? globeMetrics.cx - globeMetrics.radius * 0.08 : globeMetrics.cx;
      const mapCy = globeMetrics.cy;

      // -----------------------------------------------------------
      // HERO STORY STAGES (pure vector icons, no text boxes)
      // -----------------------------------------------------------
      if (flatAlpha > 0.02) {
        const sFade = flatAlpha * stageAlpha;

        // ---- STAGE 1 (0.0 -> 3.5s): Broadcast from India Person Icon ----
        if (cycleTime < 3.5) {
          const st = cycleTime;
          const enter = Math.min(1, st / 0.4);
          const exit = Math.min(1, (3.5 - st) / 0.35);
          const a = sFade * enter * exit;
          const ox = mapCx + INDIA_ORIGIN.ox * mapRadius;
          const oy = mapCy + INDIA_ORIGIN.oy * mapRadius;

          // Pulsing broadcast rings from India
          for (let r = 0; r < 2; r++) {
            const rp = (st * 0.72 + r * 0.5) % 1;
            ctx.save();
            ctx.beginPath();
            ctx.arc(ox, oy, 18 + rp * mapRadius * 0.55, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(219, 13, 117, ${(1 - rp) * 0.42 * a})`;
            ctx.lineWidth = 1.8;
            ctx.stroke();
            ctx.restore();
          }

          GLOBAL_PEERS.forEach((peer, idx) => {
            const px = mapCx + peer.ox * mapRadius;
            const py = mapCy + peer.oy * mapRadius;
            const delay = idx * 0.14;
            const arcT = Math.max(0, Math.min(1, (st - delay) / 0.85));
            const easeT = easeOutCubic(arcT);

            if (arcT > 0.02) {
              ctx.save();
              ctx.globalAlpha = a * 0.58;
              const { mx, my } = drawQuadraticArc(ctx, ox, oy, px, py, 24 + (idx % 3) * 14);
              ctx.strokeStyle = peer.isCandidate ? "#DB0D75" : "#134371";
              ctx.lineWidth = peer.isCandidate ? 1.8 : 1.1;
              ctx.setLineDash([4, 4]);
              ctx.stroke();

              if (arcT < 0.99) {
                const pt = evalQuadBezier(ox, oy, mx, my, px, py, easeT);
                ctx.setLineDash([]);
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
                ctx.fillStyle = "#DB0D75";
                ctx.fill();
              }
              ctx.restore();
            }

            drawPersonMedallion(ctx, px, py, isDesktop ? 13 : 9, {
              bg: "#FFFFFF",
              stroke: peer.isCandidate ? "#DB0D75" : "#134371",
              fg: peer.isCandidate ? "#DB0D75" : "#134371",
              alpha: a,
              lineWidth: peer.isCandidate ? 1.9 : 1.5,
              shadow: isDesktop,
            });

            if (arcT > 0.82 && isDesktop) {
              const pop = easeOutBack(Math.min(1, (st - delay - 0.65) / 0.35));
              drawEnvelopeIcon(ctx, px, py - 24, pop, peer.isCandidate, a);
            }
          });

          // India Origin Learner Person medallion + Security field badge
          drawPersonMedallion(ctx, ox, oy, isDesktop ? 19 : 12, {
            bg: "#134371",
            stroke: "#DB0D75",
            fg: "#FFFFFF",
            alpha: a,
            field: isDesktop ? "security" : undefined,
            badgeBg: "#DB0D75",
            badgeFg: "#FFFFFF",
            lineWidth: 2.4,
            shadow: true,
          });
        }

        // ---- STAGE 2 (3.5 -> 6.5s): Filter & Expert Reading Dots ----
        if (cycleTime >= 3.5 && cycleTime < 6.5) {
          const st = cycleTime - 3.5;
          const enter = Math.min(1, st / 0.35);
          const exit = Math.min(1, (3.0 - st) / 0.35);
          const a = sFade * enter * exit;
          const locked = st >= 1.55;
          const ox = mapCx + INDIA_ORIGIN.ox * mapRadius;
          const oy = mapCy + INDIA_ORIGIN.oy * mapRadius;

          GLOBAL_PEERS.forEach((peer) => {
            const px = mapCx + peer.ox * mapRadius;
            const py = mapCy + peer.oy * mapRadius;

            if (!peer.isCandidate) {
              // Dim non-matching crowd
              drawPersonMedallion(ctx, px, py, isDesktop ? 10 : 7, {
                bg: "#F4F7FA",
                stroke: "#9CB0C4",
                fg: "#9CB0C4",
                alpha: a * 0.2,
                lineWidth: 1.1,
              });
              return;
            }

            const isHeroMatch = locked && peer.isTopMatch;
            const peerAlpha = locked && !peer.isTopMatch ? a * 0.38 : a;

            if (isHeroMatch) {
              // Glowing locked arc between India and Top Expert
              ctx.save();
              ctx.globalAlpha = a;
              const { mx, my } = drawQuadraticArc(ctx, ox, oy, px, py, 36);
              ctx.strokeStyle = "rgba(219, 13, 117, 0.28)";
              ctx.lineWidth = 7;
              ctx.stroke();

              ctx.strokeStyle = "#DB0D75";
              ctx.lineWidth = 2.6;
              ctx.stroke();

              const ptA = evalQuadBezier(ox, oy, mx, my, px, py, (st * 1.05) % 1);
              const ptB = evalQuadBezier(px, py, mx, my, ox, oy, (st * 1.05 + 0.5) % 1);
              [ptA, ptB].forEach((pt) => {
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, 3.8, 0, Math.PI * 2);
                ctx.fillStyle = "#FFFFFF";
                ctx.fill();
                ctx.strokeStyle = "#DB0D75";
                ctx.lineWidth = 1.6;
                ctx.stroke();
              });
              ctx.restore();
            } else {
              ctx.save();
              ctx.globalAlpha = peerAlpha * 0.5;
              drawQuadraticArc(ctx, ox, oy, px, py, 26);
              ctx.strokeStyle = "#134371";
              ctx.lineWidth = 1.3;
              ctx.setLineDash([4, 4]);
              ctx.stroke();
              ctx.restore();
            }

            // Outer pulse ring
            ctx.save();
            ctx.globalAlpha = peerAlpha;
            const pulseR =
              (isHeroMatch ? 24 : 18) + Math.sin(timeSec * (isHeroMatch ? 8 : 5)) * 3;
            ctx.beginPath();
            ctx.arc(px, py, pulseR, 0, Math.PI * 2);
            ctx.strokeStyle = isHeroMatch
              ? "rgba(219, 13, 117, 0.52)"
              : "rgba(19, 67, 113, 0.34)";
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.restore();

            drawPersonMedallion(ctx, px, py, isHeroMatch ? 18 : 14, {
              bg: isHeroMatch ? "#DB0D75" : "#134371",
              stroke: "#FFFFFF",
              fg: "#FFFFFF",
              alpha: peerAlpha,
              field: isDesktop ? peer.field : undefined,
              badgeBg: isHeroMatch ? "#134371" : "#DB0D75",
              badgeFg: "#FFFFFF",
              lineWidth: 2.2,
              shadow: true,
            });

            if (isDesktop && !locked) {
              drawReadingDots(ctx, px, py - 27, timeSec, peerAlpha);
            }
          });

          // India Origin Learner Person medallion
          drawPersonMedallion(ctx, ox, oy, isDesktop ? 19 : 12, {
            bg: "#134371",
            stroke: "#DB0D75",
            fg: "#FFFFFF",
            alpha: a,
            field: isDesktop ? "security" : undefined,
            badgeBg: "#DB0D75",
            badgeFg: "#FFFFFF",
            lineWidth: 2.4,
            shadow: true,
          });
        }

        // ---- STAGE 3 (6.5 -> 10.5s): Floating Person Medallions + Live Meet Icon & Waveform ----
        if (cycleTime >= 6.5 && cycleTime < 10.5 && isDesktop) {
          const st = cycleTime - 6.5;
          const enter = easeOutCubic(Math.min(1, st / 0.5));
          const exit = Math.min(1, (4.0 - st) / 0.42);
          const a = sFade * enter * exit;

          const spread = Math.min(stageW * 0.34, 152) * (0.65 + 0.35 * enter);
          const leftX = stageCx - spread;
          const rightX = stageCx + spread;
          const midY = stageCy;

          // Subtle concentric ambient rings behind central Meet icon
          for (let i = 0; i < 2; i++) {
            const rp = (timeSec * 0.45 + i * 0.5) % 1;
            ctx.save();
            ctx.beginPath();
            ctx.arc(stageCx, midY, 26 + rp * 56, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(219, 13, 117, ${(1 - rp) * 0.25 * a})`;
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.restore();
          }

          // Connecting dashed tracks left <-> center <-> right
          ctx.save();
          ctx.globalAlpha = a * 0.4;
          ctx.strokeStyle = "#134371";
          ctx.lineWidth = 1.8;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(leftX + 42, midY);
          ctx.lineTo(rightX - 42, midY);
          ctx.stroke();
          ctx.restore();

          // Live multi-bar audio waveform flanking the center Meet icon
          const barOffsets = [-76, -64, -52, -40, 40, 52, 64, 76];
          ctx.save();
          ctx.globalAlpha = a;
          barOffsets.forEach((dx, idx) => {
            const bx = stageCx + dx;
            const amp = 5 + Math.abs(Math.sin(timeSec * 7.2 + idx * 0.85)) * 18;
            ctx.fillStyle = idx % 2 === 0 ? "#DB0D75" : "#134371";
            ctx.beginPath();
            ctx.roundRect(bx - 2.2, midY - amp, 4.4, amp * 2, 2.2);
            ctx.fill();
          });
          ctx.restore();

          // Knowledge orbs passing cleanly back and forth along upper & lower arcs
          const orb1T = (st * 0.55) % 1;
          const orb2T = (st * 0.55 + 0.5) % 1;
          const { mx: mx1, my: my1 } = { mx: stageCx, my: midY - 72 };
          const { mx: mx2, my: my2 } = { mx: stageCx, my: midY + 72 };
          const p1 = evalQuadBezier(leftX, midY - 12, mx1, my1, rightX, midY - 12, orb1T);
          const p2 = evalQuadBezier(rightX, midY + 12, mx2, my2, leftX, midY + 12, orb2T);

          ctx.save();
          ctx.globalAlpha = a * 0.35;
          drawQuadraticArc(ctx, leftX, midY - 12, rightX, midY - 12, 60);
          ctx.strokeStyle = "#DB0D75";
          ctx.lineWidth = 1.4;
          ctx.stroke();
          drawQuadraticArc(ctx, rightX, midY + 12, leftX, midY + 12, -60);
          ctx.strokeStyle = "#134371";
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.restore();

          [
            { pt: p1, color: "#DB0D75" },
            { pt: p2, color: "#134371" },
          ].forEach(({ pt, color }) => {
            ctx.save();
            ctx.globalAlpha = a;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
            ctx.fillStyle = color === "#DB0D75" ? "rgba(219, 13, 117, 0.25)" : "rgba(19, 67, 113, 0.22)";
            ctx.fill();
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 3.6, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 1.5, 0, Math.PI * 2);
            ctx.fillStyle = "#FFFFFF";
            ctx.fill();
            ctx.restore();
          });

          // Central Video Camera Meet Icon medallion
          ctx.save();
          ctx.globalAlpha = a;
          ctx.shadowColor = "rgba(219, 13, 117, 0.26)";
          ctx.shadowBlur = 18;
          ctx.shadowOffsetY = 5;
          ctx.beginPath();
          ctx.arc(stageCx, midY, 26, 0, Math.PI * 2);
          ctx.fillStyle = "#DB0D75";
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.shadowOffsetY = 0;
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = "#FFFFFF";
          ctx.stroke();
          drawFieldIcon(ctx, "meet", stageCx, midY, 13.5, "#FFFFFF");
          ctx.restore();

          // Left Learner Medallion (white/navy, NO box/text)
          drawPersonMedallion(ctx, leftX, midY, 38, {
            bg: "#FFFFFF",
            stroke: "#134371",
            fg: "#134371",
            alpha: a,
            lineWidth: 2.6,
            shadow: true,
          });

          // Right Verified Expert Medallion (navy/fuchsia + corner field icon badge)
          drawPersonMedallion(ctx, rightX, midY, 38, {
            bg: "#134371",
            stroke: "#DB0D75",
            fg: "#FFFFFF",
            alpha: a,
            field: "security",
            badgeBg: "#DB0D75",
            badgeFg: "#FFFFFF",
            lineWidth: 2.8,
            shadow: true,
          });
        }

        // ---- STAGE 4 (10.5 -> 14.5s): 6 Simultaneous Global Connections + Field Icons ----
        if (cycleTime >= 10.5 && cycleTime < 14.5) {
          const st = cycleTime - 10.5;
          const enter = Math.min(1, st / 0.35);
          const exit = Math.min(1, (4.0 - st) / 0.35);
          const a = sFade * enter * exit;

          MULTI_WAVE_LINKS.forEach((lk, idx) => {
            const x1 = mapCx + lk.fromOx * mapRadius;
            const y1 = mapCy + lk.fromOy * mapRadius;
            const x2 = mapCx + lk.toOx * mapRadius;
            const y2 = mapCy + lk.toOy * mapRadius;
            const progress = Math.max(0, Math.min(1, (st - lk.delay) / 0.95));
            const easeP = easeOutCubic(progress);
            const isPink = idx % 2 === 0;

            if (progress > 0.02) {
              ctx.save();
              ctx.globalAlpha = a * 0.88;
              const { mx, my } = drawQuadraticArc(ctx, x1, y1, x2, y2, 28 + (idx % 2) * 18);
              ctx.strokeStyle = isPink ? "#DB0D75" : "#134371";
              ctx.lineWidth = isPink ? 2.2 : 1.7;
              ctx.stroke();

              const pt = evalQuadBezier(x1, y1, mx, my, x2, y2, (st * 0.85 + idx * 0.19) % 1);
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, 3.6, 0, Math.PI * 2);
              ctx.fillStyle = "#FFFFFF";
              ctx.fill();
              ctx.strokeStyle = isPink ? "#DB0D75" : "#134371";
              ctx.lineWidth = 1.6;
              ctx.stroke();

              // Floating tiny field-icon badge at arc apex
              if (isDesktop && easeP > 0.85) {
                const apex = evalQuadBezier(x1, y1, mx, my, x2, y2, 0.5);
                drawFieldBadge(
                  ctx,
                  lk.field,
                  apex.x,
                  apex.y,
                  10.5,
                  isPink ? "#134371" : "#FFFFFF",
                  isPink ? "#DB0D75" : "#134371",
                  isPink ? "#FFFFFF" : "#134371",
                  a
                );
              }
              ctx.restore();
            }

            // Endpoints as crisp mini Person medallions
            [
              { x: x1, y: y1 },
              { x: x2, y: y2 },
            ].forEach((ep) => {
              drawPersonMedallion(ctx, ep.x, ep.y, isDesktop ? 11.5 : 8, {
                bg: isPink ? "#DB0D75" : "#134371",
                stroke: "#FFFFFF",
                fg: "#FFFFFF",
                alpha: a,
                lineWidth: 1.7,
                shadow: isDesktop,
              });
            });
          });
        }

        // ---- STAGE 5 (14.5 -> 20.0s): Pure Icon Knowledge Graph ----
        if (cycleTime >= 14.5) {
          const st = cycleTime - 14.5;
          const enter = easeOutCubic(Math.min(1, st / 0.7));
          const exit = Math.min(1, (5.5 - st) / 0.45);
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

          // Cross-hub backbone edges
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
            ctx.lineWidth = idx < 5 ? 1.85 : 1.3;
            ctx.stroke();

            if (!reducedMotion) {
              const pt = (st * 0.55 + idx * 0.19) % 1;
              ctx.beginPath();
              ctx.arc(p1.x + (p2.x - p1.x) * pt, p1.y + (p2.y - p1.y) * pt, 3, 0, Math.PI * 2);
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
            ctx.lineWidth = 1.25;
            ctx.stroke();

            if (!reducedMotion) {
              const pt = (st * 0.72 + idx * 0.14) % 1;
              ctx.beginPath();
              ctx.arc(h.x + (lf.x - h.x) * pt, h.y + (lf.y - h.y) * pt, 2.3, 0, Math.PI * 2);
              ctx.fillStyle = lf.isExpert ? "#DB0D75" : "#134371";
              ctx.fill();
            }
            ctx.restore();
          });

          // 10 orbiting Person icon nodes (zero text)
          leafCoords.forEach((lf) => {
            drawPersonMedallion(ctx, lf.x, lf.y, isDesktop ? (lf.isExpert ? 14 : 11.5) : 8.5, {
              bg: lf.isExpert ? "#FFFFFF" : "#F4F7FA",
              stroke: lf.isExpert ? "#DB0D75" : "#134371",
              fg: lf.isExpert ? "#DB0D75" : "#134371",
              alpha: a,
              lineWidth: lf.isExpert ? 2 : 1.5,
              shadow: isDesktop,
            });
          });

          // 5 Deep-Navy circular Field-Icon hubs (zero text)
          hubCoords.forEach((h) => {
            const hr = isDesktop ? 24 : 16;
            ctx.save();
            ctx.globalAlpha = a;
            ctx.shadowColor = "rgba(19, 67, 113, 0.22)";
            ctx.shadowBlur = 14;
            ctx.shadowOffsetY = 5;
            ctx.beginPath();
            ctx.arc(h.x, h.y, hr, 0, Math.PI * 2);
            ctx.fillStyle = "#134371";
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.shadowOffsetY = 0;
            ctx.lineWidth = 2.1;
            ctx.strokeStyle = "#DB0D75";
            ctx.stroke();

            drawFieldIcon(ctx, h.field, h.x, h.y, isDesktop ? 13 : 9, "#FFFFFF");
            ctx.restore();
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
