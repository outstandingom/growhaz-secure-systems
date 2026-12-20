import { useEffect, useRef } from "react";

interface GlobeToMentorshipMorphProps {
  active: boolean;
  onGlobeVisibilityChange?: (visible: boolean) => void;
}

interface GlobalPeer {
  id: string;
  label: string;
  // Normalized offset relative to globe center (-1..1 * radius)
  ox: number;
  oy: number;
  isCandidate: boolean; // survives skill filter ("READING...")
  isTopMatch: boolean; // locked final match ("MATCHED")
}

interface MultiWaveLink {
  fromOx: number;
  fromOy: number;
  toOx: number;
  toOy: number;
  delay: number;
}

interface KgHub {
  id: string;
  label: string;
  // Normalized inside right half-screen stage (-1..1)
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

// Origin node positioned roughly over India on the right-side globe
const INDIA_ORIGIN = { ox: 0.04, oy: 0.08 };

// 10 global users positioned cleanly around the right-side globe silhouette
const GLOBAL_PEERS: GlobalPeer[] = [
  { id: "us", label: "US", ox: -0.72, oy: -0.34, isCandidate: false, isTopMatch: false },
  { id: "ca", label: "CA", ox: -0.64, oy: -0.56, isCandidate: false, isTopMatch: false },
  { id: "uk", label: "UK", ox: -0.42, oy: -0.62, isCandidate: true, isTopMatch: false },
  { id: "fr", label: "FR", ox: -0.26, oy: -0.46, isCandidate: false, isTopMatch: false },
  { id: "de", label: "DE", ox: -0.08, oy: -0.58, isCandidate: true, isTopMatch: true },
  { id: "ae", label: "AE", ox: -0.24, oy: 0.14, isCandidate: false, isTopMatch: false },
  { id: "sg", label: "SG", ox: 0.32, oy: 0.36, isCandidate: true, isTopMatch: false },
  { id: "jp", label: "JP", ox: 0.56, oy: -0.18, isCandidate: false, isTopMatch: false },
  { id: "au", label: "AU", ox: 0.54, oy: 0.48, isCandidate: false, isTopMatch: false },
  { id: "br", label: "BR", ox: -0.54, oy: 0.42, isCandidate: false, isTopMatch: false },
];

// 6 simultaneous multi-user peer-to-expert connections (Stage 4)
const MULTI_WAVE_LINKS: MultiWaveLink[] = [
  { fromOx: 0.04, fromOy: 0.08, toOx: -0.08, toOy: -0.58, delay: 0.0 },   // India <-> Germany
  { fromOx: -0.72, fromOy: -0.34, toOx: 0.04, toOy: 0.08, delay: 0.25 }, // US <-> India
  { fromOx: -0.42, fromOy: -0.62, toOx: 0.32, toOy: 0.36, delay: 0.45 }, // UK <-> Singapore
  { fromOx: 0.56, fromOy: -0.18, toOx: -0.24, toOy: 0.14, delay: 0.65 }, // Japan <-> UAE
  { fromOx: -0.64, fromOy: -0.56, toOx: 0.04, toOy: 0.08, delay: 0.85 }, // Canada <-> India
  { fromOx: -0.54, fromOy: 0.42, toOx: -0.42, toOy: -0.62, delay: 1.05 }, // Brazil <-> UK
];

// 5 Central Knowledge Graph Topic Hubs (Stage 5)
const KG_HUBS: KgHub[] = [
  { id: "cyber", label: "CYBERSECURITY", nx: -0.46, ny: -0.36 },
  { id: "ai", label: "AI AGENTS", nx: 0.44, ny: -0.34 },
  { id: "chain", label: "BLOCKCHAIN", nx: 0.0, ny: 0.02 },
  { id: "web", label: "WEB & CLOUD", nx: -0.44, ny: 0.40 },
  { id: "sys", label: "SYSTEM DESIGN", nx: 0.44, ny: 0.38 },
];

// 10 Verified Expert & Learner Nodes orbiting the 5 Knowledge Graph Hubs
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

function drawChamferedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cut: number
) {
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
}

