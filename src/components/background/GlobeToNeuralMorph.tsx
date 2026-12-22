import { useEffect, useRef } from "react";
import { readMobileHeroSlot, type MobileHeroSlot } from "@/lib/mobileHeroSlot";

interface GlobeToNeuralMorphProps {
  active: boolean;
}

type NodeRole = "input" | "core" | "output";

interface BusinessNode {
  id: string;
  label: string;
  sublabel: string;
  role: NodeRole;
  col: number; // 0 = input, 1 = replicated AI cores, 2 = automated outcomes
  row: number;
  x: number;
  y: number;
  // Replication timing offset (0 = center AI core appears first, outer nodes bud out sequentially)
  spawnDelay: number;
  activation: number;
  isOriginCore?: boolean;
}

interface SynapticEdge {
  from: number;
  to: number;
  weight: number;
}

interface DataPulse {
  edgeIdx: number;
  t: number;
  speed: number;
  isAccent: boolean;
}

interface SpherePoint {
  x: number;
  y: number;
  z: number;
  isAccent: boolean;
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
  depthNorm: number; // 0 (back) -> 1 (front)
}

interface TaskBlueprint {
  id: string;
  label: string;
  sublabel: string;
  role: NodeRole;
  col: number;
  row: number;
  spawnDelay: number;
  isOriginCore?: boolean;
}

const TASK_BLUEPRINTS: TaskBlueprint[] = [
  // Column 0 — Incoming Business Tasks (Inputs)
  { id: "whatsapp", label: "WhatsApp", sublabel: "Chats", role: "input", col: 0, row: 0, spawnDelay: 0.24 },
  { id: "leads", label: "Leads", sublabel: "Inquiries", role: "input", col: 0, row: 1, spawnDelay: 0.16 },
  { id: "docs", label: "Documents", sublabel: "PDF & Data", role: "input", col: 0, row: 2, spawnDelay: 0.20 },
  { id: "meetings", label: "Meetings", sublabel: "Calls & Notes", role: "input", col: 0, row: 3, spawnDelay: 0.28 },

  // Column 1 — Central Neural Block -> Replicates into Specialized AI Agents
  { id: "nlp", label: "NLP Engine", sublabel: "Intent AI", role: "core", col: 1, row: 0, spawnDelay: 0.08 },
  { id: "core", label: "AI CORE", sublabel: "Neural Block", role: "core", col: 1, row: 1, spawnDelay: 0.0, isOriginCore: true },
  { id: "router", label: "Workflow AI", sublabel: "Orchestrator", role: "core", col: 1, row: 2, spawnDelay: 0.10 },

  // Column 2 — Automated Business Outcomes (Outputs)
  { id: "replies", label: "24/7 Replies", sublabel: "Instant", role: "output", col: 2, row: 0, spawnDelay: 0.34 },
  { id: "crm", label: "CRM Sync", sublabel: "DNA Profile", role: "output", col: 2, row: 1, spawnDelay: 0.28 },
  { id: "apps", label: "APK & Apps", sublabel: "Auto Build", role: "output", col: 2, row: 2, spawnDelay: 0.32 },
  { id: "reports", label: "Audit & Docs", sublabel: "Verified", role: "output", col: 2, row: 3, spawnDelay: 0.38 },
];

const COL_COUNTS = [4, 3, 4];
const SPHERE_NODE_COUNT = 135;
const SPHERE_PULSE_COUNT = 44;
const SPHERE_TILT_X = 0.31;

