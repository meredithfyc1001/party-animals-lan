import * as THREE from 'three';
import {
  BLACK_HOLE_ABYSS_Y,
  BLACK_HOLE_ANCHOR_HEIGHT,
  BLACK_HOLE_ANCHOR_POSITIONS,
  BLACK_HOLE_ANCHOR_RADIUS,
  BLACK_HOLE_CORE_Y,
  BLACK_HOLE_HALF_SIZE,
  BLACK_HOLE_THICKNESS,
} from '@shared/constants';
import type { BlackHoleSnapshot } from '@shared/protocol';

let cachedNebulaCloudTex: THREE.CanvasTexture | null = null;
let cachedGasGiantTex: THREE.CanvasTexture | null = null;
let cachedPlanetRingTex: THREE.CanvasTexture | null = null;

/** Module-level cached 256x256 purple-cyan cosmic nebula glow cloud texture */
function getNebulaCloudTexture(): THREE.CanvasTexture {
  if (cachedNebulaCloudTex) return cachedNebulaCloudTex;
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, s, s);

  const blobs: [number, number, number, string, string][] = [
    [128, 128, 118, 'rgba(139, 92, 246, 0.65)', 'rgba(139, 92, 246, 0)'],
    [92, 110, 86, 'rgba(56, 189, 248, 0.55)', 'rgba(56, 189, 248, 0)'],
    [164, 142, 82, 'rgba(236, 72, 153, 0.48)', 'rgba(236, 72, 153, 0)'],
    [126, 122, 46, 'rgba(232, 244, 255, 0.42)', 'rgba(232, 244, 255, 0)'],
  ];
  for (const [bx, by, br, c0, c1] of blobs) {
    const g = ctx.createRadialGradient(bx, by, 4, bx, by, br);
    g.addColorStop(0, c0);
    g.addColorStop(1, c1);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedNebulaCloudTex = tex;
  return tex;
}

