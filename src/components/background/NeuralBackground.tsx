"use client";

import { useRef, useMemo, useEffect, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const STAR_COUNT = 260;

// High-contrast light-mode palettes for click/tap color transitions on #D8E2EB
const LIGHT_GLOBE_PALETTES = [
  { primary: 0x134371, accent: 0xdb0d75 }, // Deep Blue + Fuchsia Pink
  { primary: 0xdb0d75, accent: 0x134371 }, // Fuchsia Pink + Deep Blue
  { primary: 0x0f5288, accent: 0xb80a62 }, // Royal Navy + Deep Fuchsia
  { primary: 0x1d4ed8, accent: 0xdb0d75 }, // Security Blue + Fuchsia Pink
  { primary: 0x134371, accent: 0x0d9488 }, // Deep Blue + Slate Teal
];

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

function isLowPowerDevice(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function createCrispNodeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, "rgba(255, 255, 255, 1)");
  g.addColorStop(0.45, "rgba(255, 255, 255, 0.85)");
  g.addColorStop(0.75, "rgba(255, 255, 255, 0.25)");
  g.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

interface CometData {
  id: number;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  life: number;
  color: number;
  trailHistory: THREE.Vector3[];
}

function Comet({ data, onDead }: { data: CometData; onDead: (id: number) => void }) {
  const headRef = useRef<THREE.Mesh>(null);
  const trailRef = useRef<THREE.Line>(null);
  const cometData = useRef(data);

  useFrame(() => {
    const c = cometData.current;

    c.position.add(c.velocity);
    c.velocity.multiplyScalar(0.98);

    if (headRef.current) {
      headRef.current.position.copy(c.position);
      headRef.current.scale.setScalar(c.life);
    }

    c.trailHistory.shift();
    c.trailHistory.push(c.position.clone());

    if (trailRef.current) {
      const positions = trailRef.current.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < c.trailHistory.length; i++) {
        const p = c.trailHistory[i];
        positions[i * 3] = p.x;
        positions[i * 3 + 1] = p.y;
        positions[i * 3 + 2] = p.z;
      }
      trailRef.current.geometry.attributes.position.needsUpdate = true;
      (trailRef.current.material as THREE.LineBasicMaterial).opacity = c.life * 0.65;
    }

    c.life -= 0.018;
    if (c.life <= 0) onDead(c.id);
  });

  const trailLine = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(15 * 3);
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return new THREE.Line(
      geo,
      new THREE.LineBasicMaterial({
        color: data.color,
        transparent: true,
        opacity: 0.65,
      })
    );
  }, [data.color]);

  return (
    <group>
      <mesh ref={headRef} position={data.position}>
        <sphereGeometry args={[2.2, 8, 8]} />
        <meshBasicMaterial color={data.color} transparent opacity={0.85} />
      </mesh>
      <primitive object={trailLine} ref={trailRef} />
    </group>
  );
}

interface NeuralCoreProps {
  starCount: number;
  connectionDistance: number;
  reducedMotion: boolean;
}

