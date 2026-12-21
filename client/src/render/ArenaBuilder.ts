import * as THREE from 'three';
import {
  ARENA_HALF_SIZE,
  ARENA_THICKNESS,
  ARENA_TOP_Y,
  PODIUM_BLOCKS,
  PODIUM_STAGE_HALF_X,
  PODIUM_STAGE_HALF_Z,
  PODIUM_STAGE_THICKNESS,
} from '@shared/constants';
import type { MapDynamicSnapshot, MapId, TrophyGoalZoneSnapshot } from '@shared/protocol';
import { BlackHoleVisuals } from './BlackHoleVisuals';
import { BrokenIceVisuals } from './BrokenIceVisuals';
import { OfficeDeskVisuals } from './OfficeDeskVisuals';
import { TrophyGoalVisuals } from './TrophyGoalVisuals';

function createCliffsideFloorTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Classic Cliffside Sunshine Arena (Phase 1 signature look!)
  ctx.fillStyle = '#FFF5E1';
  ctx.fillRect(0, 0, size, size);

  const cells = 10;
  const step = size / cells;
  for (let gx = 0; gx < cells; gx++) {
    for (let gy = 0; gy < cells; gy++) {
      ctx.fillStyle = (gx + gy) % 2 === 0 ? '#FFF3D6' : '#F6E4C1';
      ctx.fillRect(gx * step, gy * step, step, step);
    }
  }

  const cx = size / 2;
  const cy = size / 2;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.22, 0, Math.PI * 2);
  ctx.strokeStyle = '#FF9F68';
  ctx.lineWidth = 18;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 198, 128, 0.35)';
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 145, 84, 0.42)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 16, 46, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  const toes = [
    [-46, -24],
    [-16, -42],
    [16, -42],
    [46, -24],
  ];
  for (const [tx, ty] of toes) {
    ctx.beginPath();
    ctx.ellipse(cx + tx, cy + ty, 17, 21, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const border = 46;
  ctx.save();
  ctx.lineWidth = border;
  ctx.strokeStyle = '#FF7E67';
  ctx.strokeRect(border / 2, border / 2, size - border, size - border);
  ctx.strokeStyle = '#FFE69A';
  ctx.setLineDash([42, 42]);
  ctx.lineWidth = 22;
  ctx.strokeRect(border / 2, border / 2, size - border, size - border);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createRankBadgeTexture(label: string, bg: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  ctx.beginPath();
  ctx.arc(128, 128, 86, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.font = '900 120px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 134);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface ArenaSceneHandle {
  group: THREE.Group;
  podiumGroup: THREE.Group;
  clouds: THREE.Group[];
  setMapTheme: (mapId: MapId) => void;
  setStageMode: (mode: 'arena' | 'podium') => void;
  update: (
    time: number,
    dt?: number,
    mapState?: MapDynamicSnapshot,
    trophyGoalZones?: TrophyGoalZoneSnapshot[],
    highlightTeamId?: number | null
  ) => void;
}

/**
 * Builds both the Main Dynamic-Theme Cliffside Arena and the Festive 3-Tier Podium Stage
 * so switching seamlessly between Last Stand rounds and Post-Match Podium Brawl is instant!
 */
export function buildTestArena(): ArenaSceneHandle {
  const root = new THREE.Group();
  const arenaGroup = new THREE.Group();
  const brokenIceVisuals = new BrokenIceVisuals();
  const officeDeskVisuals = new OfficeDeskVisuals();
  const blackHoleVisuals = new BlackHoleVisuals();
  const trophyGoalVisuals = new TrophyGoalVisuals();
  const podiumGroup = new THREE.Group();
  podiumGroup.visible = false;
  root.add(
    arenaGroup,
    brokenIceVisuals.group,
    officeDeskVisuals.group,
    blackHoleVisuals.group,
    trophyGoalVisuals.group,
    podiumGroup
  );

  const size = ARENA_HALF_SIZE * 2;
  const cliffsideTexture = createCliffsideFloorTexture();

  // 1. Main cliffside deck top + layered island skirt
  const topMat = new THREE.MeshStandardMaterial({
    map: cliffsideTexture,
    roughness: 0.72,
    metalness: 0.02,
  });
  const sideMat = new THREE.MeshStandardMaterial({
    color: '#D89E72',
    roughness: 0.85,
  });
  const bottomMat = new THREE.MeshStandardMaterial({
    color: '#A7724E',
    roughness: 0.9,
  });

  const deckGeo = new THREE.BoxGeometry(size, ARENA_THICKNESS, size);
  const deckMesh = new THREE.Mesh(deckGeo, [
    sideMat,
    sideMat,
    topMat,
    bottomMat,
    sideMat,
    sideMat,
  ]);
  deckMesh.position.set(0, ARENA_TOP_Y - ARENA_THICKNESS / 2, 0);
  deckMesh.receiveShadow = true;
  deckMesh.castShadow = true;
  arenaGroup.add(deckMesh);

  const underRockGeo = new THREE.ConeGeometry(ARENA_HALF_SIZE * 1.15, 5.5, 4);
  const underRockMat = new THREE.MeshStandardMaterial({
    color: '#B57F59',
    roughness: 0.92,
    flatShading: true,
  });
  const underRock = new THREE.Mesh(underRockGeo, underRockMat);
  underRock.rotation.x = Math.PI;
  underRock.rotation.y = Math.PI / 4;
  underRock.position.set(0, -ARENA_THICKNESS - 2.7, 0);
  arenaGroup.add(underRock);

  // Grab-able rounded cliff rim bumper lip
  const rimMat = new THREE.MeshStandardMaterial({
    color: '#FFCE5C',
    roughness: 0.55,
  });
  const rimRadius = 0.14;
  const edgeGeos: [number, number, number, number, number, number][] = [
    [0, -0.05, ARENA_HALF_SIZE, 0, 0, Math.PI / 2],
    [0, -0.05, -ARENA_HALF_SIZE, 0, 0, Math.PI / 2],
    [ARENA_HALF_SIZE, -0.05, 0, Math.PI / 2, 0, 0],
    [-ARENA_HALF_SIZE, -0.05, 0, Math.PI / 2, 0, 0],
  ];
  const barGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, size, 12);
  for (const [x, y, z, rx, ry, rz] of edgeGeos) {
    const bar = new THREE.Mesh(barGeo, rimMat);
    bar.position.set(x, y, z);
    bar.rotation.set(rx, ry, rz);
    bar.receiveShadow = true;
    bar.castShadow = true;
    arenaGroup.add(bar);
  }

  // 2. Four corner bumper bollards (matching server physics cylinder colliders!)
  const cornerOffset = ARENA_HALF_SIZE - 0.85;
  const bollardColors = ['#FF6B6B', '#4ECDC4', '#FFD166', '#9B89F5'];
  const corners: [number, number][] = [
    [-cornerOffset, -cornerOffset],
    [cornerOffset, -cornerOffset],
    [-cornerOffset, cornerOffset],
    [cornerOffset, cornerOffset],
  ];
  const whiteBandMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.45 });

  corners.forEach(([cx, cz], idx) => {
    const postGroup = new THREE.Group();
    postGroup.position.set(cx, ARENA_TOP_Y, cz);

    const colMat = new THREE.MeshStandardMaterial({
      color: bollardColors[idx],
      roughness: 0.45,
    });
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.38, 0.78, 20), colMat);
    cyl.position.y = 0.39;
    cyl.castShadow = true;
    cyl.receiveShadow = true;
    postGroup.add(cyl);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.35, 18, 12), colMat);
    cap.scale.set(1, 0.45, 1);
    cap.position.y = 0.78;
    cap.castShadow = true;
    postGroup.add(cap);

    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.365, 0.365, 0.14, 20), whiteBandMat);
    stripe.position.y = 0.5;
    postGroup.add(stripe);

    arenaGroup.add(postGroup);
  });

  // 3. Festive 3-Tier Podium Stage (matching Rapier3D PODIUM_STAGE & PODIUM_BLOCKS!)
  const stageW = PODIUM_STAGE_HALF_X * 2;
  const stageD = PODIUM_STAGE_HALF_Z * 2;
  const carpetMat = new THREE.MeshStandardMaterial({ color: '#E63956', roughness: 0.78 });
  const stageTrimMat = new THREE.MeshStandardMaterial({
    color: '#FFD147',
    roughness: 0.35,
    metalness: 0.35,
  });
  const stageSideMat = new THREE.MeshStandardMaterial({ color: '#392B58', roughness: 0.7 });

  const stageMesh = new THREE.Mesh(
    new THREE.BoxGeometry(stageW, PODIUM_STAGE_THICKNESS, stageD),
    [stageSideMat, stageSideMat, carpetMat, stageSideMat, stageSideMat, stageSideMat]
  );
  stageMesh.position.set(0, -PODIUM_STAGE_THICKNESS / 2, 0);
  stageMesh.receiveShadow = true;
  stageMesh.castShadow = true;
  podiumGroup.add(stageMesh);

  // Gold stage rim trim
  const trimFront = new THREE.Mesh(new THREE.BoxGeometry(stageW + 0.16, 0.18, 0.16), stageTrimMat);
  trimFront.position.set(0, -0.06, PODIUM_STAGE_HALF_Z);
  const trimBack = trimFront.clone();
  trimBack.position.z = -PODIUM_STAGE_HALF_Z;
  const trimLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, stageD + 0.16), stageTrimMat);
  trimLeft.position.set(-PODIUM_STAGE_HALF_X, -0.06, 0);
  const trimRight = trimLeft.clone();
  trimRight.position.x = PODIUM_STAGE_HALF_X;
  podiumGroup.add(trimFront, trimBack, trimLeft, trimRight);

  // Three physical stepped podium blocks!
  const badgeFgs: Record<number, string> = { 1: '#8A4E00', 2: '#3B4D61', 3: '#6B2F0E' };
  for (const b of PODIUM_BLOCKS) {
    const badgeTex = createRankBadgeTexture(b.label, b.color, badgeFgs[b.rank] ?? '#333');
    const blockMat = new THREE.MeshStandardMaterial({
      color: b.color,
      roughness: 0.38,
      metalness: b.rank === 1 ? 0.32 : 0.18,
    });
    const frontFaceMat = new THREE.MeshStandardMaterial({
      map: badgeTex,
      roughness: 0.35,
      metalness: 0.15,
    });
    const blockMesh = new THREE.Mesh(
      new THREE.BoxGeometry(b.halfX * 2, b.height, b.halfZ * 2),
      [blockMat, blockMat, blockMat, blockMat, frontFaceMat, blockMat]
    );
    blockMesh.position.set(b.x, b.height / 2, b.z);
    blockMesh.castShadow = true;
    blockMesh.receiveShadow = true;
    podiumGroup.add(blockMesh);

    // Top plush gold/white cap trim
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(b.halfX * 2 + 0.08, 0.08, b.halfZ * 2 + 0.08),
      stageTrimMat
    );
    cap.position.set(b.x, b.height - 0.03, b.z);
    podiumGroup.add(cap);
  }

  // Festive celebration arch & colorful confetti behind the podium!
  const archMat = new THREE.MeshStandardMaterial({
    color: '#FFF4D4',
    emissive: '#FFE08A',
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.22, 12, 36, Math.PI), archMat);
  arch.position.set(0, 0, -2.55);
  podiumGroup.add(arch);

  // Colorful party bulbs along the arch
  const bulbColors = ['#FF5964', '#FFE74C', '#35A7FF', '#2EC4B6', '#FF9F1C', '#C77DFF'];
  for (let i = 0; i <= 10; i++) {
    const angle = (i / 10) * Math.PI;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 10),
      new THREE.MeshStandardMaterial({
        color: bulbColors[i % bulbColors.length],
        emissive: bulbColors[i % bulbColors.length],
        emissiveIntensity: 0.55,
      })
    );
    bulb.position.set(Math.cos(angle) * 4.4, Math.sin(angle) * 4.4, -2.35);
    podiumGroup.add(bulb);
  }

  // Floating celebration confetti meshes in podium scene
  const confetti: THREE.Mesh[] = [];
  const confettiGeo = new THREE.PlaneGeometry(0.22, 0.14);
  for (let i = 0; i < 42; i++) {
    const cm = new THREE.Mesh(
      confettiGeo,
      new THREE.MeshBasicMaterial({
        color: bulbColors[i % bulbColors.length],
        side: THREE.DoubleSide,
      })
    );
    const baseX = (Math.random() - 0.5) * 11;
    const baseY = 1.2 + Math.random() * 5.0;
    const baseZ = (Math.random() - 0.5) * 6.5;
    cm.position.set(baseX, baseY, baseZ);
    cm.userData = { baseY, phase: Math.random() * Math.PI * 2, speed: 0.8 + Math.random() * 1.4 };
    podiumGroup.add(cm);
    confetti.push(cm);
  }

  // 4. Shared sunny ocean + floating cartoon clouds
  const seaMat = new THREE.MeshStandardMaterial({
    color: '#67D5F5',
    roughness: 0.35,
    metalness: 0.08,
  });
  const sea = new THREE.Mesh(new THREE.CircleGeometry(140, 48), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -18;
  root.add(sea);

  const clouds: THREE.Group[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    roughness: 0.95,
    emissive: '#EBF7FF',
    emissiveIntensity: 0.18,
  });

  const cloudPositions: [number, number, number, number][] = [
    [-18, -3.5, -14, 1.3],
    [19, -2.5, -16, 1.5],
    [-22, 2.5, 8, 1.1],
    [22, 1.2, 10, 1.25],
    [0, -4.5, -24, 1.8],
    [-12, -5.5, 22, 1.4],
    [15, -4.8, 20, 1.3],
  ];

  for (const [cx, cy, cz, scale] of cloudPositions) {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    cg.scale.setScalar(scale);
    const puffs: [number, number, number, number][] = [
      [0, 0, 0, 1.6],
      [-1.3, -0.25, 0.2, 1.2],
      [1.35, -0.2, -0.1, 1.25],
      [0.4, 0.6, 0.3, 1.05],
      [-0.5, 0.45, -0.3, 0.95],
    ];
    for (const [px, py, pz, r] of puffs) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), cloudMat);
      p.position.set(px, py, pz);
      cg.add(p);
    }
    cg.userData.baseY = cy;
    cg.userData.phase = Math.random() * Math.PI * 2;
    root.add(cg);
    clouds.push(cg);
  }

  let activeMap: MapId = 'cliffside';
  let currentStageMode: 'arena' | 'podium' = 'arena';

  const applyVisibility = () => {
    const isArena = currentStageMode === 'arena';
    podiumGroup.visible = !isArena;
    arenaGroup.visible = isArena && activeMap === 'cliffside';
    brokenIceVisuals.group.visible = isArena && activeMap === 'broken_ice';
    officeDeskVisuals.group.visible = isArena && activeMap === 'office_desk';
    blackHoleVisuals.group.visible = isArena && activeMap === 'black_hole';
    sea.visible = !isArena || activeMap === 'cliffside';
    const showClouds = !isArena || activeMap !== 'black_hole';
    for (const cg of clouds) {
      cg.visible = showClouds;
    }
  };
  applyVisibility();

  return {
    group: root,
    podiumGroup,
    clouds,
    setMapTheme(mapId: MapId) {
      if (mapId === activeMap) return;
      activeMap = mapId;
      seaMat.color.set(
        mapId === 'broken_ice' ? '#3694C9' : mapId === 'office_desk' ? '#96C7E8' : '#67D5F5'
      );
      applyVisibility();
    },
    setStageMode(mode: 'arena' | 'podium') {
      currentStageMode = mode;
      applyVisibility();
    },
    update(
      time: number,
      dt = 0.016,
      mapState?: MapDynamicSnapshot,
      trophyGoalZones?: TrophyGoalZoneSnapshot[],
      highlightTeamId?: number | null
    ) {
      for (const cg of clouds) {
        cg.position.y = cg.userData.baseY + Math.sin(time * 0.45 + cg.userData.phase) * 0.45;
      }
      if (currentStageMode === 'arena') {
        if (activeMap === 'broken_ice') {
          brokenIceVisuals.update(mapState?.brokenIce, time, dt);
        } else if (activeMap === 'office_desk') {
          officeDeskVisuals.update(mapState?.officeDesk, time, dt);
        } else if (activeMap === 'black_hole') {
          blackHoleVisuals.update(mapState?.blackHole, time, dt);
        }
        trophyGoalVisuals.update(trophyGoalZones, time, highlightTeamId);
      } else {
        trophyGoalVisuals.update(undefined, time, null);
      }
      if (podiumGroup.visible) {
        for (const cm of confetti) {
          cm.position.y =
            cm.userData.baseY + Math.sin(time * cm.userData.speed + cm.userData.phase) * 0.45;
          cm.rotation.x = time * 2.2 + cm.userData.phase;
          cm.rotation.y = time * 1.7 + cm.userData.phase;
        }
      }
    },
  };
}
