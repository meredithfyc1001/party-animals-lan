import * as THREE from 'three';
import { ICE_FLOE_THICKNESS, ICE_WATER_Y } from '@shared/constants';
import type { IceFloeSnapshot, MapDynamicSnapshot } from '@shared/protocol';

interface FloeMeshRecord {
  group: THREE.Group;
  topMat: THREE.MeshPhysicalMaterial;
  sideMat: THREE.MeshPhysicalMaterial;
  bottomMat: THREE.MeshStandardMaterial;
  crackBorderMat: THREE.MeshBasicMaterial;
  foamMat: THREE.MeshBasicMaterial;
  foamMesh: THREE.Mesh;
  hx: number;
  hz: number;
}

/** Deterministic PRNG for repeatable 2K glacial surface details */
function makeRng(seed: number): () => number {
  let s = (seed * 1664525 + 1013904223) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates paired 2048x2048 Glacial Ice Albedo + 1024x1024 Micro-Fracture Bump Map:
 * - Multi-layered ice crystal fractures & deep turquoise subsurface veins
 * - Trapped frozen air bubbles & sparkling crystalline facets
 * - Frosted snowdrift bevel edges
 */
function createIceTextures(
  seed: number,
  maxAnisotropy: number
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  // Logical 2048 layout rasterized at lightweight 1024x1024 (bump 512x512)
  const size = 2048;
  const rng = makeRng(seed * 97 + 13);

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  const bumpSize = 1024;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.scale(0.5, 0.5);
  const bScale = bumpSize / size;

  // Base glacial radial gradient
  const grad = ctx.createRadialGradient(
    size * 0.48,
    size * 0.46,
    size * 0.04,
    size * 0.5,
    size * 0.5,
    size * 0.76
  );
  grad.addColorStop(0, '#F6FEFF');
  grad.addColorStop(0.45, '#D7F4FF');
  grad.addColorStop(0.8, '#ADE5FA');
  grad.addColorStop(1, '#82CFEF');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, bumpSize, bumpSize);

  // Subsurface deep ice cloud patches (translucent depth feel)
  for (let i = 0; i < 36; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 90 + rng() * 240;
    const g2 = ctx.createRadialGradient(x, y, 8, x, y, r);
    const tint = rng() > 0.45 ? 'rgba(92, 195, 236, 0.22)' : 'rgba(255, 255, 255, 0.34)';
    g2.addColorStop(0, tint);
    g2.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crystalline specular facets
  for (let i = 0; i < 42; i++) {
    const x = 80 + rng() * (size - 160);
    const y = 80 + rng() * (size - 160);
    const a = rng() * Math.PI * 2;
    const r1 = 60 + rng() * 170;
    const r2 = 50 + rng() * 140;
    ctx.fillStyle =
      rng() > 0.5 ? 'rgba(255, 255, 255, 0.26)' : 'rgba(170, 232, 255, 0.22)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
    ctx.lineTo(x + Math.cos(a + 0.9 + rng() * 0.6) * r2, y + Math.sin(a + 0.9 + rng() * 0.6) * r2);
    ctx.closePath();
    ctx.fill();

    bCtx.fillStyle = rng() > 0.5 ? 'rgba(175, 175, 175, 0.22)' : 'rgba(115, 115, 115, 0.22)';
    bCtx.beginPath();
    bCtx.moveTo(x * bScale, y * bScale);
    bCtx.lineTo((x + Math.cos(a) * r1) * bScale, (y + Math.sin(a) * r1) * bScale);
    bCtx.lineTo(
      (x + Math.cos(a + 1.1) * r2) * bScale,
      (y + Math.sin(a + 1.1) * r2) * bScale
    );
    bCtx.closePath();
    bCtx.fill();
  }

  // Multi-layer branching glacial hairline cracks (depth shadow + bright highlight + bump groove)
  const drawCrackBranch = (
    sx: number,
    sy: number,
    angle: number,
    len: number,
    width: number,
    depth: number
  ) => {
    let x = sx;
    let y = sy;
    let a = angle;
    const steps = 6 + Math.floor(rng() * 5);
    const segLen = len / steps;

    ctx.lineCap = 'round';
    bCtx.lineCap = 'round';
    for (let s = 0; s < steps; s++) {
      a += (rng() - 0.5) * 0.55;
      const nx = x + Math.cos(a) * segLen;
      const ny = y + Math.sin(a) * segLen;

      // Deep cyan underside refraction
      ctx.strokeStyle = 'rgba(42, 138, 186, 0.34)';
      ctx.lineWidth = width * 2.1;
      ctx.beginPath();
      ctx.moveTo(x + 2, y + 3);
      ctx.lineTo(nx + 2, ny + 3);
      ctx.stroke();

      // Crisp white ice fracture line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(nx, ny);
      ctx.stroke();

      // Bump crevice
      bCtx.strokeStyle = 'rgba(45, 45, 45, 0.72)';
      bCtx.lineWidth = Math.max(1, width * bScale * 1.4);
      bCtx.beginPath();
      bCtx.moveTo(x * bScale, y * bScale);
      bCtx.lineTo(nx * bScale, ny * bScale);
      bCtx.stroke();

      if (depth > 0 && rng() < 0.32) {
        drawCrackBranch(
          nx,
          ny,
          a + (rng() > 0.5 ? 0.65 : -0.65),
          len * 0.52,
          width * 0.65,
          depth - 1
        );
      }
      x = nx;
      y = ny;
    }
  };

  for (let i = 0; i < 16; i++) {
    drawCrackBranch(
      140 + rng() * (size - 280),
      140 + rng() * (size - 280),
      rng() * Math.PI * 2,
      240 + rng() * 340,
      2.6 + rng() * 2.2,
      1
    );
  }

  // Trapped micro air bubbles & frost speckles
  for (let i = 0; i < 320; i++) {
    const bx = 40 + rng() * (size - 80);
    const by = 40 + rng() * (size - 80);
    const br = 2.0 + rng() * 7.5;
    ctx.fillStyle = `rgba(255, 255, 255, ${(0.22 + rng() * 0.48).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp frosted snow rim & beveled icy border
  const rimGrad = ctx.createLinearGradient(0, 0, 0, 74);
  rimGrad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  rimGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = rimGrad;
  ctx.fillRect(0, 0, size, 74);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 36;
  ctx.strokeRect(18, 18, size - 36, size - 36);
  ctx.strokeStyle = 'rgba(130, 214, 248, 0.68)';
  ctx.lineWidth = 8;
  ctx.strokeRect(42, 42, size - 84, size - 84);

  bCtx.strokeStyle = '#E5E5E5';
  bCtx.lineWidth = 18;
  bCtx.strokeRect(9, 9, bumpSize - 18, bumpSize - 18);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/** Tileable procedural Arctic ocean wave bump map for dynamic specular ripples */
function createOceanWaveBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const tau = Math.PI * 2;
  for (let y = 0; y < size; y++) {
    const ny = y / size;
    for (let x = 0; x < size; x++) {
      const nx = x / size;
      const w1 = Math.sin(nx * tau * 4 + Math.sin(ny * tau * 3) * 0.9);
      const w2 = Math.cos(ny * tau * 6 - nx * tau * 2);
      const w3 = Math.sin((nx + ny) * tau * 10) * 0.45;
      const w4 = Math.cos((nx * 14 - ny * 12) * tau) * 0.25;
      const val = Math.max(0, Math.min(255, Math.round(128 + (w1 * 0.42 + w2 * 0.34 + w3 + w4) * 52)));
      const idx = (y * size + x) * 4;
      d[idx] = val;
      d[idx + 1] = val;
      d[idx + 2] = val;
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Soft lacy white sea-foam texture encircling each floating ice slab */
function createFoamBorderTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const rng = makeRng(2026);
  // Draw soft frothy white frame around outer perimeter only (center stays transparent)
  const band = 56;
  ctx.strokeStyle = 'rgba(235, 250, 255, 0.72)';
  ctx.lineWidth = 34;
  ctx.strokeRect(band * 0.65, band * 0.65, size - band * 1.3, size - band * 1.3);

  for (let i = 0; i < 240; i++) {
    const edge = i % 4;
    let x = 0;
    let y = 0;
    const along = rng() * size;
    const jitter = 14 + rng() * 44;
    if (edge === 0) {
      x = along;
      y = jitter;
    } else if (edge === 1) {
      x = along;
      y = size - jitter;
    } else if (edge === 2) {
      x = jitter;
      y = along;
    } else {
      x = size - jitter;
      y = along;
    }
    const r = 6 + rng() * 18;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.88)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export class BrokenIceVisuals {
  public readonly group = new THREE.Group();
  private floeMeshes = new Map<string, FloeMeshRecord>();
  private oceanMesh: THREE.Mesh;
  private oceanMat: THREE.MeshPhysicalMaterial;
  private oceanWaveBump: THREE.CanvasTexture;
  private foamTex: THREE.CanvasTexture;
  private snowPoints: THREE.Points;
  private snowPositions: Float32Array;
  private icebergs: THREE.Group[] = [];
  private sharedTexturePairs: Array<{ map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture }> = [];

  constructor(maxAnisotropy = 8) {
    this.group.visible = false;

    // Create 2 distinct 1024x1024 glacial texture pairs (lightweight VRAM + rich variation across 5 floes)
    for (let i = 0; i < 2; i++) {
      this.sharedTexturePairs.push(createIceTextures(i + 1, maxAnisotropy));
    }
    this.oceanWaveBump = createOceanWaveBumpTexture(maxAnisotropy);
    this.foamTex = createFoamBorderTexture(maxAnisotropy);

    // 1. Arctic Freezing Ocean surface right at ICE_WATER_Y (-0.65) with lightweight bump ripples!
    const oceanGeo = new THREE.PlaneGeometry(240, 240, 8, 8);
    this.oceanMat = new THREE.MeshPhysicalMaterial({
      color: '#177BB8',
      emissive: '#0B3E66',
      emissiveIntensity: 0.28,
      roughness: 0.16,
      metalness: 0.12,
      clearcoat: 0.72,
      clearcoatRoughness: 0.12,
      bumpMap: this.oceanWaveBump,
      bumpScale: 0.085,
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
      new THREE.PlaneGeometry(260, 260),
      new THREE.MeshBasicMaterial({ color: '#0A2C4A' })
    );
    deepFloor.rotation.x = -Math.PI / 2;
    deepFloor.position.y = -6.5;
    this.group.add(deepFloor);

    // 2. Scenic distant polar icebergs pushed outward for expanded 20m x 20m arena!
    const bergMat = new THREE.MeshPhysicalMaterial({
      color: '#E2F7FF',
      roughness: 0.36,
      clearcoat: 0.4,
      flatShading: true,
    });
    const bergBaseMat = new THREE.MeshStandardMaterial({
      color: '#6AC0E6',
      roughness: 0.52,
      flatShading: true,
    });
    const bergSpots: [number, number, number, number][] = [
      [-25, -1.2, -21, 2.5],
      [27, -1.0, -19, 2.9],
      [-29, -1.1, 13, 2.2],
      [28, -1.3, 15, 2.5],
      [0, -1.4, -31, 3.5],
      [-15, -1.2, 28, 2.0],
      [17, -1.2, 27, 2.1],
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

    // 3. Drifting Arctic Snowflakes widened for 20m x 20m arena!
    const snowCount = 210;
    this.snowPositions = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      this.snowPositions[i * 3] = (Math.random() - 0.5) * 46;
      this.snowPositions[i * 3 + 1] = Math.random() * 16;
      this.snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 46;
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

  setQualityMode(mode: 'high' | 'low'): void {
    const total = this.snowPositions.length / 3;
    this.snowPoints.geometry.setDrawRange(0, mode === 'low' ? Math.min(60, total) : total);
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
    rec.foamMat.dispose();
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
    const pair = this.sharedTexturePairs[idx % this.sharedTexturePairs.length];

    const topMat = new THREE.MeshPhysicalMaterial({
      map: pair.map,
      bumpMap: pair.bumpMap,
      bumpScale: 0.045,
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.88,
      clearcoatRoughness: 0.12,
      reflectivity: 0.92,
      emissive: '#000000',
      emissiveIntensity: 0,
    });
    const sideMat = new THREE.MeshPhysicalMaterial({
      color: '#73CBEF',
      roughness: 0.24,
      metalness: 0.06,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
      emissive: '#000000',
      emissiveIntensity: 0,
    });
    const bottomMat = new THREE.MeshStandardMaterial({
      color: '#3A90BC',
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
      new THREE.BoxGeometry(w * 0.84, 0.95, d * 0.84),
      bottomMat
    );
    keel.position.y = -ICE_FLOE_THICKNESS * 0.5 - 0.42;
    g.add(keel);

    // White sea-foam splash collar hugging the ice floe waterline!
    const foamMat = new THREE.MeshBasicMaterial({
      map: this.foamTex,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    });
    const foamMesh = new THREE.Mesh(new THREE.PlaneGeometry(w + 1.15, d + 1.15), foamMat);
    foamMesh.rotation.x = -Math.PI / 2;
    foamMesh.position.y = -0.06;
    g.add(foamMesh);

    // Glowing fracture crack rim highlight (lights up at 25s warning & red-flashes before sinking!)
    const crackBorderMat = new THREE.MeshBasicMaterial({
      color: '#70F3FF',
      transparent: true,
      opacity: 0,
    });
    const rimT = 0.095;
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
    rec = {
      group: g,
      topMat,
      sideMat,
      bottomMat,
      crackBorderMat,
      foamMat,
      foamMesh,
      hx: snap.hx,
      hz: snap.hz,
    };
    this.floeMeshes.set(snap.id, rec);
    return rec;
  }

  update(state: MapDynamicSnapshot['brokenIce'] | undefined, time: number, dt: number): void {
    // Animate ocean wave bobbing, scrolling wave bump ripples & distant icebergs
    this.oceanMesh.position.y = ICE_WATER_Y + Math.sin(time * 2.0) * 0.045;
    this.oceanWaveBump.offset.set((time * 0.055) % 1, (time * 0.032) % 1);
    for (const bg of this.icebergs) {
      bg.position.y = bg.userData.baseY + Math.sin(time * 0.9 + bg.userData.phase) * 0.16;
    }

    // Drift snow downward
    const posAttr = this.snowPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < this.snowPositions.length; i += 3) {
      this.snowPositions[i] += Math.sin(time * 0.7 + i) * 0.35 * dt;
      this.snowPositions[i + 1] -= 1.35 * dt;
      if (this.snowPositions[i + 1] < -1.0) {
        this.snowPositions[i + 1] = 15.0;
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

      // Breathe sea-foam ring around waterline (visible around perimeter & surging on warning/sinking!)
      const foamPulse = 1.0 + Math.sin(time * 2.6 + idx * 1.4) * 0.028;
      rec.foamMesh.scale.set(foamPulse, foamPulse, 1);
      rec.foamMesh.position.y = ICE_WATER_Y - f.p[1] + 0.05;
      if (f.state === 'sinking') {
        rec.foamMat.opacity = Math.max(0, (1 - f.sinkProgress * 1.25) * 0.85);
      } else if (f.state === 'warning') {
        rec.foamMat.opacity = 0.72 + 0.2 * Math.sin(time * 12);
      } else {
        rec.foamMat.opacity = 0.56 + 0.14 * Math.sin(time * 2.2 + idx);
      }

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
