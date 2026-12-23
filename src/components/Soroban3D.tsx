import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { DOT_RODS, TOTAL_RODS, UNITS_ROD, createEmptyRods } from '../engine/sorobanSteps';
import { BeadMovement, SorobanStep } from '../types';
import { soundEngine } from '../utils/sound';
import { Eye, Maximize2, Minimize2, RotateCcw } from 'lucide-react';

interface Soroban3DProps {
  /** Static rod values (0..9, length 23, index 0 = rightmost) when no step animation is active */
  rods?: number[];
  /** Current active step to animate & annotate with finger guides */
  activeStep?: SorobanStep | null;
  /** Animation progress 0..1 when playing/stepping (1 = completed afterRods) */
  stepProgress?: number;
  /** Active rod range [minRod, maxRod] for focused camera zoom */
  focusRange?: [number, number];
  /** Ghost mode opacity (0..1) for Air Soroban training! Default 1 */
  beadOpacity?: number;
  /** Hide beads completely (frame only) for Air Soroban level 4 */
  hideBeads?: boolean;
  /** Show 3D finger direction arrows & glowing highlights */
  showFingerGuides?: boolean;
  /** Height class */
  className?: string;
  /** Compact mode hides camera toolbar */
  compact?: boolean;
  /** Trigger bead sound on step change */
  playSoundOnStep?: boolean;
}

// Physical proportions modeled faithfully after the user's 23-rod Tomoe Soroban photo:
// Black beveled frame, crisp white divider beam with black positioning dots,
// warm amber-birch sharp bicone beads (樺玉), bamboo rods, no reset button.
const ROD_SPACING = 0.72;
const BOARD_WIDTH = TOTAL_RODS * ROD_SPACING + 0.9;
const FRAME_THICKNESS = 0.34;
const FRAME_DEPTH = 0.52;
const BEAM_Y = 0.62;
const TOP_INNER_Y = 1.62;
const BOT_INNER_Y = -1.78;
const BOARD_HEIGHT = TOP_INNER_Y - BOT_INNER_Y + FRAME_THICKNESS * 2;
const BOARD_CENTER_Y = (TOP_INNER_Y + BOT_INNER_Y) / 2;

const BEAD_HEIGHT = 0.5;
const BEAD_RADIUS = 0.335;

const HEAVEN_INACTIVE_Y = TOP_INNER_Y - BEAD_HEIGHT * 0.54;
const HEAVEN_ACTIVE_Y = BEAM_Y + 0.1 + BEAD_HEIGHT * 0.54;

// Earth beads: index 0 is topmost (nearest beam), index 3 is bottommost
function earthInactiveY(beadIdx: number): number {
  return BOT_INNER_Y + BEAD_HEIGHT * 0.52 + (3 - beadIdx) * (BEAD_HEIGHT * 0.98);
}

function earthActiveY(beadIdx: number): number {
  return BEAM_Y - 0.1 - BEAD_HEIGHT * 0.52 - beadIdx * (BEAD_HEIGHT * 0.98);
}

