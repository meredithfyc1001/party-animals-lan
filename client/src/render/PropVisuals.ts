import * as THREE from 'three';
import {
  ARENA_HALF_SIZE,
  BLACK_HOLE_HALF_SIZE,
  ICE_WATER_Y,
  OFFICE_DESK_HALF_X,
  OFFICE_DESK_HALF_Z,
  PODIUM_BLOCKS,
  PODIUM_STAGE_HALF_X,
  PODIUM_STAGE_HALF_Z,
  STADIUM_GOAL_DEPTH,
  STADIUM_HALF_X,
  STADIUM_HALF_Z,
  SUBMARINE_BOW_PLATFORM_X,
  SUBMARINE_BOW_PLATFORM_Y,
  SUBMARINE_HALF_X,
  SUBMARINE_HALF_Z,
  SUBMARINE_TOWER_HALF_X,
  SUBMARINE_TOWER_HALF_Z,
  SUBMARINE_TOWER_HEIGHT,
  SUBMARINE_WATER_Y,
} from '@shared/constants';
import type { MapId, PropKind } from '@shared/protocol';

export interface PropVisualUpdateOpts {
  pos?: THREE.Vector3;
  mapId?: MapId;
  stageMode?: 'arena' | 'podium' | 'stadium';
  deckOffsetY?: number;
  fuseRatio?: number;
  balloonActive?: boolean;
  held?: boolean;
  coopTeamId?: number | null;
  tugOfWar?: boolean;
  grabberCount?: number;
  isGoldenBomb?: boolean;
  shockChargeRatio?: number;
  shockSuperShot?: boolean;
}

export interface PropVisual {
  root: THREE.Object3D;
  shadowBlob: THREE.Mesh;
  kind: PropKind;
  updateVisual: (opts: PropVisualUpdateOpts, time: number) => void;
  dispose: () => void;
}

// =========================================================================
// Module-Level Singleton Caches (NEVER disposed in individual PropVisual.dispose!)
// =========================================================================
let cachedPropShadowTex: THREE.CanvasTexture | null = null;
let cachedPropShadowGeo: THREE.PlaneGeometry | null = null;
let cachedAirdropWoodTex: THREE.CanvasTexture | null = null;
const cachedBalloonStripeTexMap = new Map<string, THREE.CanvasTexture>();
let cachedCardboardCrateTex: THREE.CanvasTexture | null = null;
let cachedBeachBallTex: THREE.CanvasTexture | null = null;
let cachedTaserHazardTex: THREE.CanvasTexture | null = null;
let cachedSaltedFishTex: THREE.CanvasTexture | null = null;
let cachedAmericanoSleeveTex: THREE.CanvasTexture | null = null;
let cachedBobaTeaTex: THREE.CanvasTexture | null = null;
let cachedBobaStickerTex: THREE.CanvasTexture | null = null;
let cachedBananaPetalGeo: THREE.BufferGeometry | null = null;
let cachedBombFuseGeo: THREE.TubeGeometry | null = null;
let cachedKeyboardKeycapMats: {
  esc: THREE.MeshStandardMaterial;
  enter: THREE.MeshStandardMaterial;
  yellow: THREE.MeshStandardMaterial;
  cyan: THREE.MeshStandardMaterial;
  purple: THREE.MeshStandardMaterial;
  white: THREE.MeshStandardMaterial;
} | null = null;

const UP_VEC = new THREE.Vector3(0, 1, 0);

/** 128x128 Smooth Radial Quadratic-Falloff Prop Contact AO Shadow Texture */
function getPropContactShadowTexture(): THREE.CanvasTexture {
  if (cachedPropShadowTex) return cachedPropShadowTex;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 1, half, half, half - 1);
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const alpha = Math.max(0, 0.92 * (1 - t) * (1 - t));
    grad.addColorStop(t, `rgba(18, 26, 48, ${alpha.toFixed(4)})`);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedPropShadowTex = tex;
  return tex;
}

function getPropContactShadowGeo(): THREE.PlaneGeometry {
  if (!cachedPropShadowGeo) {
    cachedPropShadowGeo = new THREE.PlaneGeometry(1, 1);
  }
  return cachedPropShadowGeo;
}

/** 256x256 Slatted Wooden Airdrop Crate Texture with Diagonal Braces + "🎁 摸鱼补给" & Paw Stencil */
function getAirdropWoodTexture(): THREE.CanvasTexture {
  if (cachedAirdropWoodTex) return cachedAirdropWoodTex;
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  // Warm pine wood plank backdrop
  ctx.fillStyle = '#E1A45B';
  ctx.fillRect(0, 0, s, s);

  const plankH = s / 5;
  const plankShades = ['#E4A960', '#D99B52', '#E8B06A', '#D5964C', '#E0A359'];
  for (let i = 0; i < 5; i++) {
    const y = i * plankH;
    ctx.fillStyle = plankShades[i];
    ctx.fillRect(0, y, s, plankH);

    // Subtle wood grain
    ctx.strokeStyle = 'rgba(115, 64, 24, 0.14)';
    ctx.lineWidth = 2;
    for (let g = 8; g < plankH - 6; g += 12) {
      ctx.beginPath();
      ctx.moveTo(0, y + g);
      ctx.bezierCurveTo(s * 0.35, y + g + 3, s * 0.65, y + g - 3, s, y + g);
      ctx.stroke();
    }
    // Plank seam
    ctx.fillStyle = 'rgba(84, 44, 15, 0.42)';
    ctx.fillRect(0, y, s, 2.5);
  }

  // Diagonal reinforcing timber brace across inner frame
  ctx.save();
  ctx.strokeStyle = '#C9873E';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(22, s - 22);
  ctx.lineTo(s - 22, 22);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(84, 44, 15, 0.36)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(14, s - 30);
  ctx.lineTo(s - 30, 14);
  ctx.moveTo(30, s - 14);
  ctx.lineTo(s - 14, 30);
  ctx.stroke();
  ctx.restore();

  // Outer wooden border frame rails + corner nails
  ctx.strokeStyle = '#C27E38';
  ctx.lineWidth = 26;
  ctx.strokeRect(13, 13, s - 26, s - 26);
  ctx.strokeStyle = 'rgba(72, 36, 12, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, s - 52, s - 52);

  // Stenciled white badge plate + cute paw print + "摸鱼补给"
  ctx.fillStyle = 'rgba(255, 250, 238, 0.88)';
  ctx.fillRect(40, 88, s - 80, 82);
  ctx.strokeStyle = '#E64855';
  ctx.lineWidth = 3;
  ctx.strokeRect(43, 91, s - 86, 76);

  // Cute cat paw stencil on left of badge
  ctx.fillStyle = '#FF5964';
  ctx.beginPath();
  ctx.ellipse(72, 137, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  const toes: [number, number][] = [
    [60, 123],
    [68, 118],
    [76, 118],
    [84, 123],
  ];
  for (const [tx, ty] of toes) {
    ctx.beginPath();
    ctx.arc(tx, ty, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#B82634';
  ctx.font = '900 24px "Microsoft YaHei", "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🎁 摸鱼补给', 92, 124);
  ctx.fillStyle = '#5C3A21';
  ctx.font = '700 13px "Segoe UI", sans-serif';
  ctx.fillText('SLACKER DROP', 96, 149);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedAirdropWoodTex = tex;
  return tex;
}

/** 256x128 Two-Tone Vertical Candy-Stripe Hot-Air Balloon Texture (cached per color) */
function getBalloonStripeTexture(candyHex: string): THREE.CanvasTexture {
  const existing = cachedBalloonStripeTexMap.get(candyHex);
  if (existing) return existing;

  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const stripes = 12;
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? candyHex : '#FFF8EB';
    ctx.fillRect(i * sw, 0, sw + 1, h);
  }

  // Subtle decorative equatorial star/diamond band
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(0, h * 0.46, w, h * 0.08);

  // Soft glossy highlight rim at top crown
  const crownGrad = ctx.createLinearGradient(0, 0, 0, h * 0.35);
  crownGrad.addColorStop(0, 'rgba(255, 255, 255, 0.32)');
  crownGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = crownGrad;
  ctx.fillRect(0, 0, w, h * 0.35);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedBalloonStripeTexMap.set(candyHex, tex);
  return tex;
}

/** 256x256 Corrugated Cardboard Snack Delivery Box Texture */
function getCardboardCrateTexture(): THREE.CanvasTexture {
  if (cachedCardboardCrateTex) return cachedCardboardCrateTex;
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  // Warm kraft corrugated cardboard base
  ctx.fillStyle = '#D9A56B';
  ctx.fillRect(0, 0, s, s);

  // Fine corrugated rib lines
  ctx.fillStyle = 'rgba(130, 82, 34, 0.08)';
  for (let y = 0; y < s; y += 6) {
    ctx.fillRect(0, y, s, 2);
  }

  // Subtle folded flap edge border
  ctx.strokeStyle = 'rgba(104, 62, 22, 0.38)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, s - 8, s - 8);

  // "工"-shaped translucent packing tape strips
  ctx.fillStyle = 'rgba(244, 214, 152, 0.68)';
  ctx.fillRect(0, 10, s, 24);
  ctx.fillRect(0, s - 34, s, 24);
  ctx.fillRect(s * 0.5 - 16, 10, 32, s - 20);
  ctx.strokeStyle = 'rgba(160, 114, 52, 0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(s * 0.5, 10);
  ctx.lineTo(s * 0.5, s - 10);
  ctx.stroke();

  // Cute Red-Bordered "易碎·摸鱼零食" Shipping Sticker
  ctx.save();
  ctx.translate(22, 54);
  ctx.rotate(-0.05);
  ctx.fillStyle = '#FFFDF8';
  ctx.fillRect(0, 0, 128, 72);
  ctx.strokeStyle = '#E63946';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 68);
  ctx.fillStyle = '#E63946';
  ctx.fillRect(2, 2, 124, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 15px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('易碎 · 轻放', 64, 19);
  ctx.fillStyle = '#3B2818';
  ctx.font = '900 20px "Microsoft YaHei", sans-serif';
  ctx.fillText('摸鱼零食 🍪', 64, 53);
  ctx.restore();

  // Crisp Barcode Label in bottom-right
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(148, 166, 86, 46);
  ctx.fillStyle = '#1E242E';
  const bars = [3, 2, 5, 2, 4, 2, 2, 5, 3, 2, 4, 3, 2, 4];
  let bx = 156;
  bars.forEach((bw, idx) => {
    if (idx % 2 === 0) ctx.fillRect(bx, 172, bw, 28);
    bx += bw + 2;
  });
  ctx.font = '700 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PA-SNACK-996', 191, 208);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedCardboardCrateTex = tex;
  return tex;
}

