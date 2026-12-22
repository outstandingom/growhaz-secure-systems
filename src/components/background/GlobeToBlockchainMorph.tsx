import { useEffect, useRef } from "react";
import { readMobileHeroSlot, type MobileHeroSlot } from "@/lib/mobileHeroSlot";

interface GlobeToBlockchainMorphProps {
  active: boolean;
}

interface IsoPalette {
  topStart: string;
  topEnd: string;
  leftStart: string;
  leftEnd: string;
  rightStart: string;
  rightEnd: string;
  edgeHighlight: string;
  glow: string;
}

interface ChainBlock {
  id: string;
  label?: string;
  sublabel?: string;
  kind: "main" | "pending" | "validator" | "platform";
  chainIndex: number; // position along diagonal spine or side-chain
  x: number;
  y: number;
  rx: number;
  ry: number;
  h: number;
  spawnDelay: number;
  isGenesis?: boolean;
  activation: number;
  bobPhase: number;
}

interface ChainLink {
  from: number;
  to: number;
  kind: "spine" | "pending" | "validator" | "bridge";
}

interface ChainPulse {
  linkIdx: number;
  t: number;
  speed: number;
  color: string;
}

interface RisingParticle {
  blockIdx: number;
  ox: number; // normalized offset across block width (-0.8..0.8)
  progress: number; // 0 -> 1 rising upward
  speed: number;
  size: number;
  isAccent: boolean;
}

interface SphereBlockPoint {
  x: number;
  y: number;
  z: number;
  isFuchsia: boolean;
  activation: number;
}

interface SphereChainLink {
  from: number;
  to: number;
  isFuchsia: boolean;
}

interface SphereChainPulse {
  linkIdx: number;
  t: number;
  speed: number;
  isFuchsia: boolean;
}

interface ProjectedBlockPoint {
  x: number;
  y: number;
  z: number;
  depthNorm: number; // 0 (back) -> 1 (front)
}

const FUCHSIA_PALETTE: IsoPalette = {
  topStart: "#EC2B8B",
  topEnd: "#DB0D75",
  leftStart: "#9D0954",
  leftEnd: "#C40B68",
  rightStart: "#FF6FB5",
  rightEnd: "#DB0D75",
  edgeHighlight: "#FFD6EA",
  glow: "rgba(219, 13, 117, ",
};

const NAVY_PALETTE: IsoPalette = {
  topStart: "#46739F",
  topEnd: "#285685",
  leftStart: "#0E3255",
  leftEnd: "#134371",
  rightStart: "#7D9EC0",
  rightEnd: "#46739F",
  edgeHighlight: "#D8E2EB",
  glow: "rgba(19, 67, 113, ",
};

const SPHERE_BLOCK_COUNT = 72;
const SPHERE_TILT_X = 0.31;
let allowBlockchainShadows = true;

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

function buildFibonacciBlockSphere(count: number): {
  nodes: SphereBlockPoint[];
  links: SphereChainLink[];
  pulses: SphereChainPulse[];
} {
  const nodes: SphereBlockPoint[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    // Keep hero main spine blocks (0..4) fuchsia, validators (6..11) navy, extras alternating
    let isFuchsia: boolean;
    if (i <= 4) isFuchsia = true;
    else if (i === 5 || (i >= 6 && i <= 11)) isFuchsia = false;
    else if (i === 12) isFuchsia = true;
    else if (i === 13) isFuchsia = false;
    else isFuchsia = i % 2 === 0;

    nodes.push({
      x: Math.cos(theta) * r,
      y,
      z: Math.sin(theta) * r,
      isFuchsia,
      activation: i === 2 ? 0.85 : 0.2,
    });
  }

  // Geodesic chain links (dist3D < 0.56, capped at 5 links per block for dense 72-cube mesh)
  const degrees = new Array<number>(count).fill(0);
  const linkSet = new Set<string>();
  const links: SphereChainLink[] = [];

  for (let i = 0; i < count; i++) {
    const candidates: { j: number; d: number }[] = [];
    for (let j = 0; j < count; j++) {
      if (i === j) continue;
      const dx = nodes[i].x - nodes[j].x;
      const dy = nodes[i].y - nodes[j].y;
      const dz = nodes[i].z - nodes[j].z;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d < 0.56) {
        candidates.push({ j, d });
      }
    }
    candidates.sort((a, b) => a.d - b.d);

    for (const c of candidates) {
      if (degrees[i] >= 5 || degrees[c.j] >= 5) continue;
      const a = Math.min(i, c.j);
      const b = Math.max(i, c.j);
      const key = `${a}-${b}`;
      if (linkSet.has(key)) continue;
      linkSet.add(key);
      degrees[a]++;
      degrees[b]++;
      links.push({
        from: a,
        to: b,
        isFuchsia: nodes[a].isFuchsia && nodes[b].isFuchsia,
      });
    }
  }

  const pulses: SphereChainPulse[] = [];
  if (links.length > 0) {
    for (let i = 0; i < 28; i++) {
      const linkIdx = (i * 5) % links.length;
      pulses.push({
        linkIdx,
        t: (i * 0.37) % 1,
        speed: 0.38 + (i % 4) * 0.1,
        isFuchsia: links[linkIdx].isFuchsia || i % 2 === 0,
      });
    }
  }

  return { nodes, links, pulses };
}

