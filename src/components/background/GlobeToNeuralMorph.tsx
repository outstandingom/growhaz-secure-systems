import { useEffect, useRef } from "react";

interface GlobeToNeuralMorphProps {
  active: boolean;
}

interface NeuronNode {
  layer: number;
  index: number;
  x: number;
  y: number;
  activation: number;
  baseRadius: number;
}

interface Edge {
  from: number;
  to: number;
  weight: number;
}

interface MorphParticle {
  // Sphere origin coordinates (normalized around globe center)
  sx: number;
  sy: number;
  // Explosion velocity offset
  vx: number;
  vy: number;
  // Target neural coordinates
  tx: number;
  ty: number;
  // Current rendered position
  x: number;
  y: number;
  size: number;
  color: string;
  isCoreNode: boolean;
  nodeIndex: number;
  phaseOffset: number;
}

interface SignalPulse {
  edgeIndex: number;
  t: number; // 0 -> 1 along edge
  speed: number;
  isHot: boolean;
}

const LAYER_COUNTS = [4, 6, 6, 5, 3];

/**
 * Computes the approximate visual center and radius of the right-side
 * amCharts 5 3D World Globe so particles erupt from the exact globe position.
 */
function getGlobeOrigin(w: number, h: number) {
  const isLg = w >= 1024;
  const isSm = w >= 640;
  const size = isLg ? 820 : isSm ? 680 : 520;
  const rightOffset = isLg ? -40 : isSm ? -80 : -96;
  const cx = w - rightOffset - size / 2;
  const cy = h * 0.5;
  const radius = size * 0.36;
  return { cx, cy, radius };
}

function buildNetwork(w: number, h: number): { nodes: NeuronNode[]; edges: Edge[] } {
  const nodes: NeuronNode[] = [];
  const edges: Edge[] = [];

  const padX = Math.max(w * 0.08, 48);
  const usableW = Math.max(w - padX * 2, 240);
  const topY = Math.max(h * 0.14, 96);
  const bottomY = h * 0.86;
  const usableH = Math.max(bottomY - topY, 260);

  const layerStartIndices: number[] = [];

  LAYER_COUNTS.forEach((count, layerIdx) => {
    layerStartIndices.push(nodes.length);
    const x = padX + (usableW * layerIdx) / (LAYER_COUNTS.length - 1);
    const stepY = usableH / (count + 1);

    for (let i = 0; i < count; i++) {
      // Gentle wave offset so the network feels organic and architectural
      const y = topY + stepY * (i + 1) + Math.sin(layerIdx * 1.1 + i) * 6;
      nodes.push({
        layer: layerIdx,
        index: i,
        x,
        y,
        activation: 0.15,
        baseRadius: layerIdx === 0 || layerIdx === LAYER_COUNTS.length - 1 ? 6.5 : 5.5,
      });
    }
  });

  // Connect adjacent layers with deterministic weighted edges
  for (let l = 0; l < LAYER_COUNTS.length - 1; l++) {
    const startA = layerStartIndices[l];
    const countA = LAYER_COUNTS[l];
    const startB = layerStartIndices[l + 1];
    const countB = LAYER_COUNTS[l + 1];

    for (let i = 0; i < countA; i++) {
      for (let j = 0; j < countB; j++) {
        // Keep ~68% of connections so the mesh stays crisp & readable on light mode
        const hash = Math.sin((l + 1) * 31.7 + i * 17.3 + j * 11.9);
        if (hash > -0.35 || i === j) {
          edges.push({
            from: startA + i,
            to: startB + j,
            weight: 0.35 + ((hash + 1) * 0.5) * 0.65,
          });
        }
      }
    }
  }

  return { nodes, edges };
}