/** 256x128 Vibrant Six-Petal Glossy Party Beach Ball Texture */
function getBeachBallTexture(): THREE.CanvasTexture {
  if (cachedBeachBallTex) return cachedBeachBallTex;
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const panels = ['#FF5964', '#FFFDF6', '#35A7FF', '#FFFDF6', '#FFD12A', '#2EC4B6'];
  const pw = w / panels.length;
  for (let i = 0; i < panels.length; i++) {
    ctx.fillStyle = panels[i];
    ctx.fillRect(i * pw, 0, pw + 1, h);
    // Thin molded vinyl seam between panels
    ctx.fillStyle = 'rgba(30, 41, 59, 0.12)';
    ctx.fillRect(i * pw, 0, 2, h);
  }

  // White stitched circular polar patches at top & bottom UV poles
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, 16);
  ctx.fillRect(0, h - 16, w, 16);
  ctx.fillStyle = '#FF5964';
  ctx.fillRect(0, 15, w, 3);
  ctx.fillRect(0, h - 18, w, 3);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedBeachBallTex = tex;
  return tex;
}

/** 128x128 High-Contrast Yellow/Black Hazard Diagonal Stripes for Taser */
function getTaserHazardTexture(): THREE.CanvasTexture {
  if (cachedTaserHazardTex) return cachedTaserHazardTex;
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#FFD12A';
  ctx.fillRect(0, 0, s, s);

  ctx.fillStyle = '#1E222B';
  for (let d = -s; d < s * 2; d += 32) {
    ctx.beginPath();
    ctx.moveTo(d, 0);
    ctx.lineTo(d + 16, 0);
    ctx.lineTo(d - s + 16, s);
    ctx.lineTo(d - s, s);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedTaserHazardTex = tex;
  return tex;
}

/** 256x128 Salted Fish Scale & Frosty Salt Crystal Texture */
function getSaltedFishTexture(): THREE.CanvasTexture {
  if (cachedSaltedFishTex) return cachedSaltedFishTex;
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#5E8CAE');
  grad.addColorStop(0.5, '#8ABBD8');
  grad.addColorStop(1, '#DCEEF8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle overlapping fish scale arcs
  ctx.strokeStyle = 'rgba(42, 74, 102, 0.24)';
  ctx.lineWidth = 2;
  const r = 13;
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 15; col++) {
      const cx = col * 18 + (row % 2) * 9;
      const cy = row * 15;
      ctx.beginPath();
      ctx.arc(cx, cy, r, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
    }
  }

  // Frosted white sea-salt flecks sprinkled across skin
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  for (let i = 0; i < 65; i++) {
    const sx = ((i * 53 + 17) % w);
    const sy = ((i * 37 + 11) % h);
    const sz = 1.6 + (i % 3);
    ctx.fillRect(sx, sy, sz, sz);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedSaltedFishTex = tex;
  return tex;
}

/** 256x128 Kraft Coffee Cup Sleeve Texture with "☕ 续命冰美式" */
function getAmericanoSleeveTexture(): THREE.CanvasTexture {
  if (cachedAmericanoSleeveTex) return cachedAmericanoSleeveTex;
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#D6A267';
  ctx.fillRect(0, 0, w, h);

  // Corrugated grip ribs
  ctx.fillStyle = 'rgba(110, 68, 28, 0.14)';
  for (let x = 0; x < w; x += 8) {
    ctx.fillRect(x, 0, 3, h);
  }

  // Top & bottom dark-roast trim bands
  ctx.fillStyle = '#4A2614';
  ctx.fillRect(0, 0, w, 12);
  ctx.fillRect(0, h - 12, w, 12);

  // Label banner repeated cleanly on front & back of sleeve
  for (const cx of [w * 0.25, w * 0.75]) {
    ctx.fillStyle = '#FFF9EE';
    ctx.fillRect(cx - 54, 28, 108, 72);
    ctx.strokeStyle = '#4A2614';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 52, 30, 104, 68);
    ctx.fillStyle = '#3B1D0E';
    ctx.font = '900 17px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('☕ 续命冰美式', cx, 55);
    ctx.fillStyle = '#2EC4B6';
    ctx.font = '800 12px "Segoe UI", sans-serif';
    ctx.fillText('ICED ESPRESSO', cx, 81);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedAmericanoSleeveTex = tex;
  return tex;
}

/** 256x128 Brown-Sugar Tiger-Stripe Milk Tea Gradient Texture */
function getBobaTeaTexture(): THREE.CanvasTexture {
  if (cachedBobaTeaTex) return cachedBobaTeaTex;
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#F5DEC0');
  grad.addColorStop(0.55, '#DFAD76');
  grad.addColorStop(0.82, '#8F4D21');
  grad.addColorStop(1.0, '#4A210B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Glossy brown-sugar tiger-stripe caramel drips along lower wall
  ctx.strokeStyle = 'rgba(72, 28, 8, 0.58)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const x = (i / 12) * w + 8;
    const peakY = h * (0.46 + (i % 3) * 0.11);
    ctx.lineWidth = 8 + (i % 3) * 4;
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.quadraticCurveTo(x + ((i % 2 === 0 ? 1 : -1) * 14), h * 0.74, x + 4, peakY);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedBobaTeaTex = tex;
  return tex;
}

/** 256x128 Cute Pink "🧋 全糖去冰" Cup Sticker Wrap Texture (Transparent background) */
function getBobaStickerTexture(): THREE.CanvasTexture {
  if (cachedBobaStickerTex) return cachedBobaStickerTex;
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  for (const cx of [w * 0.25, w * 0.75]) {
    ctx.fillStyle = '#FFD1E3';
    ctx.fillRect(cx - 52, 26, 104, 76);
    ctx.strokeStyle = '#FF5D8F';
    ctx.lineWidth = 4;
    ctx.strokeRect(cx - 50, 28, 100, 72);

    ctx.fillStyle = '#B91C52';
    ctx.font = '900 18px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🧋 全糖去冰', cx, 55);
    ctx.fillStyle = '#FF5D8F';
    ctx.font = '800 12px "Segoe UI", sans-serif';
    ctx.fillText('★ BOBA BOOST ★', cx, 81);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedBobaStickerTex = tex;
  return tex;
}

/** Module-level shared 6 keycap materials (replaces 24 individual materials per keyboard!) */
function getSharedKeyboardKeycapMats() {
  if (!cachedKeyboardKeycapMats) {
    cachedKeyboardKeycapMats = {
      esc: new THREE.MeshStandardMaterial({ color: '#FF4D5E', roughness: 0.36 }),
      enter: new THREE.MeshStandardMaterial({ color: '#35A7FF', roughness: 0.36 }),
      yellow: new THREE.MeshStandardMaterial({ color: '#FFE066', roughness: 0.38 }),
      cyan: new THREE.MeshStandardMaterial({ color: '#4ECDC4', roughness: 0.38 }),
      purple: new THREE.MeshStandardMaterial({ color: '#B185F5', roughness: 0.38 }),
      white: new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.42 }),
    };
  }
  return cachedKeyboardKeycapMats;
}

/** Shared curved arched banana peel petal geometry (4 splayed natural peels!) */
function getBananaPetalGeo(): THREE.BufferGeometry {
  if (cachedBananaPetalGeo) return cachedBananaPetalGeo;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, 0.16, 0),
    new THREE.Vector3(0.11, 0.14, 0),
    new THREE.Vector3(0.22, 0.04, 0),
    new THREE.Vector3(0.32, -0.02, 0),
  ]);
  const geo = new THREE.TubeGeometry(curve, 10, 0.052, 7, false);
  // Flatten vertically into a peel ribbon & slightly taper towards the outer curled tip
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((x - 0.02) / 0.3, 0, 1);
    const widthScale = 0.72 + Math.sin(t * Math.PI) * 0.65;
    pos.setZ(i, z * widthScale);
    pos.setY(i, y + (t > 0.72 ? (t - 0.72) * 0.14 : 0));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  cachedBananaPetalGeo = geo;
  return geo;
}

/** Shared curved braided hemp fuse geometry for Timed Bomb */
function getBombFuseGeo(): THREE.TubeGeometry {
  if (cachedBombFuseGeo) return cachedBombFuseGeo;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.02, 0.09, 0.01),
    new THREE.Vector3(0.08, 0.17, 0.03),
    new THREE.Vector3(0.14, 0.22, -0.02),
  ]);
  cachedBombFuseGeo = new THREE.TubeGeometry(curve, 10, 0.024, 7, false);
  return cachedBombFuseGeo;
}

// =========================================================================
// Soft Contact AO Shadow Ground Projection Helper
// =========================================================================
function getBaseShadowDiameter(kind: PropKind, radius: number): number {
  switch (kind) {
    case 'airdrop_crate':
      return 1.72;
    case 'crate':
      return Math.max(1.05, radius * 3.15);
    case 'ball':
    case 'shock_ball':
      return Math.max(0.95, radius * 2.75);
    case 'golden_trophy':
      return 1.38;
    case 'slacker_pouch':
      return 1.18;
    case 'keyboard':
      return 1.32;
    case 'frying_pan':
    case 'freeze_gun':
    case 'salted_fish':
      return 1.18;
    case 'plunger':
    case 'bomb':
      return 1.02;
    default:
      return Math.max(0.84, radius * 2.7);
  }
}

