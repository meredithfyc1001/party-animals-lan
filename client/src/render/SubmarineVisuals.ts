import * as THREE from 'three';
import {
  SUBMARINE_BOW_PLATFORM_X,
  SUBMARINE_BOW_PLATFORM_Y,
  SUBMARINE_HALF_X,
  SUBMARINE_HALF_Z,
  SUBMARINE_HULL_THICKNESS,
  SUBMARINE_RAMP_HALF_Z,
  SUBMARINE_RAMP_OUTER_X,
  SUBMARINE_TOWER_HALF_X,
  SUBMARINE_TOWER_HALF_Z,
  SUBMARINE_TOWER_HEIGHT,
  SUBMARINE_VENT_POSITIONS,
  SUBMARINE_VENT_RADIUS,
  SUBMARINE_WATER_Y,
} from '@shared/constants';
import type { SubmarineSnapshot } from '@shared/protocol';

let cachedSearchlightBeamTex: THREE.CanvasTexture | null = null;

/** Module-level cached 128x128 soft distance-fading gradient for coastal lighthouse beam */
function getSearchlightBeamTexture(): THREE.CanvasTexture {
  if (cachedSearchlightBeamTex) return cachedSearchlightBeamTex;
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, s);
  g.addColorStop(0.0, 'rgba(255, 245, 190, 0.95)');
  g.addColorStop(0.45, 'rgba(255, 240, 170, 0.36)');
  g.addColorStop(1.0, 'rgba(255, 235, 160, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedSearchlightBeamTex = tex;
  return tex;
}

interface VentVisual {
  id: string;
  group: THREE.Group;
  hatch: THREE.Mesh;
  ringMat: THREE.MeshStandardMaterial;
  steamColumn: THREE.Group;
  steamPuffs: THREE.Mesh[];
}

function createSubmarineDeckTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  // Logical 2048x1024 layout rendered cleanly at lightweight 1024x512 (bump 512x256)
  const w = 2048;
  const h = 1024;
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  const bw = 1024;
  const bh = 512;
  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 256;
  const bCtx = b.getContext('2d')!;
  bCtx.scale(0.5, 0.5);
  const sx = bw / w;
  const sy = bh / h;

  // Base tactical matte charcoal-navy anti-slip submarine steel
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#232B38');
  bg.addColorStop(0.5, '#2C3645');
  bg.addColorStop(1, '#202834');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, bw, bh);

  // Welded steel hull plates + corner rivets
  const cols = 16;
  const rows = 8;
  const pw = w / cols;
  const ph = h / rows;
  for (let gx = 0; gx < cols; gx++) {
    for (let gy = 0; gy < rows; gy++) {
      const px = gx * pw;
      const py = gy * ph;
      const shade = (gx + gy) % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
      ctx.fillStyle = shade;
      ctx.fillRect(px + 2, py + 2, pw - 4, ph - 4);

      ctx.strokeStyle = 'rgba(10, 15, 22, 0.72)';
      ctx.lineWidth = 3;
      ctx.strokeRect(px, py, pw, ph);

      // Subtle diamond anti-slip hatch lines
      ctx.strokeStyle = 'rgba(180, 210, 240, 0.045)';
      ctx.lineWidth = 1.5;
      for (let d = 16; d < pw; d += 24) {
        ctx.beginPath();
        ctx.moveTo(px + d, py + 6);
        ctx.lineTo(px + d - 14, py + ph - 6);
        ctx.stroke();
      }

      // Rivet dots around plate perimeter
      ctx.fillStyle = 'rgba(160, 182, 205, 0.42)';
      bCtx.fillStyle = '#D8D8D8';
      const rivetOffsets = [
        [10, 10],
        [pw - 10, 10],
        [10, ph - 10],
        [pw - 10, ph - 10],
        [pw * 0.5, 10],
        [pw * 0.5, ph - 10],
      ];
      for (const [rx, ry] of rivetOffsets) {
        ctx.beginPath();
        ctx.arc(px + rx, py + ry, 3.2, 0, Math.PI * 2);
        ctx.fill();
        bCtx.beginPath();
        bCtx.arc((px + rx) * sx, (py + ry) * sy, 2.2, 0, Math.PI * 2);
        bCtx.fill();
      }
    }
  }

  // Yellow-black caution stripes along port & starboard deck edges
  const stripeH = 38;
  for (const syPos of [0, h - stripeH]) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, syPos, w, stripeH);
    ctx.clip();
    ctx.fillStyle = '#F5B700';
    ctx.fillRect(0, syPos, w, stripeH);
    ctx.fillStyle = '#1C222B';
    for (let x = -60; x < w + 60; x += 56) {
      ctx.beginPath();
      ctx.moveTo(x, syPos);
      ctx.lineTo(x + 28, syPos);
      ctx.lineTo(x + 4, syPos + stripeH);
      ctx.lineTo(x - 24, syPos + stripeH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Center white tactical centerline & hull designation PA-04
  ctx.strokeStyle = 'rgba(240, 248, 255, 0.55)';
  ctx.lineWidth = 8;
  ctx.setLineDash([42, 28]);
  ctx.beginPath();
  ctx.moveTo(120, h * 0.5);
  ctx.lineTo(w - 120, h * 0.5);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.font = '900 72px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PA-04', w * 0.14, h * 0.5);
  ctx.fillText('PA-04', w * 0.86, h * 0.5);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/**
 * 2K Procedural 3D Visuals for 《深海潜艇》(Submarine Deck):
 * - Streamlined nuclear submarine hull with 2K riveted anti-slip black steel deck, diving planes & glowing red navigation lights
 * - Central elevated Conning Tower with side steel stairs/ramps, yellow grab-able lifesaving railings, rotating radar & periscope
 * - 4 glowing Missile Silo hatches with dramatic red warning rings & rising white high-pressure steam jet plumes
 * - Animated deep-sea ocean surface with cruising white bow & stern foam wakes!
 */
export class SubmarineVisuals {
  public readonly group = new THREE.Group();
  private hullGroup = new THREE.Group();
  private radarPivot = new THREE.Group();
  private periscopePivot = new THREE.Group();
  private alarmLightMat: THREE.MeshStandardMaterial;
  private vents: VentVisual[] = [];
  private seaMesh: THREE.Mesh;
  private seaPosAttr: THREE.BufferAttribute;
  private seaBaseZ: Float32Array;
  private wakeFoamMeshes: THREE.Mesh[] = [];
  private lighthouseBeamPivot: THREE.Group;
  private navBlinkLights: Array<{ mat: THREE.MeshBasicMaterial; baseColor: THREE.Color }> = [];
  private distantBuoys: THREE.Group[] = [];
  private seagulls: Array<{
    group: THREE.Group;
    wingL: THREE.Mesh;
    wingR: THREE.Mesh;
    centerX: number;
    centerZ: number;
    orbitR: number;
    baseY: number;
    speed: number;
    phase: number;
  }> = [];
  private lowQuality = true;
  private waveUpdateAccum = 0;

  constructor(maxAnisotropy = 8) {
    this.group.visible = false;
    this.group.add(this.hullGroup);

    const { map: deckTex, bumpMap: deckBump } = createSubmarineDeckTextures(maxAnisotropy);
    const deckMat = new THREE.MeshStandardMaterial({
      map: deckTex,
      bumpMap: deckBump,
      bumpScale: 0.032,
      roughness: 0.54,
      metalness: 0.42,
    });
    const hullMat = new THREE.MeshStandardMaterial({
      color: '#1E2733',
      roughness: 0.48,
      metalness: 0.52,
    });
    const redAntiFoulingMat = new THREE.MeshStandardMaterial({
      color: '#9D2B2E',
      roughness: 0.62,
      metalness: 0.2,
    });
    const towerMat = new THREE.MeshStandardMaterial({
      color: '#2B3646',
      roughness: 0.44,
      metalness: 0.5,
    });
    const railYellowMat = new THREE.MeshStandardMaterial({
      color: '#FFC300',
      emissive: '#996A00',
      emissiveIntensity: 0.16,
      roughness: 0.35,
      metalness: 0.4,
    });
    const rampMat = new THREE.MeshStandardMaterial({
      color: '#3A4658',
      roughness: 0.55,
      metalness: 0.42,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: '#D4E2F0',
      roughness: 0.2,
      metalness: 0.85,
    });
    this.alarmLightMat = new THREE.MeshStandardMaterial({
      color: '#FF3B30',
      emissive: '#FF2A2A',
      emissiveIntensity: 0.25,
      roughness: 0.2,
    });

    // 1. Main Submarine Deck Box (exact physics footprint 22.5m x 11.5m, top at y = 0)
    const deckW = SUBMARINE_HALF_X * 2;
    const deckD = SUBMARINE_HALF_Z * 2;
    const mainDeck = new THREE.Mesh(
      new THREE.BoxGeometry(deckW, SUBMARINE_HULL_THICKNESS, deckD),
      [hullMat, hullMat, deckMat, redAntiFoulingMat, hullMat, hullMat]
    );
    mainDeck.position.set(0, -SUBMARINE_HULL_THICKNESS * 0.5, 0);
    mainDeck.receiveShadow = true;
    mainDeck.castShadow = true;
    this.hullGroup.add(mainDeck);

    // Streamlined submarine rounded lower hull & rounded bow/stern nose cones!
    // Calibrated so the highest point of every lower-hull mesh stays strictly below y <= -0.10 (never clips y = 0 deck!)
    const hullCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(SUBMARINE_HALF_Z, SUBMARINE_HALF_Z, deckW * 0.94, 24),
      hullMat
    );
    hullCyl.rotation.z = Math.PI / 2;
    // After rotation.z = PI/2, local X maps to world Y: worldYRadius = 5.75 * 0.32 = 1.84m -> top = -1.94 + 1.84 = -0.10m
    hullCyl.scale.set(0.32, 1.0, 1.01);
    hullCyl.position.set(0, -1.94, 0);
    this.hullGroup.add(hullCyl);

    for (const side of [-1, 1]) {
      const nose = new THREE.Mesh(new THREE.SphereGeometry(SUBMARINE_HALF_Z * 0.98, 20, 14), hullMat);
      // worldYRadius = 5.635 * 0.30 = 1.6905m -> top = -1.80 + 1.6905 = -0.1095m (strictly below deck!)
      nose.scale.set(0.52, 0.3, 1.01);
      nose.position.set(side * (SUBMARINE_HALF_X - 0.15), -1.8, 0);
      this.hullGroup.add(nose);

      // Hydroplane side diving fins near bow/stern (strictly underwater/below deck)
      const fin = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, 2.2), hullMat);
      fin.position.set(side * 8.6, -0.95, SUBMARINE_HALF_Z + 0.85);
      fin.rotation.y = side * 0.18;
      const fin2 = fin.clone();
      fin2.position.z = -(SUBMARINE_HALF_Z + 0.85);
      fin2.rotation.y = -side * 0.18;
      this.hullGroup.add(fin, fin2);
    }

    // Grab-able yellow perimeter rim bars flush with each deck section (never protruding above surface!)
    const rimRadius = 0.09;
    const midDeckRimLen = SUBMARINE_BOW_PLATFORM_X * 2;
    const endW = SUBMARINE_HALF_X - SUBMARINE_BOW_PLATFORM_X;
    const endCenterX = SUBMARINE_BOW_PLATFORM_X + endW * 0.5;

    const rimGeoX = new THREE.CylinderGeometry(rimRadius, rimRadius, midDeckRimLen, 10);
    const endRimGeoX = new THREE.CylinderGeometry(rimRadius, rimRadius, endW, 10);
    for (const sz of [-SUBMARINE_HALF_Z, SUBMARINE_HALF_Z]) {
      const midBar = new THREE.Mesh(rimGeoX, railYellowMat);
      midBar.rotation.z = Math.PI / 2;
      midBar.position.set(0, -rimRadius, sz);
      this.hullGroup.add(midBar);

      for (const side of [-1, 1]) {
        const endBar = new THREE.Mesh(endRimGeoX, railYellowMat);
        endBar.rotation.z = Math.PI / 2;
        endBar.position.set(side * endCenterX, SUBMARINE_BOW_PLATFORM_Y - rimRadius, sz);
        this.hullGroup.add(endBar);
      }
    }
    const rimGeoZ = new THREE.CylinderGeometry(rimRadius, rimRadius, deckD, 10);
    for (const sx of [-SUBMARINE_HALF_X, SUBMARINE_HALF_X]) {
      const bar = new THREE.Mesh(rimGeoZ, railYellowMat);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(sx, SUBMARINE_BOW_PLATFORM_Y - rimRadius, 0);
      this.hullGroup.add(bar);
    }

    // 2. Raised Fore & Aft Wave-Guard Platforms (+0.55m for |x| in [7.8, 11.25]) + 1:1 aligned transition ramps
    const bowRampRun = 1.05;
    const bowRampLen = Math.hypot(bowRampRun, SUBMARINE_BOW_PLATFORM_Y);
    const bowRampAngle = Math.atan2(SUBMARINE_BOW_PLATFORM_Y, bowRampRun);
    const bowRampThick = 0.24;
    for (const side of [-1, 1]) {
      const plat = new THREE.Mesh(
        new THREE.BoxGeometry(endW, SUBMARINE_BOW_PLATFORM_Y, deckD),
        [hullMat, hullMat, deckMat, hullMat, hullMat, hullMat]
      );
      plat.position.set(side * endCenterX, SUBMARINE_BOW_PLATFORM_Y * 0.5, 0);
      plat.receiveShadow = true;
      plat.castShadow = true;
      this.hullGroup.add(plat);

      const bRamp = new THREE.Mesh(
        new THREE.BoxGeometry(bowRampLen, bowRampThick, (SUBMARINE_HALF_Z - 0.08) * 2),
        rampMat
      );
      bRamp.position.set(
        side * (SUBMARINE_BOW_PLATFORM_X - bowRampRun * 0.5 + bowRampThick * 0.5 * Math.sin(bowRampAngle)),
        SUBMARINE_BOW_PLATFORM_Y * 0.5 - bowRampThick * 0.5 * Math.cos(bowRampAngle),
        0
      );
      bRamp.rotation.z = side * bowRampAngle;
      bRamp.receiveShadow = true;
      this.hullGroup.add(bRamp);
    }

    // 3. Central Elevated Conning Tower (+1.9m) + Dual Walkable Side Ramps!
    const towerW = SUBMARINE_TOWER_HALF_X * 2;
    const towerD = SUBMARINE_TOWER_HALF_Z * 2;
    const towerBody = new THREE.Mesh(
      new THREE.BoxGeometry(towerW, SUBMARINE_TOWER_HEIGHT, towerD),
      [towerMat, towerMat, deckMat, towerMat, towerMat, towerMat]
    );
    towerBody.position.set(0, SUBMARINE_TOWER_HEIGHT * 0.5, 0);
    towerBody.castShadow = true;
    towerBody.receiveShadow = true;
    this.hullGroup.add(towerBody);

    // Bridge glowing viewport windows on the front & back faces of the Conning Tower
    const winMat = new THREE.MeshStandardMaterial({
      color: '#5CE1FF',
      emissive: '#38BDF8',
      emissiveIntensity: 0.72,
      roughness: 0.15,
    });
    for (const sz of [-SUBMARINE_TOWER_HALF_Z - 0.02, SUBMARINE_TOWER_HALF_Z + 0.02]) {
      for (const wx of [-1.2, 0, 1.2]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.34, 0.06), winMat);
        win.position.set(wx, 1.28, sz);
        this.hullGroup.add(win);
      }
    }

    // Dual Side Ramps with bright grip treads (exact 1:1 alignment with Rapier ramp colliders!)
    const rampRun = SUBMARINE_RAMP_OUTER_X - SUBMARINE_TOWER_HALF_X;
    const rampLen = Math.hypot(rampRun, SUBMARINE_TOWER_HEIGHT);
    const rampAngle = Math.atan2(SUBMARINE_TOWER_HEIGHT, rampRun);
    const rampThick = 0.32;
    for (const side of [-1, 1]) {
      const rampGroup = new THREE.Group();
      rampGroup.position.set(
        side * (SUBMARINE_TOWER_HALF_X + rampRun * 0.5 - rampThick * 0.5 * Math.sin(rampAngle)),
        SUBMARINE_TOWER_HEIGHT * 0.5 - rampThick * 0.5 * Math.cos(rampAngle),
        0
      );
      rampGroup.rotation.z = -side * rampAngle;

      const rampMesh = new THREE.Mesh(
        new THREE.BoxGeometry(rampLen, rampThick, SUBMARINE_RAMP_HALF_Z * 2),
        rampMat
      );
      rampMesh.receiveShadow = true;
      rampMesh.castShadow = true;
      rampGroup.add(rampMesh);

      // Flush yellow safety tread stripes on the ramp so players spot the climb path immediately!
      for (let t = -3; t <= 3; t++) {
        const tread = new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 0.014, SUBMARINE_RAMP_HALF_Z * 1.85),
          railYellowMat
        );
        tread.position.set(t * 0.42, rampThick * 0.5 + 0.007, 0);
        rampGroup.add(tread);
      }
      this.hullGroup.add(rampGroup);
    }

    // 4. Conning Tower Lifesaving Grab Railings (yellow handrails along N/S and outer E/W flanks, leaving ramp openings clear!)
    const railH = 0.62;
    const railTopY = SUBMARINE_TOWER_HEIGHT + railH;
    const postGeo = new THREE.CylinderGeometry(0.055, 0.06, railH, 10);
    const addRailSegment = (x1: number, z1: number, x2: number, z2: number) => {
      const len = Math.hypot(x2 - x1, z2 - z1);
      const midX = (x1 + x2) * 0.5;
      const midZ = (z1 + z2) * 0.5;
      const ang = Math.atan2(x2 - x1, z2 - z1);
      for (const yOff of [railTopY, SUBMARINE_TOWER_HEIGHT + railH * 0.52]) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, len, 10), railYellowMat);
        bar.position.set(midX, yOff, midZ);
        bar.rotation.x = Math.PI / 2;
        bar.rotation.z = -ang;
        bar.castShadow = true;
        this.hullGroup.add(bar);
      }
      for (const [px, pz] of [
        [x1, z1],
        [x2, z2],
      ]) {
        const post = new THREE.Mesh(postGeo, railYellowMat);
        post.position.set(px, SUBMARINE_TOWER_HEIGHT + railH * 0.5, pz);
        post.castShadow = true;
        this.hullGroup.add(post);
      }
    };
    const rx = SUBMARINE_TOWER_HALF_X - 0.1;
    const rz = SUBMARINE_TOWER_HALF_Z - 0.1;
    addRailSegment(-rx, -rz, rx, -rz); // North full railing
    addRailSegment(-rx, rz, rx, rz); // South full railing
    addRailSegment(-rx, -rz, -rx, -SUBMARINE_RAMP_HALF_Z - 0.12); // West-North wing
    addRailSegment(-rx, SUBMARINE_RAMP_HALF_Z + 0.12, -rx, rz); // West-South wing
    addRailSegment(rx, -rz, rx, -SUBMARINE_RAMP_HALF_Z - 0.12); // East-North wing
    addRailSegment(rx, SUBMARINE_RAMP_HALF_Z + 0.12, rx, rz); // East-South wing

    // 5. Rotating Periscope, Radar Scanner & Flashing Dive-Alarm Beacon on Tower Mast!
    const mastBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.5, 16), towerMat);
    mastBase.position.set(0, SUBMARINE_TOWER_HEIGHT + 0.75, -1.65);
    mastBase.castShadow = true;
    this.hullGroup.add(mastBase);

    const alarmBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), this.alarmLightMat);
    alarmBeacon.position.set(0, SUBMARINE_TOWER_HEIGHT + 1.58, -1.65);
    this.hullGroup.add(alarmBeacon);

    this.periscopePivot.position.set(-0.55, SUBMARINE_TOWER_HEIGHT + 1.45, -1.65);
    const periTube = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.35, 12), chromeMat);
    periTube.position.y = 0.45;
    const periHead = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.36), chromeMat);
    periHead.position.set(0, 1.15, 0.1);
    const periLens = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 12), winMat);
    periLens.rotation.x = Math.PI / 2;
    periLens.position.set(0, 1.15, 0.29);
    this.periscopePivot.add(periTube, periHead, periLens);
    this.hullGroup.add(this.periscopePivot);

    this.radarPivot.position.set(0.65, SUBMARINE_TOWER_HEIGHT + 1.55, -1.65);
    const radarMast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.75, 10), chromeMat);
    radarMast.position.y = 0.25;
    const radarBar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 0.14), railYellowMat);
    radarBar.position.y = 0.65;
    this.radarPivot.add(radarMast, radarBar);
    this.hullGroup.add(this.radarPivot);

    // 6. Four Circular Missile Silo Steam Vent Hatches + Steam Jet Particle Columns!
    const puffGeo = new THREE.SphereGeometry(0.45, 12, 10);
    for (const vp of SUBMARINE_VENT_POSITIONS) {
      const vg = new THREE.Group();
      vg.position.set(vp.x, 0.03, vp.z);

      const ringMat = new THREE.MeshStandardMaterial({
        color: '#F5B700',
        emissive: '#FF2A2A',
        emissiveIntensity: 0.0,
        roughness: 0.38,
        metalness: 0.45,
      });
      const siloRim = new THREE.Mesh(
        new THREE.TorusGeometry(SUBMARINE_VENT_RADIUS, 0.11, 10, 28),
        ringMat
      );
      siloRim.rotation.x = Math.PI / 2;

      const hatch = new THREE.Mesh(
        new THREE.CylinderGeometry(SUBMARINE_VENT_RADIUS * 0.88, SUBMARINE_VENT_RADIUS * 0.88, 0.08, 24),
        towerMat
      );
      hatch.receiveShadow = true;

      // High-pressure white steam plume column
      const steamColumn = new THREE.Group();
      steamColumn.visible = false;
      const steamPuffs: THREE.Mesh[] = [];
      for (let i = 0; i < 8; i++) {
        const pm = new THREE.Mesh(
          puffGeo,
          new THREE.MeshBasicMaterial({
            color: '#F2FAFF',
            transparent: true,
            opacity: 0.78,
            depthWrite: false,
          })
        );
        pm.position.set(0, 0.4 + i * 0.65, 0);
        steamColumn.add(pm);
        steamPuffs.push(pm);
      }

      vg.add(siloRim, hatch, steamColumn);
      this.hullGroup.add(vg);
      this.vents.push({ id: vp.id, group: vg, hatch, ringMat, steamColumn, steamPuffs });
    }

    // 7. Animated Deep-Sea Ocean Surface + Cruising Bow/Stern Foam Wake!
    // Lightweight 18x18 grid (361 verts vs 1,681) with frame-rate-friendly wave updates
    const seaGeo = new THREE.PlaneGeometry(160, 160, 18, 18);
    this.seaPosAttr = seaGeo.attributes.position as THREE.BufferAttribute;
    this.seaBaseZ = new Float32Array(this.seaPosAttr.count);
    for (let i = 0; i < this.seaPosAttr.count; i++) {
      this.seaBaseZ[i] = this.seaPosAttr.getZ(i);
    }
    const seaMat = new THREE.MeshStandardMaterial({
      color: '#0C4F7A',
      emissive: '#052742',
      emissiveIntensity: 0.35,
      roughness: 0.22,
      metalness: 0.18,
      transparent: true,
      opacity: 0.84,
    });
    this.seaMesh = new THREE.Mesh(seaGeo, seaMat);
    this.seaMesh.rotation.x = -Math.PI / 2;
    this.seaMesh.position.y = SUBMARINE_WATER_Y;
    this.seaMesh.receiveShadow = true;
    this.group.add(this.seaMesh);

    // Cruising V-shaped white foam wake strips trailing along submarine flanks
    const foamMat = new THREE.MeshBasicMaterial({
      color: '#E6F7FF',
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    for (const sideZ of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const foam = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.85, 16), foamMat);
        foam.rotation.x = -Math.PI / 2;
        foam.userData = { sideZ, idx: i };
        this.group.add(foam);
        this.wakeFoamMeshes.push(foam);
      }
    }

    // 8. Distant Open-Sea Coastal Diorama (Strictly in -Z & ±X 42m~85m, ZERO +Z camera obstruction!)
    const oceanDiorama = new THREE.Group();
    const rockDarkMat = new THREE.MeshStandardMaterial({
      color: '#2B4961',
      roughness: 0.9,
      flatShading: true,
    });
    const rockMidMat = new THREE.MeshStandardMaterial({
      color: '#3B627D',
      roughness: 0.88,
      flatShading: true,
    });
    const lhRedMat = new THREE.MeshStandardMaterial({ color: '#E63946', roughness: 0.52 });
    const lhWhiteMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.55 });
    const lhLanternMat = new THREE.MeshBasicMaterial({ color: '#FFF4B8' });
    const shipHullMat = new THREE.MeshStandardMaterial({
      color: '#334659',
      roughness: 0.65,
      flatShading: true,
    });

    const addReefIsland = (
      x: number,
      z: number,
      peaks: Array<[number, number, number, number]>
    ) => {
      const ig = new THREE.Group();
      ig.position.set(x, SUBMARINE_WATER_Y - 0.3, z);
      peaks.forEach(([px, pz, rad, h], idx) => {
        const crag = new THREE.Mesh(
          new THREE.ConeGeometry(rad, h, 6),
          idx % 2 === 0 ? rockDarkMat : rockMidMat
        );
        crag.position.set(px, h * 0.42, pz);
        crag.rotation.y = idx * 0.9;
        ig.add(crag);
      });
      oceanDiorama.add(ig);
      return ig;
    };

    // Misty archipelago rocky islets around -Z and ±X (framed visibly inside combat & lobby horizon!)
    const lhIsland = addReefIsland(-25, -28, [
      [0, 0, 5.4, 3.2],
      [-3.8, 1.5, 3.2, 2.4],
      [4.0, -1.2, 3.5, 2.1],
    ]);
    addReefIsland(32, -38, [
      [0, 0, 7.2, 5.5],
      [-5.2, 1.8, 4.4, 3.6],
      [5.0, -1.2, 4.8, 4.1],
    ]);
    addReefIsland(2, -46, [
      [-7.5, 1, 6.8, 5.2],
      [0, -2, 8.8, 7.2],
      [8.2, 1.5, 6.2, 4.8],
    ]);
    addReefIsland(-42, -12, [
      [0, 0, 5.6, 4.8],
      [3.0, -2.5, 3.8, 3.2],
    ]);
    addReefIsland(44, -14, [
      [0, 0, 5.8, 4.6],
      [-3.2, -2.4, 4.0, 3.1],
    ]);

    // 8a. Red-White Striped Coastal Lighthouse + Rotating Volumetric Pale-Yellow Searchlight Cones!
    const lhGroup = new THREE.Group();
    lhGroup.position.set(0, 1.8, 0);
    const segHeights: [number, number, number, THREE.Material][] = [
      [1.25, 1.48, 1.65, lhWhiteMat],
      [1.08, 1.25, 1.45, lhRedMat],
      [0.94, 1.08, 1.4, lhWhiteMat],
      [0.82, 0.94, 1.25, lhRedMat],
    ];
    let curY = 0;
    for (const [rt, rb, h, mat] of segHeights) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 12), mat);
      seg.position.y = curY + h * 0.5;
      lhGroup.add(seg);
      curY += h;
    }
    const gallery = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.05, 0.34, 12), rockDarkMat);
    gallery.position.y = curY + 0.16;
    const lanternGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.74, 0.78, 1.2, 12),
      lhLanternMat
    );
    lanternGlass.position.y = curY + 0.9;
    const lhDome = new THREE.Mesh(new THREE.ConeGeometry(1.08, 1.25, 12), lhRedMat);
    lhDome.position.y = curY + 2.05;

    // Twin sweeping pale-yellow searchlight beams with smooth distance fade
    this.lighthouseBeamPivot = new THREE.Group();
    this.lighthouseBeamPivot.position.y = curY + 0.9;
    const beamMat = new THREE.MeshBasicMaterial({
      map: getSearchlightBeamTexture(),
      color: '#FFF2B2',
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beamGeo = new THREE.ConeGeometry(3.4, 30, 14, 1, true);
    for (const dir of [-1, 1]) {
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.rotation.z = dir * (Math.PI / 2 - 0.12);
      beam.position.set(dir * 15.2, -1.6, 0);
      this.lighthouseBeamPivot.add(beam);
    }
    lhGroup.add(gallery, lanternGlass, lhDome, this.lighthouseBeamPivot);
    lhIsland.add(lhGroup);

    // 8b. Distant Escort Naval Frigate Silhouette with Blinking Navigation Lights (Back-Right)
    const shipGroup = new THREE.Group();
    shipGroup.position.set(25, SUBMARINE_WATER_Y + 0.2, -26);
    shipGroup.rotation.y = -0.32;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.5, 2.6), shipHullMat);
    hull.position.y = 0.6;
    const bow = new THREE.Mesh(new THREE.ConeGeometry(1.35, 3.1, 4), shipHullMat);
    bow.rotation.z = -Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.scale.set(1.0, 1.0, 0.72);
    bow.position.set(7.2, 0.65, 0);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.0, 1.9), rockMidMat);
    bridge.position.set(0.6, 2.1, 0);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 3.2, 8), shipHullMat);
    mast.position.set(1.0, 4.5, 0);
    const mastLightMat = new THREE.MeshBasicMaterial({ color: '#FFF7D6' });
    const portLightMat = new THREE.MeshBasicMaterial({ color: '#FF4D5E' });
    this.navBlinkLights.push(
      { mat: mastLightMat, baseColor: new THREE.Color('#FFF7D6') },
      { mat: portLightMat, baseColor: new THREE.Color('#FF4D5E') }
    );
    const mastLamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), mastLightMat);
    mastLamp.position.set(1.0, 6.2, 0);
    const portLamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), portLightMat);
    portLamp.position.set(1.0, 2.8, 1.05);
    shipGroup.add(hull, bow, bridge, mast, mastLamp, portLamp);
    oceanDiorama.add(shipGroup);

    // 8c. Distant Navigation Buoys with Blinking Beacons
    const buoyCoords: [number, number, string][] = [
      [-18, -17, '#FF5964'],
      [19, -16, '#2EC4B6'],
    ];
    buoyCoords.forEach(([bx, bz, col], idx) => {
      const bg = new THREE.Group();
      bg.position.set(bx, SUBMARINE_WATER_Y + 0.05, bz);
      const bBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.58, 1.05, 10),
        idx === 0 ? lhRedMat : rockMidMat
      );
      bBody.position.y = 0.4;
      const bMast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 1.5, 6), lhWhiteMat);
      bMast.position.y = 1.5;
      const bLampMat = new THREE.MeshBasicMaterial({ color: col });
      this.navBlinkLights.push({ mat: bLampMat, baseColor: new THREE.Color(col) });
      const bLamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), bLampMat);
      bLamp.position.y = 2.35;
      bg.add(bBody, bMast, bLamp);
      bg.userData = { phase: idx * 2.2 };
      oceanDiorama.add(bg);
      this.distantBuoys.push(bg);
    });

    // 8d. Minimalist Circling V-Shaped Distant Seagulls wheeling over -Z sea
    const gullMat = new THREE.MeshBasicMaterial({
      color: '#F4FAFF',
      side: THREE.DoubleSide,
    });
    const wingGeo = new THREE.PlaneGeometry(0.88, 0.22);
    const gullSpecs: [number, number, number, number, number][] = [
      [-15, -22, 6.8, 2.4, 0.42],
      [-12, -24, 8.0, 3.2, 0.36],
      [-18, -20, 5.8, 1.9, 0.48],
      [15, -23, 7.2, 2.8, -0.38],
      [19, -25, 8.6, 3.4, -0.32],
    ];
    gullSpecs.forEach(([cx, cz, orbitR, baseY, speed], idx) => {
      const gg = new THREE.Group();
      const wingL = new THREE.Mesh(wingGeo, gullMat);
      wingL.position.x = -0.42;
      wingL.rotation.x = Math.PI / 2;
      const wingR = new THREE.Mesh(wingGeo, gullMat);
      wingR.position.x = 0.42;
      wingR.rotation.x = Math.PI / 2;
      gg.add(wingL, wingR);
      oceanDiorama.add(gg);
      this.seagulls.push({
        group: gg,
        wingL,
        wingR,
        centerX: cx,
        centerZ: cz,
        orbitR,
        baseY,
        speed,
        phase: idx * 1.45,
      });
    });

    oceanDiorama.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
      }
    });
    this.group.add(oceanDiorama);
  }

  setQualityMode(mode: 'high' | 'low'): void {
    this.lowQuality = mode === 'low';
  }

  update(snap: SubmarineSnapshot | undefined, time: number, _dt: number): void {
    const hullY = snap?.hullOffsetY ?? 0;
    const waterY = snap?.waterY ?? SUBMARINE_WATER_Y;
    this.hullGroup.position.y = hullY;

    this.radarPivot.rotation.y = snap ? snap.radarAngle : time * 2.1;
    this.periscopePivot.rotation.y = snap ? snap.periscopeAngle : Math.sin(time * 0.85) * 1.1;

    // Flashing red sonar dive alarm beacon!
    const alarmOn = Boolean(snap?.diveAlarmActive);
    this.alarmLightMat.emissiveIntensity = alarmOn ? 0.55 + 0.85 * Math.abs(Math.sin(time * 9.5)) : 0.2;

    // Update 4 missile silo hatches & high-pressure steam plumes
    const ventMap = new Map(snap?.vents.map((v) => [v.id, v]) ?? []);
    for (const vv of this.vents) {
      const vs = ventMap.get(vv.id);
      if (!vs || vs.state === 'idle') {
        vv.ringMat.color.set('#F5B700');
        vv.ringMat.emissiveIntensity = 0.0;
        vv.hatch.position.y = 0;
        vv.steamColumn.visible = false;
      } else if (vs.state === 'warning') {
        const pulse = 0.5 + 0.5 * Math.sin(time * 24);
        vv.ringMat.color.set('#FF4D4F');
        vv.ringMat.emissiveIntensity = 0.45 + pulse * 0.95;
        // Vibrating pressurized hatch!
        vv.hatch.position.y = 0.04 + Math.sin(time * 55) * 0.04;
        vv.steamColumn.visible = true;
        vv.steamPuffs.forEach((p, idx) => {
          p.visible = idx < 2;
          const phase = (time * 3.5 + idx * 0.5) % 1;
          p.position.set(Math.sin(time * 12 + idx) * 0.2, 0.25 + phase * 1.1, Math.cos(time * 11 + idx) * 0.2);
          p.scale.setScalar(0.35 + phase * 0.45);
          (p.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.45;
        });
      } else {
        // Erupting high-pressure steam jet!
        vv.ringMat.color.set('#FFFFFF');
        vv.ringMat.emissiveIntensity = 1.25;
        vv.hatch.position.y = 0.14;
        vv.steamColumn.visible = true;
        vv.steamPuffs.forEach((p, idx) => {
          p.visible = !this.lowQuality || idx % 2 === 0;
          const phase = (time * 4.8 + idx / vv.steamPuffs.length) % 1;
          const spread = 0.18 + phase * 0.52;
          p.position.set(
            Math.sin(idx * 2.1 + time * 14) * spread,
            0.3 + phase * 5.2,
            Math.cos(idx * 1.7 + time * 13) * spread
          );
          const s = 0.65 + phase * 1.45;
          p.scale.set(s, s * 1.15, s);
          (p.material as THREE.MeshBasicMaterial).opacity = Math.sin(phase * Math.PI) * 0.85;
        });
      }
    }

    // Animate deep-sea waves (throttled to ~15Hz on a lightweight 18x18 grid for smooth FPS!)
    this.seaMesh.position.y = waterY;
    this.waveUpdateAccum += _dt;
    if (this.waveUpdateAccum >= 0.066) {
      this.waveUpdateAccum = 0;
      const count = this.seaPosAttr.count;
      for (let i = 0; i < count; i++) {
        const px = this.seaPosAttr.getX(i);
        const py = this.seaPosAttr.getY(i);
        const wave = Math.sin(px * 0.16 + time * 2.0) * 0.13 + Math.cos(py * 0.18 - time * 1.5) * 0.09;
        this.seaPosAttr.setZ(i, this.seaBaseZ[i] + wave);
      }
      this.seaPosAttr.needsUpdate = true;
    }

    // Animate submarine cruising foam wake along hull edges
    for (const foam of this.wakeFoamMeshes) {
      const sideZ = foam.userData.sideZ as number;
      const idx = foam.userData.idx as number;
      const phase = (time * 0.75 + idx / 6) % 1;
      const fx = SUBMARINE_HALF_X - phase * (SUBMARINE_HALF_X * 2.35);
      const fz = sideZ * (SUBMARINE_HALF_Z + 0.55 + phase * 2.2);
      foam.position.set(fx, waterY + 0.08, fz);
      const scale = 0.65 + phase * 1.9;
      foam.scale.set(scale * 1.6, scale, 1);
      (foam.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.55;
    }

    // Animate distant lighthouse sweeping beam, blinking nav beacons, bobbing buoys & circling seagulls
    this.lighthouseBeamPivot.rotation.y = time * 0.52;
    this.navBlinkLights.forEach(({ mat, baseColor }, idx) => {
      const bright = Math.sin(time * 2.8 + idx * 1.7) > 0.15 ? 1.0 : 0.28;
      mat.color.copy(baseColor).multiplyScalar(bright);
    });
    for (const b of this.distantBuoys) {
      const ph = b.userData.phase as number;
      b.position.y = waterY + 0.05 + Math.sin(time * 1.9 + ph) * 0.16;
      b.rotation.z = Math.sin(time * 1.4 + ph) * 0.12;
    }
    for (const g of this.seagulls) {
      const ang = time * g.speed + g.phase;
      g.group.position.set(
        g.centerX + Math.cos(ang) * g.orbitR,
        g.baseY + Math.sin(time * 1.4 + g.phase) * 0.65,
        g.centerZ + Math.sin(ang) * g.orbitR
      );
      g.group.rotation.y = -ang + (g.speed > 0 ? 0 : Math.PI);
      const flap = 0.28 + Math.sin(time * 6.5 + g.phase * 3) * 0.34;
      g.wingL.rotation.z = -flap;
      g.wingR.rotation.z = flap;
    }
  }
}