function drawTopStatusPill(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  text: string,
  accent: boolean,
  alpha: number
) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = "800 10.5px Inter, system-ui, sans-serif";
  const textW = ctx.measureText(text).width;
  const pillW = textW + 30;
  const pillH = 26;
  const x = cx - pillW / 2;
  const py = y - pillH / 2;

  ctx.fillStyle = "rgba(19, 67, 113, 0.96)";
  ctx.strokeStyle = accent ? "rgba(219, 13, 117, 0.95)" : "rgba(255, 255, 255, 0.35)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x, py, pillW, pillH, 999);
  ctx.fill();
  ctx.stroke();

  // Leading status dot
  ctx.beginPath();
  ctx.arc(x + 12, y, 3, 0, Math.PI * 2);
  ctx.fillStyle = "#DB0D75";
  ctx.fill();

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(text, x + 21, y + 0.5);
  ctx.restore();
}

function drawMiniBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  text: string,
  fill: string,
  textColor: string,
  borderColor: string,
  alpha: number
) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = "800 8px Inter, system-ui, sans-serif";
  const w = ctx.measureText(text).width + 10;
  const h = 15;
  ctx.fillStyle = fill;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, y - h / 2, w, h, 4);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = textColor;
  ctx.fillText(text, cx, y + 0.5);
  ctx.restore();
}

function drawMessageIconBubble(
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

  // Envelope V-flap vector line
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.38, cy - h * 0.25);
  ctx.lineTo(cx, cy + h * 0.14);
  ctx.lineTo(cx + w * 0.38, cy - h * 0.25);
  ctx.strokeStyle = accent ? "#FFFFFF" : "#134371";
  ctx.lineWidth = 1;
  ctx.stroke();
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

function drawWrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  lineH: number
) {
  const words = text.split(" ");
  let line = "";
  let currY = y;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, currY);
      line = words[i];
      currY += lineH;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, currY);
  }
}