function drawMini3DNeuralBlock(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  isAccent: boolean,
  alpha: number
) {
  const rx = size;
  const ry = size * 0.58;
  const h = size * 1.12;
  const topY = cy - h * 0.5;
  const botY = topY + h;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Left vertical 3D facet
  ctx.fillStyle = isAccent ? "#0D2F52" : "#285685";
  ctx.beginPath();
  ctx.moveTo(cx - rx, topY);
  ctx.lineTo(cx, topY + ry);
  ctx.lineTo(cx, botY + ry);
  ctx.lineTo(cx - rx, botY);
  ctx.closePath();
  ctx.fill();

  // Right vertical 3D facet
  ctx.fillStyle = isAccent ? "#134371" : "#D8E2EB";
  ctx.beginPath();
  ctx.moveTo(cx, topY + ry);
  ctx.lineTo(cx + rx, topY);
  ctx.lineTo(cx + rx, botY);
  ctx.lineTo(cx, botY + ry);
  ctx.closePath();
  ctx.fill();

  // Top diamond 3D facet
  ctx.fillStyle = isAccent ? "#1E5B94" : "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(cx, topY - ry);
  ctx.lineTo(cx + rx, topY);
  ctx.lineTo(cx, topY + ry);
  ctx.lineTo(cx - rx, topY);
  ctx.closePath();
  ctx.fill();

  // Crisp beveled edge highlight
  ctx.strokeStyle = isAccent ? "rgba(219, 13, 117, 0.9)" : "rgba(19, 67, 113, 0.65)";
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(cx - rx, topY);
  ctx.lineTo(cx, topY + ry);
  ctx.lineTo(cx + rx, topY);
  ctx.moveTo(cx, topY + ry);
  ctx.lineTo(cx, botY + ry);
  ctx.stroke();

  // Glowing fuchsia neural core dot on top facet
  ctx.beginPath();
  ctx.arc(cx, topY, Math.max(1.5, size * 0.28), 0, Math.PI * 2);
  ctx.fillStyle = "#DB0D75";
  ctx.fill();

  ctx.restore();
}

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

function buildFibonacciNeuralSphere(count: number): {
  nodes: SpherePoint[];
  edges: SphereEdge[];
  pulses: SpherePulse[];
} {
  const nodes: SpherePoint[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    nodes.push({
      x: Math.cos(theta) * r,
      y,
      z: Math.sin(theta) * r,
      isAccent: i < 11 ? i === 5 || i % 2 === 0 : i % 5 === 0,
      activation: i % 7 === 0 ? 0.75 : 0.2,
    });
  }

  // Nearest-neighbor geodesic synaptic edges (dist3D < 0.44, capped at 6 edges per node)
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
      if (d < 0.44) {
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
        isAccent: (nodes[a].isAccent && nodes[b].isAccent) || edges.length % 7 === 0,
      });
    }
  }

  // Pre-seeded spherical pulse particles gliding smoothly along geodesic arcs
  const pulses: SpherePulse[] = [];
  if (edges.length > 0) {
    for (let i = 0; i < SPHERE_PULSE_COUNT; i++) {
      const edgeIdx = (i * 5) % edges.length;
      pulses.push({
        edgeIdx,
        t: (i * 0.29) % 1,
        speed: 0.36 + (i % 5) * 0.08,
        isAccent: i % 3 === 0 || edges[edgeIdx].isAccent,
      });
    }
  }

  return { nodes, edges, pulses };
}

function projectSpherePoint(
  p: SpherePoint,
  cx: number,
  cy: number,
  radius: number,
  cosY: number,
  sinY: number,
  cosX: number,
  sinX: number
): ProjectedPoint {
  // Rotate around Y axis
  const rx = p.x * cosY + p.z * sinY;
  const rz1 = -p.x * sinY + p.z * cosY;
  // Tilt around X axis
  const ry = p.y * cosX - rz1 * sinX;
  const rz = p.y * sinX + rz1 * cosX;
  // Gentle perspective factor
  const persp = 1 / (1 - rz * 0.14);
  return {
    x: cx + rx * radius * persp,
    y: cy + ry * radius * persp,
    z: rz,
    depthNorm: Math.max(0, Math.min(1, (rz + 1) * 0.5)),
  };
}

function drawSphereMeridians(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotY: number,
  alpha: number
) {
  const cosX = Math.cos(SPHERE_TILT_X);
  const sinX = Math.sin(SPHERE_TILT_X);
  const steps = 48;

  ctx.save();
  ctx.lineWidth = 0.85;
  ctx.strokeStyle = `rgba(19, 67, 113, ${0.14 * alpha})`;

  // 2 longitudinal meridians + 1 equator latitude arc
  const meridianAngles = [rotY, rotY + Math.PI * 0.5];
  for (const ang of meridianAngles) {
    const cY = Math.cos(ang);
    const sY = Math.sin(ang);
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const phi = (i / steps) * Math.PI * 2;
      const x = Math.cos(phi);
      const y = Math.sin(phi);
      const rx = x * cY;
      const rz1 = -x * sY;
      const ry = y * cosX - rz1 * sinX;
      const rz = y * sinX + rz1 * cosX;
      const persp = 1 / (1 - rz * 0.14);
      const sx = cx + rx * radius * persp;
      const sy = cy + ry * radius * persp;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  }

  // Equator arc
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * Math.PI * 2 + rotY;
    const x = Math.cos(theta);
    const z = Math.sin(theta);
    const ry = -z * sinX;
    const rz = z * cosX;
    const persp = 1 / (1 - rz * 0.14);
    const sx = cx + x * radius * persp;
    const sy = cy + ry * radius * persp;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.strokeStyle = `rgba(219, 13, 117, ${0.12 * alpha})`;
  ctx.stroke();
  ctx.restore();
}