function projectSpherePoint(
  p: SphereBlockPoint,
  cx: number,
  cy: number,
  radius: number,
  cosY: number,
  sinY: number,
  cosX: number,
  sinX: number
): ProjectedBlockPoint {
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

function easeOutBack(t: number) {
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Draws a crisp 3-face 3D isometric cube with inner translucent highlight facet
 * and top-edge specular lines matching the reference isometric blockchain SVG.
 */
function drawIsoCube(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  h: number,
  palette: IsoPalette,
  alpha: number,
  activation: number
) {
  const topY = cy - h * 0.5;
  const botY = topY + h;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Ground shadow
  ctx.beginPath();
  ctx.moveTo(cx, botY + ry * 1.15);
  ctx.lineTo(cx + rx * 1.05, botY + ry * 0.15);
  ctx.lineTo(cx, botY - ry * 0.7);
  ctx.lineTo(cx - rx * 1.05, botY + ry * 0.15);
  ctx.closePath();
  ctx.fillStyle = "rgba(19, 67, 113, 0.11)";
  ctx.fill();

  if (allowBlockchainShadows && activation > 0.35 && alpha > 0.42) {
    ctx.shadowColor = `${palette.glow}${Math.min(0.6, activation * 0.55)})`;
    ctx.shadowBlur = 14 + activation * 12;
  }

  // Left vertical face
  const leftGrad = ctx.createLinearGradient(cx - rx, topY, cx, botY + ry);
  leftGrad.addColorStop(0, palette.leftStart);
  leftGrad.addColorStop(1, palette.leftEnd);
  ctx.beginPath();
  ctx.moveTo(cx - rx, topY);
  ctx.lineTo(cx, topY + ry);
  ctx.lineTo(cx, botY + ry);
  ctx.lineTo(cx - rx, botY);
  ctx.closePath();
  ctx.fillStyle = leftGrad;
  ctx.fill();

  // Right vertical face
  const rightGrad = ctx.createLinearGradient(cx, topY + ry, cx + rx, botY);
  rightGrad.addColorStop(0, palette.rightStart);
  rightGrad.addColorStop(1, palette.rightEnd);
  ctx.beginPath();
  ctx.moveTo(cx, topY + ry);
  ctx.lineTo(cx + rx, topY);
  ctx.lineTo(cx + rx, botY);
  ctx.lineTo(cx, botY + ry);
  ctx.closePath();
  ctx.fillStyle = rightGrad;
  ctx.fill();

  ctx.shadowBlur = 0;

  // Top diamond face
  const topGrad = ctx.createLinearGradient(cx - rx, topY - ry, cx + rx, topY + ry);
  topGrad.addColorStop(0, palette.topStart);
  topGrad.addColorStop(1, palette.topEnd);
  ctx.beginPath();
  ctx.moveTo(cx, topY - ry);
  ctx.lineTo(cx + rx, topY);
  ctx.lineTo(cx, topY + ry);
  ctx.lineTo(cx - rx, topY);
  ctx.closePath();
  ctx.fillStyle = topGrad;
  ctx.fill();

  // Inner translucent white cube facet
  const s = 0.62;
  const irx = rx * s;
  const iry = ry * s;
  const iTopY = topY + h * 0.14;
  const iBotY = botY - h * 0.14;
  ctx.fillStyle = `rgba(255, 255, 255, ${0.14 + activation * 0.16})`;

  ctx.beginPath();
  ctx.moveTo(cx, iTopY - iry);
  ctx.lineTo(cx + irx, iTopY);
  ctx.lineTo(cx, iTopY + iry);
  ctx.lineTo(cx - irx, iTopY);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx - irx, iTopY);
  ctx.lineTo(cx, iTopY + iry);
  ctx.lineTo(cx, iBotY + iry);
  ctx.lineTo(cx - irx, iBotY);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx, iTopY + iry);
  ctx.lineTo(cx + irx, iTopY);
  ctx.lineTo(cx + irx, iBotY);
  ctx.lineTo(cx, iBotY + iry);
  ctx.closePath();
  ctx.fill();

  // Specular top-edge & front spine highlights
  ctx.strokeStyle = palette.edgeHighlight;
  ctx.lineWidth = 1.15;
  ctx.globalAlpha = alpha * (0.68 + activation * 0.3);
  ctx.beginPath();
  ctx.moveTo(cx - rx, topY);
  ctx.lineTo(cx, topY + ry);
  ctx.lineTo(cx + rx, topY);
  ctx.moveTo(cx, topY + ry);
  ctx.lineTo(cx, botY + ry);
  ctx.stroke();

  // Subtle rim around top face
  ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(cx, topY - ry);
  ctx.lineTo(cx + rx, topY);
  ctx.lineTo(cx, topY + ry);
  ctx.lineTo(cx - rx, topY);
  ctx.closePath();
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws a crisp 3D beveled Shield Block with extruded side/back depth, split
 * metallic left/right faces, specular rim, and centered white checkmark emblem.
 */
function draw3DShieldBlock(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  palette: IsoPalette,
  alpha: number,
  activation: number
) {
  if (alpha <= 0.02 || size <= 1) return;
  const w = size * 0.96;
  const h = size * 1.16;
  const dx = size * 0.24;
  const dy = size * 0.2;

  const traceShieldPath = (ox: number, oy: number, sw: number, sh: number) => {
    ctx.beginPath();
    ctx.moveTo(ox, oy - sh * 0.96);
    ctx.lineTo(ox + sw * 0.92, oy - sh * 0.56);
    ctx.lineTo(ox + sw * 0.8, oy + sh * 0.14);
    ctx.quadraticCurveTo(ox + sw * 0.48, oy + sh * 0.68, ox, oy + sh * 0.98);
    ctx.quadraticCurveTo(ox - sw * 0.48, oy + sh * 0.68, ox - sw * 0.8, oy + sh * 0.14);
    ctx.lineTo(ox - sw * 0.92, oy - sh * 0.56);
    ctx.closePath();
  };

  ctx.save();
  ctx.globalAlpha = alpha;

  // 1) Soft ground shadow ellipse underneath
  ctx.beginPath();
  ctx.ellipse(cx - dx * 0.4, cy + h * 1.05, w * 0.72, h * 0.18, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(19, 67, 113, 0.12)";
  ctx.fill();

  if (allowBlockchainShadows && activation > 0.35 && alpha > 0.42) {
    ctx.shadowColor = `${palette.glow}${Math.min(0.6, activation * 0.55)})`;
    ctx.shadowBlur = 14 + activation * 12;
  }

  // 2) 3D extruded side/back depth body
  const backGrad = ctx.createLinearGradient(cx - dx - w, cy - h, cx, cy + dy + h);
  backGrad.addColorStop(0, palette.leftStart);
  backGrad.addColorStop(1, palette.leftEnd);
  ctx.fillStyle = backGrad;
  traceShieldPath(cx - dx, cy + dy, w, h);
  ctx.fill();

  // Connecting bevel quad along top-left & left shoulder
  ctx.beginPath();
  ctx.moveTo(cx, cy - h * 0.96);
  ctx.lineTo(cx - dx, cy + dy - h * 0.96);
  ctx.lineTo(cx - dx - w * 0.92, cy + dy - h * 0.56);
  ctx.lineTo(cx - w * 0.92, cy - h * 0.56);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx - w * 0.92, cy - h * 0.56);
  ctx.lineTo(cx - dx - w * 0.92, cy + dy - h * 0.56);
  ctx.lineTo(cx - dx - w * 0.8, cy + dy + h * 0.14);
  ctx.lineTo(cx - w * 0.8, cy + h * 0.14);
  ctx.closePath();
  ctx.fill();

  // Connecting bevel along tip/bottom-right transition
  ctx.beginPath();
  ctx.moveTo(cx + w * 0.92, cy - h * 0.56);
  ctx.lineTo(cx - dx + w * 0.92, cy + dy - h * 0.56);
  ctx.lineTo(cx - dx, cy + dy - h * 0.96);
  ctx.lineTo(cx, cy - h * 0.96);
  ctx.closePath();
  ctx.fill();

  ctx.shadowBlur = 0;

  // 3) Front split 3D metallic shield face — left half
  const leftGrad = ctx.createLinearGradient(cx - w, cy - h * 0.6, cx, cy + h);
  leftGrad.addColorStop(0, palette.leftEnd);
  leftGrad.addColorStop(1, palette.topEnd);
  ctx.beginPath();
  ctx.moveTo(cx, cy - h * 0.96);
  ctx.lineTo(cx - w * 0.92, cy - h * 0.56);
  ctx.lineTo(cx - w * 0.8, cy + h * 0.14);
  ctx.quadraticCurveTo(cx - w * 0.48, cy + h * 0.68, cx, cy + h * 0.98);
  ctx.closePath();
  ctx.fillStyle = leftGrad;
  ctx.fill();

  // Front split 3D metallic shield face — right half (brighter specular side)
  const rightGrad = ctx.createLinearGradient(cx, cy - h * 0.9, cx + w, cy + h * 0.8);
  rightGrad.addColorStop(0, palette.rightStart);
  rightGrad.addColorStop(1, palette.topStart);
  ctx.beginPath();
  ctx.moveTo(cx, cy - h * 0.96);
  ctx.lineTo(cx + w * 0.92, cy - h * 0.56);
  ctx.lineTo(cx + w * 0.8, cy + h * 0.14);
  ctx.quadraticCurveTo(cx + w * 0.48, cy + h * 0.68, cx, cy + h * 0.98);
  ctx.closePath();
  ctx.fillStyle = rightGrad;
  ctx.fill();

  // 4) Inner translucent bevel rim
  traceShieldPath(cx, cy, w * 0.74, h * 0.74);
  ctx.strokeStyle = `rgba(255, 255, 255, ${0.28 + activation * 0.18})`;
  ctx.lineWidth = Math.max(0.8, size * 0.045);
  ctx.stroke();

  // 5) Outer specular edge highlight & center ridge line
  traceShieldPath(cx, cy, w, h);
  ctx.strokeStyle = palette.edgeHighlight;
  ctx.lineWidth = Math.max(0.9, size * 0.05);
  ctx.globalAlpha = alpha * (0.68 + activation * 0.3);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx, cy - h * 0.95);
  ctx.lineTo(cx, cy + h * 0.96);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.38)";
  ctx.lineWidth = Math.max(0.7, size * 0.035);
  ctx.stroke();

  // 6) Crisp centered white checkmark emblem
  if (size >= 9) {
    ctx.globalAlpha = alpha * 0.96;
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = Math.max(1.2, size * 0.11);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.3, cy + h * 0.02);
    ctx.lineTo(cx - w * 0.06, cy + h * 0.28);
    ctx.lineTo(cx + w * 0.36, cy - h * 0.24);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws the dashed pending "NEXT" block wireframe at the top-right head of the main spine.
 */
