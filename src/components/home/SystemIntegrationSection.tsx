import { useEffect, useRef, useState } from "react";

type PipelineId = "all" | "security" | "trust" | "ai" | "seo";

interface FilterOption {
  id: PipelineId;
  label: string;
}

interface LaneNode {
  id: Exclude<PipelineId, "all">;
  leftLabel: string;
  leftIcon: "globe" | "doc" | "chat" | "building";
  rightLabel: string;
  rightIcon: "shield" | "cube" | "spark" | "trend";
  accent: string;
  yFrac: number;
}

const FILTER_OPTIONS: FilterOption[] = [
  { id: "all", label: "All Systems" },
  { id: "security", label: "AlphaG5 Security" },
  { id: "trust", label: "Arbitrum Trust" },
  { id: "ai", label: "DNA Memory AI" },
  { id: "seo", label: "Web & SEO" },
];

const LANES: LaneNode[] = [
  {
    id: "security",
    leftLabel: "Website / API",
    leftIcon: "globe",
    rightLabel: "Zero Breaches",
    rightIcon: "shield",
    accent: "#DB0D75",
    yFrac: 0.19,
  },
  {
    id: "trust",
    leftLabel: "Agreements",
    leftIcon: "doc",
    rightLabel: "On-Chain Proof",
    rightIcon: "cube",
    accent: "#134371",
    yFrac: 0.40,
  },
  {
    id: "ai",
    leftLabel: "WhatsApp / IG",
    leftIcon: "chat",
    rightLabel: "<2s AI Replies",
    rightIcon: "spark",
    accent: "#DB0D75",
    yFrac: 0.61,
  },
  {
    id: "seo",
    leftLabel: "ERP / CRM",
    leftIcon: "building",
    rightLabel: "#1 Google Rank",
    rightIcon: "trend",
    accent: "#134371",
    yFrac: 0.82,
  },
];

function evalCubicBezier(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
  t: number
) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * x0 + 3 * mt2 * t * x1 + 3 * mt * t2 * x2 + t2 * t * x3,
    y: mt2 * mt * y0 + 3 * mt2 * t * y1 + 3 * mt * t2 * y2 + t2 * t * y3,
  };
}

function drawOctagon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number
) {
  const cut = r * 0.414;
  ctx.beginPath();
  ctx.moveTo(cx - cut, cy - r);
  ctx.lineTo(cx + cut, cy - r);
  ctx.lineTo(cx + r, cy - cut);
  ctx.lineTo(cx + r, cy + cut);
  ctx.lineTo(cx + cut, cy + r);
  ctx.lineTo(cx - cut, cy + r);
  ctx.lineTo(cx - r, cy + cut);
  ctx.lineTo(cx - r, cy - cut);
  ctx.closePath();
}