function updatePropShadowBlob(
  shadowBlob: THREE.Mesh,
  shadowMat: THREE.MeshBasicMaterial,
  kind: PropKind,
  radius: number,
  opts: PropVisualUpdateOpts
): void {
  const pos = opts.pos;
  if (opts.held || !pos) {
    shadowBlob.visible = false;
    return;
  }

  const stageMode = opts.stageMode ?? 'arena';
  const mapId = opts.mapId ?? 'cliffside';
  let inBounds = false;
  let groundY = 0;

  if (stageMode === 'podium') {
    inBounds =
      Math.abs(pos.x) <= PODIUM_STAGE_HALF_X + 0.35 &&
      Math.abs(pos.z) <= PODIUM_STAGE_HALF_Z + 0.35;
    if (inBounds) {
      for (const b of PODIUM_BLOCKS) {
        if (
          Math.abs(pos.x - b.x) <= b.halfX + 0.12 &&
          Math.abs(pos.z - b.z) <= b.halfZ + 0.12 &&
          pos.y >= b.height - 0.15
        ) {
          groundY = b.height;
          break;
        }
      }
    }
  } else if (stageMode === 'stadium') {
    inBounds =
      Math.abs(pos.x) <= STADIUM_HALF_X + STADIUM_GOAL_DEPTH + 0.3 &&
      Math.abs(pos.z) <= STADIUM_HALF_Z + 0.3;
    groundY = 0;
  } else if (mapId === 'office_desk') {
    inBounds =
      Math.abs(pos.x) <= OFFICE_DESK_HALF_X + 0.35 &&
      Math.abs(pos.z) <= OFFICE_DESK_HALF_Z + 0.35;
    groundY = 0;
  } else if (mapId === 'black_hole') {
    inBounds =
      Math.abs(pos.x) <= BLACK_HOLE_HALF_SIZE + 0.35 &&
      Math.abs(pos.z) <= BLACK_HOLE_HALF_SIZE + 0.35;
    groundY = 0;
  } else if (mapId === 'submarine') {
    const hullY = opts.deckOffsetY ?? 0;
    inBounds =
      Math.abs(pos.x) <= SUBMARINE_HALF_X + 0.35 &&
      Math.abs(pos.z) <= SUBMARINE_HALF_Z + 0.35;
    if (inBounds) {
      let localDeckY = 0;
      if (
        Math.abs(pos.x) <= SUBMARINE_TOWER_HALF_X + 0.15 &&
        Math.abs(pos.z) <= SUBMARINE_TOWER_HALF_Z + 0.15 &&
        pos.y >= hullY + SUBMARINE_TOWER_HEIGHT - 0.25
      ) {
        localDeckY = SUBMARINE_TOWER_HEIGHT;
      } else if (Math.abs(pos.x) >= SUBMARINE_BOW_PLATFORM_X - 0.15) {
        localDeckY = SUBMARINE_BOW_PLATFORM_Y;
      }
      groundY = hullY + localDeckY;
      if (groundY < SUBMARINE_WATER_Y - 0.12 || pos.y < SUBMARINE_WATER_Y - 0.1) {
        inBounds = false;
      }
    }
  } else if (mapId === 'broken_ice') {
    inBounds =
      Math.abs(pos.x) <= ARENA_HALF_SIZE + 1.1 &&
      Math.abs(pos.z) <= ARENA_HALF_SIZE + 1.1 &&
      pos.y >= ICE_WATER_Y + 0.22;
    groundY = 0;
  } else {
    inBounds =
      Math.abs(pos.x) <= ARENA_HALF_SIZE + 0.35 &&
      Math.abs(pos.z) <= ARENA_HALF_SIZE + 0.35;
    groundY = 0;
  }

  if (!inBounds || pos.y < groundY - 0.3) {
    shadowBlob.visible = false;
    return;
  }

  const heightAbove = Math.max(0, pos.y - radius * 0.65 - groundY);
  const isAirdrop = kind === 'airdrop_crate';
  const maxHeight = isAirdrop ? 13.5 : 6.5;
  if (heightAbove > maxHeight) {
    shadowBlob.visible = false;
    return;
  }

  const t = THREE.MathUtils.clamp(1 - heightAbove / maxHeight, 0, 1);
  const baseDia = getBaseShadowDiameter(kind, radius);
  const scale = isAirdrop
    ? baseDia * (0.42 + 0.62 * Math.pow(t, 0.72))
    : baseDia * (0.4 + 0.6 * t);
  const opacity = isAirdrop
    ? 0.52 * (0.15 + 0.85 * Math.pow(t, 1.12))
    : 0.44 * Math.pow(t, 1.25);

  shadowBlob.visible = opacity > 0.02;
  if (shadowBlob.visible) {
    shadowBlob.position.set(pos.x, groundY + 0.022, pos.z);
    shadowBlob.scale.set(scale, scale, 1);
    shadowMat.opacity = opacity;
  }
}

/**
 * Procedural Cartoon 3D Props, Balloon Airdrop Supply Crates & All 10 Wacky Weapons + Soft Contact Shadows:
 * 1. keyboard (青轴机械键盘 - beveled chassis, shared keycap mats, spacebar/ESC/Enter, coiled aviator cable)
 * 2. frying_pan (平底锅 - recessed skillet bowl, riveted wood grip, hanging hole & bouncing mini fried egg!)
 * 3. plunger (马桶搋子 - bellows collar, flared suction lip, chrome ferrule & hanging cap)
 * 4. salted_fish (巨型咸鱼 - scaled salted texture, dorsal/pectoral/forked fins, gill curves, hemp tail knot)
 * 5. taser (电击枪 - yellow/black hazard stripes, battery LED bar, trigger guard & live zigzag electric arc)
 * 6. freeze_gun (冰冻枪 - sloped cryo armor, barrel fins, side pressure gauges, ice nozzle ring & glowing LN2 tank)
 * 7. banana (香蕉皮 - 4 naturally arched splayed peels, creamy fruit core & brown stem tip)
 * 8. bomb (3秒定时炸弹 - glossy iron shell, riveted brass fuse collar, curved hemp fuse & starburst spark)
 * 9. americano (冰美式 - translucent iced cup, dark espresso + floating ice cubes, sleeve, dome lid & bent straw)
 * 10. boba_tea (珍珠奶茶 - brown-sugar tiger stripes, tapioca pearls, cute pink sticker, sealed film & thick straw)
 * + airdrop_crate (木箱贴图 + 金属包角 + 吊环 + 条纹热气球 + 四点斜吊索)
 * + crate (摸鱼零食快递纸箱) & ball (六瓣彩色派对沙滩球)
 */
