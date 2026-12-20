"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export type ComparisonRole = "editors" | "creators";
export type SpiderCanvasMode = "default" | "login-roam";

interface SpiderSceneCanvasProps {
  mode?: SpiderCanvasMode;
  activeRole: ComparisonRole;
  scrollProgress: number; // 0..1 across page
  scrollVelocity: number; // signed scroll velocity
  pointer: { x: number; y: number }; // normalized -1..1
  modelPath?: string; // optional .glb/.gltf path (e.g., "/models/spider.glb")
}

interface ArticulatedLeg {
  coxa: THREE.Group;
  femur: THREE.Group;
  tibia: THREE.Group;
  side: -1 | 1;
  index: number;
  baseCoxaY: number;
  baseCoxaZ: number;
  baseFemurZ: number;
  baseTibiaZ: number;
}

interface ProceduralRig {
  root: THREE.Group;
  legs: ArticulatedLeg[];
  coreEmissiveMat: THREE.MeshStandardMaterial;
}

/**
 * Sleek, compact 3D cyber-arachnid with sculpted dark-titanium armor,
 * metallic silver joint rings & fangs, crimson core gem, and 8 3-segment
 * articulated legs designed for visible stepping/crawling motion.
 */
function buildProceduralSpider(): ProceduralRig {
  const root = new THREE.Group();

  const armorMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#101014"),
    metalness: 0.86,
    roughness: 0.22,
  });

  const silverMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#F4F4F5"),
    metalness: 0.95,
    roughness: 0.14,
  });

  const coreEmissiveMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#EF4444"),
    emissive: new THREE.Color("#DC2626"),
    emissiveIntensity: 2.0,
    metalness: 0.3,
    roughness: 0.15,
  });

  // Sculpted teardrop abdomen
  const abdomenGeo = new THREE.SphereGeometry(0.28, 16, 14);
  abdomenGeo.scale(0.86, 0.68, 1.48);
  const abdomen = new THREE.Mesh(abdomenGeo, armorMat);
  abdomen.position.set(0, 0.1, -0.34);
  root.add(abdomen);

  // Metallic silver dorsal spine plate on abdomen
  const spineGeo = new THREE.OctahedronGeometry(0.16, 0);
  spineGeo.scale(0.45, 0.22, 1.55);
  const spine = new THREE.Mesh(spineGeo, silverMat);
  spine.position.set(0, 0.24, -0.32);
  root.add(spine);

  // Glowing crimson core emblem
  const coreGeo = new THREE.OctahedronGeometry(0.08, 0);
  coreGeo.scale(0.75, 0.45, 1.2);
  const core = new THREE.Mesh(coreGeo, coreEmissiveMat);
  core.position.set(0, 0.27, -0.24);
  root.add(core);

  // Sleek armored cephalothorax
  const thoraxGeo = new THREE.SphereGeometry(0.2, 14, 12);
  thoraxGeo.scale(0.92, 0.66, 1.15);
  const thorax = new THREE.Mesh(thoraxGeo, armorMat);
  thorax.position.set(0, 0.06, 0.12);
  root.add(thorax);

  const collarGeo = new THREE.TorusGeometry(0.13, 0.015, 8, 16);
  const collar = new THREE.Mesh(collarGeo, silverMat);
  collar.position.set(0, 0.09, 0.14);
  collar.rotation.x = Math.PI / 2;
  root.add(collar);

  // Pedipalps / sharp silver fangs + 4 crimson eye facets
  const fangGeo = new THREE.ConeGeometry(0.022, 0.13, 6);
  for (const side of [-1, 1] as const) {
    const fang = new THREE.Mesh(fangGeo, silverMat);
    fang.position.set(side * 0.065, -0.01, 0.36);
    fang.rotation.x = Math.PI * 0.62;
    fang.rotation.z = side * -0.22;
    root.add(fang);
  }

  const eyeGeo = new THREE.SphereGeometry(0.02, 8, 8);
  const eyePositions = [
    [-0.045, 0.085, 0.31],
    [0.045, 0.085, 0.31],
    [-0.085, 0.075, 0.27],
    [0.085, 0.075, 0.27],
  ];
  for (const [ex, ey, ez] of eyePositions) {
    const eye = new THREE.Mesh(eyeGeo, coreEmissiveMat);
    eye.position.set(ex, ey, ez);
    root.add(eye);
  }

  // 8 3-segment articulated legs (Coxa -> Femur -> Tibia/Tarsus)
  const legs: ArticulatedLeg[] = [];
  const femurGeo = new THREE.CylinderGeometry(0.02, 0.015, 0.38, 6);
  femurGeo.translate(0, 0.19, 0);
  const tibiaGeo = new THREE.CylinderGeometry(0.014, 0.005, 0.52, 6);
  tibiaGeo.translate(0, -0.26, 0);
  const jointGeo = new THREE.SphereGeometry(0.022, 8, 8);

  const zOffsets = [0.22, 0.1, -0.03, -0.16];
  const yawAngles = [0.78, 0.28, -0.25, -0.78];

  for (let i = 0; i < 4; i++) {
    for (const side of [-1, 1] as const) {
      const coxa = new THREE.Group();
      coxa.position.set(side * 0.14, 0.04, zOffsets[i]);
      const baseCoxaY = side * yawAngles[i];
      const baseCoxaZ = 0;
      coxa.rotation.y = baseCoxaY;

      const femur = new THREE.Group();
      const baseFemurZ = side * -1.12; // angled up and outward
      femur.rotation.z = baseFemurZ;
      const femurMesh = new THREE.Mesh(femurGeo, armorMat);
      femur.add(femurMesh);

      const kneeJoint = new THREE.Mesh(jointGeo, silverMat);
      kneeJoint.position.set(0, 0.38, 0);
      femur.add(kneeJoint);

      const tibia = new THREE.Group();
      tibia.position.set(0, 0.38, 0);
      const baseTibiaZ = side * 0.92; // bends down so tip plants on surface
      tibia.rotation.z = baseTibiaZ;
      const tibiaMesh = new THREE.Mesh(tibiaGeo, silverMat);
      tibia.add(tibiaMesh);

      femur.add(tibia);
      coxa.add(femur);
      root.add(coxa);

      legs.push({
        coxa,
        femur,
        tibia,
        side,
        index: i,
        baseCoxaY,
        baseCoxaZ,
        baseFemurZ,
        baseTibiaZ,
      });
    }
  }

  return { root, legs, coreEmissiveMat };
}

