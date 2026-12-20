"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkles, Send, RefreshCw, CheckCircle2, Globe2, Cpu } from "lucide-react";

interface Scenario {
  id: string;
  label: string;
  incoming: string;
  reply: string;
  route: [number, number, number, number];
  latency: string;
}

const SCENARIOS: Scenario[] = [
  {
    id: "pricing",
    label: "Pricing Inquiry",
    incoming: "Hi, what is your WhatsApp automation pricing for 5,000 leads?",
    reply: "Instant AI Reply (1.2s): Plans start at ₹1–₹2/conv with 3 Free Demos. Quote PDF sent + Lead tagged in DNA CRM.",
    route: [0, 0, 0, 0],
    latency: "1.2s",
  },
  {
    id: "demo",
    label: "Book a Demo",
    incoming: "Can we schedule a product walkthrough tomorrow at 4 PM?",
    reply: "Instant AI Reply (0.9s): Slot confirmed for 4:00 PM IST. Calendar invite + WhatsApp reminder auto-scheduled.",
    route: [1, 1, 1, 2],
    latency: "0.9s",
  },
  {
    id: "order",
    label: "Lead Follow-Up",
    incoming: "I downloaded the brochure yesterday — how do we integrate our CRM?",
    reply: "Instant AI Reply (1.4s): DNA Memory recalled brochure download → sent webhook setup guide + alerted sales team.",
    route: [2, 2, 2, 1],
    latency: "1.4s",
  },
];

const LAYER_LABELS = [
  { title: "CHANNELS", nodes: ["WhatsApp", "Web Chat", "Email / IG", "Lead Forms"] },
  { title: "AI + DNA MEMORY", nodes: ["NLP Intent", "DNA Graph", "CRM Context"] },
  { title: "DECISION ENGINE", nodes: ["Auto Quote", "Book Slot", "Smart Follow-Up"] },
  { title: "BUSINESS IMPACT", nodes: ["<2s Reply", "Hot Lead", "Confirmed Sale"] },
];

interface Particle {
  // 3D sphere unit coordinates
  sx: number;
  sy: number;
  sz: number;
  // Assigned network node target (layerIdx, nodeIdx)
  layerIdx: number;
  nodeIdx: number;
  accent: boolean;
  jitterX: number;
  jitterY: number;
  size: number;
}

interface Pulse {
  fromLayer: number;
  fromNode: number;
  toLayer: number;
  toNode: number;
  progress: number;
  speed: number;
  accent: boolean;
}

