import { useEffect, useRef } from "react";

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

  if (activation > 0.25) {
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

  // Inner translucent white cube facet (recreating SVG opacity="0.12" inner cube)
  const s = 0.62;
  const irx = rx * s;
  const iry = ry * s;
  const iTopY = topY + h * 0.14;
  const iBotY = botY - h * 0.14;
  ctx.fillStyle = `rgba(255, 255, 255, ${0.14 + activation * 0.16})`;

  // Inner top
  ctx.beginPath();
  ctx.moveTo(cx, iTopY - iry);
  ctx.lineTo(cx + irx, iTopY);
  ctx.lineTo(cx, iTopY + iry);
  ctx.lineTo(cx - irx, iTopY);
  ctx.closePath();
  ctx.fill();

  // Inner left
  ctx.beginPath();
  ctx.moveTo(cx - irx, iTopY);
  ctx.lineTo(cx, iTopY + iry);
  ctx.lineTo(cx, iBotY + iry);
  ctx.lineTo(cx - irx, iBotY);
  ctx.closePath();
  ctx.fill();

  // Inner right
  ctx.beginPath();
  ctx.moveTo(cx, iTopY + iry);
  ctx.lineTo(cx + irx, iTopY);
  ctx.lineTo(cx + irx, iBotY);
  ctx.lineTo(cx, iBotY + iry);
  ctx.closePath();
  ctx.fill();

  // Specular top-edge & front spine highlights
  ctx.strokeStyle = palette.edgeHighlight;
  ctx.lineWidth = 1.25;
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
  ctx.lineWidth = 0.85;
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

  // Translucent fill faces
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

  // Animated dashed wireframe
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
 * Draws the 3-tier stacked isometric dApp/platform node (slate bottom, fuchsia middle,
 * deep-blue top with white link glyph) plus an upward holographic light beam.
 */
function drawIsoPlatform(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  alpha: number,
  activation: number
) {
  const tierH = 6.5 * (rx / 32);
  const gap = 8.5 * (rx / 32);

  ctx.save();
  ctx.globalAlpha = alpha;

  // Upward vertical light beam gradient
  const beamH = rx * 1.9;
  const beamGrad = ctx.createLinearGradient(cx, cy - gap * 2, cx, cy - gap * 2 - beamH);
  beamGrad.addColorStop(0, `rgba(219, 13, 117, ${0.22 + activation * 0.14})`);
  beamGrad.addColorStop(0.55, "rgba(19, 67, 113, 0.08)");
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

  const drawTier = (offsetY: number, topFill: string, leftFill: string, rightFill: string) => {
    const ty = cy + offsetY;
    const by = ty + tierH;

    // Left bevel
    ctx.fillStyle = leftFill;
    ctx.beginPath();
    ctx.moveTo(cx - rx, ty);
    ctx.lineTo(cx, ty + ry);
    ctx.lineTo(cx, by + ry);
    ctx.lineTo(cx - rx, by);
    ctx.closePath();
    ctx.fill();

    // Right bevel
    ctx.fillStyle = rightFill;
    ctx.beginPath();
    ctx.moveTo(cx, ty + ry);
    ctx.lineTo(cx + rx, ty);
    ctx.lineTo(cx + rx, by);
    ctx.lineTo(cx, by + ry);
    ctx.closePath();
    ctx.fill();

    // Top diamond
    ctx.fillStyle = topFill;
    ctx.beginPath();
    ctx.moveTo(cx, ty - ry);
    ctx.lineTo(cx + rx, ty);
    ctx.lineTo(cx, ty + ry);
    ctx.lineTo(cx - rx, ty);
    ctx.closePath();
    ctx.fill();
  };

  // Bottom tier: Slate
  drawTier(gap * 0.65, "#9CB0C4", "#546E8A", "#7A93AC");
  // Middle tier: Fuchsia Pink
  drawTier(-gap * 0.35, "#EC2B8B", "#9D0954", "#DB0D75");
  // Top tier: Deep Blue
  drawTier(-gap * 1.35, "#285685", "#0D2F52", "#134371");

  // White chain-link glyph on top face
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
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = "800 9.5px Inter, system-ui, sans-serif";
  const textW = ctx.measureText(label).width;
  const subW = sublabel ? Math.max(ctx.measureText(sublabel).width * 0.85, 0) : 0;
  const pillW = Math.max(textW, subW) + 14;
  const pillH = sublabel ? 25 : 16;

  // Soft white backing pill for crisp legibility over ice-blue grid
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
  ctx.fillText(label, x, sublabel ? y - 4 : y + 0.5);

  if (sublabel) {
    ctx.font = "600 7.5px Inter, system-ui, sans-serif";
    ctx.fillStyle = accent ? "#FFD6EA" : "#546E8A";
    ctx.fillText(sublabel, x, y + 6.5);
  }
  ctx.restore();
}

function buildBlockchainLayout(w: number, h: number): {
  blocks: ChainBlock[];
  links: ChainLink[];
  originX: number;
  originY: number;
  particles: RisingParticle[];
} {
  const isDesktop = w >= 1024;
  // Right half-screen center matching the Home page 3D Globe position
  const originX = isDesktop ? w * 0.74 : w * 0.58;
  const originY = h * 0.51;

  // Responsive scale factor tuned to keep the full isometric chain inside x: 54%–96%, y: 14%–86%
  const availW = isDesktop ? w * 0.41 : w * 0.76;
  const availH = h * 0.70;
  const scale = Math.max(0.54, Math.min(1.02, Math.min(availW / 565, availH / 540)));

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

  // Main Spine: indices 0..4 = 5 fuchsia 3D cubes, index 5 = dashed pending block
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

  // Main spine links (0->1->2->3->4) + pending link (4->5)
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

  // Floating Isometric Platform 1 — ORG API (upper-left of the right half, clear of val-up-0 and DOC HASH)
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

  // Floating Isometric Platform 2 — QR VERIFY (lower-right of the right half, clear of val-dn-2 and ARBITRUM/NEXT)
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

  // Dashed isometric bridges connecting platforms & validator chains to the main spine
  links.push({ from: plat1Idx, to: 1, kind: "bridge" }); // ORG API -> MERKLE
  links.push({ from: plat2Idx, to: 3, kind: "bridge" }); // QR VERIFY -> ML-DSA
  links.push({ from: upperStart + 1, to: 2, kind: "bridge" }); // Upper Validator -> GENESIS
  links.push({ from: lowerStart + 1, to: 2, kind: "bridge" }); // Lower Validator -> GENESIS

  // Pre-seed rising holographic particles for main blocks and platforms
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
 * 4-Stage Isometric Blockchain Visual Narrative on the right half-screen:
 * 1) Globe shrinks down toward the right-half center (synchronized with NeuralBackground)
 * 2) Transforms into the central 3D Isometric Fuchsia "GENESIS" Block
 * 3) Replicates outward along the diagonal isometric axis into:
 *    - 5 Main Fuchsia blocks (DOC HASH -> MERKLE -> GENESIS -> ML-DSA -> ARBITRUM) + pending dashed block
 *    - Upper & lower Deep-Blue validator side-chains
 *    - 2 stacked 3-tier dApp platforms (ORG API & QR VERIFY) with light beams & rising particles
 * 4) Continuously animates diagonal verification pulses & floating glints across all chains.
 */
