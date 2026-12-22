import { useEffect, useRef } from "react";

export type MobileHeroVariant =
  | "home"
  | "automation"
  | "blockchain"
  | "mentorship"
  | "security";

interface MobileHeroVisualProps {
  variant: MobileHeroVariant;
}

const NAVY = "#134371";
const NAVY_DARK = "#0D2F52";
const NAVY_LIGHT = "#22619C";
const PINK = "#DB0D75";
const SLATE = "#546E8A";
const SOFT_ICE = "#F4F7FA";

function drawBlueprintGrid(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  ctx.fillStyle = "rgba(19, 67, 113, 0.08)";
  const gap = 22;
  for (let x = gap * 0.5; x < w; x += gap) {
    for (let y = gap * 0.5; y < h; y += gap) {
      ctx.fillRect(x, y, 1.3, 1.3);
    }
  }
  ctx.restore();
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  text: string,
  opts?: { bg?: string; border?: string; color?: string; fontSize?: number; alpha?: number }
) {
  const alpha = opts?.alpha ?? 1;
  if (alpha <= 0.02) return;
  const fs = opts?.fontSize ?? 9.5;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `800 ${fs}px Inter, system-ui, sans-serif`;
  const tw = ctx.measureText(text).width;
  const pw = tw + 14;
  const ph = fs + 9;
  ctx.fillStyle = opts?.bg ?? "#FFFFFF";
  ctx.strokeStyle = opts?.border ?? "rgba(19, 67, 113, 0.28)";
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.roundRect(cx - pw / 2, cy - ph / 2, pw, ph, 999);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = opts?.color ?? NAVY;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, cx, cy + 0.5);
  ctx.restore();
}

function drawOctagon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  const c = r * 0.414;
  ctx.beginPath();
  ctx.moveTo(cx - c, cy - r);
  ctx.lineTo(cx + c, cy - r);
  ctx.lineTo(cx + r, cy - c);
  ctx.lineTo(cx + r, cy + c);
  ctx.lineTo(cx + c, cy + r);
  ctx.lineTo(cx - c, cy + r);
  ctx.lineTo(cx - r, cy + c);
  ctx.lineTo(cx - r, cy - c);
  ctx.closePath();
}

function evalCubic(
  x0: number, y0: number,
  x1: number, y1: number,
  x2: number, y2: number,
  x3: number, y3: number,
  t: number
) {
  const m = 1 - t;
  return {
    x: m * m * m * x0 + 3 * m * m * t * x1 + 3 * m * t * t * x2 + t * t * t * x3,
    y: m * m * m * y0 + 3 * m * m * t * y1 + 3 * m * t * t * y2 + t * t * t * y3,
  };
}

function evalQuad(
  x0: number, y0: number,
  mx: number, my: number,
  x1: number, y1: number,
  t: number
) {
  const m = 1 - t;
  return {
    x: m * m * x0 + 2 * m * t * mx + t * t * x1,
    y: m * m * y0 + 2 * m * t * my + t * t * y1,
  };
}

function drawIsoCube(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  opts?: { top?: string; left?: string; right?: string; stroke?: string; glow?: boolean; label?: string }
) {
  const rx = size;
  const ry = size * 0.54;
  const h = size * 0.96;
  const topY = cy - h * 0.45;
  const botY = topY + h;

  ctx.save();
  if (opts?.glow) {
    ctx.shadowColor = "rgba(219, 13, 117, 0.25)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
  }

  // Left face
  ctx.fillStyle = opts?.left ?? NAVY_DARK;
  ctx.beginPath();
  ctx.moveTo(cx - rx, topY);
  ctx.lineTo(cx, topY + ry);
  ctx.lineTo(cx, botY + ry);
  ctx.lineTo(cx - rx, botY);
  ctx.closePath();
  ctx.fill();

  // Right face
  ctx.fillStyle = opts?.right ?? NAVY;
  ctx.beginPath();
  ctx.moveTo(cx, topY + ry);
  ctx.lineTo(cx + rx, topY);
  ctx.lineTo(cx + rx, botY);
  ctx.lineTo(cx, botY + ry);
  ctx.closePath();
  ctx.fill();

  // Top face
  ctx.fillStyle = opts?.top ?? NAVY_LIGHT;
  ctx.beginPath();
  ctx.moveTo(cx, topY - ry);
  ctx.lineTo(cx + rx, topY);
  ctx.lineTo(cx, topY + ry);
  ctx.lineTo(cx - rx, topY);
  ctx.closePath();
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  ctx.strokeStyle = opts?.stroke ?? "rgba(219, 13, 117, 0.85)";
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(cx - rx, topY);
  ctx.lineTo(cx, topY + ry);
  ctx.lineTo(cx + rx, topY);
  ctx.moveTo(cx, topY + ry);
  ctx.lineTo(cx, botY + ry);
  ctx.stroke();

  if (opts?.label) {
    ctx.font = "800 8px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = NAVY;
    ctx.fillText(opts.label, cx, botY + ry + 11);
  }
  ctx.restore();
}