export function GlobeToAutomationMorph() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<"network" | "globe">("network");
  const [autoMorph, setAutoMorph] = useState(true);
  const [activeScenario, setActiveScenario] = useState<Scenario>(SCENARIOS[0]);
  const modeRef = useRef<"network" | "globe">("network");
  const autoMorphRef = useRef(true);
  const scenarioRef = useRef<Scenario>(SCENARIOS[0]);
  const burstFnRef = useRef<((route: [number, number, number, number]) => void) | null>(null);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    autoMorphRef.current = autoMorph;
  }, [autoMorph]);

  useEffect(() => {
    scenarioRef.current = activeScenario;
  }, [activeScenario]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let width = 0;
    let height = 0;

    // 144 particles on a Fibonacci sphere that morph cleanly into the 4-layer ML automation nodes
    const PARTICLE_COUNT = 144;
    const particles: Particle[] = [];
    const totalNodes = LAYER_LABELS.reduce((s, l) => s + l.nodes.length, 0);
    const flatNodeMap: { layerIdx: number; nodeIdx: number }[] = [];
    LAYER_LABELS.forEach((l, li) => {
      l.nodes.forEach((_, ni) => flatNodeMap.push({ layerIdx: li, nodeIdx: ni }));
    });

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const phi = Math.acos(-1 + (2 * i) / PARTICLE_COUNT);
      const theta = Math.sqrt(PARTICLE_COUNT * Math.PI) * phi;
      const target = flatNodeMap[i % totalNodes];
      const angle = (i * 2.39996) % (Math.PI * 2);
      const spread = (i % 7) * 2.4;
      particles.push({
        sx: Math.cos(theta) * Math.sin(phi),
        sy: Math.sin(theta) * Math.sin(phi),
        sz: Math.cos(phi),
        layerIdx: target.layerIdx,
        nodeIdx: target.nodeIdx,
        accent: i % 5 === 0,
        jitterX: Math.cos(angle) * spread,
        jitterY: Math.sin(angle) * spread,
        size: i % 5 === 0 ? 3.1 : 2.1,
      });
    }

    let pulses: Pulse[] = [];
    let morphProgress = 0; // 0 = globe, 1 = neural automation network
    let globeRot = 0;
    let clock = 0;

    const getNodeCoords = (layerIdx: number, nodeIdx: number) => {
      const padX = Math.max(66, width * 0.11);
      const padTop = 58;
      const padBottom = 42;
      const usableW = Math.max(120, width - padX * 2);
      const usableH = Math.max(120, height - padTop - padBottom);
      const x = padX + (usableW * layerIdx) / (LAYER_LABELS.length - 1);
      const count = LAYER_LABELS[layerIdx].nodes.length;
      const y = padTop + ((nodeIdx + 0.5) / count) * usableH;
      return { x, y };
    };

    const spawnScenarioBurst = (route: [number, number, number, number]) => {
      for (let l = 0; l < 3; l++) {
        for (let k = 0; k < 2; k++) {
          pulses.push({
            fromLayer: l,
            fromNode: route[l],
            toLayer: l + 1,
            toNode: route[l + 1],
            progress: -l * 0.35 - k * 0.14,
            speed: 0.022,
            accent: true,
          });
        }
      }
    };
    burstFnRef.current = spawnScenarioBurst;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    // Initial morph starts from globe (0) -> unfolds into ML automation network (1)
    let autoTimer = 0;

    const render = () => {
      clock += 0.016;
      globeRot += reducedMotion ? 0 : 0.012;

      if (autoMorphRef.current && !reducedMotion) {
        autoTimer += 0.016;
        // Hold Globe for 3.2s, then morph into Automation Network for 6.5s, repeat
        const cycle = autoTimer % 9.7;
        const desiredMode: "globe" | "network" = cycle < 3.2 ? "globe" : "network";
        if (desiredMode !== modeRef.current) {
          modeRef.current = desiredMode;
          setMode(desiredMode);
        }
      }

      const targetMorph = modeRef.current === "network" ? 1 : 0;
      morphProgress += (targetMorph - morphProgress) * 0.055;
      const eased =
        morphProgress < 0.5
          ? 2 * morphProgress * morphProgress
          : 1 - Math.pow(-2 * morphProgress + 2, 2) / 2;

      ctx.clearRect(0, 0, width, height);

      // Soft grid backdrop inside the animated screen
      ctx.strokeStyle = "rgba(19, 67, 113, 0.055)";
      ctx.lineWidth = 1;
      for (let gx = 0; gx < width; gx += 36) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = 0; gy < height; gy += 36) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      const cx = width / 2;
      const cy = height / 2 + 6;
      const globeRadius = Math.min(width * 0.34, height * 0.38, 138);

      // 1. Draw neural network connections when morphed past 25%
      if (eased > 0.2) {
        const netAlpha = Math.min(1, (eased - 0.2) / 0.65);
        const activeRoute = scenarioRef.current.route;

        for (let l = 0; l < LAYER_LABELS.length - 1; l++) {
          const fromCount = LAYER_LABELS[l].nodes.length;
          const toCount = LAYER_LABELS[l + 1].nodes.length;
          for (let i = 0; i < fromCount; i++) {
            const p1 = getNodeCoords(l, i);
            for (let j = 0; j < toCount; j++) {
              const p2 = getNodeCoords(l + 1, j);
              const isHighlighted = activeRoute[l] === i && activeRoute[l + 1] === j;
              ctx.beginPath();
              const midX = (p1.x + p2.x) / 2;
              ctx.moveTo(p1.x, p1.y);
              ctx.bezierCurveTo(midX, p1.y, midX, p2.y, p2.x, p2.y);
              ctx.strokeStyle = isHighlighted
                ? `rgba(219, 13, 117, ${(0.55 * netAlpha).toFixed(3)})`
                : `rgba(19, 67, 113, ${(0.14 * netAlpha).toFixed(3)})`;
              ctx.lineWidth = isHighlighted ? 2.2 : 1;
              ctx.stroke();
            }
          }
        }
      }

      // 2. Compute morphed particle positions (Globe 3D projection <-> Neural Node Clusters)
      const projected: { x: number; y: number; depth: number; accent: boolean; size: number }[] = [];
      const cosR = Math.cos(globeRot);
      const sinR = Math.sin(globeRot);

      for (const p of particles) {
        // Rotate 3D sphere
        const rx = p.sx * cosR - p.sz * sinR;
        const rz = p.sx * sinR + p.sz * cosR;
        const ry = p.sy;
        const perspective = 360 / (360 - rz * globeRadius * 0.6);
        const gx = cx + rx * globeRadius * perspective;
        const gy = cy + ry * globeRadius * perspective;

        const nodePos = getNodeCoords(p.layerIdx, p.nodeIdx);
        const tx = nodePos.x + p.jitterX;
        const ty = nodePos.y + p.jitterY;

        const x = gx + (tx - gx) * eased;
        const y = gy + (ty - gy) * eased;
        projected.push({
          x,
          y,
          depth: (rz + 1) / 2,
          accent: p.accent,
          size: p.size * (1 - eased * 0.25),
        });
      }

      // Draw subtle globe lattice lines while in globe phase
      if (eased < 0.78) {
        const globeLineAlpha = (1 - eased / 0.78) * 0.22;
        ctx.lineWidth = 0.85;
        for (let i = 0; i < projected.length; i += 2) {
          const a = projected[i];
          for (let j = i + 1; j < projected.length; j += 3) {
            const b = projected[j];
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < 46) {
              ctx.strokeStyle =
                a.accent || b.accent
                  ? `rgba(219, 13, 117, ${(globeLineAlpha * (1 - d / 46)).toFixed(3)})`
                  : `rgba(19, 67, 113, ${(globeLineAlpha * (1 - d / 46)).toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
        }
      }

      // Draw all particles
      for (const pt of projected) {
        const alpha = (0.35 + pt.depth * 0.55) * (1 - eased * 0.35);
        ctx.fillStyle = pt.accent
          ? `rgba(219, 13, 117, ${alpha.toFixed(3)})`
          : `rgba(19, 67, 113, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Draw crisp ML/Automation layer headers, node pills, and live message pulses
      if (eased > 0.35) {
        const uiAlpha = Math.min(1, (eased - 0.35) / 0.5);
        const activeRoute = scenarioRef.current.route;

        // Ambient pulses along active route
        if (!reducedMotion && Math.random() < 0.08 && pulses.length < 16) {
          const l = Math.floor(Math.random() * 3);
          const isMain = Math.random() < 0.65;
          pulses.push({
            fromLayer: l,
            fromNode: isMain ? activeRoute[l] : Math.floor(Math.random() * LAYER_LABELS[l].nodes.length),
            toLayer: l + 1,
            toNode: isMain ? activeRoute[l + 1] : Math.floor(Math.random() * LAYER_LABELS[l + 1].nodes.length),
            progress: 0,
            speed: 0.016 + Math.random() * 0.01,
            accent: isMain,
          });
        }

        // Render & advance pulses
        pulses = pulses.filter((pl) => pl.progress <= 1.05);
        for (const pl of pulses) {
          pl.progress += pl.speed;
          if (pl.progress < 0 || pl.progress > 1) continue;
          const p1 = getNodeCoords(pl.fromLayer, pl.fromNode);
          const p2 = getNodeCoords(pl.toLayer, pl.toNode);
          const t = pl.progress;
          const midX = (p1.x + p2.x) / 2;
          // Cubic bezier evaluation
          const inv = 1 - t;
          const px =
            inv * inv * inv * p1.x +
            3 * inv * inv * t * midX +
            3 * inv * t * t * midX +
            t * t * t * p2.x;
          const py =
            inv * inv * inv * p1.y +
            3 * inv * inv * t * p1.y +
            3 * inv * t * t * p2.y +
            t * t * t * p2.y;

          ctx.fillStyle = pl.accent
            ? `rgba(219, 13, 117, ${uiAlpha.toFixed(3)})`
            : `rgba(19, 67, 113, ${(0.8 * uiAlpha).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, pl.accent ? 4.5 : 3.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Layer headings & node badges
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (let l = 0; l < LAYER_LABELS.length; l++) {
          const first = getNodeCoords(l, 0);
          ctx.font = "700 10px Inter, system-ui, sans-serif";
          ctx.fillStyle = `rgba(84, 110, 138, ${uiAlpha.toFixed(3)})`;
          ctx.fillText(LAYER_LABELS[l].title, first.x, 24);

          LAYER_LABELS[l].nodes.forEach((label, ni) => {
            const { x, y } = getNodeCoords(l, ni);
            const active = activeRoute[l] === ni;
            const boxW = Math.min(116, Math.max(78, width * 0.16));
            const boxH = 30;

            ctx.fillStyle = active
              ? `rgba(19, 67, 113, ${(0.95 * uiAlpha).toFixed(3)})`
              : `rgba(255, 255, 255, ${(0.95 * uiAlpha).toFixed(3)})`;
            ctx.strokeStyle = active
              ? `rgba(219, 13, 117, ${uiAlpha.toFixed(3)})`
              : `rgba(19, 67, 113, ${(0.28 * uiAlpha).toFixed(3)})`;
            ctx.lineWidth = active ? 2 : 1.2;

            ctx.beginPath();
            ctx.roundRect(x - boxW / 2, y - boxH / 2, boxW, boxH, 6);
            ctx.fill();
            ctx.stroke();

            ctx.font = active
              ? "700 11px Inter, system-ui, sans-serif"
              : "600 10.5px Inter, system-ui, sans-serif";
            ctx.fillStyle = active
              ? `rgba(255, 255, 255, ${uiAlpha.toFixed(3)})`
              : `rgba(19, 67, 113, ${uiAlpha.toFixed(3)})`;
            ctx.fillText(label, x, y);
          });
        }
      }

      // Globe label when in globe phase
      if (eased < 0.35) {
        const gAlpha = 1 - eased / 0.35;
        ctx.textAlign = "center";
        ctx.font = "700 11px Inter, system-ui, sans-serif";
        ctx.fillStyle = `rgba(19, 67, 113, ${(0.85 * gAlpha).toFixed(3)})`;
        ctx.fillText("GLOBAL CUSTOMER TRAFFIC → MORPHING TO AI ENGINE", cx, height - 18);
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener("resize", resize);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleSelectScenario = (scenario: Scenario) => {
    setActiveScenario(scenario);
    setAutoMorph(false);
    setMode("network");
    burstFnRef.current?.(scenario.route);
  };

  return (
    <div className="tech-corner-card p-4 sm:p-6 md:p-7 text-left">
      {/* Header bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 mb-4 border-b border-[#134371]/15">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#DB0D75] mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            Live AI Message Automation Engine
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold uppercase tracking-tight text-[#134371]">
            Watch Global Customer Messages Turn Into Automated Replies
          </h2>
        </div>

        {/* Globe <-> AI Network Switch using .gh-switch */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="gh-switch-wrap">
            <span className="inline-flex items-center gap-1">
              <Globe2 className="w-3.5 h-3.5" /> Globe
            </span>
            <label className="gh-switch" aria-label="Toggle Globe and AI Network view">
              <input
                type="checkbox"
                checked={mode === "network"}
                onChange={(e) => {
                  setAutoMorph(false);
                  setMode(e.target.checked ? "network" : "globe");
                }}
              />
              <span className="gh-slider" />
            </label>
            <span className="inline-flex items-center gap-1">
              <Cpu className="w-3.5 h-3.5 text-[#DB0D75]" /> AI Flow
            </span>
          </div>

          <button
            type="button"
            onClick={() => setAutoMorph((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-xs font-semibold border-[1.5px] border-[#134371]/30 text-[#134371] hover:border-[#134371] hover:bg-[#134371] hover:text-white transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${autoMorph ? "animate-spin" : ""}`} />
            {autoMorph ? "Auto-Morph ON" : "Auto-Morph OFF"}
          </button>
        </div>
      </div>

      {/* Animated Morphing Screen */}
      <div className="relative rounded-lg bg-[#F4F7FA] border border-[#134371]/15 overflow-hidden">
        <canvas
          ref={canvasRef}
          className="w-full h-[300px] sm:h-[340px] block"
          aria-label="Interactive particle globe morphing into GrowHaz AI message automation neural network"
        />
      </div>

      {/* Interactive Message Simulator Bar */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-5 flex flex-wrap gap-2">
          {SCENARIOS.map((sc) => {
            const selected = activeScenario.id === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => handleSelectScenario(sc)}
                className={
                  selected
                    ? "gh-btn-primary !py-2 !px-3.5 !text-xs"
                    : "gh-btn-secondary !py-2 !px-3.5 !text-xs"
                }
              >
                <Send className="w-3.5 h-3.5" />
                {sc.label}
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7 p-3.5 rounded-lg bg-[#F4F7FA] border border-[#134371]/15 space-y-1.5">
          <div className="text-xs text-[#546E8A]">
            <span className="font-bold text-[#134371]">Customer:</span> &ldquo;{activeScenario.incoming}&rdquo;
          </div>
          <div className="flex items-start gap-2 text-xs text-[#134371] font-semibold">
            <CheckCircle2 className="w-4 h-4 text-[#DB0D75] shrink-0 mt-0.5" />
            <span>{activeScenario.reply}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
