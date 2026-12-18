import * as THREE from 'three';
import type { CosmeticSlot } from '@shared/cosmetics';

export interface CosmeticMotionInput {
  horizSpeed: number;
  velY: number;
  grounded: boolean;
  isKo: boolean;
  dt: number;
  time: number;
}

export interface MountedCosmeticHandle {
  group: THREE.Group;
  update: (motion: CosmeticMotionInput) => void;
  dispose: () => void;
}

let cachedPennantTex: THREE.CanvasTexture | null = null;
let cachedBadgeTex: THREE.CanvasTexture | null = null;
let cachedNightcapTex: THREE.CanvasTexture | null = null;

function getPennantTexture(): THREE.CanvasTexture {
  if (cachedPennantTex) return cachedPennantTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;

  // Crimson silk pennant with golden border
  ctx.fillStyle = '#D90429';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#FFD147';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);

  // Subtle top star emblem
  ctx.fillStyle = '#FFE066';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', c.width / 2, 54);

  // Bold vertical gold text: 摸 鱼 冠 军
  ctx.fillStyle = '#FFE873';
  ctx.font = '900 48px "Microsoft YaHei", "PingFang SC", sans-serif';
  const chars = ['摸', '鱼', '冠', '军'];
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, c.width / 2, 112 + idx * 52);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedPennantTex = tex;
  return tex;
}

function getBadgeTexture(): THREE.CanvasTexture {
  if (cachedBadgeTex) return cachedBadgeTex;
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 200;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#3A86FF';
  ctx.fillRect(0, 0, c.width, 46);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 22px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VIP 工牌', c.width / 2, 31);

  // Cute smiley avatar circle
  ctx.fillStyle = '#FFE066';
  ctx.beginPath();
  ctx.arc(c.width / 2, 92, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2B2320';
  ctx.beginPath();
  ctx.arc(c.width / 2 - 9, 88, 4, 0, Math.PI * 2);
  ctx.arc(c.width / 2 + 9, 88, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2B2D42';
  ctx.font = '900 24px "Microsoft YaHei", sans-serif';
  ctx.fillText('摸鱼专员', c.width / 2, 152);
  ctx.fillStyle = '#8D99AE';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('NO.007-SLACK', c.width / 2, 180);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedBadgeTex = tex;
  return tex;
}

function getNightcapTexture(): THREE.CanvasTexture {
  if (cachedNightcapTex) return cachedNightcapTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  for (let y = 0; y < 128; y += 16) {
    ctx.fillStyle = (y / 16) % 2 === 0 ? '#5C9BFF' : '#FFFFFF';
    ctx.fillRect(0, y, 128, 16);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  cachedNightcapTex = tex;
  return tex;
}

function stdMat(
  color: string | number,
  opts: Partial<THREE.MeshStandardMaterialParameters> = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.45,
    metalness: 0.06,
    ...opts,
  });
}

function disposeGroup(group: THREE.Group, ownedMaterials: THREE.Material[]): void {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
    }
  });
  for (const m of ownedMaterials) {
    m.dispose();
  }
}

/**
 * Procedurally constructs any wearable cosmetic for HeadTop / Eyes / Neck / Back slots,
 * complete with secondary spring/spin/flap animations!
 */
