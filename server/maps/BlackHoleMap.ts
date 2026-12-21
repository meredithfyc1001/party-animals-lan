import RAPIER from '@dimforge/rapier3d-compat';
import {
  BLACK_HOLE_ANCHOR_GRAB_RANGE,
  BLACK_HOLE_ANCHOR_HEIGHT,
  BLACK_HOLE_ANCHOR_POSITIONS,
  BLACK_HOLE_ANCHOR_RADIUS,
  BLACK_HOLE_COLLAPSE_DUR,
  BLACK_HOLE_CORE_Y,
  BLACK_HOLE_FIRST_DELAY,
  BLACK_HOLE_HALF_SIZE,
  BLACK_HOLE_INTERVAL,
  BLACK_HOLE_OVERTIME_INTERVAL,
  BLACK_HOLE_PULL_DUR,
  BLACK_HOLE_SWALLOW_RADIUS,
  BLACK_HOLE_THICKNESS,
  BLACK_HOLE_WARNING_DUR,
  CHAR_MASS,
  CHAR_STAND_HEIGHT,
  CHAR_TORSO_RADIUS,
  GROUP_CHAR_BODY,
  GROUP_CHAR_HAND,
  GROUP_PROP,
  GROUP_WORLD,
  LEDGE_GRAB_MARGIN,
  LEDGE_GRAB_MAX_Y,
  LEDGE_GRAB_MIN_Y,
  makeCollisionGroups,
} from '../../shared/constants.js';
import type {
  BlackHolePhase,
  BlackHoleSnapshot,
  Vec3,
} from '../../shared/protocol.js';
import type { CharacterEntity, PropEntity } from '../PhysicsWorld.js';
import type { MapEventEmitter } from './BrokenIceMap.js';

export interface AnchorPillarInfo {
  id: string;
  x: number;
  z: number;
  dist: number;
  body: RAPIER.RigidBody;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

/**
 * Server-authoritative 《黑洞实验室》(Black Hole Lab) Dynamic Hazard Map:
 * - Sci-fi deep-space reactor lab deck (15m x 15m, top at y = 0) with climbable edges & reactor abyss below
 * - 4 fixed Iron Chain Anchor Pillars symmetrically placed at ~4.3m from center
 * - Three-phase Black Hole Gravity Cycle:
 *   1) warning (3.2s): klaxon alert + banner warning to grab the anchor pillars
 *   2) pulling (5.5s): singularity rises at (0, 2.7, 0) exerting ramping 3D inward+upward gravity pull;
 *      entering < 1.15m of singularity core triggers immediate black-hole swallow elimination!
 *   3) collapse (0.9s): gravity cuts off with a gentle outward shockwave pulse dropping survivors onto deck
 * - First trigger at ~14s, repeats every ~18s (shortened cooldown & stronger pull in 60s Overtime Frenzy!)
 */
export class BlackHoleMap {
  private labBody: RAPIER.RigidBody | null = null;
  private elapsed = 0;

  private phase: BlackHolePhase = 'idle';
  private phaseTimer = BLACK_HOLE_FIRST_DELAY;
  private phaseDuration = BLACK_HOLE_FIRST_DELAY;
  private pullStrength = 0;
  private coreY = 0.25;
  private coreRadius = 0.2;

  init(world: RAPIER.World): void {
    this.dispose(world);

    const worldGroups = makeCollisionGroups(
      GROUP_WORLD,
      GROUP_CHAR_BODY | GROUP_CHAR_HAND | GROUP_PROP
    );

    const labDesc = RAPIER.RigidBodyDesc.fixed().setTranslation(0, 0, 0);
    this.labBody = world.createRigidBody(labDesc);

    // Main metallic reactor deck (15m x 15m, top surface at y = 0)
    const deckCol = RAPIER.ColliderDesc.cuboid(
      BLACK_HOLE_HALF_SIZE,
      BLACK_HOLE_THICKNESS * 0.5,
      BLACK_HOLE_HALF_SIZE
    )
      .setTranslation(0, -BLACK_HOLE_THICKNESS * 0.5, 0)
      .setFriction(0.74)
      .setRestitution(0.14)
      .setCollisionGroups(worldGroups);
    world.createCollider(deckCol, this.labBody);

    // 4 Fixed Iron Chain Anchor Pillars symmetrically around center (~4.30m distance)
    for (const anchor of BLACK_HOLE_ANCHOR_POSITIONS) {
      const pillarCol = RAPIER.ColliderDesc.cylinder(
        BLACK_HOLE_ANCHOR_HEIGHT * 0.5,
        BLACK_HOLE_ANCHOR_RADIUS
      )
        .setTranslation(anchor.x, BLACK_HOLE_ANCHOR_HEIGHT * 0.5, anchor.z)
        .setFriction(0.65)
        .setRestitution(0.25)
        .setCollisionGroups(worldGroups);
      world.createCollider(pillarCol, this.labBody);
    }

    this.elapsed = 0;
    this.phase = 'idle';
    this.phaseTimer = BLACK_HOLE_FIRST_DELAY;
    this.phaseDuration = BLACK_HOLE_FIRST_DELAY;
    this.pullStrength = 0;
    this.coreY = 0.25;
    this.coreRadius = 0.2;
  }

