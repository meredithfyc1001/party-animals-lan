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
  puddleMat: THREE.MeshStandardMaterial;
  ringMat: THREE.MeshBasicMaterial;
  steamMat: THREE.MeshBasicMaterial;
  steamGeo: THREE.SphereGeometry;
  steamPuffs: THREE.Mesh[];
}

function createDeskSurfaceTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Warm Oak Desktop
  ctx.fillStyle = '#C9935B';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 28) {
    ctx.fillStyle = y % 56 === 0 ? 'rgba(128, 72, 28, 0.11)' : 'rgba(255, 236, 200, 0.08)';
    ctx.fillRect(0, y, size, 28);
  }

  // Giant Mint-Teal Office Cutting Mat / Mousepad in center
  const padX = 148;
  const padY = 176;
  const padW = size - 296;
  const padH = size - 352;
  ctx.fillStyle = '#257666';
  ctx.fillRect(padX, padY, padW, padH);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 3;
  for (let gx = padX + 44; gx < padX + padW; gx += 44) {
    ctx.beginPath();
    ctx.moveTo(gx, padY);
    ctx.lineTo(gx, padY + padH);
    ctx.stroke();
  }
  for (let gy = padY + 44; gy < padY + padH; gy += 44) {
    ctx.beginPath();
    ctx.moveTo(padX, gy);
    ctx.lineTo(padX + padW, gy);
    ctx.stroke();
  }
  ctx.strokeStyle = '#E8FFF7';
  ctx.lineWidth = 8;
  ctx.strokeRect(padX + 10, padY + 10, padW - 20, padH - 20);

  // Cute sticky notes on the desk!
  const notes: [number, number, string, string][] = [
    [52, 720, '#FFE46B', '摸鱼KPI'],
    [size - 165, 730, '#FF9FB2', '周报?明天!'],
  ];
  for (const [nx, ny, col, txt] of notes) {
    ctx.fillStyle = col;
    ctx.fillRect(nx, ny, 114, 114);
    ctx.fillStyle = '#4B3A2C';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(txt, nx + 12, ny + 62);
  }

  // Dark walnut desk edge trim
  ctx.strokeStyle = '#6E4526';
  ctx.lineWidth = 32;
  ctx.strokeRect(16, 16, size - 32, size - 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createMonitorScreenTexture(): THREE.CanvasTexture {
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
  ctx.font = '900 32px sans-serif';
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
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('今日带薪拉屎：38 分钟', 44, 155);
  ctx.fillText('茶水间八卦：+999%', 44, 220);
  ctx.fillText('冰美式消耗：4 杯 ☕', 44, 285);
  ctx.fillStyle = '#E11D48';
  ctx.font = '900 34px sans-serif';
  ctx.fillText('⚠️ 警告：桌下碎纸机运行中!', 44, 385);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Miniature-Figurine Perspective 《狂暴办公桌》(Office Desk Royale) 3D Scene:
 * - Giant 16m x 13m wooden desk, dual monitor, oversized coffee mug, pencil cup, desk lamp
 * - Right-side Giant USB Oscillating Fan + visible rushing wind-stream ribbons
 * - Dynamic steaming Hot Americano Coffee spills
 * - Periodic rolling red Cylindrical Desktop Tomato Timer + lane warning stripe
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

  constructor() {
    this.group.visible = false;
    const W = OFFICE_DESK_HALF_X * 2;
    const D = OFFICE_DESK_HALF_Z * 2;

    // 1. Giant Wooden Desk Surface
    const deskTex = createDeskSurfaceTexture();
    const topMat = new THREE.MeshStandardMaterial({ map: deskTex, roughness: 0.56 });
    const woodSideMat = new THREE.MeshStandardMaterial({ color: '#8A5631', roughness: 0.72 });
    const deskMesh = new THREE.Mesh(
      new THREE.BoxGeometry(W, OFFICE_DESK_THICKNESS, D),
      [woodSideMat, woodSideMat, topMat, woodSideMat, woodSideMat, woodSideMat]
    );
    deskMesh.position.set(0, -OFFICE_DESK_THICKNESS * 0.5, 0);
    deskMesh.receiveShadow = true;
    deskMesh.castShadow = true;
    this.group.add(deskMesh);

    // Grab-able rounded wooden edge lip along all 4 sides
    const edgeMat = new THREE.MeshStandardMaterial({ color: '#E3B47A', roughness: 0.48 });
    const r = 0.13;
    const hBar = new THREE.CylinderGeometry(r, r, W, 12);
    const vBar = new THREE.CylinderGeometry(r, r, D, 12);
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

    // 2. Oversized Background Office Props (Miniature Figurine Scale!)
    // 2a. Giant Ultrawide Monitor behind -Z desk edge
    const monitorGroup = new THREE.Group();
    monitorGroup.position.set(0, 0, -OFFICE_DESK_HALF_Z - 1.25);
    const bezelMat = new THREE.MeshStandardMaterial({ color: '#262B36', roughness: 0.42, metalness: 0.25 });
    const standNeck = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.6, 0.55), bezelMat);
    standNeck.position.set(0, 1.8, -0.35);
    const standBase = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.26, 2.2), bezelMat);
    standBase.position.set(0, 0.13, 0.05);
    const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(12.2, 6.2, 0.45), bezelMat);
    screenFrame.position.set(0, 5.2, 0);
    const screenMat = new THREE.MeshBasicMaterial({ map: createMonitorScreenTexture() });
    const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 5.6), screenMat);
    screenPlane.position.set(0, 5.2, 0.24);
    monitorGroup.add(standNeck, standBase, screenFrame, screenPlane);
    this.group.add(monitorGroup);

    // 2b. Giant Ceramic Coffee Mug Bumper at back-left (matches server collider!)
    const mugGroup = new THREE.Group();
    mugGroup.position.set(-OFFICE_DESK_HALF_X + 1.15, 0, -OFFICE_DESK_HALF_Z + 1.15);
    const mugMat = new THREE.MeshStandardMaterial({ color: '#FFF6E8', roughness: 0.3 });
    const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.72, 1.72, 22), mugMat);
    mugBody.position.y = 0.86;
    mugBody.castShadow = true;
    const mugCoffee = new THREE.Mesh(
      new THREE.CircleGeometry(0.7, 20),
      new THREE.MeshStandardMaterial({ color: '#3B2010', roughness: 0.18 })
    );
    mugCoffee.rotation.x = -Math.PI / 2;
    mugCoffee.position.y = 1.66;
    const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.11, 10, 20, Math.PI), mugMat);
    mugHandle.rotation.z = Math.PI / 2;
    mugHandle.position.set(-0.78, 0.9, 0);
    mugGroup.add(mugBody, mugCoffee, mugHandle);
    this.group.add(mugGroup);

    // 2c. Giant Pen Holder Bumper at back-right (matches server collider!)
    const penGroup = new THREE.Group();
    penGroup.position.set(OFFICE_DESK_HALF_X - 1.25, 0, -OFFICE_DESK_HALF_Z + 1.1);
    const cupMat = new THREE.MeshStandardMaterial({ color: '#47A8BD', roughness: 0.45 });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.58, 1.5, 20), cupMat);
    cup.position.y = 0.75;
    cup.castShadow = true;
    penGroup.add(cup);
    const pencilColors = ['#FFD166', '#FF5964', '#8AC926'];
    pencilColors.forEach((col, idx) => {
      const p = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 2.4, 8),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 })
      );
      p.position.set((idx - 1) * 0.24, 1.55, (idx % 2) * 0.18 - 0.08);
      p.rotation.z = (idx - 1) * 0.22;
      penGroup.add(p);
    });
    this.group.add(penGroup);

    // 3. Right-Side Giant USB Oscillating Fan!
    const fanRoot = new THREE.Group();
    fanRoot.position.set(OFFICE_DESK_HALF_X + 0.95, 0, 0);
    const fanMetal = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.35, metalness: 0.35 });
    const fanAccent = new THREE.MeshStandardMaterial({ color: '#35A7FF', roughness: 0.38 });
    const fanBase = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.42, 24), fanAccent);
    fanBase.position.y = 0.21;
    const fanPost = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 2.0, 14), fanMetal);
    fanPost.position.y = 1.25;
    this.fanLedMat = new THREE.MeshBasicMaterial({ color: '#2EC4B6' });
    const fanLed = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), this.fanLedMat);
    fanLed.position.set(-1.12, 0.32, 0);
    fanRoot.add(fanBase, fanPost, fanLed);

    this.fanHeadPivot = new THREE.Group();
    this.fanHeadPivot.position.set(0, 2.35, 0);
    fanRoot.add(this.fanHeadPivot);

    // Outer guard ring facing -X (toward the desk!)
    const cageRing = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.12, 12, 28), fanAccent);
    cageRing.rotation.y = Math.PI / 2;
    const motorHub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.9, 16), fanMetal);
    motorHub.rotation.z = Math.PI / 2;
    motorHub.position.x = 0.32;
    this.fanHeadPivot.add(cageRing, motorHub);

    // 4 spinning blades
    this.fanBladePivot = new THREE.Group();
    this.fanBladePivot.position.x = -0.05;
    const bladeMat = new THREE.MeshStandardMaterial({ color: '#7CE8FF', roughness: 0.25, metalness: 0.1 });
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.35, 0.48), bladeMat);
      const ang = (i / 4) * Math.PI * 2;
      blade.position.set(0, Math.cos(ang) * 0.72, Math.sin(ang) * 0.72);
      blade.rotation.x = ang;
      blade.rotation.y = 0.32;
      this.fanBladePivot.add(blade);
    }
    this.fanHeadPivot.add(this.fanBladePivot);

    // Visible rushing wind-stream ribbons inside fan cone!
    this.windGroup = new THREE.Group();
    this.windGroup.position.set(-0.6, 0, 0);
    this.fanHeadPivot.add(this.windGroup);

    const streakGeo = new THREE.BoxGeometry(1.6, 0.08, 0.08);
    const streakMat = new THREE.MeshBasicMaterial({
      color: '#E8FBFF',
      transparent: true,
      opacity: 0.62,
    });
    for (let i = 0; i < 32; i++) {
      const s = new THREE.Mesh(streakGeo, streakMat);
      s.userData = {
        offset: Math.random() * 15.5,
        speed: 14 + Math.random() * 10,
        yOff: (Math.random() - 0.5) * 2.1 - 0.85,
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
    const tomatoBodyMat = new THREE.MeshStandardMaterial({ color: '#E83338', roughness: 0.28, metalness: 0.1 });
    const tomatoDialMat = new THREE.MeshStandardMaterial({ color: '#FFFDF5', roughness: 0.4 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#2FA84F', roughness: 0.5 });

    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(TOMATO_RADIUS, TOMATO_RADIUS, TOMATO_LENGTH, 26),
      tomatoBodyMat
    );
    cyl.castShadow = true;
    const dialBand = new THREE.Mesh(
      new THREE.CylinderGeometry(TOMATO_RADIUS + 0.02, TOMATO_RADIUS + 0.02, 0.26, 26),
      tomatoDialMat
    );
    const leafCap1 = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.25, 6), leafMat);
    leafCap1.position.y = TOMATO_LENGTH * 0.5 + 0.06;
    const leafCap2 = leafCap1.clone();
    leafCap2.rotation.x = Math.PI;
    leafCap2.position.y = -TOMATO_LENGTH * 0.5 - 0.06;
    this.tomatoGroup.add(cyl, dialBand, leafCap1, leafCap2);
    this.group.add(this.tomatoGroup);

    // 5. Giant Paper Shredder Abyss directly underneath the desk!
    const shredGroup = new THREE.Group();
    shredGroup.position.set(0, OFFICE_SHREDDER_Y - 0.4, 0);
    const darkSteel = new THREE.MeshStandardMaterial({ color: '#272B33', roughness: 0.55, metalness: 0.55 });
    const bladeSteel = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.25, metalness: 0.8 });

    const housing = new THREE.Mesh(new THREE.BoxGeometry(W + 6, 1.4, D + 6), darkSteel);
    housing.position.y = -1.1;
    shredGroup.add(housing);

    this.shredderRollerL = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, W + 4, 16), bladeSteel);
    this.shredderRollerL.rotation.z = Math.PI / 2;
    this.shredderRollerL.position.set(0, -0.1, -1.35);
    this.shredderRollerR = this.shredderRollerL.clone();
    this.shredderRollerR.position.z = 1.35;
    shredGroup.add(this.shredderRollerL, this.shredderRollerR);

    // Fluttering shredded paper strips rising from the shredder mouth
    const stripGeo = new THREE.PlaneGeometry(0.18, 0.95);
    const stripMat = new THREE.MeshBasicMaterial({ color: '#F8FAFC', side: THREE.DoubleSide });
    for (let i = 0; i < 22; i++) {
      const st = new THREE.Mesh(stripGeo, stripMat);
      st.position.set((Math.random() - 0.5) * W, -0.3 + Math.random() * 1.4, (Math.random() - 0.5) * 4);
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

    const puddleMat = new THREE.MeshStandardMaterial({
      color: '#3A1D0D',
      emissive: '#7A2A0A',
      emissiveIntensity: 0.35,
      roughness: 0.14,
      metalness: 0.12,
      transparent: true,
      opacity: 0.92,
    });
    const puddleMesh = new THREE.Mesh(new THREE.CircleGeometry(snap.radius, 28), puddleMat);
    puddleMesh.rotation.x = -Math.PI / 2;
    g.add(puddleMesh);

    const ringMat = new THREE.MeshBasicMaterial({
      color: '#FF7B29',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(snap.radius * 0.86, snap.radius * 1.04, 28),
      ringMat
    );
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.01;
    g.add(ringMesh);

    // Rising cartoon hot steam puffs (shared geometry & material per puddle for clean disposal)
    const steamMat = new THREE.MeshBasicMaterial({
      color: '#FFF7EB',
      transparent: true,
      opacity: 0.5,
    });
    const steamGeo = new THREE.SphereGeometry(0.16, 10, 8);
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

    // 1. Update USB Oscillating Fan & Wind Particles
    const fan = state.fan;
    this.fanHeadPivot.rotation.y = -fan.oscAngle;
    this.fanBladePivot.rotation.x = fan.bladeSpin;
    if (fan.state === 'blowing') {
      this.fanLedMat.color.set('#FF3B4E');
      this.windGroup.visible = true;
      for (const s of this.windStreaks) {
        s.userData.offset = (s.userData.offset + s.userData.speed * dt) % 16.0;
        const dist = s.userData.offset;
        s.position.set(-dist, s.userData.yOff, s.userData.zSpread * (1.8 + dist * 0.65));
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
        for (const sf of vis.steamPuffs) {
          sf.visible = true;
          const h = ((time * 1.1 + sf.userData.phase) % 1.4);
          sf.position.set(
            Math.cos(sf.userData.angle + time * 0.6) * sf.userData.r,
            0.15 + h,
            Math.sin(sf.userData.angle + time * 0.6) * sf.userData.r
          );
          const sc = (1 - h / 1.4) * 1.1;
          sf.scale.setScalar(Math.max(0.05, sc));
        }
      } else {
        // fading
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
