import * as THREE from 'three';

export interface PlushUniforms {
  uRimColor: { value: THREE.Color };
  uRimPower: { value: number };
  uRimIntensity: { value: number };
  uWarmShadow: { value: THREE.Color };
  uHitFlash: { value: number };
  uImmuneGlow: { value: number };
  uUnderdogGlow: { value: number };
  uTime: { value: number };
  /** 0=plush, 1=gummy, 2=gold, 3=neon */
  uStyleMode: { value: number };
  uSecondaryRim: { value: THREE.Color };
}

export interface PlushMaterialHandle {
  material: THREE.MeshStandardMaterial;
  uniforms: PlushUniforms;
}

let globalMaxAnisotropy = 8;
let cachedPlushBump: THREE.CanvasTexture | null = null;
let cachedCowTexture: THREE.CanvasTexture | null = null;
let cachedTigerTexture: THREE.CanvasTexture | null = null;
let cachedSakuraTexture: THREE.CanvasTexture | null = null;

export function setPlushTextureAnisotropy(maxAniso: number): void {
  globalMaxAnisotropy = Math.max(1, Math.min(16, maxAniso));
  for (const tex of [cachedPlushBump, cachedCowTexture, cachedTigerTexture, cachedSakuraTexture]) {
    if (tex) {
      tex.anisotropy = globalMaxAnisotropy;
      tex.needsUpdate = true;
    }
  }
}

/**
 * 512x512 Seamless Woven Coral-Fleece Plush Fiber Bump Texture:
 * Replaces coarse random noise with fine knitted warp/weft loops, soft plush micro-tufts,
 * and organic velvet pile variation so characters look tactile and huggable up close!
 */