function drawStandalonePerson(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill: string,
  alpha = 1
) {
  if (alpha <= 0.02) return;
  const headR = size * 0.21;
  const headY = cy - size * 0.24;
  const tw = size * 0.44;
  const top = cy + size * 0.02;
  const bot = cy + size * 0.45;
  const trace = () => {
    ctx.beginPath();
    ctx.arc(cx, headY, headR, 0, Math.PI * 2);
    ctx.moveTo(cx - tw, bot - size * 0.08);
    ctx.quadraticCurveTo(cx - tw, top, cx, top);
    ctx.quadraticCurveTo(cx + tw, top, cx + tw, bot - size * 0.08);
    ctx.quadraticCurveTo(cx + tw, bot, cx + tw - size * 0.1, bot);
    ctx.lineTo(cx - tw + size * 0.1, bot);
    ctx.quadraticCurveTo(cx - tw, bot, cx - tw, bot - size * 0.08);
    ctx.closePath();
  };
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.shadowColor = "rgba(19, 67, 113, 0.2)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  trace();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.96)";
  ctx.lineWidth = Math.max(2.6, size * 0.14);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  trace();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function drawShield(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, stroke: string, fill?: string) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - s * 0.85);
  ctx.lineTo(cx + s * 0.68, cy - s * 0.5);
  ctx.lineTo(cx + s * 0.58, cy + s * 0.16);
  ctx.quadraticCurveTo(cx + s * 0.34, cy + s * 0.68, cx, cy + s * 0.9);
  ctx.quadraticCurveTo(cx - s * 0.34, cy + s * 0.68, cx - s * 0.58, cy + s * 0.16);
  ctx.lineTo(cx - s * 0.68, cy - s * 0.5);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(1.8, s * 0.13);
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.24, cy + s * 0.04);
  ctx.lineTo(cx - s * 0.03, cy + s * 0.26);
  ctx.lineTo(cx + s * 0.3, cy - s * 0.2);
  ctx.strokeStyle = fill ? "#FFFFFF" : stroke;
  ctx.lineWidth = Math.max(1.6, s * 0.12);
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.restore();
}

function drawVideoIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.9, s * 0.13);
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.roundRect(cx - s * 0.72, cy - s * 0.42, s * 0.95, s * 0.84, s * 0.16);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + s * 0.25, cy - s * 0.16);
  ctx.lineTo(cx + s * 0.72, cy - s * 0.42);
  ctx.lineTo(cx + s * 0.72, cy + s * 0.42);
  ctx.lineTo(cx + s * 0.25, cy + s * 0.16);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawEnvelope(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, accent: boolean) {
  const w = 15 * s;
  const h = 10.5 * s;
  ctx.save();
  ctx.fillStyle = accent ? PINK : "#FFFFFF";
  ctx.strokeStyle = accent ? "#FFFFFF" : NAVY;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 2.6 * s);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.38, cy - h * 0.22);
  ctx.lineTo(cx, cy + h * 0.15);
  ctx.lineTo(cx + w * 0.38, cy - h * 0.22);
  ctx.strokeStyle = accent ? "#FFFFFF" : NAVY;
  ctx.stroke();
  ctx.restore();
}