function createParticles(
  w: number,
  h: number,
  nodes: NeuronNode[],
  edges: Edge[]
): MorphParticle[] {
  const { cx, cy, radius } = getGlobeOrigin(w, h);
  const particles: MorphParticle[] = [];
  const palette = ["#134371", "#DB0D75", "#2B4563", "#546E8A"];

  const makeSpherePoint = (idx: number, total: number) => {
    // Fibonacci disk distribution over the visible orthographic hemisphere
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const r = radius * Math.sqrt((idx + 0.5) / total);
    const theta = idx * goldenAngle;
    return {
      sx: cx + Math.cos(theta) * r,
      sy: cy + Math.sin(theta) * r,
      vx: Math.cos(theta) * (70 + (idx % 7) * 26),
      vy: Math.sin(theta) * (70 + (idx % 5) * 26),
    };
  };

  // 1. Core neuron particles (4 particles converge per neuron node)
  const coreTotal = nodes.length * 4;
  let counter = 0;
  nodes.forEach((node, nodeIdx) => {
    for (let k = 0; k < 4; k++) {
      const sp = makeSpherePoint(counter, coreTotal + 120);
      particles.push({
        ...sp,
        tx: node.x,
        ty: node.y,
        x: sp.sx,
        y: sp.sy,
        size: k === 0 ? 3.2 : 2.1,
        color: k === 0 ? "#DB0D75" : "#134371",
        isCoreNode: true,
        nodeIndex: nodeIdx,
        phaseOffset: (counter % 15) * 0.014,
      });
      counter++;
    }
  });

  // 2. Synaptic / edge-forming particles that settle along connections
  const ambientCount = 120;
  for (let i = 0; i < ambientCount; i++) {
    const sp = makeSpherePoint(counter, coreTotal + ambientCount);
    const edge = edges[i % Math.max(edges.length, 1)];
    const a = edge ? nodes[edge.from] : nodes[0];
    const b = edge ? nodes[edge.to] : nodes[0];
    const frac = 0.2 + ((i * 0.37) % 0.6);
    particles.push({
      ...sp,
      tx: a.x + (b.x - a.x) * frac,
      ty: a.y + (b.y - a.y) * frac,
      x: sp.sx,
      y: sp.sy,
      size: 1.4 + (i % 3) * 0.5,
      color: palette[i % palette.length],
      isCoreNode: false,
      nodeIndex: -1,
      phaseOffset: (i % 20) * 0.012,
    });
    counter++;
  }

  return particles;
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Fullscreen canvas that performs a 3-stage cinematic transition when entering `/automation`:
 * 1) Destructs the 3D World Globe into radiating particles from the globe's exact coordinates
 * 2) Morphs and assembles those particles into a structured multi-layer Neural Network
 * 3) Runs live forward-propagation pulses (Input -> Hidden -> Output) showing AI problem solving.
 * When leaving `/automation`, smoothly reverses the particles back into the globe.
 */
