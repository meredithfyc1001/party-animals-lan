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

export type StageMode = 'arena' | 'podium' | 'stadium';

export interface SceneAtmosphereTheme {
  key: string;
  topColor: string;
  midColor: string;
  horizonColor: string;
  sunColor: string;
  sunDir: [number, number, number];
  sunIntensity: number;
  fogNear: number;
  fogFar: number;
  envIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  sunLightIntensity: number;
  rimColor: string;
  rimIntensity: number;
}

/**
 * Unified 6-Scene Atmosphere & Sky Dome Theme Table:
 * Ensures sky dome horizon, scene.fog, scene.background, and PBR lights match seamlessly
 * with zero per-frame color reallocation.
 */
export function getSceneAtmosphereTheme(stageMode: StageMode, mapId: MapId): SceneAtmosphereTheme {
  if (stageMode === 'stadium') {
    return {
      key: 'stadium',
      topColor: '#1650C4',
      midColor: '#3BB6EB',
      horizonColor: '#CDEBF2',
      sunColor: '#FFE59E',
      sunDir: [0.32, 0.34, -0.88],
      sunIntensity: 0.28,
      fogNear: 48,
      fogFar: 142,
      envIntensity: 0.76,
      hemiSky: '#F5FBFF',
      hemiGround: '#3B8A57',
      hemiIntensity: 0.88,
      sunLightIntensity: 1.5,
      rimColor: '#FFE5B4',
      rimIntensity: 0.6,
    };
  }
  if (stageMode === 'podium') {
    return {
      key: 'podium',
      topColor: '#298AE8',
      midColor: '#7BD6FA',
      horizonColor: '#F4ECD8',
      sunColor: '#FFE6A8',
      sunDir: [0.4, 0.32, -0.86],
      sunIntensity: 0.25,
      fogNear: 45,
      fogFar: 138,
      envIntensity: 0.76,
      hemiSky: '#F5FBFF',
      hemiGround: '#80B8DE',
      hemiIntensity: 0.88,
      sunLightIntensity: 1.5,
      rimColor: '#FFD6A5',
      rimIntensity: 0.6,
    };
  }
  if (mapId === 'broken_ice') {
    return {
      key: 'arena:broken_ice',
      topColor: '#1C6DB8',
      midColor: '#74C7F0',
      horizonColor: '#DCF4FF',
      sunColor: '#E8FBFF',
      sunDir: [-0.32, 0.36, -0.88],
      sunIntensity: 0.18,
      fogNear: 45,
      fogFar: 138,
      envIntensity: 0.76,
      hemiSky: '#ECFAFF',
      hemiGround: '#5AA8D6',
      hemiIntensity: 0.84,
      sunLightIntensity: 1.42,
      rimColor: '#A8E6FF',
      rimIntensity: 0.6,
    };
  }
  if (mapId === 'office_desk') {
    return {
      key: 'arena:office_desk',
      topColor: '#F7F1E5',
      midColor: '#F3E2CA',
      horizonColor: '#EED3B3',
      sunColor: '#FFE5B2',
      sunDir: [-0.55, 0.42, -0.72],
      sunIntensity: 0.22,
      fogNear: 46,
      fogFar: 140,
      envIntensity: 0.68,
      hemiSky: '#FFF8EB',
      hemiGround: '#9E8B76',
      hemiIntensity: 0.82,
      sunLightIntensity: 1.45,
      rimColor: '#FFD5A5',
      rimIntensity: 0.56,
    };
  }
  if (mapId === 'black_hole') {
    return {
      key: 'arena:black_hole',
      topColor: '#060916',
      midColor: '#121636',
      horizonColor: '#241948',
      sunColor: '#B57BFF',
      sunDir: [-0.36, 0.25, -0.9],
      sunIntensity: 0.14,
      fogNear: 48,
      fogFar: 148,
      envIntensity: 0.88,
      hemiSky: '#B9D8FF',
      hemiGround: '#281E4A',
      hemiIntensity: 0.78,
      sunLightIntensity: 1.38,
      rimColor: '#C084FC',
      rimIntensity: 0.76,
    };
  }
  if (mapId === 'submarine') {
    return {
      key: 'arena:submarine',
      topColor: '#18578A',
      midColor: '#4D9AC0',
      horizonColor: '#9CD3E6',
      sunColor: '#FFF0C2',
      sunDir: [0.38, 0.28, -0.88],
      sunIntensity: 0.22,
      fogNear: 45,
      fogFar: 138,
      envIntensity: 0.78,
      hemiSky: '#CFE9FF',
      hemiGround: '#163D5C',
      hemiIntensity: 0.86,
      sunLightIntensity: 1.42,
      rimColor: '#7DD3FC',
      rimIntensity: 0.68,
    };
  }
  return {
    key: 'arena:cliffside',
    topColor: '#298AE8',
    midColor: '#7BD6FA',
    horizonColor: '#F4ECD8',
    sunColor: '#FFE6A8',
    sunDir: [0.42, 0.34, -0.84],
    sunIntensity: 0.24,
    fogNear: 45,
    fogFar: 138,
    envIntensity: 0.68,
    hemiSky: '#EBF7FF',
    hemiGround: '#74AED6',
    hemiIntensity: 0.84,
    sunLightIntensity: 1.48,
    rimColor: '#FFD2A6',
    rimIntensity: 0.58,
  };
}