function buildBusinessNetwork(w: number, h: number, slot: MobileHeroSlot | null = null): {
  nodes: BusinessNode[];
  edges: SynapticEdge[];
  originX: number;
  originY: number;
} {
  const isDesktop = w >= 1024;
  // Strictly on the right half-screen on desktop (55% to 93% width); resized & centered inside mobile hero slot
  const startX = isDesktop ? w * 0.55 : w * 0.14;
  const endX = isDesktop ? w * 0.93 : w * 0.86;
  const colXs = [startX, (startX + endX) * 0.5, endX];

  let topY: number;
  let bottomY: number;
  if (isDesktop) {
    topY = Math.max(h * 0.17, 108);
    bottomY = Math.min(h * 0.84, h - 80);
  } else {
    const halfH = slot ? Math.min(slot.height * 0.44, 126) : 120;
    const centerY = slot ? slot.cy : h * 0.52;
    topY = centerY - halfH;
    bottomY = centerY + halfH;
  }
  const usableH = Math.max(bottomY - topY, isDesktop ? 260 : 190);

  const nodes: BusinessNode[] = TASK_BLUEPRINTS.map((bp) => {
    const count = COL_COUNTS[bp.col];
    const stepY = usableH / (count + 1);
    const x = colXs[bp.col];
    const y = topY + stepY * (bp.row + 1);
    return {
      ...bp,
      x,
      y,
      activation: bp.isOriginCore ? 0.65 : 0.18,
    };
  });

  const coreNode = nodes.find((n) => n.isOriginCore) || nodes[5];
  const originX = coreNode.x;
  const originY = coreNode.y;

  const edges: SynapticEdge[] = [];
  const col0 = nodes.map((n, idx) => ({ n, idx })).filter((o) => o.n.col === 0);
  const col1 = nodes.map((n, idx) => ({ n, idx })).filter((o) => o.n.col === 1);
  const col2 = nodes.map((n, idx) => ({ n, idx })).filter((o) => o.n.col === 2);

  // Connect Input tasks -> Replicated AI Core Blocks
  col0.forEach((a) => {
    col1.forEach((b) => {
      edges.push({
        from: a.idx,
        to: b.idx,
        weight: b.n.isOriginCore ? 0.92 : 0.55,
      });
    });
  });

  // Connect AI Core Blocks vertically (replication backbone)
  edges.push({ from: col1[1].idx, to: col1[0].idx, weight: 0.95 });
  edges.push({ from: col1[1].idx, to: col1[2].idx, weight: 0.95 });

  // Connect Replicated AI Core Blocks -> Automated Business Outcomes
  col1.forEach((a) => {
    col2.forEach((b) => {
      edges.push({
        from: a.idx,
        to: b.idx,
        weight: a.n.isOriginCore ? 0.92 : 0.6,
      });
    });
  });

  return { nodes, edges, originX, originY };
}

