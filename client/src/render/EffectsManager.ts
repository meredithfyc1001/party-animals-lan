import * as THREE from 'three';
import type { CombatEvent } from '@shared/protocol';

interface PuffParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel?: THREE.Vector3;
  gravity?: number;
  age: number;
  life: number;
  startScale: number;
}

interface BeamEffect {
  line: THREE.Line;
  mat: THREE.LineBasicMaterial;
  age: number;
  life: number;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  life: number;
  maxScale: number;
}

interface ComicBubble {
  el: HTMLDivElement;
  worldPos: THREE.Vector3;
  tiltDeg: number;
  age: number;
  life: number;
  isEmote: boolean;
  lastScreenX: number;
  lastScreenY: number;
}

const KEYCAP_COLORS = ['#FF5964', '#FFE066', '#4ECDC4', '#A06CD5', '#5BC0EB', '#FF9F1C', '#FFFFFF'];

/** Only true combat highlights & scoring/KO moments get floating micro-bubbles (emotes handled separately) */
const HIGHLIGHT_BUBBLE_KINDS = new Set<CombatEvent['kind']>([
  'ko',
  'crit',
  'perfect_dodge',
  'deflect',
  'edge_stomp',
  'ringout',
  'freeze_death',
  'shredder',
  'black_hole_swallow',
  'tomato_smash',
  'explosion',
  'back_throw',
  'final_blow',
  'trophy_score',
  'goal_scored',
  'own_goal',
  'ball_super_shot',
  'ball_overload',
]);

/**
 * Handles cartoon smoke puff clusters, colorful flying keyboard keycaps, jagged taser arcs,
 * cryo freeze beams, icy water splashes, shredder paper confetti, tilted 3D comic bubbles
 * (BONK! 啪! 暴击! 电麻了! KO!), directional camera micro-shake, and 45ms impact hitstop.
 */
export class EffectsManager {
  private particles: PuffParticle[] = [];
  private beams: BeamEffect[] = [];
  private rings: ShockwaveRing[] = [];
  private bubbles: ComicBubble[] = [];
  private puffGeo = new THREE.SphereGeometry(0.18, 10, 8);
  private ringGeo = new THREE.RingGeometry(0.35, 0.56, 36);
  private keycapGeo = new THREE.BoxGeometry(0.14, 0.1, 0.14);
  private paperGeo = new THREE.PlaneGeometry(0.24, 0.14);
  private puffMatWhite = new THREE.MeshBasicMaterial({
    color: '#FFFDF7',
    transparent: true,
    opacity: 0.88,
  });
  private puffMatGold = new THREE.MeshBasicMaterial({
    color: '#FFE066',
    transparent: true,
    opacity: 0.92,
  });
  private puffMatIce = new THREE.MeshBasicMaterial({
    color: '#8CF4FF',
    transparent: true,
    opacity: 0.92,
  });
  private puffMatCoffee = new THREE.MeshBasicMaterial({
    color: '#6B3418',
    transparent: true,
    opacity: 0.9,
  });
  private puffMatVoid = new THREE.MeshBasicMaterial({
    color: '#C084FC',
    transparent: true,
    opacity: 0.92,
  });

  public shakeAmount = 0;
  public shakeOffset = new THREE.Vector3();
  private directionalKick = new THREE.Vector3();
  private directionalVel = new THREE.Vector3();
  public hitstopTimer = 0;
  private lowQuality = true;
  private lastCamera: THREE.Camera | null = null;
  private lastViewportW = window.innerWidth;
  private lastViewportH = window.innerHeight;
  private bubbleSideToggle = 1;

  constructor(
    private scene: THREE.Scene,
    private overlayContainer: HTMLElement
  ) {}

  setQualityMode(mode: 'high' | 'low'): void {
    this.lowQuality = mode === 'low';
  }

  private scaleParticleCount(count: number): number {
    if (!this.lowQuality) return count;
    return Math.max(2, Math.round(count * 0.45));
  }

  /** Clears all active particles, beams, comic bubbles, and camera shake on round/phase resets */
  clear(): void {
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    }
    this.particles = [];

    for (const b of this.beams) {
      this.scene.remove(b.line);
      b.line.geometry.dispose();
      b.mat.dispose();
    }
    this.beams = [];

