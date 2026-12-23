import * as THREE from 'three';
import type { PropKind } from '@shared/protocol';

export interface PropVisual {
  root: THREE.Object3D;
  kind: PropKind;
  updateVisual: (
    opts: {
      fuseRatio?: number;
      balloonActive?: boolean;
      held?: boolean;
      coopTeamId?: number | null;
      tugOfWar?: boolean;
      grabberCount?: number;
      isGoldenBomb?: boolean;
      shockChargeRatio?: number;
      shockSuperShot?: boolean;
    },
    time: number
  ) => void;
  dispose: () => void;
}

/**
 * Procedural Cartoon 3D Props, Balloon Airdrop Supply Crates & All 9 Wacky Weapons:
 * 1. keyboard (青轴机械键盘 - RGB colorful keycaps)
 * 2. frying_pan (平底锅 - cast iron skillet + wooden grip)
 * 3. plunger (马桶搋子 - red rubber suction cup + wooden handle)
 * 4. salted_fish (巨型咸鱼 - silver-blue comedic fish)
 * 5. taser (电击枪 - yellow/black stun gun + glowing twin electrodes)
 * 6. freeze_gun (冰冻枪 - chunky cyan cryo cannon + glowing ice tank)
 * 7. banana (香蕉皮 - 3 splayed yellow petals)
 * 8. bomb (3秒定时炸弹 - glossy black sphere + pulsing red glow + blast ring)
 * 9. americano (冰美式浓缩罐头 - iced espresso can + sleeve + straw)
 * + airdrop_crate (气球空投补给箱 - wooden crate + colorful floating helium balloon!)
 */
