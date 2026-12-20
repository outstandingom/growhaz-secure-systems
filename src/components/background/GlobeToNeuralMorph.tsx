import { useEffect, useRef } from "react";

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

function buildBusinessNetwork(w: number, h: number): {
  nodes: BusinessNode[];
  edges: SynapticEdge[];
  originX: number;
  originY: number;
} {
  const isDesktop = w >= 1024;
  // Strictly on the right half-screen on desktop (55% to 93% width)
  const startX = isDesktop ? w * 0.55 : w * 0.22;
  const endX = isDesktop ? w * 0.93 : w * 0.86;
  const colXs = [startX, (startX + endX) * 0.5, endX];

  const topY = Math.max(h * 0.17, 108);
  const bottomY = Math.min(h * 0.84, h - 80);
  const usableH = Math.max(bottomY - topY, 260);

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
 * 4-Stage Automation Visual Narrative on the right half-screen:
 * 1) Globe shrinks down toward the right-half center (synchronized with NeuralBackground)
 * 2) Transforms into the central chamfered "AI CORE" Neural Block
 * 3) Replicates outward (cloning along glowing pathways) into a Business Task Neural Network
 *    where every node represents a real business workflow (WhatsApp, Leads, Docs, Meetings ->
 *    NLP Engine, AI Core, Workflow AI -> 24/7 Replies, CRM Sync, APK & Apps, Audit & Docs)
 * 4) Continuously fires forward-propagation pulses lighting up each automated business task.
 */
