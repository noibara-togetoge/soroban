import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { THEME_COLORS } from '../data/gardenItems';
import { GardenSlotState, StudyThemeId } from '../types';

interface Terrarium3DProps {
  slots: GardenSlotState[];
  selectedSlot: number;
  onSelectSlot: (slotIndex: number) => void;
  activeTheme: StudyThemeId;
  /** Increment to trigger happy water sparkle burst on selectedSlot */
  waterBurstNonce?: number;
  className?: string;
}

// 8 placement coordinates on a cozy two-tier cedar/walnut garden desk tray
const SLOT_POSITIONS: [number, number, number][] = [
  [-2.4, 0.16, 0.9],
  [-0.8, 0.16, 0.9],
  [0.8, 0.16, 0.9],
  [2.4, 0.16, 0.9],
  [-2.4, 0.42, -0.9],
  [-0.8, 0.42, -0.9],
  [0.8, 0.42, -0.9],
  [2.4, 0.42, -0.9],
];

/**
 * Procedurally creates charming, stylized 3D plants (4 visible growth stages!) and Japanese study decor.
 */
function buildItemMesh(itemId: string, stage: number): THREE.Group {
  const g = new THREE.Group();
  const s = 0.55 + stage * 0.2; // scale boost across stages 0..3

  // Common ceramic pot builder
  const addPot = (color = 0x3b3a3e, radiusTop = 0.36, height = 0.28) => {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(radiusTop, radiusTop * 0.72, height, 18),
      new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.08 })
    );
    pot.position.y = height / 2;
    pot.castShadow = true;
    pot.receiveShadow = true;
    g.add(pot);

    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(radiusTop * 0.88, radiusTop * 0.88, 0.04, 16),
      new THREE.MeshStandardMaterial({ color: 0x3d2b1f, roughness: 0.95 })
    );
    soil.position.y = height - 0.01;
    g.add(soil);
    return height;
  };

  if (itemId === 'plant_kokedama') {
    // Moss ball on small ceramic saucer
    const saucer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.28, 0.07, 18),
      new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.4 })
    );
    saucer.position.y = 0.035;
    g.add(saucer);

    const moss = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 16, 14),
      new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.92 })
    );
    moss.scale.set(1, 0.85, 1);
    moss.position.y = 0.26;
    moss.castShadow = true;
    g.add(moss);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x52b788, roughness: 0.5 });
    const leafCount = stage === 0 ? 1 : stage === 1 ? 3 : stage === 2 ? 6 : 10;
    for (let i = 0; i < leafCount; i++) {
      const angle = (i / leafCount) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.28 * s, 6), leafMat);
      blade.position.set(Math.cos(angle) * 0.09, 0.45 + (i % 2) * 0.07, Math.sin(angle) * 0.09);
      blade.rotation.z = Math.cos(angle) * 0.35;
      blade.rotation.x = Math.sin(angle) * 0.35;
      g.add(blade);
    }
    if (stage >= 3) {
      // Dewdrop glow pearl!
      const flower = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.08, 1),
        new THREE.MeshStandardMaterial({ color: 0xa7f3d0, emissive: 0x34d399, emissiveIntensity: 0.8 })
      );
      flower.position.set(0, 0.78, 0);
      g.add(flower);
    }
    return g;
  }

  if (itemId === 'plant_gajumaru') {
    const h = addPot(0xe5e0d5, 0.35, 0.28);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8d6e63, roughness: 0.85 });
    // Iconic thick split Gajumaru roots!
    const root1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.34 * s, 10), trunkMat);
    root1.position.set(-0.07, h + 0.14 * s, 0.03);
    root1.rotation.z = -0.22;
    g.add(root1);
    const root2 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.32 * s, 10), trunkMat);
    root2.position.set(0.08, h + 0.14 * s, -0.02);
    root2.rotation.z = 0.25;
    g.add(root2);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.55 });
    const puffs = stage === 0 ? 1 : stage === 1 ? 3 : stage === 2 ? 5 : 8;
    for (let i = 0; i < puffs; i++) {
      const a = (i / puffs) * Math.PI * 2;
      const r = i === 0 ? 0 : 0.16 * s;
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15 * s, 1), leafMat);
      puff.position.set(Math.cos(a) * r, h + 0.34 * s + (i % 2) * 0.08, Math.sin(a) * r);
      puff.castShadow = true;
      g.add(puff);
    }
    return g;
  }

  if (itemId === 'plant_succulent') {
    const h = addPot(0xc27857, 0.32, 0.24);
    const rings = stage + 1;
    for (let ring = 0; ring < rings; ring++) {
      const count = 5 + ring * 2;
      const mat = new THREE.MeshStandardMaterial({
        color: ring === rings - 1 && stage >= 2 ? 0x2dd4bf : 0x14b8a6,
        roughness: 0.4,
      });
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + ring * 0.4;
        const petal = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18 + ring * 0.04, 6), mat);
        petal.position.set(Math.cos(a) * (0.06 + ring * 0.055), h + 0.08 + ring * 0.02, Math.sin(a) * (0.06 + ring * 0.055));
        petal.rotation.z = -Math.cos(a) * (0.35 + ring * 0.22);
        petal.rotation.x = Math.sin(a) * (0.35 + ring * 0.22);
        g.add(petal);
      }
    }
    if (stage >= 3) {
      const bloom = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.6 })
      );
      bloom.position.set(0, h + 0.35, 0);
      g.add(bloom);
    }
    return g;
  }

  if (itemId === 'plant_kuromatsu' || itemId === 'plant_sakura' || itemId === 'plant_maple') {
    const potColor = itemId === 'plant_sakura' ? 0x475569 : itemId === 'plant_maple' ? 0x1e293b : 0x27272a;
    const h = addPot(potColor, 0.42, 0.2);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });

    // Graceful curved bonsai trunk
    const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.095, 0.35 * s, 10), trunkMat);
    t1.position.set(-0.04, h + 0.15 * s, 0);
    t1.rotation.z = 0.28;
    g.add(t1);

    const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.065, 0.34 * s, 10), trunkMat);
    t2.position.set(0.06, h + 0.38 * s, 0.03);
    t2.rotation.z = -0.35;
    g.add(t2);

    const foliageColor =
      itemId === 'plant_sakura'
        ? stage >= 2
          ? 0xf9a8d4
          : 0xfbcfe8
        : itemId === 'plant_maple'
        ? stage >= 2
          ? 0xea580c
          : 0x84cc16
        : 0x166534;

    const foliageEmissive = itemId === 'plant_sakura' && stage >= 3 ? 0xec4899 : 0x000000;
    const foliageMat = new THREE.MeshStandardMaterial({
      color: foliageColor,
      emissive: foliageEmissive,
      emissiveIntensity: stage >= 3 ? 0.25 : 0,
      roughness: 0.65,
    });

    const pads = stage === 0 ? 1 : stage === 1 ? 2 : stage === 2 ? 4 : 6;
    const padOffsets: [number, number, number][] = [
      [0.12, 0.56, 0.04],
      [-0.18, 0.42, -0.05],
      [0.26, 0.46, -0.08],
      [0.0, 0.68, 0.08],
      [-0.1, 0.58, 0.14],
      [0.18, 0.62, -0.14],
    ];
    for (let i = 0; i < pads; i++) {
      const [ox, oy, oz] = padOffsets[i];
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.16 * s, 12, 10), foliageMat);
      pad.scale.set(1.25, 0.68, 1.15);
      pad.position.set(ox * s, h + oy * s, oz * s);
      pad.castShadow = true;
      g.add(pad);
    }
    return g;
  }

  if (itemId === 'plant_monstera') {
    const h = addPot(0xf1f5f9, 0.34, 0.3);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.38, side: THREE.DoubleSide });
    const count = 2 + stage * 2;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.42 * s, 6), stemMat);
      stem.position.set(Math.cos(a) * 0.08, h + 0.18 * s, Math.sin(a) * 0.08);
      stem.rotation.z = -Math.cos(a) * 0.35;
      stem.rotation.x = Math.sin(a) * 0.35;
      g.add(stem);

      const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.16 * s, 7), leafMat);
      leaf.position.set(Math.cos(a) * 0.22 * s, h + 0.38 * s, Math.sin(a) * 0.22 * s);
      leaf.rotation.x = -Math.PI / 3;
      leaf.rotation.z = a;
      g.add(leaf);
    }
    return g;
  }

  if (itemId === 'plant_orchid') {
    const h = addPot(0x1e293b, 0.32, 0.26);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.35 });
    for (let i = 0; i < 3; i++) {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.11), leafMat);
      leaf.position.set(Math.cos(i * 2.1) * 0.14, h + 0.05, Math.sin(i * 2.1) * 0.14);
      leaf.rotation.y = i * 2.1;
      leaf.rotation.z = 0.25;
      g.add(leaf);
    }
    if (stage >= 1) {
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.02, 0.6 * s, 8),
        new THREE.MeshStandardMaterial({ color: 0x15803d })
      );
      stem.position.set(0, h + 0.3 * s, 0);
      stem.rotation.z = -0.15;
      g.add(stem);
    }
    const blooms = stage === 0 ? 0 : stage === 1 ? 1 : stage === 2 ? 3 : 5;
    const petalMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef3c7,
      emissiveIntensity: stage >= 3 ? 0.3 : 0.1,
      roughness: 0.25,
    });
    for (let i = 0; i < blooms; i++) {
      const bloom = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 1), petalMat);
      bloom.scale.set(1.2, 0.9, 0.5);
      bloom.position.set(0.06 + i * 0.035, h + (0.34 + i * 0.1) * s, (i % 2 === 0 ? 1 : -1) * 0.06);
      g.add(bloom);
    }
    return g;
  }

  // ---- Decor Items ----
  if (itemId === 'decor_andon') {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.65 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.46), woodMat);
    base.position.y = 0.035;
    g.add(base);

    const paper = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.56, 0.36),
      new THREE.MeshStandardMaterial({
        color: 0xfff3d6,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.95,
        roughness: 0.5,
      })
    );
    paper.position.y = 0.35;
    g.add(paper);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.48), woodMat);
    cap.position.y = 0.66;
    g.add(cap);

    const light = new THREE.PointLight(0xffb347, 1.4, 3.8);
    light.position.set(0, 0.4, 0);
    g.add(light);
    return g;
  }

  if (itemId === 'decor_stone_lantern') {
    const stone = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.95 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.36, 8), stone);
    post.position.y = 0.18;
    g.add(post);
    const fire = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.18, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.85 })
    );
    fire.position.y = 0.44;
    g.add(fire);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.2, 6), stone);
    roof.position.y = 0.6;
    g.add(roof);
    return g;
  }

  if (itemId === 'decor_tea_set') {
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.05, 0.48),
      new THREE.MeshStandardMaterial({ color: 0x4a2e1b, roughness: 0.5 })
    );
    tray.position.y = 0.025;
    g.add(tray);

    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.13, 0.2, 18),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.35 })
    );
    bowl.position.set(-0.11, 0.15, 0);
    g.add(bowl);

    const matcha = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.165, 0.02, 16),
      new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.6 })
    );
    matcha.position.set(-0.11, 0.24, 0);
    g.add(matcha);

    const whisk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.07, 0.24, 12),
      new THREE.MeshStandardMaterial({ color: 0xd6b072, roughness: 0.7 })
    );
    whisk.position.set(0.17, 0.16, 0.04);
    g.add(whisk);
    return g;
  }

  if (itemId === 'decor_crystal') {
    const crysMat = new THREE.MeshStandardMaterial({
      color: 0xa78bfa,
      emissive: 0x6d28d9,
      emissiveIntensity: 0.45,
      roughness: 0.15,
      metalness: 0.2,
    });
    const specs: [number, number, number, number, number][] = [
      [0, 0.28, 0, 0.11, 0.56],
      [-0.14, 0.2, 0.08, 0.08, 0.4],
      [0.14, 0.22, -0.06, 0.085, 0.44],
      [0.05, 0.16, 0.14, 0.07, 0.32],
    ];
    specs.forEach(([x, y, z, r, h], idx) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), crysMat);
      m.position.set(x, y, z);
      m.rotation.z = (idx - 1.5) * 0.18;
      g.add(m);
    });
    return g;
  }

  if (itemId === 'decor_maneki') {
    const porcelain = new THREE.MeshStandardMaterial({ color: 0xfafaf9, roughness: 0.2 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), porcelain);
    body.scale.set(1, 1.15, 0.95);
    body.position.y = 0.24;
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 14), porcelain);
    head.position.y = 0.52;
    g.add(head);
    const earGeo = new THREE.ConeGeometry(0.055, 0.11, 4);
    const e1 = new THREE.Mesh(earGeo, porcelain);
    e1.position.set(-0.09, 0.68, 0);
    e1.rotation.z = 0.25;
    g.add(e1);
    const e2 = new THREE.Mesh(earGeo, porcelain);
    e2.position.set(0.09, 0.68, 0);
    e2.rotation.z = -0.25;
    g.add(e2);
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.025, 8, 18),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 })
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.4;
    g.add(collar);
    const koban = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.2 })
    );
    koban.rotation.x = Math.PI / 2;
    koban.position.set(0, 0.26, 0.2);
    g.add(koban);
    return g;
  }

  // decor_karesansui (Mini Zen Sand Garden)
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.08, 0.56),
    new THREE.MeshStandardMaterial({ color: 0x27201a, roughness: 0.6 })
  );
  frame.position.y = 0.04;
  g.add(frame);
  const sand = new THREE.Mesh(
    new THREE.BoxGeometry(0.66, 0.05, 0.46),
    new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.95 })
  );
  sand.position.y = 0.065;
  g.add(sand);
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.12, 0),
    new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 })
  );
  rock.scale.set(1.2, 0.8, 0.9);
  rock.position.set(-0.1, 0.14, 0.02);
  g.add(rock);
  return g;
}