/**
 * 1 Draw-Call Procedural 3-Band Gradient Sky Dome (0 texture lookups, ACES tone-mapped)
 */
function createGradientSkyDome(): {
  mesh: THREE.Mesh;
  applyTheme: (theme: SceneAtmosphereTheme) => void;
} {
  const uniforms = {
    uTopColor: { value: new THREE.Color('#298AE8') },
    uMidColor: { value: new THREE.Color('#7BD6FA') },
    uHorizonColor: { value: new THREE.Color('#F4ECD8') },
    uSunColor: { value: new THREE.Color('#FFE6A8') },
    uSunDir: { value: new THREE.Vector3(0.42, 0.34, -0.84).normalize() },
    uSunIntensity: { value: 0.24 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uSunIntensity;
      varying vec3 vDir;

      void main() {
        vec3 dir = normalize(vDir);
        float h = dir.y;
        // Calibrated so both elevated 38-deg combat camera (h in -0.65..-0.18)
        // and front-facing podium photo camera (h in -0.35..+0.25) display a vivid 3-band gradient!
        float tMid = smoothstep(-0.56, -0.18, h);
        float tTop = smoothstep(-0.22, 0.24, h);
        vec3 sky = mix(uHorizonColor, uMidColor, tMid);
        sky = mix(sky, uTopColor, tTop);

        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float sunGlow = pow(sunDot, 6.0) * uSunIntensity + pow(sunDot, 36.0) * (uSunIntensity * 0.55);
        sky += uSunColor * sunGlow;

        gl_FragColor = vec4(sky, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(195, 24, 16), mat);
  mesh.renderOrder = -1000;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;

  return {
    mesh,
    applyTheme(theme: SceneAtmosphereTheme) {
      uniforms.uTopColor.value.set(theme.topColor);
      uniforms.uMidColor.value.set(theme.midColor);
      uniforms.uHorizonColor.value.set(theme.horizonColor);
      uniforms.uSunColor.value.set(theme.sunColor);
      uniforms.uSunDir.value.set(theme.sunDir[0], theme.sunDir[1], theme.sunDir[2]).normalize();
      uniforms.uSunIntensity.value = theme.sunIntensity;
    },
  };
}

let cachedDioramaBalloonTex: THREE.CanvasTexture | null = null;
function getDioramaBalloonTexture(): THREE.CanvasTexture {
  if (cachedDioramaBalloonTex) return cachedDioramaBalloonTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const colors = ['#FF6B6B', '#FFF8EB', '#FFD166', '#FFF8EB', '#4ECDC4', '#FFF8EB'];
  const sw = 128 / colors.length;
  for (let i = 0; i < colors.length; i++) {
    ctx.fillStyle = colors[i];
    ctx.fillRect(i * sw, 0, sw + 1, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedDioramaBalloonTex = tex;
  return tex;
}

/**
 * Builds distant low-poly pastel floating islands, mini lighthouse & drifting hot-air balloons
 * framing Cliffside & Podium strictly in -Z and ±X (100% clear of +Z camera!).
 */
function buildCliffsideAndPodiumDiorama(): {
  group: THREE.Group;
  balloons: THREE.Group[];
} {
  const group = new THREE.Group();
  const balloons: THREE.Group[] = [];

  const rockWarmMat = new THREE.MeshStandardMaterial({
    color: '#D79E79',
    roughness: 0.9,
    flatShading: true,
  });
  const rockSoftMat = new THREE.MeshStandardMaterial({
    color: '#C78F72',
    roughness: 0.92,
    flatShading: true,
  });
  const grassMat = new THREE.MeshStandardMaterial({
    color: '#7DD48D',
    roughness: 0.82,
    flatShading: true,
  });
  const grassMintMat = new THREE.MeshStandardMaterial({
    color: '#9BE3A1',
    roughness: 0.85,
    flatShading: true,
  });
  const treeMat = new THREE.MeshStandardMaterial({
    color: '#52B788',
    roughness: 0.8,
    flatShading: true,
  });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#9C6644', roughness: 0.9 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#FFFDF7', roughness: 0.65 });
  const coralMat = new THREE.MeshStandardMaterial({ color: '#FF6B6B', roughness: 0.55 });
  const lanternMat = new THREE.MeshBasicMaterial({ color: '#FFF099' });

  const makeIsland = (x: number, y: number, z: number, rx: number, h: number, mint = false) => {
    const ig = new THREE.Group();
    ig.position.set(x, y, z);
    const under = new THREE.Mesh(
      new THREE.ConeGeometry(rx, h, 7),
      mint ? rockSoftMat : rockWarmMat
    );
    under.rotation.x = Math.PI;
    under.position.y = -h * 0.5;
    const top = new THREE.Mesh(
      new THREE.CylinderGeometry(rx * 1.02, rx * 0.96, 1.5, 7),
      mint ? grassMintMat : grassMat
    );
    top.position.y = 0.7;
    ig.add(under, top);
    group.add(ig);
    return ig;
  };

  const addMiniTree = (parent: THREE.Group, x: number, y: number, z: number, sc = 1) => {
    const t = new THREE.Group();
    t.position.set(x, y, z);
    t.scale.setScalar(sc);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 1.1, 6), trunkMat);
    tr.position.y = 0.55;
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), treeMat);
    crown.position.y = 1.5;
    t.add(tr, crown);
    parent.add(t);
  };

  // Island 1 (Back-Left -Z/-X): Floating Island with Mini Coastal Lighthouse!
  const isl1 = makeIsland(-28, -5.2, -34, 6.4, 10.5, false);
  addMiniTree(isl1, -2.8, 1.4, 1.0, 1.05);
  addMiniTree(isl1, -1.5, 1.4, -2.2, 0.85);
  const lh = new THREE.Group();
  lh.position.set(1.6, 1.4, -0.4);
  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 2.2, 10), whiteMat);
  lhBase.position.y = 1.1;
  const lhStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.86, 1.5, 10), coralMat);
  lhStripe.position.y = 2.95;
  const lhTop = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.76, 1.2, 10), whiteMat);
  lhTop.position.y = 4.3;
  const lhLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 10), lanternMat);
  lhLantern.position.y = 5.3;
  const lhRoof = new THREE.Mesh(new THREE.ConeGeometry(0.82, 1.0, 10), coralMat);
  lhRoof.position.y = 6.2;
  lh.add(lhBase, lhStripe, lhTop, lhLantern, lhRoof);
  isl1.add(lh);

  // Island 2 (Back-Right -Z/+X): Pastel Floating Sky-Island with Miniature Waterfall Ribbon
  const isl2 = makeIsland(30, -4.2, -36, 7.2, 11.5, true);
  addMiniTree(isl2, 2.2, 1.4, -1.4, 1.15);
  addMiniTree(isl2, -2.4, 1.4, -1.8, 0.9);
  const waterfall = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 15.0),
    new THREE.MeshBasicMaterial({
      color: '#B5F3FF',
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  waterfall.position.set(-2.0, -6.5, 5.5);
  waterfall.rotation.y = -0.35;
  isl2.add(waterfall);

  // Island 3 (Far-North -Z): Soft Twin-Peak Pastel Horizon Archipelago behind Podium & Cliffside
  const isl3 = makeIsland(2, -9.5, -52, 11.5, 10.5, false);
  const peakA = new THREE.Mesh(new THREE.ConeGeometry(5.6, 7.6, 6), rockSoftMat);
  peakA.position.set(-4.0, 4.6, -1.2);
  const peakB = new THREE.Mesh(new THREE.ConeGeometry(4.4, 5.8, 6), grassMintMat);
  peakB.position.set(4.2, 3.6, 0.4);
  isl3.add(peakA, peakB);

  // Flanking Sea Stacks on West & East (kept strictly away from +Z camera!)
  makeIsland(-42, -8.5, -10, 5.6, 9.8, true);
  makeIsland(43, -7.8, -12, 5.8, 10.2, false);

  // 3 Slowly Drifting Pastel Hot-Air Balloons framed visibly across both Combat & Podium views
  const balloonMat = new THREE.MeshStandardMaterial({
    map: getDioramaBalloonTexture(),
    roughness: 0.45,
  });
  const basketMat = new THREE.MeshStandardMaterial({ color: '#9C6644', roughness: 0.85 });
  const cordMat = new THREE.MeshBasicMaterial({ color: '#FFF3DA' });
  const balloonSpecs: [number, number, number, number, string][] = [
    [-16, -0.5, -28, 1.45, '#FF758F'],
    [18, 0.2, -31, 1.55, '#4CC9F0'],
    [-30, -1.2, -14, 1.35, '#FFD166'],
  ];

  for (let i = 0; i < balloonSpecs.length; i++) {
    const [bx, by, bz, sc, tint] = balloonSpecs[i];
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    bg.scale.setScalar(sc);

    const envMat = i === 0 ? balloonMat : new THREE.MeshStandardMaterial({ color: tint, roughness: 0.42 });
    const env = new THREE.Mesh(new THREE.SphereGeometry(1.45, 14, 12), envMat);
    env.scale.set(1.0, 1.2, 1.0);
    env.position.y = 1.6;
    const stripeRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.42, 0.14, 6, 16),
      whiteMat
    );
    stripeRing.rotation.x = Math.PI / 2;
    stripeRing.position.y = 1.65;
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.55, 0.68), basketMat);
    basket.position.y = -0.65;
    const cordL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 4), cordMat);
    cordL.position.set(-0.24, 0.15, 0);
    const cordR = cordL.clone();
    cordR.position.x = 0.24;

    bg.add(env, stripeRing, basket, cordL, cordR);
    bg.userData = { baseX: bx, baseY: by, phase: i * 2.15 + 0.6 };
    group.add(bg);
    balloons.push(bg);
  }

  // Strictly guarantee zero shadow map overhead on all distant diorama meshes
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = false;
      obj.receiveShadow = false;
    }
  });

  return { group, balloons };
}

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

      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(px + 5, py + 5, step - 10, 5);
      ctx.fillRect(px + 5, py + 5, 5, step - 10);
      ctx.fillStyle = 'rgba(175, 130, 82, 0.28)';
      ctx.fillRect(px + 5, py + step - 10, step - 10, 5);
      ctx.fillRect(px + step - 10, py + 5, 5, step - 10);

      ctx.strokeStyle = isLight ? 'rgba(210, 175, 128, 0.14)' : 'rgba(170, 120, 68, 0.16)';
      ctx.lineWidth = 2;
      for (let s = 18; s < step - 16; s += 20) {
        ctx.beginPath();
        ctx.moveTo(px + 12, py + s);
        ctx.lineTo(px + step - 12, py + s + ((gx + gy + s) % 5) - 2);
        ctx.stroke();
      }

      bCtx.fillStyle = isLight ? '#C8C8C8' : '#B4B4B4';
      bCtx.fillRect((px + 6) * bs, (py + 6) * bs, (step - 12) * bs, (step - 12) * bs);
      bCtx.strokeStyle = '#E8E8E8';
      bCtx.lineWidth = 2;
      bCtx.strokeRect((px + 8) * bs, (py + 8) * bs, (step - 16) * bs, (step - 16) * bs);
    }
  }

  const cx = size / 2;
  const cy = size / 2;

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
  setStageMode: (mode: StageMode) => void;
  setQualityMode: (mode: 'high' | 'low') => void;
  updateSkyPosition: (camPos: THREE.Vector3) => void;
  update: (
    time: number,
    dt?: number,
    mapState?: MapDynamicSnapshot,
    trophyGoalZones?: TrophyGoalZoneSnapshot[],
    highlightTeamId?: number | null
  ) => void;
}