function NeuralCore({ starCount, connectionDistance, reducedMotion }: NeuralCoreProps) {
  const groupRef = useRef<THREE.Group>(null);
  const primaryStarsRef = useRef<THREE.Points>(null);
  const accentStarsRef = useRef<THREE.Points>(null);
  const primaryLinesRef = useRef<THREE.LineSegments>(null);
  const accentLinesRef = useRef<THREE.LineSegments>(null);
  const [comets, setComets] = useState<CometData[]>([]);
  const cometIdRef = useRef(0);
  const paletteIdxRef = useRef(0);
  const { gl } = useThree();

  const nodeTexture = useMemo(() => createCrispNodeTexture(), []);

  const {
    primaryStarPositions,
    accentStarPositions,
    primaryLinePositions,
    accentLinePositions,
    allPositions,
  } = useMemo(() => {
    const allPos: number[] = [];
    const primaryPos: number[] = [];
    const accentPos: number[] = [];
    const radius = 128;

    for (let i = 0; i < starCount; i++) {
      const phi = Math.acos(-1 + (2 * i) / starCount);
      const theta = Math.sqrt(starCount * Math.PI) * phi;
      const x = radius * Math.cos(theta) * Math.sin(phi);
      const y = radius * Math.sin(theta) * Math.sin(phi);
      const z = radius * Math.cos(phi);
      allPos.push(x, y, z);
      if (i % 5 === 0) {
        accentPos.push(x, y, z);
      } else {
        primaryPos.push(x, y, z);
      }
    }

    const pLines: number[] = [];
    const aLines: number[] = [];
    for (let i = 0; i < starCount; i++) {
      for (let j = i + 1; j < starCount; j++) {
        const dx = allPos[i * 3] - allPos[j * 3];
        const dy = allPos[i * 3 + 1] - allPos[j * 3 + 1];
        const dz = allPos[i * 3 + 2] - allPos[j * 3 + 2];
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

        if (dist < connectionDistance) {
          const target = i % 5 === 0 || j % 5 === 0 ? aLines : pLines;
          target.push(allPos[i * 3], allPos[i * 3 + 1], allPos[i * 3 + 2]);
          target.push(allPos[j * 3], allPos[j * 3 + 1], allPos[j * 3 + 2]);
        }
      }
    }

    return {
      primaryStarPositions: new Float32Array(primaryPos),
      accentStarPositions: new Float32Array(accentPos),
      primaryLinePositions: new Float32Array(pLines),
      accentLinePositions: new Float32Array(aLines),
      allPositions: allPos,
    };
  }, [connectionDistance, starCount]);

  const shedSkin = () => {
    if (!groupRef.current || reducedMotion) return;

    const worldMatrix = groupRef.current.matrixWorld;
    const count = allPositions.length / 3;
    const prevPalette = LIGHT_GLOBE_PALETTES[paletteIdxRef.current];

    const newComets: CometData[] = [];
    for (let i = 0; i < count; i += 4) {
      const vector = new THREE.Vector3(
        allPositions[i * 3],
        allPositions[i * 3 + 1],
        allPositions[i * 3 + 2]
      ).applyMatrix4(worldMatrix);
      const direction = vector.clone().normalize().multiplyScalar(Math.random() * 8 + 4);
      const trailHistory: THREE.Vector3[] = [];
      for (let j = 0; j < 15; j++) trailHistory.push(vector.clone());

      newComets.push({
        id: cometIdRef.current++,
        position: vector.clone(),
        velocity: direction,
        life: 1,
        color: i % 8 === 0 ? prevPalette.accent : prevPalette.primary,
        trailHistory,
      });
    }

    setComets((prev) => [...prev.slice(-45), ...newComets]);

    paletteIdxRef.current = (paletteIdxRef.current + 1) % LIGHT_GLOBE_PALETTES.length;
    const nextPalette = LIGHT_GLOBE_PALETTES[paletteIdxRef.current];

    if (primaryStarsRef.current) {
      (primaryStarsRef.current.material as THREE.PointsMaterial).color.setHex(nextPalette.primary);
    }
    if (accentStarsRef.current) {
      (accentStarsRef.current.material as THREE.PointsMaterial).color.setHex(nextPalette.accent);
    }
    if (primaryLinesRef.current) {
      (primaryLinesRef.current.material as THREE.LineBasicMaterial).color.setHex(nextPalette.primary);
    }
    if (accentLinesRef.current) {
      (accentLinesRef.current.material as THREE.LineBasicMaterial).color.setHex(nextPalette.accent);
    }
  };

  useEffect(() => {
    if (reducedMotion) return;

    const handleClick = () => shedSkin();
    gl.domElement.addEventListener("mousedown", handleClick);
    gl.domElement.addEventListener("touchstart", handleClick, { passive: true });

    return () => {
      gl.domElement.removeEventListener("mousedown", handleClick);
      gl.domElement.removeEventListener("touchstart", handleClick);
    };
  }, [gl, reducedMotion]);

  useFrame(() => {
    if (!groupRef.current) return;

    if (!reducedMotion) {
      const scrollY = window.pageYOffset;
      const scrollP = scrollY / (document.body.scrollHeight - window.innerHeight || 1);

      groupRef.current.rotation.y += 0.0035;
      groupRef.current.rotation.x += 0.0012;

      const scale = 1 + scrollP * 3.0;
      groupRef.current.scale.set(scale, scale, scale);
    }
  });

  const removeComet = (id: number) => {
    setComets((prev) => prev.filter((c) => c.id !== id));
  };

  const initial = LIGHT_GLOBE_PALETTES[0];

  return (
    <>
      <group ref={groupRef}>
        <points ref={primaryStarsRef}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={primaryStarPositions.length / 3}
              array={primaryStarPositions}
              itemSize={3}
            />
          </bufferGeometry>
          <pointsMaterial
            size={8}
            map={nodeTexture}
            transparent
            opacity={0.55}
            color={initial.primary}
            depthWrite={false}
          />
        </points>

        <points ref={accentStarsRef}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={accentStarPositions.length / 3}
              array={accentStarPositions}
              itemSize={3}
            />
          </bufferGeometry>
          <pointsMaterial
            size={10}
            map={nodeTexture}
            transparent
            opacity={0.75}
            color={initial.accent}
            depthWrite={false}
          />
        </points>

        <lineSegments ref={primaryLinesRef}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={primaryLinePositions.length / 3}
              array={primaryLinePositions}
              itemSize={3}
            />
          </bufferGeometry>
          <lineBasicMaterial color={initial.primary} transparent opacity={0.18} />
        </lineSegments>

        <lineSegments ref={accentLinesRef}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={accentLinePositions.length / 3}
              array={accentLinePositions}
              itemSize={3}
            />
          </bufferGeometry>
          <lineBasicMaterial color={initial.accent} transparent opacity={0.22} />
        </lineSegments>
      </group>

      {comets.map((comet) => (
        <Comet key={comet.id} data={comet} onDead={removeComet} />
      ))}
    </>
  );
}

function FallbackBackground() {
  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none"
      style={{
        background:
          "radial-gradient(ellipse at 50% 30%, #E7EFF6 0%, #D8E2EB 65%, #CEDBE7 100%)",
      }}
    >
      <div className="absolute inset-0 grid-pattern opacity-60" />
    </div>
  );
}

export function NeuralBackground() {
  const [webGLSupported, setWebGLSupported] = useState<boolean | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [useLiteMode, setUseLiteMode] = useState(false);

  useEffect(() => {
    setWebGLSupported(isWebGLAvailable());
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    setUseLiteMode(isLowPowerDevice());
  }, []);

  if (webGLSupported === null) {
    return <FallbackBackground />;
  }

  if (!webGLSupported || useLiteMode) {
    return <FallbackBackground />;
  }

  return (
    <div
      className="fixed inset-0 z-0"
      style={{
        background:
          "radial-gradient(ellipse at 50% 25%, #E7EFF6 0%, #D8E2EB 65%, #CEDBE7 100%)",
      }}
    >
      <div className="absolute inset-0 grid-pattern opacity-45 pointer-events-none" />
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 500], fov: 60, near: 1, far: 3000 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.setClearColor(0xd8e2eb, 0);
        }}
        fallback={<FallbackBackground />}
      >
        <fog attach="fog" args={[0xd8e2eb, 380, 1100]} />
        <NeuralCore starCount={STAR_COUNT} connectionDistance={48} reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
}