function drawDashedIsoCube(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  h: number,
  alpha: number,
  dashOffset: number
) {
  const topY = cy - h * 0.5;
  const botY = topY + h;

  ctx.save();
  ctx.globalAlpha = alpha;

  ctx.fillStyle = "rgba(19, 67, 113, 0.08)";
  ctx.beginPath();
  ctx.moveTo(cx - rx, topY);
  ctx.lineTo(cx, topY + ry);
  ctx.lineTo(cx, botY + ry);
  ctx.lineTo(cx - rx, botY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(19, 67, 113, 0.14)";
  ctx.beginPath();
  ctx.moveTo(cx, topY + ry);
  ctx.lineTo(cx + rx, topY);
  ctx.lineTo(cx + rx, botY);
  ctx.lineTo(cx, botY + ry);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(219, 13, 117, 0.08)";
  ctx.beginPath();
  ctx.moveTo(cx, topY - ry);
  ctx.lineTo(cx + rx, topY);
  ctx.lineTo(cx, topY + ry);
  ctx.lineTo(cx - rx, topY);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#134371";
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 4]);
  ctx.lineDashOffset = -dashOffset;
  ctx.beginPath();
  ctx.moveTo(cx, topY - ry);
  ctx.lineTo(cx + rx, topY);
  ctx.lineTo(cx + rx, botY);
  ctx.lineTo(cx, botY + ry);
  ctx.lineTo(cx - rx, botY);
  ctx.lineTo(cx - rx, topY);
  ctx.closePath();
  ctx.moveTo(cx - rx, topY);
  ctx.lineTo(cx, topY + ry);
  ctx.lineTo(cx + rx, topY);
  ctx.moveTo(cx, topY + ry);
  ctx.lineTo(cx, botY + ry);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws the 3-tier stacked isometric dApp/platform node plus an upward holographic light beam.
 */