/**
 * Builds the 1-Draw-Call Gradient Sky Dome, Dynamic-Theme Arenas, Distant Dioramas
 * and Festive 3-Tier Podium Stage for instant transitions across all 6 scenes!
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

  // 1 Draw-Call Gradient Sky Dome following camera.position
  const skyDome = createGradientSkyDome();
  root.add(skyDome.mesh);

  // Shared Cliffside & Podium Distant Diorama (floating islands, mini lighthouse, hot-air balloons)
  const cliffDiorama = buildCliffsideAndPodiumDiorama();
  root.add(cliffDiorama.group);

  root.add(trophyGoalVisuals.group, podiumGroup);

  let currentQualityMode: 'high' | 'low' = 'low';

  const ensureCliffsideArena = (): THREE.Group => {
    if (arenaGroup) return arenaGroup;
    arenaGroup = new THREE.Group();
    const size = ARENA_HALF_SIZE * 2;
    const { map: cliffsideTexture, bumpMap: cliffsideBump } = createCliffsideFloorTextures(maxAnisotropy);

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

  // 3. Festive 3-Tier Podium Stage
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

  const trimFront = new THREE.Mesh(new THREE.BoxGeometry(stageW + 0.16, 0.18, 0.16), stageTrimMat);
  trimFront.position.set(0, -0.06, PODIUM_STAGE_HALF_Z);
  const trimBack = trimFront.clone();
  trimBack.position.z = -PODIUM_STAGE_HALF_Z;
  const trimLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, stageD + 0.16), stageTrimMat);
  trimLeft.position.set(-PODIUM_STAGE_HALF_X, -0.06, 0);
  const trimRight = trimLeft.clone();
  trimRight.position.x = PODIUM_STAGE_HALF_X;
  podiumGroup.add(trimFront, trimBack, trimLeft, trimRight);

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

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(b.halfX * 2 + 0.08, 0.08, b.halfZ * 2 + 0.08),
      stageTrimMat
    );
    cap.position.set(b.x, b.height - 0.03, b.z);
    podiumGroup.add(cap);
  }

  const archMat = new THREE.MeshStandardMaterial({
    color: '#FFF4D4',
    emissive: '#FFE08A',
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.22, 12, 36, Math.PI), archMat);
  arch.position.set(0, 0, -2.55);
  podiumGroup.add(arch);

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
  const sea = new THREE.Mesh(new THREE.CircleGeometry(155, 48), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -18;
  sea.castShadow = false;
  sea.receiveShadow = false;
  root.add(sea);

  const clouds: THREE.Group[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    roughness: 0.95,
    emissive: '#EBF7FF',
    emissiveIntensity: 0.18,
  });

  const cloudPositions: [number, number, number, number][] = [
    [-26, -3.2, -22, 1.45],
    [27, -2.2, -24, 1.65],
    [-31, 2.5, 4, 1.25],
    [31, 1.5, 6, 1.35],
    [0, -3.5, -34, 1.95],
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
      p.castShadow = false;
      p.receiveShadow = false;
      cg.add(p);
    }
    cg.userData.baseY = cy;
    cg.userData.phase = Math.random() * Math.PI * 2;
    root.add(cg);
    clouds.push(cg);
  }

  let activeMap: MapId | null = null;
  let currentStageMode: StageMode = 'arena';
  let lastSkyThemeKey = '';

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

    const showCliffVista = currentStageMode === 'podium' || (isArena && (activeMap === 'cliffside' || activeMap === null));
    sea.visible = showCliffVista;
    cliffDiorama.group.visible = showCliffVista;

    const showClouds =
      !isArena || (activeMap !== 'black_hole' && activeMap !== 'office_desk');
    for (const cg of clouds) {
      cg.visible = showClouds;
    }

    const theme = getSceneAtmosphereTheme(currentStageMode, activeMap ?? 'cliffside');
    if (theme.key !== lastSkyThemeKey) {
      lastSkyThemeKey = theme.key;
      skyDome.applyTheme(theme);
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
    setStageMode(mode: StageMode) {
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
    updateSkyPosition(camPos: THREE.Vector3) {
      skyDome.mesh.position.copy(camPos);
    },
    update(
      time: number,
      dt = 0.016,
      mapState?: MapDynamicSnapshot,
      trophyGoalZones?: TrophyGoalZoneSnapshot[],
      highlightTeamId?: number | null
    ) {
      for (const cg of clouds) {
        if (!cg.visible) continue;
        cg.position.y = cg.userData.baseY + Math.sin(time * 0.45 + cg.userData.phase) * 0.45;
      }
      if (cliffDiorama.group.visible) {
        for (const bg of cliffDiorama.balloons) {
          const ph = bg.userData.phase as number;
          bg.position.y = (bg.userData.baseY as number) + Math.sin(time * 0.65 + ph) * 0.95;
          bg.position.x = (bg.userData.baseX as number) + Math.sin(time * 0.22 + ph) * 1.8;
          bg.rotation.z = Math.sin(time * 0.55 + ph) * 0.04;
        }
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
