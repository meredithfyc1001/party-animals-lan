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

function createReactorDeckTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Dark metallic brushed lab floor base
  ctx.fillStyle = '#242B3D';
  ctx.fillRect(0, 0, size, size);

  // Subtle interlocking metallic tiles
  const cells = 10;
  const step = size / cells;
  for (let gx = 0; gx < cells; gx++) {
    for (let gy = 0; gy < cells; gy++) {
      ctx.fillStyle = (gx + gy) % 2 === 0 ? '#2A3348' : '#21293B';
      ctx.fillRect(gx * step + 3, gy * step + 3, step - 6, step - 6);
      ctx.strokeStyle = 'rgba(100, 195, 255, 0.14)';
      ctx.lineWidth = 2;
      ctx.strokeRect(gx * step + 4, gy * step + 4, step - 8, step - 8);
    }
  }

  const cx = size / 2;
  const cy = size / 2;

  // Radial power conduits leading from center containment ring to the 4 anchor pillars
  ctx.save();
  ctx.strokeStyle = 'rgba(139, 92, 246, 0.45)';
  ctx.lineWidth = 10;
  for (const a of BLACK_HOLE_ANCHOR_POSITIONS) {
    const px = ((a.x + BLACK_HOLE_HALF_SIZE) / (BLACK_HOLE_HALF_SIZE * 2)) * size;
    const py = ((a.z + BLACK_HOLE_HALF_SIZE) / (BLACK_HOLE_HALF_SIZE * 2)) * size;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(px, py);
    ctx.stroke();

    // Anchor safety pad ring
    ctx.beginPath();
    ctx.arc(px, py, 64, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#38BDF8';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(px, py, 44, 0, Math.PI * 2);
    ctx.setLineDash([12, 10]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#FACC15';
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  // Central Black Hole Reactor Containment Rings
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.19, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.72)';
  ctx.lineWidth = 12;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.12, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(76, 29, 149, 0.55)';
  ctx.fill();
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.06, 0, Math.PI * 2);
  ctx.fillStyle = '#090614';
  ctx.fill();

  // Outer Sci-Fi Yellow/Black Hazard Chevron Border
  const border = 42;
  ctx.save();
  ctx.lineWidth = border;
  ctx.strokeStyle = '#181E2E';
  ctx.strokeRect(border / 2, border / 2, size - border, size - border);
  ctx.strokeStyle = '#F59E0B';
  ctx.setLineDash([34, 34]);
  ctx.lineWidth = 20;
  ctx.strokeRect(border / 2, border / 2, size - border, size - border);
  ctx.restore();

  // Crisp inner cyan trim frame
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
  ctx.lineWidth = 5;
  ctx.strokeRect(border + 6, border + 6, size - (border + 6) * 2, size - (border + 6) * 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Sci-Fi Deep-Space Reactor Lab 《黑洞实验室》(Black Hole Lab) 3D Visuals:
 * - High-tech metallic reactor deck with glowing safety border & climbable edge rails
 * - 4 Iron Chain Anchor Pillars with coiled metallic chains & flashing warning LED rings
 * - Rising pitch-black Singularity Core + dual rotating Accretion Disks + 48 inward gravity stream particles
 * - Collapse shockwave ring & deep-space reactor energy rings in the abyss below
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

  constructor() {
    this.group.visible = false;
    const size = BLACK_HOLE_HALF_SIZE * 2;

    // 1. Metallic Sci-Fi Reactor Deck
    const deckTex = createReactorDeckTexture();
    const topMat = new THREE.MeshStandardMaterial({
      map: deckTex,
      roughness: 0.42,
      metalness: 0.38,
    });
    const sideMat = new THREE.MeshStandardMaterial({
      color: '#1A2133',
      roughness: 0.5,
      metalness: 0.55,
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
      new THREE.CylinderGeometry(BLACK_HOLE_HALF_SIZE * 0.85, BLACK_HOLE_HALF_SIZE * 0.48, 2.2, 8),
      new THREE.MeshStandardMaterial({
        color: '#141929',
        roughness: 0.55,
        metalness: 0.6,
      })
    );
    underHousing.rotation.y = Math.PI / 8;
    underHousing.position.set(0, -BLACK_HOLE_THICKNESS - 1.05, 0);
    this.group.add(underHousing);

    // Climbable glowing sci-fi rim rails along all 4 edges
    const rimMat = new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      emissive: '#0284C7',
      emissiveIntensity: 0.55,
      roughness: 0.3,
      metalness: 0.65,
    });
    const rimRadius = 0.13;
    const barGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, size, 12);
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

    // 2. Four Fixed Iron Chain Anchor Pillars (matching exact server collider coordinates!)
    const steelMat = new THREE.MeshStandardMaterial({
      color: '#64748B',
      roughness: 0.36,
      metalness: 0.72,
    });
    const darkBoltMat = new THREE.MeshStandardMaterial({
      color: '#1E293B',
      roughness: 0.45,
      metalness: 0.78,
    });
    const chainIronMat = new THREE.MeshStandardMaterial({
      color: '#CBD5E1',
      roughness: 0.32,
      metalness: 0.85,
    });

    for (const anchor of BLACK_HOLE_ANCHOR_POSITIONS) {
      const g = new THREE.Group();
      g.position.set(anchor.x, 0, anchor.z);

      // Heavy bolted pedestal base
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(BLACK_HOLE_ANCHOR_RADIUS * 1.48, BLACK_HOLE_ANCHOR_RADIUS * 1.65, 0.2, 8),
        darkBoltMat
      );
      base.position.y = 0.1;
      base.receiveShadow = true;
      base.castShadow = true;
      g.add(base);

      // Main reinforced steel pillar shaft
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(BLACK_HOLE_ANCHOR_RADIUS * 0.92, BLACK_HOLE_ANCHOR_RADIUS, BLACK_HOLE_ANCHOR_HEIGHT - 0.18, 20),
        steelMat
      );
      shaft.position.y = (BLACK_HOLE_ANCHOR_HEIGHT - 0.18) * 0.5 + 0.1;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      g.add(shaft);

      // Coiled Iron Chain Links wrapped tightly around the pillar!
      const linkGeo = new THREE.TorusGeometry(0.11, 0.032, 8, 16);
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

      // Twin glowing LED Status Rings (lower & upper)
      const ledMat = new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: '#38BDF8',
        emissiveIntensity: 1.0,
        roughness: 0.2,
      });
      const ledRingGeo = new THREE.TorusGeometry(BLACK_HOLE_ANCHOR_RADIUS + 0.055, 0.048, 10, 24);
      const ledLow = new THREE.Mesh(ledRingGeo, ledMat);
      ledLow.rotation.x = Math.PI / 2;
      ledLow.position.y = 0.32;
      const ledHigh = new THREE.Mesh(ledRingGeo, ledMat);
      ledHigh.rotation.x = Math.PI / 2;
      ledHigh.position.y = BLACK_HOLE_ANCHOR_HEIGHT - 0.28;
      g.add(ledLow, ledHigh);

      // Top Anchor Beacon Cap
      const capRim = new THREE.Mesh(
        new THREE.CylinderGeometry(BLACK_HOLE_ANCHOR_RADIUS * 1.15, BLACK_HOLE_ANCHOR_RADIUS * 1.05, 0.16, 16),
        darkBoltMat
      );
      capRim.position.y = BLACK_HOLE_ANCHOR_HEIGHT - 0.08;
      const beaconMat = new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: '#38BDF8',
        emissiveIntensity: 1.1,
        roughness: 0.18,
      });
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(BLACK_HOLE_ANCHOR_RADIUS * 0.78, 16, 12),
        beaconMat
      );
      beacon.scale.set(1, 0.65, 1);
      beacon.position.y = BLACK_HOLE_ANCHOR_HEIGHT + 0.04;
      g.add(capRim, beacon);

      // Floor safety pulse halo around the pillar
      const padRingMat = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
      });
      const padRingMesh = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.92, 28), padRingMat);
      padRingMesh.rotation.x = -Math.PI / 2;
      padRingMesh.position.y = 0.03;
      g.add(padRingMesh);

      this.group.add(g);
      this.anchors.push({ group: g, ledMat, beaconMat, padRingMat, padRingMesh });
    }

    // 3. Central Floor Containment Emitter Iris + Warning Column
    this.floorIrisRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.08, 10, 32),
      new THREE.MeshStandardMaterial({
        color: '#A855F7',
        emissive: '#9333EA',
        emissiveIntensity: 0.9,
        roughness: 0.25,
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
      new THREE.CylinderGeometry(0.45, 1.05, BLACK_HOLE_CORE_Y + 0.4, 24, 1, true),
      this.warningBeamMat
    );
    this.warningBeamMesh.position.y = (BLACK_HOLE_CORE_Y + 0.4) * 0.5;
    this.warningBeamMesh.visible = false;
    this.group.add(this.warningBeamMesh);

    // 4. Rising Central Black Hole Singularity + Dual Rotating Accretion Disks
    this.blackHoleGroup = new THREE.Group();
    this.blackHoleGroup.position.set(0, 0.25, 0);
    this.group.add(this.blackHoleGroup);

    // Pitch-black Event Horizon Core
    this.coreSphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.0, 28, 22),
      new THREE.MeshBasicMaterial({ color: '#05020A' })
    );
    this.blackHoleGroup.add(this.coreSphere);

    // Glowing Violet/Magenta Photon Rim Halo
    this.photonHaloMat = new THREE.MeshBasicMaterial({
      color: '#D946EF',
      transparent: true,
      opacity: 0.34,
      side: THREE.BackSide,
      depthWrite: false,
    });
    this.photonHalo = new THREE.Mesh(new THREE.SphereGeometry(1.24, 24, 18), this.photonHaloMat);
    this.blackHoleGroup.add(this.photonHalo);

    // Inner bright plasma accretion disk
    this.accretionInnerMat = new THREE.MeshBasicMaterial({
      color: '#F472B6',
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.accretionInner = new THREE.Mesh(new THREE.RingGeometry(1.18, 2.15, 42), this.accretionInnerMat);
    this.accretionInner.rotation.x = Math.PI / 2 - 0.24;
    this.blackHoleGroup.add(this.accretionInner);

    // Outer tilted violet-cyan swirl disk
    this.accretionOuterMat = new THREE.MeshBasicMaterial({
      color: '#8B5CF6',
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.accretionOuter = new THREE.Mesh(new THREE.RingGeometry(1.85, 3.15, 48), this.accretionOuterMat);
    this.accretionOuter.rotation.x = Math.PI / 2 + 0.28;
    this.blackHoleGroup.add(this.accretionOuter);

    // 5. Collapse Outward Shockwave Ring
    this.collapseRingMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.collapseRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.3, 40), this.collapseRingMat);
    this.collapseRing.rotation.x = -Math.PI / 2;
    this.collapseRing.position.set(0, 0.35, 0);
    this.collapseRing.visible = false;
    this.group.add(this.collapseRing);

    // 6. 48 Inward-Spiraling Gravity Stream Particles
    this.streamGroup = new THREE.Group();
    this.group.add(this.streamGroup);
    const streamGeo = new THREE.OctahedronGeometry(0.14, 0);
    const streamColors = ['#C084FC', '#38BDF8', '#F472B6', '#FDE047'];
    for (let i = 0; i < 48; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: streamColors[i % streamColors.length],
        transparent: true,
        opacity: 0.85,
      });
      const mesh = new THREE.Mesh(streamGeo, mat);
      const radius = 2.0 + Math.random() * 6.8;
      const angle = Math.random() * Math.PI * 2;
      const yOffset = (Math.random() - 0.5) * 3.0;
      this.streamGroup.add(mesh);
      this.streamParticles.push({
        mesh,
        angle,
        radius,
        yOffset,
        speed: 3.5 + Math.random() * 4.5,
        baseScale: 0.55 + Math.random() * 0.85,
      });
    }
    this.streamGroup.visible = false;

    // 7. Deep-Space Reactor Abyss Core & Starfield Below Platform
    const ringColors = ['#38BDF8', '#A855F7', '#0EA5E9'];
    for (let i = 0; i < 3; i++) {
      const rMesh = new THREE.Mesh(
        new THREE.TorusGeometry(6.8 + i * 2.8, 0.14, 10, 48),
        new THREE.MeshBasicMaterial({
          color: ringColors[i],
          transparent: true,
          opacity: 0.32 - i * 0.07,
        })
      );
      rMesh.rotation.x = Math.PI / 2;
      rMesh.position.y = BLACK_HOLE_ABYSS_Y - 1.2 - i * 1.8;
      this.group.add(rMesh);
      this.reactorRings.push(rMesh);
    }

    const starCount = 160;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 14 + Math.random() * 34;
      const theta = Math.random() * Math.PI * 2;
      starPositions[i * 3] = Math.cos(theta) * r;
      starPositions[i * 3 + 1] = -14 + Math.random() * 28;
      starPositions[i * 3 + 2] = Math.sin(theta) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: '#E0F2FE',
      size: 0.24,
      transparent: true,
      opacity: 0.78,
    });
    this.starField = new THREE.Points(starGeo, starMat);
    this.group.add(this.starField);
  }

  update(snap: BlackHoleSnapshot | undefined, time: number, dt: number): void {
    const phase = snap?.phase ?? 'idle';
    const progress = snap?.phaseProgress ?? 0;
    const pull = snap?.pullStrength ?? 0;
    const coreY = snap?.coreY ?? 0.25;
    const coreRadius = snap?.coreRadius ?? 0.2;

    // Ambient reactor abyss rings & slow deep-space starfield drift
    this.reactorRings.forEach((ring, idx) => {
      ring.rotation.z = time * (idx % 2 === 0 ? 0.35 : -0.28) * (1 + pull * 1.8);
    });
    this.starField.rotation.y = time * 0.02;

    // Floor emitter iris spin
    this.floorIrisRing.rotation.z = time * (phase === 'pulling' ? 4.8 : phase === 'warning' ? 2.6 : 0.7);

    // Update 4 Anchor Pillar status LEDs & floor safety rings!
    for (let i = 0; i < this.anchors.length; i++) {
      const a = this.anchors[i];
      if (phase === 'warning') {
        // High-frequency urgent amber/red flashing during warning!
        const flash = Math.sin(time * 22 + i * 0.6) > 0;
        const col = flash ? '#FF3B5C' : '#FACC15';
        a.ledMat.color.set(col);
        a.ledMat.emissive.set(col);
        a.ledMat.emissiveIntensity = flash ? 1.8 : 1.0;
        a.beaconMat.color.set(col);
        a.beaconMat.emissive.set(col);
        a.beaconMat.emissiveIntensity = flash ? 2.0 : 1.0;
        a.padRingMat.color.set(col);
        a.padRingMat.opacity = flash ? 0.62 : 0.24;
        const s = 1.0 + (flash ? 0.22 : 0);
        a.padRingMesh.scale.set(s, s, 1);
      } else if (phase === 'pulling') {
        // Vivid pulsing neon cyan-mint magnetic lifeline glow!
        const pulse = 0.5 + 0.5 * Math.sin(time * 12 + i);
        a.ledMat.color.set('#00F5D4');
        a.ledMat.emissive.set('#00F5D4');
        a.ledMat.emissiveIntensity = 1.2 + pulse * 0.9;
        a.beaconMat.color.set('#00F5D4');
        a.beaconMat.emissive.set('#00F5D4');
        a.beaconMat.emissiveIntensity = 1.4 + pulse * 0.8;
        a.padRingMat.color.set('#00F5D4');
        a.padRingMat.opacity = 0.42 + pulse * 0.28;
        const s = 1.12 + pulse * 0.16;
        a.padRingMesh.scale.set(s, s, 1);
      } else if (phase === 'collapse') {
        a.ledMat.color.set('#E0F2FE');
        a.ledMat.emissive.set('#38BDF8');
        a.ledMat.emissiveIntensity = 1.5 * (1 - progress);
        a.beaconMat.color.set('#E0F2FE');
        a.beaconMat.emissive.set('#38BDF8');
        a.padRingMat.opacity = 0.35 * (1 - progress);
      } else {
        // Calm idle cyan glow
        const breathe = 0.75 + 0.25 * Math.sin(time * 2.4 + i);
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

    // Update central warning containment column
    if (phase === 'warning') {
      this.warningBeamMesh.visible = true;
      this.warningBeamMat.opacity = 0.16 + 0.18 * Math.sin(time * 18) + progress * 0.16;
      this.warningBeamMesh.rotation.y = time * 2.5;
    } else {
      this.warningBeamMesh.visible = false;
    }

    // Update Central Black Hole Singularity & Dual Accretion Disks
    const showCore = phase === 'warning' || phase === 'pulling' || phase === 'collapse';
    this.blackHoleGroup.visible = showCore;
    if (showCore) {
      this.blackHoleGroup.position.set(0, coreY, 0);
      const scalePulse =
        phase === 'pulling' ? 1.0 + Math.sin(time * 14) * 0.06 : 1.0;
      const r = Math.max(0.12, coreRadius * scalePulse);
      this.coreSphere.scale.setScalar(r);
      this.photonHalo.scale.setScalar(r);
      this.photonHaloMat.opacity = phase === 'pulling' ? 0.38 + pull * 0.28 : 0.24;

      const diskScale = phase === 'pulling' ? 0.85 + pull * 0.65 : Math.max(0.25, r * 0.9);
      this.accretionInner.scale.setScalar(diskScale);
      this.accretionOuter.scale.setScalar(diskScale);
      this.accretionInner.rotation.z = time * (phase === 'pulling' ? 6.5 : 2.8);
      this.accretionOuter.rotation.z = -time * (phase === 'pulling' ? 4.2 : 1.8);
      this.accretionInnerMat.opacity = phase === 'collapse' ? (1 - progress) * 0.85 : 0.78;
      this.accretionOuterMat.opacity = phase === 'collapse' ? (1 - progress) * 0.6 : 0.56;
    }

    // Update Collapse Shockwave Ring
    if (phase === 'collapse') {
      this.collapseRing.visible = true;
      const waveScale = 0.8 + progress * 8.2;
      this.collapseRing.scale.set(waveScale, waveScale, 1);
      this.collapseRing.position.y = Math.max(0.18, BLACK_HOLE_CORE_Y * (1 - progress * 0.75));
      this.collapseRingMat.opacity = Math.max(0, (1 - progress) * 0.78);
    } else {
      this.collapseRing.visible = false;
    }

    // Update 48 Inward-Spiraling Gravity Stream Particles during warning & pulling!
    const showStreams = phase === 'pulling' || (phase === 'warning' && progress > 0.35);
    this.streamGroup.visible = showStreams;
    if (showStreams) {
      const speedMult = phase === 'pulling' ? 1.0 + pull * 1.45 : 0.45;
      for (const p of this.streamParticles) {
        p.radius -= p.speed * speedMult * dt;
        p.angle += (1.6 + 3.2 / Math.max(0.9, p.radius)) * speedMult * dt;
        if (p.radius < 0.65) {
          p.radius = 6.2 + Math.random() * 2.8;
          p.angle = Math.random() * Math.PI * 2;
          p.yOffset = (Math.random() - 0.5) * 3.2;
        }
        const t = Math.min(1, p.radius / 7.5);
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