/** Module-level cached 256x128 banded sci-fi gas giant atmosphere texture */
function getGasGiantTexture(): THREE.CanvasTexture {
  if (cachedGasGiantTex) return cachedGasGiantTex;
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#1E1B4B');
  g.addColorStop(0.18, '#4338CA');
  g.addColorStop(0.32, '#38BDF8');
  g.addColorStop(0.46, '#7E22CE');
  g.addColorStop(0.58, '#C084FC');
  g.addColorStop(0.72, '#0284C7');
  g.addColorStop(0.86, '#312E81');
  g.addColorStop(1.0, '#111827');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Swirling storm bands
  for (let i = 0; i < 8; i++) {
    const y = 14 + i * 14;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(224, 242, 254, 0.26)' : 'rgba(244, 114, 182, 0.22)';
    ctx.lineWidth = 4 + (i % 3) * 2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const wy = y + Math.sin((x / w) * Math.PI * 4 + i) * 3.5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedGasGiantTex = tex;
  return tex;
}

/** Module-level cached 256x256 concentric radial planetary ring texture */
function getPlanetRingTexture(): THREE.CanvasTexture {
  if (cachedPlanetRingTex) return cachedPlanetRingTex;
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const half = s / 2;
  ctx.clearRect(0, 0, s, s);

  const g = ctx.createRadialGradient(half, half, half * 0.56, half, half, half);
  g.addColorStop(0.0, 'rgba(192, 132, 252, 0.0)');
  g.addColorStop(0.14, 'rgba(192, 132, 252, 0.72)');
  g.addColorStop(0.32, 'rgba(56, 189, 248, 0.52)');
  g.addColorStop(0.46, 'rgba(255, 255, 255, 0.18)');
  g.addColorStop(0.62, 'rgba(244, 114, 182, 0.65)');
  g.addColorStop(0.84, 'rgba(125, 211, 252, 0.42)');
  g.addColorStop(1.0, 'rgba(125, 211, 252, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedPlanetRingTex = tex;
  return tex;
}

interface AnchorPillarVisual {
  group: THREE.Group;
  ledMat: THREE.MeshStandardMaterial;
  beaconMat: THREE.MeshStandardMaterial;
  padRingMat: THREE.MeshBasicMaterial;
  padRingMesh: THREE.Mesh;
}

interface GravityStreamParticle {
  mesh: THREE.Mesh;
  angle: number;
  radius: number;
  yOffset: number;
  speed: number;
  baseScale: number;
}

/**
 * Generates paired 2048x2048 Sci-Fi Brushed Alloy Reactor Deck Albedo + 1024x1024 Grate/Rivet Bump Map:
 * - Brushed titanium-steel armor plates with directional hairline sheen
 * - Recessed ventilation grate slots, corner rivets & crisp panel seams
 * - Glowing energy conduits to the 4 expanded anchor pillars & sharp diagonal hazard chevrons
 */
function createReactorDeckTextures(maxAnisotropy: number): {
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

  // Base dark brushed alloy deck
  ctx.fillStyle = '#1D2436';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, bSize, bSize);

  // Interlocking 12x12 brushed alloy armor tiles with rivets & recessed ventilation grates
  const cells = 12;
  const step = size / cells;
  for (let gx = 0; gx < cells; gx++) {
    for (let gy = 0; gy < cells; gy++) {
      const px = gx * step;
      const py = gy * step;
      const alt = (gx + gy) % 2 === 0;

      // Armor plate gradient
      const g = ctx.createLinearGradient(px, py, px + step, py + step);
      g.addColorStop(0, alt ? '#303B54' : '#252E44');
      g.addColorStop(1, alt ? '#242D42' : '#1E2538');
      ctx.fillStyle = g;
      ctx.fillRect(px + 5, py + 5, step - 10, step - 10);

      // Raised plate in bump map
      bCtx.fillStyle = alt ? '#B8B8B8' : '#A6A6A6';
      bCtx.fillRect((px + 5) * bs, (py + 5) * bs, (step - 10) * bs, (step - 10) * bs);

      // Fine brushed-metal streaks
      ctx.strokeStyle = 'rgba(200, 225, 255, 0.045)';
      ctx.lineWidth = 1.5;
      for (let s = 12; s < step - 12; s += 14) {
        ctx.beginPath();
        ctx.moveTo(px + 10, py + s);
        ctx.lineTo(px + step - 10, py + s);
        ctx.stroke();
      }

      // Crisp inner cyan-steel bevel border
      ctx.strokeStyle = 'rgba(110, 200, 255, 0.16)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(px + 8, py + 8, step - 16, step - 16);

      // 4 Corner alloy bolts/rivets
      const inset = 18;
      const rivets: [number, number][] = [
        [px + inset, py + inset],
        [px + step - inset, py + inset],
        [px + inset, py + step - inset],
        [px + step - inset, py + step - inset],
      ];
      for (const [rx, ry] of rivets) {
        ctx.fillStyle = '#4B5B7C';
        ctx.beginPath();
        ctx.arc(rx, ry, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0F1524';
        ctx.beginPath();
        ctx.arc(rx + 1, ry + 1, 2, 0, Math.PI * 2);
        ctx.fill();

        bCtx.fillStyle = '#E8E8E8';
        bCtx.beginPath();
        bCtx.arc(rx * bs, ry * bs, 2.5, 0, Math.PI * 2);
        bCtx.fill();
      }

      // Industrial recessed floor ventilation grate slots on alternating outer tiles
      if ((gx + gy) % 3 === 1 && gx > 0 && gx < cells - 1 && gy > 0 && gy < cells - 1) {
        for (let sl = 0; sl < 5; sl++) {
          const sx = px + 36;
          const sy = py + 42 + sl * 18;
          ctx.fillStyle = '#111624';
          ctx.fillRect(sx, sy, step - 72, 8);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
          ctx.fillRect(sx, sy + 7, step - 72, 2);

          bCtx.fillStyle = '#252525';
          bCtx.fillRect(sx * bs, sy * bs, (step - 72) * bs, 4);
        }
      }
    }
  }

  const cx = size / 2;
  const cy = size / 2;

  // Radial power conduits leading from center containment ring to the 4 anchor pillars
  ctx.save();
  for (const a of BLACK_HOLE_ANCHOR_POSITIONS) {
    const px = ((a.x + BLACK_HOLE_HALF_SIZE) / (BLACK_HOLE_HALF_SIZE * 2)) * size;
    const py = ((a.z + BLACK_HOLE_HALF_SIZE) / (BLACK_HOLE_HALF_SIZE * 2)) * size;

    // Outer recessed conduit channel
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(px, py);
    ctx.stroke();

    // Glowing violet-cyan energy rail
    ctx.strokeStyle = 'rgba(139, 92, 246, 0.65)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(px, py);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(px, py);
    ctx.stroke();

    // Anchor safety pad ring
    ctx.beginPath();
    ctx.arc(px, py, 118, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.fill();
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#38BDF8';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(px, py, 82, 0, Math.PI * 2);
    ctx.setLineDash([22, 16]);
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#FACC15';
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  // Central Black Hole Reactor Containment Rings
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.175, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.78)';
  ctx.lineWidth = 20;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.15, 0, Math.PI * 2);
  ctx.setLineDash([28, 18]);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.68)';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.105, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(76, 29, 149, 0.58)';
  ctx.fill();
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.052, 0, Math.PI * 2);
  ctx.fillStyle = '#070412';
  ctx.fill();

  // Outer Crisp Diagonal Yellow/Black Industrial Hazard Chevron Border!
  const border = 78;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, size, size);
  ctx.rect(border, border, size - border * 2, size - border * 2);
  ctx.clip('evenodd');
  ctx.fillStyle = '#151B2A';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 34;
  for (let d = -size; d < size * 2; d += 86) {
    ctx.beginPath();
    ctx.moveTo(d, 0);
    ctx.lineTo(d + size, size);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp inner cyan trim frame
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
  ctx.lineWidth = 9;
  ctx.strokeRect(border + 6, border + 6, size - (border + 6) * 2, size - (border + 6) * 2);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/** Procedural swirling plasma accretion disk texture for vibrant gravitational glow */
function createAccretionDiskTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Radial plasma temperature gradient
  const grad = ctx.createRadialGradient(cx, cy, size * 0.16, cx, cy, size * 0.5);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(0.14, 'rgba(255, 245, 210, 0.98)');
  grad.addColorStop(0.32, 'rgba(244, 114, 182, 0.92)');
  grad.addColorStop(0.58, 'rgba(139, 92, 246, 0.72)');
  grad.addColorStop(0.82, 'rgba(56, 189, 248, 0.35)');
  grad.addColorStop(1.0, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Swirling plasma filaments
  for (let i = 0; i < 24; i++) {
    const startA = (i / 24) * Math.PI * 2;
    ctx.strokeStyle =
      i % 3 === 0
        ? 'rgba(255, 248, 220, 0.52)'
        : i % 3 === 1
          ? 'rgba(244, 114, 182, 0.45)'
          : 'rgba(56, 189, 248, 0.42)';
    ctx.lineWidth = 3 + (i % 4) * 2;
    ctx.beginPath();
    for (let s = 0; s <= 40; s++) {
      const t = s / 40;
      const r = size * (0.2 + t * 0.27);
      const a = startA + t * 2.1;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Sci-Fi Deep-Space Reactor Lab 《黑洞实验室》(Black Hole Lab) 3D Visuals (Expanded 20m x 20m):
 * - 2K Brushed Alloy armor deck with rivets, recessed grates & diagonal industrial hazard stripes
 * - 4 Fixed Iron Chain Anchor Pillars at ±4.15m with coiled metallic chains & flashing warning LEDs
 * - Rising pitch-black Singularity Core + multi-layer plasma Accretion Disks + vertical Gravitational Lensing Einstein Ring
 * - 64 inward-spiraling gravity stream particles & deep-space reactor abyss below
 */
export class BlackHoleVisuals {
  public readonly group = new THREE.Group();

  private anchors: AnchorPillarVisual[] = [];
  private floorIrisRing: THREE.Mesh;
  private warningBeamMesh: THREE.Mesh;
  private warningBeamMat: THREE.MeshBasicMaterial;

  private blackHoleGroup: THREE.Group;
  private coreSphere: THREE.Mesh;
  private photonHalo: THREE.Mesh;
  private photonHaloMat: THREE.MeshBasicMaterial;
  private lensingRing: THREE.Mesh;
  private lensingRingMat: THREE.MeshBasicMaterial;
  private accretionInner: THREE.Mesh;
  private accretionOuter: THREE.Mesh;
  private accretionInnerMat: THREE.MeshBasicMaterial;
  private accretionOuterMat: THREE.MeshBasicMaterial;

  private collapseRing: THREE.Mesh;
  private collapseRingMat: THREE.MeshBasicMaterial;

  private streamGroup: THREE.Group;
  private streamParticles: GravityStreamParticle[] = [];

  private reactorRings: THREE.Mesh[] = [];
  private starField: THREE.Points;
  private stationRingGroup: THREE.Group;
  private gasGiantPlanet: THREE.Mesh;
  private lowQuality = false;

  constructor(maxAnisotropy = 8) {
    this.group.visible = false;
    const size = BLACK_HOLE_HALF_SIZE * 2;

    // 1. Metallic Sci-Fi Reactor Deck (2K brushed alloy + grate bump map!)
    const { map: deckTex, bumpMap: deckBump } = createReactorDeckTextures(maxAnisotropy);
    const topMat = new THREE.MeshStandardMaterial({
      map: deckTex,
      bumpMap: deckBump,
      bumpScale: 0.055,
      roughness: 0.34,
      metalness: 0.56,
    });
    const sideMat = new THREE.MeshStandardMaterial({
      color: '#1A2236',
      roughness: 0.42,
      metalness: 0.68,
    });
    const deckMesh = new THREE.Mesh(
      new THREE.BoxGeometry(size, BLACK_HOLE_THICKNESS, size),
      [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
    );
    deckMesh.position.set(0, -BLACK_HOLE_THICKNESS * 0.5, 0);
    deckMesh.receiveShadow = true;
    deckMesh.castShadow = true;
    this.group.add(deckMesh);

    // Underside glowing reactor housing skirt
    const underHousing = new THREE.Mesh(
      new THREE.CylinderGeometry(BLACK_HOLE_HALF_SIZE * 0.86, BLACK_HOLE_HALF_SIZE * 0.48, 2.5, 8),
      new THREE.MeshStandardMaterial({
        color: '#141929',
        roughness: 0.48,
        metalness: 0.72,
      })
    );
    underHousing.rotation.y = Math.PI / 8;
    underHousing.position.set(0, -BLACK_HOLE_THICKNESS - 1.2, 0);
    this.group.add(underHousing);

    // Climbable glowing sci-fi rim rails along all 4 edges
    const rimMat = new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      emissive: '#0EA5E9',
      emissiveIntensity: 0.72,
      roughness: 0.24,
      metalness: 0.72,
    });
    const rimRadius = 0.135;
    const barGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, size, 16);
    const edgeDefs: [number, number, number, number, number, number][] = [
      [0, -0.05, BLACK_HOLE_HALF_SIZE, 0, 0, Math.PI / 2],
      [0, -0.05, -BLACK_HOLE_HALF_SIZE, 0, 0, Math.PI / 2],
      [BLACK_HOLE_HALF_SIZE, -0.05, 0, Math.PI / 2, 0, 0],
      [-BLACK_HOLE_HALF_SIZE, -0.05, 0, Math.PI / 2, 0, 0],
    ];
    for (const [x, y, z, rx, ry, rz] of edgeDefs) {
      const bar = new THREE.Mesh(barGeo, rimMat);
      bar.position.set(x, y, z);
      bar.rotation.set(rx, ry, rz);
      bar.castShadow = true;
      this.group.add(bar);
    }

    // 2. Four Fixed Iron Chain Anchor Pillars at ±4.15m (matching exact server collider coordinates!)
    const steelMat = new THREE.MeshStandardMaterial({
      color: '#64748B',
      roughness: 0.28,
      metalness: 0.82,
    });
    const darkBoltMat = new THREE.MeshStandardMaterial({
      color: '#1E293B',
      roughness: 0.36,
      metalness: 0.85,
    });
    const chainIronMat = new THREE.MeshStandardMaterial({
      color: '#E2E8F0',
      roughness: 0.22,
      metalness: 0.92,
    });

    for (const anchor of BLACK_HOLE_ANCHOR_POSITIONS) {
      const g = new THREE.Group();
      g.position.set(anchor.x, 0, anchor.z);

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(
          BLACK_HOLE_ANCHOR_RADIUS * 1.48,
          BLACK_HOLE_ANCHOR_RADIUS * 1.65,
          0.2,
          12
        ),
        darkBoltMat
      );
      base.position.y = 0.1;
      base.receiveShadow = true;
      base.castShadow = true;
      g.add(base);

      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(
          BLACK_HOLE_ANCHOR_RADIUS * 0.92,
          BLACK_HOLE_ANCHOR_RADIUS,
          BLACK_HOLE_ANCHOR_HEIGHT - 0.18,
          28
        ),
        steelMat
      );
      shaft.position.y = (BLACK_HOLE_ANCHOR_HEIGHT - 0.18) * 0.5 + 0.1;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      g.add(shaft);

      // Coiled Metallic Iron Chain Links wrapped tightly around the pillar
      const linkGeo = new THREE.TorusGeometry(0.11, 0.032, 10, 18);
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 4;
        const link = new THREE.Mesh(linkGeo, chainIronMat);
        const y = 0.42 + (i / 12) * 1.05;
        const r = BLACK_HOLE_ANCHOR_RADIUS + 0.045;
        link.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
        link.rotation.y = -ang;
        link.rotation.x = i % 2 === 0 ? 0.35 : Math.PI * 0.5 + 0.35;
        link.castShadow = true;
        g.add(link);
      }

      const ledMat = new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: '#38BDF8',
        emissiveIntensity: 1.15,
        roughness: 0.18,
      });
      const ledRingGeo = new THREE.TorusGeometry(BLACK_HOLE_ANCHOR_RADIUS + 0.055, 0.048, 12, 28);
      const ledLow = new THREE.Mesh(ledRingGeo, ledMat);
      ledLow.rotation.x = Math.PI / 2;
      ledLow.position.y = 0.32;
      const ledHigh = new THREE.Mesh(ledRingGeo, ledMat);
      ledHigh.rotation.x = Math.PI / 2;
      ledHigh.position.y = BLACK_HOLE_ANCHOR_HEIGHT - 0.28;
      g.add(ledLow, ledHigh);

      const capRim = new THREE.Mesh(
        new THREE.CylinderGeometry(
          BLACK_HOLE_ANCHOR_RADIUS * 1.15,
          BLACK_HOLE_ANCHOR_RADIUS * 1.05,
          0.16,
          20
        ),
        darkBoltMat
      );
      capRim.position.y = BLACK_HOLE_ANCHOR_HEIGHT - 0.08;
      const beaconMat = new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: '#38BDF8',
        emissiveIntensity: 1.25,
        roughness: 0.16,
      });
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(BLACK_HOLE_ANCHOR_RADIUS * 0.78, 20, 16),
        beaconMat
      );
      beacon.scale.set(1, 0.65, 1);
      beacon.position.y = BLACK_HOLE_ANCHOR_HEIGHT + 0.04;
      g.add(capRim, beacon);

      const padRingMat = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
      });
      const padRingMesh = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.96, 32), padRingMat);
      padRingMesh.rotation.x = -Math.PI / 2;
      padRingMesh.position.y = 0.03;
      g.add(padRingMesh);

      this.group.add(g);
      this.anchors.push({ group: g, ledMat, beaconMat, padRingMat, padRingMesh });
    }

    // 3. Central Floor Containment Emitter Iris + Warning Column
    this.floorIrisRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.3, 0.085, 12, 40),
      new THREE.MeshStandardMaterial({
        color: '#A855F7',
        emissive: '#9333EA',
        emissiveIntensity: 1.1,
        roughness: 0.22,
      })
    );
    this.floorIrisRing.rotation.x = Math.PI / 2;
    this.floorIrisRing.position.y = 0.04;
    this.group.add(this.floorIrisRing);

    this.warningBeamMat = new THREE.MeshBasicMaterial({
      color: '#C084FC',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.warningBeamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 1.15, BLACK_HOLE_CORE_Y + 0.5, 28, 1, true),
      this.warningBeamMat
    );
    this.warningBeamMesh.position.y = (BLACK_HOLE_CORE_Y + 0.5) * 0.5;
    this.warningBeamMesh.visible = false;
    this.group.add(this.warningBeamMesh);

    // 4. Rising Central Black Hole Singularity + Multi-Layer Plasma Accretion Disks & Gravitational Lensing!
    this.blackHoleGroup = new THREE.Group();
    this.blackHoleGroup.position.set(0, 0.25, 0);
    this.group.add(this.blackHoleGroup);

    const diskTex = createAccretionDiskTexture();

    // Pitch-black Event Horizon Core
    this.coreSphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.0, 36, 28),
      new THREE.MeshBasicMaterial({ color: '#04010A' })
    );
    this.blackHoleGroup.add(this.coreSphere);

    // Glowing Violet/Gold Photon Rim Halo
    this.photonHaloMat = new THREE.MeshBasicMaterial({
      color: '#F472B6',
      transparent: true,
      opacity: 0.44,
      side: THREE.BackSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.photonHalo = new THREE.Mesh(new THREE.SphereGeometry(1.22, 32, 24), this.photonHaloMat);
    this.blackHoleGroup.add(this.photonHalo);

    // Vertical Gravitational Lensing Einstein Ring (Interstellar-style light bending!)
    this.lensingRingMat = new THREE.MeshBasicMaterial({
      map: diskTex,
      color: '#FFD6A5',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.lensingRing = new THREE.Mesh(new THREE.RingGeometry(1.02, 2.15, 56), this.lensingRingMat);
    this.blackHoleGroup.add(this.lensingRing);

    // Inner bright hot plasma accretion disk
    this.accretionInnerMat = new THREE.MeshBasicMaterial({
      map: diskTex,
      color: '#FFF0C2',
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.accretionInner = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 5.6),
      this.accretionInnerMat
    );
    this.accretionInner.rotation.x = Math.PI / 2 - 0.22;
    this.blackHoleGroup.add(this.accretionInner);

    // Outer tilted violet-cyan swirl disk
    this.accretionOuterMat = new THREE.MeshBasicMaterial({
      map: diskTex,
      color: '#A855F7',
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.accretionOuter = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 8.2),
      this.accretionOuterMat
    );
    this.accretionOuter.rotation.x = Math.PI / 2 + 0.26;
    this.blackHoleGroup.add(this.accretionOuter);

    // 5. Collapse Outward Shockwave Ring
    this.collapseRingMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.collapseRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.35, 48), this.collapseRingMat);
    this.collapseRing.rotation.x = -Math.PI / 2;
    this.collapseRing.position.set(0, 0.35, 0);
    this.collapseRing.visible = false;
    this.group.add(this.collapseRing);

    // 6. 64 Inward-Spiraling Gravity Stream Particles covering expanded 20m x 20m deck!
    this.streamGroup = new THREE.Group();
    this.group.add(this.streamGroup);
    const streamGeo = new THREE.OctahedronGeometry(0.15, 0);
    const streamColors = ['#C084FC', '#38BDF8', '#F472B6', '#FDE047'];
    for (let i = 0; i < 64; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: streamColors[i % streamColors.length],
        transparent: true,
        opacity: 0.88,
      });
      const mesh = new THREE.Mesh(streamGeo, mat);
      const radius = 2.4 + Math.random() * 9.5;
      const angle = Math.random() * Math.PI * 2;
      const yOffset = (Math.random() - 0.5) * 3.4;
      this.streamGroup.add(mesh);
      this.streamParticles.push({
        mesh,
        angle,
        radius,
        yOffset,
        speed: 4.2 + Math.random() * 5.2,
        baseScale: 0.55 + Math.random() * 0.88,
      });
    }
    this.streamGroup.visible = false;

    // 7. Deep-Space Reactor Abyss Core & Starfield Below Platform (scaled to 20m deck!)
    const ringColors = ['#38BDF8', '#A855F7', '#0EA5E9'];
    for (let i = 0; i < 3; i++) {
      const rMesh = new THREE.Mesh(
        new THREE.TorusGeometry(9.0 + i * 3.4, 0.16, 12, 56),
        new THREE.MeshBasicMaterial({
          color: ringColors[i],
          transparent: true,
          opacity: 0.34 - i * 0.07,
        })
      );
      rMesh.rotation.x = Math.PI / 2;
      rMesh.position.y = BLACK_HOLE_ABYSS_Y - 1.2 - i * 1.9;
      this.group.add(rMesh);
      this.reactorRings.push(rMesh);
    }

    const starCount = 220;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 18 + Math.random() * 44;
      const theta = Math.random() * Math.PI * 2;
      starPositions[i * 3] = Math.cos(theta) * r;
      starPositions[i * 3 + 1] = -16 + Math.random() * 34;
      starPositions[i * 3 + 2] = Math.sin(theta) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: '#E0F2FE',
      size: 0.26,
      transparent: true,
      opacity: 0.82,
    });
    this.starField = new THREE.Points(starGeo, starMat);
    this.group.add(this.starField);

    // 8. Distant Deep-Space Diorama (Cosmic Nebula Halos, Ringed Gas Giant & r≈44m Orbital Space Station Ring)
    // Pure visual low-poly framing; orbital ring passes safely behind camera on +Z and frames -Z/±X horizon!
    const spaceDiorama = new THREE.Group();

    // 8a. 3 Purple-Cyan Cosmic Nebula Glow Planes framed visibly across -Z deep space
    const nebulaTex = getNebulaCloudTexture();
    const nebulaDefs: [number, number, number, number, number, string][] = [
      [-26, -3, -52, 46, 0.55, '#C084FC'],
      [28, -2, -56, 52, 0.5, '#38BDF8'],
      [2, 2, -64, 58, 0.42, '#F472B6'],
    ];
    for (const [nx, ny, nz, sz, op, tint] of nebulaDefs) {
      const nMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(sz, sz * 0.72),
        new THREE.MeshBasicMaterial({
          map: nebulaTex,
          color: tint,
          transparent: true,
          opacity: op,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        })
      );
      nMesh.position.set(nx, ny, nz);
      nMesh.rotation.z = nx * 0.015;
      spaceDiorama.add(nMesh);
    }

    // 8b. Tilted Ringed Sci-Fi Gas Giant Planet in back-left deep space (-Z/-X, framed cleanly in combat view!)
    const planetGroup = new THREE.Group();
    planetGroup.position.set(-28, -2.5, -42);
    this.gasGiantPlanet = new THREE.Mesh(
      new THREE.SphereGeometry(6.6, 24, 18),
      new THREE.MeshStandardMaterial({
        map: getGasGiantTexture(),
        emissive: '#3B1E78',
        emissiveIntensity: 0.42,
        roughness: 0.62,
        fog: false,
      })
    );
    const planetRing = new THREE.Mesh(
      new THREE.RingGeometry(8.6, 15.2, 48),
      new THREE.MeshBasicMaterial({
        map: getPlanetRingTexture(),
        transparent: true,
        opacity: 0.84,
        side: THREE.DoubleSide,
        depthWrite: false,
        fog: false,
      })
    );
    planetRing.rotation.set(Math.PI * 0.41, 0.14, 0.28);
    planetGroup.add(this.gasGiantPlanet, planetRing);
    spaceDiorama.add(planetGroup);

    // 8c. Slowly Rotating Orbital Space Station Ring Truss & Solar Sail Arrays (r = 44m, y = -3.5)
    this.stationRingGroup = new THREE.Group();
    this.stationRingGroup.position.set(0, -3.5, 0);
    const trussMat = new THREE.MeshStandardMaterial({
      color: '#2A364F',
      roughness: 0.5,
      metalness: 0.65,
    });
    const solarPanelMat = new THREE.MeshStandardMaterial({
      color: '#0F2957',
      emissive: '#0284C7',
      emissiveIntensity: 0.28,
      roughness: 0.28,
      metalness: 0.55,
    });
    const nodeGlowMat = new THREE.MeshBasicMaterial({ color: '#38BDF8' });

    const outerTruss = new THREE.Mesh(new THREE.TorusGeometry(44, 0.48, 6, 48), trussMat);
    outerTruss.rotation.x = Math.PI / 2;
    const innerRail = new THREE.Mesh(
      new THREE.TorusGeometry(42.4, 0.14, 5, 48),
      new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.45 })
    );
    innerRail.rotation.x = Math.PI / 2;
    this.stationRingGroup.add(outerTruss, innerRail);

    const hubGeo = new THREE.BoxGeometry(2.6, 1.8, 2.6);
    const wingGeo = new THREE.BoxGeometry(7.2, 0.14, 2.8);
    const beaconGeo = new THREE.SphereGeometry(0.32, 8, 6);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const node = new THREE.Group();
      node.position.set(Math.cos(ang) * 44, 0, Math.sin(ang) * 44);
      node.rotation.y = -ang;

      const hub = new THREE.Mesh(hubGeo, trussMat);
      const wingUp = new THREE.Mesh(wingGeo, solarPanelMat);
      wingUp.position.set(0, 0.4, 4.2);
      wingUp.rotation.x = 0.22;
      const wingDown = new THREE.Mesh(wingGeo, solarPanelMat);
      wingDown.position.set(0, -0.4, -4.2);
      wingDown.rotation.x = -0.22;
      const beacon = new THREE.Mesh(beaconGeo, nodeGlowMat);
      beacon.position.y = 1.2;

      node.add(hub, wingUp, wingDown, beacon);
      this.stationRingGroup.add(node);
    }
    spaceDiorama.add(this.stationRingGroup);

    spaceDiorama.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
      }
    });
    this.group.add(spaceDiorama);
  }

  setQualityMode(mode: 'high' | 'low'): void {
    this.lowQuality = mode === 'low';
    this.starField.geometry.setDrawRange(0, this.lowQuality ? 64 : 220);
    for (let i = 0; i < this.streamParticles.length; i++) {
      this.streamParticles[i].mesh.visible = !this.lowQuality || i % 3 === 0;
    }
  }

  update(snap: BlackHoleSnapshot | undefined, time: number, dt: number): void {
    const phase = snap?.phase ?? 'idle';
    const progress = snap?.phaseProgress ?? 0;
    const pull = snap?.pullStrength ?? 0;
    const coreY = snap?.coreY ?? 0.25;
    const coreRadius = snap?.coreRadius ?? 0.2;

    this.reactorRings.forEach((ring, idx) => {
      ring.rotation.z = time * (idx % 2 === 0 ? 0.35 : -0.28) * (1 + pull * 1.8);
    });
    this.starField.rotation.y = time * 0.02;
    this.stationRingGroup.rotation.y = time * 0.032;
    this.gasGiantPlanet.rotation.y = time * 0.045;

    this.floorIrisRing.rotation.z =
      time * (phase === 'pulling' ? 4.8 : phase === 'warning' ? 2.6 : 0.7);

    // Update 4 Anchor Pillar status LEDs & floor safety rings
    for (let i = 0; i < this.anchors.length; i++) {
      const a = this.anchors[i];
      if (phase === 'warning') {
        const flash = Math.sin(time * 22 + i * 0.6) > 0;
        const col = flash ? '#FF3B5C' : '#FACC15';
        a.ledMat.color.set(col);
        a.ledMat.emissive.set(col);
        a.ledMat.emissiveIntensity = flash ? 2.1 : 1.0;
        a.beaconMat.color.set(col);
        a.beaconMat.emissive.set(col);
        a.beaconMat.emissiveIntensity = flash ? 2.3 : 1.1;
        a.padRingMat.color.set(col);
        a.padRingMat.opacity = flash ? 0.62 : 0.24;
        const s = 1.0 + (flash ? 0.22 : 0);
        a.padRingMesh.scale.set(s, s, 1);
      } else if (phase === 'pulling') {
        const pulse = 0.5 + 0.5 * Math.sin(time * 12 + i);
        a.ledMat.color.set('#00F5D4');
        a.ledMat.emissive.set('#00F5D4');
        a.ledMat.emissiveIntensity = 1.4 + pulse * 0.95;
        a.beaconMat.color.set('#00F5D4');
        a.beaconMat.emissive.set('#00F5D4');
        a.beaconMat.emissiveIntensity = 1.6 + pulse * 0.9;
        a.padRingMat.color.set('#00F5D4');
        a.padRingMat.opacity = 0.42 + pulse * 0.28;
        const s = 1.12 + pulse * 0.16;
        a.padRingMesh.scale.set(s, s, 1);
      } else if (phase === 'collapse') {
        a.ledMat.color.set('#E0F2FE');
        a.ledMat.emissive.set('#38BDF8');
        a.ledMat.emissiveIntensity = 1.6 * (1 - progress);
        a.beaconMat.color.set('#E0F2FE');
        a.beaconMat.emissive.set('#38BDF8');
        a.padRingMat.opacity = 0.35 * (1 - progress);
      } else {
        const breathe = 0.8 + 0.25 * Math.sin(time * 2.4 + i);
        a.ledMat.color.set('#38BDF8');
        a.ledMat.emissive.set('#0EA5E9');
        a.ledMat.emissiveIntensity = breathe;
        a.beaconMat.color.set('#38BDF8');
        a.beaconMat.emissive.set('#0EA5E9');
        a.beaconMat.emissiveIntensity = breathe;
        a.padRingMat.color.set('#38BDF8');
        a.padRingMat.opacity = 0.16 + breathe * 0.08;
        a.padRingMesh.scale.set(1, 1, 1);
      }
    }

    if (phase === 'warning') {
      this.warningBeamMesh.visible = true;
      this.warningBeamMat.opacity = 0.16 + 0.18 * Math.sin(time * 18) + progress * 0.16;
      this.warningBeamMesh.rotation.y = time * 2.5;
    } else {
      this.warningBeamMesh.visible = false;
    }

    // Update Central Black Hole Singularity, Multi-Layer Accretion Disks & Lensing Ring
    const showCore = phase === 'warning' || phase === 'pulling' || phase === 'collapse';
    this.blackHoleGroup.visible = showCore;
    if (showCore) {
      this.blackHoleGroup.position.set(0, coreY, 0);
      const scalePulse = phase === 'pulling' ? 1.0 + Math.sin(time * 14) * 0.06 : 1.0;
      const r = Math.max(0.12, coreRadius * scalePulse);
      this.coreSphere.scale.setScalar(r);
      this.photonHalo.scale.setScalar(r);
      this.photonHaloMat.opacity = phase === 'pulling' ? 0.45 + pull * 0.32 : 0.26;

      this.lensingRing.scale.setScalar(r * 1.1);
      this.lensingRing.rotation.z = -time * (phase === 'pulling' ? 3.5 : 1.4);
      this.lensingRing.rotation.y = Math.sin(time * 0.8) * 0.18;
      this.lensingRingMat.opacity = phase === 'collapse' ? (1 - progress) * 0.78 : 0.65 + pull * 0.25;

      const diskScale = phase === 'pulling' ? 0.88 + pull * 0.62 : Math.max(0.25, r * 0.92);
      this.accretionInner.scale.setScalar(diskScale);
      this.accretionOuter.scale.setScalar(diskScale);
      this.accretionInner.rotation.z = time * (phase === 'pulling' ? 5.8 : 2.6);
      this.accretionOuter.rotation.z = -time * (phase === 'pulling' ? 3.6 : 1.6);
      this.accretionInnerMat.opacity = phase === 'collapse' ? (1 - progress) * 0.9 : 0.88;
      this.accretionOuterMat.opacity = phase === 'collapse' ? (1 - progress) * 0.64 : 0.64;
    }

    if (phase === 'collapse') {
      this.collapseRing.visible = true;
      const waveScale = 0.9 + progress * 11.4;
      this.collapseRing.scale.set(waveScale, waveScale, 1);
      this.collapseRing.position.y = Math.max(0.18, BLACK_HOLE_CORE_Y * (1 - progress * 0.75));
      this.collapseRingMat.opacity = Math.max(0, (1 - progress) * 0.82);
    } else {
      this.collapseRing.visible = false;
    }

    const showStreams = phase === 'pulling' || (phase === 'warning' && progress > 0.35);
    this.streamGroup.visible = showStreams;
    if (showStreams) {
      const speedMult = phase === 'pulling' ? 1.0 + pull * 1.45 : 0.45;
      for (const p of this.streamParticles) {
        p.radius -= p.speed * speedMult * dt;
        p.angle += (1.5 + 3.4 / Math.max(0.9, p.radius)) * speedMult * dt;
        if (p.radius < 0.68) {
          p.radius = 8.4 + Math.random() * 3.6;
          p.angle = Math.random() * Math.PI * 2;
          p.yOffset = (Math.random() - 0.5) * 3.4;
        }
        const t = Math.min(1, p.radius / 10.5);
        const px = Math.cos(p.angle) * p.radius;
        const pz = Math.sin(p.angle) * p.radius;
        const py = coreY + p.yOffset * t - (1 - t) * 0.15;
        p.mesh.position.set(px, Math.max(0.15, py), pz);
        p.mesh.rotation.x = time * 4 + p.angle;
        p.mesh.rotation.y = time * 5;
        const s = p.baseScale * (0.45 + t * 0.75) * (phase === 'pulling' ? 1.0 : 0.65);
        p.mesh.scale.setScalar(s);
      }
    }
  }
}