function drawVectorIcon(
  ctx: CanvasRenderingContext2D,
  icon: LaneNode["leftIcon"] | LaneNode["rightIcon"],
  cx: number,
  cy: number,
  s: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.5, s * 0.14);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  switch (icon) {
    case "globe": {
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, cy, s * 0.34, s * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.7, cy);
      ctx.lineTo(cx + s * 0.7, cy);
      ctx.stroke();
      break;
    }
    case "doc": {
      const w = s * 1.05;
      const h = s * 1.3;
      const f = s * 0.32;
      ctx.beginPath();
      ctx.moveTo(cx - w / 2, cy - h / 2);
      ctx.lineTo(cx + w / 2 - f, cy - h / 2);
      ctx.lineTo(cx + w / 2, cy - h / 2 + f);
      ctx.lineTo(cx + w / 2, cy + h / 2);
      ctx.lineTo(cx - w / 2, cy + h / 2);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.28, cy + h * 0.02);
      ctx.lineTo(cx + w * 0.28, cy + h * 0.02);
      ctx.moveTo(cx - w * 0.28, cy + h * 0.26);
      ctx.lineTo(cx + w * 0.16, cy + h * 0.26);
      ctx.stroke();
      break;
    }
    case "chat": {
      ctx.beginPath();
      ctx.roundRect(cx - s * 0.68, cy - s * 0.56, s * 1.36, s * 0.96, s * 0.22);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.22, cy + s * 0.4);
      ctx.lineTo(cx - s * 0.42, cy + s * 0.68);
      ctx.lineTo(cx + s * 0.06, cy + s * 0.4);
      ctx.stroke();
      break;
    }
    case "building": {
      const w = s * 1.1;
      const h = s * 1.24;
      ctx.beginPath();
      ctx.roundRect(cx - w / 2, cy - h / 2, w, h, s * 0.1);
      ctx.stroke();
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c += 2) {
          ctx.fillRect(
            cx + c * s * 0.22 - s * 0.09,
            cy + r * s * 0.28 - s * 0.09,
            s * 0.18,
            s * 0.18
          );
        }
      }
      break;
    }
    case "shield": {
      ctx.beginPath();
      ctx.moveTo(cx, cy - s * 0.74);
      ctx.lineTo(cx + s * 0.6, cy - s * 0.44);
      ctx.lineTo(cx + s * 0.52, cy + s * 0.12);
      ctx.quadraticCurveTo(cx + s * 0.34, cy + s * 0.58, cx, cy + s * 0.78);
      ctx.quadraticCurveTo(cx - s * 0.34, cy + s * 0.58, cx - s * 0.52, cy + s * 0.12);
      ctx.lineTo(cx - s * 0.6, cy - s * 0.44);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.24, cy + s * 0.02);
      ctx.lineTo(cx - s * 0.04, cy + s * 0.22);
      ctx.lineTo(cx + s * 0.28, cy - s * 0.18);
      ctx.stroke();
      break;
    }
    case "cube": {
      const rx = s * 0.62;
      const ry = s * 0.34;
      const h = s * 0.68;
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
    case "spark": {
      ctx.beginPath();
      ctx.moveTo(cx + s * 0.08, cy - s * 0.72);
      ctx.lineTo(cx - s * 0.36, cy + s * 0.04);
      ctx.lineTo(cx + s * 0.04, cy + s * 0.04);
      ctx.lineTo(cx - s * 0.1, cy + s * 0.72);
      ctx.lineTo(cx + s * 0.38, cy - s * 0.06);
      ctx.lineTo(cx - s * 0.02, cy - s * 0.06);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "trend": {
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.66, cy + s * 0.42);
      ctx.lineTo(cx - s * 0.2, cy - s * 0.04);
      ctx.lineTo(cx + s * 0.12, cy + s * 0.2);
      ctx.lineTo(cx + s * 0.62, cy - s * 0.38);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + s * 0.24, cy - s * 0.38);
      ctx.lineTo(cx + s * 0.62, cy - s * 0.38);
      ctx.lineTo(cx + s * 0.62, cy);
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

export function SystemIntegrationSection() {
  const [activePipeline, setActivePipeline] = useState<PipelineId>("all");
  const activeRef = useRef<PipelineId>("all");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    activeRef.current = activePipeline;
  }, [activePipeline]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = container.clientWidth || 800;
    let height = container.clientHeight || 360;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = container.clientWidth || 800;
      height = container.clientHeight || 360;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const lanePulses = LANES.map((_, idx) => ({
      inT: (idx * 0.27) % 1,
      outT: (idx * 0.27 + 0.52) % 1,
      ripple: 0,
    }));

    let rafId = 0;
    let lastTime = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const tSec = now * 0.001;
      const selected = activeRef.current;

      ctx.clearRect(0, 0, width, height);

      const compact = width < 640;
      const cx = width * 0.5;
      const cy = height * 0.5;
      const nodeR = compact ? 19 : 25;
      const hubR = compact ? 34 : 50;
      const leftX = compact ? Math.max(46, width * 0.14) : Math.max(105, width * 0.15);
      const rightX = width - leftX;

      // Subtle blueprint dot grid
      ctx.save();
      ctx.fillStyle = "rgba(19, 67, 113, 0.09)";
      const gap = compact ? 24 : 28;
      for (let gx = gap * 0.5; gx < width; gx += gap) {
        for (let gy = gap * 0.5; gy < height; gy += gap) {
          ctx.fillRect(gx, gy, 1.4, 1.4);
        }
      }
      ctx.restore();

      // Draw column micro-headers
      if (!compact) {
        ctx.save();
        ctx.font = "800 10px Inter, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#546E8A";
        ctx.fillText("EXISTING STACK", leftX, 24);
        ctx.fillStyle = "#DB0D75";
        ctx.fillText("LIVE OUTCOMES", rightX, 24);
        ctx.restore();
      }

      // Draw smooth Bézier conduits + packets for each lane
      LANES.forEach((lane, idx) => {
        const isHighlighted = selected === "all" || selected === lane.id;
        const laneAlpha = isHighlighted ? 1 : 0.2;
        const ny = lane.yFrac * height;

        // Incoming curve (Left -> Center Hub)
        const inStartX = leftX + nodeR + 4;
        const inEndX = cx - hubR - 6;
        const inCtrlX = (inStartX + inEndX) * 0.5;

        // Outgoing curve (Center Hub -> Right)
        const outStartX = cx + hubR + 6;
        const outEndX = rightX - nodeR - 4;
        const outCtrlX = (outStartX + outEndX) * 0.5;

        // Advance packets
        const p = lanePulses[idx];
        if (!reducedMotion) {
          const speed = isHighlighted && selected !== "all" ? 0.58 : 0.36 + (idx % 2) * 0.06;
          p.inT += dt * speed;
          if (p.inT >= 1) {
            p.inT -= 1;
          }
          p.outT += dt * speed;
          if (p.outT >= 1) {
            p.outT -= 1;
            p.ripple = 1;
          }
          p.ripple = Math.max(0, p.ripple - dt * 1.4);
        }

        // Base conduits
        ctx.save();
        ctx.globalAlpha = laneAlpha * (isHighlighted && selected !== "all" ? 0.92 : 0.45);
        ctx.strokeStyle = lane.accent;
        ctx.lineWidth = isHighlighted && selected !== "all" ? 2.6 : 1.7;

        ctx.beginPath();
        ctx.moveTo(inStartX, ny);
        ctx.bezierCurveTo(inCtrlX, ny, inCtrlX, cy, inEndX, cy);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(outStartX, cy);
        ctx.bezierCurveTo(outCtrlX, cy, outCtrlX, ny, outEndX, ny);
        ctx.stroke();
        ctx.restore();

        // Moving data packets
        if (isHighlighted) {
          const ptIn = evalCubicBezier(
            inStartX,
            ny,
            inCtrlX,
            ny,
            inCtrlX,
            cy,
            inEndX,
            cy,
            reducedMotion ? 0.5 : p.inT
          );
          const ptOut = evalCubicBezier(
            outStartX,
            cy,
            outCtrlX,
            cy,
            outCtrlX,
            ny,
            outEndX,
            ny,
            reducedMotion ? 0.5 : p.outT
          );

          [ptIn, ptOut].forEach((pt) => {
            ctx.save();
            ctx.globalAlpha = laneAlpha;
            // Halo
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, compact ? 5.5 : 7, 0, Math.PI * 2);
            ctx.fillStyle =
              lane.accent === "#DB0D75"
                ? "rgba(219, 13, 117, 0.24)"
                : "rgba(19, 67, 113, 0.20)";
            ctx.fill();
            // Core dot
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, compact ? 2.8 : 3.5, 0, Math.PI * 2);
            ctx.fillStyle = lane.accent;
            ctx.fill();
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, compact ? 1.2 : 1.5, 0, Math.PI * 2);
            ctx.fillStyle = "#FFFFFF";
            ctx.fill();
            ctx.restore();
          });
        }

        // Left Stack Node
        ctx.save();
        ctx.globalAlpha = laneAlpha;
        ctx.shadowColor = "rgba(19, 67, 113, 0.12)";
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 4;
        ctx.beginPath();
        ctx.arc(leftX, ny, nodeR, 0, Math.PI * 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.lineWidth = isHighlighted && selected !== "all" ? 2.4 : 1.5;
        ctx.strokeStyle = isHighlighted && selected !== "all" ? lane.accent : "#134371";
        ctx.stroke();

        drawVectorIcon(ctx, lane.leftIcon, leftX, ny, compact ? 9 : 11.5, "#134371");

        ctx.font = compact
          ? "700 9px Inter, system-ui, sans-serif"
          : "700 11px Inter, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#134371";
        ctx.fillText(lane.leftLabel, leftX, ny + nodeR + (compact ? 11 : 14));
        ctx.restore();

        // Right Outcome Node (pulses on packet arrival)
        ctx.save();
        ctx.globalAlpha = laneAlpha;
        if (p.ripple > 0.02 && isHighlighted) {
          const rr = nodeR + (1 - p.ripple) * (compact ? 14 : 20);
          ctx.beginPath();
          ctx.arc(rightX, ny, rr, 0, Math.PI * 2);
          ctx.strokeStyle =
            lane.accent === "#DB0D75"
              ? `rgba(219, 13, 117, ${p.ripple * 0.65})`
              : `rgba(19, 67, 113, ${p.ripple * 0.55})`;
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        ctx.shadowColor =
          lane.accent === "#DB0D75"
            ? "rgba(219, 13, 117, 0.16)"
            : "rgba(19, 67, 113, 0.14)";
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 4;
        ctx.beginPath();
        ctx.arc(rightX, ny, nodeR, 0, Math.PI * 2);
        ctx.fillStyle = isHighlighted && selected !== "all" ? lane.accent : "#134371";
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.lineWidth = 1.8;
        ctx.strokeStyle =
          lane.accent === "#DB0D75" ? "#DB0D75" : "#FFFFFF";
        ctx.stroke();

        drawVectorIcon(
          ctx,
          lane.rightIcon,
          rightX,
          ny,
          compact ? 9 : 11.5,
          "#FFFFFF"
        );

        ctx.font = compact
          ? "700 9px Inter, system-ui, sans-serif"
          : "700 11px Inter, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#134371";
        ctx.fillText(lane.rightLabel, rightX, ny + nodeR + (compact ? 11 : 14));
        ctx.restore();
      });

      // Center GrowHaz Core Hub (counter-rotating dashed rings + Deep Navy octagon)
      ctx.save();
      const pulse = reducedMotion ? 0 : Math.sin(tSec * 2.6) * 4;

      // Ambient radial glow
      const glow = ctx.createRadialGradient(cx, cy, hubR * 0.3, cx, cy, hubR + 36 + pulse);
      glow.addColorStop(0, "rgba(219, 13, 117, 0.18)");
      glow.addColorStop(0.55, "rgba(19, 67, 113, 0.10)");
      glow.addColorStop(1, "rgba(19, 67, 113, 0)");
      ctx.beginPath();
      ctx.arc(cx, cy, hubR + 36 + pulse, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();

      // Outer dashed Navy ring (clockwise)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(reducedMotion ? 0.2 : tSec * 0.28);
      ctx.beginPath();
      ctx.arc(0, 0, hubR + (compact ? 14 : 20), 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(19, 67, 113, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 7]);
      ctx.stroke();
      ctx.restore();

      // Inner dashed Fuchsia ring (counter-clockwise)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(reducedMotion ? -0.3 : -tSec * 0.44);
      ctx.beginPath();
      ctx.arc(0, 0, hubR + (compact ? 7 : 11), 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(219, 13, 117, 0.72)";
      ctx.lineWidth = 1.7;
      ctx.setLineDash([4, 6]);
      ctx.stroke();
      ctx.restore();

      // Chamfered Deep Navy Octagon Body
      ctx.shadowColor = "rgba(19, 67, 113, 0.28)";
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;
      drawOctagon(ctx, cx, cy, hubR);
      ctx.fillStyle = "#134371";
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = "#DB0D75";
      ctx.stroke();

      // Inner vector shield emblem
      drawVectorIcon(ctx, "shield", cx, cy - (compact ? 4 : 6), compact ? 13 : 17, "#FFFFFF");

      // Core micro label
      ctx.font = compact
        ? "800 7.5px Inter, system-ui, sans-serif"
        : "800 9px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText("GROWHAZ", cx, cy + (compact ? 17 : 23));

      // Micro badge directly below octagon
      const badgeW = compact ? 74 : 98;
      const badgeH = compact ? 18 : 22;
      const badgeY = cy + hubR + (compact ? 24 : 33);
      ctx.fillStyle = "#134371";
      ctx.strokeStyle = "#DB0D75";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(cx - badgeW / 2, badgeY - badgeH / 2, badgeW, badgeH, 999);
      ctx.fill();
      ctx.stroke();
      ctx.font = compact
        ? "800 7px Inter, system-ui, sans-serif"
        : "800 8.5px Inter, system-ui, sans-serif";
      ctx.fillStyle = "#FFFFFF";
      ctx.textBaseline = "middle";
      ctx.fillText("GROWHAZ CORE", cx, badgeY + 0.5);
      ctx.restore();

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <section className="section-container bg-[#F4F7FA]/80 border-y border-[#134371]/10">
      <div className="text-center mb-7">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#134371] border border-[#DB0D75]/70 text-white mb-4">
          <span className="w-2 h-2 rounded-full bg-[#DB0D75]" />
          <span className="text-xs font-semibold uppercase tracking-wider text-white">
            System Integration
          </span>
        </div>
        <h2 className="section-title mb-3">
          How GrowHaz Connects to{" "}
          <span className="gradient-text">Your Systems</span>
        </h2>
        <p className="section-subtitle mx-auto">
          Plug security, on-chain trust, AI memory, and SEO directly into your existing stack.
        </p>
      </div>

      {/* Interactive Pipeline Filter Pills */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-5">
        {FILTER_OPTIONS.map((opt) => {
          const isActive = activePipeline === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setActivePipeline(opt.id)}
              onMouseEnter={() => setActivePipeline(opt.id)}
              onMouseLeave={() => setActivePipeline("all")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                isActive
                  ? "bg-[#134371] text-white border-[#DB0D75] shadow-sm"
                  : "bg-white text-[#134371] border-[#134371]/20 hover:border-[#DB0D75]/60"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Live Animated Integration Architecture Canvas */}
      <div className="max-w-5xl mx-auto tech-corner-card rounded-2xl overflow-hidden bg-white/95 shadow-sm">
        <div ref={containerRef} className="relative h-[340px] sm:h-[390px] w-full">
          <canvas
            ref={canvasRef}
            className="block w-full h-full"
            aria-label="Animated architecture diagram showing how GrowHaz integrates Website APIs, Agreements, WhatsApp, and ERP into Zero Breaches, On-Chain Proof, AI Replies, and Google Rankings"
          />
        </div>
      </div>
    </section>
  );
}
