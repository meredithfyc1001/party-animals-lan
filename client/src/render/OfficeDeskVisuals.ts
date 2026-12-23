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
    // Always rotate shredder rollers menacingly!
    this.shredderRollerL.rotation.x = time * 4.5;
    this.shredderRollerR.rotation.x = -time * 4.5;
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