function getPlushMicroTexture(): THREE.CanvasTexture {
  if (cachedPlushBump) return cachedPlushBump;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const tau = Math.PI * 2;
  let seed = 13379;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let y = 0; y < size; y++) {
    const ny = y / size;
    for (let x = 0; x < size; x++) {
      const nx = x / size;
      // Fine woven coral-fleece knit pattern (seamless periodic frequencies)
      const warp = Math.sin(nx * tau * 36 + Math.sin(ny * tau * 18) * 0.55);
      const weft = Math.cos(ny * tau * 36 + Math.cos(nx * tau * 18) * 0.55);
      const diagonalTuft = Math.sin((nx * 24 + ny * 24) * tau) * Math.cos((nx * 24 - ny * 24) * tau);
      const softPile = Math.sin(nx * tau * 8) * Math.cos(ny * tau * 8) * 0.35;
      const microFuzz = (nextRand() - 0.5) * 0.55;

      const combined = warp * 0.24 + weft * 0.24 + diagonalTuft * 0.26 + softPile * 0.14 + microFuzz * 0.22;
      const v = Math.max(0, Math.min(255, Math.round(128 + combined * 78)));
      const i = (y * size + x) * 4;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.anisotropy = globalMaxAnisotropy;
  cachedPlushBump = tex;
  return tex;
}

/** 1024x1024 Smooth Anti-Aliased Organic Dairy-Cow Spots Texture */
export function getCowSpotsTexture(): THREE.CanvasTexture {
  if (cachedCowTexture) return cachedCowTexture;
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Warm creamy milk-white fleece base
  const bg = ctx.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, '#FFFDF9');
  bg.addColorStop(0.5, '#FDF9F0');
  bg.addColorStop(1, '#FFFDF9');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Organic multi-lobe cow patches (wrapped seamlessly across 1024x1024 borders)
  const spots: Array<{ x: number; y: number; r: number; rot: number; lobes: [number, number, number, number][] }> = [
    { x: 168, y: 192, r: 1, rot: 0.32, lobes: [[0, 0, 128, 92], [58, -32, 74, 56], [-52, 28, 66, 48]] },
    { x: 584, y: 148, r: 1, rot: -0.42, lobes: [[0, 0, 152, 102], [-66, 36, 78, 54], [64, -22, 68, 52]] },
    { x: 856, y: 432, r: 1, rot: 0.58, lobes: [[0, 0, 136, 98], [46, 42, 72, 54], [-56, -24, 64, 50]] },
    { x: 304, y: 536, r: 1, rot: -0.24, lobes: [[0, 0, 162, 112], [68, 28, 76, 62], [-62, -32, 68, 52]] },
    { x: 656, y: 672, r: 1, rot: 0.48, lobes: [[0, 0, 144, 104], [-54, -36, 72, 54], [52, 34, 62, 46]] },
    { x: 128, y: 848, r: 1, rot: 0.16, lobes: [[0, 0, 122, 88], [48, -28, 66, 52]] },
    { x: 896, y: 896, r: 1, rot: -0.5, lobes: [[0, 0, 132, 92], [-48, 30, 68, 50]] },
    { x: 488, y: 928, r: 1, rot: 0.22, lobes: [[0, 0, 110, 78], [42, 22, 56, 42]] },
  ];

  ctx.fillStyle = '#20212A';
  for (const sp of spots) {
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        ctx.save();
        ctx.translate(sp.x + ox, sp.y + oy);
        ctx.rotate(sp.rot);
        for (const [lx, ly, rx, ry] of sp.lobes) {
          ctx.beginPath();
          ctx.ellipse(lx, ly, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  // Subtle soft fleece shading micro-tint
  ctx.fillStyle = 'rgba(255, 248, 236, 0.06)';
  for (let y = 0; y < size; y += 8) {
    ctx.fillRect(0, y, size, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = globalMaxAnisotropy;
  cachedCowTexture = tex;
  return tex;
}

/** 1024x1024 High-Definition Amber Tiger Stripes Texture */
export function getTigerStripesTexture(): THREE.CanvasTexture {
  if (cachedTigerTexture) return cachedTigerTexture;
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, '#FFA62B');
  bg.addColorStop(0.5, '#F47A1F');
  bg.addColorStop(1, '#E86A14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Subtle warm golden fur bands
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 224, 148, 0.08)' : 'rgba(130, 52, 8, 0.06)';
    ctx.fillRect(0, i * (size / 16), size, size / 32);
  }

  // Tapered organic black tiger stripes (seamless horizontal bands)
  const drawStripe = (cx: number, cy: number, len: number, thick: number, angle: number, curve: number) => {
    for (const ox of [-size, 0, size]) {
      ctx.save();
      ctx.translate(cx + ox, cy);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(-len * 0.5, 0);
      ctx.quadraticCurveTo(0, -thick + curve, len * 0.5, 0);
      ctx.quadraticCurveTo(0, thick + curve, -len * 0.5, 0);
      ctx.closePath();
      ctx.fillStyle = '#1E1612';
      ctx.fill();
      ctx.restore();
    }
  };

  let seed = 42071;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let row = 0; row < 9; row++) {
    const baseY = (row + 0.5) * (size / 9);
    const count = 4;
    for (let col = 0; col < count; col++) {
      const cx = (col + (row % 2) * 0.45) * (size / count) + (rand() - 0.5) * 60;
      const cy = baseY + (rand() - 0.5) * 28;
      const len = 170 + rand() * 145;
      const thick = 22 + rand() * 20;
      const angle = (rand() - 0.5) * 0.34;
      const curve = (rand() - 0.5) * 32;
      drawStripe(cx, cy, len, thick, angle, curve);
    }
  }

  // Soft fleece micro-tufts
  ctx.fillStyle = 'rgba(255, 244, 214, 0.05)';
  for (let y = 0; y < size; y += 6) {
    ctx.fillRect(0, y, size, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = globalMaxAnisotropy;
  cachedTigerTexture = tex;
  return tex;
}

/** 1024x1024 Soft Sakura Velvet Texture with subtle 5-petal blossom motif */
export function getSakuraVelvetTexture(): THREE.CanvasTexture {
  if (cachedSakuraTexture) return cachedSakuraTexture;
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, '#FFD6E7');
  bg.addColorStop(0.5, '#FFC2DA');
  bg.addColorStop(1, '#FFE8F1');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Soft cloud bokeh glows
  for (const [bx, by, br] of [
    [220, 260, 220],
    [760, 180, 240],
    [540, 620, 260],
    [160, 820, 200],
    [880, 780, 220],
  ] as const) {
    const rad = ctx.createRadialGradient(bx, by, 10, bx, by, br);
    rad.addColorStop(0, 'rgba(255, 250, 253, 0.45)');
    rad.addColorStop(1, 'rgba(255, 194, 218, 0)');
    ctx.fillStyle = rad;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Delicate sakura 5-petal blossoms & floating petals
  const drawBlossom = (cx: number, cy: number, r: number, rot: number, alpha: number) => {
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        ctx.save();
        ctx.translate(cx + ox, cy + oy);
        ctx.rotate(rot);
        ctx.globalAlpha = alpha;
        for (let p = 0; p < 5; p++) {
          ctx.save();
          ctx.rotate((p * Math.PI * 2) / 5);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(-r * 0.45, -r * 0.4, -r * 0.52, -r * 0.95, -r * 0.14, -r);
          ctx.lineTo(0, -r * 0.78);
          ctx.lineTo(r * 0.14, -r);
          ctx.bezierCurveTo(r * 0.52, -r * 0.95, r * 0.45, -r * 0.4, 0, 0);
          ctx.closePath();
          ctx.fillStyle = '#FFF5F9';
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = '#FF75A0';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  };

  let seed = 88219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 16; i++) {
    drawBlossom(rand() * size, rand() * size, 32 + rand() * 34, rand() * Math.PI * 2, 0.55 + rand() * 0.35);
  }
  ctx.fillStyle = 'rgba(255, 117, 160, 0.35)';
  for (let i = 0; i < 38; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const ang = rand() * Math.PI * 2;
    const pr = 10 + rand() * 14;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.ellipse(0, 0, pr * 0.48, pr, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = globalMaxAnisotropy;
  cachedSakuraTexture = tex;
  return tex;
}

/**
 * Custom Multi-Mode PBR + Velvety Rim Toon Material Factory:
 * Supports Plush Velvet Toon (编织珊瑚绒), Translucent Gummy Candy (草莓/薄荷果冻),
 * 24K Reflective Gold (纯金传说), 1K Cow Spots (奶牛斑点), and Midnight Neon (暗夜霓虹).
 */
export function createPlushMaterial(options: {
  color: string | number;
  rimColor?: string | number;
  rimPower?: number;
  rimIntensity?: number;
  roughness?: number;
  metalness?: number;
  transparent?: boolean;
  opacity?: number;
  styleMode?: 'plush' | 'gummy' | 'gold' | 'neon';
  secondaryRimColor?: string | number;
  map?: THREE.Texture | null;
  usePlushBump?: boolean;
}): PlushMaterialHandle {
  const baseColor = new THREE.Color(options.color);
  const rimCol = new THREE.Color(options.rimColor ?? '#FFF1D6');
  const secRimCol = new THREE.Color(options.secondaryRimColor ?? '#FF4FD8');
  const styleCode =
    options.styleMode === 'gummy'
      ? 1
      : options.styleMode === 'gold'
        ? 2
        : options.styleMode === 'neon'
          ? 3
          : 0;

  const uniforms: PlushUniforms = {
    uRimColor: { value: rimCol },
    uRimPower: { value: options.rimPower ?? 2.4 },
    uRimIntensity: { value: options.rimIntensity ?? 0.56 },
    uWarmShadow: { value: new THREE.Color('#2D1A12') },
    uHitFlash: { value: 0.0 },
    uImmuneGlow: { value: 0.0 },
    uUnderdogGlow: { value: 0.0 },
    uTime: { value: 0.0 },
    uStyleMode: { value: styleCode },
    uSecondaryRim: { value: secRimCol },
  };

  const useBump = options.usePlushBump ?? styleCode === 0;
  const material = new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness: options.roughness ?? (styleCode === 1 ? 0.1 : styleCode === 2 ? 0.14 : 0.92),
    metalness: options.metalness ?? (styleCode === 2 ? 0.92 : 0.0),
    envMapIntensity: styleCode === 2 ? 1.45 : styleCode === 1 ? 1.25 : styleCode === 3 ? 0.85 : 0.42,
    transparent: options.transparent ?? styleCode === 1,
    opacity: options.opacity ?? (styleCode === 1 ? 0.8 : 1.0),
    map: options.map ?? null,
    bumpMap: useBump ? getPlushMicroTexture() : null,
    bumpScale: useBump ? 0.022 : 0,
    depthWrite: true,
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = uniforms.uRimColor;
    shader.uniforms.uRimPower = uniforms.uRimPower;
    shader.uniforms.uRimIntensity = uniforms.uRimIntensity;
    shader.uniforms.uWarmShadow = uniforms.uWarmShadow;
    shader.uniforms.uHitFlash = uniforms.uHitFlash;
    shader.uniforms.uImmuneGlow = uniforms.uImmuneGlow;
    shader.uniforms.uUnderdogGlow = uniforms.uUnderdogGlow;
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uStyleMode = uniforms.uStyleMode;
    shader.uniforms.uSecondaryRim = uniforms.uSecondaryRim;

    shader.fragmentShader =
      `
      uniform vec3 uRimColor;
      uniform float uRimPower;
      uniform float uRimIntensity;
      uniform vec3 uWarmShadow;
      uniform float uHitFlash;
      uniform float uImmuneGlow;
      uniform float uUnderdogGlow;
      uniform float uTime;
      uniform float uStyleMode;
      uniform vec3 uSecondaryRim;
      ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `
      {
        vec3 plushN = normalize(vNormal);
        vec3 plushV = normalize(vViewPosition);
        float ndotv = clamp(dot(plushN, plushV), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, uRimPower);
        // Zero-cost vertical hemisphere volume AO (warmer tucked undersides, softly lifted top crown)
        float hemiUp = smoothstep(-0.78, 0.85, plushN.y);
        float hemiAO = mix(0.84, 1.06, hemiUp);

        if (uStyleMode < 0.5) {
          // 0: Soft Woven Coral-Fleece Velvet Rim Diffuse + Hemisphere Volume AO
          float velvetWrap = smoothstep(0.02, 0.78, ndotv);
          float sheenBand = smoothstep(0.18, 0.92, 1.0 - ndotv);
          vec3 warmUnderside = uWarmShadow * (1.0 - hemiUp) * 0.14;
          gl_FragColor.rgb = mix(gl_FragColor.rgb + uWarmShadow * 0.18, gl_FragColor.rgb * 1.03, velvetWrap);
          gl_FragColor.rgb = gl_FragColor.rgb * hemiAO + warmUnderside;
          gl_FragColor.rgb += uRimColor * (fresnel * uRimIntensity * mix(0.72, 1.12, hemiUp) + sheenBand * 0.07 + hemiUp * hemiUp * 0.045);
        } else if (uStyleMode < 1.5) {
          // 1: Translucent Gummy Candy Shader (Haribo Jelly SSS + PBR Glossy Highlight!)
          float coreGlow = pow(ndotv, 1.4);
          vec3 candyScatter = uRimColor * (0.22 + 0.3 * coreGlow);
          vec3 halfVec = normalize(plushV + normalize(vec3(0.45, 0.85, 0.55)));
          float specGloss = pow(clamp(dot(plushN, halfVec), 0.0, 1.0), 54.0);
          gl_FragColor.rgb = gl_FragColor.rgb * mix(0.82, 0.94, hemiUp) + candyScatter + uRimColor * fresnel * 0.84 + vec3(1.0) * specGloss * 0.72;
          gl_FragColor.a = clamp(0.68 + fresnel * 0.3 + specGloss * 0.2, 0.68, 0.96);
        } else if (uStyleMode < 2.5) {
          // 2: 24K Reflective Metallic Gold Shader (harmonized with PMREM RoomEnvironment!)
          vec3 reflDir = reflect(-plushV, plushN);
          float streak = pow(clamp(abs(sin(reflDir.x * 4.5 + reflDir.y * 3.0 + uTime * 0.9)), 0.0, 1.0), 7.0);
          vec3 halfVecG = normalize(plushV + normalize(vec3(0.4, 0.8, 0.6)));
          float specG = pow(clamp(dot(plushN, halfVecG), 0.0, 1.0), 42.0);
          gl_FragColor.rgb = gl_FragColor.rgb * mix(0.95, 1.05, hemiUp) + vec3(1.0, 0.94, 0.72) * (specG * 0.42 + streak * 0.16 + fresnel * 0.36);
        } else {
          // 3: Midnight Neon Cyber Rim Shader (animated cyan-magenta neon bloom rim!)
          float wave = 0.5 + 0.5 * sin(uTime * 3.2 + plushN.y * 4.0);
          vec3 neonCol = mix(uRimColor, uSecondaryRim, wave);
          gl_FragColor.rgb = gl_FragColor.rgb * mix(0.66, 0.78, hemiUp) + neonCol * (0.14 + fresnel * 1.75);
        }

        // 🔥 Underdog Comeback Buff (绝境斗气) warm fiery fighting-spirit aura rim!
        if (uUnderdogGlow > 0.001) {
          float auraPulse = 0.72 + 0.28 * sin(uTime * 11.0 + plushN.y * 5.0);
          vec3 fireCol = mix(vec3(1.0, 0.36, 0.08), vec3(1.0, 0.84, 0.22), fresnel);
          gl_FragColor.rgb += fireCol * (0.1 + fresnel * 0.92) * uUnderdogGlow * auraPulse;
        }

        // Wake-immunity shimmer shield
        if (uImmuneGlow > 0.001) {
          vec3 shieldCol = vec3(0.45, 0.95, 1.0);
          gl_FragColor.rgb += shieldCol * (0.25 + fresnel * 0.95) * uImmuneGlow;
        }

        // Crisp comic hit-flash
        if (uHitFlash > 0.001) {
          gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, 0.98, 0.92), uHitFlash * 0.72);
        }
      }
      #include <dithering_fragment>
      `
    );
  };

  material.customProgramCacheKey = () => `plush_multi_toon_v4_${styleCode}_${options.map ? 'm' : 'n'}`;

  return { material, uniforms };
}

export interface BodyMaterialPreset {
  fur: PlushMaterialHandle;
  belly: PlushMaterialHandle;
  earInner: PlushMaterialHandle;
  darkAccent: PlushMaterialHandle;
}

/**
 * Generates a complete set of harmonized body materials for any (Species, BodyMaterialId) pair!
 */
export function createBodyMaterialSet(
  palette: {
    primaryColor: string;
    bellyColor: string;
    earInnerColor: string;
    rimColor: string;
  },
  bodyMaterialId: string
): BodyMaterialPreset {
  if (bodyMaterialId === 'gold_legend') {
    return {
      fur: createPlushMaterial({
        color: '#FFD23F',
        rimColor: '#FFF5C2',
        styleMode: 'gold',
        roughness: 0.14,
        metalness: 0.92,
      }),
      belly: createPlushMaterial({
        color: '#FFE985',
        rimColor: '#FFFFFF',
        styleMode: 'gold',
        roughness: 0.16,
        metalness: 0.88,
      }),
      earInner: createPlushMaterial({
        color: '#E09F1F',
        rimColor: '#FFE599',
        styleMode: 'gold',
        roughness: 0.22,
        metalness: 0.84,
      }),
      darkAccent: createPlushMaterial({
        color: '#B87B0E',
        rimColor: '#FFD670',
        styleMode: 'gold',
        roughness: 0.2,
        metalness: 0.88,
      }),
    };
  }

  if (bodyMaterialId === 'gummy_strawberry') {
    return {
      fur: createPlushMaterial({
        color: '#FF477E',
        rimColor: '#FF9EBB',
        styleMode: 'gummy',
        transparent: true,
        opacity: 0.78,
      }),
      belly: createPlushMaterial({
        color: '#FF85A1',
        rimColor: '#FFD6E0',
        styleMode: 'gummy',
        transparent: true,
        opacity: 0.82,
      }),
      earInner: createPlushMaterial({
        color: '#FF2A6D',
        rimColor: '#FF85A1',
        styleMode: 'gummy',
        transparent: true,
        opacity: 0.82,
      }),
      darkAccent: createPlushMaterial({
        color: '#C9184A',
        rimColor: '#FF758F',
        styleMode: 'gummy',
        transparent: true,
        opacity: 0.84,
      }),
    };
  }

  if (bodyMaterialId === 'gummy_mint') {
    return {
      fur: createPlushMaterial({
        color: '#2CEAA3',
        rimColor: '#B5FFE1',
        styleMode: 'gummy',
        transparent: true,
        opacity: 0.78,
      }),
      belly: createPlushMaterial({
        color: '#7CF6C8',
        rimColor: '#E0FFF4',
        styleMode: 'gummy',
        transparent: true,
        opacity: 0.82,
      }),
      earInner: createPlushMaterial({
        color: '#17C3B2',
        rimColor: '#9BF6FF',
        styleMode: 'gummy',
        transparent: true,
        opacity: 0.82,
      }),
      darkAccent: createPlushMaterial({
        color: '#0B8F7E',
        rimColor: '#64DFDF',
        styleMode: 'gummy',
        transparent: true,
        opacity: 0.84,
      }),
    };
  }

  if (bodyMaterialId === 'gummy_blueberry') {
    return {
      fur: createPlushMaterial({
        color: '#3A5BFF',
        rimColor: '#99B8FF',
        styleMode: 'gummy',
        transparent: true,
        opacity: 0.78,
      }),
      belly: createPlushMaterial({
        color: '#7BA2FF',
        rimColor: '#D6E4FF',
        styleMode: 'gummy',
        transparent: true,
        opacity: 0.82,
      }),
      earInner: createPlushMaterial({
        color: '#2B3FD6',
        rimColor: '#8CA8FF',
        styleMode: 'gummy',
        transparent: true,
        opacity: 0.82,
      }),
      darkAccent: createPlushMaterial({
        color: '#1B248A',
        rimColor: '#6E88FF',
        styleMode: 'gummy',
        transparent: true,
        opacity: 0.84,
      }),
    };
  }

  if (bodyMaterialId === 'tiger_stripes') {
    const tigerTex = getTigerStripesTexture();
    return {
      fur: createPlushMaterial({
        color: '#FFFFFF',
        rimColor: '#FFD89E',
        map: tigerTex,
        rimPower: 2.3,
        rimIntensity: 0.52,
      }),
      belly: createPlushMaterial({
        color: '#FFF2DC',
        rimColor: '#FFFFFF',
        rimPower: 2.45,
        rimIntensity: 0.45,
      }),
      earInner: createPlushMaterial({
        color: '#3A2318',
        rimColor: '#9E7358',
        rimPower: 2.5,
        rimIntensity: 0.38,
      }),
      darkAccent: createPlushMaterial({
        color: '#1E1815',
        rimColor: '#7A685C',
        rimPower: 2.4,
        rimIntensity: 0.4,
      }),
    };
  }

  if (bodyMaterialId === 'sakura_velvet') {
    const sakuraTex = getSakuraVelvetTexture();
    return {
      fur: createPlushMaterial({
        color: '#FFFFFF',
        rimColor: '#FFF0F6',
        map: sakuraTex,
        rimPower: 2.0,
        rimIntensity: 0.68,
        roughness: 0.88,
      }),
      belly: createPlushMaterial({
        color: '#FFF9FB',
        rimColor: '#FFFFFF',
        rimPower: 2.2,
        rimIntensity: 0.56,
        roughness: 0.9,
      }),
      earInner: createPlushMaterial({
        color: '#FF8FAB',
        rimColor: '#FFE5EC',
        rimPower: 2.4,
        rimIntensity: 0.46,
      }),
      darkAccent: createPlushMaterial({
        color: '#703D57',
        rimColor: '#D69FBE',
        rimPower: 2.3,
        rimIntensity: 0.48,
      }),
    };
  }

  if (bodyMaterialId === 'cow_spots') {
    const cowTex = getCowSpotsTexture();
    return {
      fur: createPlushMaterial({
        color: '#FFFFFF',
        rimColor: '#EEF4FF',
        map: cowTex,
        rimPower: 2.3,
        rimIntensity: 0.5,
      }),
      belly: createPlushMaterial({
        color: '#FFFDF8',
        rimColor: '#FFFFFF',
        rimPower: 2.45,
        rimIntensity: 0.45,
      }),
      earInner: createPlushMaterial({
        color: '#FFAFCC',
        rimColor: '#FFE5EC',
        rimPower: 2.5,
        rimIntensity: 0.4,
      }),
      darkAccent: createPlushMaterial({
        color: '#22222A',
        rimColor: '#8E9AAF',
        rimPower: 2.4,
        rimIntensity: 0.45,
      }),
    };
  }

  if (bodyMaterialId === 'midnight_neon') {
    return {
      fur: createPlushMaterial({
        color: '#1A1333',
        rimColor: '#00F5D4',
        secondaryRimColor: '#FF2A85',
        styleMode: 'neon',
        rimPower: 1.9,
        roughness: 0.48,
      }),
      belly: createPlushMaterial({
        color: '#2B1D52',
        rimColor: '#9B5DE5',
        secondaryRimColor: '#00BBF9',
        styleMode: 'neon',
        rimPower: 2.1,
        roughness: 0.5,
      }),
      earInner: createPlushMaterial({
        color: '#FF2A85',
        rimColor: '#FEE440',
        secondaryRimColor: '#00F5D4',
        styleMode: 'neon',
        rimPower: 2.0,
        roughness: 0.36,
      }),
      darkAccent: createPlushMaterial({
        color: '#100A22',
        rimColor: '#00BBF9',
        secondaryRimColor: '#F15BB5',
        styleMode: 'neon',
        rimPower: 1.8,
        roughness: 0.44,
      }),
    };
  }

  // Default: Native Woven Coral-Fleece Plush Rim Toon
  return {
    fur: createPlushMaterial({
      color: palette.primaryColor,
      rimColor: palette.rimColor,
      rimPower: 2.3,
      rimIntensity: 0.56,
    }),
    belly: createPlushMaterial({
      color: palette.bellyColor,
      rimColor: '#FFFFFF',
      rimPower: 2.45,
      rimIntensity: 0.48,
    }),
    earInner: createPlushMaterial({
      color: palette.earInnerColor,
      rimColor: '#FFD6DC',
      rimPower: 2.6,
      rimIntensity: 0.38,
    }),
    darkAccent: createPlushMaterial({
      color: '#24262E',
      rimColor: '#7C8BA1',
      rimPower: 2.5,
      rimIntensity: 0.42,
    }),
  };
}