function drawIsoPlatform(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  alpha: number,
  activation: number,
  beamAlpha: number
) {
  const tierH = 6.5 * (rx / 32);
  const gap = 8.5 * (rx / 32);

  ctx.save();
  ctx.globalAlpha = alpha;

  // Upward vertical light beam gradient
  if (beamAlpha > 0.02) {
    const beamH = rx * 1.9;
    const beamGrad = ctx.createLinearGradient(cx, cy - gap * 2, cx, cy - gap * 2 - beamH);
    beamGrad.addColorStop(0, `rgba(219, 13, 117, ${(0.22 + activation * 0.14) * beamAlpha})`);
    beamGrad.addColorStop(0.55, `rgba(19, 67, 113, ${0.08 * beamAlpha})`);
    beamGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(cx - rx * 0.92, cy - gap * 1.35);
    ctx.lineTo(cx - rx * 0.92, cy - gap * 1.35 - beamH);
    ctx.lineTo(cx + rx * 0.92, cy - gap * 1.35 - beamH);
    ctx.lineTo(cx + rx * 0.92, cy - gap * 1.35);
    ctx.lineTo(cx, cy - gap * 1.35 + ry * 0.92);
    ctx.closePath();
    ctx.fill();
  }

  const drawTier = (offsetY: number, topFill: string, leftFill: string, rightFill: string) => {
    const ty = cy + offsetY;
    const by = ty + tierH;

    ctx.fillStyle = leftFill;
    ctx.beginPath();
    ctx.moveTo(cx - rx, ty);
    ctx.lineTo(cx, ty + ry);
    ctx.lineTo(cx, by + ry);
    ctx.lineTo(cx - rx, by);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = rightFill;
    ctx.beginPath();
    ctx.moveTo(cx, ty + ry);
    ctx.lineTo(cx + rx, ty);
    ctx.lineTo(cx + rx, by);
    ctx.lineTo(cx, by + ry);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = topFill;
    ctx.beginPath();
    ctx.moveTo(cx, ty - ry);
    ctx.lineTo(cx + rx, ty);
    ctx.lineTo(cx, ty + ry);
    ctx.lineTo(cx - rx, ty);
    ctx.closePath();
    ctx.fill();
  };

  drawTier(gap * 0.65, "#9CB0C4", "#546E8A", "#7A93AC");
  drawTier(-gap * 0.35, "#EC2B8B", "#9D0954", "#DB0D75");
  drawTier(-gap * 1.35, "#285685", "#0D2F52", "#134371");

  const gy = cy - gap * 1.35;
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.ellipse(cx - 4.2, gy - 0.5, 4.5, 2.5, -0.45, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx + 4.2, gy + 0.5, 4.5, 2.5, -0.45, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawLabelPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  sublabel: string | undefined,
  accent: boolean,
  alpha: number,
  uiScale = 1
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const fs = Math.max(7.2, 9.5 * uiScale);
  ctx.font = `800 ${fs}px Inter, system-ui, sans-serif`;
  const textW = ctx.measureText(label).width;
  const subW = sublabel && uiScale > 0.72 ? Math.max(ctx.measureText(sublabel).width * 0.85, 0) : 0;
  const pillW = Math.max(textW, subW) + 12 * uiScale;
  const showSub = Boolean(sublabel && uiScale > 0.72);
  const pillH = showSub ? 25 * uiScale : 15 * Math.max(0.82, uiScale);

  const rx = x - pillW / 2;
  const ry = y - pillH / 2;
  ctx.fillStyle = accent ? "rgba(19, 67, 113, 0.94)" : "rgba(255, 255, 255, 0.92)";
  ctx.strokeStyle = accent ? "rgba(219, 13, 117, 0.95)" : "rgba(19, 67, 113, 0.28)";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(rx, ry, pillW, pillH, 4);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = accent ? "#FFFFFF" : "#134371";
  ctx.fillText(label, x, showSub ? y - 4 * uiScale : y + 0.5);

  if (showSub && sublabel) {
    ctx.font = `600 ${7.5 * uiScale}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = accent ? "#FFD6EA" : "#546E8A";
    ctx.fillText(sublabel, x, y + 6.5 * uiScale);
  }
  ctx.restore();
}

function buildBlockchainLayout(w: number, h: number, slot: MobileHeroSlot | null = null): {
  blocks: ChainBlock[];
  links: ChainLink[];
  originX: number;
  originY: number;
  particles: RisingParticle[];
} {
  const isDesktop = w >= 1024;
  // Right half-screen center on desktop; centered inside mobile hero slot on <1024px
  const originX = isDesktop ? w * 0.74 : slot ? slot.cx : w * 0.5;
  const originY = isDesktop ? h * 0.51 : slot ? slot.cy : h * 0.52;

  // Responsive scale factor keeps the full isometric chain cleanly inside its viewport slot
  const availW = isDesktop ? w * 0.41 : Math.max(240, w - 28);
  const availH = isDesktop ? h * 0.70 : slot ? slot.height : 290;
  const scale = isDesktop
    ? Math.max(0.54, Math.min(1.02, Math.min(availW / 565, availH / 540)))
    : Math.max(0.35, Math.min(0.56, Math.min(availW / 565, availH / 440)));

  // Diagonal isometric spine vector (bottom-left -> top-right, angle ~ -30°)
  const stepX = 82 * scale;
  const stepY = -49 * scale;

  const mainRx = 27 * scale;
  const mainRy = 15.5 * scale;
  const mainH = 29 * scale;

  const valRx = 18 * scale;
  const valRy = 10.5 * scale;
  const valH = 20 * scale;

  const platRx = 31 * scale;
  const platRy = 17.5 * scale;

  const blocks: ChainBlock[] = [];
  const links: ChainLink[] = [];

  // Main Spine: indices 0..4 = 5 fuchsia 3D cubes
  const mainSpecs = [
    { id: "doc-hash", label: "DOC HASH", sublabel: "SHA-256", offset: -2, delay: 0.24 },
    { id: "merkle", label: "MERKLE", sublabel: "ROOT TREE", offset: -1, delay: 0.14 },
    { id: "genesis", label: "GENESIS", sublabel: "TRUST BLOCK", offset: 0, delay: 0.0, isGenesis: true },
    { id: "mldsa", label: "ML-DSA", sublabel: "PQC SIG", offset: 1, delay: 0.16 },
    { id: "arbitrum", label: "ARBITRUM", sublabel: "L2 ANCHOR", offset: 2, delay: 0.26 },
  ];

  mainSpecs.forEach((spec, idx) => {
    blocks.push({
      id: spec.id,
      label: spec.label,
      sublabel: spec.sublabel,
      kind: "main",
      chainIndex: idx,
      x: originX + stepX * spec.offset,
      y: originY + stepY * spec.offset,
      rx: mainRx,
      ry: mainRy,
      h: mainH,
      spawnDelay: spec.delay,
      isGenesis: spec.isGenesis,
      activation: spec.isGenesis ? 0.8 : 0.2,
      bobPhase: idx * 0.9,
    });
  });

  // Pending dashed block at head (index 5)
  const pendingIdx = blocks.length;
  blocks.push({
    id: "next",
    label: "NEXT",
    sublabel: "PENDING",
    kind: "pending",
    chainIndex: 5,
    x: originX + stepX * 2.95,
    y: originY + stepY * 2.95,
    rx: mainRx * 0.94,
    ry: mainRy * 0.94,
    h: mainH * 0.94,
    spawnDelay: 0.4,
    activation: 0.15,
    bobPhase: 4.5,
  });

  for (let i = 0; i < 4; i++) {
    links.push({ from: i, to: i + 1, kind: "spine" });
  }
  links.push({ from: 4, to: pendingIdx, kind: "pending" });

  // Upper Validator Side-Chain (3 Deep-Blue cubes, indices 6..8)
  const upperOffsetX = -18 * scale;
  const upperOffsetY = -132 * scale;
  const upperStart = blocks.length;
  [-1, 0, 1].forEach((offset, idx) => {
    blocks.push({
      id: `val-up-${idx}`,
      kind: "validator",
      chainIndex: idx,
      x: originX + upperOffsetX + stepX * 0.92 * offset,
      y: originY + upperOffsetY + stepY * 0.92 * offset,
      rx: valRx,
      ry: valRy,
      h: valH,
      spawnDelay: 0.3 + idx * 0.08,
      activation: 0.15,
      bobPhase: idx * 1.1 + 1.2,
    });
  });
  links.push({ from: upperStart, to: upperStart + 1, kind: "validator" });
  links.push({ from: upperStart + 1, to: upperStart + 2, kind: "validator" });

  // Lower Validator Side-Chain (3 Deep-Blue cubes, indices 9..11)
  const lowerOffsetX = 26 * scale;
  const lowerOffsetY = 142 * scale;
  const lowerStart = blocks.length;
  [-1, 0, 1].forEach((offset, idx) => {
    blocks.push({
      id: `val-dn-${idx}`,
      kind: "validator",
      chainIndex: idx,
      x: originX + lowerOffsetX + stepX * 0.92 * offset,
      y: originY + lowerOffsetY + stepY * 0.92 * offset,
      rx: valRx,
      ry: valRy,
      h: valH,
      spawnDelay: 0.32 + idx * 0.08,
      activation: 0.15,
      bobPhase: idx * 1.1 + 2.4,
    });
  });
  links.push({ from: lowerStart, to: lowerStart + 1, kind: "validator" });
  links.push({ from: lowerStart + 1, to: lowerStart + 2, kind: "validator" });

  // Floating Isometric Platform 1 — ORG API (index 12)
  const plat1Idx = blocks.length;
  blocks.push({
    id: "org-api",
    label: "ORG API",
    sublabel: "ISSUERS",
    kind: "platform",
    chainIndex: 0,
    x: originX - 192 * scale,
    y: originY - 44 * scale,
    rx: platRx,
    ry: platRy,
    h: 18 * scale,
    spawnDelay: 0.44,
    activation: 0.3,
    bobPhase: 0.6,
  });

  // Floating Isometric Platform 2 — QR VERIFY (index 13)
  const plat2Idx = blocks.length;
  blocks.push({
    id: "qr-verify",
    label: "QR VERIFY",
    sublabel: "PUBLIC PROOF",
    kind: "platform",
    chainIndex: 1,
    x: originX + 205 * scale,
    y: originY + 62 * scale,
    rx: platRx,
    ry: platRy,
    h: 18 * scale,
    spawnDelay: 0.48,
    activation: 0.3,
    bobPhase: 2.1,
  });

  links.push({ from: plat1Idx, to: 1, kind: "bridge" });
  links.push({ from: plat2Idx, to: 3, kind: "bridge" });
  links.push({ from: upperStart + 1, to: 2, kind: "bridge" });
  links.push({ from: lowerStart + 1, to: 2, kind: "bridge" });

  const particles: RisingParticle[] = [];
  blocks.forEach((b, bIdx) => {
    if (b.kind === "main" || b.kind === "platform") {
      const count = b.kind === "platform" ? 7 : b.isGenesis ? 6 : 3;
      for (let i = 0; i < count; i++) {
        particles.push({
          blockIdx: bIdx,
          ox: ((i * 0.57) % 1.4) - 0.7,
          progress: (i * 0.31 + bIdx * 0.17) % 1,
          speed: 0.22 + (i % 4) * 0.06,
          size: b.kind === "platform" ? 1.8 : 1.5,
          isAccent: (i + bIdx) % 2 === 0,
        });
      }
    }
  });

  return { blocks, links, originX, originY, particles };
}

/**
 * 4-Stage Isometric Blockchain Visual Narrative + Scroll-Driven 3D Blockchain Globe:
 * - At scroll top: Globe shrinks -> GENESIS 3D cube -> 5 Fuchsia blocks + pending block +
 *   2 Deep-Blue validator side-chains + 2 dApp platforms with zero overlap.
 * - On scroll down (scrollY 60px -> 360px): Smoothly morphs & replicates into a rotating
 *   72-cube 3D Blockchain Cube-Network Globe matching the Home page globe position & radius.
 */
export function GlobeToBlockchainMorph({ active }: GlobeToBlockchainMorphProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRef = useRef(active);
  const wakeRef = useRef<(() => void) | null>(null);
  const timelineRef = useRef(active ? 1 : 0);
  const activeAgeRef = useRef(0);
  const targetScrollRef = useRef(0);
  const scrollMorphRef = useRef(0);

  useEffect(() => {
    activeRef.current = active;
    if (active) {
      activeAgeRef.current = 0;
    }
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
    allowBlockchainShadows = width >= 1024;
    let dpr = Math.min(window.devicePixelRatio || 1, width >= 1024 ? 2 : 1.25);

    let lastSlotCy = -9999;
    let layout = buildBlockchainLayout(width, height, readMobileHeroSlot(width, height));
    let globeMetrics = getMatchingGlobeMetrics(width, height);
    const sphere = buildFibonacciBlockSphere(SPHERE_BLOCK_COUNT);
    const pulses: ChainPulse[] = [];

    const updateScrollTarget = () => {
      const startY = width >= 1024 ? 60 : 260;
      targetScrollRef.current = Math.max(0, Math.min(1, (window.scrollY - startY) / 300));
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      allowBlockchainShadows = width >= 1024;
      dpr = Math.min(window.devicePixelRatio || 1, width >= 1024 ? 2 : 1.25);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const slot = readMobileHeroSlot(width, height);
      lastSlotCy = slot ? slot.cy : -9999;
      layout = buildBlockchainLayout(width, height, slot);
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
      if (layout.links.length === 0) return;
      const idx = Math.floor(Math.random() * layout.links.length);
      const link = layout.links[idx];
      pulses.push({
        linkIdx: idx,
        t: 0,
        speed: link.kind === "spine" ? 0.95 : 0.72,
        color: link.kind === "validator" ? "#134371" : "#DB0D75",
      });
      if (pulses.length > 18) {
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

      if (activeRef.current && !reducedMotion) {
        activeAgeRef.current += dt;
      }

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
      const flatOnlyAlpha = Math.max(0, 1 - sm * 2.4);
      const flatLinkFade = Math.max(0, 1 - sm * 1.4);
      // Cubes assemble (~1.85s), hold ~2.5s (1.85s -> 4.35s), then morph smoothly into 3D Shield Blocks
      const heroShieldT = reducedMotion
        ? 1
        : easeInOutCubic(Math.max(0, Math.min(1, (activeAgeRef.current - 4.35) / 1.0)));
      const effectiveShieldT = Math.max(heroShieldT, Math.min(1, sm * 2.2));

      const isDesktop = width >= 1024;
      const slot = isDesktop ? null : readMobileHeroSlot(width, height);
      if (!isDesktop && slot && Math.abs(slot.cy - lastSlotCy) > 1.5) {
        lastSlotCy = slot.cy;
        layout = buildBlockchainLayout(width, height, slot);
      }
      const globalFade = isDesktop ? 1 : slot ? 0.22 + slot.visibleRatio * 0.78 : 0.24;
      const timeSec = now * 0.001;
      const { blocks, links, originX, originY, particles } = layout;

      // Project 3D Fibonacci Blockchain Sphere vertices
      const rotY = reducedMotion ? 0.4 : timeSec * 0.24;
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

      // Scroll Blockchain Globe subtle translucent sphere backdrop + crisp orbit rim
      if (sm > 0.01) {
        const sphereFade = sm * Math.min(1, p * 1.2) * (isDesktop ? 1 : 0.52);
        ctx.save();
        const bgGrad = ctx.createRadialGradient(
          globeMetrics.cx - globeMetrics.radius * 0.22,
          globeMetrics.cy - globeMetrics.radius * 0.22,
          globeMetrics.radius * 0.08,
          globeMetrics.cx,
          globeMetrics.cy,
          globeMetrics.radius
        );
        bgGrad.addColorStop(0, `rgba(235, 243, 250, ${0.28 * sphereFade})`);
        bgGrad.addColorStop(0.68, `rgba(200, 216, 230, ${0.24 * sphereFade})`);
        bgGrad.addColorStop(1, `rgba(19, 67, 113, ${0.14 * sphereFade})`);

        ctx.beginPath();
        ctx.arc(globeMetrics.cx, globeMetrics.cy, globeMetrics.radius, 0, Math.PI * 2);
        ctx.fillStyle = bgGrad;
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = `rgba(19, 67, 113, ${0.20 * sphereFade})`;
        ctx.stroke();
        ctx.restore();
      }

      // Stage 2: Central GENESIS block formation (p: 0.16 -> 0.42)
      const genesisFormT = Math.max(0, Math.min(1, (p - 0.16) / 0.26));
      const liveAlpha = Math.max(0, Math.min(1, (p - 0.72) / 0.28));

      // Compute each of the 14 hero blocks' animated position (flat -> lerped to sphere vertex)
      const poses = blocks.map((b, idx) => {
        const bob =
          reducedMotion ? 0 : Math.sin(timeSec * 1.9 + b.bobPhase) * 2.5 * liveAlpha * (1 - sm);
        let fx: number;
        let fy: number;
        let fScale: number;
        let fAlpha: number;

        if (b.isGenesis) {
          fx = originX;
          fy = originY + bob;
          fScale = genesisFormT > 0 ? easeOutBack(genesisFormT) : 0;
          fAlpha = genesisFormT;
        } else {
          const startP = 0.34 + b.spawnDelay * 0.7;
          const rawT = Math.max(0, Math.min(1, (p - startP) / 0.34));
          const moveT = easeInOutCubic(rawT);
          fx = originX + (b.x - originX) * moveT;
          fy = originY + (b.y - originY) * moveT + bob;
          fScale = rawT > 0 ? easeOutBack(Math.min(1, rawT * 1.15)) : 0;
          fAlpha = Math.min(1, rawT * 1.45);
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

      // Stage 2 Transformation Pulse Ring when globe condenses into GENESIS cube
      if (genesisFormT > 0.05 && p < 0.72 && flatLinkFade > 0.05) {
        const ringT = Math.max(0, Math.min(1, (p - 0.18) / 0.52));
        const ringR = 18 + ringT * 145;
        const ringA = (1 - ringT) * 0.45 * globalFade * flatLinkFade;
        ctx.save();
        ctx.beginPath();
        ctx.arc(originX, originY, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(219, 13, 117, ${ringA})`;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(originX, originY, ringR * 0.65, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(19, 67, 113, ${ringA * 0.9})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }

      // Subtle isometric diamond guide rail (fades out cleanly on scroll)
      if (liveAlpha > 0.02 && flatOnlyAlpha > 0.02) {
        const a = poses[0];
        const b = poses[4];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const padX = dx * 0.14;
        const padY = dy * 0.14;
        ctx.save();
        ctx.globalAlpha = liveAlpha * globalFade * 0.24 * flatOnlyAlpha;
        ctx.strokeStyle = "#134371";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(a.x - padX, a.y - padY);
        ctx.lineTo(b.x + padX, b.y + padY);
        ctx.stroke();
        ctx.restore();
      }

      // Draw flat diagonal connecting links (fade out smoothly on scroll)
      if (flatLinkFade > 0.01) {
        for (let i = 0; i < links.length; i++) {
          const link = links[i];
          const a = poses[link.from];
          const b = poses[link.to];
          const linkAlpha = Math.min(a.alpha, b.alpha) * globalFade * flatLinkFade;
          if (linkAlpha <= 0.02) continue;

          ctx.save();
          ctx.globalAlpha = linkAlpha;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);

          if (link.kind === "spine") {
            ctx.strokeStyle = "#DB0D75";
            ctx.lineWidth = 3;
            ctx.lineCap = "round";
          } else if (link.kind === "pending") {
            ctx.strokeStyle = "#DB0D75";
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.lineDashOffset = -(timeSec * 22);
          } else if (link.kind === "validator") {
            ctx.strokeStyle = "rgba(19, 67, 113, 0.55)";
            ctx.lineWidth = 2.2;
            ctx.lineCap = "round";
          } else {
            ctx.strokeStyle = "rgba(19, 67, 113, 0.42)";
            ctx.lineWidth = 1.3;
            ctx.setLineDash([3, 4]);
            ctx.lineDashOffset = -(timeSec * 16);
          }
          ctx.stroke();

          if (link.kind === "validator" && !reducedMotion && liveAlpha > 0.2) {
            const gt = (timeSec * 0.45 + i * 0.28) % 1;
            const gx = a.x + (b.x - a.x) * gt;
            const gy = a.y + (b.y - a.y) * gt;
            ctx.beginPath();
            ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
            ctx.fillStyle = "#FFFFFF";
            ctx.globalAlpha = linkAlpha * 0.85 * liveAlpha;
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // Draw 3D geodesic blockchain-globe links + traveling consensus pulses on scroll
      if (sm > 0.01 && projected.length > 0) {
        const sphereLinkFade = sm * Math.min(1, p * 1.2) * (isDesktop ? 1 : 0.45);
        ctx.save();
        for (let i = 0; i < sphere.links.length; i++) {
          const sl = sphere.links[i];
          const a = projected[sl.from];
          const b = projected[sl.to];
          const depthFactor = (a.depthNorm + b.depthNorm) * 0.5;
          const lAlpha = sphereLinkFade * (0.14 + depthFactor * 0.34);
          if (lAlpha <= 0.015) continue;

          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = sl.isFuchsia
            ? `rgba(219, 13, 117, ${lAlpha})`
            : `rgba(19, 67, 113, ${lAlpha})`;
          ctx.lineWidth = sl.isFuchsia ? 1.7 : 1.2;
          ctx.stroke();
        }
        ctx.restore();

        for (let i = 0; i < sphere.nodes.length; i++) {
          const floor = sphere.nodes[i].isFuchsia ? 0.24 : 0.14;
          sphere.nodes[i].activation = Math.max(floor, sphere.nodes[i].activation - dt * 0.75);
        }

        for (let i = 0; i < sphere.pulses.length; i++) {
          const sp = sphere.pulses[i];
          if (!reducedMotion) {
            sp.t += dt * sp.speed;
            if (sp.t >= 1) {
              const finished = sphere.links[sp.linkIdx];
              if (finished && sphere.nodes[finished.to]) {
                sphere.nodes[finished.to].activation = 1;
              }
              sp.t = 0;
              sp.linkIdx = (sp.linkIdx + 2) % sphere.links.length;
            }
          }
          const sl = sphere.links[sp.linkIdx];
          if (!sl) continue;
          const a = projected[sl.from];
          const b = projected[sl.to];
          const px = a.x + (b.x - a.x) * sp.t;
          const py = a.y + (b.y - a.y) * sp.t;
          const depthFactor = a.depthNorm + (b.depthNorm - a.depthNorm) * sp.t;
          const pAlpha = sphereLinkFade * (0.24 + depthFactor * 0.62);

          ctx.save();
          ctx.globalAlpha = pAlpha;
          ctx.beginPath();
          ctx.arc(px, py, 2.3 + depthFactor * 1.4, 0, Math.PI * 2);
          ctx.fillStyle = sp.isFuchsia ? "#DB0D75" : "#134371";
          ctx.fill();
          ctx.beginPath();
          ctx.arc(px, py, 1.1, 0, Math.PI * 2);
          ctx.fillStyle = "#FFFFFF";
          ctx.fill();
          ctx.restore();
        }
      }

      // Stage 4: Live flat verification pulses (fade out cleanly on scroll)
      if (liveAlpha > 0.2 && flatLinkFade > 0.05 && !reducedMotion) {
        spawnAccum += dt;
        if (spawnAccum > 0.24) {
          spawnAccum = 0;
          spawnPulse();
        }

        for (let i = 0; i < blocks.length; i++) {
          const floor = blocks[i].isGenesis ? 0.55 : 0.16;
          blocks[i].activation = Math.max(floor, blocks[i].activation - dt * 0.85);
        }

        for (let i = pulses.length - 1; i >= 0; i--) {
          const pulse = pulses[i];
          pulse.t += dt * pulse.speed;
          if (pulse.t >= 1) {
            const lk = links[pulse.linkIdx];
            if (lk && blocks[lk.to]) {
              blocks[lk.to].activation = 1;
            }
            pulses.splice(i, 1);
            continue;
          }

          const lk = links[pulse.linkIdx];
          if (!lk) continue;
          const a = poses[lk.from];
          const b = poses[lk.to];
          const px = a.x + (b.x - a.x) * pulse.t;
          const py = a.y + (b.y - a.y) * pulse.t;

          ctx.save();
          ctx.globalAlpha = liveAlpha * globalFade * flatLinkFade;
          ctx.beginPath();
          ctx.arc(px, py, 6, 0, Math.PI * 2);
          ctx.fillStyle =
            pulse.color === "#DB0D75"
              ? "rgba(219, 13, 117, 0.25)"
              : "rgba(19, 67, 113, 0.22)";
          ctx.fill();

          ctx.beginPath();
          ctx.arc(px, py, 3, 0, Math.PI * 2);
          ctx.fillStyle = pulse.color;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(px, py, 1.3, 0, Math.PI * 2);
          ctx.fillStyle = "#FFFFFF";
          ctx.fill();
          ctx.restore();
        }
      }

      // Draw all blocks sorted back-to-front by Z (when on sphere) or Y (when flat)
      type DrawItem = {
        sortKey: number;
        render: () => void;
      };
      const items: DrawItem[] = [];

      // 1) Existing 14 hero blocks morphing into mini 3D isometric cubes on the sphere
      for (let idx = 0; idx < blocks.length; idx++) {
        const b = blocks[idx];
        const pose = poses[idx];
        if (pose.alpha <= 0.02 || pose.scale <= 0.05) continue;

        const sp = projected[idx];
        const sortKey = sm > 0.25 && sp ? sp.z * 1000 : pose.y;

        items.push({
          sortKey,
          render: () => {
            const targetDepth = sp ? sp.depthNorm : 0.7;
            const sphereScaleFactor = 0.62 + 0.44 * targetDepth;
            const miniRx = (b.kind === "main" || b.isGenesis ? 16.5 : 14) * sphereScaleFactor;
            const miniRy = miniRx * 0.58;
            const miniH = miniRx * 1.28;

            const flatRx = b.rx * pose.scale;
            const flatRy = b.ry * pose.scale;
            const flatH = b.h * pose.scale;

            const rx = flatRx + (miniRx - flatRx) * sm;
            const ry = flatRy + (miniRy - flatRy) * sm;
            const bh = flatH + (miniH - flatH) * sm;

            const sphereAlpha = isDesktop
              ? 0.22 + targetDepth * 0.56
              : (0.22 + targetDepth * 0.56) * 0.45;
            const baseFlatAlpha = pose.alpha * globalFade;
            const alpha = baseFlatAlpha + (sphereAlpha * pose.alpha - baseFlatAlpha) * sm;
            const act = sp ? Math.max(b.activation * (1 - sm), sp.depthNorm * sm * 0.45) : b.activation;

            if (b.kind === "main" || b.kind === "validator") {
              const palette = b.kind === "main" ? FUCHSIA_PALETTE : NAVY_PALETTE;
              const shieldSize = rx * (b.kind === "main" ? 1.12 : 1.16);
              if (effectiveShieldT < 0.99) {
                const shrink = 1 - effectiveShieldT * 0.16;
                drawIsoCube(
                  ctx,
                  pose.x,
                  pose.y,
                  rx * shrink,
                  ry * shrink,
                  bh * shrink,
                  palette,
                  alpha * (1 - effectiveShieldT),
                  act
                );
              }
              if (effectiveShieldT > 0.01) {
                draw3DShieldBlock(
                  ctx,
                  pose.x,
                  pose.y,
                  shieldSize * (0.82 + 0.18 * easeOutBack(effectiveShieldT)),
                  palette,
                  alpha * effectiveShieldT,
                  Math.max(act, Math.sin(effectiveShieldT * Math.PI) * 0.7)
                );
              }
            } else if (b.kind === "pending") {
              if (sm < 0.5) {
                drawDashedIsoCube(
                  ctx,
                  pose.x,
                  pose.y,
                  rx,
                  ry,
                  bh,
                  alpha * 0.9 * (1 - sm * 1.6),
                  timeSec * 14
                );
              }
              if (sm > 0.25) {
                draw3DShieldBlock(
                  ctx,
                  pose.x,
                  pose.y,
                  miniRx * 1.1,
                  NAVY_PALETTE,
                  alpha * Math.min(1, (sm - 0.25) / 0.75),
                  act
                );
              }
            } else if (b.kind === "platform") {
              if (flatOnlyAlpha > 0.02) {
                drawIsoPlatform(
                  ctx,
                  pose.x,
                  pose.y,
                  flatRx * (1 - sm * 0.45),
                  flatRy * (1 - sm * 0.45),
                  baseFlatAlpha * flatOnlyAlpha,
                  b.activation,
                  flatOnlyAlpha
                );
              }
              if (sm > 0.2) {
                const platCubePalette = b.id === "org-api" ? FUCHSIA_PALETTE : NAVY_PALETTE;
                draw3DShieldBlock(
                  ctx,
                  pose.x,
                  pose.y,
                  miniRx * 1.12,
                  platCubePalette,
                  alpha * Math.min(1, (sm - 0.2) / 0.8),
                  act
                );
              }
            }
          },
        });
      }

      // 2) Replicated 58 extra mini 3D Shield Blocks on the sphere (indices 14..71)
      if (sm > 0.01 && projected.length > 0) {
        const extraFade = sm * Math.min(1, p * 1.2);
        for (let i = blocks.length; i < sphere.nodes.length; i++) {
          const sn = sphere.nodes[i];
          const sp = projected[i];
          items.push({
            sortKey: sp.z * 1000,
            render: () => {
              const sFactor = (0.62 + 0.44 * sp.depthNorm) * Math.min(1, sm * 1.15);
              const rx = (sn.isFuchsia ? 15.5 : 13.5) * sFactor;
              const alpha =
                extraFade *
                (isDesktop ? 0.22 + sp.depthNorm * 0.56 : (0.22 + sp.depthNorm * 0.56) * 0.45);
              if (alpha <= 0.02) return;
              draw3DShieldBlock(
                ctx,
                sp.x,
                sp.y,
                rx * 1.08,
                sn.isFuchsia ? FUCHSIA_PALETTE : NAVY_PALETTE,
                alpha,
                sn.activation * sp.depthNorm
              );
            },
          });
        }
      }

      items.sort((u, v) => u.sortKey - v.sortKey);
      for (const item of items) {
        item.render();
      }

      // Rising holographic particles (fade out cleanly on scroll)
      if (liveAlpha > 0.15 && flatOnlyAlpha > 0.02) {
        for (let i = 0; i < particles.length; i++) {
          const pt = particles[i];
          if (!reducedMotion) {
            pt.progress = (pt.progress + dt * pt.speed) % 1;
          }
          const b = blocks[pt.blockIdx];
          const pose = poses[pt.blockIdx];
          if (!b || !pose || pose.alpha <= 0.2) continue;

          const lift = b.kind === "platform" ? 56 : 44;
          const px = pose.x + pt.ox * b.rx * 0.9;
          const py = pose.y - b.h * 0.7 - pt.progress * lift;
          const fade = Math.sin(pt.progress * Math.PI) * liveAlpha * globalFade * flatOnlyAlpha;

          ctx.save();
          ctx.globalAlpha = fade * 0.9;
          ctx.beginPath();
          ctx.arc(px, py, pt.size, 0, Math.PI * 2);
          ctx.fillStyle = pt.isAccent ? "#DB0D75" : "#FFFFFF";
          ctx.fill();
          ctx.restore();
        }
      }

      // Compact label pills underneath main blocks & platforms (desktop full, mobile resized cleanly)
      if (liveAlpha > 0.08 && flatOnlyAlpha > 0.02) {
        const labelScale = isDesktop ? 1 : 0.72;
        for (let i = 0; i < blocks.length; i++) {
          const b = blocks[i];
          if (!b.label) continue;
          const pose = poses[i];
          const pillY =
            b.kind === "platform"
              ? pose.y + b.ry * 1.65 + 14 * labelScale
              : pose.y + b.h * 0.5 + b.ry + 12 * labelScale;
          drawLabelPill(
            ctx,
            pose.x,
            pillY,
            b.label,
            b.sublabel,
            Boolean(b.isGenesis),
            liveAlpha * pose.alpha * globalFade * flatOnlyAlpha,
            labelScale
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