  dispose(world: RAPIER.World): void {
    if (this.labBody) {
      try {
        world.removeRigidBody(this.labBody);
      } catch {
        // Ignore already removed
      }
      this.labBody = null;
    }
    this.elapsed = 0;
    this.phase = 'idle';
    this.phaseTimer = BLACK_HOLE_FIRST_DELAY;
    this.phaseDuration = BLACK_HOLE_FIRST_DELAY;
    this.pullStrength = 0;
    this.coreY = 0.25;
    this.coreRadius = 0.2;
  }

  getLabBody(): RAPIER.RigidBody | null {
    return this.labBody;
  }

  getElapsed(): number {
    return this.elapsed;
  }

  getPhase(): BlackHolePhase {
    return this.phase;
  }

  getPhaseRemaining(): number {
    return this.phaseTimer;
  }

  isDangerActive(): boolean {
    return this.phase === 'warning' || this.phase === 'pulling';
  }

  isPulling(): boolean {
    return this.phase === 'pulling';
  }

  getAnchorById(id: string): { id: string; x: number; z: number } | undefined {
    return BLACK_HOLE_ANCHOR_POSITIONS.find((a) => a.id === id);
  }

  findNearestAnchor(pos: Vec3, maxRange = BLACK_HOLE_ANCHOR_GRAB_RANGE): AnchorPillarInfo | null {
    if (!this.labBody) return null;
    if (pos.y < -0.5 || pos.y > BLACK_HOLE_ANCHOR_HEIGHT + 1.2) return null;

    let best: AnchorPillarInfo | null = null;
    for (const a of BLACK_HOLE_ANCHOR_POSITIONS) {
      const d = Math.hypot(pos.x - a.x, pos.z - a.z);
      if (d <= maxRange && (!best || d < best.dist)) {
        best = { id: a.id, x: a.x, z: a.z, dist: d, body: this.labBody };
      }
    }
    return best;
  }

  /** Checks if character is directly holding an anchor pillar OR linked in a human kite chain to one */
  private isChainedToAnchor(
    c: CharacterEntity,
    charMap: Map<string, CharacterEntity>
  ): 'direct' | 'chained' | 'none' {
    if (c.grabKind === 'anchor') return 'direct';
    const visited = new Set<string>([c.id]);
    let cur: CharacterEntity | undefined = c;
    for (let depth = 0; depth < 6; depth++) {
      if (!cur || cur.grabKind !== 'character' || !cur.grabTargetId) break;
      if (visited.has(cur.grabTargetId)) break;
      visited.add(cur.grabTargetId);
      const next = charMap.get(cur.grabTargetId);
      if (!next || next.action === 'dead') break;
      if (next.grabKind === 'anchor') return 'chained';
      cur = next;
    }
    return 'none';
  }

