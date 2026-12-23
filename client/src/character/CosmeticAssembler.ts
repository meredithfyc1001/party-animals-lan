import * as THREE from 'three';
import type { CosmeticSlot } from '@shared/cosmetics';

export interface CosmeticMotionInput {
  horizSpeed: number;
  velY: number;
  grounded: boolean;
  isKo: boolean;
  dt: number;
  time: number;
}

export interface NeckOutfitClearance {
  hasOutfit: boolean;
  chestExtraZ: number;
  drapeExtraTilt: number;
  neckScale: number;
}

export interface MountedCosmeticHandle {
  group: THREE.Group;
  update: (motion: CosmeticMotionInput) => void;
  setOutfitClearance?: (clearance: NeckOutfitClearance) => void;
  dispose: () => void;
}

export interface OutfitArmSleeveHandle {
  group: THREE.Group;
  dispose: () => void;
}

// ===== Cached Procedural Canvas Textures =====
let cachedPennantTex: THREE.CanvasTexture | null = null;
let cachedBadgeTex: THREE.CanvasTexture | null = null;
let cachedNightcapTex: THREE.CanvasTexture | null = null;
let cachedPlaidTex: THREE.CanvasTexture | null = null;
let cachedDenimTex: THREE.CanvasTexture | null = null;
let cachedSailorTex: THREE.CanvasTexture | null = null;
let cachedHawaiianTex: THREE.CanvasTexture | null = null;
let cachedEmperorTex: THREE.CanvasTexture | null = null;
let cachedHeadbandTex: THREE.CanvasTexture | null = null;
let cachedSleepMaskTex: THREE.CanvasTexture | null = null;
let cachedGoldCoinTex: THREE.CanvasTexture | null = null;
let cachedScarfTex: THREE.CanvasTexture | null = null;
let cachedTurtleTex: THREE.CanvasTexture | null = null;
let cachedStrawTex: THREE.CanvasTexture | null = null;

function finalizeTex(c: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  return tex;
}

function getPennantTexture(): THREE.CanvasTexture {
  if (cachedPennantTex) return cachedPennantTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#D90429';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#FFD147';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);

  ctx.fillStyle = '#FFE066';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', c.width / 2, 54);

  ctx.fillStyle = '#FFE873';
  ctx.font = '900 48px "Microsoft YaHei", "PingFang SC", sans-serif';
  ['摸', '鱼', '冠', '军'].forEach((ch, idx) => {
    ctx.fillText(ch, c.width / 2, 112 + idx * 52);
  });

  cachedPennantTex = finalizeTex(c);
  return cachedPennantTex;
}

