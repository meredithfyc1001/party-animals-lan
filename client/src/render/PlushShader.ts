import * as THREE from 'three';

export interface PlushUniforms {
  uRimColor: { value: THREE.Color };
  uRimPower: { value: number };
  uRimIntensity: { value: number };
  uWarmShadow: { value: THREE.Color };
  uHitFlash: { value: number };
  uImmuneGlow: { value: number };
  uTime: { value: number };
  /** 0=plush, 1=gummy, 2=gold, 3=neon */
  uStyleMode: { value: number };
  uSecondaryRim: { value: THREE.Color };
}

export interface PlushMaterialHandle {
  material: THREE.MeshStandardMaterial;
  uniforms: PlushUniforms;
}

let cachedPlushBump: THREE.CanvasTexture | null = null;
let cachedCowTexture: THREE.CanvasTexture | null = null;

function getPlushMicroTexture(): THREE.CanvasTexture {
  if (cachedPlushBump) return cachedPlushBump;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 112 + Math.floor(Math.random() * 44);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  cachedPlushBump = tex;
  return tex;
}

/** Procedural dairy-cow organic black & white spots texture */
export function getCowSpotsTexture(): THREE.CanvasTexture {
  if (cachedCowTexture) return cachedCowTexture;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFFDF8';
  ctx.fillRect(0, 0, size, size);

  const spots: [number, number, number, number, number][] = [
    [42, 48, 34, 24, 0.3],
    [146, 36, 42, 28, -0.4],
    [214, 108, 36, 26, 0.6],
    [76, 134, 44, 30, -0.25],
    [164, 168, 38, 28, 0.5],
    [32, 212, 32, 24, 0.15],
    [224, 224, 34, 24, -0.5],
    [122, 232, 28, 20, 0.2],
  ];

  ctx.fillStyle = '#23232B';
  for (const [x, y, rx, ry, rot] of spots) {
    // Draw wrapped copies so seamless tiling looks clean across spheres
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        ctx.save();
        ctx.translate(x + ox, y + oy);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  cachedCowTexture = tex;
  return tex;
}

/**
 * Custom Multi-Mode Toon Material Factory:
 * Supports Plush Rim Toon (原生绒毛), Translucent Gummy Candy (草莓/薄荷果冻),
 * 24K Reflective Gold (纯金传说), Cow Spots (奶牛斑点), and Midnight Neon (暗夜霓虹).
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
    uRimPower: { value: options.rimPower ?? 2.35 },
    uRimIntensity: { value: options.rimIntensity ?? 0.62 },
    uWarmShadow: { value: new THREE.Color('#2B1810') },
    uHitFlash: { value: 0.0 },
    uImmuneGlow: { value: 0.0 },
    uTime: { value: 0.0 },
    uStyleMode: { value: styleCode },
    uSecondaryRim: { value: secRimCol },
  };

  const useBump = options.usePlushBump ?? styleCode === 0;
  const material = new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness: options.roughness ?? (styleCode === 1 ? 0.14 : styleCode === 2 ? 0.16 : 0.9),
    metalness: options.metalness ?? (styleCode === 2 ? 0.85 : 0.0),
    transparent: options.transparent ?? styleCode === 1,
    opacity: options.opacity ?? (styleCode === 1 ? 0.8 : 1.0),
    map: options.map ?? null,
    bumpMap: useBump ? getPlushMicroTexture() : null,
    bumpScale: useBump ? 0.014 : 0,
    depthWrite: styleCode === 1 ? true : true,
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = uniforms.uRimColor;
    shader.uniforms.uRimPower = uniforms.uRimPower;
    shader.uniforms.uRimIntensity = uniforms.uRimIntensity;
    shader.uniforms.uWarmShadow = uniforms.uWarmShadow;
    shader.uniforms.uHitFlash = uniforms.uHitFlash;
    shader.uniforms.uImmuneGlow = uniforms.uImmuneGlow;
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

        if (uStyleMode < 0.5) {
          // 0: Plush Velvety Toon Shader
          float softBand = smoothstep(0.05, 0.72, ndotv);
          gl_FragColor.rgb = mix(gl_FragColor.rgb + uWarmShadow * 0.28, gl_FragColor.rgb * 1.06, softBand);
          gl_FragColor.rgb += uRimColor * fresnel * uRimIntensity;
        } else if (uStyleMode < 1.5) {
          // 1: Translucent Gummy Candy Shader (Haribo Jelly SSS + Glossy Highlight!)
          float coreGlow = pow(ndotv, 1.45);
          vec3 candyScatter = uRimColor * (0.26 + 0.34 * coreGlow);
          vec3 halfVec = normalize(plushV + normalize(vec3(0.45, 0.85, 0.55)));
          float specGloss = pow(clamp(dot(plushN, halfVec), 0.0, 1.0), 42.0);
          gl_FragColor.rgb = gl_FragColor.rgb * 0.88 + candyScatter + uRimColor * fresnel * 0.92 + vec3(1.0) * specGloss * 0.65;
          gl_FragColor.a = clamp(0.68 + fresnel * 0.3 + specGloss * 0.2, 0.68, 0.96);
        } else if (uStyleMode < 2.5) {
          // 2: 24K Reflective Metallic Gold Shader (synthetic studio chrome sheen!)
          vec3 reflDir = reflect(-plushV, plushN);
          float skyBand = smoothstep(-0.35, 0.65, reflDir.y);
          float streak = pow(clamp(abs(sin(reflDir.x * 4.5 + reflDir.y * 3.0 + uTime * 0.9)), 0.0, 1.0), 6.0);
          vec3 goldEnv = mix(vec3(0.55, 0.32, 0.04), vec3(1.0, 0.93, 0.62), skyBand);
          vec3 halfVecG = normalize(plushV + normalize(vec3(0.4, 0.8, 0.6)));
          float specG = pow(clamp(dot(plushN, halfVecG), 0.0, 1.0), 32.0);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, goldEnv, 0.48) + vec3(1.0, 0.96, 0.78) * (specG * 0.72 + streak * 0.22 + fresnel * 0.55);
        } else {
          // 3: Midnight Neon Cyber Rim Shader (animated cyan-magenta neon glow!)
          float wave = 0.5 + 0.5 * sin(uTime * 3.2 + plushN.y * 4.0);
          vec3 neonCol = mix(uRimColor, uSecondaryRim, wave);
          gl_FragColor.rgb = gl_FragColor.rgb * 0.72 + neonCol * (0.12 + fresnel * 1.65);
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

  material.customProgramCacheKey = () => `plush_multi_toon_v2_${styleCode}_${options.map ? 'm' : 'n'}`;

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
        roughness: 0.16,
        metalness: 0.88,
      }),
      belly: createPlushMaterial({
        color: '#FFE985',
        rimColor: '#FFFFFF',
        styleMode: 'gold',
        roughness: 0.18,
        metalness: 0.82,
      }),
      earInner: createPlushMaterial({
        color: '#E09F1F',
        rimColor: '#FFE599',
        styleMode: 'gold',
        roughness: 0.24,
        metalness: 0.78,
      }),
      darkAccent: createPlushMaterial({
        color: '#B87B0E',
        rimColor: '#FFD670',
        styleMode: 'gold',
        roughness: 0.22,
        metalness: 0.84,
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

  if (bodyMaterialId === 'cow_spots') {
    const cowTex = getCowSpotsTexture();
    return {
      fur: createPlushMaterial({
        color: '#FFFFFF',
        rimColor: '#EEF4FF',
        map: cowTex,
        rimPower: 2.2,
        rimIntensity: 0.55,
      }),
      belly: createPlushMaterial({
        color: '#FFFDF8',
        rimColor: '#FFFFFF',
        rimPower: 2.4,
        rimIntensity: 0.5,
      }),
      earInner: createPlushMaterial({
        color: '#FFAFCC',
        rimColor: '#FFE5EC',
        rimPower: 2.5,
        rimIntensity: 0.42,
      }),
      darkAccent: createPlushMaterial({
        color: '#22222A',
        rimColor: '#8E9AAF',
        rimPower: 2.4,
        rimIntensity: 0.5,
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
        roughness: 0.52,
      }),
      belly: createPlushMaterial({
        color: '#2B1D52',
        rimColor: '#9B5DE5',
        secondaryRimColor: '#00BBF9',
        styleMode: 'neon',
        rimPower: 2.1,
        roughness: 0.55,
      }),
      earInner: createPlushMaterial({
        color: '#FF2A85',
        rimColor: '#FEE440',
        secondaryRimColor: '#00F5D4',
        styleMode: 'neon',
        rimPower: 2.0,
        roughness: 0.4,
      }),
      darkAccent: createPlushMaterial({
        color: '#100A22',
        rimColor: '#00BBF9',
        secondaryRimColor: '#F15BB5',
        styleMode: 'neon',
        rimPower: 1.8,
        roughness: 0.48,
      }),
    };
  }

  // Default: Native Plush Rim Toon
  return {
    fur: createPlushMaterial({
      color: palette.primaryColor,
      rimColor: palette.rimColor,
      rimPower: 2.2,
      rimIntensity: 0.65,
    }),
    belly: createPlushMaterial({
      color: palette.bellyColor,
      rimColor: '#FFFFFF',
      rimPower: 2.4,
      rimIntensity: 0.55,
    }),
    earInner: createPlushMaterial({
      color: palette.earInnerColor,
      rimColor: '#FFD6DC',
      rimPower: 2.6,
      rimIntensity: 0.4,
    }),
    darkAccent: createPlushMaterial({
      color: '#24262E',
      rimColor: '#7C8BA1',
      rimPower: 2.5,
      rimIntensity: 0.45,
    }),
  };
}