function drawBubble(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  text: string,
  opts: { tail: "bottom" | "left" | "right"; bg: string; border: string; color: string; fs?: number; maxW?: number; minL?: number; maxR?: number }
) {
  const fs = opts.fs ?? 10;
  ctx.save();
  ctx.font = `700 ${fs}px Inter, system-ui, sans-serif`;
  const tw = ctx.measureText(text).width;
  const pw = tw + 16;
  const ph = fs + 11;
  const t = 5;
  let bx = opts.tail === "bottom" ? ax - pw / 2 : opts.tail === "left" ? ax + t : ax - pw - t;
  const by = opts.tail === "bottom" ? ay - ph - t : ay - ph / 2;
  if (opts.minL !== undefined && bx < opts.minL) bx = opts.minL;
  if (opts.maxR !== undefined && bx + pw > opts.maxR) bx = opts.maxR - pw;

  ctx.shadowColor = "rgba(19, 67, 113, 0.14)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = opts.bg;
  ctx.strokeStyle = opts.border;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.roundRect(bx, by, pw, ph, 8);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.stroke();

  ctx.beginPath();
  if (opts.tail === "bottom") {
    const tx = Math.max(bx + 10, Math.min(bx + pw - 10, ax));
    ctx.moveTo(tx - t, by + ph - 0.5);
    ctx.lineTo(tx, by + ph + t);
    ctx.lineTo(tx + t, by + ph - 0.5);
  } else if (opts.tail === "left") {
    ctx.moveTo(bx + 0.5, ay - t);
    ctx.lineTo(bx - t, ay);
    ctx.lineTo(bx + 0.5, ay + t);
  } else {
    ctx.moveTo(bx + pw - 0.5, ay - t);
    ctx.lineTo(bx + pw + t, ay);
    ctx.lineTo(bx + pw - 0.5, ay + t);
  }
  ctx.closePath();
  ctx.fillStyle = opts.bg;
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = opts.color;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, bx + 8, by + ph / 2 + 0.5);
  ctx.restore();
}