function getBadgeTexture(): THREE.CanvasTexture {
  if (cachedBadgeTex) return cachedBadgeTex;
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 200;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#3A86FF';
  ctx.fillRect(0, 0, c.width, 46);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 22px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VIP 工牌', c.width / 2, 31);

  ctx.fillStyle = '#FFE066';
  ctx.beginPath();
  ctx.arc(c.width / 2, 92, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2B2320';
  ctx.beginPath();
  ctx.arc(c.width / 2 - 9, 88, 4, 0, Math.PI * 2);
  ctx.arc(c.width / 2 + 9, 88, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2B2D42';
  ctx.font = '900 24px "Microsoft YaHei", sans-serif';
  ctx.fillText('摸鱼专员', c.width / 2, 152);
  ctx.fillStyle = '#8D99AE';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('NO.007-SLACK', c.width / 2, 180);

  cachedBadgeTex = finalizeTex(c);
  return cachedBadgeTex;
}

function getNightcapTexture(): THREE.CanvasTexture {
  if (cachedNightcapTex) return cachedNightcapTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  for (let y = 0; y < 128; y += 16) {
    ctx.fillStyle = (y / 16) % 2 === 0 ? '#5C9BFF' : '#FFFFFF';
    ctx.fillRect(0, y, 128, 16);
  }
  cachedNightcapTex = finalizeTex(c);
  return cachedNightcapTex;
}

/** 512x512 Red-Blue-Cream Programmer Flannel Plaid Texture */
function getPlaidFlannelTexture(): THREE.CanvasTexture {
  if (cachedPlaidTex) return cachedPlaidTex;
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#B81D24';
  ctx.fillRect(0, 0, s, s);

  const cell = 128;
  for (let i = 0; i < s; i += cell) {
    // Deep navy crossbands
    ctx.fillStyle = 'rgba(22, 42, 74, 0.78)';
    ctx.fillRect(i, 0, 46, s);
    ctx.fillRect(0, i, s, 46);
    // Warm cream double pinstripe
    ctx.fillStyle = 'rgba(255, 245, 224, 0.85)';
    ctx.fillRect(i + 20, 0, 6, s);
    ctx.fillRect(0, i + 20, s, 6);
    ctx.fillStyle = 'rgba(255, 245, 224, 0.6)';
    ctx.fillRect(i + 86, 0, 5, s);
    ctx.fillRect(0, i + 86, s, 5);
    // Dark charcoal micro line
    ctx.fillStyle = 'rgba(15, 20, 32, 0.55)';
    ctx.fillRect(i + 62, 0, 12, s);
    ctx.fillRect(0, i + 62, s, 12);
  }

  // Subtle flannel twill weave
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1.5;
  for (let d = -s; d < s * 2; d += 8) {
    ctx.beginPath();
    ctx.moveTo(d, 0);
    ctx.lineTo(d + s, s);
    ctx.stroke();
  }

  cachedPlaidTex = finalizeTex(c, 3, 2);
  return cachedPlaidTex;
}

/** 512x512 Washed Indigo Denim Texture with Golden-Yellow Double Stitching */
function getDenimTexture(): THREE.CanvasTexture {
  if (cachedDenimTex) return cachedDenimTex;
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, s);
  grad.addColorStop(0, '#3C6E9C');
  grad.addColorStop(0.5, '#2F5B84');
  grad.addColorStop(1, '#26496D');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  // Diagonal denim twill texture
  ctx.strokeStyle = 'rgba(175, 210, 242, 0.14)';
  ctx.lineWidth = 2;
  for (let d = -s; d < s * 2; d += 7) {
    ctx.beginPath();
    ctx.moveTo(d, 0);
    ctx.lineTo(d + s, s);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(18, 35, 58, 0.16)';
  for (let d = -s; d < s * 2; d += 11) {
    ctx.beginPath();
    ctx.moveTo(d, s);
    ctx.lineTo(d + s, 0);
    ctx.stroke();
  }

  // Golden-yellow topstitching horizontal seams
  ctx.strokeStyle = '#FFD166';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  for (const y of [22, 46, s - 32]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(s, y);
    ctx.stroke();
  }
  // Vertical panel seam
  for (const x of [128, 384]) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, s);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  cachedDenimTex = finalizeTex(c, 2, 1);
  return cachedDenimTex;
}

/** 512x512 Crisp Navy-and-White Sailor Breton Stripes */
function getSailorStripeTexture(): THREE.CanvasTexture {
  if (cachedSailorTex) return cachedSailorTex;
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const stripeH = 32;
  for (let y = 0; y < s; y += stripeH) {
    ctx.fillStyle = (y / stripeH) % 2 === 0 ? '#FFFFFF' : '#1B3A6B';
    ctx.fillRect(0, y, s, stripeH);
  }
  cachedSailorTex = finalizeTex(c, 1, 2);
  return cachedSailorTex;
}

/** 512x512 High-Saturation Tropical Palm & Hibiscus Hawaiian Print */
function getHawaiianPrintTexture(): THREE.CanvasTexture {
  if (cachedHawaiianTex) return cachedHawaiianTex;
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, s, s);
  bg.addColorStop(0, '#00B4D8');
  bg.addColorStop(1, '#0096C7');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, s, s);

  const drawPalmLeaf = (cx: number, cy: number, ang: number, scale: number) => {
    for (const ox of [-s, 0, s]) {
      for (const oy of [-s, 0, s]) {
        ctx.save();
        ctx.translate(cx + ox, cy + oy);
        ctx.rotate(ang);
        ctx.scale(scale, scale);
        ctx.fillStyle = '#06D6A0';
        ctx.beginPath();
        ctx.ellipse(0, 0, 56, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0B8F6B';
        for (let i = -38; i <= 38; i += 14) {
          ctx.beginPath();
          ctx.ellipse(i, -14, 18, 5, 0.55, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(i, 14, 18, 5, -0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  };

  const drawHibiscus = (cx: number, cy: number, r: number, color: string) => {
    for (const ox of [-s, 0, s]) {
      for (const oy of [-s, 0, s]) {
        ctx.save();
        ctx.translate(cx + ox, cy + oy);
        ctx.fillStyle = color;
        for (let p = 0; p < 5; p++) {
          ctx.save();
          ctx.rotate((p * Math.PI * 2) / 5);
          ctx.beginPath();
          ctx.ellipse(0, -r * 0.65, r * 0.44, r * 0.62, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = '#FFE066';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#D62828';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  };

  drawPalmLeaf(110, 120, -0.5, 1.1);
  drawPalmLeaf(390, 90, 0.6, 0.95);
  drawPalmLeaf(260, 320, 0.2, 1.15);
  drawPalmLeaf(70, 420, -0.9, 0.9);
  drawPalmLeaf(440, 410, 0.85, 1.0);

  drawHibiscus(165, 220, 36, '#FF4D6D');
  drawHibiscus(385, 235, 32, '#FFD166');
  drawHibiscus(95, 360, 28, '#FF9F1C');
  drawHibiscus(325, 435, 34, '#FF5D8F');
  drawHibiscus(260, 95, 28, '#FFFFFF');

  cachedHawaiianTex = finalizeTex(c, 2, 1);
  return cachedHawaiianTex;
}

/** 512x512 Emperor Imperial Yellow Silk Brocade with Gold Clouds & Dragon Medallion */
function getEmperorDragonTexture(): THREE.CanvasTexture {
  if (cachedEmperorTex) return cachedEmperorTex;
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, s);
  grad.addColorStop(0, '#FFCC00');
  grad.addColorStop(0.55, '#F5A60A');
  grad.addColorStop(1, '#D97706');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  // Subtle woven silk diamond grid
  ctx.strokeStyle = 'rgba(255, 248, 200, 0.24)';
  ctx.lineWidth = 2;
  for (let i = -s; i < s * 2; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + s, s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, s);
    ctx.lineTo(i + s, 0);
    ctx.stroke();
  }

  // Bottom traditional wave border (海水江崖纹)
  const waveColors = ['#1D3557', '#E63946', '#2A9D8F', '#F4A261', '#E9C46A'];
  for (let layer = 0; layer < 5; layer++) {
    ctx.fillStyle = waveColors[layer];
    const baseY = s - 12 - layer * 16;
    ctx.beginPath();
    ctx.moveTo(0, s);
    for (let x = 0; x <= s; x += 64) {
      ctx.quadraticCurveTo(x + 32, baseY - 26, x + 64, baseY);
    }
    ctx.lineTo(s, s);
    ctx.closePath();
    ctx.fill();
  }

  // Golden cloud swirls & crimson-gold dragon medallions
  const drawMedallion = (cx: number, cy: number, r: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = '#C1121F';
    ctx.lineWidth = 6;
    ctx.fillStyle = '#FFE57F';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#9D0208';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.stroke();
    // Stylized dragon character emblem
    ctx.fillStyle = '#B51700';
    ctx.font = `900 ${Math.round(r * 0.92)}px "Microsoft YaHei", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('龍', 0, 4);
    ctx.restore();
  };

  drawMedallion(128, 170, 52);
  drawMedallion(384, 170, 52);
  drawMedallion(256, 300, 46);

  // Lucky clouds
  ctx.fillStyle = 'rgba(255, 250, 224, 0.72)';
  for (const [cx, cy] of [
    [60, 72],
    [256, 86],
    [452, 72],
    [120, 320],
    [400, 330],
  ]) {
    ctx.beginPath();
    ctx.arc(cx - 18, cy, 14, 0, Math.PI * 2);
    ctx.arc(cx, cy - 10, 18, 0, Math.PI * 2);
    ctx.arc(cx + 18, cy, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  cachedEmperorTex = finalizeTex(c, 2, 1);
  return cachedEmperorTex;
}

/** 512x128 "必胜" Hachimaki Fighting Headband Texture */
function getHeadbandTexture(): THREE.CanvasTexture {
  if (cachedHeadbandTex) return cachedHeadbandTex;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#E63946';
  ctx.fillRect(0, 0, 512, 16);
  ctx.fillRect(0, 112, 512, 16);

  // Red circle emblem + bold 必 胜 text centered on front face
  ctx.fillStyle = '#EF233C';
  ctx.beginPath();
  ctx.arc(256, 64, 42, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 44px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('必胜', 256, 66);

  cachedHeadbandTex = finalizeTex(c);
  return cachedHeadbandTex;
}

/** 256x128 Goofy Wide-Open Cartoon Eyes Sleep Mask Texture */
function getSleepMaskTexture(): THREE.CanvasTexture {
  if (cachedSleepMaskTex) return cachedSleepMaskTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#72EFDD';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#1E3A5F';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 120);

  for (const cx of [74, 182]) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(cx, 66, 38, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1B1D26';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Comical bloodshot tiny red veins + tiny hyper-awake pupils!
    ctx.strokeStyle = '#FF5D8F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 32, 62);
    ctx.lineTo(cx - 18, 66);
    ctx.moveTo(cx + 32, 68);
    ctx.lineTo(cx + 18, 66);
    ctx.stroke();

    ctx.fillStyle = '#14151C';
    ctx.beginPath();
    ctx.arc(cx, 66, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx + 4, 62, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  cachedSleepMaskTex = finalizeTex(c);
  return cachedSleepMaskTex;
}

/** 256x256 24K Gold Medallion Texture with "摸" Character */
function getGoldCoinTexture(): THREE.CanvasTexture {
  if (cachedGoldCoinTex) return cachedGoldCoinTex;
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  const g = ctx.createRadialGradient(110, 96, 14, 128, 128, 126);
  g.addColorStop(0, '#FFF5B8');
  g.addColorStop(0.55, '#FFD147');
  g.addColorStop(1, '#C48108');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  ctx.strokeStyle = '#8F5800';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(128, 128, 110, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#FFF5C2';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(128, 128, 94, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#6B3E00';
  ctx.font = '900 132px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('摸', 128, 134);

  cachedGoldCoinTex = finalizeTex(c);
  return cachedGoldCoinTex;
}

/** 256x256 Red & White Knitted Winter Scarf Texture */
function getWinterScarfTexture(): THREE.CanvasTexture {
  if (cachedScarfTex) return cachedScarfTex;
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  for (let x = 0; x < s; x += 32) {
    ctx.fillStyle = (x / 32) % 2 === 0 ? '#E63946' : '#FFFDF7';
    ctx.fillRect(x, 0, 32, s);
  }
  // Knitted rib stitches
  ctx.strokeStyle = 'rgba(0,0,0,0.09)';
  ctx.lineWidth = 3;
  for (let y = 0; y < s; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(s, y);
    ctx.stroke();
  }

  cachedScarfTex = finalizeTex(c, 2, 1);
  return cachedScarfTex;
}

/** 512x512 Glossy Green Hexagon Turtle Shell Texture */
function getTurtleShellTexture(): THREE.CanvasTexture {
  if (cachedTurtleTex) return cachedTurtleTex;
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#1B7F37';
  ctx.fillRect(0, 0, s, s);

  const hexR = 62;
  const dx = hexR * 1.5;
  const dy = hexR * Math.sqrt(3);
  for (let row = -1; row < 7; row++) {
    for (let col = -1; col < 7; col++) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 === 0 ? 0 : dy / 2);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i;
        const px = cx + Math.cos(ang) * (hexR - 5);
        const py = cy + Math.sin(ang) * (hexR - 5);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      const grad = ctx.createRadialGradient(cx, cy - 10, 6, cx, cy, hexR);
      grad.addColorStop(0, '#52E06B');
      grad.addColorStop(1, '#1E9E45');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#0F4D22';
      ctx.stroke();
    }
  }

  cachedTurtleTex = finalizeTex(c);
  return cachedTurtleTex;
}

/** 512x512 Woven Straw Hat Texture */
function getStrawHatTexture(): THREE.CanvasTexture {
  if (cachedStrawTex) return cachedStrawTex;
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#E9C46A';
  ctx.fillRect(0, 0, s, s);

  for (let y = 0; y < s; y += 14) {
    ctx.fillStyle = (y / 14) % 2 === 0 ? '#DFB354' : '#F2D488';
    ctx.fillRect(0, y, s, 10);
    ctx.strokeStyle = 'rgba(138, 92, 22, 0.28)';
    ctx.lineWidth = 2;
    for (let x = ((y / 14) % 2) * 14; x < s; x += 28) {
      ctx.strokeRect(x, y, 22, 10);
    }
  }

  cachedStrawTex = finalizeTex(c, 3, 2);
  return cachedStrawTex;
}

function stdMat(
  color: string | number,
  opts: Partial<THREE.MeshStandardMaterialParameters> = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.45,
    metalness: 0.06,
    ...opts,
  });
}

function disposeGroup(group: THREE.Group, ownedMaterials: THREE.Material[]): void {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
    }
  });
  for (const m of ownedMaterials) {
    m.dispose();
  }
}

/**
 * Generates a curved fitted torso garment shell wrapped cleanly around the plush bean torso
 * (including the front belly bulge) in Outfit anchor space (origin = torsoMesh center).
 */
function createTorsoShell(opts: {
  yBottom?: number;
  yTop?: number;
  margin?: number;
  flareBottom?: number;
  segments?: number;
  radialSegments?: number;
  mat: THREE.Material;
}): THREE.Mesh {
  const yBottom = opts.yBottom ?? -0.29;
  const yTop = opts.yTop ?? 0.29;
  const margin = opts.margin ?? 0.022;
  const flareBottom = opts.flareBottom ?? 0.0;
  const segments = opts.segments ?? 16;
  const radialSegments = opts.radialSegments ?? 36;

  const ry = 0.43;
  const rEq = 0.415 + margin;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const y = THREE.MathUtils.lerp(yBottom, yTop, t);
    const norm = Math.max(-0.96, Math.min(0.96, y / ry));
    let r = Math.sqrt(Math.max(0.05, 1 - norm * norm)) * rEq;
    if (flareBottom > 0) {
      const f = Math.pow(1 - t, 1.8);
      r += flareBottom * f;
    }
    pts.push(new THREE.Vector2(r, y));
  }

  const geo = new THREE.LatheGeometry(pts, radialSegments);
  // Slight lateral oval + forward offset so the front belly patch is cleanly enclosed on all 6 species!
  geo.scale(1.03, 1.0, 1.015);
  geo.translate(0, 0, 0.02);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, opts.mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Cute short/wide shoulder sleeves flanking the upper torso shell */
function addShoulderSleeves(
  parent: THREE.Group,
  mat: THREE.Material,
  opts: { radius?: number; length?: number; y?: number; trimMat?: THREE.Material } = {}
): void {
  const r = opts.radius ?? 0.138;
  const len = opts.length ?? 0.14;
  const y = opts.y ?? 0.14;
  for (const side of [1, -1]) {
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r, len, 16, 1, true), mat);
    sleeve.position.set(side * 0.37, y, 0.03);
    sleeve.rotation.z = side * 0.95;
    sleeve.castShadow = true;
    parent.add(sleeve);

    if (opts.trimMat) {
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(r * 0.96, 0.018, 8, 16), opts.trimMat);
      cuff.position.set(side * (0.37 + Math.sin(0.95) * (len * 0.45)), y - Math.cos(0.95) * (len * 0.45), 0.03);
      cuff.rotation.set(0, Math.PI / 2, side * 0.95);
      parent.add(cuff);
    }
  }
}

/**
 * Procedurally constructs any wearable cosmetic for Outfit / HeadTop / Eyes / Neck / Back slots,
 * complete with HD procedural textures and secondary spring/spin/flap/flame animations!
 */
export function buildWearableCosmetic(
  slot: Exclude<CosmeticSlot, 'BodyMaterial'>,
  itemId: string
): MountedCosmeticHandle | null {
  const group = new THREE.Group();
  const mats: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  let updater: (m: CosmeticMotionInput) => void = () => {};
  let setOutfitClearance: ((clearance: NeckOutfitClearance) => void) | undefined;

  if (slot === 'Outfit') {
    switch (itemId) {
      case 'outfit_plaid_shirt': {
        const plaidMat = track(
          stdMat('#FFFFFF', { map: getPlaidFlannelTexture(), roughness: 0.78, side: THREE.DoubleSide })
        );
        const whiteMat = track(stdMat('#FFFDF7', { roughness: 0.65 }));
        const pocketMat = track(
          stdMat('#E8DCDC', { map: getPlaidFlannelTexture(), roughness: 0.82 })
        );
        const btnMat = track(stdMat('#2B2D42', { roughness: 0.35 }));
        const penBlue = track(stdMat('#3A86FF', { roughness: 0.25, metalness: 0.4 }));
        const penRed = track(stdMat('#E63946', { roughness: 0.25, metalness: 0.4 }));

        group.add(createTorsoShell({ yBottom: -0.27, yTop: 0.29, margin: 0.022, flareBottom: 0.025, mat: plaidMat }));
        addShoulderSleeves(group, plaidMat, { radius: 0.135, length: 0.15, y: 0.14 });

        // Crisp folded shirt collar
        for (const side of [1, -1]) {
          const collar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.045), plaidMat);
          collar.position.set(side * 0.11, 0.275, 0.27);
          collar.rotation.set(0.32, side * 0.45, -side * 0.35);
          group.add(collar);
        }
        const backCollar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.042, 8, 22, Math.PI * 1.1), plaidMat);
        backCollar.rotation.set(Math.PI / 2, 0, Math.PI * 0.95);
        backCollar.position.set(0, 0.285, 0.02);
        group.add(backCollar);

        // White front placket & 4 shirt buttons
        const placket = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.49, 0.03), whiteMat);
        placket.position.set(0, 0.0, 0.445);
        group.add(placket);
        for (let i = 0; i < 4; i++) {
          const b = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), btnMat);
          b.position.set(0, 0.16 - i * 0.115, 0.462);
          group.add(b);
        }

        // Chest pocket + 2 signature programmer ballpoint pens!
        const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.13, 0.035), pocketMat);
        pocket.position.set(0.175, 0.09, 0.415);
        pocket.rotation.y = 0.34;
        group.add(pocket);

        const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.11, 8), penBlue);
        p1.position.set(0.15, 0.17, 0.41);
        p1.rotation.set(0.1, 0.34, 0.14);
        const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.1, 8), penRed);
        p2.position.set(0.195, 0.165, 0.4);
        p2.rotation.set(0.08, 0.34, -0.1);
        group.add(p1, p2);
        break;
      }

      case 'outfit_overalls': {
        const teeMat = track(stdMat('#FFFFFF', { roughness: 0.72, side: THREE.DoubleSide }));
        const denimMat = track(
          stdMat('#FFFFFF', { map: getDenimTexture(), roughness: 0.8, side: THREE.DoubleSide })
        );
        const brassMat = track(stdMat('#E09F3E', { roughness: 0.25, metalness: 0.78 }));
        const stitchMat = track(stdMat('#FFD166', { roughness: 0.6 }));

        // White inner tee
        group.add(createTorsoShell({ yBottom: -0.05, yTop: 0.28, margin: 0.018, mat: teeMat }));
        addShoulderSleeves(group, teeMat, { radius: 0.132, length: 0.13, y: 0.14 });

        // Indigo denim lower pants shell
        group.add(createTorsoShell({ yBottom: -0.32, yTop: 0.04, margin: 0.032, flareBottom: 0.02, mat: denimMat }));

        // Front chest bib + big center pocket
        const bib = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.23, 0.05), denimMat);
        bib.position.set(0, 0.135, 0.425);
        bib.rotation.x = -0.22;
        bib.castShadow = true;

        const bibPocket = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.12, 0.035), denimMat);
        bibPocket.position.set(0, 0.115, 0.456);
        bibPocket.rotation.x = -0.22;

        const bibTrim = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.015, 0.04), stitchMat);
        bibTrim.position.set(0, 0.17, 0.455);
        bibTrim.rotation.x = -0.22;
        group.add(bib, bibPocket, bibTrim);

        // Two shoulder straps arching cleanly over to the back + two brass buttons
        for (const side of [1, -1]) {
          const strap = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.036, 8, 22, Math.PI), denimMat);
          strap.rotation.y = Math.PI / 2;
          strap.position.set(side * 0.135, 0.08, 0.02);
          strap.scale.set(1.38, 0.86, 1.0);
          group.add(strap);

          const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.022, 14), brassMat);
          btn.rotation.x = Math.PI / 2 - 0.22;
          btn.position.set(side * 0.13, 0.215, 0.432);
          group.add(btn);
        }
        break;
      }

      case 'neck_raincoat': {
        // Migrated from Neck -> Outfit, fitted cleanly in Outfit anchor coordinates!
        const coatMat = track(
          stdMat('#FFCA3A', { roughness: 0.22, metalness: 0.06, side: THREE.DoubleSide })
        );
        const btnMat = track(stdMat('#3A294D', { roughness: 0.4 }));
        const trimMat = track(stdMat('#F4A200', { roughness: 0.35 }));

        const poncho = createTorsoShell({
          yBottom: -0.32,
          yTop: 0.29,
          margin: 0.034,
          flareBottom: 0.09,
          mat: coatMat,
        });
        group.add(poncho);

        const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.024, 10, 32), trimMat);
        hemTrim.rotation.x = Math.PI / 2;
        hemTrim.position.set(0, -0.31, 0.02);
        hemTrim.scale.set(1.03, 1.02, 1.0);
        group.add(hemTrim);

        // Rolled rear raincoat hood
        const hoodRoll = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.082, 10, 20, Math.PI * 1.18), coatMat);
        hoodRoll.rotation.set(Math.PI / 2 - 0.22, 0, Math.PI * 0.91);
        hoodRoll.position.set(0, 0.31, -0.04);
        group.add(hoodRoll);

        for (let i = 0; i < 3; i++) {
          const b = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), btnMat);
          b.position.set(0, 0.14 - i * 0.145, 0.46 + i * 0.015);
          group.add(b);
        }
        break;
      }

      case 'outfit_tuxedo': {
        const suitMat = track(stdMat('#181A22', { roughness: 0.56, metalness: 0.08, side: THREE.DoubleSide }));
        const lapelMat = track(stdMat('#262A36', { roughness: 0.24, metalness: 0.2 }));
        const shirtMat = track(stdMat('#FFFFFF', { roughness: 0.5 }));
        const goldMat = track(stdMat('#FFD147', { roughness: 0.2, metalness: 0.85 }));
        const roseMat = track(stdMat('#E63946', { roughness: 0.42 }));

        group.add(createTorsoShell({ yBottom: -0.30, yTop: 0.29, margin: 0.026, flareBottom: 0.02, mat: suitMat }));
        addShoulderSleeves(group, suitMat, { radius: 0.14, length: 0.16, y: 0.14, trimMat: shirtMat });

        // Crisp white V-front dress shirt triangle
        const shirtV = new THREE.Mesh(new THREE.ConeGeometry(0.165, 0.34, 4), shirtMat);
        shirtV.rotation.set(Math.PI + 0.12, Math.PI / 4, 0);
        shirtV.scale.set(1.0, 1.0, 0.38);
        shirtV.position.set(0, 0.15, 0.432);
        group.add(shirtV);

        // Structured glossy tuxedo lapels
        for (const side of [1, -1]) {
          const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.3, 0.042), lapelMat);
          lapel.position.set(side * 0.115, 0.165, 0.436);
          lapel.rotation.set(-0.18, side * 0.22, -side * 0.42);
          group.add(lapel);
        }

        // Gold buttons & red pocket square + lapel rose!
        for (let i = 0; i < 2; i++) {
          const btn = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), goldMat);
          btn.position.set(0, -0.05 - i * 0.11, 0.456);
          group.add(btn);
        }
        const pocketSq = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.048, 0.022), roseMat);
        pocketSq.position.set(0.19, 0.075, 0.415);
        pocketSq.rotation.set(0, 0.38, -0.1);
        const rose = new THREE.Mesh(new THREE.DodecahedronGeometry(0.036, 0), roseMat);
        rose.position.set(0.17, 0.19, 0.42);
        group.add(pocketSq, rose);
        break;
      }

      case 'outfit_sailor': {
        const stripeMat = track(
          stdMat('#FFFFFF', { map: getSailorStripeTexture(), roughness: 0.72, side: THREE.DoubleSide })
        );
        const navyMat = track(stdMat('#142B52', { roughness: 0.62, side: THREE.DoubleSide }));
        const whiteMat = track(stdMat('#FFFFFF', { roughness: 0.58 }));
        const redMat = track(stdMat('#E63946', { roughness: 0.48 }));

        group.add(createTorsoShell({ yBottom: -0.28, yTop: 0.29, margin: 0.023, flareBottom: 0.025, mat: stripeMat }));
        addShoulderSleeves(group, stripeMat, { radius: 0.135, length: 0.14, y: 0.14, trimMat: navyMat });

        // Iconic large rear navy sailor square flap with double white border!
        const flapGroup = new THREE.Group();
        flapGroup.position.set(0, 0.25, -0.32);
        flapGroup.rotation.x = 0.34;
        const flap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.035), navyMat);
        const trim1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.018, 0.042), whiteMat);
        trim1.position.y = -0.095;
        const trim2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.014, 0.042), whiteMat);
        trim2.position.y = -0.062;
        flapGroup.add(flap, trim1, trim2);
        group.add(flapGroup);

        // Front navy V-trim
        for (const side of [1, -1]) {
          const v = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.22, 0.036), navyMat);
          v.position.set(side * 0.085, 0.21, 0.405);
          v.rotation.set(-0.28, side * 0.15, -side * 0.48);
          group.add(v);
        }

        // Red ribbon bow + twin dangling animated tails
        const knot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), redMat);
        knot.position.set(0, 0.13, 0.448);
        const ribPivot = new THREE.Group();
        ribPivot.position.set(0, 0.12, 0.452);
        const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.22, 0.018), redMat);
        tailL.position.set(0.035, -0.11, 0.02);
        tailL.rotation.set(-0.22, 0, 0.18);
        const tailR = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.22, 0.018), redMat);
        tailR.position.set(-0.035, -0.11, 0.02);
        tailR.rotation.set(-0.22, 0, -0.18);
        ribPivot.add(tailL, tailR);
        group.add(knot, ribPivot);

        updater = (m) => {
          const sway = Math.sin(m.time * (7 + m.horizSpeed * 1.4)) * (0.08 + m.horizSpeed * 0.03);
          ribPivot.rotation.z = sway;
          ribPivot.rotation.x = -Math.min(0.45, m.horizSpeed * 0.05);
        };
        break;
      }

      case 'outfit_hawaiian': {
        const printMat = track(
          stdMat('#FFFFFF', { map: getHawaiianPrintTexture(), roughness: 0.65, side: THREE.DoubleSide })
        );
        const woodMat = track(stdMat('#7F4F24', { roughness: 0.55 }));
        const collarMat = track(stdMat('#0096C7', { map: getHawaiianPrintTexture(), roughness: 0.68 }));

        group.add(createTorsoShell({ yBottom: -0.26, yTop: 0.28, margin: 0.024, flareBottom: 0.03, mat: printMat }));
        addShoulderSleeves(group, printMat, { radius: 0.145, length: 0.13, y: 0.14 });

        // Open relaxed resort camp collar
        for (const side of [1, -1]) {
          const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.038), collarMat);
          lapel.position.set(side * 0.13, 0.235, 0.34);
          lapel.rotation.set(0.35, side * 0.52, -side * 0.44);
          group.add(lapel);
        }

        // Coconut wood buttons
        for (let i = 0; i < 3; i++) {
          const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.018, 10), woodMat);
          btn.rotation.x = Math.PI / 2;
          btn.position.set(0, 0.06 - i * 0.115, 0.456);
          group.add(btn);
        }
        break;
      }

      case 'outfit_hoodie': {
        const bodyMat = track(stdMat('#7209B7', { roughness: 0.85, side: THREE.DoubleSide }));
        const accentMat = track(stdMat('#FF9F1C', { roughness: 0.78 }));
        const cordMat = track(stdMat('#FFFFFF', { roughness: 0.5 }));
        const metalMat = track(stdMat('#CED4DA', { roughness: 0.2, metalness: 0.85 }));

        group.add(createTorsoShell({ yBottom: -0.28, yTop: 0.30, margin: 0.032, flareBottom: 0.015, mat: bodyMat }));
        addShoulderSleeves(group, accentMat, { radius: 0.145, length: 0.17, y: 0.14 });

        // Ribbed bottom hem
        const hem = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.035, 10, 28), accentMat);
        hem.rotation.x = Math.PI / 2;
        hem.position.set(0, -0.27, 0.02);
        hem.scale.set(1.03, 1.01, 1.0);
        group.add(hem);

        // Kangaroo front belly pocket!
        const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.065), accentMat);
        pouch.position.set(0, -0.105, 0.435);
        pouch.rotation.x = 0.08;
        pouch.castShadow = true;
        group.add(pouch);

        // Plump folded hood ring behind neck
        const hood = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.085, 12, 24, Math.PI * 1.16), bodyMat);
        hood.rotation.set(Math.PI / 2 - 0.22, 0, Math.PI * 0.92);
        hood.position.set(0, 0.31, -0.05);
        group.add(hood);

        // Swinging twin hoodie drawstrings with metal aglets
        const cordPivot = new THREE.Group();
        cordPivot.position.set(0, 0.25, 0.36);
        for (const side of [1, -1]) {
          const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.22, 8), cordMat);
          cord.position.set(side * 0.065, -0.105, 0.055);
          cord.rotation.x = -0.28;
          const aglet = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.035, 8), metalMat);
          aglet.position.set(side * 0.065, -0.22, 0.088);
          aglet.rotation.x = -0.28;
          cordPivot.add(cord, aglet);
        }
        group.add(cordPivot);

        updater = (m) => {
          cordPivot.rotation.z = Math.sin(m.time * 6.5) * (0.06 + m.horizSpeed * 0.025);
          cordPivot.rotation.x = -Math.min(0.28, m.horizSpeed * 0.03);
        };
        break;
      }

      case 'outfit_kungfu_gi': {
        const giMat = track(stdMat('#F4EDE1', { roughness: 0.88, side: THREE.DoubleSide }));
        const collarMat = track(stdMat('#D8C8AE', { roughness: 0.82 }));
        const beltMat = track(stdMat('#1D1E24', { roughness: 0.72 }));
        const goldStripe = track(stdMat('#FFD147', { roughness: 0.28, metalness: 0.72 }));

        group.add(createTorsoShell({ yBottom: -0.32, yTop: 0.29, margin: 0.028, flareBottom: 0.045, mat: giMat }));
        addShoulderSleeves(group, giMat, { radius: 0.15, length: 0.17, y: 0.14, trimMat: collarMat });

        // Traditional cross-wrap V collar (交领右衽) with subtle contrast trim
        for (const [side, zOff] of [[1, 0.422], [-1, 0.435]] as const) {
          const trim = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.36, 0.036), collarMat);
          trim.position.set(side * 0.075, 0.14, zOff);
          trim.rotation.set(-0.2, 0, -side * 0.56);
          group.add(trim);
        }

        // Black martial-arts belt wrapping waist
        const belt = new THREE.Mesh(new THREE.TorusGeometry(0.435, 0.048, 10, 32), beltMat);
        belt.rotation.x = Math.PI / 2;
        belt.position.set(0, -0.10, 0.02);
        belt.scale.set(1.03, 1.02, 1.0);
        group.add(belt);

        // Front belt knot positioned cleanly OUTSIDE the torus + short front hanging tabs
        const frontKnot = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.095, 0.07), beltMat);
        frontKnot.position.set(0, -0.10, 0.505);
        frontKnot.castShadow = true;
        group.add(frontKnot);

        // Rear knot + wide fluttering twin black-belt tails with bold gold dan-rank tips!
        const rearKnot = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.09, 0.075), beltMat);
        rearKnot.position.set(0, -0.10, -0.475);
        group.add(rearKnot);

        const tailPivot = new THREE.Group();
        tailPivot.position.set(0, -0.10, -0.505);
        for (const side of [1, -1]) {
          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.36, 0.028), beltMat);
          strip.position.set(side * 0.11, -0.155, -0.04);
          strip.rotation.set(0.28, 0, side * 0.36);
          strip.castShadow = true;
          const tip = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.055, 0.032), goldStripe);
          tip.position.set(side * 0.165, -0.305, -0.085);
          tip.rotation.set(0.28, 0, side * 0.36);
          tailPivot.add(strip, tip);
        }
        group.add(tailPivot);

        let beltAngle = 0.25;
        let beltVel = 0;
        updater = (m) => {
          const flutter = Math.sin(m.time * (9 + m.horizSpeed * 2.0)) * (0.09 + m.horizSpeed * 0.03);
          const target = m.isKo
            ? 0.55
            : THREE.MathUtils.clamp(0.18 + m.horizSpeed * 0.07 - m.velY * 0.04 + flutter, 0.1, 0.68);
          beltVel += (target - beltAngle) * 110 * m.dt;
          beltVel *= Math.exp(-7 * m.dt);
          beltAngle = THREE.MathUtils.clamp(beltAngle + beltVel * m.dt, 0.08, 0.72);
          tailPivot.rotation.x = beltAngle;
          tailPivot.rotation.z = Math.sin(m.time * 6.5) * (0.08 + m.horizSpeed * 0.025);
        };
        break;
      }

      case 'outfit_dino_onesie': {
        const mintMat = track(stdMat('#3BCE7B', { roughness: 0.72, side: THREE.DoubleSide }));
        const bellyMat = track(stdMat('#FFF3B0', { roughness: 0.8 }));
        const spikeMat = track(stdMat('#FF7B00', { roughness: 0.45 }));

        group.add(createTorsoShell({ yBottom: -0.32, yTop: 0.31, margin: 0.034, flareBottom: 0.015, mat: mintMat }));
        addShoulderSleeves(group, mintMat, { radius: 0.145, length: 0.14, y: 0.14 });

        // Cute pale-yellow ribbed belly patch
        const patch = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), bellyMat);
        patch.scale.set(0.84, 1.12, 0.45);
        patch.position.set(0, -0.02, 0.355);
        group.add(patch);
        for (let i = 0; i < 3; i++) {
          const rib = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.018, 0.04), spikeMat);
          rib.position.set(0, 0.08 - i * 0.105, 0.465 - i * 0.008);
          group.add(rib);
        }

        // Row of 4 chunky orange dino dorsal spikes running down the back!
        for (let i = 0; i < 4; i++) {
          const y = 0.24 - i * 0.135;
          const z = -0.34 - Math.sin(((i + 0.7) / 4.2) * Math.PI) * 0.095;
          const sp = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.15, 6), spikeMat);
          sp.rotation.x = -Math.PI * 0.56 + i * 0.1;
          sp.position.set(0, y, z);
          sp.castShadow = true;
          group.add(sp);
        }

        // Chubby animated dino tail swinging left & right!
        const tailPivot = new THREE.Group();
        tailPivot.position.set(0, -0.18, -0.38);
        const tailBase = new THREE.Mesh(new THREE.ConeGeometry(0.165, 0.52, 16), mintMat);
        tailBase.rotation.x = -Math.PI * 0.62;
        tailBase.position.set(0, -0.03, -0.22);
        tailBase.castShadow = true;
        const ts1 = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.11, 6), spikeMat);
        ts1.position.set(0, 0.08, -0.16);
        ts1.rotation.x = -0.45;
        const ts2 = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.09, 6), spikeMat);
        ts2.position.set(0, 0.03, -0.31);
        ts2.rotation.x = -0.5;
        tailPivot.add(tailBase, ts1, ts2);
        group.add(tailPivot);

        updater = (m) => {
          const spd = m.isKo ? 0 : 5.5 + m.horizSpeed * 1.6;
          const amp = m.isKo ? 0 : 0.28 + Math.min(0.32, m.horizSpeed * 0.05);
          tailPivot.rotation.y = Math.sin(m.time * spd) * amp;
          tailPivot.rotation.x = m.isKo ? -0.3 : Math.sin(m.time * spd * 2) * 0.05;
        };
        break;
      }

      case 'outfit_puffer_jacket': {
        const nylonMat = track(stdMat('#FF6B35', { roughness: 0.2, metalness: 0.12 }));
        const contrastMat = track(stdMat('#2B2D42', { roughness: 0.24, metalness: 0.15 }));
        const zipMat = track(stdMat('#E9ECEF', { roughness: 0.18, metalness: 0.88 }));

        // Inner base shell so gaps between quilted puffs never show fur!
        group.add(createTorsoShell({ yBottom: -0.26, yTop: 0.27, margin: 0.02, mat: contrastMat }));

        // 4 chunky Michelin-style inflated horizontal baffle rings!
        const rings = [
          { y: 0.20, r: 0.34, tube: 0.092, mat: contrastMat },
          { y: 0.07, r: 0.385, tube: 0.098, mat: nylonMat },
          { y: -0.07, r: 0.39, tube: 0.098, mat: nylonMat },
          { y: -0.20, r: 0.355, tube: 0.088, mat: nylonMat },
        ];
        for (const ring of rings) {
          const t = new THREE.Mesh(new THREE.TorusGeometry(ring.r, ring.tube, 14, 30), ring.mat);
          t.rotation.x = Math.PI / 2;
          t.position.set(0, ring.y, 0.02);
          t.scale.set(1.03, 1.01, 0.88);
          t.castShadow = true;
          group.add(t);
        }

        // Stand-up puffer collar
        const standCollar = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.068, 12, 24), contrastMat);
        standCollar.rotation.x = Math.PI / 2;
        standCollar.position.set(0, 0.30, 0.015);
        group.add(standCollar);

        // Metallic front zipper track & pull tab
        const zipTrack = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.54, 0.03), zipMat);
        zipTrack.position.set(0, 0.02, 0.482);
        const zipPull = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.072, 0.028), zipMat);
        zipPull.position.set(0, 0.24, 0.494);
        group.add(zipTrack, zipPull);
        break;
      }

      case 'outfit_maid_apron': {
        const dressMat = track(stdMat('#1F202D', { roughness: 0.62, side: THREE.DoubleSide }));
        const whiteMat = track(stdMat('#FFFFFF', { roughness: 0.55, side: THREE.DoubleSide }));
        const pinkMat = track(stdMat('#FF8FAB', { roughness: 0.48 }));

        group.add(createTorsoShell({ yBottom: -0.30, yTop: 0.28, margin: 0.024, flareBottom: 0.075, mat: dressMat }));
        addShoulderSleeves(group, dressMat, { radius: 0.145, length: 0.13, y: 0.14, trimMat: whiteMat });

        // Crisp white front apron bib & skirt panel
        const apronBib = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.22, 0.042), whiteMat);
        apronBib.position.set(0, 0.125, 0.432);
        apronBib.rotation.x = -0.18;
        const apronSkirt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.425, 0.485, 0.28, 22, 1, true, -Math.PI * 0.36, Math.PI * 0.72),
          whiteMat
        );
        apronSkirt.position.set(0, -0.15, 0.045);
        apronSkirt.scale.set(1.03, 1.0, 1.03);
        group.add(apronBib, apronSkirt);

        // 3D scalloped ruffle frill hem ringing the apron!
        for (let i = 0; i < 14; i++) {
          const ang = -Math.PI * 0.42 + (i / 13) * Math.PI * 0.84;
          const r = 0.485;
          const frill = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), whiteMat);
          frill.scale.set(1.0, 0.65, 0.7);
          frill.position.set(Math.sin(ang) * r, -0.295, Math.cos(ang) * r + 0.04);
          group.add(frill);
        }

        // Waist band + giant bouncy rear white bow!
        const sash = new THREE.Mesh(new THREE.TorusGeometry(0.435, 0.036, 8, 30), whiteMat);
        sash.rotation.x = Math.PI / 2;
        sash.position.set(0, -0.02, 0.02);
        sash.scale.set(1.03, 1.02, 1.0);
        group.add(sash);

        const bowPivot = new THREE.Group();
        bowPivot.position.set(0, -0.02, -0.44);
        const knot = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), whiteMat);
        const heart = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), pinkMat);
        heart.position.set(0, 0, -0.058);
        for (const side of [1, -1]) {
          const loop = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), whiteMat);
          loop.scale.set(1.2, 0.78, 0.45);
          loop.position.set(side * 0.165, 0.02, -0.03);
          loop.rotation.z = side * 0.22;
          loop.castShadow = true;
          const tail = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.26, 0.026), whiteMat);
          tail.position.set(side * 0.11, -0.15, -0.05);
          tail.rotation.set(0.24, 0, side * 0.34);
          bowPivot.add(loop, tail);
        }
        bowPivot.add(knot, heart);
        group.add(bowPivot);

        updater = (m) => {
          const bounce = Math.sin(m.time * (8.5 + m.horizSpeed * 1.5));
          bowPivot.rotation.z = bounce * (0.09 + m.horizSpeed * 0.035);
          bowPivot.rotation.x = Math.abs(bounce) * (0.06 + m.horizSpeed * 0.03);
          const s = 1 + Math.sin(m.time * 12) * (m.horizSpeed > 1 ? 0.06 : 0.02);
          bowPivot.scale.setScalar(s);
        };
        break;
      }

      case 'outfit_astronaut': {
        const suitMat = track(stdMat('#EDF2F4', { roughness: 0.26, metalness: 0.24, side: THREE.DoubleSide }));
        const darkJoint = track(stdMat('#4A5568', { roughness: 0.52, metalness: 0.35 }));
        const redHose = track(stdMat('#EF233C', { roughness: 0.35 }));
        const blueHose = track(stdMat('#3A86FF', { roughness: 0.35 }));
        const screenMat = track(
          stdMat('#00F5D4', { emissive: '#00F5D4', emissiveIntensity: 0.8, roughness: 0.15 })
        );
        const ledMat = track(stdMat('#FF595E', { emissive: '#FF595E', emissiveIntensity: 1.0 }));

        group.add(createTorsoShell({ yBottom: -0.30, yTop: 0.29, margin: 0.03, flareBottom: 0.01, mat: suitMat }));
        addShoulderSleeves(group, suitMat, { radius: 0.148, length: 0.15, y: 0.14, trimMat: redHose });

        // Metallic neck helmet-locking ring
        const neckRing = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.045, 12, 28), darkJoint);
        neckRing.rotation.x = Math.PI / 2;
        neckRing.position.set(0, 0.29, 0.02);
        group.add(neckRing);

        // Waist utility belt
        const belt = new THREE.Mesh(new THREE.TorusGeometry(0.435, 0.042, 10, 32), darkJoint);
        belt.rotation.x = Math.PI / 2;
        belt.position.set(0, -0.14, 0.02);
        belt.scale.set(1.03, 1.02, 1.0);
        group.add(belt);

        // Glowing chest Life-Support Control Box!
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.21, 0.075), suitMat);
        box.position.set(0, 0.08, 0.455);
        box.castShadow = true;
        const screen = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.075, 0.018), screenMat);
        screen.position.set(0, 0.125, 0.494);
        const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), redHose);
        b1.position.set(-0.07, 0.02, 0.494);
        const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), blueHose);
        b2.position.set(0, 0.02, 0.494);
        const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), ledMat);
        b3.position.set(0.07, 0.02, 0.494);
        group.add(box, screen, b1, b2, b3);

        // Red & Blue curved oxygen hoses connecting box to shoulders
        const curveL = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.12, 0.09, 0.45),
          new THREE.Vector3(0.28, 0.16, 0.36),
          new THREE.Vector3(0.32, 0.24, 0.12),
        ]);
        const curveR = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.12, 0.09, 0.45),
          new THREE.Vector3(-0.28, 0.16, 0.36),
          new THREE.Vector3(-0.32, 0.24, 0.12),
        ]);
        group.add(
          new THREE.Mesh(new THREE.TubeGeometry(curveL, 14, 0.022, 8, false), redHose),
          new THREE.Mesh(new THREE.TubeGeometry(curveR, 14, 0.022, 8, false), blueHose)
        );

        updater = (m) => {
          screenMat.emissiveIntensity = 0.55 + 0.45 * Math.sin(m.time * 4.5);
          ledMat.emissiveIntensity = Math.sin(m.time * 7) > 0 ? 1.2 : 0.15;
        };
        break;
      }

      case 'outfit_emperor_robe': {
        const silkMat = track(
          stdMat('#FFFFFF', {
            map: getEmperorDragonTexture(),
            roughness: 0.32,
            metalness: 0.24,
            side: THREE.DoubleSide,
          })
        );
        const furTrimMat = track(stdMat('#FFFDF9', { roughness: 0.92 }));
        const beltMat = track(stdMat('#9D0208', { roughness: 0.4 }));
        const goldMat = track(stdMat('#FFD147', { roughness: 0.18, metalness: 0.88 }));
        const jadeMat = track(
          stdMat('#06D6A0', { roughness: 0.15, emissive: '#06A77D', emissiveIntensity: 0.25 })
        );

        group.add(createTorsoShell({ yBottom: -0.34, yTop: 0.29, margin: 0.032, flareBottom: 0.08, mat: silkMat }));
        addShoulderSleeves(group, silkMat, { radius: 0.16, length: 0.18, y: 0.13, trimMat: furTrimMat });

        // Fluffy snow-white royal fur collar trim!
        const furCollar = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.068, 12, 26), furTrimMat);
        furCollar.rotation.x = Math.PI / 2;
        furCollar.position.set(0, 0.29, 0.02);
        group.add(furCollar);
        for (const side of [1, -1]) {
          const furFront = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.46, 8, 12), furTrimMat);
          furFront.position.set(side * 0.055, -0.04, 0.445);
          furFront.rotation.z = side * 0.04;
          group.add(furFront);
        }

        // Royal crimson-and-gold jade belt + hanging jade pendant
        const belt = new THREE.Mesh(new THREE.TorusGeometry(0.445, 0.046, 10, 32), beltMat);
        belt.rotation.x = Math.PI / 2;
        belt.position.set(0, -0.10, 0.02);
        belt.scale.set(1.03, 1.02, 1.0);
        group.add(belt);
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.065, 0.03), goldMat);
          plaque.position.set(Math.sin(ang) * 0.455, -0.10, Math.cos(ang) * 0.45 + 0.02);
          plaque.rotation.y = ang;
          group.add(plaque);
        }

        const jadePivot = new THREE.Group();
        jadePivot.position.set(0.16, -0.13, 0.42);
        const jadeDisc = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.016, 10, 18), jadeMat);
        jadeDisc.position.set(0, -0.06, 0.03);
        jadePivot.add(jadeDisc);
        group.add(jadePivot);

        updater = (m) => {
          jadePivot.rotation.z = Math.sin(m.time * 6) * (0.08 + m.horizSpeed * 0.04);
        };
        break;
      }

      default:
        return null;
    }
  } else if (slot === 'HeadTop') {
    switch (itemId) {
      case 'hat_hardhat': {
        const yellow = track(stdMat('#FFD000', { roughness: 0.25, metalness: 0.08 }));
        const white = track(stdMat('#FFFFFF', { roughness: 0.35 }));
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.35, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
          yellow
        );
        dome.position.set(0, -0.06, 0);
        dome.castShadow = true;

        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.39, 0.04, 24), yellow);
        brim.scale.set(1.0, 1.0, 1.18);
        brim.position.set(0, -0.04, 0.055);
        brim.castShadow = true;

        const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.1, 0.46), yellow);
        ridge.position.set(0, 0.26, 0.0);

        const badge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.03), white);
        badge.position.set(0, 0.09, 0.34);
        group.add(dome, brim, ridge, badge);
        break;
      }

      case 'hat_straw': {
        const strawMat = track(stdMat('#FFFFFF', { map: getStrawHatTexture(), roughness: 0.85 }));
        const ribbonMat = track(stdMat('#E63946', { roughness: 0.5 }));

        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.032, 32), strawMat);
        brim.position.set(0, -0.02, 0);
        brim.castShadow = true;

        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.33, 0.24, 24), strawMat);
        crown.position.set(0, 0.10, 0);
        crown.castShadow = true;

        const topCap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 22, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), strawMat);
        topCap.scale.set(1, 0.36, 1);
        topCap.position.set(0, 0.21, 0);

        const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.328, 0.336, 0.068, 24), ribbonMat);
        ribbon.position.set(0, 0.025, 0);

        // Cute rear ribbon bow tails
        const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.015), ribbonMat);
        tailL.position.set(0.05, -0.02, -0.36);
        tailL.rotation.set(0.45, 0, 0.25);
        const tailR = tailL.clone();
        tailR.position.x = -0.05;
        tailR.rotation.z = -0.25;
        group.add(brim, crown, topCap, ribbon, tailL, tailR);
        break;
      }

      case 'hat_viking': {
        const steelMat = track(stdMat('#7B8794', { roughness: 0.28, metalness: 0.8 }));
        const darkBand = track(stdMat('#3E4C59', { roughness: 0.32, metalness: 0.72 }));
        const hornMat = track(stdMat('#FFF8E7', { roughness: 0.45 }));
        const goldRivet = track(stdMat('#FFD147', { roughness: 0.22, metalness: 0.85 }));

        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.34, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
          steelMat
        );
        dome.position.set(0, -0.05, 0);
        dome.castShadow = true;

        const band = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.036, 10, 28), darkBand);
        band.rotation.x = Math.PI / 2;
        band.position.set(0, 0.01, 0);

        const noseGuard = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.16, 0.042), darkBand);
        noseGuard.position.set(0, -0.04, 0.345);
        group.add(dome, band, noseGuard);

        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), goldRivet);
          rivet.position.set(Math.sin(ang) * 0.365, 0.01, Math.cos(ang) * 0.365);
          group.add(rivet);
        }

        // Curved twin ivory Viking horns!
        for (const side of [1, -1]) {
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.31, 0.08, 0.0),
            new THREE.Vector3(side * 0.52, 0.16, 0.04),
            new THREE.Vector3(side * 0.58, 0.34, 0.09),
            new THREE.Vector3(side * 0.49, 0.48, 0.11),
          ]);
          const horn = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.062, 10, false), hornMat);
          horn.castShadow = true;
          const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.088, 0.055, 12), darkBand);
          collar.rotation.z = side * 1.15;
          collar.position.set(side * 0.31, 0.08, 0);
          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.15, 10), hornMat);
          tip.position.set(side * 0.46, 0.53, 0.115);
          tip.rotation.z = side * 0.52;
          group.add(horn, collar, tip);
        }
        break;
      }

      case 'hat_chef': {
        const white = track(stdMat('#FFFFFF', { roughness: 0.78 }));
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.27, 0.19, 24), white);
        band.position.set(0, 0.06, 0);
        band.castShadow = true;

        const puffGroup = new THREE.Group();
        puffGroup.position.set(0, 0.16, 0);
        const centerPuff = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 14), white);
        centerPuff.position.set(0, 0.14, 0);
        centerPuff.castShadow = true;
        puffGroup.add(centerPuff);
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 12), white);
          lobe.position.set(Math.sin(ang) * 0.165, 0.10, Math.cos(ang) * 0.165);
          lobe.castShadow = true;
          puffGroup.add(lobe);
        }
        group.add(band, puffGroup);

        updater = (m) => {
          puffGroup.rotation.z = Math.sin(m.time * 5.2) * (0.04 + m.horizSpeed * 0.015);
          puffGroup.rotation.x = -Math.min(0.18, m.horizSpeed * 0.02);
        };
        break;
      }

      case 'hat_headband': {
        const bandMat = track(
          stdMat('#FFFFFF', { map: getHeadbandTexture(), roughness: 0.65, side: THREE.DoubleSide })
        );
        const redMat = track(stdMat('#EF233C', { roughness: 0.55, side: THREE.DoubleSide }));

        // Wrap slightly lower near forehead for crisp front visibility of "必胜"!
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(0.395, 0.405, 0.115, 28, 1, true),
          bandMat
        );
        band.position.set(0, -0.145, 0.01);
        band.rotation.y = Math.PI; // Put UV seam center on +Z forehead
        group.add(band);

        const knot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), redMat);
        knot.position.set(0, -0.14, -0.395);
        group.add(knot);

        const tailPivot = new THREE.Group();
        tailPivot.position.set(0, -0.14, -0.415);
        const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.34, 0.016), redMat);
        t1.position.set(0.055, -0.16, -0.06);
        t1.rotation.set(0.45, 0, 0.25);
        const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.28, 0.016), redMat);
        t2.position.set(-0.055, -0.13, -0.06);
        t2.rotation.set(0.45, 0, -0.25);
        tailPivot.add(t1, t2);
        group.add(tailPivot);

        let a = 0.22;
        let v = 0;
        updater = (m) => {
          const flutter = Math.sin(m.time * (10 + m.horizSpeed * 2.2)) * (0.08 + m.horizSpeed * 0.03);
          const target = THREE.MathUtils.clamp(0.2 + m.horizSpeed * 0.15 - m.velY * 0.05 + flutter, 0.05, 1.3);
          v += (target - a) * 120 * m.dt;
          v *= Math.exp(-7.5 * m.dt);
          a = THREE.MathUtils.clamp(a + v * m.dt, 0.02, 1.4);
          tailPivot.rotation.x = a;
          tailPivot.rotation.y = Math.sin(m.time * 6) * 0.14;
        };
        break;
      }

      case 'hat_bamboo_copter': {
        const capMat = track(stdMat('#4CC9F0', { roughness: 0.5 }));
        const brassMat = track(stdMat('#F4B942', { roughness: 0.28, metalness: 0.65 }));
        const bladeMat = track(stdMat('#FFE047', { roughness: 0.32 }));

        const beanie = new THREE.Mesh(
          new THREE.SphereGeometry(0.28, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48),
          capMat
        );
        beanie.position.set(0, -0.04, 0);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.24, 10), brassMat);
        mast.position.set(0, 0.22, 0);

        const rotor = new THREE.Group();
        rotor.position.set(0, 0.34, 0);
        const hub = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), brassMat);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.018, 0.068), bladeMat);
        blade.castShadow = true;
        rotor.add(hub, blade);
        group.add(beanie, mast, rotor);

        let rotorAngle = 0;
        updater = (m) => {
          const spinSpeed = m.isKo ? 1.5 : 5.5 + m.horizSpeed * 4.2 + (m.grounded ? 0 : 18);
          rotorAngle += spinSpeed * m.dt;
          rotor.rotation.y = rotorAngle;
        };
        break;
      }

      case 'hat_tangerine': {
        const orangeMat = track(stdMat('#FF8811', { roughness: 0.42 }));
        const leafMat = track(stdMat('#43AA8B', { roughness: 0.48 }));
        const stemMat = track(stdMat('#5C3A21', { roughness: 0.8 }));

        const holder = new THREE.Group();
        const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.155, 18, 14), orangeMat);
        fruit.scale.set(1.12, 0.86, 1.12);
        fruit.position.set(0, 0.1, 0);
        fruit.castShadow = true;

        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.06, 8), stemMat);
        stem.position.set(0, 0.23, 0);

        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), leafMat);
        leaf.scale.set(1.3, 0.24, 0.65);
        leaf.position.set(0.07, 0.23, 0);
        leaf.rotation.z = 0.25;
        holder.add(fruit, stem, leaf);
        group.add(holder);

        updater = (m) => {
          holder.rotation.z = Math.sin(m.time * 4.5) * 0.06 + Math.min(0.22, m.horizSpeed * 0.02);
        };
        break;
      }

      case 'hat_crown': {
        const gold = track(stdMat('#FFD147', { roughness: 0.2, metalness: 0.82 }));
        const ruby = track(stdMat('#EF233C', { roughness: 0.15, emissive: '#6B0516', emissiveIntensity: 0.4 }));
        const sapphire = track(stdMat('#3A86FF', { roughness: 0.15, emissive: '#0B2A6B', emissiveIntensity: 0.4 }));
        const velvet = track(stdMat('#9D0208', { roughness: 0.8 }));

        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.18, 0.11, 18), gold);
        band.position.set(0, 0.06, 0);
        band.castShadow = true;
        const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), velvet);
        cushion.scale.set(1, 0.65, 1);
        cushion.position.set(0, 0.09, 0);
        group.add(band, cushion);

        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.14, 8), gold);
          spike.position.set(Math.sin(ang) * 0.175, 0.17, Math.cos(ang) * 0.175);
          spike.castShadow = true;
          const tip = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), gold);
          tip.position.set(Math.sin(ang) * 0.175, 0.24, Math.cos(ang) * 0.175);
          const gem = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.032, 0),
            i % 2 === 0 ? ruby : sapphire
          );
          gem.position.set(Math.sin(ang) * 0.205, 0.065, Math.cos(ang) * 0.205);
          group.add(spike, tip, gem);
        }
        break;
      }

      case 'hat_plunger': {
        const rubber = track(stdMat('#E63946', { roughness: 0.35 }));
        const wood = track(stdMat('#C68B59', { roughness: 0.65 }));

        const cup = new THREE.Mesh(
          new THREE.SphereGeometry(0.19, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
          rubber
        );
        cup.position.set(0, -0.02, 0);
        cup.castShadow = true;
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.07, 12), rubber);
        collar.position.set(0, 0.16, 0);
        const stickPivot = new THREE.Group();
        stickPivot.position.set(0, 0.18, 0);
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.56, 10), wood);
        stick.position.set(0, 0.28, 0);
        stick.castShadow = true;
        stickPivot.add(stick);
        group.add(cup, collar, stickPivot);

        updater = (m) => {
          stickPivot.rotation.x = -Math.min(0.45, m.horizSpeed * 0.045) + Math.sin(m.time * 7) * 0.05;
          stickPivot.rotation.z = Math.cos(m.time * 5.5) * 0.06;
        };
        break;
      }

      case 'hat_nightcap': {
        const stripeMat = track(stdMat('#FFFFFF', { map: getNightcapTexture(), roughness: 0.78 }));
        const white = track(stdMat('#FFFFFF', { roughness: 0.85 }));

        const trim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 10, 22), white);
        trim.rotation.x = Math.PI / 2;
        trim.position.set(0, -0.01, 0);

        const baseCone = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.38, 18), stripeMat);
        baseCone.position.set(0, 0.16, -0.03);
        baseCone.rotation.x = -0.35;
        baseCone.castShadow = true;

        const tailPivot = new THREE.Group();
        tailPivot.position.set(0, 0.3, -0.14);
        const tipCone = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 14), stripeMat);
        tipCone.position.set(0, 0.05, -0.14);
        tipCone.rotation.x = -1.35;
        const pom = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), white);
        pom.position.set(0, 0.02, -0.31);
        pom.castShadow = true;
        tailPivot.add(tipCone, pom);
        group.add(trim, baseCone, tailPivot);

        updater = (m) => {
          tailPivot.rotation.x = Math.sin(m.time * 6) * 0.12 - Math.min(0.3, m.velY * 0.04);
          tailPivot.rotation.y = Math.sin(m.time * 4.2) * (0.1 + m.horizSpeed * 0.03);
        };
        break;
      }

      default:
        return null;
    }
  } else if (slot === 'Eyes') {
    switch (itemId) {
      case 'face_pixel_shades': {
        const black = track(stdMat('#14141C', { roughness: 0.25 }));
        const white = track(stdMat('#FFFFFF', { roughness: 0.2, emissive: '#FFFFFF', emissiveIntensity: 0.25 }));

        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.045), black);
        bar.position.set(0, 0.04, 0.035);
        const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.11, 0.045), black);
        lensL.position.set(0.155, -0.02, 0.035);
        const lensR = lensL.clone();
        lensR.position.x = -0.155;
        const stepL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.045), black);
        stepL.position.set(0.155, -0.085, 0.035);
        const stepR = stepL.clone();
        stepR.position.x = -0.155;

        const pxGeo = new THREE.BoxGeometry(0.032, 0.032, 0.015);
        for (const sx of [0.155, -0.155]) {
          const p1 = new THREE.Mesh(pxGeo, white);
          p1.position.set(sx - 0.05, 0.005, 0.062);
          const p2 = new THREE.Mesh(pxGeo, white);
          p2.position.set(sx - 0.018, -0.027, 0.062);
          const p3 = new THREE.Mesh(pxGeo, white);
          p3.position.set(sx + 0.014, -0.058, 0.062);
          group.add(p1, p2, p3);
        }

        const armL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.045, 0.36), black);
        armL.position.set(0.29, 0.03, -0.14);
        const armR = armL.clone();
        armR.position.x = -0.29;
        group.add(bar, lensL, lensR, stepL, stepR, armL, armR);
        break;
      }

      case 'face_aviator': {
        const gold = track(stdMat('#FFD147', { roughness: 0.16, metalness: 0.9 }));
        const lensMat = track(
          new THREE.MeshPhysicalMaterial({
            color: '#2B5876',
            emissive: '#38BDF8',
            emissiveIntensity: 0.16,
            roughness: 0.05,
            metalness: 0.92,
            iridescence: 1.0,
            iridescenceIOR: 1.5,
          })
        );

        // Iconic double nose bridge
        const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.24, 8), gold);
        topBar.rotation.z = Math.PI / 2;
        topBar.position.set(0, 0.078, 0.04);
        const lowBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.14, 8), gold);
        lowBridge.rotation.z = Math.PI / 2;
        lowBridge.position.set(0, 0.028, 0.042);
        group.add(topBar, lowBridge);

        for (const side of [1, -1]) {
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.013, 10, 24), gold);
          rim.scale.set(1.08, 0.92, 0.6);
          rim.position.set(side * 0.16, -0.005, 0.038);
          const lens = new THREE.Mesh(new THREE.SphereGeometry(0.102, 18, 14), lensMat);
          lens.scale.set(1.06, 0.9, 0.22);
          lens.position.set(side * 0.16, -0.005, 0.04);
          const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.35, 8), gold);
          arm.rotation.x = Math.PI / 2;
          arm.position.set(side * 0.285, 0.025, -0.14);
          group.add(rim, lens, arm);
        }
        break;
      }

      case 'face_monocle': {
        const gold = track(stdMat('#FFD147', { roughness: 0.16, metalness: 0.9 }));
        const glass = track(
          stdMat('#E0F7FF', { roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.42 })
        );
        const stashMat = track(stdMat('#2B1D14', { roughness: 0.72 }));

        // Single gold monocle on left eye (+X)
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.015, 10, 24), gold);
        rim.position.set(0.165, 0.012, 0.045);
        const pane = new THREE.Mesh(new THREE.CircleGeometry(0.102, 22), glass);
        pane.position.set(0.165, 0.012, 0.045);
        group.add(rim, pane);

        // Draped curved golden chain
        const chainCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.27, 0.01, 0.045),
          new THREE.Vector3(0.32, -0.11, 0.01),
          new THREE.Vector3(0.28, -0.22, -0.06),
          new THREE.Vector3(0.22, -0.24, -0.14),
        ]);
        const chain = new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 14, 0.008, 6, false), gold);
        group.add(chain);

        // Dapper curled gentleman handlebar mustache!
        const stash = new THREE.Group();
        stash.position.set(0, -0.18, 0.075);
        for (const side of [1, -1]) {
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0.01, 0),
            new THREE.Vector3(side * 0.09, 0.018, 0.015),
            new THREE.Vector3(side * 0.165, -0.015, 0.0),
            new THREE.Vector3(side * 0.21, 0.032, -0.02),
          ]);
          const half = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.028, 8, false), stashMat);
          half.castShadow = true;
          stash.add(half);
        }
        group.add(stash);
        break;
      }

      case 'face_sleep_mask': {
        const maskMat = track(stdMat('#FFFFFF', { map: getSleepMaskTexture(), roughness: 0.72 }));
        const strapMat = track(stdMat('#3A86FF', { roughness: 0.65 }));

        const mask = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.22, 0.055), maskMat);
        mask.position.set(0, 0.012, 0.05);
        mask.castShadow = true;
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.022, 8, 28), strapMat);
        strap.rotation.x = Math.PI / 2;
        strap.position.set(0, 0.012, -0.35);
        group.add(mask, strap);
        break;
      }

      case 'face_geek_glasses': {
        const frame = track(stdMat('#1F222E', { roughness: 0.3 }));
        const glass = track(
          stdMat('#CBEFFF', { roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.42 })
        );

        const buildLens = (sx: number) => {
          const g = new THREE.Group();
          g.position.set(sx * 0.165, 0.01, 0.035);
          const top = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.028, 0.03), frame);
          top.position.y = 0.075;
          const bot = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.028, 0.03), frame);
          bot.position.y = -0.075;
          const left = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.16, 0.03), frame);
          left.position.x = 0.095;
          const right = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.16, 0.03), frame);
          right.position.x = -0.095;
          const pane = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.13, 0.014), glass);
          g.add(top, bot, left, right, pane);
          return g;
        };

        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.026, 0.03), frame);
        bridge.position.set(0, 0.03, 0.035);
        const armL = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.03, 0.34), frame);
        armL.position.set(0.275, 0.03, -0.13);
        const armR = armL.clone();
        armR.position.x = -0.275;
        group.add(buildLens(1), buildLens(-1), bridge, armL, armR);
        break;
      }

      case 'face_clown_nose': {
        const red = track(stdMat('#FF1E42', { roughness: 0.16, metalness: 0.05 }));
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 16), red);
        ball.position.set(0, -0.085, 0.14);
        ball.castShadow = true;
        group.add(ball);
        updater = (m) => {
          ball.scale.setScalar(1 + Math.sin(m.time * 7) * 0.04);
        };
        break;
      }

      case 'face_pacifier': {
        const shieldMat = track(stdMat('#72EFDD', { roughness: 0.3 }));
        const buttonMat = track(stdMat('#FF758F', { roughness: 0.25 }));
        const ringMat = track(stdMat('#FFE066', { roughness: 0.28 }));

        const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 18), shieldMat);
        shield.rotation.x = Math.PI / 2;
        shield.scale.set(1.25, 1.0, 0.9);
        shield.position.set(0, -0.22, 0.11);

        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 12), buttonMat);
        knob.position.set(0, -0.22, 0.135);

        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 10, 18), ringMat);
        ring.position.set(0, -0.26, 0.155);
        ring.rotation.x = 0.55;
        group.add(shield, knob, ring);

        updater = (m) => {
          ring.rotation.x = 0.55 + Math.sin(m.time * 8) * 0.18;
        };
        break;
      }

      case 'face_bandaid': {
        const tan = track(stdMat('#F4C095', { roughness: 0.65 }));
        const pad = track(stdMat('#FFF3E2', { roughness: 0.75 }));
        const strip = new THREE.Group();
        strip.position.set(0.2, -0.11, 0.04);
        strip.rotation.set(0, 0.48, -0.35);

        const main = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.075, 0.018), tan);
        const center = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.062, 0.022), pad);
        strip.add(main, center);
        group.add(strip);
        break;
      }

      default:
        return null;
    }
  } else if (slot === 'Neck') {
    switch (itemId) {
      case 'neck_red_tie': {
        const red = track(stdMat('#E63946', { roughness: 0.45 }));
        const white = track(stdMat('#FFFFFF', { roughness: 0.6 }));

        const collarL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.04), white);
        collarL.position.set(0.1, -0.01, 0.28);
        collarL.rotation.set(0.25, 0.35, -0.3);
        const collarR = collarL.clone();
        collarR.position.x = -0.1;
        collarR.rotation.set(0.25, -0.35, 0.3);

        const tiePivot = new THREE.Group();
        tiePivot.position.set(0, -0.02, 0.33);
        const knot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.075, 0.05), red);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.28, 0.026), red);
        blade.position.set(0, -0.165, 0.055);
        blade.rotation.x = -0.32;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.1, 4), red);
        tip.position.set(0, -0.34, 0.11);
        tip.rotation.set(Math.PI - 0.32, Math.PI / 4, 0);
        tiePivot.add(knot, blade, tip);
        group.add(collarL, collarR, tiePivot);

        let baseDrapeTilt = 0;
        setOutfitClearance = ({ hasOutfit, chestExtraZ, drapeExtraTilt }) => {
          collarL.position.set(0.1 + chestExtraZ * 0.2, hasOutfit ? 0.01 : -0.01, 0.28 + chestExtraZ * 0.68);
          collarR.position.set(-(0.1 + chestExtraZ * 0.2), hasOutfit ? 0.01 : -0.01, 0.28 + chestExtraZ * 0.68);
          tiePivot.position.set(0, hasOutfit ? -0.004 : -0.02, 0.33 + chestExtraZ * 0.94);
          baseDrapeTilt = -drapeExtraTilt;
          tiePivot.rotation.x = baseDrapeTilt;
        };

        updater = (m) => {
          tiePivot.rotation.z = Math.sin(m.time * 6.5) * (0.06 + m.horizSpeed * 0.025);
          tiePivot.rotation.x = baseDrapeTilt - Math.min(0.26, m.horizSpeed * 0.035);
        };
        break;
      }

      case 'neck_lanyard': {
        const strapMat = track(stdMat('#3A86FF', { roughness: 0.55 }));
        const badgeMat = track(stdMat('#FFFFFF', { map: getBadgeTexture(), roughness: 0.35 }));
        const clipMat = track(stdMat('#ADB5BD', { roughness: 0.3, metalness: 0.7 }));

        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.024, 8, 22), strapMat);
        strap.rotation.x = Math.PI / 2 + 0.18;
        strap.position.set(0, -0.02, 0.01);

        const badgePivot = new THREE.Group();
        badgePivot.position.set(0, -0.06, 0.34);
        const clip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.025), clipMat);
        const card = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.018), badgeMat);
        card.position.set(0, -0.125, 0.065);
        card.rotation.x = -0.34;
        badgePivot.add(clip, card);
        group.add(strap, badgePivot);

        let baseDrapeTilt = 0;
        setOutfitClearance = ({ hasOutfit, chestExtraZ, drapeExtraTilt, neckScale }) => {
          strap.scale.set(neckScale * 1.02, neckScale * 1.05, 1.0);
          strap.position.set(0, hasOutfit ? 0.005 : -0.02, hasOutfit ? 0.025 : 0.01);
          badgePivot.position.set(0, hasOutfit ? -0.042 : -0.06, 0.34 + chestExtraZ * 0.96);
          baseDrapeTilt = -drapeExtraTilt;
          badgePivot.rotation.x = baseDrapeTilt;
        };

        updater = (m) => {
          badgePivot.rotation.z = Math.sin(m.time * 7) * (0.08 + m.horizSpeed * 0.03);
          badgePivot.rotation.x = baseDrapeTilt - Math.min(0.22, m.horizSpeed * 0.028);
        };
        break;
      }

      case 'neck_gold_chain': {
        const gold = track(stdMat('#FFD147', { roughness: 0.16, metalness: 0.9 }));
        const coinFace = track(
          stdMat('#FFFFFF', { map: getGoldCoinTexture(), roughness: 0.22, metalness: 0.78 })
        );

        // Thick chunky hip-hop gold link chain around neck!
        const chainRingGroup = new THREE.Group();
        const linkCount = 16;
        for (let i = 0; i < linkCount; i++) {
          const ang = (i / linkCount) * Math.PI * 2;
          const x = Math.sin(ang) * 0.305;
          const z = Math.cos(ang) * 0.305;
          const y = Math.cos(ang) * -0.07; // dips nicely down on chest
          const link = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.016, 8, 12), gold);
          link.position.set(x, y, z);
          link.rotation.set(i % 2 === 0 ? 0.5 : 1.1, ang, 0);
          link.castShadow = true;
          chainRingGroup.add(link);
        }
        group.add(chainRingGroup);

        // Giant swinging "摸" gold medallion!
        const coinPivot = new THREE.Group();
        coinPivot.position.set(0, -0.09, 0.395);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.028, 24), gold);
        rim.rotation.x = Math.PI / 2 - 0.3;
        rim.position.set(0, -0.10, 0.075);
        rim.castShadow = true;
        const face = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24), coinFace);
        face.position.set(0, -0.095, 0.092);
        face.rotation.x = -0.3;
        const bail = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.01, 8, 12), gold);
        bail.position.set(0, 0.0, 0.035);
        coinPivot.add(rim, face, bail);
        group.add(coinPivot);

        let baseDrapeTilt = 0;
        setOutfitClearance = ({ hasOutfit, chestExtraZ, drapeExtraTilt, neckScale }) => {
          chainRingGroup.scale.set(
            hasOutfit ? neckScale * 1.08 : 1,
            1,
            hasOutfit ? neckScale * 1.16 : 1
          );
          chainRingGroup.position.set(0, hasOutfit ? 0.022 : 0, hasOutfit ? 0.022 : 0);
          coinPivot.position.set(0, hasOutfit ? -0.065 : -0.09, 0.395 + chestExtraZ * 0.65);
          baseDrapeTilt = -drapeExtraTilt;
          coinPivot.rotation.x = baseDrapeTilt;
        };

        updater = (m) => {
          coinPivot.rotation.z = Math.sin(m.time * 7.5) * (0.09 + m.horizSpeed * 0.04);
          coinPivot.rotation.x = baseDrapeTilt - Math.min(0.32, m.horizSpeed * 0.04);
        };
        break;
      }

      case 'neck_winter_scarf': {
        const scarfMat = track(
          stdMat('#FFFFFF', { map: getWinterScarfTexture(), roughness: 0.88, side: THREE.DoubleSide })
        );
        const fringeMat = track(stdMat('#FFFDF7', { roughness: 0.92 }));

        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.305, 0.072, 12, 28), scarfMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, 0.01, 0.01);
        ring.castShadow = true;
        group.add(ring);

        // Physics-fluttering hanging knitted scarf tail with white tassels!
        const tailPivot = new THREE.Group();
        tailPivot.position.set(0.13, -0.02, 0.33);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.34, 0.04), scarfMat);
        strip.position.set(0, -0.16, 0.06);
        strip.rotation.x = -0.34;
        strip.castShadow = true;
        tailPivot.add(strip);
        for (let i = -2; i <= 2; i++) {
          const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.065, 6), fringeMat);
          tassel.position.set(i * 0.024, -0.34, 0.12);
          tassel.rotation.x = -0.34;
          tailPivot.add(tassel);
        }
        group.add(tailPivot);

        let baseDrapeTilt = 0;
        setOutfitClearance = ({ hasOutfit, chestExtraZ, drapeExtraTilt, neckScale }) => {
          ring.scale.set(neckScale, neckScale * 1.03, 1.0);
          ring.position.set(0, hasOutfit ? 0.025 : 0.01, hasOutfit ? 0.02 : 0.01);
          tailPivot.position.set(0.13 * neckScale, hasOutfit ? -0.005 : -0.02, 0.33 + chestExtraZ * 0.94);
          baseDrapeTilt = -drapeExtraTilt;
          tailPivot.rotation.x = baseDrapeTilt;
        };

        updater = (m) => {
          tailPivot.rotation.z = Math.sin(m.time * (6.2 + m.horizSpeed)) * (0.08 + m.horizSpeed * 0.03);
          tailPivot.rotation.x = baseDrapeTilt - Math.min(0.45, m.horizSpeed * 0.055);
        };
        break;
      }

      case 'neck_bowtie': {
        const pink = track(stdMat('#FF5D8F', { roughness: 0.42 }));
        const dotMat = track(stdMat('#FFFFFF', { roughness: 0.35 }));
        const bow = new THREE.Group();
        bow.position.set(0, -0.03, 0.335);

        const center = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), pink);
        const wingL = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.16, 4), pink);
        wingL.rotation.z = Math.PI / 2;
        wingL.scale.set(1.0, 1.0, 0.45);
        wingL.position.set(0.085, 0, 0);
        const wingR = wingL.clone();
        wingR.rotation.z = -Math.PI / 2;
        wingR.position.x = -0.085;
        const dotL = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), dotMat);
        dotL.position.set(0.1, 0.01, 0.036);
        const dotR = dotL.clone();
        dotR.position.x = -0.1;
        bow.add(center, wingL, wingR, dotL, dotR);
        group.add(bow);

        setOutfitClearance = ({ hasOutfit, chestExtraZ }) => {
          bow.position.set(0, hasOutfit ? 0.008 : -0.03, 0.335 + chestExtraZ * 1.05);
        };
        break;
      }

      case 'neck_super_cape': {
        const capeMat = track(
          stdMat('#D90429', { roughness: 0.55, side: THREE.DoubleSide })
        );
        const gold = track(stdMat('#FFD147', { roughness: 0.22, metalness: 0.78 }));

        const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), gold);
        clasp.position.set(0, -0.01, 0.32);
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.305, 0.032, 8, 22), gold);
        strap.rotation.x = Math.PI / 2;

        const upperPivot = new THREE.Group();
        upperPivot.position.set(0, 0.01, -0.31);
        const upperCloth = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.34, 0.025), capeMat);
        upperCloth.position.set(0, -0.17, -0.04);
        upperCloth.castShadow = true;
        upperPivot.add(upperCloth);

        const lowerPivot = new THREE.Group();
        lowerPivot.position.set(0, -0.33, -0.04);
        const lowerCloth = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.32, 0.022), capeMat);
        lowerCloth.position.set(0, -0.15, 0);
        lowerCloth.castShadow = true;
        lowerPivot.add(lowerCloth);
        upperPivot.add(lowerPivot);

        group.add(clasp, strap, upperPivot);

        setOutfitClearance = ({ hasOutfit, chestExtraZ, neckScale }) => {
          strap.scale.set(
            hasOutfit ? neckScale * 1.04 : 1,
            hasOutfit ? neckScale * 1.08 : 1,
            1
          );
          clasp.position.set(0, hasOutfit ? 0.005 : -0.01, 0.32 + chestExtraZ * 0.85);
          upperPivot.position.set(0, hasOutfit ? 0.02 : 0.01, -0.31 - chestExtraZ * 0.88);
        };

        let capeAngle = 0.22;
        let capeVel = 0;
        updater = (m) => {
          const flutter = Math.sin(m.time * (8 + m.horizSpeed * 2.2)) * (0.06 + m.horizSpeed * 0.025);
          const target = m.isKo
            ? 0.95
            : THREE.MathUtils.clamp(0.22 + m.horizSpeed * 0.14 - m.velY * 0.055 + flutter, 0.12, 1.38);
          capeVel += (target - capeAngle) * 115 * m.dt;
          capeVel *= Math.exp(-7.5 * m.dt);
          capeAngle = THREE.MathUtils.clamp(capeAngle + capeVel * m.dt, 0.05, 1.48);

          upperPivot.rotation.x = capeAngle;
          lowerPivot.rotation.x = 0.14 + Math.sin(m.time * (10 + m.horizSpeed * 2.6) - 0.8) * (0.1 + m.horizSpeed * 0.035);
        };
        break;
      }

      default:
        return null;
    }
  } else if (slot === 'Back') {
    switch (itemId) {
      case 'back_laptop_bag': {
        const bagMat = track(stdMat('#3D405B', { roughness: 0.72 }));
        const pocketMat = track(stdMat('#2B2D42', { roughness: 0.75 }));
        const stripeMat = track(stdMat('#00F5D4', { roughness: 0.3, emissive: '#00F5D4', emissiveIntensity: 0.35 }));
        const zipMat = track(stdMat('#FFD166', { roughness: 0.3, metalness: 0.6 }));

        const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.24), bagMat);
        body.position.set(0, 0.02, -0.1);
        body.castShadow = true;

        const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.08), pocketMat);
        pocket.position.set(0, -0.09, -0.24);
        pocket.castShadow = true;

        const reflector = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.035, 0.02), stripeMat);
        reflector.position.set(0, 0.12, -0.23);

        const zipper = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.03), zipMat);
        zipper.position.set(0.11, 0.02, -0.28);

        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.022, 8, 14, Math.PI), pocketMat);
        handle.position.set(0, 0.28, -0.08);
        group.add(body, pocket, reflector, zipper, handle);
        break;
      }

      case 'back_turtle_shell': {
        const shellMat = track(
          stdMat('#FFFFFF', { map: getTurtleShellTexture(), roughness: 0.22, metalness: 0.12 })
        );
        const rimMat = track(stdMat('#FFF3D6', { roughness: 0.52 }));

        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 18), shellMat);
        dome.scale.set(1.06, 1.18, 0.68);
        dome.position.set(0, 0.02, -0.07);
        dome.castShadow = true;

        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.058, 12, 28), rimMat);
        rim.scale.set(1.06, 1.18, 0.85);
        rim.position.set(0, 0.02, -0.02);
        rim.castShadow = true;

        group.add(dome, rim);
        break;
      }

      case 'back_jetpack': {
        const hullMat = track(stdMat('#E9ECEF', { roughness: 0.22, metalness: 0.72 }));
        const darkMat = track(stdMat('#2B2D42', { roughness: 0.4, metalness: 0.5 }));
        const accentMat = track(stdMat('#FF595E', { roughness: 0.35 }));
        const flameOuterMat = track(
          new THREE.MeshBasicMaterial({ color: '#FF7B00', transparent: true, opacity: 0.86 })
        );
        const flameInnerMat = track(
          new THREE.MeshBasicMaterial({ color: '#00F5FF', transparent: true, opacity: 0.92 })
        );

        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.12), darkMat);
        bridge.position.set(0, 0.08, -0.08);
        group.add(bridge);

        const flames: THREE.Group[] = [];
        for (const side of [1, -1]) {
          const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.44, 18), hullMat);
          tank.position.set(side * 0.175, 0.06, -0.14);
          tank.castShadow = true;

          const nose = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), accentMat);
          nose.position.set(side * 0.175, 0.28, -0.14);

          const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.055, 18), accentMat);
          stripe.position.set(side * 0.175, 0.02, -0.14);

          const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.105, 0.12, 14), darkMat);
          nozzle.position.set(side * 0.175, -0.21, -0.14);

          // Dual-layer animated blue/orange jet flame cone!
          const flamePivot = new THREE.Group();
          flamePivot.position.set(side * 0.175, -0.27, -0.14);
          const outer = new THREE.Mesh(new THREE.ConeGeometry(0.092, 0.42, 12), flameOuterMat);
          outer.rotation.x = Math.PI;
          outer.position.y = -0.21;
          const inner = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.28, 10), flameInnerMat);
          inner.rotation.x = Math.PI;
          inner.position.y = -0.14;
          flamePivot.add(outer, inner);
          flames.push(flamePivot);

          group.add(tank, nose, stripe, nozzle, flamePivot);
        }

        updater = (m) => {
          const activeThrust = !m.isKo && (m.horizSpeed > 0.8 || !m.grounded);
          const flicker = 0.85 + Math.sin(m.time * 42) * 0.22;
          const scaleY = m.isKo
            ? 0.01
            : activeThrust
              ? THREE.MathUtils.clamp((0.85 + m.horizSpeed * 0.14 + (m.grounded ? 0 : 0.75)) * flicker, 0.7, 2.2)
              : 0.28 * flicker;
          const scaleXZ = m.isKo ? 0.01 : activeThrust ? 1.0 + Math.sin(m.time * 36) * 0.12 : 0.52;
          for (const f of flames) {
            f.visible = !m.isKo;
            f.scale.set(scaleXZ, scaleY, scaleXZ);
          }
          flameOuterMat.opacity = activeThrust ? 0.88 : 0.42;
          flameInnerMat.opacity = activeThrust ? 0.94 : 0.5;
        };
        break;
      }

      case 'back_windup_key': {
        const gold = track(stdMat('#F4B942', { roughness: 0.2, metalness: 0.84 }));
        const keyPivot = new THREE.Group();
        keyPivot.position.set(0, 0.02, -0.02);

        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.34, 12), gold);
        shaft.rotation.x = Math.PI / 2;
        shaft.position.set(0, 0, -0.17);
        shaft.castShadow = true;

        const loopL = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.028, 10, 20), gold);
        loopL.position.set(0.11, 0, -0.34);
        loopL.castShadow = true;
        const loopR = loopL.clone();
        loopR.position.x = -0.11;

        const hub = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), gold);
        hub.position.set(0, 0, -0.34);
        keyPivot.add(shaft, loopL, loopR, hub);
        group.add(keyPivot);

        let spin = 0;
        updater = (m) => {
          const speed = m.isKo ? 0.6 : 2.2 + m.horizSpeed * 2.6;
          spin += speed * m.dt;
          keyPivot.rotation.z = spin;
        };
        break;
      }

      case 'back_slacker_pennant': {
        const poleMat = track(stdMat('#A66E38', { roughness: 0.6 }));
        const gold = track(stdMat('#FFD147', { roughness: 0.25, metalness: 0.75 }));
        const flagMat = track(
          stdMat('#FFFFFF', { map: getPennantTexture(), roughness: 0.55, side: THREE.DoubleSide })
        );

        const holder = new THREE.Group();
        holder.position.set(0, -0.08, -0.05);
        holder.rotation.x = -0.22;

        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 1.02, 10), poleMat);
        pole.position.set(0, 0.45, 0);
        pole.castShadow = true;

        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), gold);
        finial.position.set(0, 0.98, 0);

        const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 8), gold);
        crossBar.rotation.z = Math.PI / 2;
        crossBar.position.set(0, 0.88, -0.04);

        const bannerPivot = new THREE.Group();
        bannerPivot.position.set(0, 0.88, -0.05);
        const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.54), flagMat);
        banner.position.set(0, -0.27, 0);
        banner.castShadow = true;
        bannerPivot.add(banner);

        holder.add(pole, finial, crossBar, bannerPivot);
        group.add(holder);

        updater = (m) => {
          bannerPivot.rotation.x = Math.sin(m.time * (6 + m.horizSpeed * 1.4)) * (0.1 + m.horizSpeed * 0.03) + 0.08;
          holder.rotation.z = Math.sin(m.time * 4.5) * 0.05;
        };
        break;
      }

      case 'back_angel_wings': {
        const featherMat = track(stdMat('#FFFFFF', { roughness: 0.4, emissive: '#D8F3FF', emissiveIntensity: 0.22 }));
        const buildWing = (side: number) => {
          const pivot = new THREE.Group();
          pivot.position.set(side * 0.14, 0.12, -0.04);

          const f1 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), featherMat);
          f1.scale.set(1.45, 0.55, 0.3);
          f1.position.set(side * 0.16, 0.08, -0.02);
          f1.rotation.z = side * 0.35;
          f1.castShadow = true;

          const f2 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), featherMat);
          f2.scale.set(1.3, 0.5, 0.28);
          f2.position.set(side * 0.14, -0.02, -0.02);
          f2.rotation.z = side * 0.12;

          const f3 = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), featherMat);
          f3.scale.set(1.15, 0.45, 0.25);
          f3.position.set(side * 0.11, -0.1, -0.02);
          f3.rotation.z = -side * 0.12;

          pivot.add(f1, f2, f3);
          return pivot;
        };

        const leftW = buildWing(1);
        const rightW = buildWing(-1);
        group.add(leftW, rightW);

        updater = (m) => {
          const flapSpeed = m.isKo ? 1.5 : !m.grounded ? 18 : 6.5 + m.horizSpeed * 1.4;
          const flapAmp = m.isKo ? 0.08 : !m.grounded ? 0.58 : 0.22 + m.horizSpeed * 0.03;
          const flap = Math.sin(m.time * flapSpeed) * flapAmp;
          leftW.rotation.y = -0.35 + flap;
          rightW.rotation.y = 0.35 - flap;
        };
        break;
      }

      default:
        return null;
    }
  } else {
    return null;
  }

  return {
    group,
    update: updater,
    setOutfitClearance,
    dispose: () => disposeGroup(group, mats),
  };
}

/**
 * Builds a dynamic articulated arm sleeve mounted directly inside `armGroup`!
 * Coordinate convention of `armGroup` (from `alignArm()`):
 * - Local `y < 0` (`y ≈ -0.19`): shoulder joint end
 * - Local `y > 0` (`y ≈ +0.13`): wrist / `handBall` end
 * All wrist cuffs & trims are strictly placed on the `+Y` distal end!
 */
export function buildOutfitArmSleeve(
  outfitId: string,
  sideSign: 1 | -1
): OutfitArmSleeveHandle | null {
  const group = new THREE.Group();
  const mats: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  /** Helper: shoulder cap dome at y = -0.185 so raising arms overhead never exposes a hollow gap */
  const addShoulderCap = (mat: THREE.Material, radius = 0.114) => {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 10), mat);
    cap.position.set(0, -0.175, 0);
    cap.castShadow = true;
    group.add(cap);
  };

  /** Helper: cylindrical sleeve tube spanning [yStart (shoulder), yEnd (wrist/+Y)] */
  const addTube = (
    mat: THREE.Material,
    yStart: number,
    yEnd: number,
    rShoulder: number,
    rWrist: number,
    radialSegs = 16
  ) => {
    const h = Math.max(0.04, yEnd - yStart);
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(rWrist, rShoulder, h, radialSegs, 1, false),
      mat
    );
    mesh.position.set(0, (yStart + yEnd) * 0.5, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  /** Helper: torus cuff ring around arm Y-axis at position `y` (+Y wrist side) */
  const addCuffRing = (
    mat: THREE.Material,
    y: number,
    radius: number,
    tubeRadius = 0.018
  ) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, tubeRadius, 8, 18), mat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, y, 0);
    ring.castShadow = true;
    group.add(ring);
    return ring;
  };

  switch (outfitId) {
    // ===== 9 LONG-SLEEVE OUTFITS (shoulder y=-0.185 -> wrist y=+0.125) =====
    case 'outfit_tuxedo': {
      const suitMat = track(stdMat('#181A22', { roughness: 0.56, metalness: 0.08 }));
      const shirtMat = track(stdMat('#FFFFFF', { roughness: 0.5 }));
      const goldMat = track(stdMat('#FFD147', { roughness: 0.2, metalness: 0.85 }));

      addShoulderCap(suitMat, 0.116);
      addTube(suitMat, -0.185, 0.105, 0.116, 0.112);
      // Crisp white dress-shirt cuff peeking out at +Y wrist end!
      addTube(shirtMat, 0.095, 0.135, 0.105, 0.104);
      addCuffRing(shirtMat, 0.132, 0.104, 0.011);
      // Tiny golden cufflink on outer side (+sideSign * X)
      const cufflink = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), goldMat);
      cufflink.position.set(sideSign * 0.108, 0.118, 0.02);
      group.add(cufflink);
      break;
    }

    case 'outfit_plaid_shirt': {
      const plaidMat = track(
        stdMat('#FFFFFF', { map: getPlaidFlannelTexture(), roughness: 0.78 })
      );
      const btnMat = track(stdMat('#2B2D42', { roughness: 0.35 }));

      addShoulderCap(plaidMat, 0.115);
      addTube(plaidMat, -0.185, 0.118, 0.115, 0.112);
      // Folded button cuff band at +Y wrist end
      addCuffRing(plaidMat, 0.118, 0.113, 0.015);
      const cuffBtn = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), btnMat);
      cuffBtn.position.set(sideSign * 0.124, 0.114, 0.018);
      group.add(cuffBtn);
      break;
    }

    case 'outfit_hoodie': {
      const sleeveMat = track(stdMat('#FF9F1C', { roughness: 0.78 }));
      const ribCuffMat = track(stdMat('#E8860C', { roughness: 0.84 }));
      const accentRingMat = track(stdMat('#7209B7', { roughness: 0.8 }));

      addShoulderCap(sleeveMat, 0.12);
      addTube(sleeveMat, -0.185, 0.105, 0.12, 0.116);
      // Ribbed elastic hoodie cuff at +Y wrist end
      addTube(ribCuffMat, 0.098, 0.132, 0.112, 0.105);
      addCuffRing(ribCuffMat, 0.128, 0.106, 0.014);
      addCuffRing(accentRingMat, 0.102, 0.114, 0.009);
      break;
    }

    case 'outfit_kungfu_gi': {
      const giMat = track(stdMat('#F4EDE1', { roughness: 0.88 }));
      const trimMat = track(stdMat('#D8C8AE', { roughness: 0.82 }));

      addShoulderCap(giMat, 0.118);
      // Relaxed wide martial-arts sleeve flaring slightly toward wrist (+Y)
      addTube(giMat, -0.185, 0.12, 0.116, 0.132);
      addCuffRing(trimMat, 0.122, 0.131, 0.018);
      break;
    }

    case 'outfit_dino_onesie': {
      const mintMat = track(stdMat('#3BCE7B', { roughness: 0.72 }));
      const cuffMat = track(stdMat('#28AD62', { roughness: 0.78 }));

      addShoulderCap(mintMat, 0.118);
      addTube(mintMat, -0.185, 0.115, 0.118, 0.112);
      addCuffRing(cuffMat, 0.12, 0.108, 0.016);
      break;
    }

    case 'outfit_puffer_jacket': {
      const nylonMat = track(stdMat('#FF6B35', { roughness: 0.2, metalness: 0.12 }));
      const cuffMat = track(stdMat('#2B2D42', { roughness: 0.24, metalness: 0.15 }));

      addShoulderCap(nylonMat, 0.122);
      // Inner core + 3 chunky inflated Michelin-style down baffle rings along the arm!
      addTube(nylonMat, -0.18, 0.11, 0.114, 0.11);
      for (const [py, pr, pt] of [
        [-0.105, 0.095, 0.044],
        [-0.01, 0.094, 0.044],
        [0.075, 0.09, 0.04],
      ] as const) {
        const baffle = new THREE.Mesh(new THREE.TorusGeometry(pr, pt, 10, 18), nylonMat);
        baffle.rotation.x = Math.PI / 2;
        baffle.position.set(0, py, 0);
        baffle.castShadow = true;
        group.add(baffle);
      }
      // Snug dark windproof cuff at +Y wrist end
      addTube(cuffMat, 0.098, 0.135, 0.108, 0.104);
      addCuffRing(cuffMat, 0.132, 0.104, 0.013);
      break;
    }

    case 'outfit_astronaut': {
      const suitMat = track(stdMat('#EDF2F4', { roughness: 0.26, metalness: 0.24 }));
      const jointMat = track(stdMat('#4A5568', { roughness: 0.44, metalness: 0.48 }));
      const accentRingMat = track(
        stdMat(sideSign > 0 ? '#EF233C' : '#3A86FF', { roughness: 0.28, metalness: 0.35 })
      );

      addShoulderCap(suitMat, 0.12);
      addTube(suitMat, -0.185, 0.11, 0.12, 0.116);
      // Pressurized elbow accordion joint ring
      addCuffRing(jointMat, -0.025, 0.118, 0.014);
      // Metallic wrist locking collar + color-coded (red/blue) locking ring at +Y!
      addCuffRing(jointMat, 0.112, 0.116, 0.017);
      addCuffRing(accentRingMat, 0.132, 0.112, 0.014);
      break;
    }

    case 'outfit_emperor_robe': {
      const silkMat = track(
        stdMat('#FFFFFF', {
          map: getEmperorDragonTexture(),
          roughness: 0.32,
          metalness: 0.24,
        })
      );
      const furTrimMat = track(stdMat('#FFFDF9', { roughness: 0.92 }));

      addShoulderCap(silkMat, 0.118);
      // Regal wide dragon-brocade sleeve flaring toward wrist (+Y)
      addTube(silkMat, -0.185, 0.122, 0.116, 0.136);
      // Plump snow-white fur cuff trim at +Y wrist end!
      addCuffRing(furTrimMat, 0.124, 0.134, 0.026);
      break;
    }

    case 'neck_raincoat': {
      const coatMat = track(stdMat('#FFCA3A', { roughness: 0.22, metalness: 0.06 }));
      const trimMat = track(stdMat('#F4A200', { roughness: 0.35 }));

      addShoulderCap(coatMat, 0.12);
      addTube(coatMat, -0.185, 0.12, 0.12, 0.118);
      addCuffRing(trimMat, 0.122, 0.118, 0.016);
      break;
    }

    // ===== 4 SHORT / HALF-SLEEVE OUTFITS (shoulder y=-0.185 -> upper arm y<=+0.02) =====
    case 'outfit_overalls': {
      const teeMat = track(stdMat('#FFFFFF', { roughness: 0.72 }));

      addShoulderCap(teeMat, 0.115);
      addTube(teeMat, -0.185, 0.015, 0.115, 0.118);
      addCuffRing(teeMat, 0.015, 0.116, 0.011);
      break;
    }

    case 'outfit_sailor': {
      const stripeMat = track(
        stdMat('#FFFFFF', { map: getSailorStripeTexture(), roughness: 0.72 })
      );
      const navyMat = track(stdMat('#142B52', { roughness: 0.62 }));

      addShoulderCap(stripeMat, 0.116);
      addTube(stripeMat, -0.185, 0.018, 0.116, 0.118);
      // Crisp navy hem border on +Y edge of half-sleeve!
      addCuffRing(navyMat, 0.02, 0.118, 0.015);
      break;
    }

    case 'outfit_hawaiian': {
      const printMat = track(
        stdMat('#FFFFFF', { map: getHawaiianPrintTexture(), roughness: 0.65 })
      );

      addShoulderCap(printMat, 0.116);
      // Relaxed slightly flared resort short sleeve
      addTube(printMat, -0.185, 0.02, 0.116, 0.128);
      break;
    }

    case 'outfit_maid_apron': {
      const dressMat = track(stdMat('#1F202D', { roughness: 0.62 }));
      const laceMat = track(stdMat('#FFFFFF', { roughness: 0.55 }));

      addShoulderCap(dressMat, 0.116);
      // Cute gently puffed bubble short sleeve
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.132, 16, 12), dressMat);
      puff.scale.set(1.0, 0.88, 1.0);
      puff.position.set(0, -0.09, 0);
      puff.castShadow = true;
      group.add(puff);
      // White lace elastic cuff + scalloped frill pearls at +Y edge!
      addCuffRing(laceMat, 0.01, 0.114, 0.013);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const frill = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), laceMat);
        frill.scale.set(1.0, 0.72, 1.0);
        frill.position.set(Math.cos(ang) * 0.118, 0.02, Math.sin(ang) * 0.118);
        group.add(frill);
      }
      break;
    }

    default:
      return null;
  }

  return {
    group,
    dispose: () => disposeGroup(group, mats),
  };
}