/**
 * Multi-layered 3D extruded "CONNECT" web-text plaque.
 */
function build3DConnectText(): {
  group: THREE.Group;
  frontMat: THREE.MeshBasicMaterial;
  texture: THREE.CanvasTexture;
} {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const grad = ctx.createLinearGradient(0, 48, 0, 208);
    grad.addColorStop(0, "#1A1A20");
    grad.addColorStop(0.5, "#050505");
    grad.addColorStop(1, "#7F1D1D");

    ctx.font = "900 132px system-ui, -apple-system, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Outer crimson glow behind black letters
    ctx.shadowColor = "rgba(239, 68, 68, 0.95)";
    ctx.shadowBlur = 30;
    ctx.fillStyle = grad;
    ctx.fillText("CONNECT", 512, 132);

    // Crisp red bevel outline
    ctx.shadowBlur = 10;
    ctx.shadowColor = "rgba(220, 38, 38, 0.9)";
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = "#EF4444";
    ctx.strokeText("CONNECT", 512, 132);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;

  const group = new THREE.Group();
  const planeGeo = new THREE.PlaneGeometry(4.2, 1.05);

  const backMat = new THREE.MeshBasicMaterial({
    map: texture,
    color: new THREE.Color("#991B1B"),
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
  });

  for (let i = 0; i < 4; i++) {
    const slice = new THREE.Mesh(planeGeo, backMat);
    slice.position.z = -0.14 + i * 0.035;
    group.add(slice);
  }

  const frontMat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
  });
  const frontMesh = new THREE.Mesh(planeGeo, frontMat);
  frontMesh.position.z = 0.02;
  group.add(frontMesh);

  return { group, frontMat, texture };
}

/**
 * Builds an authentic multi-ring radial spider web mesh in pure white (#FFFFFF)
 * that expands at the impact point when a shot web lands.
 */