/**
 * Interactive 20-second Mentorship storytelling loop on the right half-screen
 * + scroll-driven morph into a dense rotating 110-node 3D Knowledge Graph Globe.
 *
 * Stages (hero top):
 * 1) 0.0–3.4s: Request Broadcast from India to 10 global user nodes (Globe VISIBLE)
 * 2) 3.4–6.2s: Smart skill filtering dims crowd, experts read & top match locks (Globe VISIBLE)
 * 3) 6.2–10.6s: Globe hides -> Live 1-on-1 Meet conversation card (Globe HIDDEN)
 * 4) 10.6–14.2s: Globe returns -> Multi-user global connections wave (Globe VISIBLE)
 * 5) 14.2–20.0s: Globe hides -> Structured GrowHaz Knowledge Graph builds (Globe HIDDEN)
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

      // Determine desired amCharts World Globe visibility
      if (sm > 0.08) {
        reportGlobeVis(false);
      } else if (cycleTime < 6.2 || (cycleTime >= 10.6 && cycleTime < 14.2)) {
        reportGlobeVis(true);
      } else {
        reportGlobeVis(false);
      }

      // Right-half stage metrics
      const stageCx = isDesktop ? width * 0.74 : globeMetrics.cx;
      const stageCy = height * 0.50;
      const stageW = isDesktop ? Math.min(width * 0.41, 520) : width * 0.76;
      const stageH = Math.min(height * 0.66, 480);
      const pillY = Math.max(height * 0.145, 96);

      // Visual node coordinates positioned inside the globe circle
      const mapRadius = Math.min(globeMetrics.radius * 0.78, stageW * 0.52);
      const mapCx = isDesktop ? globeMetrics.cx - globeMetrics.radius * 0.08 : globeMetrics.cx;
      const mapCy = globeMetrics.cy;

      // -----------------------------------------------------------
      // HERO STORY STAGES (when not scrolled down into 3D KG Globe)
      // -----------------------------------------------------------
      if (flatAlpha > 0.02) {
        const sFade = flatAlpha * stageAlpha;

        // ---- STAGE 1 (0.0 -> 3.4s): Broadcast from India ----
        if (cycleTime < 3.4) {
          const st = cycleTime;
          const enter = Math.min(1, st / 0.4);
          const exit = Math.min(1, (3.4 - st) / 0.35);
          const a = sFade * enter * exit;
          const ox = mapCx + INDIA_ORIGIN.ox * mapRadius;
          const oy = mapCy + INDIA_ORIGIN.oy * mapRadius;

          if (isDesktop) {
            drawTopStatusPill(
              ctx,
              stageCx,
              pillY,
              "STEP 1 · REQUEST BROADCAST FROM INDIA",
              true,
              a
            );
          }

          // Pulsing broadcast rings from India
          for (let r = 0; r < 2; r++) {
            const rp = ((st * 0.75 + r * 0.5) % 1);
            ctx.save();
            ctx.beginPath();
            ctx.arc(ox, oy, 10 + rp * mapRadius * 0.55, 0, Math.PI * 2);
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
              ctx.globalAlpha = a * 0.55;
              const { mx, my } = drawQuadraticArc(ctx, ox, oy, px, py, 24 + (idx % 3) * 14);
              ctx.strokeStyle = peer.isCandidate ? "#DB0D75" : "#134371";
              ctx.lineWidth = peer.isCandidate ? 1.8 : 1.1;
              ctx.setLineDash([4, 4]);
              ctx.stroke();

              // Traveling request pulse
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

            // Peer dot
            ctx.save();
            ctx.globalAlpha = a;
            ctx.beginPath();
            ctx.arc(px, py, 5.2, 0, Math.PI * 2);
            ctx.fillStyle = "#FFFFFF";
            ctx.fill();
            ctx.lineWidth = 1.8;
            ctx.strokeStyle = "#134371";
            ctx.stroke();

            if (isDesktop) {
              ctx.font = "700 8.5px Inter, system-ui, sans-serif";
              ctx.textAlign = "center";
              ctx.fillStyle = "#134371";
              ctx.fillText(peer.label, px, py + 14);
            }
            ctx.restore();

            // Pop-up message bubble after arc lands
            if (arcT > 0.82 && isDesktop) {
              const pop = easeOutBack(Math.min(1, (st - delay - 0.65) / 0.35));
              drawMessageIconBubble(ctx, px, py - 15, pop, peer.isCandidate, a);
            }
          });

          // India Origin Hub
          ctx.save();
          ctx.globalAlpha = a;
          ctx.beginPath();
          ctx.arc(ox, oy, 9, 0, Math.PI * 2);
          ctx.fillStyle = "#134371";
          ctx.fill();
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = "#DB0D75";
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(ox, oy, 3, 0, Math.PI * 2);
          ctx.fillStyle = "#FFFFFF";
          ctx.fill();
          ctx.restore();

          if (isDesktop) {
            drawMiniBadge(
              ctx,
              ox,
              oy + 20,
              "LEARNER · INDIA",
              "#134371",
              "#FFFFFF",
              "#DB0D75",
              a
            );
          }
        }

        // ---- STAGE 2 (3.4 -> 6.2s): Smart Skill Filtering & Expert Reading ----
        if (cycleTime >= 3.4 && cycleTime < 6.2) {
          const st = cycleTime - 3.4;
          const enter = Math.min(1, st / 0.35);
          const exit = Math.min(1, (2.8 - st) / 0.35);
          const a = sFade * enter * exit;
          const locked = st >= 1.5; // 4.9s in global cycle
          const ox = mapCx + INDIA_ORIGIN.ox * mapRadius;
          const oy = mapCy + INDIA_ORIGIN.oy * mapRadius;

          if (isDesktop) {
            drawTopStatusPill(
              ctx,
              stageCx,
              pillY,
              "STEP 2 · FILTERING FOR DOMAIN EXPERTS",
              locked,
              a
            );
          }

          GLOBAL_PEERS.forEach((peer) => {
            const px = mapCx + peer.ox * mapRadius;
            const py = mapCy + peer.oy * mapRadius;

            if (!peer.isCandidate) {
              // Dim non-matching crowd
              ctx.save();
              ctx.globalAlpha = a * 0.22;
              ctx.beginPath();
              ctx.arc(px, py, 4.2, 0, Math.PI * 2);
              ctx.fillStyle = "#9CB0C4";
              ctx.fill();
              ctx.restore();
              return;
            }

            // Illuminated specialist candidates
            const isHeroMatch = locked && peer.isTopMatch;
            const peerAlpha = locked && !peer.isTopMatch ? a * 0.45 : a;

            if (isHeroMatch) {
              // Bold glowing locked arc between India and Top Expert
              ctx.save();
              ctx.globalAlpha = a;
              const { mx, my } = drawQuadraticArc(ctx, ox, oy, px, py, 36);
              ctx.strokeStyle = "rgba(219, 13, 117, 0.28)";
              ctx.lineWidth = 7;
              ctx.stroke();

              ctx.strokeStyle = "#DB0D75";
              ctx.lineWidth = 2.6;
              ctx.stroke();

              const pt = evalQuadBezier(ox, oy, mx, my, px, py, (st * 1.1) % 1);
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
              ctx.fillStyle = "#FFFFFF";
              ctx.fill();
              ctx.strokeStyle = "#DB0D75";
              ctx.lineWidth = 1.6;
              ctx.stroke();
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

            // Candidate node ring
            ctx.save();
            ctx.globalAlpha = peerAlpha;
            const pulseR = isHeroMatch ? 14 + Math.sin(timeSec * 8) * 3 : 11 + Math.sin(timeSec * 5) * 2;
            ctx.beginPath();
            ctx.arc(px, py, pulseR, 0, Math.PI * 2);
            ctx.strokeStyle = isHeroMatch
              ? "rgba(219, 13, 117, 0.55)"
              : "rgba(19, 67, 113, 0.35)";
            ctx.lineWidth = 1.5;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(px, py, isHeroMatch ? 7.5 : 6, 0, Math.PI * 2);
            ctx.fillStyle = isHeroMatch ? "#DB0D75" : "#134371";
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = "#FFFFFF";
            ctx.stroke();
            ctx.restore();

            if (isDesktop) {
              if (isHeroMatch) {
                drawMiniBadge(
                  ctx,
                  px,
                  py - 20,
                  "EXPERT · SECURITY & AI",
                  "#134371",
                  "#FFFFFF",
                  "#DB0D75",
                  a
                );
                drawMiniBadge(
                  ctx,
                  px,
                  py + 20,
                  "MATCHED",
                  "#DB0D75",
                  "#FFFFFF",
                  "#FFFFFF",
                  a
                );
              } else if (!locked) {
                drawMiniBadge(
                  ctx,
                  px,
                  py - 18,
                  "READING...",
                  "#FFFFFF",
                  "#134371",
                  "#134371",
                  peerAlpha
                );
              }
            }
          });

          // India Origin
          ctx.save();
          ctx.globalAlpha = a;
          ctx.beginPath();
          ctx.arc(ox, oy, 8.5, 0, Math.PI * 2);
          ctx.fillStyle = "#134371";
          ctx.fill();
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = "#DB0D75";
          ctx.stroke();
          ctx.restore();

          if (isDesktop) {
            drawMiniBadge(
              ctx,
              ox,
              oy + 20,
              "LEARNER · INDIA",
              "#134371",
              "#FFFFFF",
              "#DB0D75",
              a
            );
          }
        }

        // ---- STAGE 3 (6.2 -> 10.6s): Live 1-on-1 Meet Conversation Panel (Globe HIDDEN) ----
        if (cycleTime >= 6.2 && cycleTime < 10.6 && isDesktop) {
          const st = cycleTime - 6.2;
          const enter = easeOutCubic(Math.min(1, st / 0.45));
          const exit = Math.min(1, (4.4 - st) / 0.4);
          const a = sFade * enter * exit;

          const cardW = Math.min(stageW * 0.92, 410);
          const cardH = 266;
          const cardX = stageCx - cardW / 2;
          const cardY = stageCy - cardH / 2 + (1 - enter) * 18;
          const cut = 14;

          ctx.save();
          ctx.globalAlpha = a;

          // Card drop shadow & chamfered body
          ctx.shadowColor = "rgba(19, 67, 113, 0.14)";
          ctx.shadowBlur = 24;
          ctx.shadowOffsetY = 10;
          drawChamferedRect(ctx, cardX, cardY, cardW, cardH, cut);
          ctx.fillStyle = "#FFFFFF";
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.shadowOffsetY = 0;
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = "#134371";
          ctx.stroke();

          // Fuchsia top-left corner bracket accent
          ctx.beginPath();
          ctx.moveTo(cardX, cardY + cut + 14);
          ctx.lineTo(cardX, cardY + cut);
          ctx.lineTo(cardX + cut, cardY);
          ctx.lineTo(cardX + cut + 24, cardY);
          ctx.strokeStyle = "#DB0D75";
          ctx.lineWidth = 2.6;
          ctx.stroke();

          // Header bar
          const headerY = cardY + 26;
          ctx.beginPath();
          ctx.moveTo(cardX + 18, cardY + 46);
          ctx.lineTo(cardX + cardW - 18, cardY + 46);
          ctx.strokeStyle = "rgba(19, 67, 113, 0.14)";
          ctx.lineWidth = 1;
          ctx.stroke();

          // Pulsing live fuchsia dot
          ctx.beginPath();
          ctx.arc(cardX + 28, headerY, 4.2 + Math.sin(timeSec * 8) * 0.8, 0, Math.PI * 2);
          ctx.fillStyle = "#DB0D75";
          ctx.fill();

          ctx.font = "800 10.5px Inter, system-ui, sans-serif";
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "#134371";
          ctx.fillText("LIVE MEET · 1-ON-1 MENTORSHIP", cardX + 40, headerY + 0.5);

          // Participant badges + animated waveform between them
          const pRowY = cardY + 80;
          const badgeW = 122;
          const badgeH = 30;
          const leftBx = cardX + 20;
          const rightBx = cardX + cardW - 20 - badgeW;

          // Learner badge
          ctx.fillStyle = "#F4F7FA";
          ctx.strokeStyle = "rgba(19, 67, 113, 0.35)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(leftBx, pRowY - badgeH / 2, badgeW, badgeH, 6);
          ctx.fill();
          ctx.stroke();
          ctx.font = "800 9px Inter, system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#134371";
          ctx.fillText("LEARNER · INDIA", leftBx + badgeW / 2, pRowY + 0.5);

          // Verified Expert badge
          ctx.fillStyle = "#134371";
          ctx.strokeStyle = "#DB0D75";
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.roundRect(rightBx, pRowY - badgeH / 2, badgeW, badgeH, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#FFFFFF";
          ctx.fillText("VERIFIED EXPERT", rightBx + badgeW / 2, pRowY + 0.5);

          // Multi-bar audio/video waveform between the two badges
          const waveStart = leftBx + badgeW + 10;
          const waveEnd = rightBx - 10;
          const barCount = 9;
          const barGap = (waveEnd - waveStart) / (barCount - 1);
          for (let i = 0; i < barCount; i++) {
            const bx = waveStart + i * barGap;
            const amp = 4 + Math.abs(Math.sin(timeSec * 6.5 + i * 0.7)) * 11;
            ctx.fillStyle = i % 2 === 0 ? "#DB0D75" : "#134371";
            ctx.beginPath();
            ctx.roundRect(bx - 1.5, pRowY - amp, 3, amp * 2, 1.5);
            ctx.fill();
          }

          // Dialogue Bubble 1 (Learner)
          const b1T = easeOutCubic(Math.max(0, Math.min(1, (st - 0.55) / 0.45)));
          if (b1T > 0.02) {
            ctx.save();
            ctx.globalAlpha = a * b1T;
            const bx = cardX + 20;
            const by = cardY + 114 + (1 - b1T) * 8;
            const bw = cardW - 76;
            const bh = 46;
            ctx.fillStyle = "#F4F7FA";
            ctx.strokeStyle = "rgba(19, 67, 113, 0.2)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(bx, by, bw, bh, 8);
            ctx.fill();
            ctx.stroke();
            ctx.font = "600 11px Inter, system-ui, sans-serif";
            ctx.textAlign = "left";
            ctx.fillStyle = "#2B4563";
            drawWrapText(
              ctx,
              "How do we harden JWT auth & smart contracts?",
              bx + 12,
              by + 17,
              bw - 24,
              15
            );
            ctx.restore();
          }

          // Dialogue Bubble 2 (Expert)
          const b2T = easeOutCubic(Math.max(0, Math.min(1, (st - 1.55) / 0.45)));
          if (b2T > 0.02) {
            ctx.save();
            ctx.globalAlpha = a * b2T;
            const bw = cardW - 68;
            const bh = 46;
            const bx = cardX + cardW - 20 - bw;
            const by = cardY + 170 + (1 - b2T) * 8;
            ctx.fillStyle = "#134371";
            ctx.beginPath();
            ctx.roundRect(bx, by, bw, bh, 8);
            ctx.fill();
            ctx.font = "600 11px Inter, system-ui, sans-serif";
            ctx.textAlign = "left";
            ctx.fillStyle = "#FFFFFF";
            drawWrapText(
              ctx,
              "Sharing screen — let's audit the flow & patch it live.",
              bx + 12,
              by + 17,
              bw - 24,
              15
            );
            ctx.restore();
          }

          // Bottom status strip
          const footY = cardY + cardH - 22;
          ctx.fillStyle = "rgba(219, 13, 117, 0.08)";
          ctx.beginPath();
          ctx.roundRect(cardX + 18, footY - 12, cardW - 36, 24, 6);
          ctx.fill();

          ctx.font = "800 8.5px Inter, system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "#134371";
          ctx.fillText("KNOWLEDGE TRANSFER IN PROGRESS  →  GRAPH CAPTURE", stageCx, footY + 0.5);

          ctx.restore();
        }

        // ---- STAGE 4 (10.6 -> 14.2s): Multi-User Global Connections Wave (Globe VISIBLE) ----
        if (cycleTime >= 10.6 && cycleTime < 14.2) {
          const st = cycleTime - 10.6;
          const enter = Math.min(1, st / 0.35);
          const exit = Math.min(1, (3.6 - st) / 0.35);
          const a = sFade * enter * exit;

          if (isDesktop) {
            drawTopStatusPill(
              ctx,
              stageCx,
              pillY,
              "STEP 4 · MULTIPLE LEARNERS & EXPERTS CONNECTING GLOBALLY",
              true,
              a
            );
          }

          MULTI_WAVE_LINKS.forEach((lk, idx) => {
            const x1 = mapCx + lk.fromOx * mapRadius;
            const y1 = mapCy + lk.fromOy * mapRadius;
            const x2 = mapCx + lk.toOx * mapRadius;
            const y2 = mapCy + lk.toOy * mapRadius;
            const progress = Math.max(0, Math.min(1, (st - lk.delay) / 1.0));
            const easeP = easeOutCubic(progress);

            if (progress > 0.02) {
              ctx.save();
              ctx.globalAlpha = a * 0.85;
              const { mx, my } = drawQuadraticArc(ctx, x1, y1, x2, y2, 28 + (idx % 2) * 18);
              ctx.strokeStyle = idx % 2 === 0 ? "#DB0D75" : "#134371";
              ctx.lineWidth = idx % 2 === 0 ? 2.2 : 1.7;
              ctx.stroke();

              // Moving pulse dot
              const pt = evalQuadBezier(x1, y1, mx, my, x2, y2, (st * 0.9 + idx * 0.2) % 1);
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, 3.6, 0, Math.PI * 2);
              ctx.fillStyle = "#FFFFFF";
              ctx.fill();
              ctx.strokeStyle = idx % 2 === 0 ? "#DB0D75" : "#134371";
              ctx.lineWidth = 1.6;
              ctx.stroke();
              ctx.restore();
            }

            // Endpoints
            [
              { x: x1, y: y1 },
              { x: x2, y: y2 },
            ].forEach((ep) => {
              ctx.save();
              ctx.globalAlpha = a;
              ctx.beginPath();
              ctx.arc(ep.x, ep.y, 5.5, 0, Math.PI * 2);
              ctx.fillStyle = idx % 2 === 0 ? "#DB0D75" : "#134371";
              ctx.fill();
              ctx.lineWidth = 1.6;
              ctx.strokeStyle = "#FFFFFF";
              ctx.stroke();
              ctx.restore();
            });

            // Mini status flashes ("CONNECTED" / "LOGGED")
            if (isDesktop && easeP > 0.88 && idx < 4) {
              const midX = (x1 + x2) * 0.5;
              const midY = (y1 + y2) * 0.5 - 12 - (idx % 2) * 10;
              const isLogged = idx % 2 === 1;
              drawMiniBadge(
                ctx,
                midX,
                midY,
                isLogged ? "LOGGED" : "CONNECTED",
                isLogged ? "#FFFFFF" : "#134371",
                isLogged ? "#134371" : "#FFFFFF",
                isLogged ? "#134371" : "#DB0D75",
                a
              );
            }
          });
        }

        // ---- STAGE 5 (14.2 -> 20.0s): Structured GrowHaz Knowledge Graph (Globe HIDDEN) ----
        if (cycleTime >= 14.2) {
          const st = cycleTime - 14.2;
          const enter = easeOutCubic(Math.min(1, st / 0.7));
          const exit = Math.min(1, (5.8 - st) / 0.45);
          const a = sFade * enter * exit;

          if (isDesktop) {
            drawTopStatusPill(
              ctx,
              stageCx,
              pillY,
              "STEP 5 · BUILDING LIVE KNOWLEDGE GRAPH",
              true,
              a
            );
          }

          const gW = stageW * 0.46;
          const gH = stageH * 0.42;

          const hubCoords = KG_HUBS.map((h) => ({
            x: stageCx + h.nx * gW * (0.25 + 0.75 * enter),
            y: stageCy + h.ny * gH * (0.25 + 0.75 * enter),
            label: h.label,
          }));
          const leafCoords = KG_LEAVES.map((l) => ({
            x: stageCx + l.nx * gW * (0.15 + 0.85 * enter),
            y: stageCy + l.ny * gH * (0.15 + 0.85 * enter),
            hubIdx: l.hubIdx,
            isExpert: l.isExpert,
          }));

          // Cross-hub backbone edges (pentagon + star links to center BLOCKCHAIN hub)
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
            ctx.globalAlpha = a * 0.55;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = idx % 2 === 0 ? "#DB0D75" : "#134371";
            ctx.lineWidth = idx < 5 ? 1.8 : 1.25;
            ctx.stroke();

            // Flowing knowledge pulse
            if (!reducedMotion) {
              const pt = (st * 0.55 + idx * 0.19) % 1;
              ctx.beginPath();
              ctx.arc(p1.x + (p2.x - p1.x) * pt, p1.y + (p2.y - p1.y) * pt, 3, 0, Math.PI * 2);
              ctx.fillStyle = idx % 2 === 0 ? "#DB0D75" : "#134371";
              ctx.fill();
            }
            ctx.restore();
          });

          // Hub -> Leaf expert/learner edges
          leafCoords.forEach((lf, idx) => {
            const h = hubCoords[lf.hubIdx];
            ctx.save();
            ctx.globalAlpha = a * 0.45;
            ctx.beginPath();
            ctx.moveTo(h.x, h.y);
            ctx.lineTo(lf.x, lf.y);
            ctx.strokeStyle = lf.isExpert ? "#134371" : "#546E8A";
            ctx.lineWidth = 1.2;
            ctx.stroke();

            if (!reducedMotion) {
              const pt = (st * 0.7 + idx * 0.14) % 1;
              ctx.beginPath();
              ctx.arc(h.x + (lf.x - h.x) * pt, h.y + (lf.y - h.y) * pt, 2.2, 0, Math.PI * 2);
              ctx.fillStyle = lf.isExpert ? "#DB0D75" : "#134371";
              ctx.fill();
            }
            ctx.restore();
          });

          // Leaf Expert & Learner nodes
          leafCoords.forEach((lf) => {
            ctx.save();
            ctx.globalAlpha = a;
            ctx.beginPath();
            ctx.arc(lf.x, lf.y, lf.isExpert ? 7 : 5.5, 0, Math.PI * 2);
            ctx.fillStyle = lf.isExpert ? "#FFFFFF" : "#F4F7FA";
            ctx.fill();
            ctx.lineWidth = lf.isExpert ? 2 : 1.5;
            ctx.strokeStyle = lf.isExpert ? "#DB0D75" : "#134371";
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(lf.x, lf.y, 2.2, 0, Math.PI * 2);
            ctx.fillStyle = lf.isExpert ? "#DB0D75" : "#134371";
            ctx.fill();
            ctx.restore();
          });

          // 5 Central Chamfered Deep-Navy Topic Hubs
          hubCoords.forEach((h) => {
            const bw = isDesktop ? 104 : 60;
            const bh = isDesktop ? 32 : 20;
            ctx.save();
            ctx.globalAlpha = a;
            drawChamferedRect(ctx, h.x - bw / 2, h.y - bh / 2, bw, bh, 7);
            ctx.fillStyle = "#134371";
            ctx.fill();
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = "#DB0D75";
            ctx.stroke();

            if (isDesktop) {
              ctx.font = "800 8.8px Inter, system-ui, sans-serif";
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillStyle = "#FFFFFF";
              ctx.fillText(h.label, h.x, h.y + 0.5);
            }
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
