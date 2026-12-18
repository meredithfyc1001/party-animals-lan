import * as THREE from 'three';
import { ICE_FLOE_THICKNESS, ICE_WATER_Y } from '@shared/constants';
import type { IceFloeSnapshot, MapDynamicSnapshot } from '@shared/protocol';

interface FloeMeshRecord {
  group: THREE.Group;
  topMat: THREE.MeshStandardMaterial;
  sideMat: THREE.MeshStandardMaterial;
  bottomMat: THREE.MeshStandardMaterial;
  crackBorderMat: THREE.MeshBasicMaterial;
  hx: number;
  hz: number;
}

function createIceTopTexture(seed: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size * 0.5, size * 0.5, 24, size * 0.5, size * 0.5, size * 0.72);
  grad.addColorStop(0, '#F3FDFF');
  grad.addColorStop(0.58, '#CBEFFF');
  grad.addColorStop(1, '#98D9F7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle crystalline specular facets
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  for (let i = 0; i < 12; i++) {
    const a = ((i * 53 + seed * 31) % 360) * (Math.PI / 180);
    const x = 60 + ((i * 97 + seed * 41) % (size - 120));
    const y = 60 + ((i * 131 + seed * 73) % (size - 120));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * 75, y + Math.sin(a) * 75);
    ctx.lineTo(x + Math.cos(a + 1.1) * 55, y + Math.sin(a + 1.1) * 55);
    ctx.closePath();
    ctx.fill();
  }

  // Crisp frosty border highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, size - 14, size - 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class BrokenIceVisuals {
  public readonly group = new THREE.Group();
  private floeMeshes = new Map<string, FloeMeshRecord>();
  private oceanMesh: THREE.Mesh;
  private oceanMat: THREE.MeshStandardMaterial;
  private snowPoints: THREE.Points;
  private snowPositions: Float32Array;
  private icebergs: THREE.Group[] = [];
  private sharedTextures: THREE.CanvasTexture[] = [];

  constructor() {
    this.group.visible = false;

    for (let i = 0; i < 5; i++) {
      this.sharedTextures.push(createIceTopTexture(i + 1));
    }

    // 1. Arctic Freezing Ocean surface right at ICE_WATER_Y (-0.65)!
    const oceanGeo = new THREE.PlaneGeometry(180, 180, 28, 28);
    this.oceanMat = new THREE.MeshStandardMaterial({
      color: '#1979B2',
      emissive: '#0B3F66',
      emissiveIntensity: 0.32,
      roughness: 0.22,
      metalness: 0.14,
      transparent: true,
      opacity: 0.9,
    });
    this.oceanMesh = new THREE.Mesh(oceanGeo, this.oceanMat);
    this.oceanMesh.rotation.x = -Math.PI / 2;
    this.oceanMesh.position.y = ICE_WATER_Y;
    this.oceanMesh.receiveShadow = true;
    this.group.add(this.oceanMesh);

    // Deeper sea floor plane so water has rich turquoise-to-navy depth
    const deepFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 200),
      new THREE.MeshBasicMaterial({ color: '#0B2F4D' })
    );
    deepFloor.rotation.x = -Math.PI / 2;
    deepFloor.position.y = -6.5;
    this.group.add(deepFloor);

    // 2. Scenic distant polar icebergs circling the arena!
    const bergMat = new THREE.MeshStandardMaterial({
      color: '#DDF6FF',
      roughness: 0.45,
      flatShading: true,
    });
    const bergBaseMat = new THREE.MeshStandardMaterial({
      color: '#73C2E6',
      roughness: 0.6,
      flatShading: true,
    });
    const bergSpots: [number, number, number, number][] = [
      [-19, -1.2, -16, 2.2],
      [21, -1.0, -14, 2.6],
      [-23, -1.1, 10, 1.9],
      [22, -1.3, 12, 2.3],
      [0, -1.4, -24, 3.1],
      [-11, -1.2, 22, 1.7],
      [13, -1.2, 21, 1.8],
    ];
    for (const [bx, by, bz, sc] of bergSpots) {
      const bg = new THREE.Group();
      bg.position.set(bx, by, bz);
      bg.scale.setScalar(sc);
      const peak = new THREE.Mesh(new THREE.ConeGeometry(2.2, 3.8, 6), bergMat);
      peak.position.y = 1.6;
      const sub = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 1.6, 1.4, 6), bergBaseMat);
      sub.position.y = -0.2;
      bg.add(peak, sub);
      bg.userData = { baseY: by, phase: Math.random() * Math.PI * 2 };
      this.group.add(bg);
      this.icebergs.push(bg);
    }

    // 3. Drifting Arctic Snowflakes!
    const snowCount = 160;
    this.snowPositions = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      this.snowPositions[i * 3] = (Math.random() - 0.5) * 32;
      this.snowPositions[i * 3 + 1] = Math.random() * 14;
      this.snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 32;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(this.snowPositions, 3));
    const snowMat = new THREE.PointsMaterial({
      color: '#FFFFFF',
      size: 0.16,
      transparent: true,
      opacity: 0.78,
    });
    this.snowPoints = new THREE.Points(snowGeo, snowMat);
    this.group.add(this.snowPoints);
  }

  private disposeFloe(rec: FloeMeshRecord): void {
    this.group.remove(rec.group);
    rec.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
      }
    });
    rec.topMat.dispose();
    rec.sideMat.dispose();
    rec.bottomMat.dispose();
    rec.crackBorderMat.dispose();
  }

  private ensureFloe(snap: IceFloeSnapshot, idx: number): FloeMeshRecord {
    let rec = this.floeMeshes.get(snap.id);
    if (rec && Math.abs(rec.hx - snap.hx) < 0.01 && Math.abs(rec.hz - snap.hz) < 0.01) {
      return rec;
    }
    if (rec) {
      this.disposeFloe(rec);
    }

    const g = new THREE.Group();
    const w = snap.hx * 2;
    const d = snap.hz * 2;

    const topMat = new THREE.MeshStandardMaterial({
      map: this.sharedTextures[idx % this.sharedTextures.length],
      roughness: 0.14,
      metalness: 0.08,
      emissive: '#000000',
      emissiveIntensity: 0,
    });
    const sideMat = new THREE.MeshStandardMaterial({
      color: '#73C9EE',
      roughness: 0.3,
      metalness: 0.06,
      emissive: '#000000',
      emissiveIntensity: 0,
    });
    const bottomMat = new THREE.MeshStandardMaterial({
      color: '#3D92BD',
      roughness: 0.55,
    });

    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(w, ICE_FLOE_THICKNESS, d),
      [sideMat, sideMat, topMat, bottomMat, sideMat, sideMat]
    );
    slab.receiveShadow = true;
    slab.castShadow = true;
    g.add(slab);

    // Tapered underwater ice keel for cute authentic floating iceberg silhouette
    const keel = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.82, 0.9, d * 0.82),
      bottomMat
    );
    keel.position.y = -ICE_FLOE_THICKNESS * 0.5 - 0.4;
    g.add(keel);

    // Glowing fracture crack rim highlight (lights up at 25s warning & red-flashes before sinking!)
    const crackBorderMat = new THREE.MeshBasicMaterial({
      color: '#70F3FF',
      transparent: true,
      opacity: 0,
    });
    const rimT = 0.09;
    const rimY = ICE_FLOE_THICKNESS * 0.5 + 0.02;
    const edges: [number, number, number, number, number][] = [
      [0, d / 2 - rimT * 0.5, w, rimT, rimT],
      [0, -d / 2 + rimT * 0.5, w, rimT, rimT],
      [w / 2 - rimT * 0.5, 0, rimT, rimT, d],
      [-w / 2 + rimT * 0.5, 0, rimT, rimT, d],
    ];
    for (const [ex, ez, bw, bh, bd] of edges) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), crackBorderMat);
      m.position.set(ex, rimY, ez);
      g.add(m);
    }

    this.group.add(g);
    rec = { group: g, topMat, sideMat, bottomMat, crackBorderMat, hx: snap.hx, hz: snap.hz };
    this.floeMeshes.set(snap.id, rec);
    return rec;
  }

  update(state: MapDynamicSnapshot['brokenIce'] | undefined, time: number, dt: number): void {
    // Animate ocean wave bobbing & distant icebergs
    this.oceanMesh.position.y = ICE_WATER_Y + Math.sin(time * 2.0) * 0.045;
    for (const bg of this.icebergs) {
      bg.position.y = bg.userData.baseY + Math.sin(time * 0.9 + bg.userData.phase) * 0.16;
    }

    // Drift snow downward
    const posAttr = this.snowPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < this.snowPositions.length; i += 3) {
      this.snowPositions[i] += Math.sin(time * 0.7 + i) * 0.35 * dt;
      this.snowPositions[i + 1] -= 1.35 * dt;
      if (this.snowPositions[i + 1] < -1.0) {
        this.snowPositions[i + 1] = 13.5;
      }
    }
    posAttr.needsUpdate = true;

    if (!state) return;

    const seen = new Set<string>();
    state.floes.forEach((f, idx) => {
      seen.add(f.id);
      const rec = this.ensureFloe(f, idx);
      rec.group.visible = f.state !== 'sunk';
      if (!rec.group.visible) return;

      rec.group.position.set(f.p[0], f.p[1], f.p[2]);
      rec.group.quaternion.set(f.q[0], f.q[1], f.q[2], f.q[3]);

      if (f.state === 'cracking') {
        const pulse = 0.55 + 0.45 * Math.sin(time * 18);
        rec.crackBorderMat.color.set('#7BF7FF');
        rec.crackBorderMat.opacity = f.crack * 0.92 * pulse;
        rec.topMat.emissive.set('#22B8E6');
        rec.topMat.emissiveIntensity = f.crack * 0.18 * pulse;
      } else if (f.state === 'warning' || f.state === 'sinking') {
        const pulse = 0.5 + 0.5 * Math.sin(time * 22);
        rec.crackBorderMat.color.set('#FF4B5C');
        rec.crackBorderMat.opacity = 0.45 + 0.55 * pulse;
        rec.topMat.emissive.set('#FF4B5C');
        rec.topMat.emissiveIntensity = 0.15 + 0.28 * pulse;
        rec.sideMat.emissive.set('#FF334B');
        rec.sideMat.emissiveIntensity = 0.12 + 0.2 * pulse;
      } else {
        rec.crackBorderMat.opacity = f.state === 'floating' ? 0.25 : 0;
        rec.crackBorderMat.color.set('#C5F5FF');
        rec.topMat.emissiveIntensity = 0;
        rec.sideMat.emissiveIntensity = 0;
      }
    });

    for (const [id, rec] of this.floeMeshes.entries()) {
      if (!seen.has(id)) {
        this.disposeFloe(rec);
        this.floeMeshes.delete(id);
      }
    }
  }
}