  step(
    dt: number,
    hazardsActive: boolean,
    characters: Iterable<CharacterEntity>,
    props: Iterable<PropEntity>,
    emitEvent: MapEventEmitter,
    onSwallow: (victim: CharacterEntity) => void,
    removeProp: (id: string) => void,
    overtimeActive = false,
    gravityScaleRatio = 1.0
  ): void {
    if (!hazardsActive) {
      this.phase = 'idle';
      this.pullStrength = 0;
      this.coreY = 0.25;
      this.coreRadius = 0.2;
      return;
    }

    this.elapsed += dt;
    const charList = Array.from(characters);
    const charMap = new Map<string, CharacterEntity>(charList.map((c) => [c.id, c]));
    const propList = Array.from(props);

    // Accelerate remaining idle wait when entering Overtime Frenzy
    if (overtimeActive && this.phase === 'idle' && this.phaseTimer > BLACK_HOLE_OVERTIME_INTERVAL) {
      this.phaseTimer = Math.min(this.phaseTimer, 3.5);
    }

    this.phaseTimer -= dt;

    if (this.phase === 'idle') {
      this.pullStrength = 0;
      this.coreY = 0.25;
      this.coreRadius = 0.22;
      if (this.phaseTimer <= 0) {
        this.phase = 'warning';
        this.phaseDuration = BLACK_HOLE_WARNING_DUR;
        this.phaseTimer = BLACK_HOLE_WARNING_DUR;
        emitEvent('black_hole_warning', { x: 0, y: 2.2, z: 0 }, 1.25, {
          label: '🌀 黑洞引力预警！抱紧铁链柱！',
        });
      }
      return;
    }

    if (this.phase === 'warning') {
      const prog = clamp(1 - this.phaseTimer / Math.max(0.01, this.phaseDuration), 0, 1);
      this.pullStrength = prog * 0.14;
      this.coreY = 0.35 + prog * (BLACK_HOLE_CORE_Y - 0.35);
      this.coreRadius = 0.25 + prog * 0.55;

      if (this.phaseTimer <= 0) {
        this.phase = 'pulling';
        this.phaseDuration = BLACK_HOLE_PULL_DUR;
        this.phaseTimer = BLACK_HOLE_PULL_DUR;
        emitEvent('black_hole_pull', { x: 0, y: BLACK_HOLE_CORE_Y, z: 0 }, 1.4, {
          label: '🌀 引力风暴开启！抓紧柱子！',
        });
      }
      return;
    }

    if (this.phase === 'pulling') {
      const prog = clamp(1 - this.phaseTimer / Math.max(0.01, this.phaseDuration), 0, 1);
      const overtimeMult = overtimeActive ? 1.22 : 1.0;
      // Smoothly ramp from moderate tug to inescapable gravitational maelstrom!
      this.pullStrength = clamp(0.38 + 0.62 * Math.pow(prog, 0.72), 0, 1);
      this.coreY = BLACK_HOLE_CORE_Y + Math.sin(this.elapsed * 4.5) * 0.08;
      this.coreRadius = 0.85 + this.pullStrength * 0.36;

      // 1. Apply 3D inward + upward gravity pull to all alive characters
      for (const c of charList) {
        if (c.action === 'dead') continue;
        const cp = c.body.translation();
        const dx = -cp.x;
        const dy = this.coreY - cp.y;
        const dz = -cp.z;
        const dist3D = Math.hypot(dx, dy, dz);

        // Event horizon swallow check (< 1.15m from singularity core)!
        if (dist3D < BLACK_HOLE_SWALLOW_RADIUS) {
          onSwallow(c);
          continue;
        }

        const safeDist = Math.max(0.2, dist3D);
        const nx = dx / safeDist;
        const ny = dy / safeDist;
        const nz = dz / safeDist;

        const distXZ = Math.max(0.15, Math.hypot(dx, dz));
        const inX = dx / distXZ;
        const inZ = dz / distXZ;
        // Subtle tangential vortex swirl around Y axis
        const swirlX = -inZ;
        const swirlZ = inX;

        const anchorStatus = this.isChainedToAnchor(c, charMap);
        // Adapted falloff for expanded 20m x 20m deck so corner players still feel full gravitational vortex
        const nearBoost = clamp(1.38 - dist3D * 0.038, 0.85, 1.38);

        if (anchorStatus === 'direct') {
          // Directly hugging an anchor pillar: apply lively visual wind-tug so their plush body
          // strains dramatically toward the black hole while the high-stiffness spring keeps them safe!
          const tugMag = (145 + 155 * this.pullStrength) * overtimeMult;
          c.body.applyImpulse(
            {
              x: (inX * tugMag + swirlX * 28) * dt,
              y: (ny * 95 + 40) * this.pullStrength * dt,
              z: (inZ * tugMag + swirlZ * 28) * dt,
            },
            true
          );
          continue;
        }

        if (anchorStatus === 'chained') {
          // Human kite chain! Character grabbing an anchored colleague floats dramatically toward
          // the black hole like a wind sock while their grab joint keeps them tethered!
          const kiteHoriz = (250 + 260 * this.pullStrength) * overtimeMult;
          const kiteUp = (190 + 180 * this.pullStrength) * Math.max(0.55, gravityScaleRatio);
          c.body.applyImpulse(
            {
              x: (inX * kiteHoriz + swirlX * 58) * dt,
              y: (Math.max(0.2, ny) * kiteUp) * dt,
              z: (inZ * kiteHoriz + swirlZ * 58) * dt,
            },
            true
          );
          continue;
        }

        // Unanchored character: escalating horizontal + upward 3D gravitational pull
        // Stronger than max sprint acceleration (50 * 18 = 900 N) once ramped up,
        // and upward levitation overcomes gravity (22 * 18 = 396 N) so they lift into the vortex!
        const horizForce = (540 + 680 * this.pullStrength) * nearBoost * overtimeMult;
        const baseGravityComp = CHAR_MASS * 22.0 * Math.max(0.45, gravityScaleRatio);
        const liftFactor = cp.y < this.coreY ? 1.0 : -0.45;
        const upForce =
          (baseGravityComp * (0.72 + 0.65 * this.pullStrength) * liftFactor +
            ny * 260 * this.pullStrength) *
          overtimeMult;
        const swirlForce = (55 + 90 * this.pullStrength) * clamp(distXZ / 4.8, 0.2, 1.0);

        c.body.applyImpulse(
          {
            x: (inX * horizForce + swirlX * swirlForce) * dt,
            y: upForce * dt,
            z: (inZ * horizForce + swirlZ * swirlForce) * dt,
          },
          true
        );

        // Dampen extreme runaway speed while ensuring steady inexorable suction into the core
        const lv = c.body.linvel();
        const speed = Math.hypot(lv.x, lv.y, lv.z);
        if (speed > 13.5) {
          const s = 13.5 / speed;
          c.body.setLinvel({ x: lv.x * s, y: lv.y * s, z: lv.z * s }, true);
        }
      }

      // 2. Pull loose props & weapons swirling into the black hole too!
      const propsToRemove: string[] = [];
      for (const prop of propList) {
        if (prop.heldById || prop.attachedToId || prop.kind === 'airdrop_crate') continue;
        const pp = prop.body.translation();
        const dx = -pp.x;
        const dy = this.coreY - pp.y;
        const dz = -pp.z;
        const dist3D = Math.hypot(dx, dy, dz);
        if (dist3D < 0.85) {
          if (prop.isTemporary) {
            propsToRemove.push(prop.id);
          }
          continue;
        }
        const safeD = Math.max(0.2, dist3D);
        const nx = dx / safeD;
        const ny = dy / safeD;
        const nz = dz / safeD;
        const distXZ = Math.max(0.15, Math.hypot(dx, dz));
        const swirlX = -dz / distXZ;
        const swirlZ = dx / distXZ;
        const force = (11.5 + 15.0 * this.pullStrength) * overtimeMult;
        const trophyResist =
          prop.kind === 'golden_trophy' ? 0.22 : prop.kind === 'slacker_pouch' ? 0.55 : 1.0;
        prop.body.applyImpulse(
          {
            x: (nx * force + swirlX * 3.8) * trophyResist * dt,
            y: (ny * force + 6.5 * this.pullStrength) * trophyResist * dt,
            z: (nz * force + swirlZ * 3.8) * trophyResist * dt,
          },
          true
        );
      }
      for (const id of propsToRemove) {
        removeProp(id);
      }

      if (this.phaseTimer <= 0) {
        // Transition to Collapse Release!
        this.phase = 'collapse';
        this.phaseDuration = BLACK_HOLE_COLLAPSE_DUR;
        this.phaseTimer = BLACK_HOLE_COLLAPSE_DUR;
        this.pullStrength = 0;

        emitEvent('black_hole_collapse', { x: 0, y: BLACK_HOLE_CORE_Y, z: 0 }, 1.25, {
          label: '💫 引力坍缩释放！',
        });

        // Gentle outward shockwave pulse dropping survivors cleanly back onto the deck!
        for (const c of charList) {
          if (c.action === 'dead') continue;
          const cp = c.body.translation();
          const distXZ = Math.hypot(cp.x, cp.z);
          const outX = distXZ > 0.15 ? cp.x / distXZ : Math.cos(Math.random() * Math.PI * 2);
          const outZ = distXZ > 0.15 ? cp.z / distXZ : Math.sin(Math.random() * Math.PI * 2);
          const pulseScale = c.grabKind === 'anchor' ? 0.35 : 1.0;
          c.body.applyImpulse(
            {
              x: outX * 72 * pulseScale,
              y: 18 * pulseScale,
              z: outZ * 72 * pulseScale,
            },
            true
          );
          const lv = c.body.linvel();
          const hMag = Math.hypot(lv.x, lv.z);
          if (hMag > 6.2) {
            const s = 6.2 / hMag;
            c.body.setLinvel({ x: lv.x * s, y: Math.min(lv.y, 4.2), z: lv.z * s }, true);
          }
        }

        for (const prop of propList) {
          if (prop.heldById || prop.attachedToId || prop.kind === 'airdrop_crate') continue;
          const pp = prop.body.translation();
          const distXZ = Math.hypot(pp.x, pp.z);
          const outX = distXZ > 0.1 ? pp.x / distXZ : 1;
          const outZ = distXZ > 0.1 ? pp.z / distXZ : 0;
          prop.body.applyImpulse({ x: outX * 2.8, y: 1.5, z: outZ * 2.8 }, true);
        }
      }
      return;
    }

    // phase === 'collapse'
    const prog = clamp(1 - this.phaseTimer / Math.max(0.01, this.phaseDuration), 0, 1);
    this.pullStrength = 0;
    this.coreY = BLACK_HOLE_CORE_Y * (1 - prog * 0.85) + 0.25 * prog;
    this.coreRadius = Math.max(0.05, 1.15 * (1 - prog));

    if (this.phaseTimer <= 0) {
      this.phase = 'idle';
      const nextWait = overtimeActive ? BLACK_HOLE_OVERTIME_INTERVAL : BLACK_HOLE_INTERVAL;
      this.phaseDuration = nextWait;
      this.phaseTimer = nextWait;
      this.coreY = 0.25;
      this.coreRadius = 0.2;
    }
  }