export function createPropVisual(kind: PropKind, radius: number): PropVisual {
  const disposables: (THREE.BufferGeometry | THREE.Material)[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  // Every PropVisual gets a lightweight soft contact AO shadow blob (shared tex + shared geo!)
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: getPropContactShadowTexture(),
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  const shadowBlob = new THREE.Mesh(getPropContactShadowGeo(), shadowMat);
  shadowBlob.rotation.x = -Math.PI / 2;
  shadowBlob.visible = false;
  shadowBlob.castShadow = false;
  shadowBlob.receiveShadow = false;

  const makeResult = (
    root: THREE.Object3D,
    onUpdate?: (opts: PropVisualUpdateOpts, time: number) => void
  ): PropVisual => ({
    root,
    shadowBlob,
    kind,
    updateVisual: (opts, time) => {
      updatePropShadowBlob(shadowBlob, shadowMat, kind, radius, opts);
      onUpdate?.(opts, time);
    },
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  });

  // =========================================================================
  // Basic Scene Toys: Cardboard Snack Parcel (crate) & Party Beach Ball (ball)
  // =========================================================================
  if (kind === 'crate') {
    const group = new THREE.Group();
    const boxSize = radius * 2;
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        map: getCardboardCrateTexture(),
        roughness: 0.78,
        metalness: 0.02,
      })
    );
    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(boxSize, boxSize, boxSize)), mat);
    box.castShadow = true;
    box.receiveShadow = true;

    // Subtle top sealing tape highlight strip
    const tapeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#F2D69B',
        roughness: 0.32,
        transparent: true,
        opacity: 0.82,
      })
    );
    const topTape = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(boxSize * 1.01, 0.018, boxSize * 0.22)),
      tapeMat
    );
    topTape.position.y = boxSize * 0.5 + 0.004;
    group.add(box, topTape);
    return makeResult(group);
  }

  if (kind === 'ball') {
    const group = new THREE.Group();
    const ballMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: getBeachBallTexture(),
        roughness: 0.2,
        metalness: 0.05,
      })
    );
    const sphere = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(radius, 24, 18)), ballMat);
    sphere.castShadow = true;
    sphere.receiveShadow = true;

    // Cute molded top inflatable air valve nozzle
    const valveMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFFDF7', roughness: 0.28 }));
    const valveRing = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(radius * 0.15, radius * 0.17, radius * 0.07, 12)),
      valveMat
    );
    valveRing.position.y = radius * 0.99;
    const valvePlug = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(radius * 0.07, radius * 0.07, radius * 0.08, 10)),
      valveMat
    );
    valvePlug.position.y = radius * 1.03;

    group.add(sphere, valveRing, valvePlug);
    return makeResult(group);
  }

  const group = new THREE.Group();

  // =========================================================================
  // Brawl Ball Core Object: ⚡ 高能充能电球 (High-Energy Shock Ball!)
  // =========================================================================
  if (kind === 'shock_ball') {
    const coreMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#EAF9FF',
        emissive: '#00D9FF',
        emissiveIntensity: 0.45,
        roughness: 0.22,
        metalness: 0.32,
      })
    );
    const panelMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#1E293B',
        emissive: '#0284C7',
        emissiveIntensity: 0.2,
        roughness: 0.35,
        metalness: 0.55,
      })
    );
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#5CE1FF',
        transparent: true,
        opacity: 0.88,
      })
    );

    const sphere = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(radius, 2)), coreMat);
    sphere.castShadow = true;
    sphere.receiveShadow = true;

    const cage = new THREE.Mesh(
      trackGeo(new THREE.IcosahedronGeometry(radius * 1.015, 1)),
      trackMat(new THREE.MeshBasicMaterial({ color: '#1E293B', wireframe: true }))
    );

    const ringGeo = trackGeo(new THREE.TorusGeometry(radius * 1.07, 0.036, 8, 28));
    const r1 = new THREE.Mesh(ringGeo, ringMat);
    const r2 = new THREE.Mesh(ringGeo, ringMat);
    r2.rotation.x = Math.PI / 2;
    const r3 = new THREE.Mesh(ringGeo, ringMat);
    r3.rotation.y = Math.PI / 2;

    const chargeHaloMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#FF3B30',
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const chargeHalo = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(radius * 1.15, radius * 1.45, 32)),
      chargeHaloMat
    );
    chargeHalo.rotation.x = -Math.PI / 2;
    chargeHalo.position.y = -radius * 0.8;

    group.add(sphere, cage, r1, r2, r3, chargeHalo);

    return makeResult(group, (opts, time) => {
      const charge = opts.shockChargeRatio ?? 0;
      const superShot = Boolean(opts.shockSuperShot);

      if (charge > 0.01) {
        const freq = 10 + charge * 28;
        const pulse = 0.5 + 0.5 * Math.sin(time * freq);
        coreMat.color.set(pulse > 0.5 ? '#FF6B6B' : '#FFF1F2');
        coreMat.emissive.set('#FF2442');
        coreMat.emissiveIntensity = 0.65 + charge * 1.35 * pulse;
        ringMat.color.set(pulse > 0.5 ? '#FF2442' : '#FFE066');
        panelMat.emissive.set('#FF2442');
        const s = 1.0 + charge * 0.24 * pulse;
        sphere.scale.setScalar(s);
        chargeHaloMat.opacity = 0.35 + charge * 0.55;
        chargeHalo.scale.setScalar(1.0 + charge * 2.2);
        chargeHalo.rotation.z = time * (4 + charge * 10);
      } else if (superShot) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 26);
        coreMat.color.set('#FFF4B8');
        coreMat.emissive.set('#FF6B00');
        coreMat.emissiveIntensity = 1.35 + pulse * 0.65;
        ringMat.color.set(pulse > 0.5 ? '#FFE047' : '#FF4D00');
        sphere.scale.setScalar(1.12);
        chargeHaloMat.opacity = 0;
      } else {
        coreMat.color.set('#EAF9FF');
        coreMat.emissive.set('#00D9FF');
        coreMat.emissiveIntensity = 0.4 + 0.16 * Math.sin(time * 5.2);
        ringMat.color.set('#5CE1FF');
        sphere.scale.setScalar(1.0);
        chargeHaloMat.opacity = 0;
      }
      r1.rotation.z = time * (superShot ? 14 : 3.2);
      r2.rotation.y = -time * (superShot ? 12 : 2.6);
    });
  }

  // =========================================================================
  // Trophy Heist A: 巨型双耳年假金杯 (Golden Trophy)
  // =========================================================================
  if (kind === 'golden_trophy') {
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FFD23F',
        emissive: '#D48A00',
        emissiveIntensity: 0.22,
        metalness: 0.86,
        roughness: 0.18,
      })
    );
    const brightGoldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FFF08A',
        emissive: '#FFB703',
        emissiveIntensity: 0.35,
        metalness: 0.9,
        roughness: 0.14,
      })
    );
    const baseMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#3B2314',
        roughness: 0.45,
        metalness: 0.2,
      })
    );

    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.42, 0.22, 20)), baseMat);
    base.position.y = -0.34;
    base.castShadow = true;
    base.receiveShadow = true;
    const plaque = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.375, 0.39, 0.08, 20)), brightGoldMat);
    plaque.position.y = -0.32;

    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.2, 0.26, 16)), goldMat);
    stem.position.y = -0.14;
    stem.castShadow = true;
    const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.15, 0.045, 10, 18)), brightGoldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -0.02;

    const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.22, 0.56, 24)), goldMat);
    cup.position.y = 0.26;
    cup.castShadow = true;
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.42, 0.055, 12, 24)), brightGoldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.53;

    const handleGeo = trackGeo(new THREE.TorusGeometry(0.2, 0.045, 10, 18, Math.PI * 1.15));
    const handleL = new THREE.Mesh(handleGeo, goldMat);
    handleL.position.set(-0.36, 0.27, 0);
    handleL.rotation.z = Math.PI * 0.42;
    handleL.castShadow = true;
    const handleR = new THREE.Mesh(handleGeo, goldMat);
    handleR.position.set(0.36, 0.27, 0);
    handleR.rotation.z = -Math.PI * 0.42;
    handleR.rotation.y = Math.PI;
    handleR.castShadow = true;

    const starMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FFF8B8' }));
    const star = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.14, 0)), starMat);
    star.position.y = 0.84;

    const haloMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#FFE047',
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      })
    );
    const halo = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.56, 0.74, 32)), haloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = -0.4;

    group.add(base, plaque, stem, collar, cup, rim, handleL, handleR, star, halo);

    return makeResult(group, (opts, time) => {
      const isCoop = opts.coopTeamId !== null && opts.coopTeamId !== undefined;
      const isTug = Boolean(opts.tugOfWar);
      star.position.y = 0.84 + Math.sin(time * 4.5) * 0.09;
      star.rotation.y = time * 2.8;
      halo.rotation.z = time * (isCoop ? 5.2 : isTug ? 7.0 : 1.4);

      if (isCoop) {
        const teamCol = opts.coopTeamId === 0 ? '#FF5964' : '#35A7FF';
        haloMat.color.set(Math.sin(time * 16) > 0 ? '#FFF68F' : teamCol);
        haloMat.opacity = 0.96;
        halo.scale.setScalar(1.22 + Math.sin(time * 14) * 0.14);
        goldMat.emissiveIntensity = 0.48 + 0.2 * Math.sin(time * 14);
      } else if (isTug) {
        haloMat.color.set(Math.sin(time * 22) > 0 ? '#FF4D5E' : '#35A7FF');
        haloMat.opacity = 0.92;
        halo.scale.setScalar(1.12 + Math.sin(time * 18) * 0.1);
        goldMat.emissiveIntensity = 0.35;
      } else {
        haloMat.color.set('#FFE047');
        haloMat.opacity = 0.65 + 0.15 * Math.sin(time * 3.5);
        halo.scale.setScalar(1.0 + Math.sin(time * 3.5) * 0.06);
        goldMat.emissiveIntensity = 0.22;
      }
    });
  }

  // =========================================================================
  // Trophy Heist B: 喜庆红金「带薪摸鱼福袋」 (Slacker Fortune Pouch)
  // =========================================================================
  if (kind === 'slacker_pouch') {
    const redMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#E63946',
        emissive: '#9B111E',
        emissiveIntensity: 0.18,
        roughness: 0.42,
      })
    );
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FFD166',
        emissive: '#D48A00',
        emissiveIntensity: 0.28,
        metalness: 0.78,
        roughness: 0.22,
      })
    );

    const belly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.38, 22, 18)), redMat);
    belly.scale.set(1.02, 0.96, 1.02);
    belly.position.y = -0.02;
    belly.castShadow = true;
    belly.receiveShadow = true;

    const cord = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.19, 0.05, 10, 20)), goldMat);
    cord.rotation.x = Math.PI / 2;
    cord.position.y = 0.26;

    const top = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 0.28, 12)), redMat);
    top.rotation.x = Math.PI;
    top.position.y = 0.36;
    top.castShadow = true;

    const coinGeo = trackGeo(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 18));
    const coinF = new THREE.Mesh(coinGeo, goldMat);
    coinF.rotation.x = Math.PI / 2;
    coinF.position.set(0, -0.02, 0.36);
    const coinB = coinF.clone();
    coinB.position.z = -0.36;

    const pouchBand = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.39, 0.025, 8, 28)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: '#FFE066',
          transparent: true,
          opacity: 0.72,
        })
      )
    );
    pouchBand.rotation.x = Math.PI / 2;
    pouchBand.position.y = -0.02;

    group.add(belly, cord, top, coinF, coinB, pouchBand);

    return makeResult(group, (_opts, time) => {
      pouchBand.scale.setScalar(1.0 + Math.sin(time * 4.5) * 0.07);
      pouchBand.rotation.z = -time * 1.8;
    });
  }

  // =========================================================================
  // 0. 气球空投补给箱 (Upgraded Wooden Crate + Corner Brackets + Striped Balloon + 4 Ropes)
  // =========================================================================
  if (kind === 'airdrop_crate') {
    const woodMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: getAirdropWoodTexture(),
        roughness: 0.68,
        metalness: 0.04,
      })
    );
    const metalCornerMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#3A4352',
        roughness: 0.36,
        metalness: 0.68,
      })
    );
    const strapMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FF5964',
        roughness: 0.42,
      })
    );
    const buckleMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FFD147',
        roughness: 0.25,
        metalness: 0.7,
      })
    );

    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.92, 0.92)), woodMat);
    box.castShadow = true;
    box.receiveShadow = true;
    group.add(box);

    // 8 Dark-Grey Metallic Corner Armor Brackets
    const cornerGeo = trackGeo(new THREE.BoxGeometry(0.17, 0.17, 0.17));
    const cOff = 0.405;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const cap = new THREE.Mesh(cornerGeo, metalCornerMat);
          cap.position.set(sx * cOff, sy * cOff, sz * cOff);
          group.add(cap);
        }
      }
    }

    // Crisp Cross Strapping Bands + Top Golden Latch Buckle
    const bandX = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.955, 0.955, 0.12)), strapMat);
    const bandZ = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.955, 0.955)), strapMat);
    const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.055, 0.2)), buckleMat);
    buckle.position.y = 0.47;
    group.add(bandX, bandZ, buckle);

    // 4 Top Metallic D-Ring Suspension Loops at corners
    const ringGeo = trackGeo(new THREE.TorusGeometry(0.055, 0.017, 6, 12));
    const topCorners: [number, number][] = [
      [-0.38, -0.38],
      [0.38, -0.38],
      [-0.38, 0.38],
      [0.38, 0.38],
    ];
    for (const [cx, cz] of topCorners) {
      const loop = new THREE.Mesh(ringGeo, metalCornerMat);
      loop.position.set(cx, 0.49, cz);
      loop.rotation.y = Math.atan2(cx, cz);
      group.add(loop);
    }

    // Striped Hot-Air Balloon + Inflation Knot + Harness Ring + 4 Converging Slanted Ropes
    const balloonGroup = new THREE.Group();
    const balloonPalette = ['#FF5964', '#35A7FF', '#FFB703', '#B56CF7', '#2EC4B6'];
    const bCol = balloonPalette[Math.floor(Math.random() * balloonPalette.length)];
    const balloonMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: getBalloonStripeTexture(bCol),
        emissive: bCol,
        emissiveIntensity: 0.08,
        roughness: 0.22,
        metalness: 0.06,
      })
    );
    const knotMat = trackMat(new THREE.MeshStandardMaterial({ color: bCol, roughness: 0.32 }));
    const ropeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F5E7CE', roughness: 0.85 }));

    const balloonPivot = new THREE.Group();
    balloonPivot.position.y = 1.56;

    // Suspension harness ring beneath balloon throat
    const harnessRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.18, 0.026, 8, 18)),
      metalCornerMat
    );
    harnessRing.rotation.x = Math.PI / 2;
    balloonPivot.add(harnessRing);

    // Inflation throat cone + tied collar band
    const knot = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.22, 10)), knotMat);
    knot.position.y = 0.14;
    const throatBand = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.11, 0.025, 8, 14)),
      buckleMat
    );
    throatBand.rotation.x = Math.PI / 2;
    throatBand.position.y = 0.09;

    const balloon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.76, 22, 16)), balloonMat);
    balloon.scale.set(1.0, 1.18, 1.0);
    balloon.position.y = 1.02;
    balloon.castShadow = true;

    // Cute top crown button
    const topBtn = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.1, 10, 8)), buckleMat);
    topBtn.scale.set(1, 0.45, 1);
    topBtn.position.y = 1.91;

    balloonPivot.add(knot, throatBand, balloon, topBtn);
    balloonGroup.add(balloonPivot);

    // 4 Slanted Taut Ropes connecting the 4 crate corner rings up to the harness ring
    const ropeUnitGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 1, 6));
    const pStart = new THREE.Vector3();
    const pEnd = new THREE.Vector3();
    const pDir = new THREE.Vector3();
    for (const [cx, cz] of topCorners) {
      pStart.set(cx, 0.5, cz);
      pEnd.set(cx * 0.34, 1.56, cz * 0.34);
      pDir.subVectors(pEnd, pStart);
      const len = pDir.length();
      const rope = new THREE.Mesh(ropeUnitGeo, ropeMat);
      rope.position.copy(pStart).addScaledVector(pDir, 0.5);
      rope.scale.set(1, len, 1);
      rope.quaternion.setFromUnitVectors(UP_VEC, pDir.normalize());
      balloonGroup.add(rope);
    }

    group.add(balloonGroup);
    const swayPhase = Math.random() * Math.PI * 2;

    return makeResult(group, (opts, time) => {
      balloonGroup.visible = opts.balloonActive !== false;
      if (balloonGroup.visible) {
        const breath = Math.sin(time * 4.2 + swayPhase);
        balloonPivot.position.y = 1.56 + breath * 0.035;
        balloonPivot.rotation.z = Math.sin(time * 2.3 + swayPhase) * 0.065;
        balloonPivot.rotation.x = Math.cos(time * 1.9 + swayPhase) * 0.045;
        balloon.scale.set(1.0 + breath * 0.025, 1.18 - breath * 0.02, 1.0 + breath * 0.025);
      }
    });
  }

  // =========================================================================
  // 1. 青轴机械键盘 (Beveled Dual-Layer Chassis, Shared Keycap Mats, Spacebar/ESC/Enter & Coiled Cable)
  // =========================================================================
  if (kind === 'keyboard') {
    const baseMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#222631', roughness: 0.42, metalness: 0.25 })
    );
    const topCaseMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#33394A', roughness: 0.3, metalness: 0.38 })
    );
    const rgbMat = trackMat(new THREE.MeshBasicMaterial({ color: '#00F5D4' }));
    const cableMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#38BDF8', roughness: 0.38, metalness: 0.15 })
    );
    const chromeMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.22, metalness: 0.82 })
    );

    // Dual-layer chamfered chassis + glowing RGB underglow diffuser
    const lowerBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.075, 0.46)), baseMat);
    lowerBody.position.y = -0.025;
    lowerBody.castShadow = true;
    const rgbStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.135, 0.028, 0.475)), rgbMat);
    rgbStrip.position.y = 0.012;
    const upperBezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.08, 0.07, 0.425)), topCaseMat);
    upperBezel.position.y = 0.045;
    upperBezel.castShadow = true;
    group.add(lowerBody, rgbStrip, upperBezel);

    // 6 Shared Keycap Materials (module-level cached, zero per-key material overhead!)
    const km = getSharedKeyboardKeycapMats();
    const key1uGeo = trackGeo(new THREE.BoxGeometry(0.095, 0.064, 0.092));
    const keyWideGeo = trackGeo(new THREE.BoxGeometry(0.19, 0.064, 0.092));
    const spaceGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.064, 0.092));

    const addKey = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      x: number,
      z: number,
      hOff = 0
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, 0.1 + hOff, z);
      group.add(m);
    };

    // Row 0 (Top): Red ESC + colorful number/function keys + wider Backspace
    addKey(key1uGeo, km.esc, -0.44, -0.125, 0.006);
    const r0Mats = [km.white, km.yellow, km.cyan, km.white, km.purple, km.white];
    for (let c = 0; c < 6; c++) {
      addKey(key1uGeo, r0Mats[c], -0.31 + c * 0.115, -0.125);
    }
    addKey(keyWideGeo, km.yellow, 0.41, -0.125);

    // Row 1 (Mid): Mod + letter keys + prominent wide Cyan/Blue Enter key
    addKey(key1uGeo, km.purple, -0.44, -0.005);
    const r1Mats = [km.white, km.white, km.cyan, km.white, km.white, km.yellow];
    for (let c = 0; c < 6; c++) {
      addKey(key1uGeo, r1Mats[c], -0.31 + c * 0.115, -0.005);
    }
    addKey(keyWideGeo, km.enter, 0.41, -0.005, 0.005);

    // Row 2 (Bottom): Left mods + Long Spacebar + Right arrow/mod keys
    addKey(key1uGeo, km.cyan, -0.44, 0.115);
    addKey(key1uGeo, km.white, -0.325, 0.115);
    addKey(spaceGeo, km.white, 0.0, 0.115, 0.004);
    addKey(key1uGeo, km.purple, 0.325, 0.115);
    addKey(key1uGeo, km.cyan, 0.44, 0.115);

    // Coiled Aviator Cable Stub on back edge (-Z)
    const usbPlug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 0.04, 0.08)), chromeMat);
    usbPlug.position.set(-0.22, 0.03, -0.25);
    const coilGeo = trackGeo(new THREE.TorusGeometry(0.034, 0.012, 6, 12));
    for (let i = 0; i < 5; i++) {
      const coil = new THREE.Mesh(coilGeo, cableMat);
      coil.position.set(-0.14 + i * 0.034, 0.03, -0.295);
      coil.rotation.y = Math.PI / 2;
      group.add(coil);
    }
    const aviator = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.09, 10)),
      chromeMat
    );
    aviator.rotation.z = Math.PI / 2;
    aviator.position.set(0.06, 0.03, -0.295);
    group.add(usbPlug, aviator);

    return makeResult(group, (_opts, time) => {
      rgbMat.color.setHSL((time * 0.35) % 1, 0.9, 0.6);
    });
  }

  // =========================================================================
  // 2. 平底锅 (Recessed Skillet Bowl, Riveted Handle, Tail Hole & Mini Sunny-Side-Up Egg!)
  // =========================================================================
  if (kind === 'frying_pan') {
    const ironMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#24272F', roughness: 0.32, metalness: 0.68 })
    );
    const innerIronMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#191B21',
        roughness: 0.28,
        metalness: 0.62,
        side: THREE.DoubleSide,
      })
    );
    const steelMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#BCC7D6', roughness: 0.22, metalness: 0.85 })
    );
    const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: '#B86E38', roughness: 0.62 }));
    const eggWhiteMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#FFFDF7', roughness: 0.3, metalness: 0.02 })
    );
    const eggYolkMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FFA516',
        emissive: '#FF7B00',
        emissiveIntensity: 0.14,
        roughness: 0.16,
      })
    );

    // Sloped outer skillet wall (open-top frustum) + recessed bottom floor + rolled steel rim
    const panWall = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.38, 0.31, 0.11, 24, 1, true)),
      innerIronMat
    );
    panWall.position.set(0, 0.015, 0.28);
    panWall.castShadow = true;

    const panBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.312, 0.305, 0.036, 24)),
      ironMat
    );
    panBase.position.set(0, -0.032, 0.28);
    panBase.castShadow = true;

    const panRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.376, 0.024, 8, 24)), steelMat);
    panRim.rotation.x = Math.PI / 2;
    panRim.position.set(0, 0.07, 0.28);

    // Metal bolster connector + 2 rivets + wooden grip + tail hanging ring
    const bolster = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.048, 0.15)), steelMat);
    bolster.position.set(0, 0.032, -0.11);
    const rivetGeo = trackGeo(new THREE.SphereGeometry(0.017, 8, 6));
    const rivet1 = new THREE.Mesh(rivetGeo, steelMat);
    rivet1.position.set(0.026, 0.06, -0.09);
    const rivet2 = new THREE.Mesh(rivetGeo, steelMat);
    rivet2.position.set(-0.026, 0.06, -0.09);

    const handle = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.052, 0.36, 6, 10)), woodMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, 0.028, -0.34);
    handle.castShadow = true;

    const hangLoop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.042, 0.013, 6, 12)), steelMat);
    hangLoop.rotation.x = Math.PI / 2;
    hangLoop.position.set(0, 0.028, -0.57);

    // Cute 3D Mini Sunny-Side-Up Fried Egg sizzling in the center of the pan!
    const eggGroup = new THREE.Group();
    eggGroup.position.set(0, -0.005, 0.28);

    const whiteMain = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.175, 16, 10)), eggWhiteMat);
    whiteMain.scale.set(1.06, 0.14, 0.94);
    const whiteLobeA = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 12, 8)), eggWhiteMat);
    whiteLobeA.scale.set(1.0, 0.14, 1.0);
    whiteLobeA.position.set(0.095, 0.002, 0.055);
    const whiteLobeB = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 12, 8)), eggWhiteMat);
    whiteLobeB.scale.set(1.0, 0.14, 1.0);
    whiteLobeB.position.set(-0.09, 0.002, -0.055);

    const yolk = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.078, 14, 10)), eggYolkMat);
    yolk.scale.set(1.0, 0.62, 1.0);
    yolk.position.set(0.015, 0.036, 0.005);

    const yolkSpec = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.018, 8, 6)),
      trackMat(new THREE.MeshBasicMaterial({ color: '#FFFDF5' }))
    );
    yolkSpec.position.set(0.042, 0.068, 0.028);

    eggGroup.add(whiteMain, whiteLobeA, whiteLobeB, yolk, yolkSpec);

    group.add(panWall, panBase, panRim, bolster, rivet1, rivet2, handle, hangLoop, eggGroup);

    return makeResult(group, (opts, time) => {
      const freq = opts.held ? 11.5 : 5.2;
      const amp = opts.held ? 0.075 : 0.032;
      const jig = Math.sin(time * freq) * amp;
      eggGroup.scale.set(1 + jig, 1 - jig * 0.75, 1 + jig);
      eggGroup.rotation.y = Math.sin(time * (freq * 0.45)) * 0.12;
      yolk.position.y = 0.036 + Math.abs(jig) * 0.12;
    });
  }

  // =========================================================================
  // 3. 马桶搋子 (Stepped Bellows Collar, Thick Flared Lip, Chrome Ferrule & Hanging Cap)
  // =========================================================================
  if (kind === 'plunger') {
    const cupMat = trackMat(new THREE.MeshStandardMaterial({ color: '#E83A47', roughness: 0.3 }));
    const cupInnerMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#7D1922', roughness: 0.55 })
    );
    const stickMat = trackMat(new THREE.MeshStandardMaterial({ color: '#D79E61', roughness: 0.62 }));
    const ferruleMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.22, metalness: 0.82 })
    );
    const capMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2EC4B6', roughness: 0.36 }));

    // Rubber suction dome facing +Z with thick flared lip & dark concave underside
    const cup = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.24, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.6)),
      cupMat
    );
    cup.rotation.x = -Math.PI / 2;
    cup.position.set(0, 0, 0.35);
    cup.castShadow = true;

    const flaredLip = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.232, 0.044, 10, 20)), cupMat);
    flaredLip.position.set(0, 0, 0.425);

    const innerShadow = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.21, 16)), cupInnerMat);
    innerShadow.position.set(0, 0, 0.415);

    // Stepped accordion bellows neck rings behind the dome
    const bellow1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.115, 0.028, 8, 16)), cupMat);
    bellow1.position.set(0, 0, 0.255);
    const bellow2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.088, 0.024, 8, 16)), cupMat);
    bellow2.position.set(0, 0, 0.205);

    // Metallic ferrule gripping the wooden handle
    const ferrule = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.056, 0.064, 0.09, 12)),
      ferruleMat
    );
    ferrule.rotation.x = Math.PI / 2;
    ferrule.position.set(0, 0, 0.145);

    const handle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.046, 0.046, 0.72, 12)),
      stickMat
    );
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, 0, -0.22);
    handle.castShadow = true;

    // Colorful hanging tail cap + loop
    const endCap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.052, 0.048, 0.08, 12)),
      capMat
    );
    endCap.rotation.x = Math.PI / 2;
    endCap.position.set(0, 0, -0.59);
    const hangRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.042, 0.013, 6, 12)), capMat);
    hangRing.position.set(0, 0, -0.66);

    group.add(cup, flaredLip, innerShadow, bellow1, bellow2, ferrule, handle, endCap, hangRing);
    return makeResult(group);
  }

  // =========================================================================
  // 4. 电击枪 (Hazard Caution Stripes, Battery LED Bar, Trigger Guard & Dynamic Zigzag Arc!)
  // =========================================================================
  if (kind === 'taser') {
    const bodyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFD12A', roughness: 0.34 }));
    const hazardMat = trackMat(
      new THREE.MeshStandardMaterial({ map: getTaserHazardTexture(), roughness: 0.36 })
    );
    const gripMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#222630', roughness: 0.58, metalness: 0.15 })
    );
    const metalMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#B8C4D4', roughness: 0.22, metalness: 0.85 })
    );
    const ledMat = trackMat(new THREE.MeshBasicMaterial({ color: '#22E584' }));
    const arcMat = trackMat(new THREE.MeshBasicMaterial({ color: '#7DF9FF' }));

    const barrel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.17, 0.44)), bodyMat);
    barrel.position.set(0, 0.06, 0.08);
    barrel.castShadow = true;

    // Hazard diagonal stripe armor side plates
    const stripePlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.194, 0.075, 0.28)), hazardMat);
    stripePlate.position.set(0, 0.075, 0.12);

    // Top dark tactical rail & grip + sculpted trigger guard bow
    const topRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.04, 0.36)), gripMat);
    topRail.position.set(0, 0.155, 0.06);

    const grip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.135, 0.29, 0.155)), gripMat);
    grip.position.set(0, -0.12, -0.07);
    grip.rotation.x = 0.26;

    const guardBottom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.025, 0.16)), gripMat);
    guardBottom.position.set(0, -0.1, 0.07);
    const guardFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.12, 0.025)), gripMat);
    guardFront.position.set(0, -0.045, 0.14);
    const trigger = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.07, 0.025)), bodyMat);
    trigger.position.set(0, -0.055, 0.05);
    trigger.rotation.x = -0.35;

    // Side LED Battery Indicator Bars (3 segments on both flanks)
    const ledSegGeo = trackGeo(new THREE.BoxGeometry(0.198, 0.024, 0.032));
    for (let i = 0; i < 3; i++) {
      const led = new THREE.Mesh(ledSegGeo, ledMat);
      led.position.set(0, 0.025, -0.08 + i * 0.048);
      group.add(led);
    }

    // Twin metallic electrodes + glowing arc prongs
    const prongGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.16, 8));
    const prongL = new THREE.Mesh(prongGeo, metalMat);
    prongL.rotation.x = Math.PI / 2;
    prongL.position.set(0.056, 0.08, 0.35);
    const prongR = prongL.clone();
    prongR.position.x = -0.056;

    // 3-Segment Dynamic High-Frequency Zigzag Lightning Arc between electrode tips!
    const arcGroup = new THREE.Group();
    const arcSegGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 1, 5));
    const arcSegs = [
      new THREE.Mesh(arcSegGeo, arcMat),
      new THREE.Mesh(arcSegGeo, arcMat),
      new THREE.Mesh(arcSegGeo, arcMat),
    ];
    arcGroup.add(...arcSegs);

    group.add(barrel, stripePlate, topRail, grip, guardBottom, guardFront, trigger, prongL, prongR, arcGroup);

    const aPts = [
      new THREE.Vector3(-0.056, 0.08, 0.42),
      new THREE.Vector3(-0.018, 0.095, 0.43),
      new THREE.Vector3(0.018, 0.068, 0.415),
      new THREE.Vector3(0.056, 0.08, 0.42),
    ];
    const tmpDir = new THREE.Vector3();

    return makeResult(group, (_opts, time) => {
      const active = Math.sin(time * 38) > -0.35;
      arcGroup.visible = active;
      if (active) {
        arcMat.color.set(Math.sin(time * 54) > 0 ? '#7DF9FF' : '#FFF48F');
        // High-frequency zigzag vertex jitter
        aPts[1].set(
          -0.018 + Math.sin(time * 85) * 0.014,
          0.08 + Math.sin(time * 110 + 1.2) * 0.036,
          0.42 + Math.cos(time * 95) * 0.022
        );
        aPts[2].set(
          0.018 + Math.cos(time * 90) * 0.014,
          0.08 + Math.cos(time * 125 + 2.4) * 0.036,
          0.42 + Math.sin(time * 102) * 0.022
        );
        for (let i = 0; i < 3; i++) {
          tmpDir.subVectors(aPts[i + 1], aPts[i]);
          const len = Math.max(0.005, tmpDir.length());
          arcSegs[i].position.copy(aPts[i]).addScaledVector(tmpDir, 0.5);
          arcSegs[i].scale.set(1, len, 1);
          arcSegs[i].quaternion.setFromUnitVectors(UP_VEC, tmpDir.divideScalar(len));
        }
      }
      ledMat.color.set(Math.sin(time * 6) > -0.5 ? '#22E584' : '#38BDF8');
    });
  }

  // =========================================================================
  // 5. 冰冻枪 (Sloped Cryo Armor, Barrel Fins, Pressure Gauges, Ice Crystal Ring & Glowing LN2 Tank!)
  // =========================================================================
  if (kind === 'freeze_gun') {
    const shellMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#ECF8FF', roughness: 0.26, metalness: 0.16 })
    );
    const armorMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#1E9CE6', roughness: 0.32, metalness: 0.28 })
    );
    const darkMetalMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#2F4863', roughness: 0.35, metalness: 0.65 })
    );
    const glassTankMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#CFFBFF',
        emissive: '#38D9FF',
        emissiveIntensity: 0.25,
        roughness: 0.1,
        transparent: true,
        opacity: 0.44,
      })
    );
    const ln2CoreMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#80F6FF',
        emissive: '#00D9FF',
        emissiveIntensity: 1.1,
        roughness: 0.15,
      })
    );
    const iceRingMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#B8F7FF',
        emissive: '#38BDF8',
        emissiveIntensity: 0.55,
        roughness: 0.14,
        transparent: true,
        opacity: 0.86,
      })
    );
    const dialWhiteMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FFFFFF' }));
    const needleMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FF3B4E' }));

    // Main chassis + angled upper armor shroud + rear cap
    const chassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.24, 0.64)), shellMat);
    chassis.castShadow = true;
    const armorTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.29, 0.11, 0.46)), armorMat);
    armorTop.position.set(0, 0.08, 0.06);
    const frontSlope = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.14, 0.18)), armorMat);
    frontSlope.position.set(0, 0.06, 0.31);
    frontSlope.rotation.x = 0.42;

    // Barrel + 3散热鳍片 (Cooling Fins) + 枪口冰晶护圈 (Ice Crystal Emitter Ring)
    const barrel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.085, 0.1, 0.34, 14)),
      darkMetalMat
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, 0.42);

    const finGeo = trackGeo(new THREE.CylinderGeometry(0.142, 0.142, 0.024, 14));
    for (const fz of [0.33, 0.41, 0.49]) {
      const fin = new THREE.Mesh(finGeo, armorMat);
      fin.rotation.x = Math.PI / 2;
      fin.position.set(0, 0.02, fz);
      group.add(fin);
    }

    const iceGuard = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.155, 0.028, 6, 8)),
      iceRingMat
    );
    iceGuard.position.set(0, 0.02, 0.58);
    const shardGeo = trackGeo(new THREE.ConeGeometry(0.032, 0.11, 5));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const sh = new THREE.Mesh(shardGeo, iceRingMat);
      sh.position.set(Math.cos(a) * 0.16, 0.02 + Math.sin(a) * 0.16, 0.59);
      sh.rotation.z = a - Math.PI / 2;
      sh.rotation.x = 0.35;
      group.add(sh);
    }

    // Side Micro Pressure Gauges (Left & Right)
    const gaugeRimGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.028, 12));
    const gaugeFaceGeo = trackGeo(new THREE.CircleGeometry(0.052, 12));
    const needleGeo = trackGeo(new THREE.BoxGeometry(0.008, 0.042, 0.008));
    for (const sx of [-1, 1]) {
      const rim = new THREE.Mesh(gaugeRimGeo, darkMetalMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(sx * 0.145, 0.02, -0.06);
      const face = new THREE.Mesh(gaugeFaceGeo, dialWhiteMat);
      face.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      face.position.set(sx * 0.161, 0.02, -0.06);
      const ndl = new THREE.Mesh(needleGeo, needleMat);
      ndl.position.set(sx * 0.164, 0.03, -0.05);
      ndl.rotation.x = 0.6;
      group.add(rim, face, ndl);
    }

    // Translucent Cryo Tank + Glowing Liquid Nitrogen Inner Core + Floating Bubble Rings!
    const tankOuter = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.118, 0.28, 8, 14)),
      glassTankMat
    );
    tankOuter.rotation.x = Math.PI / 2;
    tankOuter.position.set(0, 0.22, 0.0);

    const ln2Core = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.048, 0.048, 0.34, 10)),
      ln2CoreMat
    );
    ln2Core.rotation.x = Math.PI / 2;
    ln2Core.position.set(0, 0.22, 0.0);

    const bubbleGeo = trackGeo(new THREE.TorusGeometry(0.072, 0.012, 6, 12));
    const bubbles: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(bubbleGeo, iceRingMat);
      b.position.set(0, 0.22, -0.12 + i * 0.12);
      group.add(b);
      bubbles.push(b);
    }

    // Ergonomic Rear Grip & Foregrip
    const grip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.26, 0.15)), armorMat);
    grip.position.set(0, -0.2, -0.16);
    grip.rotation.x = 0.2;
    const foreGrip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 10)), darkMetalMat);
    foreGrip.position.set(0, -0.17, 0.2);

    group.add(chassis, armorTop, frontSlope, barrel, iceGuard, tankOuter, ln2Core, grip, foreGrip);

    return makeResult(group, (_opts, time) => {
      ln2CoreMat.emissiveIntensity = 0.85 + 0.45 * Math.sin(time * 6.5);
      iceGuard.rotation.z = time * 1.4;
      for (let i = 0; i < bubbles.length; i++) {
        const phase = (time * 0.8 + i / bubbles.length) % 1;
        bubbles[i].position.z = -0.14 + phase * 0.28;
        const sc = 0.68 + Math.sin(phase * Math.PI) * 0.42;
        bubbles[i].scale.setScalar(sc);
      }
    });
  }

  // =========================================================================
  // 6. 冰美式浓缩罐头 (Translucent Iced Cup, Dark Espresso + Ice Cubes, Sleeve, Dome Lid & Bent Straw!)
  // =========================================================================
  if (kind === 'americano') {
    const outerCupMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#F5FDFF',
        roughness: 0.12,
        transparent: true,
        opacity: 0.34,
      })
    );
    const espressoMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#2B1409', roughness: 0.18, metalness: 0.05 })
    );
    const cremaMat = trackMat(new THREE.MeshStandardMaterial({ color: '#7D4724', roughness: 0.38 }));
    const iceMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#DFF8FF',
        roughness: 0.1,
        transparent: true,
        opacity: 0.72,
      })
    );
    const sleeveMat = trackMat(
      new THREE.MeshStandardMaterial({ map: getAmericanoSleeveTexture(), roughness: 0.74 })
    );
    const lidMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#EFFBFF',
        roughness: 0.14,
        transparent: true,
        opacity: 0.56,
      })
    );
    const strawMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1FBF9F', roughness: 0.32 }));

    // Inner dark espresso fill + frothy crema top disc
    const liquid = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.152, 0.12, 0.34, 16)),
      espressoMat
    );
    liquid.position.y = -0.025;
    liquid.castShadow = true;
    const crema = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.153, 0.152, 0.024, 16)), cremaMat);
    crema.position.y = 0.148;

    // 3 Translucent Floating Ice Cubes bobbing in the espresso!
    const iceGeo = trackGeo(new THREE.BoxGeometry(0.066, 0.058, 0.066));
    const iceCubes: THREE.Mesh[] = [];
    const iceSpots: [number, number, number, number][] = [
      [-0.048, 0.132, 0.032, 0.35],
      [0.054, 0.138, -0.022, -0.45],
      [-0.005, 0.128, -0.056, 0.7],
    ];
    for (const [ix, iy, iz, rot] of iceSpots) {
      const cube = new THREE.Mesh(iceGeo, iceMat);
      cube.position.set(ix, iy, iz);
      cube.rotation.set(rot, rot * 1.4, rot * 0.6);
      group.add(cube);
      iceCubes.push(cube);
    }

    // Translucent outer ice cup + kraft printed "☕ 续命冰美式" sleeve
    const outerCup = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.168, 0.132, 0.42, 18)),
      outerCupMat
    );
    const sleeve = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.167, 0.148, 0.175, 18, 1, true)),
      sleeveMat
    );
    sleeve.position.y = -0.02;

    // Clear dome lid + crisp rim ring
    const lidRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.172, 0.016, 8, 20)), lidMat);
    lidRim.rotation.x = Math.PI / 2;
    lidRim.position.y = 0.21;
    const lidDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.168, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      lidMat
    );
    lidDome.position.y = 0.21;

    // Bent-elbow green straw
    const strawStem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.36, 8)),
      strawMat
    );
    strawStem.position.set(0.015, 0.26, 0);
    const strawElbow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 8, 6)), strawMat);
    strawElbow.position.set(0.015, 0.44, 0);
    const strawTip = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.13, 8)),
      strawMat
    );
    strawTip.position.set(0.068, 0.47, 0);
    strawTip.rotation.z = -1.1;

    group.add(liquid, crema, outerCup, sleeve, lidRim, lidDome, strawStem, strawElbow, strawTip);

    return makeResult(group, (opts, time) => {
      if (!opts.held) {
        group.rotation.y = time * 1.5;
      }
      iceCubes.forEach((cube, idx) => {
        cube.position.y = 0.132 + Math.sin(time * 3.8 + idx * 2.1) * 0.01;
      });
    });
  }

  // =========================================================================
  // 6b. 摸鱼珍珠奶茶 (Brown-Sugar Tiger Stripes, Tapioca Pearls, Cute Pink Sticker & Sealed Rim!)
  // =========================================================================
  if (kind === 'boba_tea') {
    const cupOuterMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FFFDF8',
        roughness: 0.12,
        transparent: true,
        opacity: 0.36,
      })
    );
    const teaMat = trackMat(
      new THREE.MeshStandardMaterial({ map: getBobaTeaTexture(), roughness: 0.26 })
    );
    const stickerMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: getBobaStickerTexture(),
        roughness: 0.42,
        transparent: true,
        side: THREE.DoubleSide,
      })
    );
    const foamMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFF7E6', roughness: 0.35 }));
    const pearlMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#1F130D', roughness: 0.16, metalness: 0.14 })
    );
    const sealMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#FFE3EE', roughness: 0.24, metalness: 0.08 })
    );
    const strawMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FF5D8F',
        emissive: '#FF5D8F',
        emissiveIntensity: 0.14,
        roughness: 0.3,
      })
    );

    const teaFill = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.162, 0.124, 0.34, 18)),
      teaMat
    );
    teaFill.position.y = -0.02;
    teaFill.castShadow = true;

    const foam = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.168, 0.162, 0.08, 18)),
      foamMat
    );
    foam.position.y = 0.17;

    const outerCup = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.138, 0.44, 18)),
      cupOuterMat
    );
    outerCup.position.y = 0.01;

    // Cute Pink "🧋 全糖去冰" Sticker Wrap
    const stickerWrap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.178, 0.158, 0.17, 18, 1, true)),
      stickerMat
    );
    stickerWrap.position.y = 0.025;

    // Crisp Heat-Sealed Top Film Flange & Rim
    const sealFilm = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.194, 0.194, 0.012, 20)),
      sealMat
    );
    sealFilm.position.y = 0.228;
    const lidRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.184, 0.018, 8, 20)), sealMat);
    lidRim.rotation.x = Math.PI / 2;
    lidRim.position.y = 0.224;

    // Wide slanted boba straw
    const straw = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.48, 10)),
      strawMat
    );
    straw.position.set(0.034, 0.29, 0);
    straw.rotation.z = -0.18;
    straw.castShadow = true;

    group.add(teaFill, foam, outerCup, stickerWrap, sealFilm, lidRim, straw);

    // Glossy black tapioca pearls clustered at the bottom
    const pearlGeo = trackGeo(new THREE.SphereGeometry(0.032, 10, 8));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const r = i % 2 === 0 ? 0.095 : 0.065;
      const py = -0.15 + (i % 3) * 0.042;
      const pearl = new THREE.Mesh(pearlGeo, pearlMat);
      pearl.position.set(Math.cos(a) * r, py, Math.sin(a) * r);
      group.add(pearl);
    }

    return makeResult(group, (opts, time) => {
      if (!opts.held) {
        group.rotation.y = time * 1.4;
      }
    });
  }

  // =========================================================================
  // 7. 香蕉皮 (4 Naturally Splayed Curved Peels, Creamy Flesh Core & Dark Stem Tip!)
  // =========================================================================
  if (kind === 'banana') {
    const peelMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFE03D', roughness: 0.34 }));
    const fleshMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFF7CE', roughness: 0.48 }));
    const tipMat = trackMat(new THREE.MeshStandardMaterial({ color: '#5A3718', roughness: 0.72 }));

    const petalGeo = getBananaPetalGeo();
    const petalTipGeo = trackGeo(new THREE.SphereGeometry(0.034, 8, 6));
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const petalHolder = new THREE.Group();
      petalHolder.rotation.y = angle;
      const petal = new THREE.Mesh(petalGeo, peelMat);
      petal.castShadow = true;
      const tip = new THREE.Mesh(petalTipGeo, tipMat);
      tip.position.set(0.32, 0.018, 0);
      tip.scale.set(1.2, 0.65, 0.85);
      petalHolder.add(petal, tip);
      group.add(petalHolder);
    }

    // Creamy inner fruit core peeking out at center + dark fibrous stem cap
    const core = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.065, 0.095, 0.13, 12)),
      fleshMat
    );
    core.position.y = 0.11;
    const stem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.036, 0.056, 0.12, 10)),
      tipMat
    );
    stem.position.y = 0.22;
    group.add(core, stem);

    return makeResult(group);
  }

  // =========================================================================
  // 8. 3秒定时圆球炸弹 (Riveted Brass Collar, Curved Hemp Fuse & Multi-Point Star Spark!)
  // =========================================================================
  if (kind === 'bomb') {
    const bombMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#252630',
        emissive: '#FF2A2A',
        emissiveIntensity: 0.05,
        roughness: 0.26,
        metalness: 0.34,
      })
    );
    const brassMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#D6A43E', roughness: 0.28, metalness: 0.78 })
    );
    const hempMat = trackMat(new THREE.MeshStandardMaterial({ color: '#DEC18D', roughness: 0.92 }));
    const sparkCoreMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FFFDE7' }));
    const sparkOuterMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FF9F1C' }));

    const sphere = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(radius, 22, 16)), bombMat);
    sphere.castShadow = true;
    group.add(sphere);

    // Riveted brass fuse collar base
    const collar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.115, 0.145, 0.1, 14)),
      brassMat
    );
    collar.position.y = radius * 0.92;
    group.add(collar);

    const rivetGeo = trackGeo(new THREE.SphereGeometry(0.019, 6, 6));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const rv = new THREE.Mesh(rivetGeo, brassMat);
      rv.position.set(Math.cos(a) * 0.125, radius * 0.93, Math.sin(a) * 0.125);
      group.add(rv);
    }

    // Curved braided hemp fuse
    const fuse = new THREE.Mesh(getBombFuseGeo(), hempMat);
    fuse.position.set(0, radius * 0.96, 0);
    group.add(fuse);

    // Multi-point spinning starburst spark group at tip of curved fuse
    const sparkGroup = new THREE.Group();
    sparkGroup.position.set(0.14, radius * 0.96 + 0.22, -0.02);
    const starA = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.095, 0)), sparkOuterMat);
    const starB = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.095, 0)), sparkOuterMat);
    starB.rotation.set(Math.PI / 4, Math.PI / 4, 0);
    const starCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.056, 0)), sparkCoreMat);
    sparkGroup.add(starA, starB, starCore);
    group.add(sparkGroup);

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#FF4040',
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
      })
    );
    const ring = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.5, 0.65, 24)), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -radius + 0.04;
    group.add(ring);

    return makeResult(group, (opts, time) => {
      const fuseRatio = opts.fuseRatio ?? 0;
      const lit = fuseRatio > 0.001;
      const isGolden = Boolean(opts.isGoldenBomb);
      if (isGolden) {
        bombMat.color.set('#FFD23F');
        bombMat.emissive.set('#FF9F1C');
        bombMat.metalness = 0.85;
        bombMat.roughness = 0.16;
        ringMat.color.set('#FFD23F');
      }
      sparkGroup.visible = lit;
      ring.visible = lit;
      if (lit) {
        const freq = 8 + fuseRatio * 26;
        const pulse = 0.5 + 0.5 * Math.sin(time * freq);
        bombMat.emissiveIntensity = (isGolden ? 0.35 : 0.12) + fuseRatio * 1.15 * pulse;
        const s = 1 + fuseRatio * 0.22 * pulse;
        sphere.scale.setScalar(s);
        sparkGroup.scale.setScalar((isGolden ? 1.28 : 0.85) + pulse * 0.82);
        sparkGroup.rotation.set(time * 10, time * 14, time * 8);
        sparkOuterMat.color.set(pulse > 0.5 ? '#FFE047' : '#FF5A1F');
        ring.scale.setScalar((isGolden ? 1.35 : 1.0) + fuseRatio * (isGolden ? 4.8 : 3.8));
        ringMat.opacity = 0.22 + fuseRatio * 0.38 * pulse;
      } else {
        bombMat.emissiveIntensity = isGolden ? 0.32 : 0.05;
        sphere.scale.setScalar(1);
      }
    });
  }

  // =========================================================================
  // 9. 巨型咸鱼 (Scale & Salt Frost Texture, Dorsal/Pectoral/Forked Fins, Gill Curves, Hemp Tail Tie & Deadpan Eyes!)
  // =========================================================================
  const bodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: getSaltedFishTexture(),
      roughness: 0.38,
      metalness: 0.18,
    })
  );
  const bellyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#EAF4FA', roughness: 0.45 }));
  const finMat = trackMat(new THREE.MeshStandardMaterial({ color: '#4E7A99', roughness: 0.48 }));
  const gillMat = trackMat(new THREE.MeshStandardMaterial({ color: '#305069', roughness: 0.6 }));
  const ropeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#C89B62', roughness: 0.92 }));
  const eyeMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FFFFFF' }));
  const lidMat = trackMat(new THREE.MeshStandardMaterial({ color: '#6E9AB8', roughness: 0.45 }));
  const pupilMat = trackMat(new THREE.MeshBasicMaterial({ color: '#14161D' }));

  const fishBody = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.19, 0.62, 8, 16)), bodyMat);
  fishBody.rotation.x = Math.PI / 2;
  fishBody.scale.set(0.7, 1.0, 1.0);
  fishBody.castShadow = true;
  group.add(fishBody);

  const belly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.165, 14, 12)), bellyMat);
  belly.scale.set(0.72, 0.62, 2.15);
  belly.position.set(0, -0.075, 0.02);
  group.add(belly);

  // Dorsal fin along back spine
  const dorsalFin = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.24, 4)), finMat);
  dorsalFin.scale.set(0.24, 1.0, 1.65);
  dorsalFin.rotation.x = -0.32;
  dorsalFin.position.set(0, 0.2, -0.04);
  group.add(dorsalFin);

  // Pectoral side fins (left & right)
  const pecGeo = trackGeo(new THREE.ConeGeometry(0.09, 0.22, 4));
  for (const side of [-1, 1]) {
    const pf = new THREE.Mesh(pecGeo, finMat);
    pf.scale.set(0.28, 1.0, 0.85);
    pf.position.set(side * 0.145, -0.055, 0.08);
    pf.rotation.z = side * -1.05;
    pf.rotation.x = -0.45;
    group.add(pf);
  }

  // Forked V-tail fin (two angled tail lobes)
  const tailLobeGeo = trackGeo(new THREE.ConeGeometry(0.13, 0.34, 4));
  for (const sy of [-1, 1]) {
    const lobe = new THREE.Mesh(tailLobeGeo, finMat);
    lobe.scale.set(0.28, 1.0, 0.85);
    lobe.rotation.x = Math.PI / 2 + sy * 0.42;
    lobe.position.set(0, sy * 0.075, -0.52);
    group.add(lobe);
  }

  // Coarse hemp twine wraps + knot tied around narrow tail wrist!
  const twineGeo = trackGeo(new THREE.TorusGeometry(0.095, 0.02, 6, 14));
  for (let i = 0; i < 3; i++) {
    const wrap = new THREE.Mesh(twineGeo, ropeMat);
    wrap.position.set(0, 0, -0.35 - i * 0.03);
    wrap.scale.set(0.75, 1.05, 1.0);
    group.add(wrap);
  }
  const ropeTail = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.055, 0.015, 6, 10)), ropeMat);
  ropeTail.position.set(0, -0.13, -0.38);
  ropeTail.rotation.y = Math.PI / 2;
  group.add(ropeTail);

  // Curved gill arcs + half-lidded comical deadpan eyes + tiny "o" mouth
  const gillGeo = trackGeo(new THREE.TorusGeometry(0.085, 0.012, 6, 12, Math.PI * 0.72));
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.058, 10, 8));
  const lidGeo = trackGeo(new THREE.SphereGeometry(0.062, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.42));
  const pupilGeo = trackGeo(new THREE.SphereGeometry(0.024, 8, 8));
  for (const side of [1, -1]) {
    const gill = new THREE.Mesh(gillGeo, gillMat);
    gill.position.set(side * 0.125, -0.005, 0.18);
    gill.rotation.y = side * (Math.PI / 2);
    gill.rotation.z = -Math.PI * 0.35;

    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * 0.12, 0.052, 0.285);
    const lid = new THREE.Mesh(lidGeo, lidMat);
    lid.position.set(side * 0.12, 0.055, 0.285);
    lid.rotation.z = side * -0.15;
    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(side * 0.168, 0.044, 0.298);
    group.add(gill, eye, lid, pupil);
  }

  const mouth = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.036, 0.012, 6, 12)), gillMat);
  mouth.position.set(0, -0.025, 0.485);
  group.add(mouth);

  return makeResult(group);
}

