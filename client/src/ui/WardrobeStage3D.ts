import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  DEFAULT_CORGI_LOADOUT,
  RARITY_META,
  type CosmeticLoadout,
  type CosmeticRarity,
  type SpeciesId,
} from '@shared/cosmetics';
import type { FacialExpression } from '@shared/protocol';
import { createProceduralAnimal, type ProceduralAnimalRig } from '../character/AnimalBuilder';

export type ShowcaseMode = 'hidden' | 'wardrobe' | 'gacha';

interface CapsuleBall {
  mesh: THREE.Group;
  basePos: THREE.Vector3;
  phase: number;
}

/**
 * Interactive 3D Showcase Canvas for the Lobby:
 * - 'wardrobe' mode: 360° pointer-drag rotatable pedestal showcasing all 6 animals,
 *   live 5-slot outfits, dynamic expressions, and running animation physics!
 * - 'gacha' mode: Interactive 3D Gacha Capsule Machine with spinning crank,
 *   tumbling translucent capsules inside a glass dome, and capsule drop animation!
 */
export class WardrobeStage3D {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private mode: ShowcaseMode = 'hidden';

  // Wardrobe turntable objects
  private wardrobeGroup = new THREE.Group();
  private turntablePivot = new THREE.Group();
  private animalRig: ProceduralAnimalRig | null = null;
  private currentSpecies: SpeciesId = 'corgi';
  private currentLoadout: CosmeticLoadout = { ...DEFAULT_CORGI_LOADOUT };
  private accentColor = '#FF9F1C';
  private previewExpr: FacialExpression = 'normal';
  private previewRunning = false;
  private turntableYaw = 0;
  private targetTurntableYaw: number | null = null;
  private dragging = false;
  private lastPointerX = 0;
  private bounceImpulse = 0;

  // 3D Gacha Capsule Machine objects
  private gachaGroup = new THREE.Group();
  private gachaBodyGroup = new THREE.Group();
  private crankPivot = new THREE.Group();
  private domeCapsules: CapsuleBall[] = [];
  private droppedCapsule = new THREE.Group();
  private droppedCapTopMat = new THREE.MeshStandardMaterial({ color: '#FF5D8F', roughness: 0.2 });
  private gachaAnimTimer = 0;
  private gachaAnimDuration = 0;
  private onGachaAnimDone: (() => void) | null = null;
  public onMachineClick?: () => void;

  private rafId: number | null = null;
  private lastMs = performance.now();

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;

    // PBR Studio Environment Map for 3D Wardrobe & Gacha Showcase (makes 24K Gold, Gummy & Glass Dome shine!)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = envRT.texture;
    this.scene.environmentIntensity = 0.8;
    roomEnv.dispose();
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
    this.camera.position.set(0, 1.45, 4.15);
    this.camera.lookAt(0, 0.72, 0);

    // Bright Toy-Box Studio Lighting balanced with PMREM environment
    const hemi = new THREE.HemisphereLight('#F6FBFF', '#99C7F2', 0.92);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight('#FFF5E0', 1.48);
    key.position.set(3.5, 6.2, 4.5);
    key.castShadow = true;
    key.shadow.mapSize.set(512, 512);
    this.scene.add(key);

    const rim = new THREE.DirectionalLight('#FFD2DF', 0.72);
    rim.position.set(-4.2, 3.2, -3.6);
    this.scene.add(rim);

    this.buildWardrobeTurntable();
    this.buildGachaMachine();