export function GlobeToNeuralMorph({ active }: GlobeToNeuralMorphProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRef = useRef(active);
  // Master timeline progress:
  // 0.00 -> 0.25 : Globe is shrinking down to originX, originY
  // 0.20 -> 0.45 : Central AI CORE Neural Block materializes & locks in
  // 0.42 -> 1.00 : Central Neural Block replicates outward into the full Business Task Network
  const timelineRef = useRef(active ? 1 : 0);

  useEffect(() => {
    activeRef.current = active;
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

    let net = buildBusinessNetwork(width, height);
    const pulses: DataPulse[] = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      net = buildBusinessNetwork(width, height);
    };

    resize();
    window.addEventListener("resize", resize);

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
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const target = activeRef.current ? 1 : 0;
      // Forward: ~1.9s total (shrink -> form AI Core block -> replicate network)
      // Reverse: ~0.9s smooth collapse back into core -> expand back to Globe
      const rate = activeRef.current ? 0.54 : 1.1;

      if (reducedMotion) {
        timelineRef.current = target;
      } else if (timelineRef.current < target) {
        timelineRef.current = Math.min(1, timelineRef.current + dt * rate);
      } else if (timelineRef.current > target) {
        timelineRef.current = Math.max(0, timelineRef.current - dt * rate);
      }

      const p = timelineRef.current;
      ctx.clearRect(0, 0, width, height);

      if (p <= 0.01 && !activeRef.current) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      const isDesktop = width >= 1024;
      const globalFade = isDesktop ? 1 : 0.24; // Subtle on narrow mobile so hero text stays spotless
      const { nodes, edges, originX, originY } = net;

      // Stage 2: Central AI CORE block formation (p: 0.16 -> 0.42)
      const coreFormT = Math.max(0, Math.min(1, (p - 0.16) / 0.26));

      // Compute each node's animated replicated position from originX, originY -> target (x, y)
      const nodePositions = nodes.map((n) => {
        if (n.isOriginCore) {
          return {
            x: originX,
            y: originY,
            scale: coreFormT > 0 ? easeOutBack(coreFormT) : 0,
            alpha: coreFormT,
          };
        }
        // Stage 3: Replication outward from the central AI CORE block (p: 0.38 + delay -> +0.34)
        const startP = 0.38 + n.spawnDelay * 0.72;
        const rawT = Math.max(0, Math.min(1, (p - startP) / 0.34));
        const moveT = easeInOutCubic(rawT);
        const popScale = rawT > 0 ? easeOutBack(Math.min(1, rawT * 1.15)) : 0;
        return {
          x: originX + (n.x - originX) * moveT,
          y: originY + (n.y - originY) * moveT,
          scale: popScale,
          alpha: Math.min(1, rawT * 1.4),
        };
      });

      // Stage 2 Energy Ring when globe condenses into the central Neural Block
      if (coreFormT > 0.05 && p < 0.72) {
        const ringT = Math.max(0, Math.min(1, (p - 0.18) / 0.52));
        const ringRadius = 18 + ringT * 135;
        const ringAlpha = (1 - ringT) * 0.45 * globalFade;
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

      // Draw synaptic pathways connecting replicated nodes
      ctx.save();
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        const a = nodePositions[e.from];
        const b = nodePositions[e.to];
        const edgeAlpha = Math.min(a.alpha, b.alpha) * globalFade;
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

      // Stage 4: Live forward-propagation pulses once replication is mostly complete
      const liveAlpha = Math.max(0, Math.min(1, (p - 0.72) / 0.28));
      if (liveAlpha > 0.2 && !reducedMotion) {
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
            ? `rgba(219, 13, 117, ${0.9 * liveAlpha * globalFade})`
            : `rgba(19, 67, 113, ${0.75 * liveAlpha * globalFade})`;
          ctx.fill();
        }
      }

      // Column headers on desktop once replicated (Inputs -> AI Blocks -> Outcomes)
      if (isDesktop && liveAlpha > 0.05) {
        const headers = [
          { x: nodes[0].x, text: "BUSINESS INPUTS" },
          { x: originX, text: "AI NEURAL BLOCKS" },
          { x: nodes[nodes.length - 1].x, text: "AUTO OUTCOMES" },
        ];
        const headerY = Math.max(height * 0.145, 92);
        ctx.save();
        ctx.font = "700 10px Inter, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        headers.forEach((hd, idx) => {
          ctx.fillStyle =
            idx === 1
              ? `rgba(219, 13, 117, ${0.85 * liveAlpha})`
              : `rgba(19, 67, 113, ${0.65 * liveAlpha})`;
          ctx.fillText(hd.text, hd.x, headerY);
        });
        ctx.restore();
      }

      // Draw each Business Task Neural Block node
      const pulseWave = 0.5 + 0.5 * Math.sin(now * 0.004);
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const pos = nodePositions[i];
        const alpha = pos.alpha * globalFade;
        if (alpha <= 0.02 || pos.scale <= 0.05) continue;

        const isCore = n.role === "core";
        const blockW = (n.isOriginCore ? 112 : isCore ? 104 : 98) * pos.scale;
        const blockH = (n.isOriginCore ? 48 : 42) * pos.scale;
        const cut = 9 * pos.scale;

        ctx.save();

        // Activation glow behind active block
        if (n.activation > 0.35 || n.isOriginCore) {
          const glowStrength = n.isOriginCore
            ? (0.14 + pulseWave * 0.12) * alpha
            : (n.activation - 0.25) * 0.24 * alpha;
          ctx.shadowColor = `rgba(219, 13, 117, ${glowStrength})`;
          ctx.shadowBlur = n.isOriginCore ? 22 : 14;
        }

        // Chamfered Neural Block body (matching GrowHaz .tech-corner-card language)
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

        // Tiny top-left fuchsia corner tick on white task blocks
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

        // Render crisp Business Task label inside the neural block on desktop
        if (isDesktop && pos.scale > 0.65) {
          // Status indicator dot
          const dotX = pos.x - blockW / 2 + 12;
          const dotY = pos.y - 5;
          ctx.beginPath();
          ctx.arc(dotX, dotY, 2.7, 0, Math.PI * 2);
          ctx.fillStyle =
            n.isOriginCore || n.activation > 0.55
              ? `rgba(219, 13, 117, ${alpha})`
              : `rgba(19, 67, 113, ${0.65 * alpha})`;
          ctx.fill();

          // Primary task name
          ctx.font = n.isOriginCore
            ? "800 11px Inter, system-ui, sans-serif"
            : "700 10.5px Inter, system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = n.isOriginCore
            ? `rgba(255, 255, 255, ${alpha})`
            : `rgba(19, 67, 113, ${alpha})`;
          ctx.fillText(n.label, pos.x + 4, pos.y - 5);

          // Sub-label describing the business role
          ctx.font = "600 8.5px Inter, system-ui, sans-serif";
          ctx.fillStyle = n.isOriginCore
            ? `rgba(216, 226, 235, ${0.9 * alpha})`
            : `rgba(84, 110, 138, ${0.9 * alpha})`;
          ctx.fillText(n.sublabel.toUpperCase(), pos.x + 2, pos.y + 9);
        }

        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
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
