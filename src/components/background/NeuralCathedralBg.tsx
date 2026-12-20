"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

const SHADER_NOISE = `
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
  float snoise(vec3 v) {
    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
      + i.y + vec4(0.0, i1.y, i2.y, 1.0))
      + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0)*2.0 + 1.0;
    vec4 s1 = floor(b1)*2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }
`;

interface NeuralCathedralBgProps {
  visible: boolean;
}

/**
 * 3D Bioelectric Neural Cathedral adapted to GrowHaz's light-mode security palette
 * (#D8E2EB Ice Blue fog, #134371 Deep Blue soma & branching dendrite/axon trees,
 * #DB0D75 Fuchsia Pink impulse waves showing AI multiplying business output).
 */
export function NeuralCathedralBg({ visible }: NeuralCathedralBgProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const visibleRef = useRef(visible);

  useEffect(() => {
    visibleRef.current = visible;
  }, [visible]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const CONFIG = {
      somaRadius: 4.0,
      dendriteTrees: 14,
      axonTrees: 4,
      maxDistDendrite: 35.0,
      maxDistAxon: 50.0,
      colors: {
        deepBlue: new THREE.Color("#134371"),
        slateNavy: new THREE.Color("#2B4563"),
        fuchsia: new THREE.Color("#DB0D75"),
        fuchsiaBright: new THREE.Color("#FF1F8F"),
        amber: new THREE.Color("#D97706"),
        iceLight: new THREE.Color("#6B8CAE"),
      },
    };

    const state = {
      phase: 1,
      progress: 0,
      isAnimating: true,
      cooldown: 0,
    };

    const uniforms = {
      uTime: { value: 0 },
      uPhase: { value: 1 },
      uProgress: { value: 0 },
      uColBase: { value: CONFIG.colors.deepBlue },
      uColSoft: { value: CONFIG.colors.iceLight },
      uColPulse: { value: CONFIG.colors.fuchsia },
      uColBright: { value: CONFIG.colors.fuchsiaBright },
      uColAccent: { value: CONFIG.colors.amber },
      uSomaRadius: { value: CONFIG.somaRadius },
      uMaxDistDendrite: { value: CONFIG.maxDistDendrite },
      uMaxDistAxon: { value: CONFIG.maxDistAxon },
    };

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xd8e2eb, 0.011);

    const isCompact = () => window.innerWidth <= 720;
    const camera = new THREE.PerspectiveCamera(
      isCompact() ? 52 : 45,
      window.innerWidth / window.innerHeight,
      0.1,
      500
    );
    camera.position.set(isCompact() ? 34 : 30, isCompact() ? 22 : 18, isCompact() ? 60 : 42);
    camera.lookAt(0, 0, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isCompact() ? 1.5 : 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0xd8e2eb, 0);
    container.appendChild(renderer.domElement);

    // Soma shader (light-mode translucent Deep Blue + Fuchsia Pink burst)
    const somaMaterial = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `
        ${SHADER_NOISE}
        uniform float uTime;
        uniform int uPhase;
        uniform float uProgress;
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        varying float vNoise;

        void main() {
          vec3 pos = position;
          float noise = snoise(pos * 0.5 + uTime * 0.35) * 0.45;
          float burst = 0.0;
          if (uPhase == 2) {
            burst = sin(uProgress * 3.14159) * 0.45;
          }
          pos += normal * (noise + burst);
          vNoise = noise;
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          vViewPosition = -mvPosition.xyz;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform int uPhase;
        uniform float uProgress;
        uniform vec3 uColBase;
        uniform vec3 uColSoft;
        uniform vec3 uColPulse;
        uniform vec3 uColBright;
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        varying float vNoise;

        void main() {
          vec3 normal = normalize(vNormal);
          vec3 viewDir = normalize(vViewPosition);
          float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.0);
          vec3 color = mix(uColSoft, uColBase, fresnel);
          float alpha = 0.28 + fresnel * 0.38;

          if (uPhase == 2) {
            float intensity = sin(uProgress * 3.14159);
            color = mix(color, uColPulse, intensity * 0.85);
            alpha = min(0.75, alpha + intensity * 0.3);
          } else if (uPhase == 4) {
            float intensity = 1.0 - uProgress;
            color = mix(color, uColBright, intensity * 0.35);
          }
          gl_FragColor = vec4(color, alpha);
        }
      `,
    });

    const branchMaterial = new THREE.ShaderMaterial({
      uniforms: { ...uniforms, uIsAxon: { value: 0 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        ${SHADER_NOISE}
        uniform float uTime;
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        varying vec2 vUv;

        void main() {
          vUv = uv;
          vec3 pos = position;
          float wiggle = snoise(pos * 0.2 + uTime * 0.45) * 0.09;
          pos += normal * wiggle;
          vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
          vWorldPos = worldPosition.xyz;
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPosition = viewMatrix * worldPosition;
          vViewPosition = -mvPosition.xyz;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        ${SHADER_NOISE}
        uniform float uTime;
        uniform int uPhase;
        uniform float uProgress;
        uniform int uIsAxon;
        uniform vec3 uColBase;
        uniform vec3 uColSoft;
        uniform vec3 uColPulse;
        uniform vec3 uColBright;
        uniform vec3 uColAccent;
        uniform float uSomaRadius;
        uniform float uMaxDistDendrite;
        uniform float uMaxDistAxon;

        varying vec3 vWorldPos;
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        varying vec2 vUv;

        void main() {
          vec3 normal = normalize(vNormal);
          vec3 viewDir = normalize(vViewPosition);
          float edge = pow(1.0 - abs(vUv.y - 0.5) * 2.0, 1.6);
          float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 1.8);
          float dist = length(vWorldPos);

          vec3 color = mix(uColSoft, uColBase, fresnel * 0.7 + 0.3);
          float alpha = 0.22 + edge * 0.22;

          float flowNoise = snoise(vec3(vUv.x * 16.0 - uTime * 2.0, vUv.y * 8.0, uTime)) * 0.5 + 0.5;
          float pulse = 0.0;

          if (uIsAxon == 0) {
            // Incoming dendrite work waves flowing INTO the AI soma
            if (uPhase == 1) {
              float currentWaveDist = mix(uMaxDistDendrite, uSomaRadius, uProgress);
              float head = 1.0 - smoothstep(0.0, 2.8, abs(dist - currentWaveDist));
              float outerTrail = step(currentWaveDist, dist) * exp(-(dist - currentWaveDist) * 0.16);
              pulse = max(head * 1.2, outerTrail * 0.55) * (0.65 + 0.35 * flowNoise);
              color = mix(color, uColPulse, clamp(pulse, 0.0, 1.0));
              alpha = min(0.85, alpha + pulse * 0.55);
            }
          } else {
            // Outgoing multiplied AI axon waves firing OUTWARD to business outcomes
            if (uPhase == 3) {
              float currentWaveDist = mix(uSomaRadius, uMaxDistAxon + 16.0, uProgress);
              float head = 1.0 - smoothstep(0.0, 3.8, abs(dist - currentWaveDist));
              float innerTrail = step(dist, currentWaveDist) * exp(-(currentWaveDist - dist) * 0.09);
              pulse = max(head * 1.4, innerTrail * 0.75) * (0.65 + 0.35 * flowNoise);
              color = mix(color, mix(uColPulse, uColBright, 0.4), clamp(pulse, 0.0, 1.0));
              alpha = min(0.92, alpha + pulse * 0.62);
            }
          }

          if (uPhase == 4) {
            float fade = 1.0 - uProgress;
            color = mix(color, uColBase, fade * 0.35);
          }

          gl_FragColor = vec4(color, alpha);
        }
      `,
    });

    const axonMaterial = branchMaterial.clone();
    Object.keys(uniforms).forEach((key) => {
      (axonMaterial.uniforms as any)[key] = (uniforms as any)[key];
    });
    axonMaterial.uniforms.uIsAxon = { value: 1 };

    const networkGroup = new THREE.Group();
    scene.add(networkGroup);

    const geometries: THREE.BufferGeometry[] = [];

    const somaGeo = new THREE.IcosahedronGeometry(CONFIG.somaRadius, 20);
    geometries.push(somaGeo);
    networkGroup.add(new THREE.Mesh(somaGeo, somaMaterial));

    const coreGeo = new THREE.IcosahedronGeometry(CONFIG.somaRadius * 0.82, 8);
    geometries.push(coreGeo);
    const coreMat = new THREE.MeshBasicMaterial({
      color: CONFIG.colors.deepBlue,
      transparent: true,
      opacity: 0.14,
      wireframe: true,
    });
    networkGroup.add(new THREE.Mesh(coreGeo, coreMat));

    const synapsePositions: number[] = [];

    function buildBranch(
      startPt: THREE.Vector3,
      dir: THREE.Vector3,
      length: number,
      radius: number,
      level: number,
      maxLevels: number,
      isAxon: boolean
    ) {
      const segments = 10;
      const points = [startPt.clone()];
      const cur = startPt.clone();
      const cDir = dir.clone();

      for (let i = 0; i < segments; i++) {
        const curl = new THREE.Vector3(
          Math.random() - 0.5,
          Math.random() - 0.5,
          Math.random() - 0.5
        ).multiplyScalar(isAxon ? 0.3 : 0.75);
        cDir.add(curl).normalize();
        cur.add(cDir.clone().multiplyScalar(length / segments));
        points.push(cur.clone());
      }

      const curve = new THREE.CatmullRomCurve3(points);
      const tubeGeo = new THREE.TubeGeometry(curve, segments * 2, radius, 6, false);
      geometries.push(tubeGeo);
      networkGroup.add(new THREE.Mesh(tubeGeo, isAxon ? axonMaterial : branchMaterial));

      if (level < maxLevels) {
        const childCount = isAxon ? (Math.random() > 0.35 ? 1 : 2) : Math.random() > 0.25 ? 2 : 3;
        for (let j = 0; j < childCount; j++) {
          const splitDir = cDir
            .clone()
            .add(
              new THREE.Vector3(
                Math.random() - 0.5,
                Math.random() - 0.5,
                Math.random() - 0.5
              ).multiplyScalar(0.8)
            )
            .normalize();
          buildBranch(
            cur,
            splitDir,
            length * (0.6 + Math.random() * 0.28),
            radius * 0.65,
            level + 1,
            maxLevels,
            isAxon
          );
        }
      } else {
        synapsePositions.push(cur.x, cur.y, cur.z);
      }
    }

    for (let i = 0; i < CONFIG.dendriteTrees; i++) {
      const dir = new THREE.Vector3(
        Math.random() - 0.5,
        Math.random() - 0.5,
        Math.random() - 0.5
      ).normalize();
      if (dir.z > 0.3) dir.z -= 0.8;
      dir.normalize();
      const start = dir.clone().multiplyScalar(CONFIG.somaRadius - 0.4);
      buildBranch(start, dir, 11 + Math.random() * 5, 0.36, 0, 2, false);
    }

    for (let i = 0; i < CONFIG.axonTrees; i++) {
      const dir = new THREE.Vector3(
        (Math.random() - 0.5) * 0.5,
        (Math.random() - 0.5) * 0.5,
        1.0
      ).normalize();
      const start = dir.clone().multiplyScalar(CONFIG.somaRadius - 0.4);
      buildBranch(start, dir, 22 + Math.random() * 9, 0.52, 0, 2, true);
    }

    // Synapses at branch tips
    const synGeo = new THREE.BufferGeometry();
    synGeo.setAttribute("position", new THREE.Float32BufferAttribute(synapsePositions, 3));
    const synSizes = new Float32Array(synapsePositions.length / 3);
    for (let i = 0; i < synSizes.length; i++) synSizes[i] = Math.random();
    synGeo.setAttribute("aSize", new THREE.BufferAttribute(synSizes, 1));
    geometries.push(synGeo);

    const synMat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        attribute float aSize;
        uniform float uTime;
        varying float vSize;
        void main() {
          vSize = aSize;
          vec3 pos = position;
          pos.y += sin(uTime * 1.8 + pos.x) * 0.35;
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = (14.0 + aSize * 10.0) * (80.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform int uPhase;
        uniform float uProgress;
        uniform vec3 uColBase;
        uniform vec3 uColPulse;
        varying float vSize;
        void main() {
          vec2 coord = gl_PointCoord - vec2(0.5);
          float dist = length(coord);
          if (dist > 0.5) discard;
          float alpha = (0.5 - dist) * 1.5;
          vec3 color = uColBase;
          if (uPhase == 1 || uPhase == 3) {
            float spark = step(0.65, fract(vSize * 10.0 + uProgress * 4.0));
            color = mix(color, uColPulse, spark);
          }
          gl_FragColor = vec4(color, alpha * 0.72);
        }
      `,
    });
    networkGroup.add(new THREE.Points(synGeo, synMat));

    // Subtle ambient particles
    const dustGeo = new THREE.BufferGeometry();
    const dustCount = 260;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount * 3; i++) {
      dustPos[i] = (Math.random() - 0.5) * 120;
    }
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    geometries.push(dustGeo);
    const dustMat = new THREE.PointsMaterial({
      color: CONFIG.colors.deepBlue,
      size: 0.25,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    const triggerImpulse = () => {
      if (!visibleRef.current || state.isAnimating) return;
      state.isAnimating = true;
      state.phase = 1;
      state.progress = 0;
    };

    const handleResize = () => {
      const compact = isCompact();
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.fov = compact ? 52 : 45;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, compact ? 1.5 : 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener("pointerdown", triggerImpulse);
    window.addEventListener("resize", handleResize);

    const clock = new THREE.Clock();
    let rafId = 0;
    let angle = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      if (!visibleRef.current) return;

      const dt = Math.min(clock.getDelta(), 0.05);
      const time = clock.getElapsedTime();
      uniforms.uTime.value = time;

      if (!reducedMotion) {
        angle += dt * 0.2;
        const radius = isCompact() ? 66 : 48;
        camera.position.x = Math.cos(angle) * radius;
        camera.position.z = Math.sin(angle) * radius;
        camera.position.y = 14 + Math.sin(time * 0.35) * 4;
        camera.lookAt(0, 0, 0);

        dust.rotation.y = time * 0.025;

        if (state.isAnimating) {
          let speed = 1.0;
          if (state.phase === 1) speed = 0.75;
          if (state.phase === 2) speed = 2.2;
          if (state.phase === 3) speed = 0.9;
          if (state.phase === 4) speed = 0.6;
          state.progress += dt * speed;
          if (state.progress >= 1.0) {
            state.progress = 0;
            state.phase += 1;
            if (state.phase > 4) {
              state.phase = 0;
              state.isAnimating = false;
              state.cooldown = 1.4;
            }
          }
        } else {
          state.cooldown -= dt;
          if (state.cooldown <= 0) {
            state.isAnimating = true;
            state.phase = 1;
            state.progress = 0;
          }
        }
      }

      uniforms.uPhase.value = state.phase;
      uniforms.uProgress.value = state.progress;

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("pointerdown", triggerImpulse);
      window.removeEventListener("resize", handleResize);
      window.cancelAnimationFrame(rafId);
      geometries.forEach((g) => g.dispose());
      somaMaterial.dispose();
      branchMaterial.dispose();
      axonMaterial.dispose();
      coreMat.dispose();
      synMat.dispose();
      dustMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 pointer-events-none transition-all duration-700 ease-in-out"
      style={{
        opacity: visible ? 0.58 : 0,
        transform: visible ? "scale(1)" : "scale(0.94)",
      }}
      aria-hidden="true"
    />
  );
}