export function createPropVisual(kind: PropKind, radius: number): PropVisual {
  const disposables: (THREE.BufferGeometry | THREE.Material)[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  if (kind === 'crate' || kind === 'ball') {
    const geo =
      kind === 'ball'
        ? trackGeo(new THREE.SphereGeometry(radius, 22, 18))
        : trackGeo(new THREE.BoxGeometry(radius * 2, radius * 2, radius * 2));
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color: kind === 'ball' ? '#FF6B9D' : '#FFAE52',
        roughness: kind === 'ball' ? 0.35 : 0.65,
      })
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return {
      root: mesh,
      kind,
      updateVisual: () => {},
      dispose: () => disposables.forEach((d) => d.dispose()),
    };
  }

  const group = new THREE.Group();

  // Brawl Ball Core Object: ⚡ 高能充能电球 (High-Energy Shock Ball!)
  if (kind === 'shock_ball') {
    const coreMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#EAF9FF',
        emissive: '#00D9FF',
        emissiveIntensity: 0.45,
        roughness: 0.22,
        metalness: 0.32,
      })
    );
    const panelMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#1E293B',
        emissive: '#0284C7',
        emissiveIntensity: 0.2,
        roughness: 0.35,
        metalness: 0.55,
      })
    );
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#5CE1FF',
        transparent: true,
        opacity: 0.88,
      })
    );

    const sphere = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(radius, 2)), coreMat);
    sphere.castShadow = true;
    sphere.receiveShadow = true;

    const cage = new THREE.Mesh(
      trackGeo(new THREE.IcosahedronGeometry(radius * 1.015, 1)),
      trackMat(new THREE.MeshBasicMaterial({ color: '#1E293B', wireframe: true }))
    );

    // Three intersecting high-voltage energy rings wrapping the shock ball!
    const ringGeo = trackGeo(new THREE.TorusGeometry(radius * 1.07, 0.036, 8, 28));
    const r1 = new THREE.Mesh(ringGeo, ringMat);
    const r2 = new THREE.Mesh(ringGeo, ringMat);
    r2.rotation.x = Math.PI / 2;
    const r3 = new THREE.Mesh(ringGeo, ringMat);
    r3.rotation.y = Math.PI / 2;

    // Ground danger/charge indicator halo (swells red as 3.5s overload approaches!)
    const chargeHaloMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#FF3B30',
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const chargeHalo = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(radius * 1.15, radius * 1.45, 32)),
      chargeHaloMat
    );
    chargeHalo.rotation.x = -Math.PI / 2;
    chargeHalo.position.y = -radius * 0.8;

    group.add(sphere, cage, r1, r2, r3, chargeHalo);

    return {
      root: group,
      kind,
      updateVisual: (opts, time) => {
        const charge = opts.shockChargeRatio ?? 0;
        const superShot = Boolean(opts.shockSuperShot);

        if (charge > 0.01) {
          // Held overload flashing red warning!
          const freq = 10 + charge * 28;
          const pulse = 0.5 + 0.5 * Math.sin(time * freq);
          coreMat.color.set(pulse > 0.5 ? '#FF6B6B' : '#FFF1F2');
          coreMat.emissive.set('#FF2442');
          coreMat.emissiveIntensity = 0.65 + charge * 1.35 * pulse;
          ringMat.color.set(pulse > 0.5 ? '#FF2442' : '#FFE066');
          panelMat.emissive.set('#FF2442');
          const s = 1.0 + charge * 0.24 * pulse;
          sphere.scale.setScalar(s);
          chargeHaloMat.opacity = 0.35 + charge * 0.55;
          chargeHalo.scale.setScalar(1.0 + charge * 2.2);
          chargeHalo.rotation.z = time * (4 + charge * 10);
        } else if (superShot) {
          // Blazing dropkick Super Shot fire-gold arc!
          const pulse = 0.5 + 0.5 * Math.sin(time * 26);
          coreMat.color.set('#FFF4B8');
          coreMat.emissive.set('#FF6B00');
          coreMat.emissiveIntensity = 1.35 + pulse * 0.65;
          ringMat.color.set(pulse > 0.5 ? '#FFE047' : '#FF4D00');
          sphere.scale.setScalar(1.12);
          chargeHaloMat.opacity = 0;
        } else {
          // Normal electric cyan energy ball
          coreMat.color.set('#EAF9FF');
          coreMat.emissive.set('#00D9FF');
          coreMat.emissiveIntensity = 0.4 + 0.16 * Math.sin(time * 5.2);
          ringMat.color.set('#5CE1FF');
          sphere.scale.setScalar(1.0);
          chargeHaloMat.opacity = 0;
        }
        r1.rotation.z = time * (superShot ? 14 : 3.2);
        r2.rotation.y = -time * (superShot ? 12 : 2.6);
      },
      dispose: () => disposables.forEach((d) => d.dispose()),
    };
  }

  // Trophy Heist A: 巨型双耳年假金杯 (Giant Double-Handled Golden Trophy!)
  if (kind === 'golden_trophy') {
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FFD23F',
        emissive: '#D48A00',
        emissiveIntensity: 0.22,
        metalness: 0.86,
        roughness: 0.18,
      })
    );
    const brightGoldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FFF08A',
        emissive: '#FFB703',
        emissiveIntensity: 0.35,
        metalness: 0.9,
        roughness: 0.14,
      })
    );
    const baseMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#3B2314',
        roughness: 0.45,
        metalness: 0.2,
      })
    );

    // Pedestal base
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.42, 0.22, 20)), baseMat);
    base.position.y = -0.34;
    base.castShadow = true;
    base.receiveShadow = true;
    const plaque = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.375, 0.39, 0.08, 20)), brightGoldMat);
    plaque.position.y = -0.32;

    // Stem & flared collar
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.2, 0.26, 16)), goldMat);
    stem.position.y = -0.14;
    stem.castShadow = true;
    const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.15, 0.045, 10, 18)), brightGoldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -0.02;

    // Big glossy cup bowl
    const cup = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.42, 0.22, 0.56, 24)),
      goldMat
    );
    cup.position.y = 0.26;
    cup.castShadow = true;
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.42, 0.055, 12, 24)), brightGoldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.53;

    // Double Trophy Handles (Left & Right!)
    const handleGeo = trackGeo(new THREE.TorusGeometry(0.2, 0.045, 10, 18, Math.PI * 1.15));
    const handleL = new THREE.Mesh(handleGeo, goldMat);
    handleL.position.set(-0.36, 0.27, 0);
    handleL.rotation.z = Math.PI * 0.42;
    handleL.castShadow = true;
    const handleR = new THREE.Mesh(handleGeo, goldMat);
    handleR.position.set(0.36, 0.27, 0);
    handleR.rotation.z = -Math.PI * 0.42;
    handleR.rotation.y = Math.PI;
    handleR.castShadow = true;

    // Floating Crown Star hovering right above the cup!
    const starMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FFF8B8' }));
    const star = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.14, 0)), starMat);
    star.position.y = 0.84;

    // Ground/Coop Glowing Halo Ring (shifts color for Solo Gold vs Coop Boost vs Tug-of-War!)
    const haloMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#FFE047',
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      })
    );
    const halo = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.56, 0.74, 32)), haloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = -0.4;

    group.add(base, plaque, stem, collar, cup, rim, handleL, handleR, star, halo);

    return {
      root: group,
      kind,
      updateVisual: (opts, time) => {
        const isCoop = opts.coopTeamId !== null && opts.coopTeamId !== undefined;
        const isTug = Boolean(opts.tugOfWar);
        star.position.y = 0.84 + Math.sin(time * 4.5) * 0.09;
        star.rotation.y = time * 2.8;
        halo.rotation.z = time * (isCoop ? 5.2 : isTug ? 7.0 : 1.4);

        if (isCoop) {
          const teamCol = opts.coopTeamId === 0 ? '#FF5964' : '#35A7FF';
          haloMat.color.set(Math.sin(time * 16) > 0 ? '#FFF68F' : teamCol);
          haloMat.opacity = 0.96;
          halo.scale.setScalar(1.22 + Math.sin(time * 14) * 0.14);
          goldMat.emissiveIntensity = 0.48 + 0.2 * Math.sin(time * 14);
        } else if (isTug) {
          haloMat.color.set(Math.sin(time * 22) > 0 ? '#FF4D5E' : '#35A7FF');
          haloMat.opacity = 0.92;
          halo.scale.setScalar(1.12 + Math.sin(time * 18) * 0.1);
          goldMat.emissiveIntensity = 0.35;
        } else {
          haloMat.color.set('#FFE047');
          haloMat.opacity = 0.65 + 0.15 * Math.sin(time * 3.5);
          halo.scale.setScalar(1.0 + Math.sin(time * 3.5) * 0.06);
          goldMat.emissiveIntensity = 0.22;
        }
      },
      dispose: () => disposables.forEach((d) => d.dispose()),
    };
  }

  // Trophy Heist B: 喜庆红金「带薪摸鱼福袋」 (Festive Red-Gold Slacker Fortune Pouch!)
  if (kind === 'slacker_pouch') {
    const redMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#E63946',
        emissive: '#9B111E',
        emissiveIntensity: 0.18,
        roughness: 0.42,
      })
    );
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FFD166',
        emissive: '#D48A00',
        emissiveIntensity: 0.28,
        metalness: 0.78,
        roughness: 0.22,
      })
    );

    // Plump sack belly
    const belly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.38, 22, 18)), redMat);
    belly.scale.set(1.02, 0.96, 1.02);
    belly.position.y = -0.02;
    belly.castShadow = true;
    belly.receiveShadow = true;

    // Tied golden drawstring collar
    const cord = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.19, 0.05, 10, 20)), goldMat);
    cord.rotation.x = Math.PI / 2;
    cord.position.y = 0.26;

    // Flared ruffled top opening
    const top = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 0.28, 12)), redMat);
    top.rotation.x = Math.PI;
    top.position.y = 0.36;
    top.castShadow = true;

    // Golden coin medallions front & back
    const coinGeo = trackGeo(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 18));
    const coinF = new THREE.Mesh(coinGeo, goldMat);
    coinF.rotation.x = Math.PI / 2;
    coinF.position.set(0, -0.02, 0.36);
    const coinB = coinF.clone();
    coinB.position.z = -0.36;

    // Soft warm golden ring hugging the pouch belly (stays clean even as the sack tumbles!)
    const pouchBand = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.39, 0.025, 8, 28)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: '#FFE066',
          transparent: true,
          opacity: 0.72,
        })
      )
    );
    pouchBand.rotation.x = Math.PI / 2;
    pouchBand.position.y = -0.02;

    group.add(belly, cord, top, coinF, coinB, pouchBand);

    return {
      root: group,
      kind,
      updateVisual: (_opts, time) => {
        pouchBand.scale.setScalar(1.0 + Math.sin(time * 4.5) * 0.07);
        pouchBand.rotation.z = -time * 1.8;
      },
      dispose: () => disposables.forEach((d) => d.dispose()),
    };
  }

  // 0. Balloon Airdrop Supply Crate!
  if (kind === 'airdrop_crate') {
    const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: '#E8A85C', roughness: 0.65 }));
    const trimMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FF5964', roughness: 0.45 }));
    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.92, 0.92)), woodMat);
    box.castShadow = true;
    box.receiveShadow = true;
    group.add(box);

    // Gift ribbon bands around the supply crate
    const band1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 0.16, 0.96)), trimMat);
    const band2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.96, 0.96)), trimMat);
    const band3 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 0.96, 0.16)), trimMat);
    group.add(band1, band2, band3);

    // Floating Helium Balloon & Strings!
    const balloonGroup = new THREE.Group();
    const strMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FFFDF7' }));
    const stringMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 6)), strMat);
    stringMesh.position.y = 1.2;
    const balloonPalette = ['#FF5964', '#35A7FF', '#FFE047', '#C77DFF', '#2EC4B6'];
    const bCol = balloonPalette[Math.floor(Math.random() * balloonPalette.length)];
    const balloonMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: bCol,
        emissive: bCol,
        emissiveIntensity: 0.16,
        roughness: 0.2,
        metalness: 0.08,
      })
    );
    const balloon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.74, 20, 16)), balloonMat);
    balloon.scale.set(1.0, 1.18, 1.0);
    balloon.position.y = 2.45;
    balloon.castShadow = true;
    const knot = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.12, 0.18, 8)), balloonMat);
    knot.position.y = 1.6;
    balloonGroup.add(stringMesh, balloon, knot);
    group.add(balloonGroup);

    return {
      root: group,
      kind,
      updateVisual: (opts, time) => {
        balloonGroup.visible = opts.balloonActive !== false;
        if (balloonGroup.visible) {
          balloon.position.y = 2.45 + Math.sin(time * 5.2) * 0.08;
        }
      },
      dispose: () => disposables.forEach((d) => d.dispose()),
    };
  }

  // 1. 青轴机械键盘 (Clicky RGB Mechanical Keyboard)
  if (kind === 'keyboard') {
    const baseMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2B2F3A', roughness: 0.38, metalness: 0.2 }));
    const rgbMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#00F5D4',
      })
    );
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.08, 0.14, 0.44)), baseMat);
    body.castShadow = true;
    group.add(body);

    const rgbStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.04, 0.46)), rgbMat);
    rgbStrip.position.y = -0.02;
    group.add(rgbStrip);

    // Colorful pastel/RGB keycap rows!
    const keyColors = ['#FF5964', '#FFE066', '#4ECDC4', '#A06CD5', '#FFFFFF'];
    const keyGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.07, 0.09));
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 8; col++) {
        const km = trackMat(
          new THREE.MeshStandardMaterial({
            color: keyColors[(row * 3 + col) % keyColors.length],
            roughness: 0.4,
          })
        );
        const k = new THREE.Mesh(keyGeo, km);
        k.position.set(-0.42 + col * 0.12, 0.09, -0.12 + row * 0.12);
        group.add(k);
      }
    }

    return {
      root: group,
      kind,
      updateVisual: (_opts, time) => {
        rgbMat.color.setHSL((time * 0.35) % 1, 0.9, 0.6);
      },
      dispose: () => disposables.forEach((d) => d.dispose()),
    };
  }

  // 2. 平底锅 (Cast-Iron Frying Pan)
  if (kind === 'frying_pan') {
    const ironMat = trackMat(new THREE.MeshStandardMaterial({ color: '#25272E', roughness: 0.3, metalness: 0.65 }));
    const rimMat = trackMat(new THREE.MeshStandardMaterial({ color: '#B0BAC9', roughness: 0.25, metalness: 0.8 }));
    const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: '#B56E38', roughness: 0.65 }));

    const panDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.31, 0.11, 22)), ironMat);
    panDisc.position.z = 0.28;
    panDisc.castShadow = true;
    const panRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.35, 0.03, 8, 22)), rimMat);
    panRim.rotation.x = Math.PI / 2;
    panRim.position.set(0, 0.05, 0.28);
    const handle = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.055, 0.44, 6, 10)), woodMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, 0.02, -0.22);
    handle.castShadow = true;
    group.add(panDisc, panRim, handle);

    return {
      root: group,
      kind,
      updateVisual: () => {},
      dispose: () => disposables.forEach((d) => d.dispose()),
    };
  }

  // 3. 马桶搋子 (Toilet Plunger!)
  if (kind === 'plunger') {
    const cupMat = trackMat(new THREE.MeshStandardMaterial({ color: '#E83A47', roughness: 0.32 }));
    const stickMat = trackMat(new THREE.MeshStandardMaterial({ color: '#D79E61', roughness: 0.65 }));

    // Rubber suction dome facing +Z (thrust forward!)
    const cup = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.24, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62)),
      cupMat
    );
    cup.rotation.x = -Math.PI / 2;
    cup.position.set(0, 0, 0.34);
    cup.castShadow = true;

    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22, 0.038, 8, 18)), cupMat);
    rim.position.set(0, 0, 0.42);

    const handle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.048, 0.78, 12)), stickMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, 0, -0.14);
    handle.castShadow = true;
    group.add(cup, rim, handle);

    return {
      root: group,
      kind,
      updateVisual: () => {},
      dispose: () => disposables.forEach((d) => d.dispose()),
    };
  }

  // 4. 电击枪 (Taser / Stun Gun)
  if (kind === 'taser') {
    const bodyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFD12A', roughness: 0.35 }));
    const gripMat = trackMat(new THREE.MeshStandardMaterial({ color: '#242731', roughness: 0.6 }));
    const prongMat = trackMat(new THREE.MeshBasicMaterial({ color: '#7DF9FF' }));

    const barrel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.18, 0.44)), bodyMat);
    barrel.position.set(0, 0.06, 0.08);
    barrel.castShadow = true;
    const grip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.28, 0.16)), gripMat);
    grip.position.set(0, -0.12, -0.06);
    grip.rotation.x = 0.25;
    const prongL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 8)), prongMat);
    prongL.rotation.x = Math.PI / 2;
    prongL.position.set(0.055, 0.08, 0.35);
    const prongR = prongL.clone();
    prongR.position.x = -0.055;
    const arc = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.03, 0.03)), prongMat);
    arc.position.set(0, 0.08, 0.41);
    group.add(barrel, grip, prongL, prongR, arc);

    return {
      root: group,
      kind,
      updateVisual: (_opts, time) => {
        arc.visible = Math.sin(time * 32) > 0;
        prongMat.color.set(Math.sin(time * 24) > 0 ? '#7DF9FF' : '#FFF176');
      },
      dispose: () => disposables.forEach((d) => d.dispose()),
    };
  }

  // 5. 冰冻枪 (Cryo Freeze Gun - Two-Handed!)
  if (kind === 'freeze_gun') {
    const shellMat = trackMat(new THREE.MeshStandardMaterial({ color: '#E8F7FF', roughness: 0.28, metalness: 0.15 }));
    const trimMat = trackMat(new THREE.MeshStandardMaterial({ color: '#22A8E8', roughness: 0.35 }));
    const tankMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#80F3FF',
        emissive: '#38D9FF',
        emissiveIntensity: 0.65,
        roughness: 0.15,
        transparent: true,
        opacity: 0.88,
      })
    );

    const chassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.26, 0.68)), shellMat);
    chassis.castShadow = true;
    const nozzle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.1, 0.26, 12)), trimMat);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(0, 0.02, 0.44);
    const tank = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.11, 0.26, 8, 12)), tankMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 0.2, 0.02);
    const grip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.26, 0.16)), trimMat);
    grip.position.set(0, -0.2, -0.15);
    group.add(chassis, nozzle, tank, grip);

    return {
      root: group,
      kind,
      updateVisual: (_opts, time) => {
        tankMat.emissiveIntensity = 0.45 + 0.35 * Math.sin(time * 6);
      },
      dispose: () => disposables.forEach((d) => d.dispose()),
    };
  }

  // 6. 冰美式浓缩罐头 (Iced Americano Espresso Can!)
  if (kind === 'americano') {
    const cupMat = trackMat(new THREE.MeshStandardMaterial({ color: '#3E2112', roughness: 0.22 }));
    const sleeveMat = trackMat(new THREE.MeshStandardMaterial({ color: '#D9A76A', roughness: 0.72 }));
    const lidMat = trackMat(new THREE.MeshStandardMaterial({ color: '#EFF9FF', roughness: 0.18, transparent: true, opacity: 0.85 }));
    const strawMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2EC4B6', roughness: 0.4 }));

    const can = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.14, 0.4, 16)), cupMat);
    can.castShadow = true;
    const sleeve = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.164, 0.152, 0.18, 16)), sleeveMat);
    const lid = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)), lidMat);
    lid.position.y = 0.2;
    const straw = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.28, 8)), strawMat);
    straw.position.set(0.03, 0.34, 0);
    straw.rotation.z = -0.18;
    group.add(can, sleeve, lid, straw);

    return {
      root: group,
      kind,
      updateVisual: (_opts, time) => {
        if (!_opts.held) {
          group.rotation.y = time * 1.5;
        }
      },
      dispose: () => disposables.forEach((d) => d.dispose()),
    };
  }

  // 6b. 摸鱼珍珠奶茶 (Slacker Boba Milk Tea Cup with Tapioca Pearls & Thick Straw!)
  if (kind === 'boba_tea') {
    const cupOuterMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FFFDF8',
        roughness: 0.14,
        transparent: true,
        opacity: 0.42,
      })
    );
    const teaMat = trackMat(new THREE.MeshStandardMaterial({ color: '#DFAF7C', roughness: 0.28 }));
    const foamMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFF7E6', roughness: 0.35 }));
    const pearlMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#1F130D', roughness: 0.18, metalness: 0.12 })
    );
    const lidMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#FFE8F0', roughness: 0.25 })
    );
    const strawMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FF5D8F',
        emissive: '#FF5D8F',
        emissiveIntensity: 0.15,
        roughness: 0.32,
      })
    );

    const teaFill = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.162, 0.124, 0.34, 18)), teaMat);
    teaFill.position.y = -0.02;
    teaFill.castShadow = true;

    const foam = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.168, 0.162, 0.08, 18)), foamMat);
    foam.position.y = 0.17;

    const outerCup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.138, 0.44, 18)), cupOuterMat);
    outerCup.position.y = 0.01;

    const lidRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.182, 0.022, 8, 20)), lidMat);
    lidRim.rotation.x = Math.PI / 2;
    lidRim.position.y = 0.22;

    const straw = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.46, 10)), strawMat);
    straw.position.set(0.03, 0.28, 0);
    straw.rotation.z = -0.16;
    straw.castShadow = true;

    group.add(teaFill, foam, outerCup, lidRim, straw);

    // Visible black tapioca pearls clustered at the bottom!
    const pearlGeo = trackGeo(new THREE.SphereGeometry(0.032, 10, 8));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const r = i % 2 === 0 ? 0.095 : 0.065;
      const py = -0.15 + (i % 3) * 0.042;
      const pearl = new THREE.Mesh(pearlGeo, pearlMat);
      pearl.position.set(Math.cos(a) * r, py, Math.sin(a) * r);
      group.add(pearl);
    }

    return {
      root: group,
      kind,
      updateVisual: (opts, time) => {
        if (!opts.held) {
          group.rotation.y = time * 1.4;
        }
      },
      dispose: () => disposables.forEach((d) => d.dispose()),
    };
  }

  // 7. 香蕉皮 (Banana Peel)
  if (kind === 'banana') {
    const peelMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFE03D', roughness: 0.38 }));
    const tipMat = trackMat(new THREE.MeshStandardMaterial({ color: '#69441F', roughness: 0.7 }));

    const petalGeo = trackGeo(new THREE.CapsuleGeometry(0.08, 0.28, 6, 10));
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2;
      const petal = new THREE.Mesh(petalGeo, peelMat);
      petal.position.set(Math.cos(angle) * 0.16, 0.06, Math.sin(angle) * 0.16);
      petal.rotation.z = Math.PI * 0.36;
      petal.rotation.y = -angle;
      petal.castShadow = true;
      group.add(petal);
    }
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.06, 0.14, 10)), tipMat);
    stem.position.y = 0.2;
    group.add(stem);

    return {
      root: group,
      kind,
      updateVisual: () => {},
      dispose: () => disposables.forEach((d) => d.dispose()),
    };
  }

  // 8. 3秒定时圆球炸弹 (3s Timed Round Bomb)
  if (kind === 'bomb') {
    const bombMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#252630',
        emissive: '#FF2A2A',
        emissiveIntensity: 0.05,
        roughness: 0.28,
        metalness: 0.3,
      })
    );
    const capMat = trackMat(new THREE.MeshStandardMaterial({ color: '#6E7485', roughness: 0.4, metalness: 0.5 }));
    const sparkMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FFE047' }));

    const sphere = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(radius, 20, 16)), bombMat);
    sphere.castShadow = true;
    group.add(sphere);

    const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.1, 12)), capMat);
    cap.position.y = radius * 0.92;
    group.add(cap);

    const fuse = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.22, 8)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#E0C090', roughness: 0.9 }))
    );
    fuse.position.set(0.04, radius + 0.12, 0);
    fuse.rotation.z = -0.35;
    group.add(fuse);

    const spark = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.1, 0)), sparkMat);
    spark.position.set(0.1, radius + 0.24, 0);
    group.add(spark);

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#FF4040',
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
      })
    );
    const ring = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.5, 0.65, 24)), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -radius + 0.04;
    group.add(ring);

    return {
      root: group,
      kind,
      updateVisual: (opts, time) => {
        const fuseRatio = opts.fuseRatio ?? 0;
        const lit = fuseRatio > 0.001;
        const isGolden = Boolean(opts.isGoldenBomb);
        if (isGolden) {
          bombMat.color.set('#FFD23F');
          bombMat.emissive.set('#FF9F1C');
          bombMat.metalness = 0.85;
          bombMat.roughness = 0.16;
          ringMat.color.set('#FFD23F');
        }
        spark.visible = lit;
        ring.visible = lit;
        if (lit) {
          const freq = 8 + fuseRatio * 26;
          const pulse = 0.5 + 0.5 * Math.sin(time * freq);
          bombMat.emissiveIntensity = (isGolden ? 0.35 : 0.12) + fuseRatio * 1.15 * pulse;
          const s = 1 + fuseRatio * 0.22 * pulse;
          sphere.scale.setScalar(s);
          spark.scale.setScalar((isGolden ? 1.25 : 0.8) + pulse * 0.75);
          spark.rotation.y = time * 12;
          ring.scale.setScalar((isGolden ? 1.35 : 1.0) + fuseRatio * (isGolden ? 4.8 : 3.8));
          ringMat.opacity = 0.22 + fuseRatio * 0.38 * pulse;
        } else {
          bombMat.emissiveIntensity = isGolden ? 0.32 : 0.05;
          sphere.scale.setScalar(1);
        }
      },
      dispose: () => disposables.forEach((d) => d.dispose()),
    };
  }

  // 9. 巨型咸鱼 (Giant Salted Fish!)
  const bodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#8BBBD9', roughness: 0.35, metalness: 0.22 })
  );
  const bellyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#EAF4FA', roughness: 0.45 }));
  const finMat = trackMat(new THREE.MeshStandardMaterial({ color: '#5D8AA8', roughness: 0.5 }));
  const eyeMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FFFFFF' }));
  const pupilMat = trackMat(new THREE.MeshBasicMaterial({ color: '#1A1C24' }));

  const fishBody = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.19, 0.62, 8, 14)), bodyMat);
  fishBody.rotation.x = Math.PI / 2;
  fishBody.scale.set(0.7, 1.0, 1.0);
  fishBody.castShadow = true;
  group.add(fishBody);

  const belly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.17, 14, 12)), bellyMat);
  belly.scale.set(0.72, 0.65, 2.2);
  belly.position.set(0, -0.08, 0.02);
  group.add(belly);

  const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.36, 4)), finMat);
  tail.rotation.x = Math.PI / 2;
  tail.position.set(0, 0, -0.52);
  tail.scale.set(0.45, 1, 1);
  group.add(tail);

  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.055, 10, 8));
  const pupilGeo = trackGeo(new THREE.SphereGeometry(0.028, 8, 8));
  for (const side of [1, -1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * 0.12, 0.05, 0.28);
    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(side * 0.16, 0.05, 0.3);
    group.add(eye, pupil);
  }

  return {
    root: group,
    kind,
    updateVisual: () => {},
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/**
 * 3D Target Reticle projected onto the arena deck for eliminated spectators aiming their throwables!
 */
export function createSpectatorReticle(): {
  group: THREE.Group;
  update: (x: number, z: number, ready: boolean, time: number) => void;
} {
  const group = new THREE.Group();
  group.visible = false;

  const ringMat = new THREE.MeshBasicMaterial({
    color: '#FFE047',
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });
  const outerRing = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.86, 32), ringMat);
  outerRing.rotation.x = -Math.PI / 2;
  group.add(outerRing);

  const innerDot = new THREE.Mesh(new THREE.CircleGeometry(0.16, 18), ringMat);
  innerDot.rotation.x = -Math.PI / 2;
  group.add(innerDot);

  const barGeo = new THREE.PlaneGeometry(0.45, 0.1);
  for (let i = 0; i < 4; i++) {
    const bar = new THREE.Mesh(barGeo, ringMat);
    const a = (i / 4) * Math.PI * 2;
    bar.rotation.x = -Math.PI / 2;
    bar.rotation.z = -a;
    bar.position.set(Math.cos(a) * 0.95, 0.01, Math.sin(a) * 0.95);
    group.add(bar);
  }

  return {
    group,
    update(x: number, z: number, ready: boolean, time: number) {
      group.position.set(x, 0.06, z);
      group.rotation.y = time * (ready ? 1.8 : 0.4);
      const pulse = ready ? 1.0 + Math.sin(time * 8) * 0.08 : 0.85;
      group.scale.setScalar(pulse);
      ringMat.color.set(ready ? '#FFE047' : '#FF7B7B');
      ringMat.opacity = ready ? 0.92 : 0.45;
    },
  };
}