export function GlobeToNeuralMorph({ active }: GlobeToNeuralMorphProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRef = useRef(active);
  const progressRef = useRef(active ? 1 : 0); // 0 = globe, 1 = assembled neural network
  const hasActivatedRef = useRef(active);

  useEffect(() => {
    activeRef.current = active;
    if (active) {
      hasActivatedRef.current = true;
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

    let { nodes, edges } = buildNetwork(width, height);
    let particles = createParticles(width, height, nodes, edges);
    const pulses: SignalPulse[] = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const rebuilt = buildNetwork(width, height);
      nodes = rebuilt.nodes;
      edges = rebuilt.edges;
      particles = createParticles(width, height, nodes, edges);
    };

    resize();
    window.addEventListener("resize", resize);

    let rafId = 0;
    let lastTime = performance.now();
    let pulseSpawnTimer = 0;

    const spawnLayerPulse = () => {
      if (edges.length === 0) return;
      // Pick edges biased toward starting from input layer and cascading forward
      const edgeIdx = Math.floor(Math.random() * edges.length);
      pulses.push({
        edgeIndex: edgeIdx,
        t: 0,
        speed: 0.55 + Math.random() * 0.5,
        isHot: Math.random() > 0.35,
      });
      if (pulses.length > 34) {
        pulses.shift();
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const target = activeRef.current ? 1 : 0;
      const speed = activeRef.current ? 0.82 : 1.35; // ~1.2s forward build, ~0.75s reverse to globe

      if (reducedMotion) {
        progressRef.current = target;
      } else if (progressRef.current < target) {
        progressRef.current = Math.min(1, progressRef.current + dt * speed);
      } else if (progressRef.current > target) {
        progressRef.current = Math.max(0, progressRef.current - dt * speed);
      }

      const p = progressRef.current;
      ctx.clearRect(0, 0, width, height);

      // Nothing to draw when completely settled on globe
      if (p <= 0.002 && !activeRef.current) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      // 1. Draw neural network synaptic connections as assembly completes (p: 0.52 -> 1.0)
      const netAlpha = Math.max(0, Math.min(1, (p - 0.52) / 0.48));
      if (netAlpha > 0.01) {
        ctx.save();
        for (let i = 0; i < edges.length; i++) {
          const edge = edges[i];
          const a = nodes[edge.from];
          const b = nodes[edge.to];
          const isHigh = edge.weight > 0.72;

          ctx.beginPath();
          const midX = (a.x + b.x) * 0.5;
          ctx.moveTo(a.x, a.y);
          ctx.bezierCurveTo(midX, a.y, midX, b.y, b.x, b.y);
          ctx.strokeStyle = isHigh
            ? `rgba(219, 13, 117, ${0.14 * netAlpha})`
            : `rgba(19, 67, 113, ${0.11 * netAlpha})`;
          ctx.lineWidth = isHigh ? 1.25 : 0.9;
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2. Update & draw morphing particles (Globe -> Burst -> Neural Assembly)
      const timeSec = now * 0.001;
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        const localP = Math.max(0, Math.min(1, (p - pt.phaseOffset) / (1 - pt.phaseOffset)));

        if (localP < 0.35) {
          // Stage 1: Destruct / burst outward from globe sphere
          const burstT = easeOutCubic(localP / 0.35);
          pt.x = pt.sx + pt.vx * burstT;
          pt.y = pt.sy + pt.vy * burstT;
        } else {
          // Stage 2: Fly & snap into neural network structure
          const formT = easeInOutCubic((localP - 0.35) / 0.65);
          const burstX = pt.sx + pt.vx;
          const burstY = pt.sy + pt.vy;
          const wobble = (1 - formT) * Math.sin(timeSec * 3.5 + i) * 14;
          pt.x = burstX + (pt.tx - burstX) * formT + wobble;
          pt.y = burstY + (pt.ty - burstY) * formT + wobble * 0.6;
        }

        // Fade out raw particles once the crisp neuron nodes take over
        const particleAlpha = pt.isCoreNode
          ? (1 - netAlpha * 0.85) * Math.min(1, p * 4)
          : (0.45 - netAlpha * 0.25) * Math.min(1, p * 4);

        if (particleAlpha > 0.02) {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fillStyle = pt.color;
          ctx.globalAlpha = particleAlpha;
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // 3. Live forward-propagation pulses once network is formed
      if (netAlpha > 0.4 && !reducedMotion) {
        pulseSpawnTimer += dt;
        if (pulseSpawnTimer > 0.14) {
          pulseSpawnTimer = 0;
          spawnLayerPulse();
        }

        // Decay node activations gently
        for (let i = 0; i < nodes.length; i++) {
          nodes[i].activation = Math.max(0.15, nodes[i].activation - dt * 0.85);
        }

        for (let i = pulses.length - 1; i >= 0; i--) {
          const pulse = pulses[i];
          pulse.t += dt * pulse.speed;

          if (pulse.t >= 1) {
            const edge = edges[pulse.edgeIndex];
            if (edge && nodes[edge.to]) {
              nodes[edge.to].activation = 1;
            }
            pulses.splice(i, 1);
            continue;
          }

          const edge = edges[pulse.edgeIndex];
          if (!edge) continue;
          const a = nodes[edge.from];
          const b = nodes[edge.to];
          const midX = (a.x + b.x) * 0.5;
          const t = pulse.t;
          const inv = 1 - t;

          // Cubic bezier point
          const px =
            inv * inv * inv * a.x +
            3 * inv * inv * t * midX +
            3 * inv * t * t * midX +
            t * t * t * b.x;
          const py =
            inv * inv * inv * a.y +
            3 * inv * inv * t * a.y +
            3 * inv * t * t * b.y +
            t * t * t * b.y;

          ctx.beginPath();
          ctx.arc(px, py, pulse.isHot ? 3.2 : 2.4, 0, Math.PI * 2);
          ctx.fillStyle = pulse.isHot
            ? `rgba(219, 13, 117, ${0.82 * netAlpha})`
            : `rgba(19, 67, 113, ${0.65 * netAlpha})`;
          ctx.fill();
        }
      }

      // 4. Draw crisp Brain-Freeze-style neuron nodes
      if (netAlpha > 0.05) {
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          const r = n.baseRadius + n.activation * 2.2;

          // Soft activation halo
          if (n.activation > 0.25) {
            ctx.beginPath();
            ctx.arc(n.x, n.y, r + 6, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(219, 13, 117, ${(n.activation - 0.2) * 0.22 * netAlpha})`;
            ctx.fill();
          }

          // Pure white core + Deep Blue / Fuchsia stroke
          ctx.beginPath();
          ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${0.92 * netAlpha})`;
          ctx.fill();
          ctx.lineWidth = 1.8;
          ctx.strokeStyle =
            n.activation > 0.55
              ? `rgba(219, 13, 117, ${0.9 * netAlpha})`
              : `rgba(19, 67, 113, ${0.55 * netAlpha})`;
          ctx.stroke();

          // Inner activation dot
          ctx.beginPath();
          ctx.arc(n.x, n.y, 2.2, 0, Math.PI * 2);
          ctx.fillStyle =
            n.activation > 0.45
              ? `rgba(219, 13, 117, ${0.9 * netAlpha})`
              : `rgba(19, 67, 113, ${0.45 * netAlpha})`;
          ctx.fill();
        }
      }

      // Subtle center readability wash behind hero title so text stays razor-sharp
      if (netAlpha > 0.1) {
        const grad = ctx.createRadialGradient(
          width * 0.5,
          height * 0.34,
          40,
          width * 0.5,
          height * 0.34,
          Math.min(width * 0.42, 420)
        );
        grad.addColorStop(0, `rgba(216, 226, 235, ${0.68 * netAlpha})`);
        grad.addColorStop(1, "rgba(216, 226, 235, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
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
