import * as THREE from 'three';
import {
  DEFAULT_CORGI_LOADOUT,
  SPECIES_PALETTES,
  type CosmeticLoadout,
  type CosmeticSlot,
  type SpeciesId,
} from '@shared/cosmetics';
import { TEAM_META } from '@shared/constants';
import type { CharacterSnapshot, FacialExpression } from '@shared/protocol';
import {
  createBodyMaterialSet,
  createPlushMaterial,
  type BodyMaterialPreset,
  type PlushMaterialHandle,
} from '../render/PlushShader';
import {
  buildOutfitArmSleeve,
  buildWearableCosmetic,
  type MountedCosmeticHandle,
  type OutfitArmSleeveHandle,
} from './CosmeticAssembler';

export interface CharacterMountAnchors {
  BodyMaterial: THREE.Group;
  Outfit: THREE.Group;
  HeadTop: THREE.Group;
  Eyes: THREE.Group;
  Neck: THREE.Group;
  Back: THREE.Group;
}

export interface PreviewAnimationOptions {
  expr?: FacialExpression;
  running?: boolean;
  jumping?: boolean;
  isKo?: boolean;
}

export interface ProceduralAnimalRig {
  species: SpeciesId;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headPivot: THREE.Group;
  leftEarPivot: THREE.Group;
  rightEarPivot: THREE.Group;
  tailPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftArmMesh: THREE.Group;
  rightArmMesh: THREE.Group;
  leftHandBall: THREE.Mesh;
  rightHandBall: THREE.Mesh;
  koStarsGroup: THREE.Group;
  chargeRing: THREE.Mesh;
  shadowBlob: THREE.Mesh;
  anchors: CharacterMountAnchors;
  applyLoadout: (loadout: CosmeticLoadout) => void;
  updateFromState: (
    pos: THREE.Vector3,
    quat: THREE.Quaternion,
    leftHandWorld: THREE.Vector3,
    rightHandWorld: THREE.Vector3,
    snap: CharacterSnapshot,
    dt: number,
    time: number
  ) => void;
  updatePreview: (dt: number, time: number, opts?: PreviewAnimationOptions) => void;
  dispose: () => void;
}

const tmpVecA = new THREE.Vector3();
const tmpVecB = new THREE.Vector3();
const tmpVecC = new THREE.Vector3();
const tmpBasisX = new THREE.Vector3();
const tmpBasisZ = new THREE.Vector3();
const tmpRefLeft = new THREE.Vector3();
const tmpRefForward = new THREE.Vector3();
const tmpMat4 = new THREE.Matrix4();
const tmpQuat = new THREE.Quaternion();
const localLeftVec = new THREE.Vector3(1, 0, 0);
const localForwardVec = new THREE.Vector3(0, 0, 1);

let cachedSpiralEyeTex: THREE.CanvasTexture | null = null;
let cachedBlushTex: THREE.CanvasTexture | null = null;
let cachedContactShadowTex: THREE.CanvasTexture | null = null;
let cachedPlushStitchTex: THREE.CanvasTexture | null = null;

/** Crisp cartoon rotating mosquito-coil spiral texture (@ ᴥ @) for KO dizzy eyes! */
function getSpiralEyeTexture(): THREE.CanvasTexture {
  if (cachedSpiralEyeTex) return cachedSpiralEyeTex;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#231F2A';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const cx = size / 2;
  const cy = size / 2;
  const turns = 2.6;
  const maxR = size * 0.41;
  for (let i = 0; i <= 140; i++) {
    const t = i / 140;
    const ang = t * Math.PI * 2 * turns;
    const r = t * maxR;
    const x = cx + Math.cos(ang) * r;
    const y = cy + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedSpiralEyeTex = tex;
  return tex;
}

/** 128x128 Soft Airbrushed Radial Coral-Pink Blush Texture */
function getSoftBlushTexture(): THREE.CanvasTexture {
  if (cachedBlushTex) return cachedBlushTex;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 2, half, half, half - 2);
  grad.addColorStop(0.0, 'rgba(255, 118, 144, 0.80)');
  grad.addColorStop(0.38, 'rgba(255, 134, 158, 0.55)');
  grad.addColorStop(0.72, 'rgba(255, 148, 170, 0.18)');
  grad.addColorStop(1.0, 'rgba(255, 156, 176, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedBlushTex = tex;
  return tex;
}

/** 128x128 Soft Quadratic-Falloff Radial Contact Shadow Texture (Zero-Cost Soft Grounding!) */
function getContactShadowTexture(): THREE.CanvasTexture {
  if (cachedContactShadowTex) return cachedContactShadowTex;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 1, half, half, half - 1);
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const alpha = Math.max(0, 0.92 * (1 - t) * (1 - t));
    grad.addColorStop(t, `rgba(22, 31, 56, ${alpha.toFixed(4)})`);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedContactShadowTex = tex;
  return tex;
}

/** 64x256 Subtle Hand-Sewn Plush Craft Stitching Texture */
function getPlushStitchTexture(): THREE.CanvasTexture {
  if (cachedPlushStitchTex) return cachedPlushStitchTex;
  const w = 64;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Subtle indented center seam crease
  const crease = ctx.createLinearGradient(0, 0, w, 0);
  crease.addColorStop(0.2, 'rgba(42, 26, 20, 0)');
  crease.addColorStop(0.5, 'rgba(42, 26, 20, 0.14)');
  crease.addColorStop(0.8, 'rgba(42, 26, 20, 0)');
  ctx.fillStyle = crease;
  ctx.fillRect(0, 0, w, h);

  // Delicate dashed hand-stitched plush thread marks
  ctx.lineCap = 'round';
  for (let y = 10; y < h; y += 24) {
    ctx.strokeStyle = 'rgba(48, 30, 22, 0.36)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, y);
    ctx.lineTo(w * 0.5, y + 11);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 248, 236, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + 4, y + 1);
    ctx.lineTo(w * 0.5 + 4, y + 10);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  cachedPlushStitchTex = tex;
  return tex;
}

/**
 * Generates a single-mesh C1-smooth rounded plush cone (LatheGeometry) with a soft hemispherical tip!
 * Eliminates harsh geometric needle points on ears, crocodile spikes, duck tail feathers, and tails.
 */
function createRoundedConeGeo(
  bottomR: number,
  tipR: number,
  height: number,
  radialSegments = 16
): THREE.LatheGeometry {
  const halfH = height * 0.5;
  const safeTipR = Math.min(tipR, bottomR * 0.85, height * 0.46);
  const tipCenterY = halfH - safeTipR;
  const dy = Math.max(0.001, tipCenterY - -halfH);
  const dr = Math.max(0, bottomR - safeTipR);
  const sinTheta = Math.min(0.92, dr / Math.hypot(dy, dr));
  const thetaStart = Math.asin(sinTheta);

  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, -halfH),
    new THREE.Vector2(bottomR, -halfH),
  ];
  const arcSegs = 6;
  for (let i = 0; i <= arcSegs; i++) {
    const phi = THREE.MathUtils.lerp(thetaStart, Math.PI * 0.5, i / arcSegs);
    const r = Math.max(0.0005, safeTipR * Math.cos(phi));
    const y = tipCenterY + safeTipR * Math.sin(phi);
    pts.push(new THREE.Vector2(r, y));
  }

  const geo = new THREE.LatheGeometry(pts, radialSegments);
  geo.computeVertexNormals();
  return geo;
}

/** Gently bowed quad patch that wraps snugly over a plush cheek with clean [0..1] radial UVs */
function createCurvedBlushGeo(width: number, height: number, bend = 0.022): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 6, 4);
  const pos = geo.attributes.position;
  const hw = width * 0.5;
  const hh = height * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const nx = pos.getX(i) / hw;
    const ny = pos.getY(i) / hh;
    pos.setZ(i, -(nx * nx + ny * ny) * bend);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/** Lightweight curved ribbon strip lying on an ellipsoid surface for plush craft seam stitching */
function createEllipsoidStitchRibbon(opts: {
  rx: number;
  ry: number;
  rz: number;
  width: number;
  segments: number;
  pointAt: (t: number) => THREE.Vector3;
}): THREE.BufferGeometry {
  const { rx, ry, rz, width, segments, pointAt } = opts;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const hw = width * 0.5;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    pts.push(pointAt(i / segments));
  }

  const tangent = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const side = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = pts[i];
    if (i === 0) tangent.subVectors(pts[1], pts[0]);
    else if (i === segments) tangent.subVectors(pts[segments], pts[segments - 1]);
    else tangent.subVectors(pts[i + 1], pts[i - 1]);
    tangent.normalize();

    normal.set(p.x / (rx * rx), p.y / (ry * ry), p.z / (rz * rz)).normalize();
    side.crossVectors(tangent, normal).normalize();

    const lx = p.x - side.x * hw;
    const ly = p.y - side.y * hw;
    const lz = p.z - side.z * hw;
    const rpx = p.x + side.x * hw;
    const rpy = p.y + side.y * hw;
    const rpz = p.z + side.z * hw;

    positions.push(lx, ly, lz, rpx, rpy, rpz);
    uvs.push(0, t, 1, t);

    if (i < segments) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Procedurally constructs any of the 6 Launch Plush Animals with identical
 * fair silhouettes, real-time dynamic facial expressions, species-specific physics
 * (e.g. Bunny independent spring lop ears, Duck bouncing ahoge, Cat swishing tail),
 * and full 5-slot cosmetic mounting!
 */