  checkGrounded(pos: Vec3, standHeight = CHAR_STAND_HEIGHT): { grounded: boolean; groundY: number } {
    const pad = CHAR_TORSO_RADIUS * 0.72;
    if (
      Math.abs(pos.x) <= BLACK_HOLE_HALF_SIZE + pad &&
      Math.abs(pos.z) <= BLACK_HOLE_HALF_SIZE + pad &&
      pos.y >= 0.18 &&
      pos.y <= standHeight + 0.26
    ) {
      return { grounded: true, groundY: 0 };
    }
    return { grounded: false, groundY: -100 };
  }

  findNearestLedge(pos: Vec3): { point: Vec3; normal: Vec3; dist: number; body: RAPIER.RigidBody } | null {
    if (!this.labBody) return null;
    if (pos.y < LEDGE_GRAB_MIN_Y || pos.y > LEDGE_GRAB_MAX_Y) return null;

    const HX = BLACK_HOLE_HALF_SIZE;
    const HZ = BLACK_HOLE_HALF_SIZE;
    const outsideAmount = Math.max(Math.abs(pos.x) - HX, Math.abs(pos.z) - HZ);
    if (outsideAmount < -0.45 && pos.y > 0.25) return null;

    const candidates: { point: Vec3; normal: Vec3 }[] = [
      { point: { x: HX, y: -0.05, z: clamp(pos.z, -HZ, HZ) }, normal: { x: 1, y: 0, z: 0 } },
      { point: { x: -HX, y: -0.05, z: clamp(pos.z, -HZ, HZ) }, normal: { x: -1, y: 0, z: 0 } },
      { point: { x: clamp(pos.x, -HX, HX), y: -0.05, z: HZ }, normal: { x: 0, y: 0, z: 1 } },
      { point: { x: clamp(pos.x, -HX, HX), y: -0.05, z: -HZ }, normal: { x: 0, y: 0, z: -1 } },
    ];

    let best: { point: Vec3; normal: Vec3; dist: number } | null = null;
    for (const cand of candidates) {
      const d = Math.hypot(pos.x - cand.point.x, pos.z - cand.point.z);
      if (!best || d < best.dist) {
        best = { point: cand.point, normal: cand.normal, dist: d };
      }
    }
    if (!best || best.dist > LEDGE_GRAB_MARGIN) return null;
    return { ...best, body: this.labBody };
  }