export const Terrarium3D: React.FC<Terrarium3DProps> = ({
  slots,
  selectedSlot,
  onSelectSlot,
  activeTheme,
  waterBurstNonce = 0,
  className = 'h-[290px] sm:h-[360px]',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const refs = useRef<{
    scene: THREE.Scene | null;
    camera: THREE.PerspectiveCamera | null;
    renderer: THREE.WebGLRenderer | null;
    itemsGroup: THREE.Group | null;
    padMeshes: THREE.Mesh[];
    ambientLight: THREE.AmbientLight | null;
    keyLight: THREE.DirectionalLight | null;
    accentLight: THREE.PointLight | null;
    particlesGroup: THREE.Group | null;
    yaw: number;
  }>({
    scene: null,
    camera: null,
    renderer: null,
    itemsGroup: null,
    padMeshes: [],
    ambientLight: null,
    keyLight: null,
    accentLight: null,
    particlesGroup: null,
    yaw: 0,
  });

  const onSelectRef = useRef(onSelectSlot);
  onSelectRef.current = onSelectSlot;

  // Initialize Three.js garden scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const w = container.clientWidth || 640;
    const h = container.clientHeight || 340;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 100);
    camera.position.set(0, 3.7, 5.9);
    camera.lookAt(0, 0.35, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xfff5e4, 1.15);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfff7e6, 1.65);
    keyLight.position.set(4, 7, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const accentLight = new THREE.PointLight(0x7dd3fc, 0.95, 18);
    accentLight.position.set(-4, 3.2, 4);
    scene.add(accentLight);

    // ---- Cozy Wooden Botanical Study Shelf / Desk Tray ----
    const woodDark = new THREE.MeshStandardMaterial({ color: 0x3b2a1f, roughness: 0.62 });
    const woodWarm = new THREE.MeshStandardMaterial({ color: 0x5c402d, roughness: 0.58 });
    const mossFloor = new THREE.MeshStandardMaterial({ color: 0x1d3b2c, roughness: 0.92 });

    // Main lower desk tray
    const baseTray = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.26, 3.6), woodDark);
    baseTray.position.set(0, 0, 0);
    baseTray.receiveShadow = true;
    scene.add(baseTray);

    // Soft mossy garden bed inlay
    const bed = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.06, 3.2), mossFloor);
    bed.position.set(0, 0.14, 0);
    bed.receiveShadow = true;
    scene.add(bed);

    // Raised back tier wooden shelf (for slots 4..7)
    const backShelf = new THREE.Mesh(new THREE.BoxGeometry(6.7, 0.26, 1.45), woodWarm);
    backShelf.position.set(0, 0.28, -0.88);
    backShelf.castShadow = true;
    backShelf.receiveShadow = true;
    scene.add(backShelf);

    // Interactive slot coaster pads (8 spots)
    const padMeshes: THREE.Mesh[] = [];
    SLOT_POSITIONS.forEach(([x, y, z], idx) => {
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.5, 0.045, 24),
        new THREE.MeshStandardMaterial({
          color: 0x2a3342,
          emissive: 0x000000,
          emissiveIntensity: 0.3,
          roughness: 0.5,
        })
      );
      pad.position.set(x, y + 0.01, z);
      pad.receiveShadow = true;
      pad.userData = { slotIndex: idx };
      scene.add(pad);
      padMeshes.push(pad);
    });

    const itemsGroup = new THREE.Group();
    scene.add(itemsGroup);

    const particlesGroup = new THREE.Group();
    scene.add(particlesGroup);

    refs.current = {
      scene,
      camera,
      renderer,
      itemsGroup,
      padMeshes,
      ambientLight,
      keyLight,
      accentLight,
      particlesGroup,
      yaw: 0,
    };

    // Pointer click raycast for selecting slots + gentle drag rotate
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let dragging = false;
    let lastX = 0;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      downX = e.clientX;
      downY = e.clientY;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      refs.current.yaw = Math.max(-0.55, Math.min(0.55, refs.current.yaw + dx * 0.005));
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) < 8 && refs.current.camera) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, refs.current.camera);
        const hits = raycaster.intersectObjects(refs.current.padMeshes, false);
        if (hits.length > 0) {
          const idx = hits[0].object.userData.slotIndex;
          if (typeof idx === 'number') {
            onSelectRef.current(idx);
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const ro = new ResizeObserver(() => {
      if (!container || !refs.current.renderer || !refs.current.camera) return;
      const cw = container.clientWidth;
      const ch = container.clientHeight;
      if (cw <= 0 || ch <= 0) return;
      refs.current.camera.aspect = cw / ch;
      refs.current.camera.updateProjectionMatrix();
      refs.current.renderer.setSize(cw, ch);
    });
    ro.observe(container);

    let animId = 0;
    const clock = new THREE.Clock();

    const loop = () => {
      animId = requestAnimationFrame(loop);
      const t = clock.getElapsedTime();
      const r = refs.current;
      if (!r.renderer || !r.scene || !r.camera) return;

      // Responsive framing: ensure all 8 pads & full 7.2-unit tray fit crisply on mobile AND desktop!
      const vFovRad = THREE.MathUtils.degToRad(r.camera.fov);
      const aspect = Math.max(0.6, r.camera.aspect || 1.6);
      const neededForWidth = 8.4 / (2 * Math.tan(vFovRad / 2) * aspect);
      const dist = Math.max(6.2, neededForWidth);
      const camHeight = dist * 0.56;
      const targetX = Math.sin(r.yaw) * dist;
      const targetZ = Math.cos(r.yaw) * dist;
      r.camera.position.lerp(new THREE.Vector3(targetX, camHeight, targetZ), 0.14);
      r.camera.lookAt(0, 0.35, -0.05);

      // Subtle living sway on placed items
      if (r.itemsGroup) {
        r.itemsGroup.children.forEach((child, idx) => {
          child.rotation.y = Math.sin(t * 0.9 + idx) * 0.04;
        });
      }

      // Animate water/sparkle burst particles
      if (r.particlesGroup) {
        for (let i = r.particlesGroup.children.length - 1; i >= 0; i--) {
          const p = r.particlesGroup.children[i];
          p.position.y += 0.025;
          p.position.x += p.userData.vx || 0;
          p.position.z += p.userData.vz || 0;
          p.userData.life -= 0.022;
          p.scale.setScalar(Math.max(0.01, p.userData.life));
          if (p.userData.life <= 0) {
            r.particlesGroup.remove(p);
          }
        }
      }

      r.renderer.render(r.scene, r.camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      renderer.dispose();
    };
  }, []);

  // Update theme lighting
  useEffect(() => {
    const theme = THEME_COLORS[activeTheme] || THEME_COLORS.theme_morning;
    if (refs.current.ambientLight) refs.current.ambientLight.color.setHex(theme.ambient);
    if (refs.current.keyLight) {
      refs.current.keyLight.color.setHex(theme.key);
      refs.current.keyLight.intensity = theme.keyIntensity;
    }
    if (refs.current.accentLight) refs.current.accentLight.color.setHex(theme.accent);
  }, [activeTheme]);

  // Rebuild placed items & highlight selected pad
  useEffect(() => {
    const group = refs.current.itemsGroup;
    if (!group) return;
    while (group.children.length > 0) group.remove(group.children[0]);

    slots.forEach((slot, idx) => {
      const pad = refs.current.padMeshes[idx];
      if (pad) {
        const mat = pad.material as THREE.MeshStandardMaterial;
        if (idx === selectedSlot) {
          mat.color.setHex(0x10b981);
          mat.emissive.setHex(0x059669);
          mat.emissiveIntensity = 0.65;
        } else if (slot.itemId) {
          mat.color.setHex(0x3a4458);
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        } else {
          mat.color.setHex(0x232b3b);
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
      }

      if (slot.itemId) {
        const [x, y, z] = SLOT_POSITIONS[idx];
        const mesh = buildItemMesh(slot.itemId, slot.stage);
        mesh.position.set(x, y + 0.03, z);
        group.add(mesh);
      }
    });
  }, [slots, selectedSlot]);

  // Water sparkle burst
  useEffect(() => {
    if (waterBurstNonce <= 0 || !refs.current.particlesGroup) return;
    const [x, y, z] = SLOT_POSITIONS[selectedSlot] || [0, 0.2, 0];
    const pMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x34d399,
      emissiveIntensity: 0.9,
    });
    const geo = new THREE.OctahedronGeometry(0.06, 0);
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(geo, pMat);
      const a = (i / 12) * Math.PI * 2;
      m.position.set(x + Math.cos(a) * 0.15, y + 0.35, z + Math.sin(a) * 0.15);
      m.userData = {
        vx: Math.cos(a) * 0.015,
        vz: Math.sin(a) * 0.015,
        life: 1.0,
      };
      refs.current.particlesGroup.add(m);
    }
  }, [waterBurstNonce, selectedSlot]);

  const themeStyle = THEME_COLORS[activeTheme] || THEME_COLORS.theme_morning;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-emerald-500/25 ${className}`}
      style={{
        background: `linear-gradient(180deg, ${themeStyle.bgTop} 0%, ${themeStyle.bgBot} 100%)`,
      }}
    >
      <div ref={containerRef} className="h-full w-full cursor-grab touch-none active:cursor-grabbing" />
      <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2">
        <span className="rounded-full border border-emerald-400/35 bg-black/55 px-3 py-1 text-xs font-bold text-emerald-200 backdrop-blur-md">
          🌿 枯れない箱庭 3D
        </span>
        <span className="hidden rounded-full border border-white/10 bg-black/45 px-2.5 py-1 text-[11px] text-slate-300 backdrop-blur-md sm:inline">
          台座をクリックして選択・ドラッグで回転
        </span>
      </div>
    </div>
  );
};