    for (const r of this.rings) {
      this.scene.remove(r.mesh);
      r.mat.dispose();
    }
    this.rings = [];

    for (const b of this.bubbles) {
      b.el.remove();
    }
    this.bubbles = [];

    this.shakeAmount = 0;
    this.shakeOffset.set(0, 0, 0);
    this.directionalKick.set(0, 0, 0);
    this.directionalVel.set(0, 0, 0);
    this.hitstopTimer = 0;
  }

  handleEvent(evt: CombatEvent, localPlayerId: string | null): void {
    // Pure audio swing whoosh
    if (evt.kind === 'swing') return;

    const pos = new THREE.Vector3(evt.x, evt.y, evt.z);

    if (evt.kind === 'countdown' || evt.kind === 'fight' || evt.kind === 'crown' || evt.kind === 'shutter') {
      if (evt.kind === 'crown' || evt.kind === 'shutter') {
        this.spawnPuffs(pos, 16, this.puffMatGold, 1.85);
      }
      return;
    }

    // Playful in-match emote speech bubble (no camera shake or hitstop!)
    if (evt.kind === 'emote') {
      this.spawnPuffs(pos, 4, this.puffMatGold, 0.65);
      if (evt.label) {
        this.spawnBubble(pos, evt.label, 'bubble-emote', 1.75, 1.52);
      }
      return;
    }

    if (evt.kind === 'final_blow') {
      this.spawnShockwaveRing(pos, '#FFE066', 4.6);
      this.spawnPuffs(pos, 18, this.puffMatGold, 2.0);
      this.shakeAmount = Math.min(0.85, this.shakeAmount + 0.45);
      if (evt.label) {
        this.spawnBubble(pos, evt.label, 'bubble-ko', 0.72, 1.55);
      }
      return;
    }

    if (evt.kind === 'overtime' || evt.kind === 'golden_overtime') {
      this.spawnPuffs(pos, 18, this.puffMatGold, 2.0);
      if (evt.kind === 'golden_overtime') {
        this.spawnPuffs(pos, 14, this.puffMatVoid, 1.85);
      }
      this.shakeAmount = Math.min(0.65, this.shakeAmount + 0.36);
      return;
    }

    if (evt.kind === 'trophy_score' || evt.kind === 'goal_scored' || evt.kind === 'own_goal') {
      const teamColor = evt.tx === 1 ? '#35A7FF' : '#FF4D5E';
      this.spawnTeamConfetti(pos, teamColor, evt.kind === 'trophy_score' ? 34 : 46);
      this.spawnShockwaveRing(pos, teamColor, 5.2);
      this.spawnPuffs(pos, 18, this.puffMatGold, 2.0);
      this.shakeAmount = Math.min(0.85, this.shakeAmount + 0.42);
      if (evt.label) {
        this.spawnBubble(pos, evt.label, evt.kind === 'own_goal' ? 'bubble-ko' : 'bubble-crit', 0.95, 1.55);
      }
      return;
    }

    if (evt.kind === 'trophy_coop') {
      this.spawnPuffs(pos, 10, this.puffMatGold, 1.25);
      return;
    }

    if (evt.kind === 'trophy_respawn') {
      this.spawnPuffs(pos, 12, this.puffMatGold, 1.4);
      return;
    }

    const isHeavy =
      evt.kind === 'crit' ||
      evt.kind === 'dropkick' ||
      evt.kind === 'heavy_punch' ||
      evt.kind === 'back_throw' ||
      evt.kind === 'edge_stomp' ||
      evt.kind === 'deflect' ||
      evt.kind === 'ko' ||
      evt.kind === 'headbutt' ||
      evt.kind === 'explosion' ||
      evt.kind === 'fish_slap' ||
      evt.kind === 'keyboard_smash' ||
      evt.kind === 'pan_clang' ||
      evt.kind === 'taser_zap' ||
      evt.kind === 'electric_chain' ||
      evt.kind === 'tomato_smash' ||
      evt.kind === 'ice_split' ||
      evt.kind === 'black_hole_swallow' ||
      evt.kind === 'black_hole_collapse' ||
      evt.kind === 'steam_blast' ||
      evt.kind === 'ball_super_shot' ||
      evt.kind === 'ball_overload';
    const involvesLocal = evt.attackerId === localPlayerId || evt.targetId === localPlayerId;

    // Specialized VFX per weapon & hazard
    if (evt.kind === 'wake') {
      // Wake-up "起床气震退波" expanding ring VFX!
      this.spawnShockwaveRing(pos, evt.intensity >= 1.1 ? '#FFB703' : '#7BF7FF', evt.intensity >= 1.1 ? 3.8 : 2.3);
      this.spawnPuffs(pos, evt.intensity >= 1.1 ? 14 : 7, this.puffMatGold, 1.35);
    } else if (evt.kind === 'perfect_dodge') {
      this.spawnPuffs(pos, 10, this.puffMatIce, 1.35);
      this.spawnPuffs(pos, 6, this.puffMatGold, 1.1);
    } else if (evt.kind === 'spectator_bounty') {
      this.spawnPuffs(pos, 12, this.puffMatGold, 1.45);
    } else if (evt.kind === 'boba_drink') {
      this.spawnPuffs(pos, 14, this.puffMatGold, 1.35);
      this.spawnPuffs(pos, 8, this.puffMatWhite, 1.05);
    } else if (evt.kind === 'coffee_thaw') {
      this.spawnPuffs(pos, 12, this.puffMatWhite, 1.35);
      this.spawnPuffs(pos, 10, this.puffMatIce, 1.45);
    } else if (evt.kind === 'deflect') {
      this.spawnPuffs(pos, 16, this.puffMatGold, 1.75);
      this.spawnPuffs(pos, 8, this.puffMatWhite, 1.35);
    } else if (evt.kind === 'keyboard_smash') {
      this.spawnKeycaps(pos, 20);
      this.spawnPuffs(pos, 9, this.puffMatGold, 1.38);
    } else if (
      (evt.kind === 'taser_zap' || evt.kind === 'electric_chain') &&
      evt.tx !== undefined &&
      evt.ty !== undefined &&
      evt.tz !== undefined
    ) {
      this.spawnBeam(pos, new THREE.Vector3(evt.tx, evt.ty, evt.tz), '#FFE74C', true);
      this.spawnPuffs(new THREE.Vector3(evt.tx, evt.ty, evt.tz), 10, this.puffMatGold, 1.15);
    } else if (evt.kind === 'freeze_hit' && evt.tx !== undefined && evt.ty !== undefined && evt.tz !== undefined) {
      this.spawnBeam(pos, new THREE.Vector3(evt.tx, evt.ty, evt.tz), '#7CF6FF', false);
      this.spawnPuffs(new THREE.Vector3(evt.tx, evt.ty, evt.tz), 12, this.puffMatIce, 1.2);
    } else if (evt.kind === 'water_splash' || evt.kind === 'freeze_death' || evt.kind === 'ice_split' || evt.kind === 'ice_crack' || evt.kind === 'ice_shatter') {
      this.spawnPuffs(pos, evt.kind === 'ice_split' || evt.kind === 'ice_shatter' ? 16 : 12, this.puffMatIce, 1.55);
    } else if (evt.kind === 'coffee_scald') {
      this.spawnPuffs(pos, 10, this.puffMatCoffee, 1.3);
      this.spawnPuffs(pos, 6, this.puffMatWhite, 0.9);
    } else if (evt.kind === 'shredder') {
      this.spawnPaperConfetti(pos, 20);
    } else if (evt.kind === 'airdrop_open' || evt.kind === 'americano_drink') {
      this.spawnPuffs(pos, 14, this.puffMatGold, 1.45);
    } else if (
      evt.kind === 'black_hole_warning' ||
      evt.kind === 'black_hole_pull' ||
      evt.kind === 'black_hole_swallow' ||
      evt.kind === 'black_hole_collapse'
    ) {
      this.spawnPuffs(pos, evt.kind === 'black_hole_swallow' ? 18 : 12, this.puffMatVoid, 1.65);
      this.spawnPuffs(pos, 8, this.puffMatIce, 1.3);
    } else if (evt.kind === 'ball_super_shot') {
      this.spawnShockwaveRing(pos, '#FF7B00', 3.4);
      this.spawnPuffs(pos, 14, this.puffMatGold, 1.85);
    } else if (evt.kind === 'ball_overload') {
      this.spawnShockwaveRing(pos, '#FFE74C', 4.4);
      this.spawnPuffs(pos, 18, this.puffMatGold, 1.95);
      this.spawnPuffs(pos, 10, this.puffMatIce, 1.6);
    } else if (evt.kind === 'ball_kick') {
      this.spawnPuffs(pos, 7, this.puffMatIce, 1.15);
    } else if (evt.kind === 'steam_blast' || evt.kind === 'steam_warning') {
      this.spawnPuffs(pos, evt.kind === 'steam_blast' ? 16 : 6, this.puffMatWhite, evt.kind === 'steam_blast' ? 2.1 : 1.0);
    } else if (evt.kind === 'submarine_alarm') {
      this.spawnShockwaveRing(pos, '#38BDF8', 4.2);
    } else {
      const count = evt.kind === 'explosion' ? 20 : isHeavy ? 12 : 6;
      const mat =
        evt.kind === 'crit' || evt.kind === 'ko' || evt.kind === 'explosion' || evt.kind === 'pan_clang'
          ? this.puffMatGold
          : this.puffMatWhite;
      this.spawnPuffs(pos, count, mat, evt.kind === 'explosion' ? 2.15 : isHeavy ? 1.42 : 0.9);
    }

    // Directional Camera Micro-Shake!
    const shakeScale =
      involvesLocal ||
      evt.kind === 'explosion' ||
      evt.kind === 'ice_split' ||
      evt.kind === 'tomato_smash' ||
      evt.kind === 'black_hole_swallow' ||
      evt.kind === 'black_hole_collapse'
        ? 1.0
        : 0.42;
    const kickMag = evt.intensity * 0.25 * shakeScale;
    this.shakeAmount = Math.min(0.82, this.shakeAmount + kickMag);

    // Kick camera spring along impact vector (tx - x, ty - y, tz - z) when available!
    if (evt.tx !== undefined && evt.tz !== undefined) {
      const dx = evt.tx - evt.x;
      const dy = (evt.ty ?? evt.y) - evt.y;
      const dz = evt.tz - evt.z;
      const len = Math.max(0.01, Math.hypot(dx, dy, dz));
      const impulse = Math.min(0.65, kickMag * 1.45);
      this.directionalVel.x += (dx / len) * impulse * 18;
      this.directionalVel.y += (dy / len) * impulse * 12;
      this.directionalVel.z += (dz / len) * impulse * 14;
    } else {
      this.directionalVel.y -= kickMag * 10;
    }

    // Crisp 45ms Hitstop on heavy local impacts per GDD v1.1!
    if (isHeavy && involvesLocal && evt.kind !== 'explosion' && evt.kind !== 'ice_split') {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);
    }

    // Lightweight 3D Highlight Callout Bubble (only true highlights; trivial swings/grabs/splashes stay clean!)
    if (evt.label && HIGHLIGHT_BUBBLE_KINDS.has(evt.kind)) {
      const isKoStyle =
        evt.kind === 'ko' ||
        evt.kind === 'ringout' ||
        evt.kind === 'explosion' ||
        evt.kind === 'shredder' ||
        evt.kind === 'freeze_death' ||
        evt.kind === 'tomato_smash' ||
        evt.kind === 'black_hole_swallow' ||
        evt.kind === 'edge_stomp' ||
        evt.kind === 'ball_overload';
      const styleClass = isKoStyle ? 'bubble-ko' : 'bubble-crit';
      this.spawnBubble(pos, evt.label, styleClass, isKoStyle ? 0.65 : 0.55, 1.48);
    }
  }

  /** Warm rising fighting-spirit ember sparks for 🔥 绝境斗气 (Underdog Comeback Buff) */
  spawnUnderdogSpark(charPos: THREE.Vector3): void {
    const mat = new THREE.MeshBasicMaterial({
      color: Math.random() < 0.5 ? '#FF7B29' : '#FFE066',
      transparent: true,
      opacity: 0.92,
    });
    const mesh = new THREE.Mesh(this.puffGeo, mat);
    const angle = Math.random() * Math.PI * 2;
    const rad = 0.25 + Math.random() * 0.34;
    mesh.position.set(
      charPos.x + Math.cos(angle) * rad,
      charPos.y + 0.1 + Math.random() * 0.45,
      charPos.z + Math.sin(angle) * rad
    );
    mesh.scale.set(0.32, 0.52, 0.32);
    this.scene.add(mesh);
    this.particles.push({
      mesh,
      vel: new THREE.Vector3(Math.cos(angle) * 0.65, 2.3 + Math.random() * 1.1, Math.sin(angle) * 0.65),
      age: 0,
      life: 0.48 + Math.random() * 0.2,
      startScale: 0.38,
    });
  }

  /** Expanding ground shockwave ring (used for KO Wake-Up Knockback Wave 起床气震退波) */
  private spawnShockwaveRing(origin: THREE.Vector3, color: string, maxScale: number): void {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.ringGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(origin.x, Math.max(0.06, origin.y - 0.3), origin.z);
    mesh.scale.setScalar(0.45);
    this.scene.add(mesh);
    this.rings.push({ mesh, mat, age: 0, life: 0.38, maxScale });
  }

  /** Cartoon blue sweat drops (kept for optional compatibility) */
  spawnSweatDrop(charPos: THREE.Vector3): void {
    const mat = new THREE.MeshBasicMaterial({
      color: '#5CD6FF',
      transparent: true,
      opacity: 0.92,
    });
    const mesh = new THREE.Mesh(this.puffGeo, mat);
    const angle = Math.random() * Math.PI * 2;
    mesh.position.set(
      charPos.x + Math.cos(angle) * 0.38,
      charPos.y + 0.78,
      charPos.z + Math.sin(angle) * 0.38
    );
    mesh.scale.set(0.38, 0.56, 0.38);
    this.scene.add(mesh);
    this.particles.push({
      mesh,
      vel: new THREE.Vector3(Math.cos(angle) * 1.45, 2.25 + Math.random() * 0.8, Math.sin(angle) * 1.45),
      gravity: 11.5,
      age: 0,
      life: 0.42 + Math.random() * 0.16,
      startScale: 0.45,
    });
  }

  private spawnKeycaps(origin: THREE.Vector3, count: number): void {
    const actual = this.scaleParticleCount(count);
    for (let i = 0; i < actual; i++) {
      const col = KEYCAP_COLORS[i % KEYCAP_COLORS.length];
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 1.0 });
      const mesh = new THREE.Mesh(this.keycapGeo, mat);
      mesh.position.copy(origin);
      const theta = Math.random() * Math.PI * 2;
      const radial = 2.5 + Math.random() * 4.5;
      const up = 3.2 + Math.random() * 4.5;
      this.scene.add(mesh);

      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(theta) * radial, up, Math.sin(theta) * radial),
        rotVel: new THREE.Vector3(Math.random() * 14, Math.random() * 14, Math.random() * 14),
        gravity: 16.0,
        age: 0,
        life: 0.65 + Math.random() * 0.35,
        startScale: 1.0,
      });
    }
  }

  private spawnTeamConfetti(origin: THREE.Vector3, teamColor: string, count: number): void {
    const palette = [teamColor, '#FFE066', '#FFFFFF', teamColor];
    const actual = this.scaleParticleCount(count);
    for (let i = 0; i < actual; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: palette[i % palette.length],
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(this.paperGeo, mat);
      mesh.position.copy(origin);
      const theta = Math.random() * Math.PI * 2;
      const radial = 2.0 + Math.random() * 4.8;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          Math.cos(theta) * radial,
          4.5 + Math.random() * 5.2,
          Math.sin(theta) * radial
        ),
        rotVel: new THREE.Vector3(Math.random() * 14, Math.random() * 14, Math.random() * 14),
        gravity: 9.0,
        age: 0,
        life: 0.95 + Math.random() * 0.55,
        startScale: 1.35,
      });
    }
  }

  private spawnPaperConfetti(origin: THREE.Vector3, count: number): void {
    const actual = this.scaleParticleCount(count);
    for (let i = 0; i < actual; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 4 === 0 ? '#FFE46B' : '#FFFFFF',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(this.paperGeo, mat);
      mesh.position.copy(origin);
      const theta = Math.random() * Math.PI * 2;
      const radial = 1.8 + Math.random() * 3.5;
      this.scene.add(mesh);

      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(theta) * radial, 4.0 + Math.random() * 3.5, Math.sin(theta) * radial),
        rotVel: new THREE.Vector3(Math.random() * 12, Math.random() * 12, Math.random() * 12),
        gravity: 6.5,
        age: 0,
        life: 0.9 + Math.random() * 0.4,
        startScale: 1.1,
      });
    }
  }

  private spawnBeam(start: THREE.Vector3, end: THREE.Vector3, color: string, jagged: boolean): void {
    const segments = jagged ? 10 : 6;
    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const p = new THREE.Vector3().lerpVectors(start, end, t);
      if (jagged && i > 0 && i < segments) {
        p.x += (Math.random() - 0.5) * 0.38;
        p.y += (Math.random() - 0.5) * 0.38;
        p.z += (Math.random() - 0.5) * 0.38;
      }
      points.push(p);
    }
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.beams.push({ line, mat, age: 0, life: 0.24 });
  }

  private spawnPuffs(
    origin: THREE.Vector3,
    count: number,
    baseMat: THREE.MeshBasicMaterial,
    speedScale: number
  ): void {
    const actual = this.scaleParticleCount(count);
    for (let i = 0; i < actual; i++) {
      const mat = baseMat.clone();
      const mesh = new THREE.Mesh(this.puffGeo, mat);
      mesh.position.copy(origin);
      const theta = Math.random() * Math.PI * 2;
      const up = 0.6 + Math.random() * 2.2;
      const radial = (1.5 + Math.random() * 2.8) * speedScale;
      const startScale = 0.55 + Math.random() * 0.7;
      mesh.scale.setScalar(startScale);
      this.scene.add(mesh);

      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(theta) * radial, up * speedScale, Math.sin(theta) * radial),
        age: 0,
        life: 0.34 + Math.random() * 0.22,
        startScale,
      });
    }
  }

  private spawnBubble(
    worldPos: THREE.Vector3,
    text: string,
    styleClass: string,
    life = 0.55,
    yOffset = 1.48
  ): void {
    const isEmote = styleClass === 'bubble-emote';
    this.bubbleSideToggle = -this.bubbleSideToggle;
    const lateralX = isEmote ? 0 : this.bubbleSideToggle * (0.28 + Math.random() * 0.2);
    const jitterZ = isEmote ? 0 : (Math.random() - 0.5) * 0.2;
    const spawnPos = worldPos.clone().add(new THREE.Vector3(lateralX, yOffset, jitterZ));

    // Project candidate screen position if camera is known, for anti-overlap checks
    let candSX = -9999;
    let candSY = -9999;
    if (this.lastCamera) {
      const p = spawnPos.clone().project(this.lastCamera);
      candSX = (p.x * 0.5 + 0.5) * this.lastViewportW;
      candSY = (-p.y * 0.5 + 0.5) * this.lastViewportH;
    }

    if (!isEmote) {
      // Anti-stacking: replace any existing combat bubble within 1.2m world distance or 52px screen distance!
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        if (b.isEmote) continue;
        const tooCloseWorld = b.worldPos.distanceTo(spawnPos) < 1.2;
        const tooCloseScreen =
          candSX > -9000 &&
          b.lastScreenX > -9000 &&
          Math.hypot(b.lastScreenX - candSX, b.lastScreenY - candSY) < 52;
        if (tooCloseWorld || tooCloseScreen) {
          b.el.remove();
          this.bubbles.splice(i, 1);
        }
      }

      // Hard cap: max 3 simultaneous combat callout bubbles on screen at once!
      const MAX_COMBAT_BUBBLES = 3;
      let combatCount = this.bubbles.reduce((n, b) => n + (b.isEmote ? 0 : 1), 0);
      while (combatCount >= MAX_COMBAT_BUBBLES) {
        const oldestIdx = this.bubbles.findIndex((b) => !b.isEmote);
        if (oldestIdx === -1) break;
        this.bubbles[oldestIdx].el.remove();
        this.bubbles.splice(oldestIdx, 1);
        combatCount--;
      }
    }

    const el = document.createElement('div');
    const longClass = !isEmote && text.length > 7 ? ' bubble-long' : '';
    el.className = `comic-bubble ${styleClass}${longClass}`;
    el.textContent = text;
    this.overlayContainer.appendChild(el);
    const tiltDeg = isEmote ? (Math.random() - 0.5) * 4 : (Math.random() - 0.5) * 8;
    this.bubbles.push({
      el,
      worldPos: spawnPos,
      tiltDeg,
      age: 0,
      life,
      isEmote,
      lastScreenX: candSX,
      lastScreenY: candSY,
    });
  }

  update(dt: number, camera: THREE.Camera, viewportW: number, viewportH: number, rawDt = dt): void {
    this.lastCamera = camera;
    this.lastViewportW = viewportW;
    this.lastViewportH = viewportH;
    // Hitstop timer ticks in real time so 45ms is always crisp 45ms!
    this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
    this.shakeAmount = Math.max(0, this.shakeAmount - rawDt * 2.5);

    // Update damped directional spring micro-shake
    const springK = 220;
    const damp = Math.exp(-13 * rawDt);
    this.directionalVel.addScaledVector(this.directionalKick, -springK * rawDt);
    this.directionalVel.multiplyScalar(damp);
    this.directionalKick.addScaledVector(this.directionalVel, rawDt);
    this.directionalKick.clampLength(0, 0.72);

    const jitter = this.shakeAmount * 0.42;
    this.shakeOffset.set(
      this.directionalKick.x + (Math.random() - 0.5) * jitter,
      this.directionalKick.y + (Math.random() - 0.5) * jitter * 0.75,
      this.directionalKick.z + (Math.random() - 0.5) * jitter * 0.65
    );

    // Update 3D particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      const t = p.age / p.life;
      if (p.gravity) {
        p.vel.y -= p.gravity * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        if (p.rotVel) {
          p.mesh.rotation.x += p.rotVel.x * dt;
          p.mesh.rotation.y += p.rotVel.y * dt;
          p.mesh.rotation.z += p.rotVel.z * dt;
        }
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - t * 0.9);
      } else {
        p.mesh.position.addScaledVector(p.vel, dt);
        p.vel.multiplyScalar(Math.exp(-5.5 * dt));
        const s = p.startScale * (1 + t * 0.92) * (1 - t * 0.75);
        p.mesh.scale.setScalar(Math.max(0.01, s));
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
      }
    }

    // Update lightning / freeze beams
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.age += dt;
      if (b.age >= b.life) {
        this.scene.remove(b.line);
        b.line.geometry.dispose();
        b.mat.dispose();
        this.beams.splice(i, 1);
        continue;
      }
      b.mat.opacity = 1 - b.age / b.life;
    }

    // Update expanding shockwave rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += dt;
      if (r.age >= r.life) {
        this.scene.remove(r.mesh);
        r.mat.dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const t = r.age / r.life;
      const ease = 1 - Math.pow(1 - t, 3);
      r.mesh.scale.setScalar(0.45 + ease * r.maxScale);
      r.mat.opacity = (1 - t) * 0.88;
    }

    // Update 2D projected tilted comic bubbles
    const projected = new THREE.Vector3();
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.age += rawDt;
      if (b.age >= b.life) {
        b.el.remove();
        this.bubbles.splice(i, 1);
        continue;
      }
      const t = b.age / b.life;
      b.worldPos.y += rawDt * (b.isEmote ? 0.36 : 0.72);
      projected.copy(b.worldPos).project(camera);
      const sx = (projected.x * 0.5 + 0.5) * viewportW;
      const sy = (-projected.y * 0.5 + 0.5) * viewportH;
      b.lastScreenX = sx;
      b.lastScreenY = sy;
      const pop = b.isEmote
        ? t < 0.14
          ? 0.55 + (t / 0.14) * 0.52
          : t < 0.24
            ? 1.07 - ((t - 0.14) / 0.1) * 0.07
            : 1.0
        : t < 0.16
          ? 0.72 + (t / 0.16) * 0.33
          : 1.05 - (t - 0.16) * 0.12;
      const baseOpacity = b.isEmote ? 0.96 : 0.88;
      const opacity = t > 0.68 ? Math.max(0, (1 - (t - 0.68) / 0.32) * baseOpacity) : baseOpacity;

      b.el.style.transform = `translate(-50%, -50%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) rotate(${b.tiltDeg.toFixed(1)}deg) scale(${pop.toFixed(2)})`;
      b.el.style.opacity = opacity.toFixed(2);
    }
  }
}