export function buildWearableCosmetic(
  slot: Exclude<CosmeticSlot, 'BodyMaterial'>,
  itemId: string
): MountedCosmeticHandle | null {
  const group = new THREE.Group();
  const mats: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  let updater: (m: CosmeticMotionInput) => void = () => {};

  if (slot === 'HeadTop') {
    switch (itemId) {
      case 'hat_hardhat': {
        const yellow = track(stdMat('#FFD000', { roughness: 0.25, metalness: 0.08 }));
        const white = track(stdMat('#FFFFFF', { roughness: 0.35 }));
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.35, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
          yellow
        );
        dome.position.set(0, -0.06, 0);
        dome.castShadow = true;

        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.39, 0.04, 24), yellow);
        brim.scale.set(1.0, 1.0, 1.18);
        brim.position.set(0, -0.04, 0.055);
        brim.castShadow = true;

        const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.1, 0.46), yellow);
        ridge.position.set(0, 0.26, 0.0);

        const badge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.03), white);
        badge.position.set(0, 0.09, 0.34);
        group.add(dome, brim, ridge, badge);
        break;
      }

      case 'hat_bamboo_copter': {
        const capMat = track(stdMat('#4CC9F0', { roughness: 0.5 }));
        const brassMat = track(stdMat('#F4B942', { roughness: 0.28, metalness: 0.65 }));
        const bladeMat = track(stdMat('#FFE047', { roughness: 0.32 }));

        const beanie = new THREE.Mesh(
          new THREE.SphereGeometry(0.28, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48),
          capMat
        );
        beanie.position.set(0, -0.04, 0);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.24, 10), brassMat);
        mast.position.set(0, 0.22, 0);

        const rotor = new THREE.Group();
        rotor.position.set(0, 0.34, 0);
        const hub = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), brassMat);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.018, 0.068), bladeMat);
        blade.castShadow = true;
        rotor.add(hub, blade);
        group.add(beanie, mast, rotor);

        let rotorAngle = 0;
        updater = (m) => {
          const spinSpeed = m.isKo ? 1.5 : 5.5 + m.horizSpeed * 4.2 + (m.grounded ? 0 : 18);
          rotorAngle += spinSpeed * m.dt;
          rotor.rotation.y = rotorAngle;
        };
        break;
      }

      case 'hat_tangerine': {
        const orangeMat = track(stdMat('#FF8811', { roughness: 0.42 }));
        const leafMat = track(stdMat('#43AA8B', { roughness: 0.48 }));
        const stemMat = track(stdMat('#5C3A21', { roughness: 0.8 }));

        const holder = new THREE.Group();
        const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.155, 18, 14), orangeMat);
        fruit.scale.set(1.12, 0.86, 1.12);
        fruit.position.set(0, 0.1, 0);
        fruit.castShadow = true;

        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.06, 8), stemMat);
        stem.position.set(0, 0.23, 0);

        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), leafMat);
        leaf.scale.set(1.3, 0.24, 0.65);
        leaf.position.set(0.07, 0.23, 0);
        leaf.rotation.z = 0.25;
        holder.add(fruit, stem, leaf);
        group.add(holder);

        updater = (m) => {
          holder.rotation.z = Math.sin(m.time * 4.5) * 0.06 + Math.min(0.22, m.horizSpeed * 0.02);
        };
        break;
      }

      case 'hat_crown': {
        const gold = track(stdMat('#FFD147', { roughness: 0.2, metalness: 0.82 }));
        const ruby = track(stdMat('#EF233C', { roughness: 0.15, emissive: '#6B0516', emissiveIntensity: 0.4 }));
        const sapphire = track(stdMat('#3A86FF', { roughness: 0.15, emissive: '#0B2A6B', emissiveIntensity: 0.4 }));
        const velvet = track(stdMat('#9D0208', { roughness: 0.8 }));

        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.18, 0.11, 18), gold);
        band.position.set(0, 0.06, 0);
        band.castShadow = true;
        const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), velvet);
        cushion.scale.set(1, 0.65, 1);
        cushion.position.set(0, 0.09, 0);
        group.add(band, cushion);

        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.14, 8), gold);
          spike.position.set(Math.sin(ang) * 0.175, 0.17, Math.cos(ang) * 0.175);
          spike.castShadow = true;
          const tip = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), gold);
          tip.position.set(Math.sin(ang) * 0.175, 0.24, Math.cos(ang) * 0.175);
          const gem = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.032, 0),
            i % 2 === 0 ? ruby : sapphire
          );
          gem.position.set(Math.sin(ang) * 0.205, 0.065, Math.cos(ang) * 0.205);
          group.add(spike, tip, gem);
        }
        break;
      }

      case 'hat_plunger': {
        const rubber = track(stdMat('#E63946', { roughness: 0.35 }));
        const wood = track(stdMat('#C68B59', { roughness: 0.65 }));

        const cup = new THREE.Mesh(
          new THREE.SphereGeometry(0.19, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
          rubber
        );
        cup.position.set(0, -0.02, 0);
        cup.castShadow = true;
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.07, 12), rubber);
        collar.position.set(0, 0.16, 0);
        const stickPivot = new THREE.Group();
        stickPivot.position.set(0, 0.18, 0);
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.56, 10), wood);
        stick.position.set(0, 0.28, 0);
        stick.castShadow = true;
        stickPivot.add(stick);
        group.add(cup, collar, stickPivot);

        updater = (m) => {
          stickPivot.rotation.x = -Math.min(0.45, m.horizSpeed * 0.045) + Math.sin(m.time * 7) * 0.05;
          stickPivot.rotation.z = Math.cos(m.time * 5.5) * 0.06;
        };
        break;
      }

      case 'hat_nightcap': {
        const stripeMat = track(stdMat('#FFFFFF', { map: getNightcapTexture(), roughness: 0.78 }));
        const white = track(stdMat('#FFFFFF', { roughness: 0.85 }));

        const trim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 10, 22), white);
        trim.rotation.x = Math.PI / 2;
        trim.position.set(0, -0.01, 0);

        const baseCone = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.38, 18), stripeMat);
        baseCone.position.set(0, 0.16, -0.03);
        baseCone.rotation.x = -0.35;
        baseCone.castShadow = true;

        const tailPivot = new THREE.Group();
        tailPivot.position.set(0, 0.3, -0.14);
        const tipCone = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 14), stripeMat);
        tipCone.position.set(0, 0.05, -0.14);
        tipCone.rotation.x = -1.35;
        const pom = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), white);
        pom.position.set(0, 0.02, -0.31);
        pom.castShadow = true;
        tailPivot.add(tipCone, pom);
        group.add(trim, baseCone, tailPivot);

        updater = (m) => {
          tailPivot.rotation.x = Math.sin(m.time * 6) * 0.12 - Math.min(0.3, m.velY * 0.04);
          tailPivot.rotation.y = Math.sin(m.time * 4.2) * (0.1 + m.horizSpeed * 0.03);
        };
        break;
      }

      default:
        return null;
    }
  } else if (slot === 'Eyes') {
    switch (itemId) {
      case 'face_pixel_shades': {
        const black = track(stdMat('#14141C', { roughness: 0.25 }));
        const white = track(stdMat('#FFFFFF', { roughness: 0.2, emissive: '#FFFFFF', emissiveIntensity: 0.25 }));

        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.045), black);
        bar.position.set(0, 0.04, 0.035);
        const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.11, 0.045), black);
        lensL.position.set(0.155, -0.02, 0.035);
        const lensR = lensL.clone();
        lensR.position.x = -0.155;
        const stepL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.045), black);
        stepL.position.set(0.155, -0.085, 0.035);
        const stepR = stepL.clone();
        stepR.position.x = -0.155;

        // Classic white diagonal 8-bit pixel glint squares
        const pxGeo = new THREE.BoxGeometry(0.032, 0.032, 0.015);
        for (const sx of [0.155, -0.155]) {
          const p1 = new THREE.Mesh(pxGeo, white);
          p1.position.set(sx - 0.05, 0.005, 0.062);
          const p2 = new THREE.Mesh(pxGeo, white);
          p2.position.set(sx - 0.018, -0.027, 0.062);
          const p3 = new THREE.Mesh(pxGeo, white);
          p3.position.set(sx + 0.014, -0.058, 0.062);
          group.add(p1, p2, p3);
        }

        // Temple arms reaching back along head sides
        const armL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.045, 0.36), black);
        armL.position.set(0.29, 0.03, -0.14);
        const armR = armL.clone();
        armR.position.x = -0.29;
        group.add(bar, lensL, lensR, stepL, stepR, armL, armR);
        break;
      }

      case 'face_geek_glasses': {
        const frame = track(stdMat('#1F222E', { roughness: 0.3 }));
        const glass = track(
          stdMat('#CBEFFF', { roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.42 })
        );

        const buildLens = (sx: number) => {
          const g = new THREE.Group();
          g.position.set(sx * 0.165, 0.01, 0.035);
          const top = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.028, 0.03), frame);
          top.position.y = 0.075;
          const bot = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.028, 0.03), frame);
          bot.position.y = -0.075;
          const left = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.16, 0.03), frame);
          left.position.x = 0.095;
          const right = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.16, 0.03), frame);
          right.position.x = -0.095;
          const pane = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.13, 0.014), glass);
          g.add(top, bot, left, right, pane);
          return g;
        };

        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.026, 0.03), frame);
        bridge.position.set(0, 0.03, 0.035);
        const armL = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.03, 0.34), frame);
        armL.position.set(0.275, 0.03, -0.13);
        const armR = armL.clone();
        armR.position.x = -0.275;
        group.add(buildLens(1), buildLens(-1), bridge, armL, armR);
        break;
      }

      case 'face_clown_nose': {
        const red = track(stdMat('#FF1E42', { roughness: 0.16, metalness: 0.05 }));
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 16), red);
        ball.position.set(0, -0.085, 0.14);
        ball.castShadow = true;
        group.add(ball);
        updater = (m) => {
          const s = 1 + Math.sin(m.time * 7) * 0.04;
          ball.scale.setScalar(s);
        };
        break;
      }

      case 'face_pacifier': {
        const shieldMat = track(stdMat('#72EFDD', { roughness: 0.3 }));
        const buttonMat = track(stdMat('#FF758F', { roughness: 0.25 }));
        const ringMat = track(stdMat('#FFE066', { roughness: 0.28 }));

        const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 18), shieldMat);
        shield.rotation.x = Math.PI / 2;
        shield.scale.set(1.25, 1.0, 0.9);
        shield.position.set(0, -0.22, 0.11);

        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 12), buttonMat);
        knob.position.set(0, -0.22, 0.135);

        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 10, 18), ringMat);
        ring.position.set(0, -0.26, 0.155);
        ring.rotation.x = 0.55;
        group.add(shield, knob, ring);

        updater = (m) => {
          ring.rotation.x = 0.55 + Math.sin(m.time * 8) * 0.18;
        };
        break;
      }

      case 'face_bandaid': {
        const tan = track(stdMat('#F4C095', { roughness: 0.65 }));
        const pad = track(stdMat('#FFF3E2', { roughness: 0.75 }));
        const strip = new THREE.Group();
        strip.position.set(0.2, -0.11, 0.04);
        strip.rotation.set(0, 0.48, -0.35);

        const main = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.075, 0.018), tan);
        const center = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.062, 0.022), pad);
        strip.add(main, center);
        group.add(strip);
        break;
      }

      default:
        return null;
    }
  } else if (slot === 'Neck') {
    switch (itemId) {
      case 'neck_red_tie': {
        const red = track(stdMat('#E63946', { roughness: 0.45 }));
        const white = track(stdMat('#FFFFFF', { roughness: 0.6 }));

        const collarL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.04), white);
        collarL.position.set(0.1, -0.01, 0.28);
        collarL.rotation.set(0.25, 0.35, -0.3);
        const collarR = collarL.clone();
        collarR.position.x = -0.1;
        collarR.rotation.set(0.25, -0.35, 0.3);

        const tiePivot = new THREE.Group();
        tiePivot.position.set(0, -0.02, 0.31);
        const knot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.075, 0.05), red);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.28, 0.026), red);
        blade.position.set(0, -0.17, 0.025);
        blade.rotation.x = -0.18;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.1, 4), red);
        tip.position.set(0, -0.35, 0.055);
        tip.rotation.set(Math.PI - 0.18, Math.PI / 4, 0);
        tiePivot.add(knot, blade, tip);
        group.add(collarL, collarR, tiePivot);

        updater = (m) => {
          tiePivot.rotation.z = Math.sin(m.time * 6.5) * (0.06 + m.horizSpeed * 0.025);
          tiePivot.rotation.x = -Math.min(0.32, m.horizSpeed * 0.04);
        };
        break;
      }

      case 'neck_lanyard': {
        const strapMat = track(stdMat('#3A86FF', { roughness: 0.55 }));
        const badgeMat = track(stdMat('#FFFFFF', { map: getBadgeTexture(), roughness: 0.35 }));
        const clipMat = track(stdMat('#ADB5BD', { roughness: 0.3, metalness: 0.7 }));

        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.024, 8, 22), strapMat);
        strap.rotation.x = Math.PI / 2 + 0.16;
        strap.position.set(0, -0.02, 0.01);

        const badgePivot = new THREE.Group();
        badgePivot.position.set(0, -0.06, 0.31);
        const clip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.025), clipMat);
        const card = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.018), badgeMat);
        card.position.set(0, -0.13, 0.035);
        card.rotation.x = -0.22;
        badgePivot.add(clip, card);
        group.add(strap, badgePivot);

        updater = (m) => {
          badgePivot.rotation.z = Math.sin(m.time * 7) * (0.08 + m.horizSpeed * 0.03);
        };
        break;
      }

      case 'neck_bowtie': {
        const pink = track(stdMat('#FF5D8F', { roughness: 0.42 }));
        const dotMat = track(stdMat('#FFFFFF', { roughness: 0.35 }));
        const bow = new THREE.Group();
        bow.position.set(0, -0.03, 0.32);

        const center = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), pink);
        const wingL = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.16, 4), pink);
        wingL.rotation.z = Math.PI / 2;
        wingL.scale.set(1.0, 1.0, 0.45);
        wingL.position.set(0.085, 0, 0);
        const wingR = wingL.clone();
        wingR.rotation.z = -Math.PI / 2;
        wingR.position.x = -0.085;
        const dotL = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), dotMat);
        dotL.position.set(0.1, 0.01, 0.036);
        const dotR = dotL.clone();
        dotR.position.x = -0.1;
        bow.add(center, wingL, wingR, dotL, dotR);
        group.add(bow);
        break;
      }

      case 'neck_super_cape': {
        const capeMat = track(
          stdMat('#D90429', { roughness: 0.55, side: THREE.DoubleSide })
        );
        const gold = track(stdMat('#FFD147', { roughness: 0.22, metalness: 0.78 }));

        const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), gold);
        clasp.position.set(0, -0.01, 0.31);
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.032, 8, 22), gold);
        strap.rotation.x = Math.PI / 2;

        // 2-segment hinged superhero cape with spring billowing physics!
        const upperPivot = new THREE.Group();
        upperPivot.position.set(0, 0.01, -0.27);
        const upperCloth = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.34, 0.025), capeMat);
        upperCloth.position.set(0, -0.17, -0.04);
        upperCloth.castShadow = true;
        upperPivot.add(upperCloth);

        const lowerPivot = new THREE.Group();
        lowerPivot.position.set(0, -0.33, -0.04);
        const lowerCloth = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.32, 0.022), capeMat);
        lowerCloth.position.set(0, -0.15, 0);
        lowerCloth.castShadow = true;
        lowerPivot.add(lowerCloth);
        upperPivot.add(lowerPivot);

        group.add(clasp, strap, upperPivot);

        let capeAngle = 0.22;
        let capeVel = 0;
        updater = (m) => {
          const flutter = Math.sin(m.time * (8 + m.horizSpeed * 2.2)) * (0.06 + m.horizSpeed * 0.025);
          const target = m.isKo
            ? 0.95
            : THREE.MathUtils.clamp(0.22 + m.horizSpeed * 0.14 - m.velY * 0.055 + flutter, 0.12, 1.38);
          capeVel += (target - capeAngle) * 115 * m.dt;
          capeVel *= Math.exp(-7.5 * m.dt);
          capeAngle = THREE.MathUtils.clamp(capeAngle + capeVel * m.dt, 0.05, 1.48);

          upperPivot.rotation.x = capeAngle;
          lowerPivot.rotation.x = 0.14 + Math.sin(m.time * (10 + m.horizSpeed * 2.6) - 0.8) * (0.1 + m.horizSpeed * 0.035);
        };
        break;
      }

      case 'neck_raincoat': {
        const coatMat = track(stdMat('#FFCA3A', { roughness: 0.24, metalness: 0.05, side: THREE.DoubleSide }));
        const btnMat = track(stdMat('#3A294D', { roughness: 0.4 }));

        const poncho = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.45, 0.44, 22, 1, true),
          coatMat
        );
        poncho.position.set(0, -0.22, 0);
        poncho.castShadow = true;

        const hoodRoll = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.08, 10, 18, Math.PI * 1.15), coatMat);
        hoodRoll.rotation.set(Math.PI / 2 - 0.2, 0, Math.PI * 0.92);
        hoodRoll.position.set(0, 0.04, -0.08);

        for (let i = 0; i < 3; i++) {
          const b = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), btnMat);
          b.position.set(0, -0.1 - i * 0.11, 0.36 + i * 0.03);
          group.add(b);
        }
        group.add(poncho, hoodRoll);
        break;
      }

      default:
        return null;
    }
  } else if (slot === 'Back') {
    switch (itemId) {
      case 'back_laptop_bag': {
        const bagMat = track(stdMat('#3D405B', { roughness: 0.72 }));
        const pocketMat = track(stdMat('#2B2D42', { roughness: 0.75 }));
        const stripeMat = track(stdMat('#00F5D4', { roughness: 0.3, emissive: '#00F5D4', emissiveIntensity: 0.35 }));
        const zipMat = track(stdMat('#FFD166', { roughness: 0.3, metalness: 0.6 }));

        const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.24), bagMat);
        body.position.set(0, 0.02, -0.1);
        body.castShadow = true;

        const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.08), pocketMat);
        pocket.position.set(0, -0.09, -0.24);
        pocket.castShadow = true;

        const reflector = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.035, 0.02), stripeMat);
        reflector.position.set(0, 0.12, -0.23);

        const zipper = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.03), zipMat);
        zipper.position.set(0.11, 0.02, -0.28);

        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.022, 8, 14, Math.PI), pocketMat);
        handle.position.set(0, 0.28, -0.08);
        group.add(body, pocket, reflector, zipper, handle);
        break;
      }

      case 'back_windup_key': {
        const gold = track(stdMat('#F4B942', { roughness: 0.2, metalness: 0.84 }));
        const keyPivot = new THREE.Group();
        keyPivot.position.set(0, 0.02, -0.02);

        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.34, 12), gold);
        shaft.rotation.x = Math.PI / 2;
        shaft.position.set(0, 0, -0.17);
        shaft.castShadow = true;

        const loopL = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.028, 10, 20), gold);
        loopL.position.set(0.11, 0, -0.34);
        loopL.castShadow = true;
        const loopR = loopL.clone();
        loopR.position.x = -0.11;

        const hub = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), gold);
        hub.position.set(0, 0, -0.34);
        keyPivot.add(shaft, loopL, loopR, hub);
        group.add(keyPivot);

        let spin = 0;
        updater = (m) => {
          const speed = m.isKo ? 0.6 : 2.2 + m.horizSpeed * 2.6;
          spin += speed * m.dt;
          keyPivot.rotation.z = spin;
        };
        break;
      }

      case 'back_slacker_pennant': {
        const poleMat = track(stdMat('#A66E38', { roughness: 0.6 }));
        const gold = track(stdMat('#FFD147', { roughness: 0.25, metalness: 0.75 }));
        const flagMat = track(
          stdMat('#FFFFFF', { map: getPennantTexture(), roughness: 0.55, side: THREE.DoubleSide })
        );

        const holder = new THREE.Group();
        holder.position.set(0, -0.08, -0.05);
        holder.rotation.x = -0.22;

        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 1.02, 10), poleMat);
        pole.position.set(0, 0.45, 0);
        pole.castShadow = true;

        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), gold);
        finial.position.set(0, 0.98, 0);

        const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 8), gold);
        crossBar.rotation.z = Math.PI / 2;
        crossBar.position.set(0, 0.88, -0.04);

        const bannerPivot = new THREE.Group();
        bannerPivot.position.set(0, 0.88, -0.05);
        const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.54), flagMat);
        banner.position.set(0, -0.27, 0);
        banner.castShadow = true;
        bannerPivot.add(banner);

        holder.add(pole, finial, crossBar, bannerPivot);
        group.add(holder);

        updater = (m) => {
          bannerPivot.rotation.x = Math.sin(m.time * (6 + m.horizSpeed * 1.4)) * (0.1 + m.horizSpeed * 0.03) + 0.08;
          holder.rotation.z = Math.sin(m.time * 4.5) * 0.05;
        };
        break;
      }

      case 'back_angel_wings': {
        const featherMat = track(stdMat('#FFFFFF', { roughness: 0.4, emissive: '#D8F3FF', emissiveIntensity: 0.22 }));
        const buildWing = (side: number) => {
          const pivot = new THREE.Group();
          pivot.position.set(side * 0.14, 0.12, -0.04);

          const f1 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), featherMat);
          f1.scale.set(1.45, 0.55, 0.3);
          f1.position.set(side * 0.16, 0.08, -0.02);
          f1.rotation.z = side * 0.35;
          f1.castShadow = true;

          const f2 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), featherMat);
          f2.scale.set(1.3, 0.5, 0.28);
          f2.position.set(side * 0.14, -0.02, -0.02);
          f2.rotation.z = side * 0.12;

          const f3 = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), featherMat);
          f3.scale.set(1.15, 0.45, 0.25);
          f3.position.set(side * 0.11, -0.1, -0.02);
          f3.rotation.z = -side * 0.12;

          pivot.add(f1, f2, f3);
          return pivot;
        };

        const leftW = buildWing(1);
        const rightW = buildWing(-1);
        group.add(leftW, rightW);

        updater = (m) => {
          const flapSpeed = m.isKo ? 1.5 : !m.grounded ? 18 : 6.5 + m.horizSpeed * 1.4;
          const flapAmp = m.isKo ? 0.08 : !m.grounded ? 0.58 : 0.22 + m.horizSpeed * 0.03;
          const flap = Math.sin(m.time * flapSpeed) * flapAmp;
          leftW.rotation.y = -0.35 + flap;
          rightW.rotation.y = 0.35 - flap;
        };
        break;
      }

      default:
        return null;
    }
  } else {
    return null;
  }

  return {
    group,
    update: updater,
    dispose: () => disposeGroup(group, mats),
  };
}