/**
 * 3D Target Reticle projected onto the arena deck for eliminated spectators aiming their throwables!
 */
export function createSpectatorReticle(): {
  group: THREE.Group;
  update: (x: number, z: number, ready: boolean, time: number) => void;
} {
  const group = new THREE.Group();
  group.visible = false;

  const ringMat = new THREE.MeshBasicMaterial({
    color: '#FFE047',
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });
  const outerRing = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.86, 32), ringMat);
  outerRing.rotation.x = -Math.PI / 2;
  group.add(outerRing);

  const innerDot = new THREE.Mesh(new THREE.CircleGeometry(0.16, 18), ringMat);
  innerDot.rotation.x = -Math.PI / 2;
  group.add(innerDot);

  const barGeo = new THREE.PlaneGeometry(0.45, 0.1);
  for (let i = 0; i < 4; i++) {
    const bar = new THREE.Mesh(barGeo, ringMat);
    const a = (i / 4) * Math.PI * 2;
    bar.rotation.x = -Math.PI / 2;
    bar.rotation.z = -a;
    bar.position.set(Math.cos(a) * 0.95, 0.01, Math.sin(a) * 0.95);
    group.add(bar);
  }

  return {
    group,
    update(x: number, z: number, ready: boolean, time: number) {
      group.position.set(x, 0.06, z);
      group.rotation.y = time * (ready ? 1.8 : 0.4);
      const pulse = ready ? 1.0 + Math.sin(time * 8) * 0.08 : 0.85;
      group.scale.setScalar(pulse);
      ringMat.color.set(ready ? '#FFE047' : '#FF7B7B');
      ringMat.opacity = ready ? 0.92 : 0.45;
    },
  };
}