export interface LandingWarningVisual {
  group: THREE.Group;
  update: (x: number, z: number, progress: number, radius: number, isGolden: boolean, time: number) => void;
  dispose: () => void;
}

/**
 * Dynamic shrinking red/gold ground warning ring + drop shadow for incoming Spectator throwables!
 */
export function createLandingWarningRing(): LandingWarningVisual {
  const group = new THREE.Group();

  const shadowGeo = new THREE.CircleGeometry(1.0, 28);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: '#190E16',
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;

  const outerGeo = new THREE.RingGeometry(0.88, 1.0, 36);
  const outerMat = new THREE.MeshBasicMaterial({
    color: '#FF3B4E',
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const outerRing = new THREE.Mesh(outerGeo, outerMat);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.045;

  const fillGeo = new THREE.CircleGeometry(0.88, 32);
  const fillMat = new THREE.MeshBasicMaterial({
    color: '#FF3B4E',
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const fillDisc = new THREE.Mesh(fillGeo, fillMat);
  fillDisc.rotation.x = -Math.PI / 2;
  fillDisc.position.y = 0.038;

  const innerGeo = new THREE.RingGeometry(0.76, 0.92, 32);
  const innerMat = new THREE.MeshBasicMaterial({
    color: '#FFE066',
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const innerRing = new THREE.Mesh(innerGeo, innerMat);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.052;

  group.add(shadow, fillDisc, outerRing, innerRing);

  return {
    group,
    update(x, z, progress, radius, isGolden, time) {
      const p = THREE.MathUtils.clamp(progress, 0, 1);
      const r = Math.max(0.65, radius);
      group.position.set(x, 0, z);

      const pulse = 0.5 + 0.5 * Math.sin(time * 24);
      outerRing.scale.setScalar(r * (1 + pulse * 0.04));
      fillDisc.scale.setScalar(r);
      // Inner ring contracts cleanly from outer edge to center right as item impacts!
      const shrink = Math.max(0.14, 1 - p * 0.86);
      innerRing.scale.setScalar(r * shrink);
      // Drop shadow tightens and darkens as projectile falls closer to ground
      shadow.scale.setScalar(r * (0.28 + p * 0.45));
      shadowMat.opacity = 0.14 + p * 0.34;

      if (isGolden) {
        outerMat.color.set(pulse > 0.5 ? '#FFD23F' : '#FF3B4E');
        fillMat.color.set('#FFB703');
        fillMat.opacity = 0.18 + p * 0.22;
        innerMat.color.set('#FFF8B8');
      } else {
        outerMat.color.set('#FF3B4E');
        fillMat.color.set('#FF3B4E');
        fillMat.opacity = 0.12 + p * 0.2;
        innerMat.color.set('#FFE066');
      }
      outerMat.opacity = 0.72 + pulse * 0.28;
    },
    dispose() {
      shadowGeo.dispose();
      shadowMat.dispose();
      outerGeo.dispose();
      outerMat.dispose();
      fillGeo.dispose();
      fillMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
    },
  };
}