// ------------------------------------------------------------------
// 1. HOME: Clean Centered Rotating 3D Globe + Floating Micro-Badges
// ------------------------------------------------------------------
function drawHomeScene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, reduced: boolean) {
  const cx = w * 0.5;
  const cy = h * 0.52;
  const r = Math.min(w * 0.30, h * 0.39);
  const rot = reduced ? 0.35 : t * 0.42;

  // Soft radial globe body
  const grad = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r);
  grad.addColorStop(0, "#FFFFFF");
  grad.addColorStop(0.62, "#E3ECF5");
  grad.addColorStop(1, "rgba(19, 67, 113, 0.18)");
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = "rgba(19, 67, 113, 0.34)";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Clip graticule inside globe
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  // Latitude lines
  ctx.strokeStyle = "rgba(19, 67, 113, 0.14)";
  ctx.lineWidth = 0.9;
  for (let lat = -60; lat <= 60; lat += 30) {
    const phi = (lat * Math.PI) / 180;
    const ly = cy + Math.sin(phi) * r;
    const lw = Math.cos(phi) * r;
    ctx.beginPath();
    ctx.moveTo(cx - lw, ly);
    ctx.lineTo(cx + lw, ly);
    ctx.stroke();
  }

  // Rotating meridians
  for (let i = 0; i < 6; i++) {
    const ang = rot + (i * Math.PI) / 6;
    const rx = Math.abs(Math.cos(ang)) * r;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(2, rx), r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Dotted landmass ring shimmer
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < 54; i++) {
    const y = 1 - (i / 53) * 2;
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    const th = golden * i + rot * 0.9;
    const x = Math.cos(th) * ring;
    const z = Math.sin(th) * ring;
    if (z < 0.05) continue;
    ctx.beginPath();
    ctx.arc(cx + x * r * 0.92, cy + y * r * 0.92, 1.3 + z * 1.3, 0, Math.PI * 2);
    ctx.fillStyle = i % 7 === 0 ? `rgba(219, 13, 117, ${0.4 + z * 0.45})` : `rgba(19, 67, 113, ${0.2 + z * 0.35})`;
    ctx.fill();
  }
  ctx.restore();

  // India pulsing hub & global sweeping ribbons
  const india = { x: cx + r * 0.08, y: cy - r * 0.06 };
  const hubs = [
    { x: cx - r * 0.68, y: cy - r * 0.28 },
    { x: cx - r * 0.34, y: cy - r * 0.56 },
    { x: cx + r * 0.64, y: cy - r * 0.26 },
    { x: cx + r * 0.58, y: cy + r * 0.42 },
  ];

  hubs.forEach((hb, i) => {
    const lift = i % 2 === 0 ? 22 : -14;
    const mx = (india.x + hb.x) * 0.5;
    const my = (india.y + hb.y) * 0.5 - lift;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(india.x, india.y);
    ctx.quadraticCurveTo(mx, my, hb.x, hb.y);
    ctx.strokeStyle = "rgba(219, 13, 117, 0.48)";
    ctx.lineWidth = 2;
    ctx.stroke();

    const pt = evalQuad(india.x, india.y, mx, my, hb.x, hb.y, reduced ? 0.55 : (t * 0.55 + i * 0.25) % 1);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = PINK;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 1.3, 0, Math.PI * 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(hb.x, hb.y, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = NAVY;
    ctx.fill();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  });

  // India pulse ring
  const rp = reduced ? 0.4 : (t * 0.7) % 1;
  ctx.beginPath();
  ctx.arc(india.x, india.y, 8 + rp * 20, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(219, 13, 117, ${(1 - rp) * 0.5})`;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(india.x, india.y, 6.5, 0, Math.PI * 2);
  ctx.fillStyle = NAVY;
  ctx.fill();
  ctx.strokeStyle = PINK;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Corner micro-badges
  const padX = Math.max(46, w * 0.14);
  drawPill(ctx, padX, 28, "AlphaG5", { bg: NAVY, border: PINK, color: "#FFFFFF" });
  drawPill(ctx, w - padX, 28, "Arbitrum L2", { bg: "#FFFFFF", border: NAVY, color: NAVY });
  drawPill(ctx, padX, h - 24, "DNA AI", { bg: "#FFFFFF", border: PINK, color: PINK });
  drawPill(ctx, w - padX, h - 24, "SEO #1", { bg: NAVY, border: PINK, color: "#FFFFFF" });
}

// ------------------------------------------------------------------
// 2. AUTOMATION: AI Neural Core -> Business Task Network
// ------------------------------------------------------------------
function drawAutomationScene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, reduced: boolean) {
  const cx = w * 0.5;
  const cy = h * 0.5;
  const lx = Math.max(54, w * 0.17);
  const rx = w - lx;
  const hubR = Math.min(34, w * 0.095);

  const inputs = [
    { label: "WhatsApp", y: h * 0.22, color: PINK },
    { label: "Instagram", y: h * 0.5, color: NAVY },
    { label: "Web / CRM", y: h * 0.78, color: PINK },
  ];
  const outputs = [
    { label: "<2s Reply", y: h * 0.22, color: PINK },
    { label: "Hot Lead", y: h * 0.5, color: NAVY },
    { label: "Closed Deal", y: h * 0.78, color: PINK },
  ];

  inputs.forEach((inp, i) => {
    const x0 = lx + 26;
    const x3 = cx - hubR - 6;
    const mx = (x0 + x3) * 0.5;
    ctx.beginPath();
    ctx.moveTo(x0, inp.y);
    ctx.bezierCurveTo(mx, inp.y, mx, cy, x3, cy);
    ctx.strokeStyle = i % 2 === 0 ? "rgba(219, 13, 117, 0.45)" : "rgba(19, 67, 113, 0.42)";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    const p = evalCubic(x0, inp.y, mx, inp.y, mx, cy, x3, cy, reduced ? 0.5 : (t * 0.45 + i * 0.31) % 1);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = inp.color;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.4, 0, Math.PI * 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();

    drawPill(ctx, lx, inp.y, inp.label, { bg: "#FFFFFF", border: inp.color, color: NAVY, fontSize: 9.5 });
  });

  outputs.forEach((out, i) => {
    const x0 = cx + hubR + 6;
    const x3 = rx - 28;
    const mx = (x0 + x3) * 0.5;
    ctx.beginPath();
    ctx.moveTo(x0, cy);
    ctx.bezierCurveTo(mx, cy, mx, out.y, x3, out.y);
    ctx.strokeStyle = i % 2 === 0 ? "rgba(219, 13, 117, 0.45)" : "rgba(19, 67, 113, 0.42)";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    const p = evalCubic(x0, cy, mx, cy, mx, out.y, x3, out.y, reduced ? 0.5 : (t * 0.45 + i * 0.31 + 0.5) % 1);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = out.color;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.4, 0, Math.PI * 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();

    drawPill(ctx, rx, out.y, out.label, { bg: NAVY, border: out.color, color: "#FFFFFF", fontSize: 9.5 });
  });

  // Rotating dashed orbital ring around AI Core
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(reduced ? 0.3 : t * 0.65);
  ctx.beginPath();
  ctx.arc(0, 0, hubR + 10, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(219, 13, 117, 0.72)";
  ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 5]);
  ctx.stroke();
  ctx.restore();

  // Center AI Core octagon
  ctx.save();
  ctx.shadowColor = "rgba(19, 67, 113, 0.25)";
  ctx.shadowBlur = 16;
  drawOctagon(ctx, cx, cy, hubR);
  ctx.fillStyle = NAVY;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = PINK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = "800 9px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText("AI", cx, cy - 5);
  ctx.fillText("CORE", cx, cy + 7);
  ctx.restore();
}

// ------------------------------------------------------------------
// 3. BLOCKCHAIN: 3D Isometric Chain (Zero Overlap)
// ------------------------------------------------------------------
function drawBlockchainScene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, reduced: boolean) {
  const s = Math.min(20, w * 0.056);
  const chain = [
    { x: w * 0.16, y: h * 0.64, label: "SHA-256", pink: false },
    { x: w * 0.39, y: h * 0.54, label: "MERKLE", pink: true },
    { x: w * 0.62, y: h * 0.44, label: "GENESIS", pink: false },
    { x: w * 0.84, y: h * 0.34, label: "ARBITRUM", pink: true },
  ];

  // Side micro-nodes (well separated from diagonal chain)
  const orgNode = { x: w * 0.20, y: h * 0.23 };
  const qrNode = { x: w * 0.78, y: h * 0.76 };

  // Connector lines to ORG API & QR VERIFY
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = "rgba(19, 67, 113, 0.42)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(orgNode.x, orgNode.y + 10);
  ctx.lineTo(chain[1].x, chain[1].y - 16);
  ctx.moveTo(chain[2].x, chain[2].y + 18);
  ctx.lineTo(qrNode.x, qrNode.y - 12);
  ctx.stroke();
  ctx.restore();

  // Main chain hash beams & pulses
  for (let i = 0; i < chain.length - 1; i++) {
    const a = chain[i];
    const b = chain[i + 1];
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = "rgba(219, 13, 117, 0.28)";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = PINK;
    ctx.lineWidth = 2;
    ctx.stroke();

    const p = reduced ? 0.5 : (t * 0.65 + i * 0.33) % 1;
    const px = a.x + (b.x - a.x) * p;
    const py = a.y + (b.y - a.y) * p;
    ctx.beginPath();
    ctx.arc(px, py, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.strokeStyle = PINK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Draw isometric cubes
  chain.forEach((b) => {
    drawIsoCube(ctx, b.x, b.y, s, {
      top: b.pink ? "#F23B98" : NAVY_LIGHT,
      left: b.pink ? "#A80858" : NAVY_DARK,
      right: b.pink ? PINK : NAVY,
      stroke: "#FFFFFF",
      glow: b.pink,
      label: b.label,
    });
  });

  // Micro pills for ORG API & QR VERIFY
  drawPill(ctx, orgNode.x, orgNode.y, "ORG API", { bg: "#FFFFFF", border: NAVY, color: NAVY, fontSize: 8.5 });
  drawPill(ctx, qrNode.x, qrNode.y, "QR VERIFY", { bg: NAVY, border: PINK, color: "#FFFFFF", fontSize: 8.5 });
}

// ------------------------------------------------------------------
// 4. MENTORSHIP: Flat Map Request Flow -> Live 1-on-1 Meet Conversation
// ------------------------------------------------------------------
function drawMentorshipScene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, reduced: boolean) {
  const cycle = reduced ? 2.5 : t % 10.0;

  if (cycle < 5.2) {
    // Phase 1: Stylized flat world map + India broadcasting to global standalone Person icons
    const india = { x: w * 0.58, y: h * 0.52 };
    const blobs = [
      { x: w * 0.18, y: h * 0.36, rx: w * 0.12, ry: h * 0.16 }, // N America
      { x: w * 0.25, y: h * 0.68, rx: w * 0.06, ry: h * 0.14 }, // S America
      { x: w * 0.46, y: h * 0.32, rx: w * 0.08, ry: h * 0.09 }, // Europe
      { x: w * 0.47, y: h * 0.60, rx: w * 0.08, ry: h * 0.16 }, // Africa
      { x: w * 0.66, y: h * 0.38, rx: w * 0.17, ry: h * 0.16 }, // Asia
      { x: w * 0.80, y: h * 0.72, rx: w * 0.075, ry: h * 0.09 }, // Australia
    ];

    ctx.save();
    blobs.forEach((b) => {
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, b.rx, b.ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = SOFT_ICE;
      ctx.fill();
      ctx.strokeStyle = "rgba(19, 67, 113, 0.2)";
      ctx.lineWidth = 1.1;
      ctx.stroke();
    });
    ctx.restore();

    const peers = [
      { x: w * 0.17, y: h * 0.36, color: NAVY, pink: true },
      { x: w * 0.46, y: h * 0.31, color: PINK, pink: true },
      { x: w * 0.70, y: h * 0.62, color: NAVY, pink: false },
      { x: w * 0.80, y: h * 0.36, color: NAVY, pink: false },
      { x: w * 0.81, y: h * 0.71, color: NAVY, pink: false },
    ];

    peers.forEach((p, idx) => {
      const mx = (india.x + p.x) * 0.5;
      const my = (india.y + p.y) * 0.5 - 22;
      ctx.beginPath();
      ctx.moveTo(india.x, india.y);
      ctx.quadraticCurveTo(mx, my, p.x, p.y);
      ctx.strokeStyle = p.pink ? "rgba(219, 13, 117, 0.5)" : "rgba(219, 13, 117, 0.3)";
      ctx.lineWidth = p.pink ? 2.2 : 1.6;
      ctx.stroke();

      const prog = reduced ? 0.55 : (cycle * 0.45 + idx * 0.18) % 1;
      const ep = evalQuad(india.x, india.y, mx, my, p.x, p.y, prog);
      drawEnvelope(ctx, ep.x, ep.y, 0.9, p.pink);

      drawStandalonePerson(ctx, p.x, p.y, 22, p.color, 1);
    });

    drawStandalonePerson(ctx, india.x, india.y, 29, NAVY, 1);
    drawBubble(ctx, india.x, india.y - 18, "Need Security Audit", {
      tail: "bottom",
      bg: "#FFFFFF",
      border: PINK,
      color: NAVY,
      fs: 9.5,
      minL: 10,
      maxR: w - 10,
    });
  } else {
    // Phase 2: Large standalone LEARNER & EXPERT + Meet video icon + 2 chat bubbles
    const st = cycle - 5.2;
    const lx = w * 0.16;
    const rx = w * 0.84;
    const py = h * 0.56;
    const meetY = h * 0.22;

    // Waveform flanking Meet icon
    [-46, -34, -22, 22, 34, 46].forEach((dx, i) => {
      const amp = 4 + Math.abs(Math.sin(t * 7 + i * 0.9)) * 10;
      ctx.fillStyle = i % 2 === 0 ? PINK : NAVY;
      ctx.beginPath();
      ctx.roundRect(w * 0.5 + dx - 1.8, meetY - amp, 3.6, amp * 2, 2);
      ctx.fill();
    });
    drawVideoIcon(ctx, w * 0.5, meetY, 17, PINK);

    drawStandalonePerson(ctx, lx, py, 44, NAVY, 1);
    ctx.font = "800 8.5px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = NAVY;
    ctx.fillText("LEARNER", lx, py + 32);

    drawStandalonePerson(ctx, rx, py, 44, PINK, 1);
    ctx.fillStyle = PINK;
    ctx.fillText("EXPERT", rx, py + 32);

    if (st > 0.25) {
      drawBubble(ctx, lx + 20, py - 18, "Fix JWT & IDOR?", {
        tail: "left",
        bg: "#FFFFFF",
        border: NAVY,
        color: NAVY,
        fs: 10,
        minL: 8,
        maxR: w - 8,
      });
    }
    if (st > 1.15) {
      drawBubble(ctx, rx - 20, py + 18, "Joining Meet live!", {
        tail: "right",
        bg: NAVY,
        border: PINK,
        color: "#FFFFFF",
        fs: 10,
        minL: 8,
        maxR: w - 8,
      });
    }
  }
}

// ------------------------------------------------------------------
// 5. SECURITY: AlphaG5 Live Radar Sweep + OWASP Detector Nodes
// ------------------------------------------------------------------
function drawSecurityScene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, reduced: boolean) {
  const cx = w * 0.5;
  const cy = h * 0.52;
  const maxR = Math.min(w * 0.34, h * 0.4);
  const sweep = reduced ? 0.6 : t * 1.15;

  // Concentric radar rings
  [0.42, 0.72, 1].forEach((f) => {
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * f, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(19, 67, 113, 0.16)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  });

  // Rotating fuchsia radar wedge
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(sweep);
  const wedge = ctx.createRadialGradient(0, 0, 8, 0, 0, maxR);
  wedge.addColorStop(0, "rgba(219, 13, 117, 0.22)");
  wedge.addColorStop(1, "rgba(219, 13, 117, 0.02)");
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, maxR, -0.55, 0);
  ctx.closePath();
  ctx.fillStyle = wedge;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(maxR, 0);
  ctx.strokeStyle = PINK;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();

  // 6 orbiting OWASP detector nodes
  const tags = ["SQLi", "XSS", "IDOR", "AUTH", "CORS", "TLS"];
  tags.forEach((tag, i) => {
    const ang = (i * Math.PI * 2) / tags.length - Math.PI * 0.5;
    const dist = maxR * (i % 2 === 0 ? 0.92 : 0.74);
    const nx = cx + Math.cos(ang) * dist;
    const ny = cy + Math.sin(ang) * dist;
    const diff = Math.abs((((sweep - ang) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
    const hot = diff < 0.7;

    drawPill(ctx, nx, ny, tag, {
      bg: hot ? PINK : "#FFFFFF",
      border: hot ? PINK : NAVY,
      color: hot ? "#FFFFFF" : NAVY,
      fontSize: 8.5,
    });
  });

  // Center Deep Navy Shield
  drawShield(ctx, cx, cy, 20, PINK, NAVY);
}

/**
 * Dedicated mobile-only hero visual rendered cleanly underneath text/CTAs
 * (`lg:hidden`) so mobile pages never suffer from clipped/overlapping desktop canvases.
 */
export function MobileHeroVisual({ variant }: MobileHeroVisualProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = container.clientWidth || 320;
    let height = container.clientHeight || 250;

    const resize = () => {
      width = container.clientWidth || 320;
      height = container.clientHeight || 250;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) * 0.001;
      ctx.clearRect(0, 0, width, height);
      drawBlueprintGrid(ctx, width, height);

      switch (variant) {
        case "home":
          drawHomeScene(ctx, width, height, t, reducedMotion);
          break;
        case "automation":
          drawAutomationScene(ctx, width, height, t, reducedMotion);
          break;
        case "blockchain":
          drawBlockchainScene(ctx, width, height, t, reducedMotion);
          break;
        case "mentorship":
          drawMentorshipScene(ctx, width, height, t, reducedMotion);
          break;
        case "security":
          drawSecurityScene(ctx, width, height, t, reducedMotion);
          break;
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [variant]);

  const ariaLabels: Record<MobileHeroVariant, string> = {
    home: "Animated 3D globe connecting India to global technology hubs",
    automation: "Animated AI neural core connecting WhatsApp, Instagram, and CRM to automated outcomes",
    blockchain: "Animated 3D isometric blockchain verifying documents on Arbitrum One",
    mentorship: "Animated global mentorship request flow and live 1-on-1 conversation",
    security: "Animated AlphaG5 live security radar scanning OWASP detectors",
  };

  return (
    <div className="lg:hidden mt-6 w-full max-w-xl mx-auto">
      <div className="tech-corner-card rounded-2xl overflow-hidden bg-white/92 backdrop-blur-sm shadow-sm border border-[#134371]/15">
        <div ref={containerRef} className="relative h-[250px] sm:h-[290px] w-full">
          <canvas
            ref={canvasRef}
            className="block w-full h-full"
            aria-label={ariaLabels[variant]}
          />
        </div>
      </div>
    </div>
  );
}