export interface LandingWarningVisual {
  group: THREE.Group;
  update: (x: number, z: number, progress: number, radius: number, isGolden: boolean, time: number) => void;
  dispose: () => void;
}

/**
 * Dynamic shrinking red/gold ground warning ring + drop shadow for incoming Spectator throwables!
 */
export function createLandingWarningRing(): LandingWarningVisual {
  const group = new THREE.Group();

  const shadowGeo = new THREE.CircleGeometry(1.0, 28);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: '#190E16',
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;

  const outerGeo = new THREE.RingGeometry(0.88, 1.0, 36);
  const outerMat = new THREE.MeshBasicMaterial({
    color: '#FF3B4E',
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const outerRing = new THREE.Mesh(outerGeo, outerMat);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.045;

  const fillGeo = new THREE.CircleGeometry(0.88, 32);
  const fillMat = new THREE.MeshBasicMaterial({
    color: '#FF3B4E',
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const fillDisc = new THREE.Mesh(fillGeo, fillMat);
  fillDisc.rotation.x = -Math.PI / 2;
  fillDisc.position.y = 0.038;

  const innerGeo = new THREE.RingGeometry(0.76, 0.92, 32);
  const innerMat = new THREE.MeshBasicMaterial({
    color: '#FFE066',
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const innerRing = new THREE.Mesh(innerGeo, innerMat);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.052;

  group.add(shadow, fillDisc, outerRing, innerRing);

  return {
    group,
    update(x, z, progress, radius, isGolden, time) {
      const p = THREE.MathUtils.clamp(progress, 0, 1);
      const r = Math.max(0.65, radius);
      group.position.set(x, 0, z);

      const pulse = 0.5 + 0.5 * Math.sin(time * 24);
      outerRing.scale.setScalar(r * (1 + pulse * 0.04));
      fillDisc.scale.setScalar(r);
      const shrink = Math.max(0.14, 1 - p * 0.86);
      innerRing.scale.setScalar(r * shrink);
      shadow.scale.setScalar(r * (0.28 + p * 0.45));
      shadowMat.opacity = 0.14 + p * 0.34;

      if (isGolden) {
        outerMat.color.set(pulse > 0.5 ? '#FFD23F' : '#FF3B4E');
        fillMat.color.set('#FFB703');
        fillMat.opacity = 0.18 + p * 0.22;
        innerMat.color.set('#FFF8B8');
      } else {
        outerMat.color.set('#FF3B4E');
        fillMat.color.set('#FF3B4E');
        fillMat.opacity = 0.12 + p * 0.2;
        innerMat.color.set('#FFE066');
      }
      outerMat.opacity = 0.72 + pulse * 0.28;
    },
    dispose() {
      shadowGeo.dispose();
      shadowMat.dispose();
      outerGeo.dispose();
      outerMat.dispose();
      fillGeo.dispose();
      fillMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
    },
  };
}
