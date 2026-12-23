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

let cachedAuroraTex: THREE.CanvasTexture | null = null;

/** Module-level cached 256x128 Northern Lights (Aurora Borealis) vertical fade ribbon texture */
function getAuroraRibbonTexture(): THREE.CanvasTexture {
  if (cachedAuroraTex) return cachedAuroraTex;
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Shimmering vertical aurora curtain columns with smooth top & bottom alpha falloff
  for (let x = 0; x < w; x += 4) {
    const wave =
      0.55 +
      0.3 * Math.sin((x / w) * Math.PI * 6) +
      0.15 * Math.cos((x / w) * Math.PI * 14);
    const colGrad = ctx.createLinearGradient(x, h, x, 0);
    colGrad.addColorStop(0.0, 'rgba(42, 245, 152, 0.0)');
    colGrad.addColorStop(0.18, `rgba(42, 245, 152, ${(0.72 * wave).toFixed(3)})`);
    colGrad.addColorStop(0.48, `rgba(0, 229, 255, ${(0.58 * wave).toFixed(3)})`);
    colGrad.addColorStop(0.76, `rgba(179, 102, 255, ${(0.34 * wave).toFixed(3)})`);
    colGrad.addColorStop(1.0, 'rgba(179, 102, 255, 0.0)');
    ctx.fillStyle = colGrad;
    ctx.fillRect(x, 0, 5, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  cachedAuroraTex = tex;
  return tex;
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
  private auroraRibbons: THREE.Mesh[] = [];
  private auroraTex: THREE.CanvasTexture;
  private polarBuoys: THREE.Group[] = [];
  private sharedTexturePairs: Array<{ map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture }> = [];

  constructor(maxAnisotropy = 8) {
    this.group.visible = false;

    // Create 2 distinct 1024x1024 glacial texture pairs (lightweight VRAM + rich variation across 5 floes)
    for (let i = 0; i < 2; i++) {
      this.sharedTexturePairs.push(createIceTextures(i + 1, maxAnisotropy));
    }
    this.oceanWaveBump = createOceanWaveBumpTexture(maxAnisotropy);
    this.foamTex = createFoamBorderTexture(maxAnisotropy);
    this.auroraTex = getAuroraRibbonTexture();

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

    // 2. Distant Polar Diorama (Northern Aurora Curtains, Multi-Peak Glacial Ridges, Research Igloo & Buoys)
    // Strictly placed in -Z and ±X flanks, 100% clear of +Z combat/spectator camera!
    const dioramaGroup = new THREE.Group();

    // 2a. Two Swaying Northern Lights (Aurora Borealis) Ribbons high in -Z sky
    const makeAuroraRibbon = (
      width: number,
      height: number,
      arcDepth: number,
      yPos: number,
      zPos: number,
      xOff: number,
      opacity: number
    ): THREE.Mesh => {
      const geo = new THREE.PlaneGeometry(width, height, 18, 1);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const nx = pos.getX(i) / (width * 0.5); // -1..1
        const zCurve = (1 - nx * nx) * -arcDepth + Math.sin(nx * Math.PI * 1.5) * 3.5;
        pos.setZ(i, zCurve);
      }
      pos.needsUpdate = true;
      const mat = new THREE.MeshBasicMaterial({
        map: this.auroraTex,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(xOff, yPos, zPos);
      mesh.userData = { baseY: yPos, phase: this.auroraRibbons.length * 2.1 };
      dioramaGroup.add(mesh);
      this.auroraRibbons.push(mesh);
      return mesh;
    };
    makeAuroraRibbon(66, 10.5, 9, 4.5, -36, 0, 0.5);
    makeAuroraRibbon(58, 9.5, 8, 6.8, -44, -6, 0.36);

    // 2b. Layered Snow-Capped Glacial Mountain Silhouettes (-Z & ±X only!)
    const snowCapMat = new THREE.MeshStandardMaterial({
      color: '#F2FBFF',
      roughness: 0.48,
      flatShading: true,
    });
    const glacierMidMat = new THREE.MeshStandardMaterial({
      color: '#8CD7F5',
      roughness: 0.42,
      flatShading: true,
    });
    const glacierDeepMat = new THREE.MeshStandardMaterial({
      color: '#4AA6D4',
      roughness: 0.54,
      flatShading: true,
    });

    const addGlacierCluster = (
      cx: number,
      cz: number,
      scale: number,
      peaks: Array<[number, number, number, number]>
    ) => {
      const cg = new THREE.Group();
      cg.position.set(cx, ICE_WATER_Y - 0.35, cz);
      cg.scale.setScalar(scale);
      peaks.forEach(([px, pz, rad, h], idx) => {
        const lower = new THREE.Mesh(
          new THREE.ConeGeometry(rad, h, 6),
          idx % 2 === 0 ? glacierMidMat : glacierDeepMat
        );
        lower.position.set(px, h * 0.45, pz);
        lower.rotation.y = idx * 0.7;
        const cap = new THREE.Mesh(
          new THREE.ConeGeometry(rad * 0.56, h * 0.52, 6),
          snowCapMat
        );
        cap.position.set(px, h * 0.72, pz);
        cap.rotation.y = idx * 0.7;
        cg.add(lower, cap);
      });
      cg.userData = { baseY: ICE_WATER_Y - 0.35, phase: Math.random() * Math.PI * 2 };
      dioramaGroup.add(cg);
      this.icebergs.push(cg);
    };

    // Far-North stepped glacier mountain range
    addGlacierCluster(0, -58, 2.8, [
      [-6.5, 1.5, 4.4, 7.2],
      [-1.0, -1.5, 5.4, 9.6],
      [5.5, 0.8, 4.8, 8.1],
      [10.2, 2.5, 3.6, 5.4],
    ]);
    // Back-Left & Back-Right glacier massifs
    addGlacierCluster(-36, -40, 2.3, [
      [-3.0, 0, 4.2, 7.5],
      [2.5, 1.8, 3.4, 5.6],
      [-0.5, -2.5, 3.8, 6.2],
    ]);
    addGlacierCluster(38, -38, 2.4, [
      [-2.4, 1.2, 3.6, 5.8],
      [2.2, -1.0, 4.5, 8.0],
      [6.2, 1.8, 3.2, 4.8],
    ]);
    // Far-West & Far-East flanking ice cliffs (strictly z <= -6, clear of +Z camera!)
    addGlacierCluster(-52, -12, 2.1, [
      [0, -2.0, 4.2, 6.8],
      [2.5, 2.2, 3.2, 4.9],
    ]);
    addGlacierCluster(52, -10, 2.1, [
      [0, -1.8, 4.1, 6.6],
      [-2.2, 2.0, 3.0, 4.7],
    ]);

    // 2c. Cute Polar Research Outpost Igloo on a Distant Snow Floe (Back-Left -Z/-X)
    const iglooGroup = new THREE.Group();
    iglooGroup.position.set(-24, ICE_WATER_Y + 0.12, -25);
    const outpostFloe = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.8, 0.65, 8),
      snowCapMat
    );
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      snowCapMat
    );
    dome.position.set(0, 0.3, 0);
    const tunnel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.92, 1.6, 10, 1, false, 0, Math.PI),
      snowCapMat
    );
    tunnel.rotation.z = Math.PI / 2;
    tunnel.rotation.y = Math.PI / 2;
    tunnel.position.set(0.35, 0.3, 1.95);
    const warmDoor = new THREE.Mesh(
      new THREE.CircleGeometry(0.65, 12),
      new THREE.MeshBasicMaterial({ color: '#FFD166' })
    );
    warmDoor.position.set(0.35, 0.88, 2.76);
    const poleMat = new THREE.MeshStandardMaterial({ color: '#E63946', roughness: 0.45 });
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.4, 8), poleMat);
    antenna.position.set(-2.2, 2.0, -0.8);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 8),
      new THREE.MeshBasicMaterial({ color: '#FF5964' })
    );
    beacon.position.set(-2.2, 3.85, -0.8);
    iglooGroup.add(outpostFloe, dome, tunnel, warmDoor, antenna, beacon);
    iglooGroup.userData = { baseY: ICE_WATER_Y + 0.12, phase: 1.2 };
    dioramaGroup.add(iglooGroup);
    this.icebergs.push(iglooGroup);

    // 2d. Bobbing Arctic Sea Buoys on Distant Waters (-Z / ±X)
    const buoyRedMat = new THREE.MeshStandardMaterial({ color: '#EF476F', roughness: 0.42 });
    const buoyWhiteMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.45 });
    const buoyLightMat = new THREE.MeshBasicMaterial({ color: '#FFE066' });
    const buoyCoords: [number, number][] = [
      [25, -22],
      [-31, -4],
    ];
    buoyCoords.forEach(([bx, bz], idx) => {
      const b = new THREE.Group();
      b.position.set(bx, ICE_WATER_Y + 0.05, bz);
      const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.65, 0.8, 12), buoyRedMat);
      hull.position.y = 0.25;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, 0.7, 12), buoyWhiteMat);
      band.position.y = 0.95;
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 1.35, 8), buoyRedMat);
      mast.position.y = 1.9;
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), buoyLightMat);
      lamp.position.y = 2.68;
      b.add(hull, band, mast, lamp);
      b.userData = { baseY: ICE_WATER_Y + 0.05, phase: idx * 2.4 + 0.5 };
      dioramaGroup.add(b);
      this.polarBuoys.push(b);
    });

    dioramaGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
      }
    });
    this.group.add(dioramaGroup);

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
    // Animate ocean wave bobbing, scrolling wave bump ripples, aurora curtains & distant glaciers/buoys
    this.oceanMesh.position.y = ICE_WATER_Y + Math.sin(time * 2.0) * 0.045;
    this.oceanWaveBump.offset.set((time * 0.055) % 1, (time * 0.032) % 1);
    this.auroraTex.offset.x = (time * 0.022) % 1;
    for (const ar of this.auroraRibbons) {
      const ph = ar.userData.phase as number;
      ar.position.y = (ar.userData.baseY as number) + Math.sin(time * 0.55 + ph) * 1.1;
      ar.rotation.z = Math.sin(time * 0.32 + ph) * 0.035;
    }
    for (const bg of this.icebergs) {
      bg.position.y = bg.userData.baseY + Math.sin(time * 0.8 + bg.userData.phase) * 0.14;
    }
    for (const buoy of this.polarBuoys) {
      const ph = buoy.userData.phase as number;
      buoy.position.y = (buoy.userData.baseY as number) + Math.sin(time * 1.8 + ph) * 0.16;
      buoy.rotation.z = Math.sin(time * 1.3 + ph) * 0.12;
      buoy.rotation.x = Math.cos(time * 1.1 + ph) * 0.08;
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
