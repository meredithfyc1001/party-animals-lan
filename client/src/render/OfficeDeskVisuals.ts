import * as THREE from 'three';
import {
  OFFICE_DESK_HALF_X,
  OFFICE_DESK_HALF_Z,
  OFFICE_DESK_THICKNESS,
  OFFICE_SHREDDER_Y,
  TOMATO_LENGTH,
  TOMATO_RADIUS,
} from '@shared/constants';
import type { CoffeePuddleSnapshot, MapDynamicSnapshot } from '@shared/protocol';

let cachedOfficeSunbeamTex: THREE.CanvasTexture | null = null;
let cachedOfficeClockTex: THREE.CanvasTexture | null = null;

/** Module-level cached 128x128 soft warm afternoon sunbeam volumetric gradient texture */
function getOfficeSunbeamTexture(): THREE.CanvasTexture {
  if (cachedOfficeSunbeamTex) return cachedOfficeSunbeamTex;
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, s, s);

  const vGrad = ctx.createLinearGradient(0, 0, 0, s);
  vGrad.addColorStop(0.0, 'rgba(255, 240, 195, 0.88)');
  vGrad.addColorStop(0.55, 'rgba(255, 224, 158, 0.42)');
  vGrad.addColorStop(1.0, 'rgba(255, 218, 145, 0.0)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, s, s);

  // Soft horizontal feathering on left & right edges
  ctx.globalCompositeOperation = 'destination-in';
  const hGrad = ctx.createLinearGradient(0, 0, s, 0);
  hGrad.addColorStop(0.0, 'rgba(255,255,255,0)');
  hGrad.addColorStop(0.25, 'rgba(255,255,255,1)');
  hGrad.addColorStop(0.75, 'rgba(255,255,255,1)');
  hGrad.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, s, s);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedOfficeSunbeamTex = tex;
  return tex;
}

/** Module-level cached 256x256 Wall Clock Face pointing at 17:59 (1 minute to clock out!) */
function getOfficeClockTexture(): THREE.CanvasTexture {
  if (cachedOfficeClockTex) return cachedOfficeClockTex;
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const cx = s / 2;
  const cy = s / 2;

  ctx.fillStyle = '#FFFBF2';
  ctx.beginPath();
  ctx.arc(cx, cy, cx - 2, 0, Math.PI * 2);
  ctx.fill();

  // Subtle highlight wedge between 59 and 60 minutes (clock-out countdown!)
  ctx.fillStyle = 'rgba(255, 89, 100, 0.16)';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, cx - 18, -Math.PI / 2 - (Math.PI * 2) / 60, -Math.PI / 2);
  ctx.closePath();
  ctx.fill();

  // 12 Hour tick marks
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const isQuarter = i % 3 === 0;
    const r0 = cx - (isQuarter ? 30 : 22);
    const r1 = cx - 10;
    ctx.strokeStyle = i === 0 || i === 6 ? '#E63946' : '#3E2F26';
    ctx.lineWidth = isQuarter ? 7 : 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  ctx.fillStyle = '#E63946';
  ctx.font = '900 22px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('17:59', cx, cy - 42);

  // Hour hand pointing right at 5:59 (almost straight down at 6)
  const hourAngle = ((5 + 59 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = '#2A221E';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(hourAngle) * 58, cy + Math.sin(hourAngle) * 58);
  ctx.stroke();

  // Minute hand pointing at 59 minutes (one tick before 12!)
  const minAngle = (59 / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = '#2A221E';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(minAngle) * 86, cy + Math.sin(minAngle) * 86);
  ctx.stroke();

  // Center brass pin
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedOfficeClockTex = tex;
  return tex;
}

interface CoffeePuddleVisual {
  group: THREE.Group;
  puddleMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  puddleMat: THREE.MeshPhysicalMaterial;
  ringMat: THREE.MeshBasicMaterial;
  steamMat: THREE.MeshBasicMaterial;
  steamGeo: THREE.SphereGeometry;
  steamPuffs: THREE.Mesh[];
}

/**
 * Generates paired 2048x2048 Natural Walnut/Oak Desktop Albedo + 1024x1024 Grain/Stitch Bump Map:
 * - Organic flowing oak/walnut planks with subtle knots & warm varnished wood fibers
 * - High-definition stitched-edge office cutting mat with cm/mm ruler ticks, angles & grid
 * - Crisp sticky notes & beveled dark walnut edge frame
 */