function rodIndexToX(rodIndex: number): number {
  // rodIndex 0 = rightmost, rodIndex 22 = leftmost, center = 11 -> x = 0
  return (11 - rodIndex) * ROD_SPACING;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

export const Soroban3D: React.FC<Soroban3DProps> = ({
  rods,
  activeStep = null,
  stepProgress = 1,
  focusRange = [9, 13],
  beadOpacity = 1,
  hideBeads = false,
  showFingerGuides = true,
  className = 'h-[260px] sm:h-[320px]',
  compact = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [cameraView, setCameraView] = useState<'angled' | 'top'>('angled');
  const [fullView, setFullView] = useState<boolean>(false);

  // Refs for Three.js objects so props update smoothly without rebuilding scene
  const sceneRefs = useRef<{
    renderer: THREE.WebGLRenderer | null;
    scene: THREE.Scene | null;
    camera: THREE.PerspectiveCamera | null;
    heavenBeads: THREE.Mesh[];
    earthBeads: THREE.Mesh[][];
    normalBeadMat: THREE.MeshStandardMaterial | null;
    thumbGlowMat: THREE.MeshStandardMaterial | null;
    indexGlowMat: THREE.MeshStandardMaterial | null;
    arrowGroup: THREE.Group | null;
    orbitOffset: { yaw: number; pitch: number };
    targetCameraPos: THREE.Vector3;
    targetLookAt: THREE.Vector3;
    currentLookAt: THREE.Vector3;
  }>({
    renderer: null,
    scene: null,
    camera: null,
    heavenBeads: [],
    earthBeads: [],
    normalBeadMat: null,
    thumbGlowMat: null,
    indexGlowMat: null,
    arrowGroup: null,
    orbitOffset: { yaw: 0, pitch: 0 },
    targetCameraPos: new THREE.Vector3(0, -1.8, 5.2),
    targetLookAt: new THREE.Vector3(0, 0, 0),
    currentLookAt: new THREE.Vector3(0, 0, 0),
  });

  // Latest props ref for animation loop
  const propsRef = useRef({
    rods,
    activeStep,
    stepProgress,
    focusRange,
    beadOpacity,
    hideBeads,
    showFingerGuides,
    cameraView,
    fullView,
  });
  propsRef.current = {
    rods,
    activeStep,
    stepProgress,
    focusRange,
    beadOpacity,
    hideBeads,
    showFingerGuides,
    cameraView,
    fullView,
  };

  // Build Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 300;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, -1.8, 5.4);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Warm studio lighting reminiscent of a real wooden study desk
    const ambient = new THREE.AmbientLight(0xfff4e2, 0.72);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff6e5, 1.45);
    keyLight.position.set(4, 6, 10);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9bd0ff, 0.55);
    rimLight.position.set(-6, -4, 6);
    scene.add(rimLight);

    const warmFill = new THREE.PointLight(0xffb454, 0.65, 25);
    warmFill.position.set(0, 1.5, 4.5);
    scene.add(warmFill);

    // ---- Build Authentic 23-Rod Tomoe Soroban ----
    const boardGroup = new THREE.Group();
    scene.add(boardGroup);

    // 1. Satin-lacquered Black Frame (黒枠) matching user's photo
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x16171a,
      roughness: 0.32,
      metalness: 0.12,
    });

    const topBar = new THREE.Mesh(
      new THREE.BoxGeometry(BOARD_WIDTH, FRAME_THICKNESS, FRAME_DEPTH),
      frameMat
    );
    topBar.position.set(0, TOP_INNER_Y + FRAME_THICKNESS / 2, 0);
    boardGroup.add(topBar);

    const botBar = new THREE.Mesh(
      new THREE.BoxGeometry(BOARD_WIDTH, FRAME_THICKNESS, FRAME_DEPTH),
      frameMat
    );
    botBar.position.set(0, BOT_INNER_Y - FRAME_THICKNESS / 2, 0);
    boardGroup.add(botBar);

    const sideHeight = BOARD_HEIGHT;
    const leftBar = new THREE.Mesh(
      new THREE.BoxGeometry(FRAME_THICKNESS * 1.15, sideHeight, FRAME_DEPTH),
      frameMat
    );
    leftBar.position.set(-BOARD_WIDTH / 2 + (FRAME_THICKNESS * 1.15) / 2, BOARD_CENTER_Y, 0);
    boardGroup.add(leftBar);

    const rightBar = new THREE.Mesh(
      new THREE.BoxGeometry(FRAME_THICKNESS * 1.15, sideHeight, FRAME_DEPTH),
      frameMat
    );
    rightBar.position.set(BOARD_WIDTH / 2 - (FRAME_THICKNESS * 1.15) / 2, BOARD_CENTER_Y, 0);
    boardGroup.add(rightBar);

    // Subtle dark recessed backing plane behind beads so beads pop clearly
    const backPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(BOARD_WIDTH - 0.5, TOP_INNER_Y - BOT_INNER_Y),
      new THREE.MeshStandardMaterial({
        color: 0x0c0e13,
        roughness: 0.92,
      })
    );
    backPlate.position.set(0, BOARD_CENTER_Y, -0.22);
    boardGroup.add(backPlate);

    // 2. Crisp White Divider Beam (白梁) from the user's Tomoe Soroban!
    const beamMat = new THREE.MeshStandardMaterial({
      color: 0xf4f1e8,
      roughness: 0.28,
      metalness: 0.04,
    });
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(BOARD_WIDTH - FRAME_THICKNESS * 1.6, 0.2, FRAME_DEPTH * 0.92),
      beamMat
    );
    beam.position.set(0, BEAM_Y, 0.02);
    boardGroup.add(beam);

    // Black positioning dots (定位点) on the white beam + white accent markers on black frame (like user's photo!)
    const dotMat = new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.4 });
    const centerDotMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x78350f,
      emissiveIntensity: 0.4,
      roughness: 0.3,
    });
    const frameDotMat = new THREE.MeshStandardMaterial({ color: 0xebe6da, roughness: 0.4 });

    DOT_RODS.forEach((rIdx) => {
      const x = rodIndexToX(rIdx);
      const isCenter = rIdx === UNITS_ROD;
      const dot = new THREE.Mesh(
        new THREE.CylinderGeometry(isCenter ? 0.058 : 0.045, isCenter ? 0.058 : 0.045, 0.02, 16),
        isCenter ? centerDotMat : dotMat
      );
      dot.rotation.x = Math.PI / 2;
      dot.position.set(x, BEAM_Y, FRAME_DEPTH * 0.47 + 0.01);
      boardGroup.add(dot);

      // Tiny white inlay dots along the outer black top & bottom rails (just like the user's photo!)
      const topDot = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 12), frameDotMat);
      topDot.rotation.x = Math.PI / 2;
      topDot.position.set(x, TOP_INNER_Y + FRAME_THICKNESS / 2, FRAME_DEPTH / 2 + 0.008);
      boardGroup.add(topDot);

      const botDot = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 12), frameDotMat);
      botDot.rotation.x = Math.PI / 2;
      botDot.position.set(x, BOT_INNER_Y - FRAME_THICKNESS / 2, FRAME_DEPTH / 2 + 0.008);
      boardGroup.add(botDot);
    });

    // 3. Bamboo Rods (竹軸)
    const rodMat = new THREE.MeshStandardMaterial({
      color: 0xc99c5e,
      roughness: 0.48,
      metalness: 0.05,
    });
    const rodGeo = new THREE.CylinderGeometry(0.042, 0.042, TOP_INNER_Y - BOT_INNER_Y + 0.1, 10);

    for (let r = 0; r < TOTAL_RODS; r++) {
      const rodMesh = new THREE.Mesh(rodGeo, rodMat);
      rodMesh.position.set(rodIndexToX(r), BOARD_CENTER_Y, 0);
      boardGroup.add(rodMesh);
    }

    // 4. Sharp Bicone Birch Beads (樺玉) using LatheGeometry for authentic soroban silhouette!
    const profilePoints = [
      new THREE.Vector2(0.055, -BEAD_HEIGHT / 2),
      new THREE.Vector2(0.115, -BEAD_HEIGHT / 2),
      new THREE.Vector2(BEAD_RADIUS, -0.025),
      new THREE.Vector2(BEAD_RADIUS, 0.025),
      new THREE.Vector2(0.115, BEAD_HEIGHT / 2),
      new THREE.Vector2(0.055, BEAD_HEIGHT / 2),
    ];
    const beadGeo = new THREE.LatheGeometry(profilePoints, 28);

    // Warm amber-brown Tomoe birch wood (樺玉)
    const normalBeadMat = new THREE.MeshStandardMaterial({
      color: 0xc77434,
      roughness: 0.34,
      metalness: 0.06,
      transparent: true,
      opacity: 1,
    });

    // Highlighted bead material for Thumb (親指 = warm golden-amber glow)
    const thumbGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffb733,
      emissive: 0xd97706,
      emissiveIntensity: 0.72,
      roughness: 0.22,
      metalness: 0.1,
      transparent: true,
      opacity: 1,
    });

    // Highlighted bead material for Index finger (人差し指 = crisp sky-cyan glow)
    const indexGlowMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.75,
      roughness: 0.22,
      metalness: 0.1,
      transparent: true,
      opacity: 1,
    });

    const heavenBeads: THREE.Mesh[] = [];
    const earthBeads: THREE.Mesh[][] = [];

    for (let r = 0; r < TOTAL_RODS; r++) {
      const x = rodIndexToX(r);
      const hBead = new THREE.Mesh(beadGeo, normalBeadMat);
      hBead.position.set(x, HEAVEN_INACTIVE_Y, 0);
      hBead.castShadow = true;
      hBead.receiveShadow = true;
      boardGroup.add(hBead);
      heavenBeads.push(hBead);

      const eList: THREE.Mesh[] = [];
      for (let b = 0; b < 4; b++) {
        const eBead = new THREE.Mesh(beadGeo, normalBeadMat);
        eBead.position.set(x, earthInactiveY(b), 0);
        eBead.castShadow = true;
        eBead.receiveShadow = true;
        boardGroup.add(eBead);
        eList.push(eBead);
      }
      earthBeads.push(eList);
    }

    // 5. Dynamic 3D Finger Direction Arrow Group
    const arrowGroup = new THREE.Group();
    scene.add(arrowGroup);

    sceneRefs.current = {
      renderer,
      scene,
      camera,
      heavenBeads,
      earthBeads,
      normalBeadMat,
      thumbGlowMat,
      indexGlowMat,
      arrowGroup,
      orbitOffset: { yaw: 0, pitch: 0 },
      targetCameraPos: new THREE.Vector3(0, -1.6, 5.2),
      targetLookAt: new THREE.Vector3(0, 0, 0),
      currentLookAt: new THREE.Vector3(0, 0, 0),
    };

    // Simple gentle drag-to-inspect orbit
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      sceneRefs.current.orbitOffset.yaw = Math.max(
        -0.55,
        Math.min(0.55, sceneRefs.current.orbitOffset.yaw + dx * 0.005)
      );
      sceneRefs.current.orbitOffset.pitch = Math.max(
        -0.45,
        Math.min(0.45, sceneRefs.current.orbitOffset.pitch + dy * 0.005)
      );
    };
    const onPointerUp = () => {
      dragging = false;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    // Resize observer for crisp mobile + desktop scaling
    const resizeObserver = new ResizeObserver(() => {
      if (!container || !sceneRefs.current.renderer || !sceneRefs.current.camera) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      sceneRefs.current.camera.aspect = w / h;
      sceneRefs.current.camera.updateProjectionMatrix();
      sceneRefs.current.renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Animation loop
    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const refs = sceneRefs.current;
      const p = propsRef.current;
      if (!refs.renderer || !refs.scene || !refs.camera) return;

      // Update bead materials opacity for Ghost Soroban (Air Soroban!)
      const targetOpacity = p.hideBeads ? 0 : Math.max(0, Math.min(1, p.beadOpacity));
      if (refs.normalBeadMat) {
        refs.normalBeadMat.opacity = targetOpacity;
        refs.normalBeadMat.visible = targetOpacity > 0.01;
      }
      if (refs.thumbGlowMat) {
        refs.thumbGlowMat.opacity = targetOpacity;
        refs.thumbGlowMat.visible = targetOpacity > 0.01;
      }
      if (refs.indexGlowMat) {
        refs.indexGlowMat.opacity = targetOpacity;
        refs.indexGlowMat.visible = targetOpacity > 0.01;
      }

      // Compute bead positions & highlights
      const beforeRods = p.activeStep ? p.activeStep.beforeRods : p.rods || createEmptyRods();
      const afterRods = p.activeStep ? p.activeStep.afterRods : p.rods || createEmptyRods();
      const eased = easeOutCubic(p.stepProgress);

      // Build fast lookup for moving beads
      const highlightMap = new Map<string, BeadMovement>();
      if (p.activeStep && p.showFingerGuides) {
        p.activeStep.movements.forEach((m) => {
          m.beadIndices.forEach((bi) => {
            highlightMap.set(`${m.rodIndex}-${m.beadType}-${bi}`, m);
          });
        });
      }

      for (let r = 0; r < TOTAL_RODS; r++) {
        const bv = beforeRods[r] || 0;
        const av = afterRods[r] || 0;

        // Heaven bead
        const bh = bv >= 5 ? HEAVEN_ACTIVE_Y : HEAVEN_INACTIVE_Y;
        const ah = av >= 5 ? HEAVEN_ACTIVE_Y : HEAVEN_INACTIVE_Y;
        const hMesh = refs.heavenBeads[r];
        if (hMesh) {
          hMesh.position.y = bh + (ah - bh) * eased;
          const move = highlightMap.get(`${r}-heaven-0`);
          if (move && refs.thumbGlowMat && refs.indexGlowMat) {
            hMesh.material = move.finger === 'thumb' ? refs.thumbGlowMat : refs.indexGlowMat;
          } else if (refs.normalBeadMat) {
            hMesh.material = refs.normalBeadMat;
          }
        }

        // Earth beads
        const be = bv % 5;
        const ae = av % 5;
        for (let b = 0; b < 4; b++) {
          const by = b < be ? earthActiveY(b) : earthInactiveY(b);
          const ay = b < ae ? earthActiveY(b) : earthInactiveY(b);
          const eMesh = refs.earthBeads[r]?.[b];
          if (eMesh) {
            eMesh.position.y = by + (ay - by) * eased;
            const move = highlightMap.get(`${r}-earth-${b}`);
            if (move && refs.thumbGlowMat && refs.indexGlowMat) {
              eMesh.material = move.finger === 'thumb' ? refs.thumbGlowMat : refs.indexGlowMat;
            } else if (refs.normalBeadMat) {
              eMesh.material = refs.normalBeadMat;
            }
          }
        }
      }

      // Gently pulse 3D arrows if visible
      if (refs.arrowGroup) {
        refs.arrowGroup.children.forEach((child) => {
          const baseZ = child.userData.baseZ ?? 0.56;
          const dir = child.userData.dir === 'up' ? 1 : -1;
          const baseY = child.userData.baseY ?? 0;
          child.position.y = baseY + Math.sin(elapsed * 5.2) * 0.08 * dir;
          child.position.z = baseZ;
        });
      }

      // Compute smart camera target (Full 23-rod view OR crisp zoomed working rods!)
      const aspect = refs.camera.aspect || 1.6;
      let centerX = 0;
      let spanWidth = 5 * ROD_SPACING;
      if (p.fullView) {
        centerX = 0;
        spanWidth = BOARD_WIDTH * 1.14;
      } else {
        const [minR, maxR] = p.focusRange;
        const xRight = rodIndexToX(minR);
        const xLeft = rodIndexToX(maxR);
        centerX = (xLeft + xRight) / 2;
        spanWidth = Math.max(4.6, Math.abs(xRight - xLeft) + 2.6);
      }

      const vFovRad = THREE.MathUtils.degToRad(refs.camera.fov);
      const distForHeight = (BOARD_HEIGHT * 1.24) / (2 * Math.tan(vFovRad / 2));
      const distForWidth = spanWidth / (2 * Math.tan(vFovRad / 2) * Math.max(0.55, aspect));
      const dist = Math.max(distForHeight, distForWidth);

      const basePitch = p.cameraView === 'top' ? 0.04 : -0.32;
      const pitch = basePitch + refs.orbitOffset.pitch;
      const yaw = refs.orbitOffset.yaw;

      const camX = centerX + Math.sin(yaw) * dist;
      const camY = BOARD_CENTER_Y + Math.sin(pitch) * dist;
      const camZ = Math.cos(yaw) * Math.cos(pitch) * dist;

      refs.targetCameraPos.set(camX, camY, camZ);
      refs.targetLookAt.set(centerX, BOARD_CENTER_Y + 0.05, 0);

      refs.camera.position.lerp(refs.targetCameraPos, 0.2);
      refs.currentLookAt.lerp(refs.targetLookAt, 0.2);
      refs.camera.lookAt(refs.currentLookAt);

      refs.renderer.render(refs.scene, refs.camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.dispose();
    };
  }, []);

  // Rebuild 3D floating direction arrows whenever activeStep / showFingerGuides changes
  useEffect(() => {
    const group = sceneRefs.current.arrowGroup;
    if (!group) return;

    // Clear previous arrows
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
    }

    if (!activeStep || !showFingerGuides || hideBeads) return;

    // For each distinct movement (rod + beadType), place a crisp 3D glowing chevron arrow!
    // Limit to 4 simultaneous arrows so sweep-clear stays clean
    const movesToShow = activeStep.movements.slice(0, 4);

    movesToShow.forEach((m) => {
      const arrowHolder = new THREE.Group();
      const x = rodIndexToX(m.rodIndex);
      const isThumb = m.finger === 'thumb';
      const color = isThumb ? 0xfbbf24 : 0x38bdf8;

      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.65,
        roughness: 0.25,
      });

      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.26, 16), mat);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.24, 12), mat);

      if (m.direction === 'up') {
        cone.position.y = 0.16;
        stem.position.y = -0.05;
      } else {
        cone.rotation.z = Math.PI;
        cone.position.y = -0.16;
        stem.position.y = 0.05;
      }

      arrowHolder.add(cone);
      arrowHolder.add(stem);

      const baseY = m.beadType === 'heaven' ? BEAM_Y + 0.65 : BEAM_Y - 0.85;
      arrowHolder.position.set(x, baseY, 0.62);
      arrowHolder.userData = { baseY, baseZ: 0.62, dir: m.direction };
      group.add(arrowHolder);
    });
  }, [activeStep, showFingerGuides, hideBeads]);

  const handleResetOrbit = () => {
    sceneRefs.current.orbitOffset = { yaw: 0, pitch: 0 };
    soundEngine.playUiTap();
  };

  return (
    <div className={`relative w-full overflow-hidden rounded-2xl border border-amber-500/20 bg-gradient-to-b from-[#171d2c] via-[#111622] to-[#0b0f18] ${className}`}>
      {/* Three.js Canvas Mount */}
      <div
        ref={containerRef}
        className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
        aria-label="3D巴そろばんモデル"
      />

      {/* Top-Left Brand / Legend Overlay */}
      {!compact && (
        <div className="pointer-events-none absolute top-2.5 left-3 flex max-w-[calc(100%-115px)] flex-wrap items-center gap-1.5">
          <span className="hidden rounded-full border border-amber-400/30 bg-black/55 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-amber-200 backdrop-blur-md sm:inline-block">
            巴そろばん 23桁 3D
          </span>
          {showFingerGuides && activeStep && (
            <span
              className={`truncate rounded-full border px-2.5 py-0.5 text-[11px] font-bold backdrop-blur-md ${
                activeStep.finger === 'thumb'
                  ? 'border-amber-400/50 bg-amber-500/25 text-amber-200'
                  : activeStep.finger === 'index'
                  ? 'border-sky-400/50 bg-sky-500/25 text-sky-200'
                  : 'border-emerald-400/50 bg-emerald-500/25 text-emerald-200'
              }`}
            >
              {activeStep.fingerLabel}
            </span>
          )}
        </div>
      )}

      {/* Top-Right Camera Controls */}
      {!compact && (
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setCameraView((v) => (v === 'angled' ? 'top' : 'angled'));
              soundEngine.playUiTap();
            }}
            className="flex items-center gap-1 rounded-lg border border-white/10 bg-black/55 px-2 py-1 text-[11px] font-medium text-slate-200 backdrop-blur-md transition hover:border-amber-400/40 hover:text-amber-200"
            title="視点を切り替え（斜め目線 / 真上）"
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{cameraView === 'angled' ? '斜め目線' : '真上'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFullView((f) => !f);
              soundEngine.playUiTap();
            }}
            className="flex items-center gap-1 rounded-lg border border-white/10 bg-black/55 px-2 py-1 text-[11px] font-medium text-slate-200 backdrop-blur-md transition hover:border-amber-400/40 hover:text-amber-200"
            title="全体23桁表示 / 手元ズーム切替"
          >
            {fullView ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{fullView ? '手元ズーム' : '全体23桁'}</span>
          </button>
          <button
            type="button"
            onClick={handleResetOrbit}
            className="rounded-lg border border-white/10 bg-black/55 p-1 text-slate-300 backdrop-blur-md transition hover:border-amber-400/40 hover:text-amber-200"
            title="角度をリセット"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Bottom Legend */}
      {!compact && showFingerGuides && (
        <div className="pointer-events-none absolute right-3 bottom-2 left-3 flex items-center justify-between text-[11px] text-slate-300/90">
          <div className="flex items-center gap-3 rounded-lg bg-black/45 px-2.5 py-1 backdrop-blur-sm">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
              親指（押し上げ）
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
              人差し指（下げ／5玉）
            </span>
          </div>
          <span className="hidden rounded-lg bg-black/45 px-2 py-1 text-slate-400 backdrop-blur-sm sm:inline">
            ドラッグで角度確認・中央の琥珀点が「一の位」
          </span>
        </div>
      )}
    </div>
  );
};
