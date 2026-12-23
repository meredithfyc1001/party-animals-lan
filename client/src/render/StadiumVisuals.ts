import * as THREE from 'three';
import {
  STADIUM_CORNER_CHAMFER,
  STADIUM_GOAL_DEPTH,
  STADIUM_GOAL_HALF_Z,
  STADIUM_GOAL_HEIGHT,
  STADIUM_HALF_X,
  STADIUM_HALF_Z,
  STADIUM_WALL_HEIGHT,
} from '@shared/constants';

function createStadiumPitchTexture(maxAnisotropy: number): THREE.CanvasTexture {
  // Logical 2048x1360 layout rasterized at lightweight 1024x680
  const w = 2048;
  const h = 1360;
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 680;
  const ctx = c.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  // Lush mowed alternating emerald green stadium stripes
  const stripes = 14;
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2FA858' : '#26944B';
    ctx.fillRect(i * sw, 0, sw + 1, h);
  }

  // Subtle turf weave speckles
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  for (let y = 0; y < h; y += 16) {
    ctx.fillRect(0, y, w, 2);
  }

  // Soft Red (-X) and Blue (+X) Penalty Box Floor Tints
  const redGrad = ctx.createLinearGradient(0, 0, w * 0.24, 0);
  redGrad.addColorStop(0, 'rgba(255, 89, 100, 0.34)');
  redGrad.addColorStop(1, 'rgba(255, 89, 100, 0.0)');
  ctx.fillStyle = redGrad;
  ctx.fillRect(0, 0, w * 0.24, h);

  const blueGrad = ctx.createLinearGradient(w, 0, w * 0.76, 0);
  blueGrad.addColorStop(0, 'rgba(53, 167, 255, 0.34)');
  blueGrad.addColorStop(1, 'rgba(53, 167, 255, 0.0)');
  ctx.fillStyle = blueGrad;
  ctx.fillRect(w * 0.76, 0, w * 0.24, h);

  // Crisp glowing white chalk field markings
  const pad = 42;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 14;
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

  // Center halfway line & center kickoff circle
  ctx.beginPath();
  ctx.moveTo(w * 0.5, pad);
  ctx.lineTo(w * 0.5, h - pad);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.5, 195, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.5, 24, 0, Math.PI * 2);
  ctx.fill();

  // Left & Right Penalty Boxes + Goal Areas
  const boxW = 310;
  const boxH = 660;
  ctx.strokeRect(pad, (h - boxH) * 0.5, boxW, boxH);
  ctx.strokeRect(w - pad - boxW, (h - boxH) * 0.5, boxW, boxH);

  // Penalty arcs
  ctx.beginPath();
  ctx.arc(pad + boxW - 55, h * 0.5, 150, -Math.PI * 0.38, Math.PI * 0.38);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w - pad - boxW + 55, h * 0.5, 150, Math.PI * 0.62, Math.PI * 1.38);
  ctx.stroke();

  // Subtle Sci-Fi Hex Grid Ring around center spot
  ctx.strokeStyle = 'rgba(130, 248, 255, 0.45)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.5, 222, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createGoalNetTexture(colorHex: string): THREE.CanvasTexture {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, s, s);
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 5;
  const step = 32;
  for (let i = 0; i <= s; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(s, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Enclosed Sci-Fi Elastic Green Turf Arena for 【⚽ 猛兽电球赛 (Beast Brawl Ball)】:
 * - 22m x 14.5m bright mowed turf field with 2K chalk markings
 * - Rounded chamfered translucent glowing cyan energy rebound walls (ball bounces cleanly!)
 * - Left Red (-X) & Right Blue (+X) 3D goals with metallic posts, crossbars & luminous energy nets
 * - 4 corner floodlight towers lighting up the arena!
 */
export class StadiumVisuals {
  public readonly group = new THREE.Group();
  private wallPulseMats: THREE.MeshBasicMaterial[] = [];
  private redNetMat: THREE.MeshBasicMaterial;
  private blueNetMat: THREE.MeshBasicMaterial;

  constructor(maxAnisotropy = 8) {
    this.group.visible = false;

    const pitchW = STADIUM_HALF_X * 2;
    const pitchD = STADIUM_HALF_Z * 2;
    const pitchTex = createStadiumPitchTexture(maxAnisotropy);

    // 1. Main Sci-Fi Turf Slab + Metallic Outer Apron
    const turfMat = new THREE.MeshStandardMaterial({
      map: pitchTex,
      roughness: 0.72,
      metalness: 0.04,
    });
    const apronMat = new THREE.MeshStandardMaterial({
      color: '#202B3D',
      roughness: 0.52,
      metalness: 0.45,
    });
    const outerSlab = new THREE.Mesh(
      new THREE.BoxGeometry(pitchW + STADIUM_GOAL_DEPTH * 2 + 2.2, 1.8, pitchD + 2.6),
      apronMat
    );
    outerSlab.position.set(0, -0.92, 0);
    outerSlab.receiveShadow = true;
    this.group.add(outerSlab);

    const turfMesh = new THREE.Mesh(new THREE.PlaneGeometry(pitchW, pitchD), turfMat);
    turfMesh.rotation.x = -Math.PI / 2;
    turfMesh.position.y = 0.004;
    turfMesh.receiveShadow = true;
    this.group.add(turfMesh);

    // Goal-mouth turf extensions inside both Red (-X) and Blue (+X) nets
    const goalFloorGeo = new THREE.PlaneGeometry(STADIUM_GOAL_DEPTH, STADIUM_GOAL_HALF_Z * 2);
    const redFloor = new THREE.Mesh(
      goalFloorGeo,
      new THREE.MeshStandardMaterial({ color: '#8F2432', roughness: 0.75 })
    );
    redFloor.rotation.x = -Math.PI / 2;
    redFloor.position.set(-STADIUM_HALF_X - STADIUM_GOAL_DEPTH * 0.5, 0.005, 0);
    redFloor.receiveShadow = true;

    const blueFloor = new THREE.Mesh(
      goalFloorGeo,
      new THREE.MeshStandardMaterial({ color: '#1B5D9E', roughness: 0.75 })
    );
    blueFloor.rotation.x = -Math.PI / 2;
    blueFloor.position.set(STADIUM_HALF_X + STADIUM_GOAL_DEPTH * 0.5, 0.005, 0);
    blueFloor.receiveShadow = true;
    this.group.add(redFloor, blueFloor);

    // 2. Translucent High-Elasticity Perimeter Energy Barrier Walls + Chamfered Corners
    const glassWallMat = new THREE.MeshPhysicalMaterial({
      color: '#9CF5FF',
      emissive: '#22D3EE',
      emissiveIntensity: 0.16,
      roughness: 0.14,
      metalness: 0.1,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const railGlowMat = new THREE.MeshBasicMaterial({ color: '#67F2FF' });
    this.wallPulseMats.push(railGlowMat);
    const bumperBaseMat = new THREE.MeshStandardMaterial({
      color: '#2B3A52',
      roughness: 0.35,
      metalness: 0.55,
    });

    const wallH = Math.min(2.65, STADIUM_WALL_HEIGHT * 0.65);
    const addBarrierSegment = (
      x: number,
      z: number,
      length: number,
      rotY: number,
      height = wallH,
      accentHex?: string
    ) => {
      const seg = new THREE.Group();
      seg.position.set(x, 0, z);
      seg.rotation.y = rotY;

      // Solid lower kickboard
      const base = new THREE.Mesh(new THREE.BoxGeometry(length, 0.38, 0.22), bumperBaseMat);
      base.position.y = 0.19;
      base.castShadow = true;
      base.receiveShadow = true;
      seg.add(base);

      // Luminous lower bounce strip
      const stripMat = accentHex
        ? new THREE.MeshBasicMaterial({ color: accentHex })
        : railGlowMat;
      if (accentHex) this.wallPulseMats.push(stripMat);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(length, 0.09, 0.25), stripMat);
      strip.position.y = 0.38;
      seg.add(strip);

      // Translucent energy glass panel
      const panel = new THREE.Mesh(new THREE.BoxGeometry(length, height - 0.42, 0.08), glassWallMat);
      panel.position.y = 0.4 + (height - 0.42) * 0.5;
      seg.add(panel);

      // Top energy rail
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(length, 0.08, 0.16), stripMat);
      topRail.position.y = height;
      seg.add(topRail);

      this.group.add(seg);
    };

    // North & South main straight walls (shortened slightly for chamfered corners)
    const straightLenX = pitchW - STADIUM_CORNER_CHAMFER * 2;
    addBarrierSegment(0, -STADIUM_HALF_Z, straightLenX, 0);
    // Keep south (camera-facing) wall lower & ultra-clean so view of pitch is 100% unobstructed!
    addBarrierSegment(0, STADIUM_HALF_Z, straightLenX, 0, 1.05);

    // East & West end-wall wings flanking the Red & Blue goals
    const wingLenZ = STADIUM_HALF_Z - STADIUM_CORNER_CHAMFER - STADIUM_GOAL_HALF_Z;
    const wingCenterZ = STADIUM_GOAL_HALF_Z + wingLenZ * 0.5;
    for (const sideZ of [-1, 1]) {
      addBarrierSegment(-STADIUM_HALF_X, sideZ * wingCenterZ, wingLenZ, Math.PI / 2, wallH, '#FF5964');
      addBarrierSegment(STADIUM_HALF_X, sideZ * wingCenterZ, wingLenZ, Math.PI / 2, wallH, '#35A7FF');
    }

    // 4 Angled 45° Chamfered Corner Bounce Walls
    const chamferLen = Math.SQRT2 * STADIUM_CORNER_CHAMFER + 0.16;
    const corners: Array<[number, number, number, string]> = [
      [-STADIUM_HALF_X + STADIUM_CORNER_CHAMFER * 0.5, -STADIUM_HALF_Z + STADIUM_CORNER_CHAMFER * 0.5, Math.PI / 4, '#FF5964'],
      [-STADIUM_HALF_X + STADIUM_CORNER_CHAMFER * 0.5, STADIUM_HALF_Z - STADIUM_CORNER_CHAMFER * 0.5, -Math.PI / 4, '#FF5964'],
      [STADIUM_HALF_X - STADIUM_CORNER_CHAMFER * 0.5, -STADIUM_HALF_Z + STADIUM_CORNER_CHAMFER * 0.5, -Math.PI / 4, '#35A7FF'],
      [STADIUM_HALF_X - STADIUM_CORNER_CHAMFER * 0.5, STADIUM_HALF_Z - STADIUM_CORNER_CHAMFER * 0.5, Math.PI / 4, '#35A7FF'],
    ];
    for (const [cx, cz, rot, col] of corners) {
      addBarrierSegment(cx, cz, chamferLen, rot, cz > 0 ? 1.15 : wallH, col);
    }

    // 3. Left Red (-X) & Right Blue (+X) 3D Illuminated Goals!
    this.redNetMat = new THREE.MeshBasicMaterial({
      map: createGoalNetTexture('#FF7582'),
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.blueNetMat = new THREE.MeshBasicMaterial({
      map: createGoalNetTexture('#66C2FF'),
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const buildGoal = (side: -1 | 1, frameColor: string, netMat: THREE.MeshBasicMaterial) => {
      const g = new THREE.Group();
      const postMat = new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        emissive: frameColor,
        emissiveIntensity: 0.35,
        roughness: 0.22,
        metalness: 0.6,
      });
      const neonTrimMat = new THREE.MeshBasicMaterial({ color: frameColor });
      const mouthX = side * STADIUM_HALF_X;
      const backX = side * (STADIUM_HALF_X + STADIUM_GOAL_DEPTH);
      const midX = (mouthX + backX) * 0.5;
      const gw = STADIUM_GOAL_HALF_Z * 2;
      const gh = STADIUM_GOAL_HEIGHT;

      // Front cylindrical goalposts & crossbar (matching physics colliders!)
      const postGeo = new THREE.CylinderGeometry(0.14, 0.14, gh, 16);
      const postN = new THREE.Mesh(postGeo, postMat);
      postN.position.set(mouthX, gh * 0.5, -STADIUM_GOAL_HALF_Z);
      postN.castShadow = true;
      const postS = new THREE.Mesh(postGeo, postMat);
      postS.position.set(mouthX, gh * 0.5, STADIUM_GOAL_HALF_Z);
      postS.castShadow = true;

      const crossbar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, gw + 0.28, 16),
        postMat
      );
      crossbar.rotation.x = Math.PI / 2;
      crossbar.position.set(mouthX, gh, 0);
      crossbar.castShadow = true;

      // Glowing neon goal-line strip on the turf
      const lineStrip = new THREE.Mesh(new THREE.PlaneGeometry(0.24, gw), neonTrimMat);
      lineStrip.rotation.x = -Math.PI / 2;
      lineStrip.position.set(mouthX, 0.015, 0);

      // Rear support frame bars
      const backBar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, gw, 12), postMat);
      backBar.rotation.x = Math.PI / 2;
      backBar.position.set(backX, gh, 0);
      for (const sz of [-STADIUM_GOAL_HALF_Z, STADIUM_GOAL_HALF_Z]) {
        const backPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, gh, 12), postMat);
        backPost.position.set(backX, gh * 0.5, sz);
        const topDepthBar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, STADIUM_GOAL_DEPTH, 12),
          postMat
        );
        topDepthBar.rotation.z = Math.PI / 2;
        topDepthBar.position.set(midX, gh, sz);
        g.add(backPost, topDepthBar);
      }

      // Luminous Energy Mesh Nets (back, top, north & south sides)
      const backNet = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), netMat);
      backNet.position.set(backX, gh * 0.5, 0);
      backNet.rotation.y = Math.PI / 2;

      const topNet = new THREE.Mesh(new THREE.PlaneGeometry(STADIUM_GOAL_DEPTH, gw), netMat);
      topNet.position.set(midX, gh, 0);
      topNet.rotation.x = Math.PI / 2;

      const sideNetGeo = new THREE.PlaneGeometry(STADIUM_GOAL_DEPTH, gh);
      const northNet = new THREE.Mesh(sideNetGeo, netMat);
      northNet.position.set(midX, gh * 0.5, -STADIUM_GOAL_HALF_Z);
      const southNet = new THREE.Mesh(sideNetGeo, netMat);
      southNet.position.set(midX, gh * 0.5, STADIUM_GOAL_HALF_Z);

      g.add(postN, postS, crossbar, lineStrip, backBar, backNet, topNet, northNet, southNet);
      this.group.add(g);
    };

    buildGoal(-1, '#FF5964', this.redNetMat);
    buildGoal(1, '#35A7FF', this.blueNetMat);

    // 4. Four Stadium Corner Floodlight Towers
    const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.45, metalness: 0.6 });
    const lampMat = new THREE.MeshBasicMaterial({ color: '#FFFBEB' });
    const towers: [number, number][] = [
      [-STADIUM_HALF_X - 1.3, -STADIUM_HALF_Z - 1.1],
      [STADIUM_HALF_X + 1.3, -STADIUM_HALF_Z - 1.1],
      [-STADIUM_HALF_X - 1.3, STADIUM_HALF_Z + 1.1],
      [STADIUM_HALF_X + 1.3, STADIUM_HALF_Z + 1.1],
    ];
    for (const [tx, tz] of towers) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 6.2, 12), poleMat);
      pole.position.set(tx, 3.1, tz);
      const head = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.35), lampMat);
      head.position.set(tx, 6.25, tz);
      head.lookAt(0, 0, 0);
      this.group.add(pole, head);
    }
  }

  update(time: number): void {
    const pulse = 0.62 + 0.16 * Math.sin(time * 3.4);
    this.redNetMat.opacity = pulse;
    this.blueNetMat.opacity = pulse;
  }
}