    this.scene.add(this.wardrobeGroup, this.gachaGroup);
    this.bindPointerEvents();
  }

  private buildWardrobeTurntable(): void {
    const pedMat = new THREE.MeshStandardMaterial({ color: '#FFF5E1', roughness: 0.45 });
    const ringMat = new THREE.MeshStandardMaterial({ color: '#FFB703', roughness: 0.3, metalness: 0.35 });
    const topMat = new THREE.MeshStandardMaterial({ color: '#A8E6CF', roughness: 0.6 });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.32, 0.24, 32), pedMat);
    base.position.y = -0.12;
    base.receiveShadow = true;

    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.055, 12, 32), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.0;

    const topDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.03, 32), topMat);
    topDisc.position.y = 0.01;
    topDisc.receiveShadow = true;

    this.turntablePivot.add(base, ring, topDisc);
    this.wardrobeGroup.add(this.turntablePivot);
  }

  private buildGachaMachine(): void {
    const redBody = new THREE.MeshStandardMaterial({ color: '#FF4D6D', roughness: 0.28, metalness: 0.08 });
    const cream = new THREE.MeshStandardMaterial({ color: '#FFF8EC', roughness: 0.4 });
    const gold = new THREE.MeshStandardMaterial({ color: '#FFD147', roughness: 0.22, metalness: 0.78 });
    const darkSlot = new THREE.MeshStandardMaterial({ color: '#2B2338', roughness: 0.7 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#EAF8FF',
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });

    // Base pedestal
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.86, 0.16, 28), gold);
    foot.position.y = 0.08;
    foot.receiveShadow = true;

    const lowerBody = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.76, 0.92, 28), redBody);
    lowerBody.position.y = 0.62;
    lowerBody.castShadow = true;

    // Front coin & crank faceplate
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.16), cream);
    plate.position.set(0, 0.66, 0.65);

    // Chute window at bottom front
    const chute = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.14), darkSlot);
    chute.position.set(0, 0.3, 0.68);
    const chuteRim = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.05, 0.18), gold);
    chuteRim.position.set(0, 0.42, 0.69);

    // Interactive rotating metal crank!
    this.crankPivot.position.set(0, 0.7, 0.77);
    const crankHub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.06, 18), gold);
    crankHub.rotation.x = Math.PI / 2;
    const crankBar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.068, 0.05), gold);
    crankBar.position.z = 0.04;
    const crankGrip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), redBody);
    crankGrip.position.set(0.17, 0, 0.075);
    this.crankPivot.add(crankHub, crankBar, crankGrip);

    // Mid collar separating base & glass globe
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.7, 0.14, 28), gold);
    collar.position.y = 1.12;

    // Top cap + golden crown finial
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 0.14, 24), redBody);
    lid.position.y = 2.34;
    const lidKnob = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 14), gold);
    lidKnob.position.y = 2.47;

    // Colorful tumbling capsules inside glass dome!
    const capColors = ['#FF5D8F', '#4CC9F0', '#FFD166', '#2CEAA3', '#9B5DE5', '#FF9F1C'];
    const whiteHalfMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.25 });
    const halfGeo = new THREE.SphereGeometry(0.135, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);

    for (let i = 0; i < 20; i++) {
      const cap = new THREE.Group();
      const topMat = new THREE.MeshStandardMaterial({
        color: capColors[i % capColors.length],
        roughness: 0.2,
        metalness: 0.08,
      });
      const top = new THREE.Mesh(halfGeo, topMat);
      const bot = new THREE.Mesh(halfGeo, whiteHalfMat);
      bot.rotation.x = Math.PI;
      cap.add(top, bot);

      const layer = Math.floor(i / 7);
      const ang = (i % 7) * (Math.PI * 2 / 7) + layer * 0.55;
      const r = layer === 2 ? 0.24 : 0.42 - layer * 0.06;
      const bx = Math.cos(ang) * r;
      const by = 1.38 + layer * 0.26 + (i % 2) * 0.06;
      const bz = Math.sin(ang) * r;
      cap.position.set(bx, by, bz);
      cap.rotation.set(i * 0.7, i * 1.1, i * 0.5);
      this.gachaBodyGroup.add(cap);
      this.domeCapsules.push({ mesh: cap, basePos: new THREE.Vector3(bx, by, bz), phase: i * 0.9 });
    }

    // Translucent glass dome rendered over inner capsules
    const glassGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.74, 28, 22), glassMat);
    glassGlobe.position.y = 1.72;

    // Dropped glowing prize capsule!
    const dropTop = new THREE.Mesh(halfGeo, this.droppedCapTopMat);
    const dropBot = new THREE.Mesh(halfGeo, whiteHalfMat);
    dropBot.rotation.x = Math.PI;
    this.droppedCapsule.add(dropTop, dropBot);
    this.droppedCapsule.scale.setScalar(1.35);
    this.droppedCapsule.visible = false;

    this.gachaBodyGroup.add(
      foot,
      lowerBody,
      plate,
      chute,
      chuteRim,
      this.crankPivot,
      collar,
      lid,
      lidKnob,
      glassGlobe
    );
    this.gachaGroup.add(this.gachaBodyGroup, this.droppedCapsule);
    this.gachaGroup.visible = false;
  }

  private bindPointerEvents(): void {
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.mode === 'gacha') {
        this.onMachineClick?.();
        return;
      }
      this.dragging = true;
      this.targetTurntableYaw = null;
      this.lastPointerX = e.clientX;
      this.canvas.setPointerCapture(e.pointerId);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.dragging || this.mode !== 'wardrobe') return;
      const dx = e.clientX - this.lastPointerX;
      this.lastPointerX = e.clientX;
      this.turntableYaw += dx * 0.013;
    });

    this.canvas.addEventListener('dblclick', () => {
      if (this.mode === 'wardrobe') {
        this.resetView();
      }
    });

    const endDrag = () => {
      this.dragging = false;
    };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
  }

  /** Smoothly rotate pedestal to front (0) or back (PI) view — never auto-spins continuously */
  setTargetView(view: 'front' | 'back'): void {
    this.targetTurntableYaw = view === 'back' ? Math.PI : 0;
  }

  resetView(): void {
    this.setTargetView('front');
  }

  setMode(mode: ShowcaseMode): void {
    const modeChanged = mode !== this.mode;
    this.mode = mode;
    this.wardrobeGroup.visible = mode === 'wardrobe';
    this.gachaGroup.visible = mode === 'gacha';

    if (mode === 'hidden') {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      return;
    }

    if (!modeChanged) {
      return;
    }

    this.resizeToCanvas();
    requestAnimationFrame(() => {
      if (this.mode !== 'hidden') this.resizeToCanvas();
    });
    if (mode === 'wardrobe') {
      this.camera.position.set(0, 1.38, 3.85);
      this.camera.lookAt(0, 0.72, 0);
      this.ensureAnimalRig();
      this.turntableYaw = 0;
      this.targetTurntableYaw = null;
    } else if (mode === 'gacha') {
      this.camera.position.set(0, 1.55, 4.55);
      this.camera.lookAt(0, 1.28, 0);
    }

    if (this.rafId === null) {
      this.lastMs = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  setCharacter(species: SpeciesId, loadout: CosmeticLoadout, accentColor?: string): void {
    const speciesChanged = !this.animalRig || species !== this.currentSpecies;
    this.currentSpecies = species;
    this.currentLoadout = { ...loadout };
    if (accentColor) this.accentColor = accentColor;

    if (this.mode === 'wardrobe') {
      if (speciesChanged) {
        this.rebuildAnimalRig();
        this.setTargetView('front');
      } else {
        this.animalRig?.applyLoadout(this.currentLoadout);
      }
      this.bounceImpulse = 1.0;
    }
  }

  setPreviewOptions(opts: { expr?: FacialExpression; running?: boolean }): void {
    if (opts.expr !== undefined) this.previewExpr = opts.expr;
    if (opts.running !== undefined) this.previewRunning = opts.running;
  }

  playGachaAnimation(rarity: CosmeticRarity, onDone: () => void): void {
    const meta = RARITY_META[rarity];
    this.droppedCapTopMat.color.set(meta.glow);
    this.droppedCapTopMat.emissive.set(meta.color);
    this.droppedCapTopMat.emissiveIntensity = 0.35;
    this.gachaAnimDuration = 1.05;
    this.gachaAnimTimer = this.gachaAnimDuration;
    this.onGachaAnimDone = onDone;
    this.droppedCapsule.visible = false;
  }

  isGachaAnimating(): boolean {
    return this.gachaAnimTimer > 0;
  }

  private ensureAnimalRig(): void {
    if (!this.animalRig || this.animalRig.species !== this.currentSpecies) {
      this.rebuildAnimalRig();
    } else {
      this.animalRig.applyLoadout(this.currentLoadout);
    }
  }

  private rebuildAnimalRig(): void {
    if (this.animalRig) {
      this.turntablePivot.remove(
        this.animalRig.root,
        this.animalRig.leftArmMesh,
        this.animalRig.leftHandBall,
        this.animalRig.rightArmMesh,
        this.animalRig.rightHandBall,
        this.animalRig.shadowBlob
      );
      this.animalRig.dispose();
      this.animalRig = null;
    }

    const rig = createProceduralAnimal(this.accentColor, this.currentSpecies, this.currentLoadout);
    rig.shadowBlob.position.set(0, 0.027, 0);
    this.turntablePivot.add(
      rig.root,
      rig.leftArmMesh,
      rig.leftHandBall,
      rig.rightArmMesh,
      rig.rightHandBall,
      rig.shadowBlob
    );
    this.animalRig = rig;
  }

  resizeToCanvas(): void {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(240, Math.floor(rect.width || 340));
    const h = Math.max(240, Math.floor(rect.height || 340));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private loop = (nowMs: number): void => {
    if (this.mode === 'hidden') {
      this.rafId = null;
      return;
    }
    this.rafId = requestAnimationFrame(this.loop);

    const dt = Math.min(0.05, (nowMs - this.lastMs) / 1000);
    this.lastMs = nowMs;
    const t = nowMs / 1000;

    if (this.mode === 'wardrobe') {
      if (!this.dragging && this.targetTurntableYaw !== null) {
        let diff = this.targetTurntableYaw - this.turntableYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) < 0.002) {
          this.turntableYaw = this.targetTurntableYaw;
          this.targetTurntableYaw = null;
        } else {
          this.turntableYaw += diff * (1 - Math.exp(-9.5 * dt));
        }
      }
      this.turntablePivot.rotation.y = this.turntableYaw;

      if (this.bounceImpulse > 0) {
        this.bounceImpulse = Math.max(0, this.bounceImpulse - dt * 4.5);
      }
      const pop = 1 + Math.sin(this.bounceImpulse * Math.PI) * 0.14;
      this.turntablePivot.scale.set(pop, pop, pop);

      this.animalRig?.updatePreview(dt, t, {
        expr: this.previewExpr,
        running: this.previewRunning,
        isKo: this.previewExpr === 'dizzy',
      });
    } else if (this.mode === 'gacha') {
      if (this.gachaAnimTimer > 0) {
        this.gachaAnimTimer = Math.max(0, this.gachaAnimTimer - dt);
        const progress = 1 - this.gachaAnimTimer / this.gachaAnimDuration;

        // 0.0 -> 0.55: Crank rotates 360° & machine shakes vigorously!
        if (progress < 0.55) {
          const p = progress / 0.55;
          this.crankPivot.rotation.z = -p * Math.PI * 2;
          this.gachaBodyGroup.rotation.z = Math.sin(p * Math.PI * 10) * 0.09;
          this.gachaBodyGroup.position.y = Math.abs(Math.sin(p * Math.PI * 8)) * 0.09;
          for (const c of this.domeCapsules) {
            c.mesh.position.set(
              c.basePos.x + Math.sin(t * 28 + c.phase) * 0.12,
              c.basePos.y + Math.abs(Math.cos(t * 24 + c.phase)) * 0.22,
              c.basePos.z + Math.cos(t * 26 + c.phase) * 0.12
            );
            c.mesh.rotation.x += dt * 10;
            c.mesh.rotation.y += dt * 8;
          }
        } else {
          // 0.55 -> 1.0: Capsule pops out of chute and zooms forward!
          const p = (progress - 0.55) / 0.45;
          this.crankPivot.rotation.z = 0;
          this.gachaBodyGroup.rotation.z *= 0.85;
          this.gachaBodyGroup.position.y *= 0.85;
          this.droppedCapsule.visible = true;
          const ease = 1 - Math.pow(1 - p, 3);
          this.droppedCapsule.position.set(0, 0.34 + ease * 1.02, 0.85 + ease * 1.95);
          this.droppedCapsule.rotation.set(ease * 8, ease * 10, 0);
          const s = 1.1 + ease * 1.05;
          this.droppedCapsule.scale.setScalar(s);
        }

        if (this.gachaAnimTimer <= 0) {
          this.gachaBodyGroup.rotation.z = 0;
          this.gachaBodyGroup.position.y = 0;
          const cb = this.onGachaAnimDone;
          this.onGachaAnimDone = null;
          cb?.();
        }
      } else {
        // Gentle idle showcase sway
        this.gachaBodyGroup.rotation.y = Math.sin(t * 0.9) * 0.22;
        for (const c of this.domeCapsules) {
          c.mesh.position.y = c.basePos.y + Math.sin(t * 2.4 + c.phase) * 0.015;
        }
      }
    }

    this.renderer.render(this.scene, this.camera);
  };
}