function easeOutBack(t: number) {
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function drawChamferedBlock(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  cut: number
) {
  const x = cx - w / 2;
  const y = cy - h / 2;
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
}

/**
 * 4-Stage Automation Visual Narrative + Scroll-Driven 3D Neural Network Globe:
 * - At scroll top: Globe shrinks -> AI CORE Neural Block -> 11-node Business Task Network
 *   on the right half-screen with crisp labels and forward-propagation pulses.
 * - On scroll down (scrollY 60px -> 360px): Smoothly morphs & replicates into a rotating
 *   135-node 3D Neural Block/Synapse Globe at the exact right-side position and radius of the Home globe.
 */
export function GlobeToNeuralMorph({ active }: GlobeToNeuralMorphProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRef = useRef(active);
  const wakeRef = useRef<(() => void) | null>(null);
  const timelineRef = useRef(active ? 1 : 0);
  const targetScrollRef = useRef(0);
  const scrollMorphRef = useRef(0);

  useEffect(() => {
    activeRef.current = active;
    if (active && typeof window !== "undefined" && window.scrollY < 40) {
      targetScrollRef.current = 0;
      scrollMorphRef.current = 0;
    }
    if (active) {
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
    let dpr = Math.min(window.devicePixelRatio || 1, width >= 1024 ? 2 : 1.25);

    let lastSlotCy = -9999;
    let net = buildBusinessNetwork(width, height, readMobileHeroSlot(width, height));
    let globeMetrics = getMatchingGlobeMetrics(width, height);
    const sphere = buildFibonacciNeuralSphere(SPHERE_NODE_COUNT);
    const pulses: DataPulse[] = [];

    const updateScrollTarget = () => {
      const startY = width >= 1024 ? 60 : 260;
      targetScrollRef.current = Math.max(0, Math.min(1, (window.scrollY - startY) / 300));
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, width >= 1024 ? 2 : 1.25);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const slot = readMobileHeroSlot(width, height);
      lastSlotCy = slot ? slot.cy : -9999;
      net = buildBusinessNetwork(width, height, slot);
      globeMetrics = getMatchingGlobeMetrics(width, height);
      updateScrollTarget();
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", updateScrollTarget, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();
    let spawnAccum = 0;

    const spawnPulse = () => {
      if (net.edges.length === 0) return;
      const idx = Math.floor(Math.random() * net.edges.length);
      pulses.push({
        edgeIdx: idx,
        t: 0,
        speed: 0.65 + Math.random() * 0.45,
        isAccent: Math.random() > 0.35,
      });
      if (pulses.length > 26) {
        pulses.shift();
      }
    };

    const tick = (now: number) => {
      if (width < 1024 && now - lastTime < 30 && activeRef.current) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const target = activeRef.current ? 1 : 0;
      const rate = activeRef.current ? 0.54 : 1.1;

      if (reducedMotion) {
        timelineRef.current = target;
        scrollMorphRef.current = targetScrollRef.current;
      } else {
        if (timelineRef.current < target) {
          timelineRef.current = Math.min(1, timelineRef.current + dt * rate);
        } else if (timelineRef.current > target) {
          timelineRef.current = Math.max(0, timelineRef.current - dt * rate);
        }
        // Smooth scroll-morph damping
        const targetScroll = activeRef.current ? targetScrollRef.current : 0;
        scrollMorphRef.current +=
          (targetScroll - scrollMorphRef.current) * Math.min(1, dt * 7.5);
        if (Math.abs(targetScroll - scrollMorphRef.current) < 0.001) {
          scrollMorphRef.current = targetScroll;
        }
      }

      const p = timelineRef.current;
      ctx.clearRect(0, 0, width, height);

      if (p <= 0.01 && !activeRef.current) {
        rafId = 0;
        return;
      }

      const sm = easeInOutCubic(Math.max(0, Math.min(1, scrollMorphRef.current)));
      const flatLabelAlpha = Math.max(0, 1 - sm * 2.4);
      const flatEdgeFade = Math.max(0, 1 - sm * 1.4);

      const isDesktop = width >= 1024;
      const slot = isDesktop ? null : readMobileHeroSlot(width, height);
      if (!isDesktop && slot && Math.abs(slot.cy - lastSlotCy) > 1.5) {
        lastSlotCy = slot.cy;
        net = buildBusinessNetwork(width, height, slot);
      }
      const uiScale = isDesktop ? 1 : Math.max(0.62, Math.min(0.78, width / 520));
      const globalFade = isDesktop ? 1 : slot ? 0.22 + slot.visibleRatio * 0.78 : 0.24;
      const { nodes, edges, originX, originY } = net;
      const timeSec = now * 0.001;

      // Project 3D Fibonacci Neural Sphere vertices
      const rotY = reducedMotion ? 0.45 : timeSec * 0.22;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(SPHERE_TILT_X);
      const sinX = Math.sin(SPHERE_TILT_X);
      const projected =
        sm > 0.01
          ? sphere.nodes.map((sp) =>
              projectSpherePoint(
                sp,
                globeMetrics.cx,
                globeMetrics.cy,
                globeMetrics.radius,
                cosY,
                sinY,
                cosX,
                sinX
              )
            )
          : [];

      // Scroll Neural Globe backdrop: ocean-ice translucent sphere + fine rim + 3 meridian arcs
      if (sm > 0.01) {
        const sphereFade = sm * Math.min(1, p * 1.2) * (isDesktop ? 1 : 0.55);
        ctx.save();
        const bgGrad = ctx.createRadialGradient(
          globeMetrics.cx - globeMetrics.radius * 0.22,
          globeMetrics.cy - globeMetrics.radius * 0.22,
          globeMetrics.radius * 0.08,
          globeMetrics.cx,
          globeMetrics.cy,
          globeMetrics.radius
        );
        bgGrad.addColorStop(0, `rgba(235, 243, 250, ${0.32 * sphereFade})`);
        bgGrad.addColorStop(0.65, `rgba(200, 216, 230, ${0.26 * sphereFade})`);
        bgGrad.addColorStop(1, `rgba(19, 67, 113, ${0.14 * sphereFade})`);

        ctx.beginPath();
        ctx.arc(globeMetrics.cx, globeMetrics.cy, globeMetrics.radius, 0, Math.PI * 2);
        ctx.fillStyle = bgGrad;
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = `rgba(19, 67, 113, ${0.20 * sphereFade})`;
        ctx.stroke();
        ctx.restore();

        drawSphereMeridians(ctx, globeMetrics.cx, globeMetrics.cy, globeMetrics.radius, rotY, sphereFade);
      }

      // Stage 2: Central AI CORE block formation (p: 0.16 -> 0.42)
      const coreFormT = Math.max(0, Math.min(1, (p - 0.16) / 0.26));

      // Compute each of the 11 Business Task nodes' animated position (flat -> lerped to sphere vertex)
      const nodePositions = nodes.map((n, idx) => {
        let fx: number;
        let fy: number;
        let fScale: number;
        let fAlpha: number;

        if (n.isOriginCore) {
          fx = originX;
          fy = originY;
          fScale = coreFormT > 0 ? easeOutBack(coreFormT) : 0;
          fAlpha = coreFormT;
        } else {
          const startP = 0.38 + n.spawnDelay * 0.72;
          const rawT = Math.max(0, Math.min(1, (p - startP) / 0.34));
          const moveT = easeInOutCubic(rawT);
          fx = originX + (n.x - originX) * moveT;
          fy = originY + (n.y - originY) * moveT;
          fScale = rawT > 0 ? easeOutBack(Math.min(1, rawT * 1.15)) : 0;
          fAlpha = Math.min(1, rawT * 1.4);
        }

        if (sm > 0.01 && projected[idx]) {
          const sp = projected[idx];
          return {
            x: fx + (sp.x - fx) * sm,
            y: fy + (sp.y - fy) * sm,
            scale: fScale,
            alpha: fAlpha,
          };
        }
        return { x: fx, y: fy, scale: fScale, alpha: fAlpha };
      });

      // Stage 2 Energy Ring when globe condenses into the central Neural Block
      if (coreFormT > 0.05 && p < 0.72 && flatEdgeFade > 0.05) {
        const ringT = Math.max(0, Math.min(1, (p - 0.18) / 0.52));
        const ringRadius = 18 + ringT * 135;
        const ringAlpha = (1 - ringT) * 0.45 * globalFade * flatEdgeFade;
        ctx.beginPath();
        ctx.arc(originX, originY, ringRadius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(219, 13, 117, ${ringAlpha})`;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(originX, originY, ringRadius * 0.65, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(19, 67, 113, ${ringAlpha * 0.9})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Draw flat 2D synaptic pathways (fade out smoothly on scroll)
      if (flatEdgeFade > 0.01) {
        ctx.save();
        for (let i = 0; i < edges.length; i++) {
          const e = edges[i];
          const a = nodePositions[e.from];
          const b = nodePositions[e.to];
          const edgeAlpha = Math.min(a.alpha, b.alpha) * globalFade * flatEdgeFade;
          if (edgeAlpha <= 0.02) continue;

          const isBackbone = nodes[e.from].col === 1 && nodes[e.to].col === 1;
          ctx.beginPath();
          if (isBackbone) {
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
          } else {
            const midX = (a.x + b.x) * 0.5;
            ctx.moveTo(a.x, a.y);
            ctx.bezierCurveTo(midX, a.y, midX, b.y, b.x, b.y);
          }

          const isStrong = e.weight > 0.85;
          ctx.strokeStyle = isStrong
            ? `rgba(219, 13, 117, ${0.26 * edgeAlpha})`
            : `rgba(19, 67, 113, ${0.18 * edgeAlpha})`;
          ctx.lineWidth = isBackbone ? 2 : isStrong ? 1.5 : 1.05;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Draw 3D geodesic neural-globe edges + traveling spherical pulses on scroll
      if (sm > 0.01 && projected.length > 0) {
        const sphereEdgeFade = sm * Math.min(1, p * 1.2) * (isDesktop ? 1 : 0.45);
        ctx.save();
        for (let i = 0; i < sphere.edges.length; i++) {
          const se = sphere.edges[i];
          const a = projected[se.from];
          const b = projected[se.to];
          const depthFactor = (a.depthNorm + b.depthNorm) * 0.5;
          const eAlpha = sphereEdgeFade * (0.14 + depthFactor * 0.34);
          if (eAlpha <= 0.015) continue;

          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = se.isAccent
            ? `rgba(219, 13, 117, ${eAlpha})`
            : `rgba(19, 67, 113, ${eAlpha})`;
          ctx.lineWidth = se.isAccent ? 1.15 : 0.85;
          ctx.stroke();
        }
        ctx.restore();

        // Update & draw traveling spherical signal pulses
        for (let i = 0; i < sphere.nodes.length; i++) {
          const floor = sphere.nodes[i].isAccent ? 0.35 : 0.16;
          sphere.nodes[i].activation = Math.max(floor, sphere.nodes[i].activation - dt * 0.7);
        }

        for (let i = 0; i < sphere.pulses.length; i++) {
          const sp = sphere.pulses[i];
          if (!reducedMotion) {
            sp.t += dt * sp.speed;
            if (sp.t >= 1) {
              const finished = sphere.edges[sp.edgeIdx];
              if (finished && sphere.nodes[finished.to]) {
                sphere.nodes[finished.to].activation = 1;
              }
              sp.t = 0;
              sp.edgeIdx = (sp.edgeIdx + 1 + (i % 3)) % sphere.edges.length;
            }
          }
          const se = sphere.edges[sp.edgeIdx];
          if (!se) continue;
          const a = projected[se.from];
          const b = projected[se.to];
          const px = a.x + (b.x - a.x) * sp.t;
          const py = a.y + (b.y - a.y) * sp.t;
          const depthFactor = a.depthNorm + (b.depthNorm - a.depthNorm) * sp.t;
          const pAlpha = sphereEdgeFade * (0.22 + depthFactor * 0.65);

          ctx.beginPath();
          ctx.arc(px, py, 2.0 + depthFactor * 1.4, 0, Math.PI * 2);
          ctx.fillStyle = sp.isAccent
            ? `rgba(219, 13, 117, ${pAlpha})`
            : `rgba(19, 67, 113, ${pAlpha})`;
          ctx.fill();
        }
      }

      // Stage 4: Live flat forward-propagation pulses (fade out cleanly as globe takes over)
      const liveAlpha = Math.max(0, Math.min(1, (p - 0.72) / 0.28));
      if (liveAlpha > 0.2 && flatEdgeFade > 0.05 && !reducedMotion) {
        spawnAccum += dt;
        if (spawnAccum > 0.16) {
          spawnAccum = 0;
          spawnPulse();
        }

        for (let i = 0; i < nodes.length; i++) {
          const floor = nodes[i].isOriginCore ? 0.5 : 0.18;
          nodes[i].activation = Math.max(floor, nodes[i].activation - dt * 0.9);
        }

        for (let i = pulses.length - 1; i >= 0; i--) {
          const pulse = pulses[i];
          pulse.t += dt * pulse.speed;
          if (pulse.t >= 1) {
            const edge = edges[pulse.edgeIdx];
            if (edge && nodes[edge.to]) {
              nodes[edge.to].activation = 1;
            }
            pulses.splice(i, 1);
            continue;
          }

          const edge = edges[pulse.edgeIdx];
          if (!edge) continue;
          const a = nodePositions[edge.from];
          const b = nodePositions[edge.to];
          const isBackbone = nodes[edge.from].col === 1 && nodes[edge.to].col === 1;

          let px: number;
          let py: number;
          const t = pulse.t;
          if (isBackbone) {
            px = a.x + (b.x - a.x) * t;
            py = a.y + (b.y - a.y) * t;
          } else {
            const midX = (a.x + b.x) * 0.5;
            const inv = 1 - t;
            px =
              inv * inv * inv * a.x +
              3 * inv * inv * t * midX +
              3 * inv * t * t * midX +
              t * t * t * b.x;
            py =
              inv * inv * inv * a.y +
              3 * inv * inv * t * a.y +
              3 * inv * t * t * b.y +
              t * t * t * b.y;
          }

          ctx.beginPath();
          ctx.arc(px, py, pulse.isAccent ? 3.5 : 2.6, 0, Math.PI * 2);
          ctx.fillStyle = pulse.isAccent
            ? `rgba(219, 13, 117, ${0.9 * liveAlpha * globalFade * flatEdgeFade})`
            : `rgba(19, 67, 113, ${0.75 * liveAlpha * globalFade * flatEdgeFade})`;
          ctx.fill();
        }
      }

      // Column headers (desktop full size, mobile compact) once replicated
      if (liveAlpha > 0.05 && flatLabelAlpha > 0.02) {
        const headers = [
          { x: nodes[0].x, text: isDesktop ? "BUSINESS INPUTS" : "INPUTS" },
          { x: originX, text: isDesktop ? "AI NEURAL BLOCKS" : "AI CORE" },
          { x: nodes[nodes.length - 1].x, text: isDesktop ? "AUTO OUTCOMES" : "OUTCOMES" },
        ];
        const headerY = isDesktop
          ? Math.max(height * 0.145, 92)
          : (slot ? slot.cy - Math.min(slot.height * 0.44, 126) : height * 0.52 - 120) - 8;
        ctx.save();
        ctx.font = isDesktop
          ? "700 10px Inter, system-ui, sans-serif"
          : "800 8px Inter, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        headers.forEach((hd, idx) => {
          ctx.fillStyle =
            idx === 1
              ? `rgba(219, 13, 117, ${0.88 * liveAlpha * globalFade * flatLabelAlpha})`
              : `rgba(19, 67, 113, ${0.68 * liveAlpha * globalFade * flatLabelAlpha})`;
          ctx.fillText(hd.text, hd.x, headerY);
        });
        ctx.restore();
      }

      // Replicate & draw the 124 extra neural-globe nodes (depth-sorted back-to-front)
      if (sm > 0.01 && projected.length > 0) {
        const sphereNodeFade = sm * Math.min(1, p * 1.2) * (isDesktop ? 1 : 0.45);
        const order = [];
        for (let i = 11; i < sphere.nodes.length; i++) {
          order.push(i);
        }
        order.sort((u, v) => projected[u].z - projected[v].z);

        for (const i of order) {
          const sp = sphere.nodes[i];
          const pt = projected[i];
          const nAlpha = sphereNodeFade * (0.22 + pt.depthNorm * 0.54);
          if (nAlpha <= 0.02) continue;

          if (sp.isAccent) {
            const blockSize = (6.2 + pt.depthNorm * 3.8 + sp.activation * 1.0) * Math.min(1, sm * 1.15);
            drawMini3DNeuralBlock(ctx, pt.x, pt.y, blockSize, true, Math.min(0.92, nAlpha * 1.2));
          } else {
            const baseR = (2.4 + pt.depthNorm * 2.5 + sp.activation * 1.1) * Math.min(1, sm * 1.15);
            const isHot = sp.activation > 0.55;

            ctx.save();
            if (isHot && pt.depthNorm > 0.55) {
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, baseR + 4.2, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(219, 13, 117, ${0.18 * nAlpha})`;
              ctx.fill();
            }

            ctx.beginPath();
            ctx.arc(pt.x, pt.y, baseR, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.95, nAlpha * 1.4)})`;
            ctx.fill();
            ctx.lineWidth = 1.3;
            ctx.strokeStyle = isHot
              ? `rgba(219, 13, 117, ${Math.min(0.9, nAlpha * 1.3)})`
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

      // Draw each of the 11 Business Task nodes (chamfered card -> morphs smoothly to glowing circle node on scroll)
      const pulseWave = 0.5 + 0.5 * Math.sin(now * 0.004);
      const cardMorphKeep = Math.max(0, 1 - sm * 1.25);

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const pos = nodePositions[i];
        const sp = projected[i];
        if (pos.alpha <= 0.02 || pos.scale <= 0.05) continue;

        // 1) Chamfered Business Task block fades/shrinks as scroll progresses
        if (cardMorphKeep > 0.02) {
          const alpha = pos.alpha * globalFade * cardMorphKeep;
          const isCore = n.role === "core";
          const shrinkCard = (1 - sm * 0.52) * uiScale;
          const blockW = (n.isOriginCore ? 112 : isCore ? 104 : 98) * pos.scale * shrinkCard;
          const blockH = (n.isOriginCore ? 48 : 42) * pos.scale * shrinkCard;
          const cut = 9 * pos.scale * shrinkCard;

          ctx.save();
          if (isDesktop && (n.activation > 0.35 || n.isOriginCore)) {
            const glowStrength = n.isOriginCore
              ? (0.14 + pulseWave * 0.12) * alpha
              : (n.activation - 0.25) * 0.24 * alpha;
            ctx.shadowColor = `rgba(219, 13, 117, ${glowStrength})`;
            ctx.shadowBlur = n.isOriginCore ? 22 : 14;
          }

          drawChamferedBlock(ctx, pos.x, pos.y, blockW, blockH, cut);
          ctx.fillStyle = n.isOriginCore
            ? `rgba(19, 67, 113, ${0.96 * alpha})`
            : `rgba(255, 255, 255, ${0.95 * alpha})`;
          ctx.fill();

          ctx.shadowBlur = 0;
          ctx.lineWidth = n.isOriginCore ? 2 : n.activation > 0.6 ? 1.8 : 1.3;
          ctx.strokeStyle =
            n.isOriginCore || n.activation > 0.6
              ? `rgba(219, 13, 117, ${0.92 * alpha})`
              : `rgba(19, 67, 113, ${0.42 * alpha})`;
          ctx.stroke();

          if (!n.isOriginCore) {
            const left = pos.x - blockW / 2;
            const top = pos.y - blockH / 2;
            ctx.beginPath();
            ctx.moveTo(left, top + cut + 6);
            ctx.lineTo(left, top + cut);
            ctx.lineTo(left + cut, top);
            ctx.lineTo(left + cut + 10, top);
            ctx.strokeStyle = `rgba(219, 13, 117, ${0.85 * alpha})`;
            ctx.lineWidth = 1.8;
            ctx.stroke();
          }

          if (pos.scale > 0.55 && flatLabelAlpha > 0.03) {
            const labelAlpha = alpha * flatLabelAlpha;
            const dotX = pos.x - blockW / 2 + 12 * uiScale;
            const dotY = pos.y - (isDesktop ? 5 : 4 * uiScale);
            ctx.beginPath();
            ctx.arc(dotX, dotY, Math.max(1.8, 2.7 * uiScale), 0, Math.PI * 2);
            ctx.fillStyle =
              n.isOriginCore || n.activation > 0.55
                ? `rgba(219, 13, 117, ${labelAlpha})`
                : `rgba(19, 67, 113, ${0.65 * labelAlpha})`;
            ctx.fill();

            const titleSize = isDesktop ? (n.isOriginCore ? 11 : 10.5) : 8.2;
            ctx.font = n.isOriginCore
              ? `800 ${titleSize}px Inter, system-ui, sans-serif`
              : `700 ${titleSize}px Inter, system-ui, sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillStyle = n.isOriginCore
              ? `rgba(255, 255, 255, ${labelAlpha})`
              : `rgba(19, 67, 113, ${labelAlpha})`;
            ctx.fillText(n.label, pos.x + (isDesktop ? 4 : 3), pos.y - (isDesktop ? 5 : 3.5));

            if (isDesktop) {
              ctx.font = "600 8.5px Inter, system-ui, sans-serif";
              ctx.fillStyle = n.isOriginCore
                ? `rgba(216, 226, 235, ${0.9 * labelAlpha})`
                : `rgba(84, 110, 138, ${0.9 * labelAlpha})`;
              ctx.fillText(n.sublabel.toUpperCase(), pos.x + 2, pos.y + 9);
            } else {
              ctx.font = "600 6.5px Inter, system-ui, sans-serif";
              ctx.fillStyle = n.isOriginCore
                ? `rgba(216, 226, 235, ${0.9 * labelAlpha})`
                : `rgba(84, 110, 138, ${0.9 * labelAlpha})`;
              ctx.fillText(n.sublabel.toUpperCase(), pos.x + 2, pos.y + 6.5);
            }
          }

          ctx.restore();
        }

        // 2) Crisp 3D beveled neural block emerges on the exact vertex as scroll morph completes
        if (sm > 0.15 && sp) {
          const orbT = Math.min(1, (sm - 0.15) / 0.85);
          const depthAlpha = 0.28 + sp.depthNorm * 0.52;
          const orbAlpha = orbT * pos.alpha * (isDesktop ? depthAlpha : depthAlpha * 0.45);
          const blockSize = (n.isOriginCore ? 11.5 : n.role === "core" ? 9.2 : 7.4) * (0.72 + sp.depthNorm * 0.38);

          drawMini3DNeuralBlock(
            ctx,
            pos.x,
            pos.y,
            blockSize,
            Boolean(n.isOriginCore || n.role === "core"),
            Math.min(0.95, orbAlpha)
          );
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