  pickSafeAirdropSpot(): Vec3 {
    // Avoid dropping right on top of the 4 anchor pillars or dead center core
    for (let attempt = 0; attempt < 8; attempt++) {
      const x = (Math.random() * 2 - 1) * (BLACK_HOLE_HALF_SIZE - 1.8);
      const z = (Math.random() * 2 - 1) * (BLACK_HOLE_HALF_SIZE - 1.8);
      const nearCenter = Math.hypot(x, z) < 1.5;
      const nearAnchor = BLACK_HOLE_ANCHOR_POSITIONS.some(
        (a) => Math.hypot(x - a.x, z - a.z) < 1.4
      );
      if (!nearCenter && !nearAnchor) {
        return { x, y: 11.5, z };
      }
    }
    return { x: 0, y: 11.5, z: 4.5 };
  }

  getSnapshot(): BlackHoleSnapshot {
    const progress = clamp(
      1 - this.phaseTimer / Math.max(0.01, this.phaseDuration),
      0,
      1
    );
    return {
      phase: this.phase,
      phaseProgress: round3(progress),
      pullStrength: round3(this.pullStrength),
      coreY: round3(this.coreY),
      coreRadius: round3(this.coreRadius),
      countdown: this.phase === 'idle' ? round3(Math.max(0, this.phaseTimer)) : 0,
    };
  }
}