function buildRealWhiteWebBurst(): {
  group: THREE.Group;
  materials: THREE.LineBasicMaterial[];
} {
  const group = new THREE.Group();
  const materials: THREE.LineBasicMaterial[] = [];

  const spokes = 8;
  const maxRadius = 1.05;

  // Radial anchor spokes
  for (let i = 0; i < spokes; i++) {
    const angle = (i / spokes) * Math.PI * 2;
    const pts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(
        Math.cos(angle) * maxRadius,
        Math.sin(angle) * maxRadius,
        0
      ),
    ];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: new THREE.Color("#FFFFFF"),
      transparent: true,
      opacity: 0,
    });
    materials.push(mat);
    group.add(new THREE.Line(geo, mat));
  }

  // Concentric curved silk rings (3 layers)
  const ringRadii = [0.28, 0.56, 0.88];
  for (const r of ringRadii) {
    const ringPts: THREE.Vector3[] = [];
    for (let i = 0; i <= spokes; i++) {
      const a0 = ((i % spokes) / spokes) * Math.PI * 2;
      const a1 = (((i + 1) % spokes) / spokes) * Math.PI * 2;
      ringPts.push(new THREE.Vector3(Math.cos(a0) * r, Math.sin(a0) * r, 0));
      // Slight inward sag between spokes like a real spider web
      const midA = a0 + ((a1 - a0 + Math.PI * 2) % (Math.PI * 2)) * 0.5;
      ringPts.push(
        new THREE.Vector3(Math.cos(midA) * r * 0.86, Math.sin(midA) * r * 0.86, 0)
      );
    }
    const geo = new THREE.BufferGeometry().setFromPoints(ringPts);
    const mat = new THREE.LineBasicMaterial({
      color: new THREE.Color("#FFFFFF"),
      transparent: true,
      opacity: 0,
    });
    materials.push(mat);
    group.add(new THREE.Line(geo, mat));
  }

  return { group, materials };
}

function isLowPowerOrReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return true;
  }
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (nav.connection?.saveData) return true;
  if (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 2) {
    return true;
  }
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2) {
    return true;
  }
  return false;
}