export function createProceduralAnimal(
  accentColor: string,
  species: SpeciesId = 'corgi',
  initialLoadout: CosmeticLoadout = DEFAULT_CORGI_LOADOUT
): ProceduralAnimalRig {
  const palette = SPECIES_PALETTES[species] ?? SPECIES_PALETTES.corgi;

  let bodyMatSet: BodyMaterialPreset = createBodyMaterialSet(palette, initialLoadout.BodyMaterial);
  const collarMat: PlushMaterialHandle = createPlushMaterial({
    color: accentColor,
    rimColor: '#FFFFFF',
    rimPower: 2.5,
    rimIntensity: 0.5,
    roughness: 0.55,
  });

  // Track which meshes belong to which body material channel so hot-swapping BodyMaterial is instant!
  const furMeshes: THREE.Mesh[] = [];
  const bellyMeshes: THREE.Mesh[] = [];
  const earInnerMeshes: THREE.Mesh[] = [];
  const darkAccentMeshes: THREE.Mesh[] = [];

  const regFur = (m: THREE.Mesh): THREE.Mesh => {
    furMeshes.push(m);
    return m;
  };
  const regBelly = (m: THREE.Mesh): THREE.Mesh => {
    bellyMeshes.push(m);
    return m;
  };
  const regEarInner = (m: THREE.Mesh): THREE.Mesh => {
    earInnerMeshes.push(m);
    return m;
  };
  const regDark = (m: THREE.Mesh): THREE.Mesh => {
    darkAccentMeshes.push(m);
    return m;
  };

  // Non-body materials
  const darkGlossMat = new THREE.MeshStandardMaterial({
    color: palette.noseColor,
    roughness: 0.16,
    metalness: 0.1,
  });
  const eyePupilMat = new THREE.MeshStandardMaterial({
    color: '#14151C',
    roughness: 0.06,
    metalness: 0.15,
  });
  const eyeCatchlightMat = new THREE.MeshBasicMaterial({
    color: '#FFFFFF',
  });
  const duckBillMat = new THREE.MeshStandardMaterial({
    color: '#FF922B',
    roughness: 0.28,
    metalness: 0.05,
  });
  const tabbyStripeMat = new THREE.MeshStandardMaterial({
    color: '#C85A17',
    roughness: 0.85,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    roughness: 0.28,
    metalness: 0.0,
  });
  const spiralEyeMat = new THREE.MeshBasicMaterial({
    map: getSpiralEyeTexture(),
    transparent: true,
  });
  const blushMat = new THREE.MeshBasicMaterial({
    map: getSoftBlushTexture(),
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const stitchMat = new THREE.MeshBasicMaterial({
    map: getPlushStitchTexture(),
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const extraOwnedMaterials: THREE.Material[] = [stitchMat];
  const starMat = new THREE.MeshStandardMaterial({
    color: '#FFE047',
    emissive: '#FFAA00',
    emissiveIntensity: 0.65,
    roughness: 0.3,
  });
  const toothMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    roughness: 0.2,
  });

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Standardized 6 Cosmetic Anchor Groups
  const anchors: CharacterMountAnchors = {
    BodyMaterial: new THREE.Group(),
    Outfit: new THREE.Group(),
    HeadTop: new THREE.Group(),
    Eyes: new THREE.Group(),
    Neck: new THREE.Group(),
    Back: new THREE.Group(),
  };
  anchors.BodyMaterial.name = 'Slot_BodyMaterial';
  anchors.Outfit.name = 'Slot_Outfit';
  anchors.HeadTop.name = 'Slot_HeadTop';
  anchors.Eyes.name = 'Slot_Eyes';
  anchors.Neck.name = 'Slot_Neck';
  anchors.Back.name = 'Slot_Back';
  bodyGroup.add(anchors.BodyMaterial);

  const isChonky = species === 'orange_cat' || species === 'capybara' || species === 'croc' || species === 'dino';
  anchors.Outfit.position.set(0, -0.02, 0);
  if (isChonky) {
    anchors.Outfit.scale.set(1.055, 1.0, 1.055);
  }
  bodyGroup.add(anchors.Outfit);

  // =========================================================================
  // 1. Plump 2-Head-Tall Bean Torso (High-subdivision smooth plush silhouette!)
  // =========================================================================
  const torsoMesh = regFur(new THREE.Mesh(new THREE.SphereGeometry(0.37, 40, 32), bodyMatSet.fur.material));
  if (species === 'orange_cat' || species === 'capybara' || species === 'croc' || species === 'dino') {
    torsoMesh.scale.set(1.09, 1.13, 1.02); // Slightly chonkier belly silhouette
  } else {
    torsoMesh.scale.set(1.05, 1.14, 0.98);
  }
  torsoMesh.position.set(0, -0.02, 0);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  anchors.BodyMaterial.add(torsoMesh);

  // Belly patch on +Z front
  const bellyMesh = regBelly(
    new THREE.Mesh(new THREE.SphereGeometry(0.31, 32, 24), bodyMatSet.belly.material)
  );
  bellyMesh.scale.set(0.92, 1.06, 0.65);
  bellyMesh.position.set(0, -0.04, 0.19);
  bellyMesh.castShadow = true;
  anchors.BodyMaterial.add(bellyMesh);

  // Species-specific torso markings (tracked so outfits never clip!)
  const corgiButtMeshes: THREE.Mesh[] = [];
  let pandaBandMesh: THREE.Mesh | null = null;
  const catBackStripes: THREE.Mesh[] = [];
  const outfitHideBackMeshes: THREE.Mesh[] = [];
  const outfitHideFrontMeshes: THREE.Mesh[] = [];
  const hatHideHeadMeshes: THREE.Mesh[] = [];
  if (species === 'corgi') {
    // Iconic fluffy cream corgi peach butt on -Z back!
    const buttL = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), bodyMatSet.belly.material));
    buttL.position.set(0.11, -0.15, -0.27);
    const buttR = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), bodyMatSet.belly.material));
    buttR.position.set(-0.11, -0.15, -0.27);
    corgiButtMeshes.push(buttL, buttR);
    anchors.BodyMaterial.add(buttL, buttR);
  } else if (species === 'panda') {
    // Classic black shoulder/chest saddle band!
    const band = regDark(new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.11, 12, 24), bodyMatSet.darkAccent.material));
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.14, 0);
    band.scale.set(1.06, 0.96, 1.0);
    band.castShadow = true;
    pandaBandMesh = band;
    anchors.BodyMaterial.add(band);
  } else if (species === 'orange_cat') {
    // Cute tabby back stripes
    for (let i = 0; i < 3; i++) {
      const stripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.28, 6, 10), tabbyStripeMat);
      stripe.rotation.z = Math.PI / 2;
      stripe.position.set(0, 0.12 - i * 0.14, -0.34);
      catBackStripes.push(stripe);
      anchors.BodyMaterial.add(stripe);
    }
  } else if (species === 'croc') {
    // Cream ribbed belly stripes + soft rounded dorsal crocodile scute plates along the back!
    const ribMat = new THREE.MeshStandardMaterial({ color: '#E6CF8E', roughness: 0.78 });
    extraOwnedMaterials.push(ribMat);
    for (let i = 0; i < 4; i++) {
      const rib = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.24 - Math.abs(i - 1.5) * 0.03, 6, 10), ribMat);
      rib.rotation.z = Math.PI / 2;
      rib.position.set(0, 0.12 - i * 0.105, 0.375 - Math.abs(i - 1.5) * 0.015);
      outfitHideFrontMeshes.push(rib);
      anchors.BodyMaterial.add(rib);
    }
    for (let i = 0; i < 4; i++) {
      const spike = regEarInner(
        new THREE.Mesh(createRoundedConeGeo(0.068, 0.028, 0.125, 12), bodyMatSet.earInner.material)
      );
      spike.rotation.x = -Math.PI * 0.48;
      spike.position.set(0, 0.19 - i * 0.125, -0.365 + Math.abs(i - 1.5) * 0.018);
      spike.castShadow = true;
      outfitHideBackMeshes.push(spike);
      anchors.BodyMaterial.add(spike);
    }
  } else if (species === 'dino') {
    // Soft rounded amber-coral dorsal dino plates along back (hidden cleanly when wearing outfits/back gear)
    for (let i = 0; i < 3; i++) {
      const plate = regEarInner(new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), bodyMatSet.earInner.material));
      plate.scale.set(0.55, 1.0, 1.25);
      plate.position.set(0, 0.15 - i * 0.14, -0.365 + i * 0.012);
      plate.castShadow = true;
      outfitHideBackMeshes.push(plate);
      anchors.BodyMaterial.add(plate);
    }
  }

  // Hand-sewn plush toy craft stitching along bare belly/torso side seams & rear center seam
  // (Automatically hidden when wearing Outfits / Back gear to guarantee zero clipping!)
  const torsoRx = 0.37 * (isChonky ? 1.09 : 1.05) + 0.004;
  const torsoRy = 0.37 * (isChonky ? 1.13 : 1.14) + 0.004;
  const torsoRz = 0.37 * (isChonky ? 1.02 : 0.98) + 0.004;
  for (const side of [1, -1]) {
    const sideSeamGeo = createEllipsoidStitchRibbon({
      rx: torsoRx,
      ry: torsoRy,
      rz: torsoRz,
      width: 0.032,
      segments: 12,
      pointAt: (t) => {
        const theta = THREE.MathUtils.lerp(0.62, 2.38, t);
        const phi = side * 1.12; // along belly/torso side join
        return new THREE.Vector3(
          Math.sin(theta) * Math.sin(phi) * torsoRx,
          Math.cos(theta) * torsoRy - 0.02,
          Math.sin(theta) * Math.cos(phi) * torsoRz
        );
      },
    });
    const sideSeam = new THREE.Mesh(sideSeamGeo, stitchMat);
    outfitHideFrontMeshes.push(sideSeam);
    anchors.BodyMaterial.add(sideSeam);
  }
  const backSeamGeo = createEllipsoidStitchRibbon({
    rx: torsoRx,
    ry: torsoRy,
    rz: torsoRz,
    width: 0.032,
    segments: 12,
    pointAt: (t) => {
      const theta = THREE.MathUtils.lerp(0.55, 2.35, t);
      return new THREE.Vector3(
        0,
        Math.cos(theta) * torsoRy - 0.02,
        -Math.sin(theta) * torsoRz
      );
    },
  });
  const backSeam = new THREE.Mesh(backSeamGeo, stitchMat);
  outfitHideBackMeshes.push(backSeam);
  anchors.BodyMaterial.add(backSeam);

  // Decoupled default player/team bandana collar (never shifted by Neck layering offsets!)
  const baseCollarGroup = new THREE.Group();
  baseCollarGroup.position.set(0, 0.26, 0);
  bodyGroup.add(baseCollarGroup);
  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.052, 12, 24), collarMat.material);
  collarRing.rotation.x = Math.PI / 2;
  collarRing.castShadow = true;
  baseCollarGroup.add(collarRing);

  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 12), starMat);
  bell.position.set(0, -0.03, 0.3);
  baseCollarGroup.add(bell);

  // Neck cosmetic slot anchor (smart-shifted outward when Outfit is equipped)
  anchors.Neck.position.set(0, 0.26, 0);
  bodyGroup.add(anchors.Neck);

  // Back cosmetic slot anchor (smart-shifted backward when Outfit is equipped)
  anchors.Back.position.set(0, 0.05, -0.36);
  bodyGroup.add(anchors.Back);

  // =========================================================================
  // 2. Species-Specific Tail Pivot
  // =========================================================================
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, -0.06, -0.35);
  bodyGroup.add(tailPivot);

  if (species === 'orange_cat') {
    // Long curved swishing tabby tail!
    const seg1 = regFur(new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.24, 8, 12), bodyMatSet.fur.material));
    seg1.rotation.x = -0.95;
    seg1.position.set(0, 0.08, -0.14);
    seg1.castShadow = true;
    const seg2 = regFur(new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.24, 8, 12), bodyMatSet.fur.material));
    seg2.rotation.x = -0.25;
    seg2.position.set(0, 0.28, -0.28);
    seg2.castShadow = true;
    const tip = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), bodyMatSet.belly.material));
    tip.position.set(0, 0.42, -0.31);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.018, 6, 12), tabbyStripeMat);
    ring.rotation.x = Math.PI / 2 - 0.25;
    ring.position.set(0, 0.24, -0.27);
    tailPivot.add(seg1, seg2, tip, ring);
  } else if (species === 'bunny') {
    // Fluffy round cotton puff ball tail!
    const puff = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 14), bodyMatSet.belly.material));
    puff.position.set(0, -0.02, -0.07);
    puff.castShadow = true;
    tailPivot.add(puff);
  } else if (species === 'duck') {
    // Soft rounded perked duck tail feather!
    const feather = regFur(
      new THREE.Mesh(createRoundedConeGeo(0.11, 0.044, 0.24, 14), bodyMatSet.fur.material)
    );
    feather.rotation.x = -1.05;
    feather.position.set(0, 0.06, -0.1);
    feather.castShadow = true;
    tailPivot.add(feather);
  } else if (species === 'panda') {
    // Stubby dark-accent panda tail
    const tailMesh = regDark(new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), bodyMatSet.darkAccent.material));
    tailMesh.position.set(0, -0.02, -0.06);
    tailPivot.add(tailMesh);
  } else if (species === 'capybara') {
    // Subtle tiny rounded capybara nub
    const nub = regFur(new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), bodyMatSet.fur.material));
    nub.position.set(0, -0.06, -0.03);
    tailPivot.add(nub);
  } else if (species === 'husky') {
    // Fluffy curled-up husky wolf tail (grey outer arch + snow-white fluffy plume tip!)
    const seg1 = regFur(new THREE.Mesh(new THREE.CapsuleGeometry(0.092, 0.22, 10, 14), bodyMatSet.fur.material));
    seg1.rotation.x = -0.82;
    seg1.position.set(0, 0.09, -0.13);
    seg1.castShadow = true;
    const seg2 = regBelly(new THREE.Mesh(new THREE.CapsuleGeometry(0.098, 0.22, 10, 14), bodyMatSet.belly.material));
    seg2.rotation.x = 0.22;
    seg2.position.set(0, 0.28, -0.22);
    seg2.castShadow = true;
    const tip = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), bodyMatSet.belly.material));
    tip.position.set(0, 0.41, -0.17);
    tip.castShadow = true;
    tailPivot.add(seg1, seg2, tip);
  } else if (species === 'croc') {
    // Chunky horizontal-wagging plush crocodile tail with rounded tip & soft dorsal scutes!
    const baseTail = regFur(
      new THREE.Mesh(createRoundedConeGeo(0.155, 0.052, 0.54, 16), bodyMatSet.fur.material)
    );
    baseTail.rotation.x = -Math.PI * 0.44;
    baseTail.scale.set(1.05, 1.0, 0.85);
    baseTail.position.set(0, -0.02, -0.24);
    baseTail.castShadow = true;
    const underTail = regBelly(
      new THREE.Mesh(createRoundedConeGeo(0.11, 0.036, 0.43, 12), bodyMatSet.belly.material)
    );
    underTail.rotation.x = -Math.PI * 0.44;
    underTail.position.set(0, -0.075, -0.21);
    const tSpike1 = regEarInner(
      new THREE.Mesh(createRoundedConeGeo(0.048, 0.022, 0.095, 10), bodyMatSet.earInner.material)
    );
    tSpike1.position.set(0, 0.082, -0.17);
    const tSpike2 = regEarInner(
      new THREE.Mesh(createRoundedConeGeo(0.038, 0.018, 0.08, 10), bodyMatSet.earInner.material)
    );
    tSpike2.position.set(0, 0.052, -0.32);
    tailPivot.add(baseTail, underTail, tSpike1, tSpike2);
  } else if (species === 'raccoon') {
    // Signature oversized fluffy black-and-white banded ringtail!
    const tailCore = regFur(new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.46, 12, 16), bodyMatSet.fur.material));
    tailCore.rotation.x = -Math.PI * 0.36;
    tailCore.position.set(0, 0.09, -0.26);
    tailCore.castShadow = true;
    tailPivot.add(tailCore);
    // 5 crisp alternating dark & cream rings along the big fluffy tail!
    for (let i = 0; i < 5; i++) {
      const isDarkRing = i % 2 === 0;
      const tFrac = i / 4;
      const ringR = 0.116 - tFrac * 0.018;
      const band = isDarkRing
        ? regDark(new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.026, 8, 16), bodyMatSet.darkAccent.material))
        : regBelly(new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.024, 8, 16), bodyMatSet.belly.material));
      band.rotation.x = Math.PI * 0.14;
      band.position.set(0, -0.02 + tFrac * 0.22, -0.11 - tFrac * 0.31);
      tailPivot.add(band);
    }
    const tailTip = regDark(new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), bodyMatSet.darkAccent.material));
    tailTip.position.set(0, 0.24, -0.47);
    tailTip.castShadow = true;
    tailPivot.add(tailTip);
  } else if (species === 'dino') {
    // Chunky chibi T-Rex tail with rounded plush tip & amber-coral ridge!
    const dinoTail = regFur(
      new THREE.Mesh(createRoundedConeGeo(0.175, 0.058, 0.52, 16), bodyMatSet.fur.material)
    );
    dinoTail.rotation.x = -Math.PI * 0.42;
    dinoTail.position.set(0, -0.01, -0.23);
    dinoTail.castShadow = true;
    const dinoUnder = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), bodyMatSet.belly.material));
    dinoUnder.scale.set(0.85, 0.58, 1.85);
    dinoUnder.position.set(0, -0.08, -0.18);
    const dRidge = regEarInner(new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), bodyMatSet.earInner.material));
    dRidge.scale.set(0.55, 1.0, 1.2);
    dRidge.position.set(0, 0.09, -0.2);
    tailPivot.add(dinoTail, dinoUnder, dRidge);
  } else {
    // Corgi fluffy stub tail
    const tailMesh = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), bodyMatSet.belly.material));
    tailMesh.scale.set(0.95, 0.9, 1.35);
    tailMesh.position.set(0, 0.04, -0.08);
    tailMesh.castShadow = true;
    tailPivot.add(tailMesh);
  }

  // =========================================================================
  // 3. Big Chubby Head (High-subdivision species-specific face geometry!)
  // =========================================================================
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.52, 0.02);
  bodyGroup.add(headPivot);

  const headMesh = regFur(new THREE.Mesh(new THREE.SphereGeometry(0.39, 40, 32), bodyMatSet.fur.material));
  if (species === 'capybara') {
    headMesh.scale.set(1.02, 0.94, 1.12);
  } else if (species === 'orange_cat' || species === 'panda' || species === 'raccoon') {
    headMesh.scale.set(1.12, 0.96, 1.0);
  } else if (species === 'dino') {
    headMesh.scale.set(1.06, 1.02, 1.12);
  } else {
    headMesh.scale.set(1.08, 0.96, 1.02);
  }
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headPivot.add(headMesh);

  // Subtle hand-sewn plush center seam along head crown & back of head (auto-hidden when wearing HeadTop hats!)
  const headRx = 0.39 * headMesh.scale.x + 0.004;
  const headRy = 0.39 * headMesh.scale.y + 0.004;
  const headRz = 0.39 * headMesh.scale.z + 0.004;
  const headCrownSeamGeo = createEllipsoidStitchRibbon({
    rx: headRx,
    ry: headRy,
    rz: headRz,
    width: 0.028,
    segments: 14,
    pointAt: (t) => {
      // Runs from upper crown (-z slightly forward) over the top to the back of the head
      const theta = THREE.MathUtils.lerp(0.18, 2.28, t);
      return new THREE.Vector3(0, Math.cos(theta) * headRy, -Math.sin(theta) * headRz);
    },
  });
  const headCrownSeam = new THREE.Mesh(headCrownSeamGeo, stitchMat);
  hatHideHeadMeshes.push(headCrownSeam);
  headPivot.add(headCrownSeam);

  // Tracked tapered whiskers for inertia flutter in updateSecondaryPhysics
  const whiskerPivots: Array<{
    pivot: THREE.Group;
    side: number;
    baseRotZ: number;
    baseRotY: number;
    phase: number;
  }> = [];

  const addTaperedWhiskers = (
    countPerSide: number,
    length: number,
    rootX: number,
    rootYBase: number,
    rootZ: number,
    spreadStep: number
  ) => {
    // Tapered cylinder: bottom (root) thicker = 0.0085, top (tip) slender = 0.0025
    const geo = new THREE.CylinderGeometry(0.0025, 0.0085, length, 6);
    geo.translate(0, length * 0.5, 0); // Pivot sits right at cheek root; +Y extends toward tip!
    for (const side of [1, -1]) {
      for (let i = 0; i < countPerSide; i++) {
        const centered = i - (countPerSide - 1) * 0.5;
        const pivot = new THREE.Group();
        pivot.position.set(side * rootX, rootYBase + centered * 0.024, rootZ - Math.abs(centered) * 0.01);
        const baseRotZ = -side * (Math.PI / 2 - centered * spreadStep);
        const baseRotY = -side * (0.22 + Math.abs(centered) * 0.06);
        pivot.rotation.set(0, baseRotY, baseRotZ);
        const mesh = new THREE.Mesh(geo, darkGlossMat);
        pivot.add(mesh);
        headPivot.add(pivot);
        whiskerPivots.push({ pivot, side, baseRotZ, baseRotY, phase: i * 1.4 + (side > 0 ? 0 : 0.7) });
      }
    }
  };

  // Cute 3D plush "ω" mouth stitching for mammalian species (hidden when shockMouth opens!)
  let omegaMouthGroup: THREE.Group | null = null;
  const buildOmegaMouth = (y: number, z: number, scale = 1.0) => {
    const g = new THREE.Group();
    g.position.set(0, y, z);
    g.scale.setScalar(scale);
    const stem = new THREE.Mesh(new THREE.CapsuleGeometry(0.0062, 0.024, 6, 8), darkGlossMat);
    stem.position.set(0, 0.024, 0.002);
    const arcGeo = new THREE.TorusGeometry(0.028, 0.0072, 8, 16, Math.PI * 0.96);
    const arcL = new THREE.Mesh(arcGeo, darkGlossMat);
    arcL.position.set(0.028, 0.004, 0);
    arcL.rotation.z = Math.PI * 1.02;
    const arcR = new THREE.Mesh(arcGeo, darkGlossMat);
    arcR.position.set(-0.028, 0.004, 0);
    arcR.rotation.z = Math.PI * 1.02;
    g.add(stem, arcL, arcR);
    headPivot.add(g);
    omegaMouthGroup = g;
  };

  // Species face features + tongue/mouth reference
  const tongue = regEarInner(
    new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), bodyMatSet.earInner.material)
  );
  tongue.scale.set(0.9, 1.15, 0.45);
  tongue.position.set(0, -0.15, 0.45);

  const shockMouth = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), darkGlossMat);
  shockMouth.scale.set(0.9, 1.2, 0.45);
  shockMouth.position.set(0, -0.16, 0.43);
  shockMouth.visible = false;
  headPivot.add(shockMouth);

  if (species === 'corgi') {
    const cheekGeo = new THREE.SphereGeometry(0.21, 18, 16);
    const cheekL = regBelly(new THREE.Mesh(cheekGeo, bodyMatSet.belly.material));
    cheekL.scale.set(1.05, 0.85, 0.88);
    cheekL.position.set(0.22, -0.1, 0.22);
    const cheekR = regBelly(new THREE.Mesh(cheekGeo, bodyMatSet.belly.material));
    cheekR.scale.set(1.05, 0.85, 0.88);
    cheekR.position.set(-0.22, -0.1, 0.22);
    headPivot.add(cheekL, cheekR);

    const blaze = regBelly(new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.2, 8, 14), bodyMatSet.belly.material));
    blaze.position.set(0, 0.14, 0.35);
    blaze.rotation.x = -0.28;
    headPivot.add(blaze);

    const snout = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14), bodyMatSet.belly.material));
    snout.scale.set(1.12, 0.82, 1.05);
    snout.position.set(0, -0.08, 0.33);
    snout.castShadow = true;
    headPivot.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), darkGlossMat);
    nose.scale.set(1.22, 0.88, 0.85);
    nose.position.set(0, -0.02, 0.48);
    headPivot.add(nose, tongue);
    buildOmegaMouth(-0.095, 0.495, 1.04);
  } else if (species === 'orange_cat') {
    // Chubby cream muzzle puffs + pink cat nose + tabby forehead stripes + tapered whiskers!
    const muzzleL = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), bodyMatSet.belly.material));
    muzzleL.position.set(0.085, -0.1, 0.36);
    const muzzleR = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), bodyMatSet.belly.material));
    muzzleR.position.set(-0.085, -0.1, 0.36);
    headPivot.add(muzzleL, muzzleR);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.055, 3), darkGlossMat);
    nose.rotation.x = Math.PI;
    nose.position.set(0, -0.045, 0.44);
    headPivot.add(nose);

    // Tabby forehead "M" stripes
    for (const sx of [-0.08, 0, 0.08]) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.03), tabbyStripeMat);
      st.position.set(sx, 0.22, 0.33 - Math.abs(sx) * 0.25);
      st.rotation.x = -0.35;
      st.rotation.z = sx * 1.4;
      headPivot.add(st);
    }

    // Tapered bouncy cat whiskers on both cheeks
    addTaperedWhiskers(3, 0.23, 0.24, -0.095, 0.295, 0.18);
    tongue.position.set(0, -0.16, 0.42);
    headPivot.add(tongue);
    buildOmegaMouth(-0.104, 0.456, 1.0);
  } else if (species === 'duck') {
    // Iconic wide flat yellow-orange duck bill!
    const upperBill = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), duckBillMat);
    upperBill.scale.set(1.22, 0.42, 1.38);
    upperBill.position.set(0, -0.075, 0.41);
    upperBill.castShadow = true;

    const lowerBill = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), duckBillMat);
    lowerBill.scale.set(1.08, 0.32, 1.2);
    lowerBill.position.set(0, -0.13, 0.38);
    headPivot.add(upperBill, lowerBill);
    tongue.visible = false;
  } else if (species === 'capybara') {
    // Iconic boxy square warm-brown capybara snout!
    const snoutBox = regFur(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.23, 0.28), bodyMatSet.fur.material));
    snoutBox.position.set(0, -0.07, 0.36);
    snoutBox.castShadow = true;
    const snoutRound = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), bodyMatSet.belly.material));
    snoutRound.scale.set(1.18, 0.72, 0.85);
    snoutRound.position.set(0, -0.11, 0.41);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.065, 0.045), darkGlossMat);
    nose.position.set(0, -0.015, 0.5);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.08, 0.03), darkGlossMat);
    slit.position.set(0, -0.07, 0.505);
    headPivot.add(snoutBox, snoutRound, nose, slit);
    tongue.visible = false;
  } else if (species === 'bunny') {
    // Fluffy white cheeks + pink twitchy nose + grumpy twin buck teeth!
    const muzzleL = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), bodyMatSet.belly.material));
    muzzleL.position.set(0.08, -0.095, 0.36);
    const muzzleR = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), bodyMatSet.belly.material));
    muzzleR.position.set(-0.08, -0.095, 0.36);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), darkGlossMat);
    nose.scale.set(1.25, 0.85, 0.85);
    nose.position.set(0, -0.04, 0.44);

    // Cute buck teeth peeking out!
    const toothL = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.062, 0.025), toothMat);
    toothL.position.set(0.024, -0.155, 0.43);
    const toothR = toothL.clone();
    toothR.position.x = -0.024;
    headPivot.add(muzzleL, muzzleR, nose, toothL, toothR);
    addTaperedWhiskers(2, 0.175, 0.225, -0.092, 0.31, 0.2);
    buildOmegaMouth(-0.095, 0.46, 0.94);
    tongue.visible = false;
  } else if (species === 'panda') {
    // Classic adorable panda snout + signature tilted black eye patches (熬夜黑眼圈)!
    const snout = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), bodyMatSet.belly.material));
    snout.scale.set(1.12, 0.78, 0.92);
    snout.position.set(0, -0.09, 0.33);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), darkGlossMat);
    nose.scale.set(1.28, 0.82, 0.8);
    nose.position.set(0, -0.035, 0.46);

    const patchGeo = new THREE.SphereGeometry(0.14, 16, 14);
    const patchL = regDark(new THREE.Mesh(patchGeo, bodyMatSet.darkAccent.material));
    patchL.scale.set(1.05, 1.32, 0.45);
    patchL.position.set(0.17, 0.065, 0.31);
    patchL.rotation.set(0, 0.25, -0.28);
    const patchR = regDark(new THREE.Mesh(patchGeo, bodyMatSet.darkAccent.material));
    patchR.scale.set(1.05, 1.32, 0.45);
    patchR.position.set(-0.17, 0.065, 0.31);
    patchR.rotation.set(0, -0.25, 0.28);
    headPivot.add(snout, nose, patchL, patchR, tongue);
    buildOmegaMouth(-0.098, 0.472, 1.0);
  } else if (species === 'husky') {
    // Snow-white wolf face mask + fluffy cheeks + iconic dark forehead "three flames" (额头三把火)!
    const faceMask = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.31, 24, 18), bodyMatSet.belly.material));
    faceMask.scale.set(1.02, 0.78, 0.72);
    faceMask.position.set(0, -0.05, 0.18);
    const cheekL = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), bodyMatSet.belly.material));
    cheekL.scale.set(1.08, 0.84, 0.82);
    cheekL.position.set(0.22, -0.1, 0.22);
    const cheekR = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), bodyMatSet.belly.material));
    cheekR.scale.set(1.08, 0.84, 0.82);
    cheekR.position.set(-0.22, -0.1, 0.22);
    // White forehead twin brow dots (adds signature derpy-smart husky look!)
    const browDotL = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), bodyMatSet.belly.material));
    browDotL.scale.set(1.1, 0.85, 0.55);
    browDotL.position.set(0.125, 0.19, 0.34);
    const browDotR = browDotL.clone();
    browDotR.position.x = -0.125;
    // Iconic dark trident "三把火" (Three Flames) on the forehead!
    const flameCenter = regDark(new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.13, 6, 10), bodyMatSet.darkAccent.material));
    flameCenter.position.set(0, 0.22, 0.345);
    flameCenter.rotation.x = -0.32;
    const flameL = regDark(new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.105, 6, 10), bodyMatSet.darkAccent.material));
    flameL.position.set(0.068, 0.23, 0.335);
    flameL.rotation.set(-0.34, 0, -0.26);
    const flameR = regDark(new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.105, 6, 10), bodyMatSet.darkAccent.material));
    flameR.position.set(-0.068, 0.23, 0.335);
    flameR.rotation.set(-0.34, 0, 0.26);

    const snout = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.165, 18, 14), bodyMatSet.belly.material));
    snout.scale.set(1.06, 0.8, 1.15);
    snout.position.set(0, -0.075, 0.34);
    snout.castShadow = true;
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.066, 16, 12), darkGlossMat);
    nose.scale.set(1.22, 0.86, 0.86);
    nose.position.set(0, -0.015, 0.495);
    tongue.position.set(0.04, -0.155, 0.45); // Slightly off-center derpy blep tongue!
    tongue.rotation.z = -0.22;
    headPivot.add(faceMask, cheekL, cheekR, browDotL, browDotR, flameCenter, flameL, flameR, snout, nose, tongue);
    buildOmegaMouth(-0.094, 0.515, 1.02);
  } else if (species === 'croc') {
    // Rounded protruding chibi crocodile snout + twin nostrils + two adorable peeking white fangs!
    const upperSnout = regFur(new THREE.Mesh(new THREE.SphereGeometry(0.21, 22, 16), bodyMatSet.fur.material));
    upperSnout.scale.set(1.18, 0.62, 1.38);
    upperSnout.position.set(0, -0.055, 0.37);
    upperSnout.castShadow = true;
    const lowerJaw = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.175, 18, 14), bodyMatSet.belly.material));
    lowerJaw.scale.set(1.14, 0.48, 1.24);
    lowerJaw.position.set(0, -0.145, 0.34);
    const nostrilGeo = new THREE.SphereGeometry(0.036, 10, 8);
    const nosL = regEarInner(new THREE.Mesh(nostrilGeo, bodyMatSet.earInner.material));
    nosL.position.set(0.082, 0.015, 0.56);
    const nosR = regEarInner(new THREE.Mesh(nostrilGeo, bodyMatSet.earInner.material));
    nosR.position.set(-0.082, 0.015, 0.56);
    // Two cute protruding white crocodile teeth!
    const fangGeo = new THREE.ConeGeometry(0.036, 0.088, 10);
    const fangL = new THREE.Mesh(fangGeo, toothMat);
    fangL.rotation.x = Math.PI;
    fangL.position.set(0.115, -0.145, 0.52);
    const fangR = fangL.clone();
    fangR.position.x = -0.115;
    // Subtle dark smile line
    const smile = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.016, 0.04), darkGlossMat);
    smile.position.set(0, -0.115, 0.54);
    headPivot.add(upperSnout, lowerJaw, nosL, nosR, fangL, fangR, smile);
    tongue.visible = false;
  } else if (species === 'raccoon') {
    // Iconic black bandit eye-mask + crisp white eyebrows & white cheek tufts!
    const maskBridge = regDark(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.13, 0.12), bodyMatSet.darkAccent.material));
    maskBridge.position.set(0, 0.075, 0.325);
    const maskPatchGeo = new THREE.SphereGeometry(0.135, 16, 14);
    const maskL = regDark(new THREE.Mesh(maskPatchGeo, bodyMatSet.darkAccent.material));
    maskL.scale.set(1.25, 0.92, 0.48);
    maskL.position.set(0.17, 0.075, 0.325);
    maskL.rotation.y = 0.24;
    const maskR = regDark(new THREE.Mesh(maskPatchGeo, bodyMatSet.darkAccent.material));
    maskR.scale.set(1.25, 0.92, 0.48);
    maskR.position.set(-0.17, 0.075, 0.325);
    maskR.rotation.y = -0.24;
    // White bandit eyebrows & puffy white cheeks
    const wbGeo = new THREE.CapsuleGeometry(0.025, 0.09, 6, 8);
    const wbL = regBelly(new THREE.Mesh(wbGeo, bodyMatSet.belly.material));
    wbL.rotation.z = Math.PI / 2 - 0.16;
    wbL.position.set(0.15, 0.19, 0.335);
    const wbR = regBelly(new THREE.Mesh(wbGeo, bodyMatSet.belly.material));
    wbR.rotation.z = Math.PI / 2 + 0.16;
    wbR.position.set(-0.15, 0.19, 0.335);
    const cheekL = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), bodyMatSet.belly.material));
    cheekL.scale.set(1.12, 0.78, 0.8);
    cheekL.position.set(0.22, -0.1, 0.22);
    const cheekR = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), bodyMatSet.belly.material));
    cheekR.scale.set(1.12, 0.78, 0.8);
    cheekR.position.set(-0.22, -0.1, 0.22);
    const snout = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), bodyMatSet.belly.material));
    snout.scale.set(1.04, 0.78, 1.12);
    snout.position.set(0, -0.085, 0.34);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), darkGlossMat);
    nose.scale.set(1.18, 0.86, 0.86);
    nose.position.set(0, -0.03, 0.48);
    headPivot.add(maskBridge, maskL, maskR, wbL, wbR, cheekL, cheekR, snout, nose, tongue);
    addTaperedWhiskers(3, 0.19, 0.24, -0.1, 0.295, 0.17);
    buildOmegaMouth(-0.098, 0.494, 0.98);
  } else if (species === 'dino') {
    // Chubby chibi T-Rex broad snout + creamy lower jaw + twin cute baby fangs + rounded head crests!
    const upperMuzzle = regFur(new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16), bodyMatSet.fur.material));
    upperMuzzle.scale.set(1.14, 0.84, 1.24);
    upperMuzzle.position.set(0, -0.025, 0.33);
    upperMuzzle.castShadow = true;
    const lowerJaw = regBelly(new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 14), bodyMatSet.belly.material));
    lowerJaw.scale.set(1.12, 0.56, 1.12);
    lowerJaw.position.set(0, -0.155, 0.31);
    const nosL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), darkGlossMat);
    nosL.position.set(0.095, 0.04, 0.55);
    const nosR = nosL.clone();
    nosR.position.x = -0.095;
    const toothGeo = new THREE.ConeGeometry(0.034, 0.08, 10);
    const toothL = new THREE.Mesh(toothGeo, toothMat);
    toothL.rotation.x = Math.PI;
    toothL.position.set(0.12, -0.135, 0.49);
    const toothR = toothL.clone();
    toothR.position.x = -0.12;
    // Soft rounded baby T-Rex dorsal head plates (auto-hidden when wearing HeadTop hats!)
    for (let i = 0; i < 3; i++) {
      const crest = regEarInner(new THREE.Mesh(new THREE.SphereGeometry(0.068 - i * 0.006, 12, 10), bodyMatSet.earInner.material));
      crest.scale.set(0.55, 1.05, 1.15);
      crest.position.set(0, 0.37 - i * 0.09, -0.04 - i * 0.17);
      crest.castShadow = true;
      hatHideHeadMeshes.push(crest);
      headPivot.add(crest);
    }
    headPivot.add(upperMuzzle, lowerJaw, nosL, nosR, toothL, toothR);
    tongue.visible = false;
  }

  // Soft airbrushed radial-gradient cheek blush curved snugly onto each species' cheek contour
  const blushGeo = createCurvedBlushGeo(0.16, 0.125, 0.02);
  const blushPos: [number, number, number, number] =
    species === 'corgi'
      ? [0.292, -0.046, 0.376, 0.56]
      : species === 'husky'
        ? [0.285, -0.046, 0.355, 0.58]
        : species === 'raccoon'
          ? [0.285, -0.046, 0.346, 0.58]
          : species === 'orange_cat' || species === 'panda'
            ? [0.284, -0.052, 0.302, 0.64]
            : species === 'capybara'
              ? [0.256, -0.032, 0.34, 0.62]
              : species === 'dino'
                ? [0.268, -0.025, 0.342, 0.62]
                : [0.272, -0.046, 0.312, 0.62];
  const blushL = new THREE.Mesh(blushGeo, blushMat);
  blushL.position.set(blushPos[0], blushPos[1], blushPos[2]);
  blushL.rotation.set(0.08, blushPos[3], 0);
  const blushR = new THREE.Mesh(blushGeo, blushMat);
  blushR.position.set(-blushPos[0], blushPos[1], blushPos[2]);
  blushR.rotation.set(0.08, -blushPos[3], 0);
  headPivot.add(blushL, blushR);

  // HeadTop & Eyes cosmetic anchors (calibrated per-species so hats & glasses never clip snouts or masks!)
  const headTopY = species === 'dino' ? 0.395 : species === 'croc' ? 0.375 : 0.38;
  anchors.HeadTop.position.set(0, headTopY, 0);
  headPivot.add(anchors.HeadTop);
  const eyesAnchorY = species === 'croc' || species === 'dino' ? 0.095 : 0.07;
  const eyesAnchorZ =
    species === 'croc' || species === 'dino'
      ? 0.415
      : species === 'raccoon' || species === 'husky'
        ? 0.402
        : 0.39;
  anchors.Eyes.position.set(0, eyesAnchorY, eyesAnchorZ);
  headPivot.add(anchors.Eyes);

  // =========================================================================
  // 4. Species-Specific Ears / Duck Ahoge Hair!
  // =========================================================================
  const leftEarPivot = new THREE.Group();
  const rightEarPivot = new THREE.Group();
  let duckAhogePivot: THREE.Group | null = null;

  const buildSpeciesEars = () => {
    if (species === 'corgi') {
      const setupCorgiEar = (pivot: THREE.Group, sideSign: number) => {
        pivot.position.set(sideSign * 0.25, 0.27, -0.02);
        pivot.rotation.z = -sideSign * 0.34;
        const outer = regFur(
          new THREE.Mesh(createRoundedConeGeo(0.15, 0.046, 0.33, 20), bodyMatSet.fur.material)
        );
        outer.scale.set(1.0, 1.0, 0.58);
        outer.position.set(0, 0.15, 0);
        outer.castShadow = true;
        const inner = regEarInner(
          new THREE.Mesh(createRoundedConeGeo(0.095, 0.03, 0.23, 14), bodyMatSet.earInner.material)
        );
        inner.scale.set(1.0, 1.0, 0.45);
        inner.position.set(0, 0.14, 0.045);
        pivot.add(outer, inner);
      };
      setupCorgiEar(leftEarPivot, 1);
      setupCorgiEar(rightEarPivot, -1);
    } else if (species === 'orange_cat') {
      const setupCatEar = (pivot: THREE.Group, sideSign: number) => {
        pivot.position.set(sideSign * 0.25, 0.28, 0.0);
        pivot.rotation.z = -sideSign * 0.28;
        const outer = regFur(
          new THREE.Mesh(createRoundedConeGeo(0.142, 0.05, 0.235, 18), bodyMatSet.fur.material)
        );
        outer.scale.set(1.0, 1.0, 0.66);
        outer.position.set(0, 0.1, 0);
        outer.castShadow = true;
        const inner = regEarInner(
          new THREE.Mesh(createRoundedConeGeo(0.085, 0.032, 0.155, 14), bodyMatSet.earInner.material)
        );
        inner.scale.set(1.0, 1.0, 0.44);
        inner.position.set(0, 0.09, 0.045);
        pivot.add(outer, inner);
      };
      setupCatEar(leftEarPivot, 1);
      setupCatEar(rightEarPivot, -1);
    } else if (species === 'duck') {
      // No side ears — iconic twin bouncing ahoge feathers (头顶呆毛) on top!
      duckAhogePivot = new THREE.Group();
      duckAhogePivot.position.set(0, 0.36, 0.04);
      const tuft1 = regFur(new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.12, 6, 10), bodyMatSet.fur.material));
      tuft1.position.set(0.03, 0.08, 0);
      tuft1.rotation.z = -0.35;
      tuft1.castShadow = true;
      const tuft2 = regFur(new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.09, 6, 10), bodyMatSet.fur.material));
      tuft2.position.set(-0.04, 0.06, -0.02);
      tuft2.rotation.z = 0.45;
      duckAhogePivot.add(tuft1, tuft2);
      headPivot.add(duckAhogePivot);
    } else if (species === 'capybara') {
      // Cute small rounded side-set capybara ears
      const setupCapyEar = (pivot: THREE.Group, sideSign: number) => {
        pivot.position.set(sideSign * 0.31, 0.24, -0.08);
        pivot.rotation.z = -sideSign * 0.52;
        const outer = regFur(new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), bodyMatSet.fur.material));
        outer.scale.set(1.0, 1.12, 0.55);
        outer.position.set(0, 0.05, 0);
        outer.castShadow = true;
        const inner = regEarInner(
          new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), bodyMatSet.earInner.material)
        );
        inner.scale.set(1.0, 1.0, 0.4);
        inner.position.set(0, 0.045, 0.036);
        pivot.add(outer, inner);
      };
      setupCapyEar(leftEarPivot, 1);
      setupCapyEar(rightEarPivot, -1);
    } else if (species === 'bunny') {
      // Extra-long drooping lop ears (超长垂耳) with independent spring pendulum physics!
      const setupLopEar = (pivot: THREE.Group, sideSign: number) => {
        pivot.position.set(sideSign * 0.34, 0.18, -0.02);
        const upper = regFur(new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.36, 10, 16), bodyMatSet.fur.material));
        upper.scale.set(0.95, 1.0, 0.52);
        upper.position.set(sideSign * 0.04, -0.24, 0);
        upper.castShadow = true;

        const lobe = regFur(new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), bodyMatSet.fur.material));
        lobe.scale.set(0.92, 1.25, 0.48);
        lobe.position.set(sideSign * 0.05, -0.5, 0.01);
        lobe.castShadow = true;

        const inner = regEarInner(
          new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.32, 8, 12), bodyMatSet.earInner.material)
        );
        inner.scale.set(0.85, 1.0, 0.32);
        inner.position.set(sideSign * 0.045, -0.32, 0.048);
        pivot.add(upper, lobe, inner);
      };
      setupLopEar(leftEarPivot, 1);
      setupLopEar(rightEarPivot, -1);
    } else if (species === 'panda') {
      // Iconic round black panda ears!
      const setupPandaEar = (pivot: THREE.Group, sideSign: number) => {
        pivot.position.set(sideSign * 0.28, 0.3, -0.03);
        const ear = regDark(new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 14), bodyMatSet.darkAccent.material));
        ear.scale.set(1.0, 1.0, 0.62);
        ear.position.set(0, 0.06, 0);
        ear.castShadow = true;
        pivot.add(ear);
      };
      setupPandaEar(leftEarPivot, 1);
      setupPandaEar(rightEarPivot, -1);
    } else if (species === 'husky') {
      // Erect bi-color plush rounded wolf ears (dark wolf outer + snow-white inner rim + soft pink center!)
      const setupHuskyEar = (pivot: THREE.Group, sideSign: number) => {
        pivot.position.set(sideSign * 0.22, 0.29, -0.02);
        pivot.rotation.z = -sideSign * 0.2;
        const outer = regDark(
          new THREE.Mesh(createRoundedConeGeo(0.136, 0.044, 0.33, 18), bodyMatSet.darkAccent.material)
        );
        outer.scale.set(1.0, 1.0, 0.62);
        outer.position.set(0, 0.14, 0);
        outer.castShadow = true;
        const whiteTrim = regBelly(
          new THREE.Mesh(createRoundedConeGeo(0.102, 0.032, 0.25, 14), bodyMatSet.belly.material)
        );
        whiteTrim.scale.set(1.0, 1.0, 0.48);
        whiteTrim.position.set(0, 0.125, 0.035);
        const inner = regEarInner(
          new THREE.Mesh(createRoundedConeGeo(0.068, 0.022, 0.175, 12), bodyMatSet.earInner.material)
        );
        inner.scale.set(1.0, 1.0, 0.38);
        inner.position.set(0, 0.115, 0.052);
        pivot.add(outer, whiteTrim, inner);
      };
      setupHuskyEar(leftEarPivot, 1);
      setupHuskyEar(rightEarPivot, -1);
    } else if (species === 'croc') {
      // Cute rounded crocodile supraorbital brow domes on top of eyes!
      const setupCrocBrow = (pivot: THREE.Group, sideSign: number) => {
        pivot.position.set(sideSign * 0.175, 0.23, 0.15);
        const dome = regFur(new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 14), bodyMatSet.fur.material));
        dome.scale.set(1.05, 0.85, 0.95);
        dome.castShadow = true;
        pivot.add(dome);
      };
      setupCrocBrow(leftEarPivot, 1);
      setupCrocBrow(rightEarPivot, -1);
    } else if (species === 'raccoon') {
      // Soft rounded plush raccoon ears with dark inner base & crisp white outer contour!
      const setupRaccoonEar = (pivot: THREE.Group, sideSign: number) => {
        pivot.position.set(sideSign * 0.26, 0.27, -0.02);
        pivot.rotation.z = -sideSign * 0.3;
        const outer = regBelly(
          new THREE.Mesh(createRoundedConeGeo(0.132, 0.052, 0.235, 18), bodyMatSet.belly.material)
        );
        outer.scale.set(1.05, 1.0, 0.6);
        outer.position.set(0, 0.1, 0);
        outer.castShadow = true;
        const inner = regDark(
          new THREE.Mesh(createRoundedConeGeo(0.095, 0.036, 0.17, 14), bodyMatSet.darkAccent.material)
        );
        inner.scale.set(1.0, 1.0, 0.46);
        inner.position.set(0, 0.088, 0.036);
        pivot.add(outer, inner);
      };
      setupRaccoonEar(leftEarPivot, 1);
      setupRaccoonEar(rightEarPivot, -1);
    } else if (species === 'dino') {
      // Cute subtle chibi T-Rex brow ridges (no external ears, fits all hats seamlessly!)
      const setupDinoBrow = (pivot: THREE.Group, sideSign: number) => {
        pivot.position.set(sideSign * 0.18, 0.24, 0.14);
        const ridge = regFur(new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), bodyMatSet.fur.material));
        ridge.scale.set(1.15, 0.72, 0.95);
        pivot.add(ridge);
      };
      setupDinoBrow(leftEarPivot, 1);
      setupDinoBrow(rightEarPivot, -1);
    }
  };
  buildSpeciesEars();
  headPivot.add(leftEarPivot, rightEarPivot);

  // =========================================================================
  // 5. Physical Googly Eyes + Real-Time Dynamic Expressions!
  //    - normal: Googly eyes (Capybara gets chill half-closed lids!)
  //    - angry: Furrowed angry brows + narrowed fierce eyes
  //    - hurt: Comical big-small shock eyes (O ᴥ o) + O-mouth
  //    - dizzy: Spinning spiral mosquito-coil eyes (@ ᴥ @) on KO / X-eyes (× ᴥ ×) on stun!
  // =========================================================================
  const buildGooglyEye = (sideSign: number) => {
    const container = new THREE.Group();
    const eyeY = species === 'capybara' || species === 'croc' || species === 'dino' ? 0.105 : 0.08;
    const eyeZ =
      species === 'panda' || species === 'raccoon' || species === 'husky'
        ? 0.368
        : species === 'croc' || species === 'dino'
          ? 0.352
          : 0.335;
    container.position.set(sideSign * 0.165, eyeY, eyeZ);
    container.rotation.y = sideSign * 0.26;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.082, 22, 18), eyeWhiteMat);
    sclera.scale.set(1.0, 1.05, 0.62);
    container.add(sclera);

    const pupilGroup = new THREE.Group();
    pupilGroup.position.set(0, 0, 0.044);
    container.add(pupilGroup);

    // Husky gets signature icy-sky blue iris ring around slightly smaller wise-derpy pupils!
    if (species === 'husky') {
      const irisMat = new THREE.MeshBasicMaterial({ color: '#69C9FF' });
      extraOwnedMaterials.push(irisMat);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.064, 18, 14), irisMat);
      iris.scale.set(1.0, 1.04, 0.45);
      iris.position.set(sideSign * -0.008, 0, -0.004);
      pupilGroup.add(iris);
    }

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(species === 'husky' ? 0.042 : 0.054, 22, 18),
      eyePupilMat
    );
    pupil.scale.set(1.0, 1.08, 0.56);
    if (species === 'husky') {
      pupil.position.set(sideSign * -0.01, sideSign > 0 ? 0.005 : -0.004, 0.004);
    }
    pupilGroup.add(pupil);

    // Moist Dual Eye Catchlights (Primary upper highlight + secondary lower sparkle!)
    const glintMain = new THREE.Mesh(new THREE.SphereGeometry(0.0175, 14, 12), eyeCatchlightMat);
    glintMain.position.set(0.018, 0.021, 0.027);
    const glintSub = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 12, 10), eyeCatchlightMat);
    glintSub.position.set(-0.015, -0.016, 0.0265);
    pupilGroup.add(glintMain, glintSub);

    // Curved upper eyelid shell for natural staggered blinking (matches panda/raccoon dark mask!)
    const blinkLidPivot = new THREE.Group();
    blinkLidPivot.position.set(0, 0, 0.006);
    blinkLidPivot.scale.set(1.04, 1.08, 0.88);
    blinkLidPivot.visible = false;
    const useDarkBlinkLid = species === 'panda' || species === 'raccoon';
    const blinkLidMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 18, 12, 0, Math.PI, 0, Math.PI * 0.58),
      useDarkBlinkLid ? bodyMatSet.darkAccent.material : bodyMatSet.fur.material
    );
    if (useDarkBlinkLid) regDark(blinkLidMesh);
    else regFur(blinkLidMesh);
    // Subtle dark lower eyelid crease rim so closed blinks read crisply on light fur!
    const blinkCrease = new THREE.Mesh(
      new THREE.TorusGeometry(0.088, 0.0055, 6, 16, Math.PI),
      darkGlossMat
    );
    blinkCrease.rotation.x = Math.PI / 2;
    blinkCrease.position.set(0, -0.018, 0.004);
    blinkLidPivot.add(blinkLidMesh, blinkCrease);
    container.add(blinkLidPivot);

    // Capybara signature chill half-lidded eyelid (also used slightly for grumpy bunny)
    const chillLid = regFur(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.075, 0.08), bodyMatSet.fur.material));
    chillLid.position.set(0, 0.055, 0.036);
    chillLid.visible = species === 'capybara';
    container.add(chillLid);

    // Angry eyebrow bar (toggled on 'angry', and slightly slanted on bunny idle)
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.036, 0.04), darkGlossMat);
    brow.position.set(0, 0.092, 0.048);
    brow.rotation.z = -sideSign * 0.44;
    brow.visible = species === 'bunny'; // Grumpy bunny default slight brow!
    container.add(brow);

    // Spinning Spiral Mosquito-Coil Eye (@ ᴥ @) for KO!
    const spiralDisc = new THREE.Mesh(new THREE.CircleGeometry(0.09, 20), spiralEyeMat);
    spiralDisc.position.set(0, 0, 0.062);
    spiralDisc.visible = false;
    container.add(spiralDisc);

    // Dizzy X-eye (× ᴥ ×) for whiff stun / KO variant!
    const xGroup = new THREE.Group();
    xGroup.position.set(0, 0, 0.062);
    const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.026, 0.022), darkGlossMat);
    bar1.rotation.z = Math.PI / 4;
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.026, 0.022), darkGlossMat);
    bar2.rotation.z = -Math.PI / 4;
    xGroup.add(bar1, bar2);
    xGroup.visible = false;
    container.add(xGroup);

    headPivot.add(container);
    return { container, sclera, pupilGroup, blinkLidPivot, chillLid, brow, spiralDisc, xGroup };
  };

  const leftEye = buildGooglyEye(1);
  const rightEye = buildGooglyEye(-1);

  // Orbiting Golden KO Stars above head
  const koStarsGroup = new THREE.Group();
  koStarsGroup.position.set(0, 0.54, 0);
  koStarsGroup.visible = false;
  headPivot.add(koStarsGroup);

  const starGeo = new THREE.OctahedronGeometry(0.075, 0);
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;
    const s = new THREE.Mesh(starGeo, starMat);
    s.position.set(Math.cos(angle) * 0.42, 0, Math.sin(angle) * 0.42);
    s.scale.set(1.1, 1.35, 0.45);
    koStarsGroup.add(s);
  }

  // =========================================================================
  // 6. Stubby Legs & Physical Arms (Panda gets dark limbs, Duck gets webbed feet!)
  // =========================================================================
  const buildLeg = (sideSign: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(sideSign * 0.18, -0.34, 0.02);

    const legMat =
      species === 'panda'
        ? bodyMatSet.darkAccent.material
        : species === 'duck'
          ? duckBillMat
          : bodyMatSet.belly.material;
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.12, 12, 20), legMat);
    leg.position.set(0, -0.11, 0);
    leg.castShadow = true;
    if (species === 'panda') regDark(leg);
    else if (species !== 'duck') regBelly(leg);
    pivot.add(leg);

    const paw = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 22, 18),
      species === 'duck' ? duckBillMat : legMat
    );
    if (species === 'duck') {
      // Wide flat orange webbed duck foot + 2 lightweight webbed toe ridges!
      paw.scale.set(1.32, 0.36, 1.55);
      paw.position.set(0, -0.23, 0.08);
      const duckWebMat = new THREE.MeshStandardMaterial({
        color: '#E57414',
        roughness: 0.34,
        metalness: 0.04,
      });
      extraOwnedMaterials.push(duckWebMat);
      for (const rx of [-0.045, 0.045]) {
        const webRidge = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.12, 6, 8), duckWebMat);
        webRidge.rotation.set(Math.PI / 2, 0, rx < 0 ? 0.22 : -0.22);
        webRidge.position.set(rx, -0.205, 0.13);
        pivot.add(webRidge);
      }
    } else {
      paw.scale.set(1.0, 0.68, 1.25);
      paw.position.set(0, -0.22, 0.05);
      if (species === 'panda') regDark(paw);
      else regBelly(paw);

      // Cute sculpted plush toe beans on sole/front-underside (auto-syncs with BodyMaterial!)
      const mainPad = regEarInner(
        new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), bodyMatSet.earInner.material)
      );
      mainPad.scale.set(1.2, 0.38, 1.05);
      mainPad.position.set(0, -0.292, 0.036);
      pivot.add(mainPad);

      const toeOffsets: Array<[number, number, number, number]> = [
        [0, -0.281, 0.124, 0.26],
        [0.046, -0.284, 0.104, 0.22],
        [-0.046, -0.284, 0.104, 0.22],
      ];
      for (const [tx, ty, tz, rx] of toeOffsets) {
        const bean = regEarInner(
          new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), bodyMatSet.earInner.material)
        );
        bean.scale.set(1.0, 0.45, 1.12);
        bean.position.set(tx, ty, tz);
        bean.rotation.x = rx;
        pivot.add(bean);
      }
    }
    paw.castShadow = true;
    pivot.add(paw);

    bodyGroup.add(pivot);
    return pivot;
  };

  const leftLegPivot = buildLeg(1);
  const rightLegPivot = buildLeg(-1);

  const buildArmVisual = (sideSign: 1 | -1) => {
    const armGroup = new THREE.Group();
    const armMat = species === 'panda' ? bodyMatSet.darkAccent.material : bodyMatSet.fur.material;
    const tube = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.24, 12, 20), armMat);
    tube.castShadow = true;
    if (species === 'panda') regDark(tube);
    else regFur(tube);
    armGroup.add(tube);

    const handMat = species === 'panda' ? bodyMatSet.darkAccent.material : bodyMatSet.belly.material;
    const handBall = new THREE.Mesh(new THREE.SphereGeometry(0.125, 22, 18), handMat);
    handBall.castShadow = true;
    if (species === 'panda') regDark(handBall);
    else regBelly(handBall);

    if (species === 'duck') {
      // Soft rounded plush wingtip feather tuft on the outer trailing edge of duck flippers
      const wingTip = regFur(
        new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), bodyMatSet.fur.material)
      );
      wingTip.scale.set(0.65, 1.18, 0.85);
      wingTip.position.set(sideSign * 0.068, 0.045, 0.045);
      wingTip.rotation.z = -sideSign * 0.35;
      handBall.add(wingTip);
    } else {
      // Rounded mitten thumb ball on inner-front (-Z / inward) side of paw!
      const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), handMat);
      thumb.scale.set(0.88, 1.08, 0.94);
      thumb.position.set(-sideSign * 0.052, -0.01, -0.088);
      thumb.rotation.x = -0.34;
      thumb.castShadow = true;
      if (species === 'panda') regDark(thumb);
      else regBelly(thumb);
      handBall.add(thumb);

      // Palm toe beans (1 main palm pad + 3 tiny finger beans) on inward palm face (-sideSign * X)!
      const palmPad = regEarInner(
        new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), bodyMatSet.earInner.material)
      );
      palmPad.scale.set(0.38, 1.04, 1.14);
      palmPad.position.set(-sideSign * 0.114, -0.022, -0.01);
      handBall.add(palmPad);

      const fingerOffsets: Array<[number, number, number, number]> = [
        [-sideSign * 0.106, 0.056, -0.01, 0.021],
        [-sideSign * 0.098, 0.038, -0.058, 0.019],
        [-sideSign * 0.098, 0.038, 0.038, 0.019],
      ];
      for (const [fx, fy, fz, fr] of fingerOffsets) {
        const bean = regEarInner(
          new THREE.Mesh(new THREE.SphereGeometry(fr, 10, 8), bodyMatSet.earInner.material)
        );
        bean.scale.set(0.42, 1.08, 1.0);
        bean.position.set(fx, fy, fz);
        handBall.add(bean);
      }
    }
    return { armGroup, handBall };
  };

  const leftArmVis = buildArmVisual(1);
  const rightArmVis = buildArmVisual(-1);

  // Throw-charge halo ring + Phase 3 Status Overlays (Ice block, Taser arcs, Hulk aura)
  const chargeRingMat = new THREE.MeshBasicMaterial({
    color: '#FFE066',
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });
  const chargeRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 28), chargeRingMat);
  chargeRing.rotation.x = -Math.PI / 2;
  chargeRing.visible = false;

  // Charged Haymaker fiery fist glow attached right onto right hand!
  const fistGlowMat = new THREE.MeshBasicMaterial({
    color: '#FF9F1C',
    transparent: true,
    opacity: 0.78,
  });
  const fistGlow = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), fistGlowMat);
  fistGlow.visible = false;
  rightArmVis.handBall.add(fistGlow);

  const iceBlockMat = new THREE.MeshStandardMaterial({
    color: '#9CF4FF',
    emissive: '#35C8F5',
    emissiveIntensity: 0.35,
    roughness: 0.08,
    metalness: 0.12,
    transparent: true,
    opacity: 0.54,
  });
  const iceBlock = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.48, 1.18), iceBlockMat);
  iceBlock.position.set(0, 0.18, 0);
  iceBlock.visible = false;
  bodyGroup.add(iceBlock);

  const taseGroup = new THREE.Group();
  taseGroup.visible = false;
  const taseMat = new THREE.MeshBasicMaterial({ color: '#FFF176' });
  const taseRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const tr = new THREE.Mesh(new THREE.TorusGeometry(0.56 + i * 0.05, 0.025, 6, 14), taseMat);
    tr.position.y = 0.05 + i * 0.24;
    taseGroup.add(tr);
    taseRings.push(tr);
  }
  bodyGroup.add(taseGroup);

  const hulkAuraMat = new THREE.MeshBasicMaterial({
    color: '#FFB703',
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const hulkAura = new THREE.Mesh(new THREE.RingGeometry(0.54, 0.72, 28), hulkAuraMat);
  hulkAura.rotation.x = -Math.PI / 2;
  hulkAura.position.y = -0.46;
  hulkAura.visible = false;
  bodyGroup.add(hulkAura);

  // 🔥 Underdog Comeback Buff (绝境斗气) fiery pulsing ground halo when HP <= 35% MAX_HP!
  const underdogAuraMat = new THREE.MeshBasicMaterial({
    color: '#FF6B2B',
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const underdogAura = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.68, 32), underdogAuraMat);
  underdogAura.rotation.x = -Math.PI / 2;
  underdogAura.position.y = -0.45;
  underdogAura.visible = false;
  bodyGroup.add(underdogAura);

  const shadowMat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const shadowBlob = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 1.24), shadowMat);
  shadowBlob.rotation.x = -Math.PI / 2;

  // =========================================================================
  // 7. Live 5-Slot Cosmetic Mounting Engine + Dynamic Outfit Arm Sleeves
  // =========================================================================
  let currentLoadout: CosmeticLoadout = { ...DEFAULT_CORGI_LOADOUT };
  const mountedWearables: Partial<Record<Exclude<CosmeticSlot, 'BodyMaterial'>, MountedCosmeticHandle>> = {};
  let leftArmSleeve: OutfitArmSleeveHandle | null = null;
  let rightArmSleeve: OutfitArmSleeveHandle | null = null;

  const syncOutfitArmSleeves = (outfitId: string | null) => {
    if (leftArmSleeve) {
      leftArmVis.armGroup.remove(leftArmSleeve.group);
      leftArmSleeve.dispose();
      leftArmSleeve = null;
    }
    if (rightArmSleeve) {
      rightArmVis.armGroup.remove(rightArmSleeve.group);
      rightArmSleeve.dispose();
      rightArmSleeve = null;
    }
    if (outfitId) {
      const lSleeve = buildOutfitArmSleeve(outfitId, 1);
      if (lSleeve) {
        leftArmVis.armGroup.add(lSleeve.group);
        leftArmSleeve = lSleeve;
      }
      const rSleeve = buildOutfitArmSleeve(outfitId, -1);
      if (rSleeve) {
        rightArmVis.armGroup.add(rSleeve.group);
        rightArmSleeve = rSleeve;
      }
    }
  };

  const swapBodyMaterial = (bodyMatId: string) => {
    const nextSet = createBodyMaterialSet(palette, bodyMatId);
    const oldSet = bodyMatSet;
    bodyMatSet = nextSet;

    for (const m of furMeshes) m.material = nextSet.fur.material;
    for (const m of bellyMeshes) m.material = nextSet.belly.material;
    for (const m of earInnerMeshes) m.material = nextSet.earInner.material;
    for (const m of darkAccentMeshes) m.material = nextSet.darkAccent.material;

    oldSet.fur.material.dispose();
    oldSet.belly.material.dispose();
    oldSet.earInner.material.dispose();
    oldSet.darkAccent.material.dispose();
  };

  const mountSlotItem = (slot: Exclude<CosmeticSlot, 'BodyMaterial'>, itemId: string | null) => {
    const existing = mountedWearables[slot];
    if (existing) {
      anchors[slot].remove(existing.group);
      existing.dispose();
      delete mountedWearables[slot];
    }
    if (itemId) {
      const built = buildWearableCosmetic(slot, itemId);
      if (built) {
        anchors[slot].add(built.group);
        mountedWearables[slot] = built;
      }
    }
    if (slot === 'Outfit') {
      syncOutfitArmSleeves(itemId);
    }
  };

  const getOutfitChestProfile = (outfitId: string | null) => {
    if (!outfitId) {
      return { hasOutfit: false, chestExtraZ: 0, drapeExtraTilt: 0, neckScale: 1.0 };
    }
    const chonkyAdd = isChonky ? 0.032 : 0;
    switch (outfitId) {
      case 'outfit_puffer_jacket':
      case 'outfit_astronaut':
        return {
          hasOutfit: true,
          chestExtraZ: 0.145 + chonkyAdd,
          drapeExtraTilt: 0.11,
          neckScale: isChonky ? 1.18 : 1.13,
        };
      case 'outfit_dino_onesie':
      case 'neck_raincoat':
      case 'outfit_kungfu_gi':
      case 'outfit_emperor_robe':
      case 'outfit_sailor':
        return {
          hasOutfit: true,
          chestExtraZ: 0.125 + chonkyAdd,
          drapeExtraTilt: 0.095,
          neckScale: isChonky ? 1.16 : 1.11,
        };
      default:
        // outfit_plaid_shirt, outfit_overalls, outfit_tuxedo, outfit_hawaiian, outfit_hoodie, outfit_maid_apron
        return {
          hasOutfit: true,
          chestExtraZ: 0.105 + chonkyAdd,
          drapeExtraTilt: 0.085,
          neckScale: isChonky ? 1.14 : 1.09,
        };
    }
  };

  const syncLayering = (loadout: CosmeticLoadout) => {
    const hasOutfit = Boolean(loadout.Outfit);
    const hasBack = Boolean(loadout.Back);
    const hasHat = Boolean(loadout.HeadTop);
    bell.visible = !loadout.Neck && !hasOutfit;
    collarRing.visible = !hasOutfit;
    // Hide native belly patch whenever wearing any Outfit to prevent Z-fighting flicker
    bellyMesh.visible = !hasOutfit;

    // Prevent species-specific dorsal/rear/front/head protrusions from poking through outfits, backpacks or hats
    if (pandaBandMesh) pandaBandMesh.visible = !hasOutfit;
    for (const s of catBackStripes) s.visible = !hasOutfit;
    for (const m of outfitHideFrontMeshes) m.visible = !hasOutfit;
    for (const m of outfitHideBackMeshes) m.visible = !hasOutfit && !hasBack;
    for (const m of hatHideHeadMeshes) m.visible = !hasHat;
    for (const b of corgiButtMeshes) {
      b.position.z = hasOutfit ? -0.2 : -0.27;
      b.scale.setScalar(hasOutfit ? 0.82 : 1.0);
    }
    tailPivot.visible = loadout.Outfit !== 'outfit_dino_onesie';

    // Smart adaptive anti-clipping clearance for Neck & Back across all 13 Outfits & 10 Species!
    const chestProfile = getOutfitChestProfile(loadout.Outfit);
    anchors.Neck.position.set(0, hasOutfit ? 0.268 : 0.26, 0);
    anchors.Neck.scale.set(1, 1, 1);
    mountedWearables.Neck?.setOutfitClearance?.(chestProfile);

    if (!hasOutfit) {
      anchors.Back.position.set(0, 0.05, -0.36);
    } else {
      anchors.Back.position.set(0, 0.05, isChonky ? -0.415 : -0.4);
    }
  };

  const applyLoadout = (next: CosmeticLoadout) => {
    if (next.BodyMaterial !== currentLoadout.BodyMaterial) {
      swapBodyMaterial(next.BodyMaterial);
    }
    const wearableSlots: Exclude<CosmeticSlot, 'BodyMaterial'>[] = [
      'Outfit',
      'HeadTop',
      'Eyes',
      'Neck',
      'Back',
    ];
    for (const slot of wearableSlots) {
      if (next[slot] !== currentLoadout[slot]) {
        mountSlotItem(slot, next[slot]);
      }
    }
    syncLayering(next);
    currentLoadout = { ...next };
  };

  // Apply initial loadout right away
  const initWearables: Exclude<CosmeticSlot, 'BodyMaterial'>[] = [
    'Outfit',
    'HeadTop',
    'Eyes',
    'Neck',
    'Back',
  ];
  for (const slot of initWearables) {
    if (initialLoadout[slot]) {
      mountSlotItem(slot, initialLoadout[slot]);
    }
  }
  syncLayering(initialLoadout);
  currentLoadout = { ...initialLoadout };

  // =========================================================================
  // 8. Secondary-Motion Spring Physics (including Bunny Independent Dual Lop Ears!)
  // =========================================================================
  let earBounceL = 0;
  let earVelL = 0;
  let earBounceR = 0;
  let earVelR = 0;
  let earSwingXL = 0;
  let earVelXL = 0;
  let earSwingXR = 0;
  let earVelXR = 0;
  let eyeOffX = 0;
  let eyeOffY = 0;
  let eyeVelX = 0;
  let eyeVelY = 0;
  let prevVelY = 0;
  let prevVelX = 0;
  let prevYaw = 0;
  let walkCycle = 0;
  let currentExpr: FacialExpression | '' = '';
  let currentDizzyStyle: 'spiral' | 'x' = 'spiral';
  let currentOpenMouth = false;

  // Independent staggered natural eye-blinking state per animal instance
  const BLINK_DURATION = 0.13;
  let blinkCooldown = 1.2 + Math.random() * 3.4;
  let blinkElapsed = -1;
  let doubleBlinkPending = false;

  const updateBlink = (dt: number, expr: FacialExpression) => {
    const canBlink = expr === 'normal' || expr === 'happy';
    if (!canBlink) {
      blinkElapsed = -1;
      doubleBlinkPending = false;
      leftEye.blinkLidPivot.visible = false;
      rightEye.blinkLidPivot.visible = false;
      return;
    }

    const safeDt = Math.max(0.001, Math.min(0.05, dt));
    if (blinkElapsed < 0) {
      blinkCooldown -= safeDt;
      if (blinkCooldown <= 0) {
        blinkElapsed = 0;
        if (!doubleBlinkPending) {
          doubleBlinkPending = Math.random() < 0.22;
        }
      }
      leftEye.blinkLidPivot.visible = false;
      rightEye.blinkLidPivot.visible = false;
      return;
    }

    blinkElapsed += safeDt;
    if (blinkElapsed >= BLINK_DURATION) {
      blinkElapsed = -1;
      if (doubleBlinkPending) {
        doubleBlinkPending = false;
        blinkCooldown = 0.085;
      } else {
        blinkCooldown = 2.4 + Math.random() * 2.6;
      }
      leftEye.blinkLidPivot.visible = false;
      rightEye.blinkLidPivot.visible = false;
      return;
    }

    const u = blinkElapsed / BLINK_DURATION;
    const closeAmt = Math.pow(Math.sin(u * Math.PI), 0.78);
    const lidRx = THREE.MathUtils.lerp(-0.82, 0.56, closeAmt);
    const showLid = closeAmt > 0.04;
    leftEye.blinkLidPivot.visible = showLid;
    rightEye.blinkLidPivot.visible = showLid;
    leftEye.blinkLidPivot.rotation.x = lidRx;
    rightEye.blinkLidPivot.rotation.x = lidRx;
  };

  const applyExpression = (
    expr: FacialExpression,
    time: number,
    useSpiralForDizzy: boolean,
    forceOpenMouth = false
  ) => {
    const dizzyStyle: 'spiral' | 'x' = useSpiralForDizzy ? 'spiral' : 'x';
    const wantOpenMouth =
      (expr === 'hurt' || forceOpenMouth) &&
      species !== 'duck' &&
      species !== 'croc' &&
      species !== 'dino';

    if (
      expr !== currentExpr ||
      wantOpenMouth !== currentOpenMouth ||
      (expr === 'dizzy' && dizzyStyle !== currentDizzyStyle)
    ) {
      currentExpr = expr;
      currentDizzyStyle = dizzyStyle;
      currentOpenMouth = wantOpenMouth;

      const isDizzy = expr === 'dizzy';
      const isAngry = expr === 'angry';
      const isHurt = expr === 'hurt';

      leftEye.pupilGroup.visible = !isDizzy;
      rightEye.pupilGroup.visible = !isDizzy;
      leftEye.spiralDisc.visible = isDizzy && dizzyStyle === 'spiral';
      rightEye.spiralDisc.visible = isDizzy && dizzyStyle === 'spiral';
      leftEye.xGroup.visible = isDizzy && dizzyStyle === 'x';
      rightEye.xGroup.visible = isDizzy && dizzyStyle === 'x';

      // Angry brow (Bunny always keeps a slightly grumpy brow on normal, steeper when angry!)
      leftEye.brow.visible = isAngry || (species === 'bunny' && expr === 'normal');
      rightEye.brow.visible = isAngry || (species === 'bunny' && expr === 'normal');
      const browTilt = isAngry ? 0.48 : 0.24;
      leftEye.brow.rotation.z = -browTilt;
      rightEye.brow.rotation.z = browTilt;

      // Capybara chill eyelids relax on normal, snap wide open on hurt/dizzy!
      leftEye.chillLid.visible = species === 'capybara' && (expr === 'normal' || expr === 'happy');
      rightEye.chillLid.visible = species === 'capybara' && (expr === 'normal' || expr === 'happy');

      // Comical big-small shock eyes when hurt!
      leftEye.sclera.scale.set(
        isHurt ? 1.34 : 1.0,
        isHurt ? 1.38 : isAngry ? 0.88 : 1.05,
        0.62
      );
      rightEye.sclera.scale.set(
        isHurt ? 0.76 : 1.0,
        isHurt ? 0.78 : isAngry ? 0.88 : 1.05,
        0.62
      );

      // Open mouth on hurt shock OR power-effort (dropkick / charged punch), hiding tongue & ω mouth cleanly!
      shockMouth.visible = wantOpenMouth;
      if (wantOpenMouth) {
        if (forceOpenMouth && !isHurt) {
          shockMouth.scale.set(1.12, 1.05, 0.45);
        } else {
          shockMouth.scale.set(0.9, 1.22, 0.45);
        }
      }
      if (omegaMouthGroup) {
        omegaMouthGroup.visible = !wantOpenMouth;
      }
      if (
        species === 'corgi' ||
        species === 'orange_cat' ||
        species === 'panda' ||
        species === 'husky' ||
        species === 'raccoon'
      ) {
        tongue.visible = !wantOpenMouth && (expr === 'normal' || expr === 'dizzy' || expr === 'happy');
      }
    }

    if (expr === 'dizzy') {
      if (useSpiralForDizzy) {
        leftEye.spiralDisc.rotation.z = -time * 7.5;
        rightEye.spiralDisc.rotation.z = time * 7.5;
      } else {
        leftEye.xGroup.rotation.z = time * 6.5;
        rightEye.xGroup.rotation.z = -time * 6.5;
      }
    }
  };

  const updateSecondaryPhysics = (
    vx: number,
    vy: number,
    vz: number,
    yaw: number,
    grounded: boolean,
    isKo: boolean,
    dt: number,
    time: number
  ) => {
    const safeDt = Math.max(0.001, Math.min(0.05, dt));
    const horizSpeed = Math.hypot(vx, vz);
    const accY = (vy - prevVelY) / Math.max(0.008, safeDt);
    const accX = (vx - prevVelX) / Math.max(0.008, safeDt);
    let yawRate = (yaw - prevYaw) / Math.max(0.008, safeDt);
    if (yawRate > 12) yawRate = 0;
    if (yawRate < -12) yawRate = 0;
    prevVelY = vy;
    prevVelX = vx;
    prevYaw = yaw;

    // Independent dual-ear spring physics!
    if (species === 'bunny') {
      // Extra-long bunny lop ears have softer, bouncier, independent left & right pendulums!
      const walkBobL = Math.sin(time * (9 + horizSpeed * 1.4)) * (0.08 + horizSpeed * 0.04);
      const walkBobR = Math.sin(time * (9 + horizSpeed * 1.4) + 1.15) * (0.08 + horizSpeed * 0.04);

      const targetZL = THREE.MathUtils.clamp(
        0.18 - vy * 0.14 - accY * 0.012 + yawRate * 0.08 + walkBobL + (isKo ? 0.65 : 0),
        -0.35,
        1.45
      );
      const targetZR = THREE.MathUtils.clamp(
        0.18 - vy * 0.14 - accY * 0.012 - yawRate * 0.08 + walkBobR + (isKo ? 0.65 : 0),
        -0.35,
        1.45
      );

      earVelL += (targetZL - earBounceL) * 78 * safeDt;
      earVelL *= Math.exp(-4.6 * safeDt);
      earBounceL = THREE.MathUtils.clamp(earBounceL + earVelL * safeDt, -0.45, 1.55);

      earVelR += (targetZR - earBounceR) * 72 * safeDt;
      earVelR *= Math.exp(-4.4 * safeDt);
      earBounceR = THREE.MathUtils.clamp(earBounceR + earVelR * safeDt, -0.45, 1.55);

      // Forward/backward ear swing on sprint/stop!
      const targetXL = THREE.MathUtils.clamp(horizSpeed * 0.095 + Math.cos(time * 8) * 0.06, -0.4, 0.95);
      const targetXR = THREE.MathUtils.clamp(horizSpeed * 0.095 + Math.cos(time * 8 + 0.9) * 0.06, -0.4, 0.95);
      earVelXL += (targetXL - earSwingXL) * 68 * safeDt;
      earVelXL *= Math.exp(-5.0 * safeDt);
      earSwingXL += earVelXL * safeDt;
      earVelXR += (targetXR - earSwingXR) * 65 * safeDt;
      earVelXR *= Math.exp(-4.8 * safeDt);
      earSwingXR += earVelXR * safeDt;

      leftEarPivot.rotation.z = earBounceL;
      rightEarPivot.rotation.z = -earBounceR;
      leftEarPivot.rotation.x = earSwingXL;
      rightEarPivot.rotation.x = earSwingXR;
    } else if (species === 'duck' && duckAhogePivot) {
      const targetA = THREE.MathUtils.clamp(-vy * 0.08 - horizSpeed * 0.05, -0.5, 0.5);
      earVelL += (targetA - earBounceL) * 120 * safeDt;
      earVelL *= Math.exp(-6.5 * safeDt);
      earBounceL += earVelL * safeDt;
      duckAhogePivot.rotation.x = earBounceL + Math.sin(time * 8) * 0.08;
      duckAhogePivot.rotation.z = Math.cos(time * 6) * 0.1;
    } else if (species === 'croc' || species === 'dino') {
      // Subtle expressive brow-dome bob on jump/impact without flipping them off the head
      const targetEar = THREE.MathUtils.clamp(-vy * 0.02, -0.14, 0.14);
      earVelL += (targetEar - earBounceL) * 140 * safeDt;
      earVelL *= Math.exp(-9.0 * safeDt);
      earBounceL += earVelL * safeDt;
      leftEarPivot.rotation.x = earBounceL;
      rightEarPivot.rotation.x = earBounceL;
    } else {
      const baseTilt =
        species === 'corgi'
          ? 0.34
          : species === 'orange_cat'
            ? 0.28
            : species === 'husky'
              ? 0.2
              : species === 'raccoon'
                ? 0.3
                : species === 'capybara'
                  ? 0.52
                  : 0.0;
      const targetEar = THREE.MathUtils.clamp(-vy * 0.045 - accY * 0.004, -0.45, 0.45);
      earVelL += (targetEar - earBounceL) * 140 * safeDt;
      earVelL *= Math.exp(-8.5 * safeDt);
      earBounceL += earVelL * safeDt;
      const earFlop = isKo ? 0.52 : 0;

      leftEarPivot.rotation.z = -baseTilt - earBounceL - earFlop;
      rightEarPivot.rotation.z = baseTilt + earBounceL + earFlop;
      leftEarPivot.rotation.x = THREE.MathUtils.clamp(-horizSpeed * 0.05, -0.35, 0.2);
      rightEarPivot.rotation.x = leftEarPivot.rotation.x;
    }

    // Googly eye pupil spring lag
    const targetEyeX = THREE.MathUtils.clamp(-accX * 0.0018, -0.024, 0.024);
    const targetEyeY = THREE.MathUtils.clamp(-accY * 0.0018, -0.024, 0.024);
    eyeVelX += (targetEyeX - eyeOffX) * 160 * safeDt;
    eyeVelY += (targetEyeY - eyeOffY) * 160 * safeDt;
    eyeVelX *= Math.exp(-9 * safeDt);
    eyeVelY *= Math.exp(-9 * safeDt);
    eyeOffX = THREE.MathUtils.clamp(eyeOffX + eyeVelX * safeDt, -0.026, 0.026);
    eyeOffY = THREE.MathUtils.clamp(eyeOffY + eyeVelY * safeDt, -0.026, 0.026);
    leftEye.pupilGroup.position.set(eyeOffX, eyeOffY, 0.044);
    rightEye.pupilGroup.position.set(eyeOffX, eyeOffY, 0.044);

    // Tail wagging / swishing / spring-bobbing (tuck big tails cleanly behind Back gear so they never clip!)
    const isBigTail =
      species === 'orange_cat' ||
      species === 'husky' ||
      species === 'croc' ||
      species === 'raccoon' ||
      species === 'dino';
    const wagSpeed = isKo
      ? 0
      : species === 'orange_cat' || species === 'raccoon'
        ? 4.6 + horizSpeed * 1.25
        : species === 'croc' || species === 'dino'
          ? 5.2 + horizSpeed * 1.5
          : 7.2 + horizSpeed * 2.2;
    const wagAmp = isKo
      ? 0
      : species === 'croc' || species === 'raccoon'
        ? 0.46 + Math.min(0.25, horizSpeed * 0.04)
        : species === 'orange_cat' || species === 'husky' || species === 'dino'
          ? 0.38 + Math.min(0.22, horizSpeed * 0.04)
          : 0.25 + Math.min(0.4, horizSpeed * 0.06);
    const hasBackGear = Boolean(currentLoadout.Back);
    const hasOutfit = Boolean(currentLoadout.Outfit);
    const tailZ = isBigTail && hasBackGear ? -0.45 : hasOutfit ? -0.39 : -0.35;
    const tailY = species === 'croc' || species === 'dino' ? -0.14 : -0.06;
    tailPivot.position.set(0, tailY, tailZ);
    tailPivot.rotation.y = Math.sin(time * wagSpeed) * wagAmp;
    const tailSpringBounce =
      species === 'raccoon' || species === 'husky'
        ? THREE.MathUtils.clamp(-vy * 0.04, -0.25, 0.25) + Math.cos(time * wagSpeed * 1.5) * 0.06
        : 0;
    tailPivot.rotation.x = isKo
      ? -0.45
      : (species === 'orange_cat' || species === 'husky' || species === 'raccoon') && hasBackGear
        ? -0.68 + tailSpringBounce
        : (species === 'croc' || species === 'dino' ? -0.05 : 0.15) + tailSpringBounce;

    // Subtle lively whisker inertia flutter on running, jumping & landing!
    if (whiskerPivots.length > 0) {
      const verticalLag = THREE.MathUtils.clamp(-vy * 0.032 - accY * 0.0022, -0.22, 0.22);
      const speedSweep = THREE.MathUtils.clamp(horizSpeed * 0.032, 0, 0.26);
      const quiverAmp = isKo ? 0.004 : 0.022 + Math.min(0.065, horizSpeed * 0.011);
      const quiverFreq = 12.5 + horizSpeed * 2.2;
      for (const wp of whiskerPivots) {
        const q = Math.sin(time * quiverFreq + wp.phase) * quiverAmp;
        wp.pivot.rotation.z = wp.baseRotZ + wp.side * (verticalLag + q);
        wp.pivot.rotation.y = wp.baseRotY - wp.side * (speedSweep + q * 0.5);
      }
    }

    // Update animated cosmetics (bamboo copter, wind-up key, super cape, angel wings, pennant!)
    const motion = { horizSpeed, velY: vy, grounded, isKo, dt: safeDt, time };
    for (const handle of Object.values(mountedWearables)) {
      handle?.update(motion);
    }

    // Update shader animation time uniform (gold sheen + neon pulse)
    bodyMatSet.fur.uniforms.uTime.value = time;
    bodyMatSet.belly.uniforms.uTime.value = time;
    bodyMatSet.earInner.uniforms.uTime.value = time;
    bodyMatSet.darkAccent.uniforms.uTime.value = time;
  };

  const alignArm = (
    shoulderLocal: THREE.Vector3,
    handWorld: THREE.Vector3,
    armGroup: THREE.Group,
    handBall: THREE.Mesh,
    bodyScale = 1.0
  ) => {
    tmpVecA
      .copy(shoulderLocal)
      .multiplyScalar(bodyScale)
      .applyQuaternion(bodyGroup.quaternion)
      .add(bodyGroup.position);
    tmpVecB.copy(handWorld);
    tmpVecC.subVectors(tmpVecB, tmpVecA);
    const len = Math.max(0.08, tmpVecC.length());
    tmpVecC.divideScalar(len); // Unit +Y along arm (shoulder -> handBall)

    // Gimbal-free orthonormal basis tied to bodyGroup.quaternion:
    // +Y = armDir, +X = projected body-left (inward palm = -sideSign * X), -Z = mitten thumb direction!
    tmpRefLeft.copy(localLeftVec).applyQuaternion(bodyGroup.quaternion);
    tmpBasisX.copy(tmpRefLeft).addScaledVector(tmpVecC, -tmpRefLeft.dot(tmpVecC));
    if (tmpBasisX.lengthSq() < 0.0025) {
      tmpRefForward.copy(localForwardVec).applyQuaternion(bodyGroup.quaternion);
      tmpBasisX.crossVectors(tmpVecC, tmpRefForward);
    }
    tmpBasisX.normalize();
    tmpBasisZ.crossVectors(tmpBasisX, tmpVecC).normalize();
    tmpMat4.makeBasis(tmpBasisX, tmpVecC, tmpBasisZ);
    tmpQuat.setFromRotationMatrix(tmpMat4);

    armGroup.position.copy(tmpVecA).addScaledVector(tmpVecC, len * 0.5);
    armGroup.quaternion.copy(tmpQuat);
    armGroup.scale.set(bodyScale, Math.min(2.2, Math.max(0.45, len / 0.42)), bodyScale);

    handBall.position.copy(tmpVecB);
    handBall.quaternion.copy(tmpQuat);
    handBall.scale.setScalar(bodyScale);
  };

  const leftShoulderLocal = new THREE.Vector3(0.32, 0.14, 0.04);
  const rightShoulderLocal = new THREE.Vector3(-0.32, 0.14, 0.04);

  const updateFromState = (
    pos: THREE.Vector3,
    quat: THREE.Quaternion,
    leftHandWorld: THREE.Vector3,
    rightHandWorld: THREE.Vector3,
    snap: CharacterSnapshot,
    dt: number,
    time: number
  ) => {
    const alive = snap.action !== 'dead';
    root.visible = alive;
    leftArmVis.armGroup.visible = alive;
    leftArmVis.handBall.visible = alive;
    rightArmVis.armGroup.visible = alive;
    rightArmVis.handBall.visible = alive;
    shadowBlob.visible = alive && pos.y > -0.5;
    if (!alive) {
      chargeRing.visible = false;
      return;
    }

    // Hot-sync cosmetic loadout whenever player or bot updates outfit!
    if (snap.loadout) {
      applyLoadout(snap.loadout);
    }

    bodyGroup.position.copy(pos);
    bodyGroup.quaternion.copy(quat);

    if (snap.tasedTimer > 0) {
      bodyGroup.position.x += (Math.random() - 0.5) * 0.12;
      bodyGroup.position.z += (Math.random() - 0.5) * 0.12;
    } else if (snap.chillRatio > 0.15) {
      const shiv = snap.chillRatio * 0.05;
      bodyGroup.position.x += Math.sin(time * 48) * shiv;
    }

    // Squash & stretch on impact + Iced Americano +15% Hulk + Giant Sumo 1.32x Body Scale!
    const baseScale = snap.bodyScale || 1.0;
    const squash = snap.hitSquash;
    const sx = (1 + squash * 0.28) * baseScale;
    const sy = (1 - squash * 0.25) * baseScale;
    const sz = (1 + squash * 0.26) * baseScale;
    bodyGroup.scale.set(sx, sy, sz);

    // Big Head Mutator (1.85x bobblehead) — strictly resets to 1.0 when inactive!
    const headScale = snap.headScale || 1.0;
    headPivot.scale.setScalar(headScale);
    headPivot.position.set(0, 0.52 + (headScale - 1.0) * 0.22, 0.02);

    // Phase 3 Status Visuals
    iceBlock.visible = snap.frozenTimer > 0 || snap.chillRatio > 0.88;
    if (iceBlock.visible) {
      iceBlockMat.opacity = 0.48 + Math.sin(time * 6) * 0.06;
    }
    taseGroup.visible = snap.tasedTimer > 0;
    if (taseGroup.visible) {
      taseMat.color.set(Math.sin(time * 45) > 0 ? '#FFF176' : '#7DF9FF');
      taseRings.forEach((tr, idx) => {
        tr.rotation.x = time * (11 + idx * 4) + idx;
        tr.rotation.y = time * (9 + idx * 3);
      });
    }
    hulkAura.visible = snap.hulkTimer > 0;
    if (hulkAura.visible) {
      const pulse = 1.0 + Math.sin(time * 10) * 0.1;
      hulkAura.scale.set(pulse, pulse, 1);
      hulkAuraMat.opacity = 0.5 + 0.3 * Math.sin(time * 12);
    }
    const isUnderdog = Boolean(snap.underdogActive);
    underdogAura.visible = isUnderdog;
    if (isUnderdog) {
      const pulse = 1.0 + Math.sin(time * 11.5) * 0.11;
      underdogAura.scale.set(pulse, pulse, 1);
      underdogAura.rotation.z = time * 2.2;
      underdogAuraMat.color.set(Math.sin(time * 9) > 0 ? '#FF6B2B' : '#FFC43D');
      underdogAuraMat.opacity = 0.52 + 0.28 * Math.sin(time * 12);
    }

    const desiredCollar =
      snap.teamId !== null && TEAM_META[snap.teamId]
        ? TEAM_META[snap.teamId].color
        : snap.accentColor;
    collarMat.material.color.set(desiredCollar);

    const immunePulse =
      snap.rollIframe
        ? 0.85
        : snap.immuneTimer > 0
          ? 0.45 + 0.45 * Math.sin(time * 16.0)
          : snap.chillRatio > 0.1
            ? snap.chillRatio * 0.75
            : 0;
    const allMats = [
      bodyMatSet.fur,
      bodyMatSet.belly,
      bodyMatSet.earInner,
      bodyMatSet.darkAccent,
      collarMat,
    ];
    for (const pm of allMats) {
      pm.uniforms.uHitFlash.value = snap.hitSquash;
      pm.uniforms.uImmuneGlow.value = immunePulse;
      pm.uniforms.uUnderdogGlow.value = isUnderdog ? 0.92 : 0.0;
    }

    const vx = snap.v[0];
    const vy = snap.v[1];
    const vz = snap.v[2];
    const horizSpeed = Math.hypot(vx, vz);

    updateSecondaryPhysics(vx, vy, vz, snap.yaw, snap.g, snap.action === 'ko', dt, time);

    // Stubby leg animation
    if (snap.action === 'dropkick') {
      leftLegPivot.rotation.x = -1.25;
      rightLegPivot.rotation.x = -1.25;
    } else if (snap.action === 'ground_kick') {
      leftLegPivot.rotation.x = 0.25;
      rightLegPivot.rotation.x = -1.35;
    } else if (snap.action === 'ko' || snap.action === 'whiff_stun') {
      leftLegPivot.rotation.x = Math.sin(time * 3) * 0.25;
      rightLegPivot.rotation.x = -Math.sin(time * 3) * 0.25;
    } else if (!snap.g) {
      leftLegPivot.rotation.x = Math.sin(time * 16) * 0.45;
      rightLegPivot.rotation.x = -Math.sin(time * 16) * 0.45;
    } else if (horizSpeed > 0.35) {
      walkCycle += dt * (9.5 + horizSpeed * 1.45);
      const stride = Math.min(0.75, horizSpeed * 0.11);
      leftLegPivot.rotation.x = Math.sin(walkCycle) * stride;
      rightLegPivot.rotation.x = -Math.sin(walkCycle) * stride;
    } else {
      leftLegPivot.rotation.x *= Math.exp(-12 * dt);
      rightLegPivot.rotation.x *= Math.exp(-12 * dt);
    }

    // Expressions, natural staggered blinking & KO spinning stars
    const punchCharge = snap.punchCharge ?? 0;
    const isEffortMouth =
      snap.action === 'dropkick' ||
      snap.action === 'heavy_punch' ||
      (snap.action === 'charge_punch' && punchCharge >= 0.65);
    applyExpression(snap.expr, time, snap.action === 'ko', isEffortMouth);
    updateBlink(dt, snap.expr);
    koStarsGroup.visible = snap.action === 'ko';
    if (koStarsGroup.visible) {
      koStarsGroup.rotation.y = time * 3.8;
      koStarsGroup.position.y = 0.54 + Math.sin(time * 6) * 0.04;
    }

    alignArm(leftShoulderLocal, leftHandWorld, leftArmVis.armGroup, leftArmVis.handBall, baseScale);
    alignArm(rightShoulderLocal, rightHandWorld, rightArmVis.armGroup, rightArmVis.handBall, baseScale);

    if (snap.action === 'charge_punch' && punchCharge > 0.01) {
      fistGlow.visible = true;
      const gp = 0.85 + punchCharge * 0.85 + Math.sin(time * 24) * 0.15;
      fistGlow.scale.setScalar(gp);
      fistGlowMat.color.set(punchCharge >= 0.85 ? '#FF3B30' : '#FFB703');
      fistGlowMat.opacity = 0.48 + punchCharge * 0.42;

      chargeRing.visible = true;
      chargeRing.position.set(pos.x, Math.max(0.05, pos.y - 0.58), pos.z);
      const s = 0.72 + punchCharge * 0.95;
      chargeRing.scale.set(s, s, 1);
      chargeRingMat.color.setHSL(0.12 - punchCharge * 0.11, 0.96, 0.56);
    } else if (snap.action === 'lift' && snap.throwCharge > 0.01) {
      fistGlow.visible = false;
      chargeRing.visible = true;
      chargeRing.position.set(pos.x, Math.max(0.05, pos.y - 0.58), pos.z);
      const s = 0.8 + snap.throwCharge * 1.05;
      chargeRing.scale.set(s, s, 1);
      chargeRingMat.color.setHSL(0.14 - snap.throwCharge * 0.14, 0.95, 0.6);
    } else {
      fistGlow.visible = false;
      chargeRing.visible = false;
    }

    const onArena = Math.abs(pos.x) <= 13.4 && Math.abs(pos.z) <= 10.6 && pos.y >= -0.1;
    shadowBlob.visible = onArena;
    if (onArena) {
      const h = Math.max(0, pos.y - 0.6 * baseScale);
      const scale = Math.max(0.3, 1.0 - h * 0.14) * baseScale;
      shadowBlob.position.set(pos.x, 0.018, pos.z);
      shadowBlob.scale.set(scale, scale, 1);
      shadowMat.opacity = Math.max(0.05, 0.46 * Math.max(0, 1.0 - h * 0.22));
    }
  };

  // Dedicated smooth preview loop for the Lobby 3D Rotating Wardrobe Turntable!
  const previewHandL = new THREE.Vector3();
  const previewHandR = new THREE.Vector3();
  const updatePreview = (dt: number, time: number, opts?: PreviewAnimationOptions) => {
    const running = Boolean(opts?.running);
    const expr: FacialExpression = opts?.expr ?? 'normal';
    const isKo = Boolean(opts?.isKo) || expr === 'dizzy';

    const speed = running ? 6.8 : 0.4;
    const bounceY = running ? Math.abs(Math.sin(time * 11)) * 0.16 : Math.sin(time * 2.6) * 0.03;
    const wobbleZ = running ? Math.sin(time * 11) * 0.14 : Math.sin(time * 2.2) * 0.03;
    const vy = running ? Math.cos(time * 11) * 3.5 : Math.cos(time * 2.6) * 0.2;

    bodyGroup.position.set(0, 0.65 + bounceY, 0);
    bodyGroup.rotation.set(running ? 0.14 : 0, 0, wobbleZ);
    bodyGroup.scale.setScalar(1.0);
    headPivot.scale.setScalar(1.0);
    headPivot.position.set(0, 0.52, 0.02);

    // Legs waddle in preview!
    if (running) {
      leftLegPivot.rotation.x = Math.sin(time * 11) * 0.72;
      rightLegPivot.rotation.x = -Math.sin(time * 11) * 0.72;
    } else {
      leftLegPivot.rotation.x *= Math.exp(-10 * dt);
      rightLegPivot.rotation.x *= Math.exp(-10 * dt);
    }

    // Arms swing cheerfully in local space of root!
    const swing = running ? Math.sin(time * 11) * 0.34 : Math.sin(time * 2.6) * 0.05;
    previewHandL.set(0.46, 0.56 + bounceY + (expr === 'angry' ? 0.22 : 0), 0.16 - swing);
    previewHandR.set(-0.46, 0.56 + bounceY + (expr === 'angry' ? 0.22 : 0), 0.16 + swing);
    alignArm(leftShoulderLocal, previewHandL, leftArmVis.armGroup, leftArmVis.handBall);
    alignArm(rightShoulderLocal, previewHandR, rightArmVis.armGroup, rightArmVis.handBall);

    // Soft grounded contact shadow resting cleanly on the 3D wardrobe turntable surface!
    shadowBlob.visible = true;
    const previewLift = Math.max(0, bounceY);
    const previewShadowScale = Math.max(0.72, 1.02 - previewLift * 0.65);
    shadowBlob.position.set(0, 0.027, 0);
    shadowBlob.scale.set(previewShadowScale, previewShadowScale, 1);
    shadowMat.opacity = Math.max(0.18, 0.44 - previewLift * 0.9);

    updateSecondaryPhysics(0, vy, speed, 0, !running || bounceY < 0.08, false, dt, time);
    applyExpression(expr, time, true, false);
    updateBlink(dt, expr);
    koStarsGroup.visible = isKo;
    if (koStarsGroup.visible) {
      koStarsGroup.rotation.y = time * 3.8;
    }
  };

  const dispose = () => {
    for (const handle of Object.values(mountedWearables)) {
      handle?.dispose();
    }
    syncOutfitArmSleeves(null);
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
      }
    });
    leftArmVis.armGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) obj.geometry.dispose();
    });
    rightArmVis.armGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) obj.geometry.dispose();
    });
    leftArmVis.handBall.traverse((obj) => {
      if (obj instanceof THREE.Mesh) obj.geometry.dispose();
    });
    rightArmVis.handBall.traverse((obj) => {
      if (obj instanceof THREE.Mesh) obj.geometry.dispose();
    });
    chargeRing.geometry.dispose();
    fistGlowMat.dispose();
    shadowBlob.geometry.dispose();

    bodyMatSet.fur.material.dispose();
    bodyMatSet.belly.material.dispose();
    bodyMatSet.earInner.material.dispose();
    bodyMatSet.darkAccent.material.dispose();
    collarMat.material.dispose();
    darkGlossMat.dispose();
    eyePupilMat.dispose();
    eyeCatchlightMat.dispose();
    duckBillMat.dispose();
    tabbyStripeMat.dispose();
    eyeWhiteMat.dispose();
    spiralEyeMat.dispose();
    blushMat.dispose();
    starMat.dispose();
    toothMat.dispose();
    chargeRingMat.dispose();
    iceBlockMat.dispose();
    taseMat.dispose();
    hulkAuraMat.dispose();
    underdogAura.geometry.dispose();
    underdogAuraMat.dispose();
    shadowMat.dispose();
    for (const mat of extraOwnedMaterials) {
      mat.dispose();
    }
  };

  return {
    species,
    root,
    bodyGroup,
    headPivot,
    leftEarPivot,
    rightEarPivot,
    tailPivot,
    leftLegPivot,
    rightLegPivot,
    leftArmMesh: leftArmVis.armGroup,
    rightArmMesh: rightArmVis.armGroup,
    leftHandBall: leftArmVis.handBall,
    rightHandBall: rightArmVis.handBall,
    koStarsGroup,
    chargeRing,
    shadowBlob,
    anchors,
    applyLoadout,
    updateFromState,
    updatePreview,
    dispose,
  };
}
