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
import { StadiumVisuals } from './StadiumVisuals';
import { SubmarineVisuals } from './SubmarineVisuals';
import { TrophyGoalVisuals } from './TrophyGoalVisuals';

function createCliffsideFloorTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  // Logical 2048 layout rasterized at lightweight 1024x1024 (bump 512x512)
  const size = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  const bSize = 1024;
  const bCanvas = document.createElement('canvas');
  bCanvas.width = 512;
  bCanvas.height = 512;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.scale(0.5, 0.5);
  const bs = bSize / size;

  // 2K Warm Sunlit Stone-Brick & Inlaid Timber Checkerboard Arena
  ctx.fillStyle = '#F2DFC0';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#484848';
  bCtx.fillRect(0, 0, bSize, bSize);

  const cells = 12;
  const step = size / cells;
  for (let gx = 0; gx < cells; gx++) {
    for (let gy = 0; gy < cells; gy++) {
      const px = gx * step;
      const py = gy * step;
      const isLight = (gx + gy) % 2 === 0;

      // Recessed mortar grout gap around each beveled slab
      const g = ctx.createLinearGradient(px, py, px + step, py + step);
      if (isLight) {
        g.addColorStop(0, '#FFF8E7');
        g.addColorStop(1, '#F7E7C8');
      } else {
        g.addColorStop(0, '#F5DFB6');
        g.addColorStop(1, '#E9CCA0');
      }
      ctx.fillStyle = g;
      ctx.fillRect(px + 5, py + 5, step - 10, step - 10);

      // Subtle bevel highlight (top/left) & bevel shadow (bottom/right)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(px + 5, py + 5, step - 10, 5);
      ctx.fillRect(px + 5, py + 5, 5, step - 10);
      ctx.fillStyle = 'rgba(175, 130, 82, 0.28)';
      ctx.fillRect(px + 5, py + step - 10, step - 10, 5);
      ctx.fillRect(px + step - 10, py + 5, 5, step - 10);

      // Delicate stone speckle & wood-inlay grain strokes inside tile
      ctx.strokeStyle = isLight ? 'rgba(210, 175, 128, 0.14)' : 'rgba(170, 120, 68, 0.16)';
      ctx.lineWidth = 2;
      for (let s = 18; s < step - 16; s += 20) {
        ctx.beginPath();
        ctx.moveTo(px + 12, py + s);
        ctx.lineTo(px + step - 12, py + s + ((gx + gy + s) % 5) - 2);
        ctx.stroke();
      }

      // Bump height plateau with beveled edge
      bCtx.fillStyle = isLight ? '#C8C8C8' : '#B4B4B4';
      bCtx.fillRect((px + 6) * bs, (py + 6) * bs, (step - 12) * bs, (step - 12) * bs);
      bCtx.strokeStyle = '#E8E8E8';
      bCtx.lineWidth = 2;
      bCtx.strokeRect((px + 8) * bs, (py + 8) * bs, (step - 16) * bs, (step - 16) * bs);
    }
  }

  const cx = size / 2;
  const cy = size / 2;

  // Carved Center Paw Medallion
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.21, 0, Math.PI * 2);
  ctx.strokeStyle = '#FF9B62';
  ctx.lineWidth = 32;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.19, 0, Math.PI * 2);
  ctx.strokeStyle = '#FFF5DD';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.155, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 198, 128, 0.34)';
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 138, 74, 0.44)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 32, 92, 72, 0, 0, Math.PI * 2);
  ctx.fill();
  const toes = [
    [-92, -48],
    [-32, -84],
    [32, -84],
    [92, -48],
  ];
  for (const [tx, ty] of toes) {
    ctx.beginPath();
    ctx.ellipse(cx + tx, cy + ty, 34, 42, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp coral & golden dashed cliff warning border
  const border = 84;
  ctx.save();
  ctx.lineWidth = border;
  ctx.strokeStyle = '#FF7E67';
  ctx.strokeRect(border / 2, border / 2, size - border, size - border);
  ctx.strokeStyle = '#FFE69A';
  ctx.setLineDash([76, 76]);
  ctx.lineWidth = 38;
  ctx.strokeRect(border / 2, border / 2, size - border, size - border);
  ctx.restore();

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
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
  setStageMode: (mode: 'arena' | 'podium' | 'stadium') => void;
  setQualityMode: (mode: 'high' | 'low') => void;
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
export function buildTestArena(maxAnisotropy = 4): ArenaSceneHandle {
  const root = new THREE.Group();
  let arenaGroup: THREE.Group | null = null;
  let brokenIceVisuals: BrokenIceVisuals | null = null;
  let officeDeskVisuals: OfficeDeskVisuals | null = null;
  let blackHoleVisuals: BlackHoleVisuals | null = null;
  let submarineVisuals: SubmarineVisuals | null = null;
  let stadiumVisuals: StadiumVisuals | null = null;
  const trophyGoalVisuals = new TrophyGoalVisuals();
  const podiumGroup = new THREE.Group();
  podiumGroup.visible = false;
  root.add(trophyGoalVisuals.group, podiumGroup);

  let currentQualityMode: 'high' | 'low' = 'low';

  const ensureCliffsideArena = (): THREE.Group => {
    if (arenaGroup) return arenaGroup;
    arenaGroup = new THREE.Group();
    const size = ARENA_HALF_SIZE * 2;
    const { map: cliffsideTexture, bumpMap: cliffsideBump } = createCliffsideFloorTextures(maxAnisotropy);

    // 1. Main cliffside deck top + layered island skirt (1K beveled stone/timber + bump!)
    const topMat = new THREE.MeshStandardMaterial({
      map: cliffsideTexture,
      bumpMap: cliffsideBump,
      bumpScale: 0.032,
      roughness: 0.62,
      metalness: 0.04,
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

      arenaGroup!.add(postGroup);
    });

    root.add(arenaGroup);
    return arenaGroup;
  };

  const ensureBrokenIce = (): BrokenIceVisuals => {
    if (!brokenIceVisuals) {
      brokenIceVisuals = new BrokenIceVisuals(maxAnisotropy);
      brokenIceVisuals.setQualityMode(currentQualityMode);
      root.add(brokenIceVisuals.group);
    }
    return brokenIceVisuals;
  };

  const ensureOfficeDesk = (): OfficeDeskVisuals => {
    if (!officeDeskVisuals) {
      officeDeskVisuals = new OfficeDeskVisuals(maxAnisotropy);
      officeDeskVisuals.setQualityMode(currentQualityMode);
      root.add(officeDeskVisuals.group);
    }
    return officeDeskVisuals;
  };

  const ensureBlackHole = (): BlackHoleVisuals => {
    if (!blackHoleVisuals) {
      blackHoleVisuals = new BlackHoleVisuals(maxAnisotropy);
      blackHoleVisuals.setQualityMode(currentQualityMode);
      root.add(blackHoleVisuals.group);
    }
    return blackHoleVisuals;
  };

  const ensureSubmarine = (): SubmarineVisuals => {
    if (!submarineVisuals) {
      submarineVisuals = new SubmarineVisuals(maxAnisotropy);
      submarineVisuals.setQualityMode(currentQualityMode);
      root.add(submarineVisuals.group);
    }
    return submarineVisuals;
  };

  const ensureStadium = (): StadiumVisuals => {
    if (!stadiumVisuals) {
      stadiumVisuals = new StadiumVisuals(maxAnisotropy);
      root.add(stadiumVisuals.group);
    }
    return stadiumVisuals;
  };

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
    [-24, -3.5, -19, 1.45],
    [25, -2.5, -21, 1.65],
    [-28, 2.5, 11, 1.25],
    [28, 1.2, 13, 1.35],
    [0, -4.5, -30, 1.95],
    [-16, -5.5, 27, 1.5],
    [19, -4.8, 26, 1.4],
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

  let activeMap: MapId | null = null;
  let currentStageMode: 'arena' | 'podium' | 'stadium' = 'arena';

  const applyVisibility = () => {
    const isArena = currentStageMode === 'arena';
    const isStadium = currentStageMode === 'stadium';
    podiumGroup.visible = currentStageMode === 'podium';

    if (isStadium) {
      ensureStadium();
    } else if (isArena && activeMap) {
      if (activeMap === 'cliffside') ensureCliffsideArena();
      else if (activeMap === 'broken_ice') ensureBrokenIce();
      else if (activeMap === 'office_desk') ensureOfficeDesk();
      else if (activeMap === 'black_hole') ensureBlackHole();
      else if (activeMap === 'submarine') ensureSubmarine();
    }

    if (stadiumVisuals) stadiumVisuals.group.visible = isStadium;
    if (arenaGroup) arenaGroup.visible = isArena && activeMap === 'cliffside';
    if (brokenIceVisuals) brokenIceVisuals.group.visible = isArena && activeMap === 'broken_ice';
    if (officeDeskVisuals) officeDeskVisuals.group.visible = isArena && activeMap === 'office_desk';
    if (blackHoleVisuals) blackHoleVisuals.group.visible = isArena && activeMap === 'black_hole';
    if (submarineVisuals) submarineVisuals.group.visible = isArena && activeMap === 'submarine';

    sea.visible = currentStageMode === 'podium' || (isArena && activeMap === 'cliffside');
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
    setStageMode(mode: 'arena' | 'podium' | 'stadium') {
      if (mode === currentStageMode) return;
      currentStageMode = mode;
      applyVisibility();
    },
    setQualityMode(mode: 'high' | 'low') {
      currentQualityMode = mode;
      const low = mode === 'low';
      brokenIceVisuals?.setQualityMode(mode);
      officeDeskVisuals?.setQualityMode(mode);
      blackHoleVisuals?.setQualityMode(mode);
      submarineVisuals?.setQualityMode(mode);
      confetti.forEach((cm, idx) => {
        cm.visible = !low || idx % 3 === 0;
      });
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
          brokenIceVisuals?.update(mapState?.brokenIce, time, dt);
        } else if (activeMap === 'office_desk') {
          officeDeskVisuals?.update(mapState?.officeDesk, time, dt);
        } else if (activeMap === 'black_hole') {
          blackHoleVisuals?.update(mapState?.blackHole, time, dt);
        } else if (activeMap === 'submarine') {
          submarineVisuals?.update(mapState?.submarine, time, dt);
        }
        trophyGoalVisuals.update(trophyGoalZones, time, highlightTeamId);
      } else if (currentStageMode === 'stadium') {
        stadiumVisuals?.update(time);
        trophyGoalVisuals.update(undefined, time, null);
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