export function SpiderSceneCanvas({
  mode = "default",
  activeRole,
  scrollProgress,
  scrollVelocity,
  pointer,
  modelPath = "/models/spider.glb",
}: SpiderSceneCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  const stateRef = useRef({
    mode,
    activeRole,
    scrollProgress,
    scrollVelocity,
    pointer,
  });
  stateRef.current = {
    mode,
    activeRole,
    scrollProgress,
    scrollVelocity,
    pointer,
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (isLowPowerOrReducedMotion()) {
      setFallbackMode(true);
      return;
    }

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      setFallbackMode(true);
      return;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight),
      0.1,
      45
    );
    camera.position.set(0, 0.25, 6.4);

    const ambientLight = new THREE.AmbientLight("#E4E4E7", 0.65);
    scene.add(ambientLight);

    const silverKeyLight = new THREE.DirectionalLight("#FFFFFF", 1.85);
    silverKeyLight.position.set(2.4, 4.4, 4.0);
    scene.add(silverKeyLight);

    const crimsonRimLight = new THREE.PointLight("#EF4444", 8.5, 18, 1.4);
    crimsonRimLight.position.set(-2.6, 1.8, -1.5);
    scene.add(crimsonRimLight);

    const roleFillLight = new THREE.PointLight("#991B1B", 6.2, 16, 1.4);
    roleFillLight.position.set(2.4, -0.4, 2.6);
    scene.add(roleFillLight);

    // Default pendulum silk rig (used ONLY in "default" landing mode)
    const ceilingAnchorY = 4.5;
    const pendulumPivot = new THREE.Group();
    pendulumPivot.position.set(0, ceilingAnchorY, 0);
    scene.add(pendulumPivot);

    const silkGeo = new THREE.CylinderGeometry(0.008, 0.008, 1, 6);
    silkGeo.translate(0, -0.5, 0);
    const silkMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#D4D4D8"),
      transparent: true,
      opacity: 0.45,
    });
    const silkMesh = new THREE.Mesh(silkGeo, silkMat);
    pendulumPivot.add(silkMesh);

    const spiderCarrier = new THREE.Group();
    spiderCarrier.position.set(0, -2.7, 0);
    pendulumPivot.add(spiderCarrier);

    const procedural = buildProceduralSpider();
    let activeSpiderObj: THREE.Object3D = procedural.root;
    spiderCarrier.add(activeSpiderObj);

    // Login-roam mode extras: 3D "CONNECT" plaque + discrete 1.2s white web bursts
    const loginExtrasGroup = new THREE.Group();
    loginExtrasGroup.visible = stateRef.current.mode === "login-roam";
    scene.add(loginExtrasGroup);

    const connect3D = build3DConnectText();
    connect3D.group.position.set(0, 2.05, -0.5);
    loginExtrasGroup.add(connect3D.group);

    // Target coordinates for periodic 1.2s white web shots
    const webTargets = [
      new THREE.Vector3(-1.5, 2.05, -0.4),
      new THREE.Vector3(1.5, 2.05, -0.4),
      new THREE.Vector3(0.0, 2.15, -0.4),
      new THREE.Vector3(-2.6, 0.65, -0.3),
      new THREE.Vector3(2.6, 0.65, -0.3),
      new THREE.Vector3(-2.2, -1.25, -0.3),
      new THREE.Vector3(2.2, -1.25, -0.3),
    ];

    // White flying projectile strand (detaches after impact — not continuously connected)
    const shotLineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, 0),
    ]);
    const shotLineMat = new THREE.LineBasicMaterial({
      color: new THREE.Color("#FFFFFF"),
      transparent: true,
      opacity: 0,
    });
    const shotLine = new THREE.Line(shotLineGeo, shotLineMat);
    loginExtrasGroup.add(shotLine);

    // Real white radial+concentric spider web that blooms at the target on impact
    const whiteWebBurst = buildRealWhiteWebBurst();
    loginExtrasGroup.add(whiteWebBurst.group);

    let disposed = false;

    if (modelPath) {
      const loader = new GLTFLoader();
      loader.load(
        modelPath,
        (gltf) => {
          if (disposed) return;
          const gltfRoot = gltf.scene;
          const box = new THREE.Box3().setFromObject(gltfRoot);
          const size = new THREE.Vector3();
          box.getSize(size);
          const maxDim = Math.max(size.x, size.y, size.z, 0.001);
          gltfRoot.scale.setScalar(1.2 / maxDim);

          spiderCarrier.remove(procedural.root);
          activeSpiderObj = gltfRoot;
          spiderCarrier.add(activeSpiderObj);
        },
        undefined,
        () => {
          // Procedural spider remains active
        }
      );
    }

    let pendulumAngle = 0;
    let pendulumVel = 0;
    let currentX = 1.65;
    let currentDrop = 2.7;
    let currentZ = 0;
    let currentRimIntensity = 8.5;
    let currentFillIntensity = 6.2;
    let smoothedVelocity = 0;

    let roamX = -2.0;
    let roamY = 0.4;
    let roamZ = 0.85;

    function handleResize() {
      if (!renderer) return;
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    window.addEventListener("resize", handleResize);

    const clock = new THREE.Clock();
    let rafId = 0;

    const targetRimColor = new THREE.Color("#EF4444");
    const targetFillColor = new THREE.Color("#991B1B");

    function animate() {
      rafId = requestAnimationFrame(animate);
      if (!renderer) return;

      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const {
        mode: activeMode,
        activeRole: role,
        scrollProgress: sp,
        scrollVelocity: vel,
        pointer: ptr,
      } = stateRef.current;

      const isMobile = window.innerWidth < 768;
      loginExtrasGroup.visible = activeMode === "login-roam";

      if (activeMode === "login-roam") {
        // Small, sleek spider crawling freely on screen (NO hanging thread / NO swinging)
        silkMesh.visible = false;
        pendulumPivot.position.set(0, 0, 0);
        pendulumPivot.rotation.set(0, 0, 0);

        const targetScale = isMobile ? 0.46 : 0.56;
        spiderCarrier.scale.setScalar(targetScale);

        const ampX = isMobile ? 1.4 : 3.2;
        const ampY = isMobile ? 1.4 : 1.75;
        const targetRoamX = Math.sin(elapsed * 0.72) * ampX + ptr.x * 0.45;
        const targetRoamY =
          Math.sin(elapsed * 1.44) * ampY * 0.72 +
          Math.cos(elapsed * 0.52) * 0.35 -
          ptr.y * 0.3;
        const targetRoamZ = 0.9 + Math.sin(elapsed * 0.8) * 0.15;

        const prevX = roamX;
        const prevY = roamY;
        roamX = THREE.MathUtils.damp(roamX, targetRoamX, 3.8, dt);
        roamY = THREE.MathUtils.damp(roamY, targetRoamY, 3.8, dt);
        roamZ = THREE.MathUtils.damp(roamZ, targetRoamZ, 3.8, dt);

        const moveDx = roamX - prevX;
        const moveDy = roamY - prevY;

        // Visible body bob synced to leg stepping
        const walkBob = Math.abs(Math.sin(elapsed * 12.0)) * 0.035;
        spiderCarrier.position.set(roamX, roamY, roamZ + walkBob);

        // Tilt spider at ~58° so its 8 jointed legs visibly step on the glass surface
        const crawlAngle = Math.atan2(moveDy, moveDx) - Math.PI / 2;
        spiderCarrier.rotation.x = THREE.MathUtils.damp(
          spiderCarrier.rotation.x,
          -Math.PI / 2 + 0.42,
          6,
          dt
        );
        spiderCarrier.rotation.y = THREE.MathUtils.damp(
          spiderCarrier.rotation.y,
          0,
          6,
          dt
        );
        spiderCarrier.rotation.z = THREE.MathUtils.damp(
          spiderCarrier.rotation.z,
          crawlAngle,
          5,
          dt
        );

        // Discrete 1.2-second WHITE web-shooting cycle (NOT continuously connected)
        const cycleDur = 1.2;
        const cycleIdx = Math.floor(elapsed / cycleDur) % webTargets.length;
        const phase = (elapsed % cycleDur) / cycleDur; // 0..1 every 1.2s
        const target = webTargets[cycleIdx];
        const spiderPos = new THREE.Vector3(roamX, roamY, roamZ);

        if (phase < 0.28) {
          // Projectile web strand shoots out from spider toward target
          const t = phase / 0.28;
          const tailT = Math.max(0, t - 0.55); // detaches from spider as it flies
          const startPt = new THREE.Vector3().lerpVectors(spiderPos, target, tailT);
          const endPt = new THREE.Vector3().lerpVectors(spiderPos, target, t);
          shotLineGeo.setFromPoints([startPt, endPt]);
          shotLineMat.opacity = 0.95;

          whiteWebBurst.group.position.copy(target);
          whiteWebBurst.group.scale.setScalar(0.05);
          for (const m of whiteWebBurst.materials) m.opacity = 0;
        } else {
          // Strand disconnected; real white radial+ring spider web expands & fades at target
          shotLineMat.opacity = 0;
          const burstT = (phase - 0.28) / 0.72; // 0..1
          const expandScale = THREE.MathUtils.lerp(0.18, 1.05, Math.min(1, burstT * 1.8));
          const burstOpacity =
            burstT < 0.55 ? 0.88 : Math.max(0, 0.88 * (1 - (burstT - 0.55) / 0.45));

          whiteWebBurst.group.position.copy(target);
          whiteWebBurst.group.scale.setScalar(expandScale);
          whiteWebBurst.group.rotation.z = cycleIdx * 0.45;
          for (const m of whiteWebBurst.materials) {
            m.opacity = burstOpacity;
          }
        }

        // 3D CONNECT plaque tilt + impact pulse
        connect3D.frontMat.opacity = 0.94 + Math.sin(elapsed * 2.5) * 0.05;
        connect3D.group.position.y = isMobile ? 2.2 : 2.05;
        connect3D.group.scale.setScalar(isMobile ? 0.68 : 1.0);
        connect3D.group.rotation.y = THREE.MathUtils.damp(
          connect3D.group.rotation.y,
          ptr.x * 0.22 + Math.sin(elapsed * 0.8) * 0.08,
          4,
          dt
        );
        connect3D.group.rotation.x = THREE.MathUtils.damp(
          connect3D.group.rotation.x,
          -ptr.y * 0.15,
          4,
          dt
        );

        // Pronounced 3-segment leg crawling gait (alternating tetrapod stride)
        if (activeSpiderObj === procedural.root) {
          procedural.coreEmissiveMat.emissiveIntensity =
            1.8 + Math.sin(elapsed * 4.5) * 0.35;
          for (const leg of procedural.legs) {
            const legPhase =
              elapsed * 12.0 + leg.index * 1.65 + (leg.side > 0 ? Math.PI : 0);
            const swingForward = Math.sin(legPhase) * 0.32;
            const liftUp = Math.max(0, Math.cos(legPhase)) * 0.28;
            const kneeFlex = Math.max(0, Math.cos(legPhase)) * 0.24;

            leg.coxa.rotation.y = leg.baseCoxaY + swingForward;
            leg.femur.rotation.z = leg.baseFemurZ - leg.side * liftUp;
            leg.tibia.rotation.z = leg.baseTibiaZ + leg.side * kneeFlex;
          }
        }

        crimsonRimLight.color.set("#EF4444");
        roleFillLight.color.set("#DC2626");
        crimsonRimLight.intensity = 9.0;
        roleFillLight.intensity = 6.5;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, ptr.x * 0.28, 4, dt);
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          0.25 - ptr.y * 0.2,
          4,
          dt
        );
        camera.lookAt(0, 0.35, 0);
      } else {
        // Default landing/role-comparison silk pendulum choreography
        silkMesh.visible = true;
        spiderCarrier.scale.setScalar(0.85);
        spiderCarrier.rotation.z = THREE.MathUtils.damp(spiderCarrier.rotation.z, 0, 5, dt);

        const roleDriftX = role === "editors" ? -1.15 : 1.15;
        const tuckBlend = THREE.MathUtils.smoothstep(sp, 0.55, 0.9);
        const baseTargetX = isMobile
          ? roleDriftX * 0.35
          : THREE.MathUtils.lerp(roleDriftX, 2.05, tuckBlend);
        const targetDrop = THREE.MathUtils.lerp(2.55, 4.35, Math.min(1, sp * 1.35));
        const targetZ = THREE.MathUtils.lerp(0.3, -0.55, tuckBlend);

        currentX = THREE.MathUtils.damp(currentX, baseTargetX + ptr.x * 0.38, 4.5, dt);
        currentDrop = THREE.MathUtils.damp(currentDrop, targetDrop, 4.2, dt);
        currentZ = THREE.MathUtils.damp(currentZ, targetZ, 4.2, dt);

        pendulumPivot.position.set(currentX, ceilingAnchorY, currentZ);
        spiderCarrier.position.set(0, -currentDrop, 0);
        spiderCarrier.rotation.x = THREE.MathUtils.damp(spiderCarrier.rotation.x, 0.28, 5, dt);
        silkMesh.scale.y = Math.max(0.6, currentDrop);
        silkMat.opacity = 0.45;

        const targetSway =
          -ptr.x * 0.14 +
          THREE.MathUtils.clamp(vel * 0.0022, -0.2, 0.2) +
          Math.sin(elapsed * 1.05) * 0.028;
        const springForce = (targetSway - pendulumAngle) * 14.0;
        pendulumVel = (pendulumVel + springForce * dt) * Math.exp(-3.4 * dt);
        pendulumAngle += pendulumVel * dt;
        pendulumPivot.rotation.z = pendulumAngle;

        camera.position.x = THREE.MathUtils.damp(camera.position.x, ptr.x * 0.3, 4, dt);
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          0.25 - ptr.y * 0.24,
          4,
          dt
        );
        camera.lookAt(currentX * 0.32, ceilingAnchorY - currentDrop + 0.15, 0);

        if (role === "editors") {
          targetRimColor.set("#D4D4D8");
          targetFillColor.set("#991B1B");
          currentRimIntensity = THREE.MathUtils.damp(currentRimIntensity, 7.6, 5, dt);
          currentFillIntensity = THREE.MathUtils.damp(currentFillIntensity, 4.8, 5, dt);
        } else {
          targetRimColor.set("#EF4444");
          targetFillColor.set("#DC2626");
          currentRimIntensity = THREE.MathUtils.damp(currentRimIntensity, 9.2, 5, dt);
          currentFillIntensity = THREE.MathUtils.damp(currentFillIntensity, 6.8, 5, dt);
        }

        crimsonRimLight.color.lerp(targetRimColor, 1 - Math.exp(-5 * dt));
        roleFillLight.color.lerp(targetFillColor, 1 - Math.exp(-5 * dt));
        crimsonRimLight.intensity = currentRimIntensity;
        roleFillLight.intensity = currentFillIntensity;

        const targetYaw =
          (role === "editors" ? 0.24 : -0.24) + ptr.x * 0.28 - tuckBlend * 0.25;
        spiderCarrier.rotation.y = THREE.MathUtils.damp(
          spiderCarrier.rotation.y,
          targetYaw,
          5,
          dt
        );

        smoothedVelocity = THREE.MathUtils.damp(
          smoothedVelocity,
          Math.min(1.6, Math.abs(vel) * 0.045),
          6,
          dt
        );
        if (activeSpiderObj === procedural.root) {
          procedural.coreEmissiveMat.emissiveIntensity =
            1.5 + Math.sin(elapsed * 2.2) * 0.25 + smoothedVelocity * 0.55;
          for (const leg of procedural.legs) {
            const wave =
              Math.sin(elapsed * (2.0 + smoothedVelocity * 4.5) + leg.index * 1.15) *
              (0.04 + smoothedVelocity * 0.1);
            leg.coxa.rotation.y = leg.baseCoxaY + wave * 0.45;
            leg.femur.rotation.z = leg.baseFemurZ - leg.side * wave;
            leg.tibia.rotation.z = leg.baseTibiaZ + leg.side * wave * 0.8;
          }
        }
      }

      renderer.render(scene, camera);
    }

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);

      connect3D.texture.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const mat of mats) {
            if (!mat) continue;
            for (const val of Object.values(mat)) {
              if (val instanceof THREE.Texture) {
                val.dispose();
              }
            }
            mat.dispose();
          }
        }
      });

      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, [modelPath]);

  const sharedFixedStyle: React.CSSProperties = {
    position: "fixed",
    inset: 0,
    width: "100vw",
    height: "100vh",
    zIndex: 0,
    pointerEvents: "none",
  };

  if (fallbackMode) {
    return (
      <div aria-hidden="true" style={sharedFixedStyle}>
        <div
          className="absolute inset-0 opacity-75 transition-opacity duration-500"
          style={{
            background:
              activeRole === "editors"
                ? "radial-gradient(circle at 28% 42%, rgba(212,212,216,0.12), rgba(153,27,27,0.14) 40%, transparent 72%)"
                : "radial-gradient(circle at 72% 42%, rgba(239,68,68,0.22), rgba(220,38,38,0.12) 42%, transparent 72%)",
          }}
        />
        {mode === "login-roam" && (
          <div
            className="absolute inset-x-0 top-16 text-center text-4xl font-black tracking-[0.25em] text-[#050505]"
            style={{
              WebkitTextStroke: "1.5px #EF4444",
              textShadow: "0 0 22px rgba(220, 38, 38, 0.85)",
            }}
          >
            CONNECT
          </div>
        )}
        <svg
          className="absolute left-1/2 top-0 h-52 w-52 -translate-x-1/2 opacity-45"
          viewBox="0 0 120 150"
          fill="none"
        >
          {mode !== "login-roam" && (
            <line x1="60" y1="0" x2="60" y2="74" stroke="#D4D4D8" strokeOpacity="0.5" />
          )}
          <circle cx="60" cy="88" r="8" fill="#0F0F12" stroke="#D4D4D8" />
          <circle cx="60" cy="88" r="2.5" fill="#EF4444" />
          <path
            d="M52 84 L32 72 L24 58 M68 84 L88 72 L96 58 M50 90 L26 92 L20 108 M70 90 L94 92 L100 108"
            stroke="#D4D4D8"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  return <div ref={containerRef} aria-hidden="true" style={sharedFixedStyle} />;
}