export function GlobeToBlockchainMorph({ active }: GlobeToBlockchainMorphProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRef = useRef(active);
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

    let layout = buildBlockchainLayout(width, height);
    const pulses: ChainPulse[] = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      layout = buildBlockchainLayout(width, height);
    };

    resize();
    window.addEventListener("resize", resize);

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
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const target = activeRef.current ? 1 : 0;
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
      const globalFade = isDesktop ? 1 : 0.22;
      const timeSec = now * 0.001;
      const { blocks, links, originX, originY, particles } = layout;

      // Stage 2: Central GENESIS block formation (p: 0.16 -> 0.42)
      const genesisFormT = Math.max(0, Math.min(1, (p - 0.16) / 0.26));
      const liveAlpha = Math.max(0, Math.min(1, (p - 0.72) / 0.28));

      // Compute each block's animated position, scale, and alpha
      const poses = blocks.map((b) => {
        const bob = reducedMotion ? 0 : Math.sin(timeSec * 1.9 + b.bobPhase) * 2.5 * liveAlpha;
        if (b.isGenesis) {
          return {
            x: originX,
            y: originY + bob,
            scale: genesisFormT > 0 ? easeOutBack(genesisFormT) : 0,
            alpha: genesisFormT,
          };
        }
        const startP = 0.34 + b.spawnDelay * 0.7;
        const rawT = Math.max(0, Math.min(1, (p - startP) / 0.34));
        const moveT = easeInOutCubic(rawT);
        const popScale = rawT > 0 ? easeOutBack(Math.min(1, rawT * 1.15)) : 0;
        return {
          x: originX + (b.x - originX) * moveT,
          y: originY + (b.y - originY) * moveT + bob,
          scale: popScale,
          alpha: Math.min(1, rawT * 1.45),
        };
      });

      // Stage 2 Transformation Pulse Ring when globe condenses into GENESIS cube
      if (genesisFormT > 0.05 && p < 0.72) {
        const ringT = Math.max(0, Math.min(1, (p - 0.18) / 0.52));
        const ringR = 18 + ringT * 145;
        const ringA = (1 - ringT) * 0.45 * globalFade;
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

      // Subtle isometric diamond guide rail bounding the chain (reminiscent of reference linepath polygon)
      if (liveAlpha > 0.02) {
        const a = poses[0];
        const b = poses[4];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const padX = dx * 0.14;
        const padY = dy * 0.14;
        ctx.save();
        ctx.globalAlpha = liveAlpha * globalFade * 0.24;
        ctx.strokeStyle = "#134371";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(a.x - padX, a.y - padY);
        ctx.lineTo(b.x + padX, b.y + padY);
        ctx.stroke();
        ctx.restore();
      }

      // Draw diagonal connecting links (main fuchsia spine, validator side-chains, dashed bridges)
      for (let i = 0; i < links.length; i++) {
        const link = links[i];
        const a = poses[link.from];
        const b = poses[link.to];
        const linkAlpha = Math.min(a.alpha, b.alpha) * globalFade;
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

        // Sliding white specular glint on validator links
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

      // Stage 4: Live verification data pulses across links
      if (liveAlpha > 0.2 && !reducedMotion) {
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
          ctx.globalAlpha = liveAlpha * globalFade;
          ctx.beginPath();
          ctx.arc(px, py, 6, 0, Math.PI * 2);
          ctx.fillStyle = pulse.color === "#DB0D75"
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

      // Draw blocks sorted back-to-front by Y so isometric overlaps look naturally 3D
      const drawOrder = blocks.map((b, idx) => ({ b, idx })).sort((u, v) => poses[u.idx].y - poses[v.idx].y);

      for (const { b, idx } of drawOrder) {
        const pose = poses[idx];
        const alpha = pose.alpha * globalFade;
        if (alpha <= 0.02 || pose.scale <= 0.05) continue;

        const rx = b.rx * pose.scale;
        const ry = b.ry * pose.scale;
        const bh = b.h * pose.scale;

        if (b.kind === "main") {
          drawIsoCube(ctx, pose.x, pose.y, rx, ry, bh, FUCHSIA_PALETTE, alpha, b.activation);
        } else if (b.kind === "validator") {
          drawIsoCube(ctx, pose.x, pose.y, rx, ry, bh, NAVY_PALETTE, alpha, b.activation);
        } else if (b.kind === "pending") {
          drawDashedIsoCube(ctx, pose.x, pose.y, rx, ry, bh, alpha * 0.9, timeSec * 14);
        } else if (b.kind === "platform") {
          drawIsoPlatform(ctx, pose.x, pose.y, rx, ry, alpha, b.activation);
        }
      }

      // Rising holographic particles above main chain blocks & platforms
      if (liveAlpha > 0.15) {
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
          const fade = Math.sin(pt.progress * Math.PI) * liveAlpha * globalFade;

          ctx.save();
          ctx.globalAlpha = fade * 0.9;
          ctx.beginPath();
          ctx.arc(px, py, pt.size, 0, Math.PI * 2);
          ctx.fillStyle = pt.isAccent ? "#DB0D75" : "#FFFFFF";
          ctx.fill();
          ctx.restore();
        }
      }

      // Desktop-only compact label pills underneath main blocks & platforms
      if (isDesktop && liveAlpha > 0.08) {
        for (let i = 0; i < blocks.length; i++) {
          const b = blocks[i];
          if (!b.label) continue;
          const pose = poses[i];
          const pillY =
            b.kind === "platform"
              ? pose.y + b.ry * 1.65 + 16
              : pose.y + b.h * 0.5 + b.ry + 14;
          drawLabelPill(
            ctx,
            pose.x,
            pillY,
            b.label,
            b.sublabel,
            Boolean(b.isGenesis),
            liveAlpha * pose.alpha
          );
        }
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