function createDeskSurfaceTextures(maxAnisotropy: number): {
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

  // 1. Rich Warm Oak / Walnut Plank Base
  const plankCount = 12;
  const plankH = size / plankCount;
  const plankTones = ['#C88E55', '#BD824B', '#CE975F', '#B67B45', '#C68C52', '#C1874F'];
  bCtx.fillStyle = '#848484';
  bCtx.fillRect(0, 0, bSize, bSize);

  for (let p = 0; p < plankCount; p++) {
    const py = p * plankH;
    ctx.fillStyle = plankTones[p % plankTones.length];
    ctx.fillRect(0, py, size, plankH + 1);

    // Fine flowing organic wood grain fibers across each plank
    const phase = p * 2.13;
    for (let f = 0; f < 34; f++) {
      const fy = py + (f / 34) * plankH;
      const dark = f % 3 !== 0;
      ctx.strokeStyle = dark
        ? `rgba(92, 48, 18, ${(0.07 + ((f * 13 + p * 7) % 10) * 0.012).toFixed(3)})`
        : 'rgba(255, 234, 198, 0.07)';
      ctx.lineWidth = 1.5 + (f % 3);
      ctx.beginPath();
      for (let x = 0; x <= size; x += 64) {
        const wave = Math.sin(x * 0.0042 + phase + f * 0.25) * 6.5 + Math.cos(x * 0.011 + p) * 2.5;
        if (x === 0) ctx.moveTo(x, fy + wave);
        else ctx.lineTo(x, fy + wave);
      }
      ctx.stroke();

      if (f % 2 === 0) {
        bCtx.strokeStyle = dark ? 'rgba(60, 60, 60, 0.22)' : 'rgba(175, 175, 175, 0.18)';
        bCtx.lineWidth = 1.2;
        bCtx.beginPath();
        for (let x = 0; x <= bSize; x += 48) {
          const wave = Math.sin(x * 0.0084 + phase + f * 0.25) * 3.2;
          if (x === 0) bCtx.moveTo(x, fy * bs + wave);
          else bCtx.lineTo(x, fy * bs + wave);
        }
        bCtx.stroke();
      }
    }

    // Subtle wood plank seam groove
    ctx.fillStyle = 'rgba(72, 36, 12, 0.28)';
    ctx.fillRect(0, py, size, 3);
    bCtx.fillStyle = 'rgba(35, 35, 35, 0.55)';
    bCtx.fillRect(0, py * bs, bSize, 2);
  }

  // Subtle wood knots on margins
  const knots: [number, number, number, number][] = [
    [130, 320, 46, 16],
    [1920, 560, 52, 18],
    [175, 1480, 42, 14],
    [1880, 1340, 48, 17],
  ];
  for (const [kx, ky, rx, ry] of knots) {
    for (let ring = 3; ring >= 1; ring--) {
      ctx.strokeStyle = `rgba(82, 42, 14, ${(0.22 - ring * 0.04).toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(kx, ky, rx * (ring / 3), ry * (ring / 3), 0.08, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // 2. High-Definition Stitched Cutting Mat / Desk Pad in center!
  const padX = 276;
  const padY = 316;
  const padW = size - 552;
  const padH = size - 632;

  // Drop shadow underneath desk mat
  ctx.fillStyle = 'rgba(42, 22, 8, 0.34)';
  ctx.fillRect(padX + 10, padY + 12, padW, padH);

  // Matte teal-emerald self-healing surface
  const matGrad = ctx.createLinearGradient(padX, padY, padX + padW, padY + padH);
  matGrad.addColorStop(0, '#1F7060');
  matGrad.addColorStop(0.5, '#257B69');
  matGrad.addColorStop(1, '#1B6556');
  ctx.fillStyle = matGrad;
  ctx.fillRect(padX, padY, padW, padH);

  // Raised desk mat plateau in bump map
  bCtx.fillStyle = '#C2C2C2';
  bCtx.fillRect(padX * bs, padY * bs, padW * bs, padH * bs);

  // Inner printable cutting grid (major & minor cm lines)
  const margin = 64;
  const gx0 = padX + margin;
  const gy0 = padY + margin;
  const gw = padW - margin * 2;
  const gh = padH - margin * 2;
  const gridStep = 64;

  // Minor sub-grid
  ctx.strokeStyle = 'rgba(225, 255, 246, 0.09)';
  ctx.lineWidth = 1.5;
  for (let x = gx0; x <= gx0 + gw; x += gridStep / 2) {
    ctx.beginPath();
    ctx.moveTo(x, gy0);
    ctx.lineTo(x, gy0 + gh);
    ctx.stroke();
  }
  for (let y = gy0; y <= gy0 + gh; y += gridStep / 2) {
    ctx.beginPath();
    ctx.moveTo(gx0, y);
    ctx.lineTo(gx0 + gw, y);
    ctx.stroke();
  }

  // Major grid
  ctx.strokeStyle = 'rgba(232, 255, 248, 0.26)';
  ctx.lineWidth = 3;
  for (let x = gx0; x <= gx0 + gw; x += gridStep) {
    ctx.beginPath();
    ctx.moveTo(x, gy0);
    ctx.lineTo(x, gy0 + gh);
    ctx.stroke();
  }
  for (let y = gy0; y <= gy0 + gh; y += gridStep) {
    ctx.beginPath();
    ctx.moveTo(gx0, y);
    ctx.lineTo(gx0 + gw, y);
    ctx.stroke();
  }

  // Center crosshair & angle protractor lines (30/45/60 deg)
  const mcx = padX + padW * 0.5;
  const mcy = padY + padH * 0.5;
  ctx.save();
  ctx.strokeStyle = 'rgba(232, 255, 248, 0.24)';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.arc(mcx, mcy, 220, 0, Math.PI * 2);
  ctx.stroke();
  for (const deg of [30, 45, 60, 120, 135, 150]) {
    const rad = (deg * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(mcx - Math.cos(rad) * 280, mcy - Math.sin(rad) * 280);
    ctx.lineTo(mcx + Math.cos(rad) * 280, mcy + Math.sin(rad) * 280);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp printed ruler tick marks & numbers along top & bottom edges of cutting mat!
  ctx.strokeStyle = '#E8FFF7';
  ctx.fillStyle = '#E8FFF7';
  ctx.lineWidth = 3;
  ctx.font = 'bold 20px "Segoe UI", monospace';
  ctx.textAlign = 'center';
  let cm = 0;
  for (let x = gx0; x <= gx0 + gw + 1; x += gridStep) {
    ctx.beginPath();
    ctx.moveTo(x, gy0);
    ctx.lineTo(x, gy0 - 18);
    ctx.moveTo(x, gy0 + gh);
    ctx.lineTo(x, gy0 + gh + 18);
    ctx.stroke();
    if (cm % 2 === 0) {
      ctx.fillText(String(cm), x, gy0 - 24);
      ctx.fillText(String(cm), x, gy0 + gh + 38);
    }
    cm++;
  }
  ctx.textAlign = 'left';

  // Inner solid frame + fine double-stitched leatherette hem border!
  ctx.strokeStyle = '#E8FFF7';
  ctx.lineWidth = 6;
  ctx.strokeRect(gx0, gy0, gw, gh);

  ctx.save();
  ctx.strokeStyle = '#B8F2E6';
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 10]);
  ctx.strokeRect(padX + 16, padY + 16, padW - 32, padH - 32);
  ctx.restore();

  // Stitch groove in bump map
  bCtx.save();
  bCtx.strokeStyle = '#626262';
  bCtx.lineWidth = 3;
  bCtx.setLineDash([7, 5]);
  bCtx.strokeRect((padX + 16) * bs, (padY + 16) * bs, (padW - 32) * bs, (padH - 32) * bs);
  bCtx.restore();

  // Cute printed cutting mat corner branding
  ctx.fillStyle = 'rgba(232, 255, 248, 0.72)';
  ctx.font = '800 26px "Segoe UI", sans-serif';
  ctx.fillText('SLACKER PRO · SELF-HEALING MAT · 216×172cm', gx0 + 18, gy0 + gh - 20);

  // 3. Cute Sticky Notes on the desk margins!
  const notes: [number, number, number, string, string, string][] = [
    [76, 1380, -0.06, '#FFE46B', '摸鱼KPI', '进度: 99%'],
    [size - 290, 1410, 0.05, '#FF9FB2', '周报?明天!', '别催了~'],
    [82, 980, 0.04, '#9BF6FF', '带薪喝水', '☕ +1'],
  ];
  for (const [nx, ny, rot, col, line1, line2] of notes) {
    ctx.save();
    ctx.translate(nx + 95, ny + 95);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(40, 20, 8, 0.24)';
    ctx.fillRect(-88, -86, 188, 188);
    ctx.fillStyle = col;
    ctx.fillRect(-94, -94, 188, 188);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(-94, -94, 188, 32);
    ctx.fillStyle = '#4B3A2C';
    ctx.font = '900 32px "Microsoft YaHei", sans-serif';
    ctx.fillText(line1, -76, 4);
    ctx.font = '700 24px "Microsoft YaHei", sans-serif';
    ctx.fillText(line2, -76, 46);
    ctx.restore();
  }

  // 4. Rich Dark Walnut Desk Edge Bevel Trim
  ctx.strokeStyle = '#6A4022';
  ctx.lineWidth = 56;
  ctx.strokeRect(28, 28, size - 56, size - 56);
  ctx.strokeStyle = 'rgba(255, 224, 178, 0.35)';
  ctx.lineWidth = 6;
  ctx.strokeRect(58, 58, size - 116, size - 116);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

function createMonitorScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1D2939';
  ctx.fillRect(0, 0, 1024, 512);

  // Spreadsheet header bar
  ctx.fillStyle = '#1D6F42';
  ctx.fillRect(0, 0, 1024, 66);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 32px "Microsoft YaHei", sans-serif';
  ctx.fillText('📊 Q4_摸鱼效率总表_终极最终版_v9.xlsx', 28, 44);

  // Grid cells
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(24, 84, 976, 396);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  for (let x = 24; x <= 1000; x += 162) {
    ctx.beginPath();
    ctx.moveTo(x, 84);
    ctx.lineTo(x, 480);
    ctx.stroke();
  }
  for (let y = 84; y <= 480; y += 56) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(1000, y);
    ctx.stroke();
  }

  // Bar chart doodle
  const bars = [140, 210, 95, 260, 190];
  const barColors = ['#FF6B6B', '#4ECDC4', '#FFD166', '#5BC0EB', '#9B89F5'];
  bars.forEach((h, i) => {
    ctx.fillStyle = barColors[i];
    ctx.fillRect(540 + i * 76, 440 - h, 52, h);
  });

  ctx.fillStyle = '#1E293B';
  ctx.font = 'bold 28px "Microsoft YaHei", sans-serif';
  ctx.fillText('今日带薪拉屎：38 分钟', 44, 155);
  ctx.fillText('茶水间八卦：+999%', 44, 220);
  ctx.fillText('冰美式消耗：4 杯 ☕', 44, 285);
  ctx.fillStyle = '#E11D48';
  ctx.font = '900 34px "Microsoft YaHei", sans-serif';
  ctx.fillText('⚠️ 警告：桌下碎纸机运行中!', 44, 385);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Miniature-Figurine Perspective 《狂暴办公桌》(Office Desk Royale) 3D Scene (Expanded 21.6m x 17.2m):
 * - 2K varnished oak/walnut desktop + stitched cutting mat with ruler markings
 * - Ultrawide aluminum-bezel monitor, glazed ceramic mug, pen cup, right-side USB fan + wind ribbons
 * - Dynamic steaming Hot Americano Coffee spills & rolling red Cylindrical Tomato Timer
 * - Giant counter-rotating Paper Shredder rollers in the abyss below
 */
export class OfficeDeskVisuals {
  public readonly group = new THREE.Group();

  private fanHeadPivot: THREE.Group;
  private fanBladePivot: THREE.Group;
  private fanLedMat: THREE.MeshBasicMaterial;
  private windStreaks: THREE.Mesh[] = [];
  private windGroup: THREE.Group;

  private coffeeMap = new Map<string, CoffeePuddleVisual>();

  private tomatoGroup: THREE.Group;
  private tomatoLaneMesh: THREE.Mesh;
  private tomatoLaneMat: THREE.MeshBasicMaterial;

  private shredderRollerL: THREE.Mesh;
  private shredderRollerR: THREE.Mesh;
  private shredPaperStrips: THREE.Mesh[] = [];
  private clockSecondPivot: THREE.Group;
  private lowQuality = false;

  setQualityMode(mode: 'high' | 'low'): void {
    this.lowQuality = mode === 'low';
  }

  constructor(maxAnisotropy = 8) {
    this.group.visible = false;
    const W = OFFICE_DESK_HALF_X * 2;
    const D = OFFICE_DESK_HALF_Z * 2;

    // 1. Giant Varnished Wooden Desk Surface (2K texture + bump + clearcoat!)
    const { map: deskTex, bumpMap: deskBump } = createDeskSurfaceTextures(maxAnisotropy);
    const topMat = new THREE.MeshPhysicalMaterial({
      map: deskTex,
      bumpMap: deskBump,
      bumpScale: 0.025,
      roughness: 0.42,
      metalness: 0.04,
      clearcoat: 0.48,
      clearcoatRoughness: 0.26,
    });
    const woodSideMat = new THREE.MeshStandardMaterial({
      color: '#7F4D2A',
      roughness: 0.58,
      metalness: 0.04,
    });
    const deskMesh = new THREE.Mesh(
      new THREE.BoxGeometry(W, OFFICE_DESK_THICKNESS, D),
      [woodSideMat, woodSideMat, topMat, woodSideMat, woodSideMat, woodSideMat]
    );
    deskMesh.position.set(0, -OFFICE_DESK_THICKNESS * 0.5, 0);
    deskMesh.receiveShadow = true;
    deskMesh.castShadow = true;
    this.group.add(deskMesh);

    // Grab-able rounded varnished wooden edge lip along all 4 sides
    const edgeMat = new THREE.MeshPhysicalMaterial({
      color: '#E3B47A',
      roughness: 0.36,
      clearcoat: 0.42,
      clearcoatRoughness: 0.22,
    });
    const r = 0.135;
    const hBar = new THREE.CylinderGeometry(r, r, W, 16);
    const vBar = new THREE.CylinderGeometry(r, r, D, 16);
    for (const zSign of [1, -1]) {
      const m = new THREE.Mesh(hBar, edgeMat);
      m.rotation.z = Math.PI / 2;
      m.position.set(0, -0.05, zSign * OFFICE_DESK_HALF_Z);
      this.group.add(m);
    }
    for (const xSign of [1, -1]) {
      const m = new THREE.Mesh(vBar, edgeMat);
      m.rotation.x = Math.PI / 2;
      m.position.set(xSign * OFFICE_DESK_HALF_X, -0.05, 0);
      this.group.add(m);
    }

    // 2. Oversized Background Office Props (Scaled for 21.6m x 17.2m desk!)
    // 2a. Sleek Brushed-Aluminum Giant Ultrawide Monitor behind -Z desk edge
    const monitorGroup = new THREE.Group();
    monitorGroup.position.set(0, 0, -OFFICE_DESK_HALF_Z - 1.55);
    const bezelMat = new THREE.MeshStandardMaterial({
      color: '#1E2430',
      roughness: 0.28,
      metalness: 0.52,
    });
    const aluStandMat = new THREE.MeshStandardMaterial({
      color: '#CBD5E1',
      roughness: 0.24,
      metalness: 0.82,
    });
    const standNeck = new THREE.Mesh(new THREE.BoxGeometry(1.6, 4.2, 0.52), aluStandMat);
    standNeck.position.set(0, 2.1, -0.4);
    const standBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.24, 2.4), aluStandMat);
    standBase.position.set(0, 0.12, 0.05);
    const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(15.6, 7.6, 0.42), bezelMat);
    screenFrame.position.set(0, 6.2, 0);
    const chinTrim = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.36, 0.44), aluStandMat);
    chinTrim.position.set(0, 2.55, 0.02);
    const powerLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 10, 8),
      new THREE.MeshBasicMaterial({ color: '#38F9D7' })
    );
    powerLed.position.set(7.2, 2.55, 0.26);
    const screenMat = new THREE.MeshStandardMaterial({
      map: createMonitorScreenTexture(maxAnisotropy),
      roughness: 0.22,
      metalness: 0.08,
      emissive: '#FFFFFF',
      emissiveMap: createMonitorScreenTexture(maxAnisotropy),
      emissiveIntensity: 0.32,
    });
    const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(14.9, 6.8), screenMat);
    screenPlane.position.set(0, 6.32, 0.23);
    monitorGroup.add(standNeck, standBase, screenFrame, chinTrim, powerLed, screenPlane);
    this.group.add(monitorGroup);

    // 2b. Giant Glazed Ceramic Coffee Mug Bumper at back-left (matches server collider!)
    const mugGroup = new THREE.Group();
    mugGroup.position.set(-OFFICE_DESK_HALF_X + 1.45, 0, -OFFICE_DESK_HALF_Z + 1.35);
    const mugMat = new THREE.MeshPhysicalMaterial({
      color: '#FFF8EE',
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
    });
    const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.72, 1.72, 32), mugMat);
    mugBody.position.y = 0.86;
    mugBody.castShadow = true;
    mugBody.receiveShadow = true;
    const mugBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.79, 0.77, 0.22, 32),
      new THREE.MeshStandardMaterial({ color: '#FF6B6B', roughness: 0.25 })
    );
    mugBand.position.y = 1.45;
    const mugCoffee = new THREE.Mesh(
      new THREE.CircleGeometry(0.71, 28),
      new THREE.MeshPhysicalMaterial({
        color: '#2F160A',
        roughness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      })
    );
    mugCoffee.rotation.x = -Math.PI / 2;
    mugCoffee.position.y = 1.66;
    const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.11, 14, 24, Math.PI), mugMat);
    mugHandle.rotation.z = Math.PI / 2;
    mugHandle.position.set(-0.78, 0.9, 0);
    mugGroup.add(mugBody, mugBand, mugCoffee, mugHandle);
    this.group.add(mugGroup);

    // 2c. Giant Pen Holder Bumper at back-right (matches server collider!)
    const penGroup = new THREE.Group();
    penGroup.position.set(OFFICE_DESK_HALF_X - 1.55, 0, -OFFICE_DESK_HALF_Z + 1.3);
    const cupMat = new THREE.MeshPhysicalMaterial({
      color: '#3CA4BB',
      roughness: 0.24,
      metalness: 0.12,
      clearcoat: 0.65,
      clearcoatRoughness: 0.16,
    });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.58, 1.5, 28), cupMat);
    cup.position.y = 0.75;
    cup.castShadow = true;
    cup.receiveShadow = true;
    const cupRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.65, 0.045, 10, 28),
      aluStandMat
    );
    cupRim.rotation.x = Math.PI / 2;
    cupRim.position.y = 1.49;
    penGroup.add(cup, cupRim);

    const pencilColors = ['#FFD166', '#FF5964', '#8AC926'];
    const woodTipMat = new THREE.MeshStandardMaterial({ color: '#F0C799', roughness: 0.65 });
    const graphiteMat = new THREE.MeshStandardMaterial({ color: '#2B2D42', roughness: 0.4 });
    pencilColors.forEach((col, idx) => {
      const pHolder = new THREE.Group();
      pHolder.position.set((idx - 1) * 0.24, 1.55, (idx % 2) * 0.18 - 0.08);
      pHolder.rotation.z = (idx - 1) * 0.22;
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.105, 0.105, 2.2, 6),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.36 })
      );
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.34, 6), woodTipMat);
      cone.position.y = 1.27;
      const lead = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.12, 6), graphiteMat);
      lead.position.y = 1.4;
      pHolder.add(shaft, cone, lead);
      penGroup.add(pHolder);
    });
    this.group.add(penGroup);

    // 3. Right-Side Giant USB Oscillating Fan!
    const fanRoot = new THREE.Group();
    fanRoot.position.set(OFFICE_DESK_HALF_X + 1.0, 0, 0);
    const fanMetal = new THREE.MeshStandardMaterial({
      color: '#E2E8F0',
      roughness: 0.22,
      metalness: 0.72,
    });
    const fanAccent = new THREE.MeshPhysicalMaterial({
      color: '#35A7FF',
      roughness: 0.24,
      clearcoat: 0.75,
      clearcoatRoughness: 0.16,
    });
    const fanBase = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.42, 0.44, 32), fanAccent);
    fanBase.position.y = 0.22;
    const fanPost = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 2.1, 20), fanMetal);
    fanPost.position.y = 1.28;
    this.fanLedMat = new THREE.MeshBasicMaterial({ color: '#2EC4B6' });
    const fanLed = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), this.fanLedMat);
    fanLed.position.set(-1.18, 0.32, 0);
    fanRoot.add(fanBase, fanPost, fanLed);

    this.fanHeadPivot = new THREE.Group();
    this.fanHeadPivot.position.set(0, 2.45, 0);
    fanRoot.add(this.fanHeadPivot);

    // Outer guard ring + radial safety grille facing -X (toward the desk!)
    const cageRing = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.12, 16, 36), fanAccent);
    cageRing.rotation.y = Math.PI / 2;
    const innerCageRing = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.04, 10, 28), fanMetal);
    innerCageRing.rotation.y = Math.PI / 2;
    innerCageRing.position.x = -0.14;
    const motorHub = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.92, 22), fanMetal);
    motorHub.rotation.z = Math.PI / 2;
    motorHub.position.x = 0.32;
    this.fanHeadPivot.add(cageRing, innerCageRing, motorHub);

    // 4 glossy cyan spinning blades
    this.fanBladePivot = new THREE.Group();
    this.fanBladePivot.position.x = -0.05;
    const bladeMat = new THREE.MeshPhysicalMaterial({
      color: '#7CE8FF',
      roughness: 0.16,
      metalness: 0.15,
      clearcoat: 0.8,
    });
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.42, 0.52), bladeMat);
      const ang = (i / 4) * Math.PI * 2;
      blade.position.set(0, Math.cos(ang) * 0.74, Math.sin(ang) * 0.74);
      blade.rotation.x = ang;
      blade.rotation.y = 0.32;
      this.fanBladePivot.add(blade);
    }
    this.fanHeadPivot.add(this.fanBladePivot);

    // Visible rushing wind-stream ribbons sweeping across the full 21.6m expanded desk!
    this.windGroup = new THREE.Group();
    this.windGroup.position.set(-0.6, 0, 0);
    this.fanHeadPivot.add(this.windGroup);

    const streakGeo = new THREE.BoxGeometry(1.85, 0.085, 0.085);
    const streakMat = new THREE.MeshBasicMaterial({
      color: '#E8FBFF',
      transparent: true,
      opacity: 0.62,
    });
    for (let i = 0; i < 44; i++) {
      const s = new THREE.Mesh(streakGeo, streakMat);
      s.userData = {
        offset: Math.random() * 22.0,
        speed: 16 + Math.random() * 11,
        yOff: (Math.random() - 0.5) * 2.2 - 0.85,
        zSpread: (Math.random() - 0.5) * 0.42,
      };
      this.windGroup.add(s);
      this.windStreaks.push(s);
    }
    this.group.add(fanRoot);

    // 4. Rampaging Cylindrical Desktop Tomato Timer + Red Lane Warning!
    this.tomatoLaneMat = new THREE.MeshBasicMaterial({
      color: '#FF3B4E',
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
    });
    this.tomatoLaneMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.tomatoLaneMat);
    this.tomatoLaneMesh.rotation.x = -Math.PI / 2;
    this.tomatoLaneMesh.position.y = 0.03;
    this.tomatoLaneMesh.visible = false;
    this.group.add(this.tomatoLaneMesh);

    this.tomatoGroup = new THREE.Group();
    this.tomatoGroup.visible = false;
    const tomatoBodyMat = new THREE.MeshPhysicalMaterial({
      color: '#E83338',
      roughness: 0.18,
      metalness: 0.08,
      clearcoat: 0.88,
      clearcoatRoughness: 0.1,
    });
    const tomatoDialMat = new THREE.MeshStandardMaterial({ color: '#FFFDF5', roughness: 0.36 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#2FA84F', roughness: 0.45 });

    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(TOMATO_RADIUS, TOMATO_RADIUS, TOMATO_LENGTH, 34),
      tomatoBodyMat
    );
    cyl.castShadow = true;
    const dialBand = new THREE.Mesh(
      new THREE.CylinderGeometry(TOMATO_RADIUS + 0.02, TOMATO_RADIUS + 0.02, 0.26, 34),
      tomatoDialMat
    );
    const leafCap1 = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.25, 8), leafMat);
    leafCap1.position.y = TOMATO_LENGTH * 0.5 + 0.06;
    const leafCap2 = leafCap1.clone();
    leafCap2.rotation.x = Math.PI;
    leafCap2.position.y = -TOMATO_LENGTH * 0.5 - 0.06;
    this.tomatoGroup.add(cyl, dialBand, leafCap1, leafCap2);
    this.group.add(this.tomatoGroup);

    // 5. Giant Paper Shredder Abyss directly underneath the expanded desk!
    const shredGroup = new THREE.Group();
    shredGroup.position.set(0, OFFICE_SHREDDER_Y - 0.4, 0);
    const darkSteel = new THREE.MeshStandardMaterial({
      color: '#242830',
      roughness: 0.48,
      metalness: 0.62,
    });
    const bladeSteel = new THREE.MeshStandardMaterial({
      color: '#CBD5E1',
      roughness: 0.2,
      metalness: 0.88,
    });

    const housing = new THREE.Mesh(new THREE.BoxGeometry(W + 6, 1.4, D + 6), darkSteel);
    housing.position.y = -1.1;
    shredGroup.add(housing);

    this.shredderRollerL = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, W + 4, 22), bladeSteel);
    this.shredderRollerL.rotation.z = Math.PI / 2;
    this.shredderRollerL.position.set(0, -0.1, -1.35);
    this.shredderRollerR = this.shredderRollerL.clone();
    this.shredderRollerR.position.z = 1.35;
    shredGroup.add(this.shredderRollerL, this.shredderRollerR);

    // Fluttering shredded paper strips rising from the shredder mouth
    const stripGeo = new THREE.PlaneGeometry(0.18, 0.95);
    const stripMat = new THREE.MeshBasicMaterial({ color: '#F8FAFC', side: THREE.DoubleSide });
    for (let i = 0; i < 28; i++) {
      const st = new THREE.Mesh(stripGeo, stripMat);
      st.position.set((Math.random() - 0.5) * W, -0.3 + Math.random() * 1.4, (Math.random() - 0.5) * 4.5);
      st.userData = { baseY: st.position.y, phase: Math.random() * Math.PI * 2 };
      shredGroup.add(st);
      this.shredPaperStrips.push(st);
    }
    this.group.add(shredGroup);

    // 6. Miniature-Figurine Giant Cozy Office Room Diorama (24m ~ 42m from camera behind -Z & ±X, NEVER blocking +Z!)
    const roomDiorama = new THREE.Group();
    const wallMat = new THREE.MeshStandardMaterial({ color: '#EFE2CD', roughness: 0.92 });
    const trimWoodMat = new THREE.MeshStandardMaterial({ color: '#B07B4E', roughness: 0.72 });
    const shelfWoodMat = new THREE.MeshStandardMaterial({ color: '#99643C', roughness: 0.75 });
    const blindMat = new THREE.MeshStandardMaterial({ color: '#FAF3E6', roughness: 0.65 });

    // Soft sunlit back wall + warm wainscoting molding
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(120, 56), wallMat);
    backWall.position.set(0, 8, -25.5);
    const molding = new THREE.Mesh(new THREE.BoxGeometry(120, 0.9, 0.45), trimWoodMat);
    molding.position.set(0, -3.5, -25.2);
    roomDiorama.add(backWall, molding);

    // 6a. Left-Rear Giant Floor-to-Ceiling Venetian Blind Window + Angled Volumetric Warm Sunbeams!
    const winGroup = new THREE.Group();
    winGroup.position.set(-18.5, 1.5, -24.8);
    const windowGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(13.5, 18),
      new THREE.MeshBasicMaterial({ color: '#FFF7DF' })
    );
    const frameThick = 0.85;
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(15.2, frameThick, 0.75), trimWoodMat);
    frameTop.position.y = 9.0;
    const frameBot = frameTop.clone();
    frameBot.position.y = -9.0;
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(frameThick, 18, 0.75), trimWoodMat);
    frameL.position.x = -7.2;
    const frameR = frameL.clone();
    frameR.position.x = 7.2;
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.45, 18, 0.6), trimWoodMat);
    winGroup.add(windowGlow, frameTop, frameBot, frameL, frameR, mullionV);

    // Tilted horizontal Venetian blind slats across upper half of window
    const slatGeo = new THREE.BoxGeometry(13.6, 0.42, 0.22);
    for (let i = 0; i < 8; i++) {
      const slat = new THREE.Mesh(slatGeo, blindMat);
      slat.position.set(0, 8.2 - i * 0.92, 0.3);
      slat.rotation.x = 0.28;
      winGroup.add(slat);
    }
    roomDiorama.add(winGroup);

    // 3 Soft Slanting Afternoon Sunbeam Shaft Planes (AdditiveBlending, depthWrite: false)
    const sunbeamMat = new THREE.MeshBasicMaterial({
      map: getOfficeSunbeamTexture(),
      color: '#FFE5A8',
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beamOffsets: [number, number, number, number][] = [
      [-14.5, 0.5, -22.2, 6.2],
      [-9.5, -0.5, -20.5, 5.4],
      [-19.2, -1.2, -20.8, 5.0],
    ];
    for (const [bx, by, bz, bw] of beamOffsets) {
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(bw, 26), sunbeamMat);
      beam.position.set(bx, by, bz);
      beam.rotation.z = -0.46;
      beam.rotation.y = 0.18;
      roomDiorama.add(beam);
    }

    // 6b. Right-Rear Giant Wooden Bookcase / File Cabinet with Colorful Folders & Books
    const shelfGroup = new THREE.Group();
    shelfGroup.position.set(18.5, -1.5, -23.2);
    const shelfBack = new THREE.Mesh(new THREE.BoxGeometry(11.6, 19.5, 0.45), shelfWoodMat);
    shelfBack.position.z = -1.3;
    const shelfSideL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 19.5, 2.9), shelfWoodMat);
    shelfSideL.position.x = -5.5;
    const shelfSideR = shelfSideL.clone();
    shelfSideR.position.x = 5.5;
    shelfGroup.add(shelfBack, shelfSideL, shelfSideR);

    const folderColors = ['#FF6B6B', '#4ECDC4', '#FFD166', '#5C7AEA', '#F78C6B', '#A06CD5'];
    const folderMats = folderColors.map(
      (col) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 })
    );
    const plankGeo = new THREE.BoxGeometry(11.6, 0.55, 2.9);
    for (let row = 0; row < 5; row++) {
      const sy = -8.6 + row * 4.2;
      const plank = new THREE.Mesh(plankGeo, shelfWoodMat);
      plank.position.y = sy;
      shelfGroup.add(plank);
      if (row < 4) {
        for (let b = 0; b < 6; b++) {
          const bh = 2.0 + ((row * 3 + b) % 3) * 0.52;
          const bw = 1.05 + ((b + row) % 2) * 0.35;
          const binder = new THREE.Mesh(
            new THREE.BoxGeometry(bw, bh, 2.0),
            folderMats[(row * 5 + b) % folderMats.length]
          );
          binder.position.set(-4.1 + b * 1.62, sy + 0.28 + bh * 0.5, 0);
          if (b === 5 && row % 2 === 0) binder.rotation.z = 0.16;
          shelfGroup.add(binder);
        }
      }
    }
    roomDiorama.add(shelfGroup);

    // 6c. Giant Potted Monstera / Tropical Office Plant on Right Flank (x = 24, z = -15)
    const plantGroup = new THREE.Group();
    plantGroup.position.set(24.5, -7.8, -15.5);
    const potMat = new THREE.MeshStandardMaterial({ color: '#D67B52', roughness: 0.65 });
    const plantLeafMat = new THREE.MeshStandardMaterial({
      color: '#2F8F5B',
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    const plantLeafLightMat = new THREE.MeshStandardMaterial({
      color: '#46AC71',
      roughness: 0.52,
      side: THREE.DoubleSide,
    });
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.1, 4.4, 14), potMat);
    pot.position.y = 2.2;
    const potRim = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.3, 8, 16), potMat);
    potRim.rotation.x = Math.PI / 2;
    potRim.position.y = 4.35;
    plantGroup.add(pot, potRim);

    const leafGeo = new THREE.CircleGeometry(2.2, 8);
    leafGeo.scale(0.72, 1.32, 1);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3;
      const stemPivot = new THREE.Group();
      stemPivot.position.set(0, 4.1, 0);
      stemPivot.rotation.y = a;
      stemPivot.rotation.z = 0.28 + (i % 3) * 0.16;
      const h = 4.2 + (i % 3) * 1.6;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, h, 6), plantLeafMat);
      stem.position.y = h * 0.5;
      const blade = new THREE.Mesh(leafGeo, i % 2 === 0 ? plantLeafMat : plantLeafLightMat);
      blade.position.set(0, h + 1.3, 0.35);
      blade.rotation.x = 0.62;
      stemPivot.add(stem, blade);
      plantGroup.add(stemPivot);
    }
    roomDiorama.add(plantGroup);

    // 6d. Rear-Wall Round Office Clock Stuck Dramatically at 17:59 (framed visibly beside monitor!)
    const clockGroup = new THREE.Group();
    clockGroup.position.set(10.8, 4.2, -24.7);
    const clockBezel = new THREE.Mesh(
      new THREE.TorusGeometry(2.65, 0.24, 10, 32),
      new THREE.MeshStandardMaterial({ color: '#784824', roughness: 0.42, metalness: 0.22 })
    );
    const clockFace = new THREE.Mesh(
      new THREE.CircleGeometry(2.58, 32),
      new THREE.MeshStandardMaterial({ map: getOfficeClockTexture(), roughness: 0.48 })
    );
    this.clockSecondPivot = new THREE.Group();
    this.clockSecondPivot.position.z = 0.1;
    const secHand = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 2.05, 0.05),
      new THREE.MeshBasicMaterial({ color: '#E63946' })
    );
    secHand.position.y = 0.75;
    this.clockSecondPivot.add(secHand);
    clockGroup.add(clockFace, clockBezel, this.clockSecondPivot);
    roomDiorama.add(clockGroup);

    // Strictly guarantee zero shadow overhead on all distant room diorama meshes
    roomDiorama.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
      }
    });
    this.group.add(roomDiorama);
  }

  private ensureCoffee(snap: CoffeePuddleSnapshot): CoffeePuddleVisual {
    let vis = this.coffeeMap.get(snap.id);
    if (vis) return vis;

    const g = new THREE.Group();
    g.position.set(snap.x, 0.025, snap.z);

    const puddleMat = new THREE.MeshPhysicalMaterial({
      color: '#34180A',
      emissive: '#7A2A0A',
      emissiveIntensity: 0.3,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.94,
    });
    const puddleMesh = new THREE.Mesh(new THREE.CircleGeometry(snap.radius, 34), puddleMat);
    puddleMesh.rotation.x = -Math.PI / 2;
    g.add(puddleMesh);

    const ringMat = new THREE.MeshBasicMaterial({
      color: '#FF7B29',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(snap.radius * 0.86, snap.radius * 1.04, 34),
      ringMat
    );
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.01;
    g.add(ringMesh);

    const steamMat = new THREE.MeshBasicMaterial({
      color: '#FFF7EB',
      transparent: true,
      opacity: 0.5,
    });
    const steamGeo = new THREE.SphereGeometry(0.16, 12, 10);
    const steamPuffs: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) {
      const puff = new THREE.Mesh(steamGeo, steamMat);
      puff.userData = {
        angle: (i / 5) * Math.PI * 2,
        r: 0.25 + (i % 3) * 0.28,
        phase: i * 1.3,
      };
      g.add(puff);
      steamPuffs.push(puff);
    }

    this.group.add(g);
    vis = { group: g, puddleMesh, ringMesh, puddleMat, ringMat, steamMat, steamGeo, steamPuffs };
    this.coffeeMap.set(snap.id, vis);
    return vis;
  }

  private disposeCoffee(vis: CoffeePuddleVisual): void {
    this.group.remove(vis.group);
    vis.puddleMesh.geometry.dispose();
    vis.ringMesh.geometry.dispose();
    vis.steamGeo.dispose();
    vis.puddleMat.dispose();
    vis.ringMat.dispose();
    vis.steamMat.dispose();
  }

  update(state: MapDynamicSnapshot['officeDesk'] | undefined, time: number, dt: number): void {
    // Always rotate shredder rollers menacingly & tick the 17:59 wall clock second hand!
    this.shredderRollerL.rotation.x = time * 4.5;
    this.shredderRollerR.rotation.x = -time * 4.5;
    // Second hand ticks right near the 58-59s mark, teasing clock-out time!
    this.clockSecondPivot.rotation.z = 0.14 + Math.sin(time * 2.0) * 0.06;
    for (const st of this.shredPaperStrips) {
      st.position.y = st.userData.baseY + Math.sin(time * 3.5 + st.userData.phase) * 0.35;
      st.rotation.y = time * 2.1 + st.userData.phase;
    }

    if (!state) return;

    // 1. Update USB Oscillating Fan & Wind Particles across full 21.6m desk!
    const fan = state.fan;
    this.fanHeadPivot.rotation.y = -fan.oscAngle;
    this.fanBladePivot.rotation.x = fan.bladeSpin;
    if (fan.state === 'blowing') {
      this.fanLedMat.color.set('#FF3B4E');
      this.windGroup.visible = true;
      for (let i = 0; i < this.windStreaks.length; i++) {
        const s = this.windStreaks[i];
        if (this.lowQuality && i % 2 === 1) {
          s.visible = false;
          continue;
        }
        s.visible = true;
        s.userData.offset = (s.userData.offset + s.userData.speed * dt) % 22.5;
        const dist = s.userData.offset;
        s.position.set(-dist, s.userData.yOff, s.userData.zSpread * (2.0 + dist * 0.65));
        s.scale.x = 0.8 + fan.strength * 0.9;
      }
    } else if (fan.state === 'windup') {
      this.fanLedMat.color.set('#FFB703');
      this.windGroup.visible = false;
    } else {
      this.fanLedMat.color.set('#2EC4B6');
      this.windGroup.visible = false;
    }

    // 2. Update Hot Americano Coffee Spills
    const seenCoffee = new Set<string>();
    for (const p of state.coffeePuddles) {
      seenCoffee.add(p.id);
      const vis = this.ensureCoffee(p);
      if (p.state === 'warning') {
        vis.puddleMesh.visible = false;
        vis.ringMesh.visible = true;
        const pulse = 0.75 + 0.25 * Math.sin(time * 20);
        vis.ringMesh.scale.setScalar(0.4 + p.progress * 0.6);
        vis.ringMat.opacity = 0.85 * pulse;
        for (const sf of vis.steamPuffs) sf.visible = false;
      } else if (p.state === 'active') {
        vis.puddleMesh.visible = true;
        vis.ringMesh.visible = true;
        vis.puddleMesh.scale.setScalar(1.0);
        vis.ringMesh.scale.setScalar(1.0 + Math.sin(time * 7) * 0.04);
        vis.puddleMat.opacity = 0.94;
        vis.ringMat.opacity = 0.55;
        for (let i = 0; i < vis.steamPuffs.length; i++) {
          const sf = vis.steamPuffs[i];
          if (this.lowQuality && i % 2 === 1) {
            sf.visible = false;
            continue;
          }
          sf.visible = true;
          const h = (time * 1.1 + sf.userData.phase) % 1.4;
          sf.position.set(
            Math.cos(sf.userData.angle + time * 0.6) * sf.userData.r,
            0.15 + h,
            Math.sin(sf.userData.angle + time * 0.6) * sf.userData.r
          );
          const sc = (1 - h / 1.4) * 1.1;
          sf.scale.setScalar(Math.max(0.05, sc));
        }
      } else {
        const fade = Math.max(0.01, 1 - p.progress);
        vis.puddleMesh.visible = true;
        vis.puddleMesh.scale.setScalar(fade);
        vis.puddleMat.opacity = fade * 0.85;
        vis.ringMesh.visible = false;
        for (const sf of vis.steamPuffs) sf.visible = false;
      }
    }
    for (const [id, vis] of this.coffeeMap.entries()) {
      if (!seenCoffee.has(id)) {
        this.disposeCoffee(vis);
        this.coffeeMap.delete(id);
      }
    }

    // 3. Update Rampaging Cylindrical Tomato Timer + Warning Lane
    const tom = state.tomato;
    if (tom.warning || tom.active) {
      this.tomatoGroup.visible = true;
      const shake = tom.warning ? Math.sin(time * 55) * 0.12 : 0;
      this.tomatoGroup.position.set(tom.p[0] + shake, tom.p[1], tom.p[2]);
      this.tomatoGroup.quaternion.set(tom.q[0], tom.q[1], tom.q[2], tom.q[3]);

      this.tomatoLaneMesh.visible = true;
      const pulse = 0.5 + 0.5 * Math.sin(time * 18);
      this.tomatoLaneMat.opacity = tom.warning ? 0.22 + 0.34 * pulse : 0.16;
      if (Math.abs(tom.dirX) > 0.5) {
        this.tomatoLaneMesh.scale.set(OFFICE_DESK_HALF_X * 2, TOMATO_LENGTH, 1);
        this.tomatoLaneMesh.position.set(0, 0.03, tom.laneZ);
      } else {
        this.tomatoLaneMesh.scale.set(TOMATO_LENGTH, OFFICE_DESK_HALF_Z * 2, 1);
        this.tomatoLaneMesh.position.set(tom.laneX, 0.03, 0);
      }
    } else {
      this.tomatoGroup.visible = false;
      this.tomatoLaneMesh.visible = false;
    }
  }
}
