import RAPIER from '@dimforge/rapier3d-compat';
import {
  CHAR_MASS,
  CHAR_STAND_HEIGHT,
  CHAR_TORSO_RADIUS,
  GROUP_CHAR_BODY,
  GROUP_CHAR_HAND,
  GROUP_PROP,
  GROUP_WORLD,
  LEDGE_GRAB_MARGIN,
  SUBMARINE_ABYSS_Y,
  SUBMARINE_BOW_PLATFORM_X,
  SUBMARINE_BOW_PLATFORM_Y,
  SUBMARINE_DIVE_ALARM_TIME,
  SUBMARINE_HALF_X,
  SUBMARINE_HALF_Z,
  SUBMARINE_HULL_THICKNESS,
  SUBMARINE_RAILING_ANCHORS,
  SUBMARINE_RAMP_HALF_Z,
  SUBMARINE_RAMP_OUTER_X,
  SUBMARINE_TOWER_HALF_X,
  SUBMARINE_TOWER_HALF_Z,
  SUBMARINE_TOWER_HEIGHT,
  SUBMARINE_TROPHY_MAX_DIVE,
  SUBMARINE_VENT_ERUPT_DUR,
  SUBMARINE_VENT_INTERVAL,
  SUBMARINE_VENT_OVERTIME_INTERVAL,
  SUBMARINE_VENT_POSITIONS,
  SUBMARINE_VENT_RADIUS,
  SUBMARINE_VENT_WARN_DUR,
  SUBMARINE_WATER_Y,
  makeCollisionGroups,
} from '../../shared/constants.js';
import type { SubmarineSnapshot, SubmarineSteamVentSnapshot, Vec3 } from '../../shared/protocol.js';
import type { CharacterEntity, PropEntity } from '../PhysicsWorld.js';
import type { MapEventEmitter } from './BrokenIceMap.js';

interface SteamVentState {
  id: string;
  x: number;
  z: number;
  state: SubmarineSteamVentSnapshot['state'];
  timer: number;
  duration: number;
}

export interface SubmarineRailingAnchorInfo {
  id: string;
  x: number;
  y: number;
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

function quatFromAxisAngle(ax: number, ay: number, az: number, angle: number) {
  const half = angle * 0.5;
  const s = Math.sin(half);
  return { x: ax * s, y: ay * s, z: az * s, w: Math.cos(half) };
}

/**
 * Server-authoritative 《深海潜艇》(Submarine Deck) Dynamic Hazard Map:
 * - Streamlined 22.5m x 11.5m nuclear submarine main deck with climbable perimeter ledges
 * - Raised bow/stern wave-guard platforms (+0.55m) protecting Trophy Heist goal circles
 * - Central elevated Conning Tower (+1.9m) with dual walkable/jumpable side ramps & grab-able top safety railings
 * - Hazard 1: 4 circular Missile Silo Steam Vents that glow red & vibrate (1.6s), then erupt high-pressure steam blasting players sky-high
 * - Hazard 2: Staged Sonar Dive Flooding starting at 22s — slowly submerges bow/stern, then main deck (draining stamina & slowing movement),
 *   forcing everyone to scramble up the Conning Tower & cling to its railings! (Capped shallow in Trophy Heist so goal zones never flood!)
 */
export class SubmarineMap {
  private hullBody: RAPIER.RigidBody | null = null;
  private elapsed = 0;
  private hullOffsetY = 0;
  private diveStage: 0 | 1 | 2 | 3 = 0;
  private alarmEmittedStage = 0;
  private trophyHeistMode = false;

  private radarAngle = 0;
  private periscopeAngle = 0;

  private vents: SteamVentState[] = [];
  private ventWaveTimer = 4.2;
  private ventHitCooldowns = new Map<string, number>();
  private splashCooldowns = new Map<string, number>();

  init(world: RAPIER.World, trophyHeistMode = false): void {
    this.dispose(world);
    this.trophyHeistMode = trophyHeistMode;

    const worldGroups = makeCollisionGroups(
      GROUP_WORLD,
      GROUP_CHAR_BODY | GROUP_CHAR_HAND | GROUP_PROP
    );

    // Kinematic hull body carrying the entire submarine (main deck, raised bow/stern, tower & ramps)
    const hullDesc = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 0, 0);
    this.hullBody = world.createRigidBody(hullDesc);

    // 1. Main Submarine Deck (22.5m x 11.5m, top at local y = 0)
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(
        SUBMARINE_HALF_X,
        SUBMARINE_HULL_THICKNESS * 0.5,
        SUBMARINE_HALF_Z
      )
        .setTranslation(0, -SUBMARINE_HULL_THICKNESS * 0.5, 0)
        .setFriction(0.72)
        .setRestitution(0.12)
        .setCollisionGroups(worldGroups),
      this.hullBody
    );

    // 2. Raised Bow & Stern Wave-Guard Platforms (+0.55m for |x| in [7.8, 11.25]) + smooth transition ramps!
    const endHalfX = (SUBMARINE_HALF_X - SUBMARINE_BOW_PLATFORM_X) * 0.5;
    const endCenterX = SUBMARINE_BOW_PLATFORM_X + endHalfX;
    for (const side of [-1, 1]) {
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(endHalfX, SUBMARINE_BOW_PLATFORM_Y * 0.5, SUBMARINE_HALF_Z)
          .setTranslation(side * endCenterX, SUBMARINE_BOW_PLATFORM_Y * 0.5, 0)
          .setFriction(0.74)
          .setRestitution(0.1)
          .setCollisionGroups(worldGroups),
        this.hullBody
      );
      // Smooth low step-ramp from x = ±6.75 up to ±7.8 (height 0.55m, 1:1 aligned with visuals!)
      const bowRampRun = 1.05;
      const bowRampLen = Math.hypot(bowRampRun, SUBMARINE_BOW_PLATFORM_Y);
      const bowRampAngle = Math.atan2(SUBMARINE_BOW_PLATFORM_Y, bowRampRun);
      const bowRampThick = 0.24;
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(bowRampLen * 0.5, bowRampThick * 0.5, SUBMARINE_HALF_Z - 0.08)
          .setTranslation(
            side * (SUBMARINE_BOW_PLATFORM_X - bowRampRun * 0.5 + bowRampThick * 0.5 * Math.sin(bowRampAngle)),
            SUBMARINE_BOW_PLATFORM_Y * 0.5 - bowRampThick * 0.5 * Math.cos(bowRampAngle),
            0
          )
          .setRotation(quatFromAxisAngle(0, 0, 1, side * bowRampAngle))
          .setFriction(0.78)
          .setRestitution(0.08)
          .setCollisionGroups(worldGroups),
        this.hullBody
      );
    }

    // 3. Central Elevated Conning Tower (5.2m x 4.8m, top at local y = +1.9m)
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(
        SUBMARINE_TOWER_HALF_X,
        SUBMARINE_TOWER_HEIGHT * 0.5,
        SUBMARINE_TOWER_HALF_Z
      )
        .setTranslation(0, SUBMARINE_TOWER_HEIGHT * 0.5, 0)
        .setFriction(0.78)
        .setRestitution(0.1)
        .setCollisionGroups(worldGroups),
      this.hullBody
    );

    // 4. Dual Walkable/Jumpable Side Ramps leading smoothly onto the Conning Tower (-X and +X, 1:1 aligned!)
    const rampRun = SUBMARINE_RAMP_OUTER_X - SUBMARINE_TOWER_HALF_X; // 2.9m horizontal run
    const rampLen = Math.hypot(rampRun, SUBMARINE_TOWER_HEIGHT);
    const rampAngle = Math.atan2(SUBMARINE_TOWER_HEIGHT, rampRun);
    const rampThick = 0.32;
    for (const side of [-1, 1]) {
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(rampLen * 0.5, rampThick * 0.5, SUBMARINE_RAMP_HALF_Z)
          .setTranslation(
            side * (SUBMARINE_TOWER_HALF_X + rampRun * 0.5 - rampThick * 0.5 * Math.sin(rampAngle)),
            SUBMARINE_TOWER_HEIGHT * 0.5 - rampThick * 0.5 * Math.cos(rampAngle),
            0
          )
          .setRotation(quatFromAxisAngle(0, 0, 1, -side * rampAngle))
          .setFriction(0.84)
          .setRestitution(0.05)
          .setCollisionGroups(worldGroups),
        this.hullBody
      );
    }

    // 4.5 Thin low physical barrier colliders matching the yellow Conning Tower railings (leaving ±X ramp openings clear!)
    // Prevents airdrop crates and characters from clipping halfway through the handrails while keeping anchor grabbing & vaulting crisp.
    const railHalfH = 0.29; // 0.58m tall low rail barrier
    const railHalfT = 0.05; // 0.10m thin barrier
    const railCenterY = SUBMARINE_TOWER_HEIGHT + railHalfH;
    const rx = SUBMARINE_TOWER_HALF_X - 0.1;
    const rz = SUBMARINE_TOWER_HALF_Z - 0.1;
    const rampOpeningZ = SUBMARINE_RAMP_HALF_Z + 0.12;
    const wingLen = Math.max(0.1, rz - rampOpeningZ);
    const wingCenterZ = rampOpeningZ + wingLen * 0.5;

    // North & South full railings
    for (const sz of [-rz, rz]) {
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(rx, railHalfH, railHalfT)
          .setTranslation(0, railCenterY, sz)
          .setFriction(0.45)
          .setRestitution(0.15)
          .setCollisionGroups(worldGroups),
        this.hullBody
      );
    }
    // East & West flank wing railings (leaving center ramp entries open!)
    for (const sx of [-rx, rx]) {
      for (const szSign of [-1, 1]) {
        world.createCollider(
          RAPIER.ColliderDesc.cuboid(railHalfT, railHalfH, wingLen * 0.5)
            .setTranslation(sx, railCenterY, szSign * wingCenterZ)
            .setFriction(0.45)
            .setRestitution(0.15)
            .setCollisionGroups(worldGroups),
          this.hullBody
        );
      }
    }

    // 5. Small central periscope mast column right at tower back-center (minor bumper, keeps tower spacious)
    world.createCollider(
      RAPIER.ColliderDesc.cylinder(0.8, 0.24)
        .setTranslation(0, SUBMARINE_TOWER_HEIGHT + 0.8, -1.65)
        .setFriction(0.55)
        .setRestitution(0.25)
        .setCollisionGroups(worldGroups),
      this.hullBody
    );

    this.elapsed = 0;
    this.hullOffsetY = 0;
    this.diveStage = 0;
    this.alarmEmittedStage = 0;
    this.radarAngle = 0;
    this.periscopeAngle = 0;
    this.ventWaveTimer = 4.2;
    this.ventHitCooldowns.clear();
    this.splashCooldowns.clear();
    this.vents = SUBMARINE_VENT_POSITIONS.map((vp) => ({
      id: vp.id,
      x: vp.x,
      z: vp.z,
      state: 'idle',
      timer: 0,
      duration: 1,
    }));
  }

  dispose(world: RAPIER.World): void {
    if (this.hullBody) {
      try {
        world.removeRigidBody(this.hullBody);
      } catch {
        // ignore
      }
      this.hullBody = null;
    }
    this.vents = [];
    this.ventHitCooldowns.clear();
    this.splashCooldowns.clear();
    this.elapsed = 0;
    this.hullOffsetY = 0;
    this.diveStage = 0;
    this.alarmEmittedStage = 0;
  }

  getElapsed(): number {
    return this.elapsed;
  }

  getHullOffsetY(): number {
    return this.hullOffsetY;
  }

  getTowerTopY(): number {
    return this.hullOffsetY + SUBMARINE_TOWER_HEIGHT;
  }

  getDiveStage(): 0 | 1 | 2 | 3 {
    return this.diveStage;
  }

  isDeckFlooded(): boolean {
    return this.hullOffsetY < SUBMARINE_WATER_Y + 0.12;
  }

  /** Raised dry Red (-X) / Blue (+X) wave-guard platforms for Trophy Heist */
  getTeamBaseCenter(teamId: 0 | 1): Vec3 {
    return {
      x: teamId === 0 ? -9.35 : 9.35,
      y: this.hullOffsetY + SUBMARINE_BOW_PLATFORM_Y,
      z: 0,
    };
  }

  /** Finds nearest grab-able Conning Tower lifesaving railing anchor */
  findNearestRailingAnchor(pos: Vec3, maxRange = 1.55): SubmarineRailingAnchorInfo | null {
    if (!this.hullBody) return null;
    const railY = this.hullOffsetY + SUBMARINE_TOWER_HEIGHT + 0.45;
    if (pos.y < this.hullOffsetY + SUBMARINE_TOWER_HEIGHT - 0.85 || pos.y > railY + 1.15) {
      return null;
    }

    let best: SubmarineRailingAnchorInfo | null = null;
    for (const a of SUBMARINE_RAILING_ANCHORS) {
      const d = Math.hypot(pos.x - a.x, pos.z - a.z);
      if (d <= maxRange && (!best || d < best.dist)) {
        best = { id: a.id, x: a.x, y: railY, z: a.z, dist: d, body: this.hullBody };
      }
    }
    return best;
  }

  /** Returns local deck surface height at world (x, z), or null if outside hull */
  getDeckSurfaceYAt(x: number, z: number, pad = 0): number | null {
    const ax = Math.abs(x);
    const az = Math.abs(z);
    if (ax > SUBMARINE_HALF_X + pad || az > SUBMARINE_HALF_Z + pad) return null;

    // 1. Conning Tower Top
    if (ax <= SUBMARINE_TOWER_HALF_X + pad && az <= SUBMARINE_TOWER_HALF_Z + pad) {
      return this.hullOffsetY + SUBMARINE_TOWER_HEIGHT;
    }
    // 2. East / West Conning Tower Ramps
    if (
      ax > SUBMARINE_TOWER_HALF_X &&
      ax <= SUBMARINE_RAMP_OUTER_X + pad &&
      az <= SUBMARINE_RAMP_HALF_Z + pad
    ) {
      const t = clamp(
        (ax - SUBMARINE_TOWER_HALF_X) / (SUBMARINE_RAMP_OUTER_X - SUBMARINE_TOWER_HALF_X),
        0,
        1
      );
      return this.hullOffsetY + SUBMARINE_TOWER_HEIGHT * (1 - t);
    }
    // 3. Raised Bow / Stern Wave-Guard Platforms & step transitions
    if (ax >= SUBMARINE_BOW_PLATFORM_X) {
      return this.hullOffsetY + SUBMARINE_BOW_PLATFORM_Y;
    }
    if (ax >= SUBMARINE_BOW_PLATFORM_X - 1.05) {
      const t = clamp((ax - (SUBMARINE_BOW_PLATFORM_X - 1.05)) / 1.05, 0, 1);
      return this.hullOffsetY + SUBMARINE_BOW_PLATFORM_Y * t;
    }
    // 4. Main Deck
    return this.hullOffsetY;
  }

  step(
    dt: number,
    hazardsActive: boolean,
    characters: Iterable<CharacterEntity>,
    props: Iterable<PropEntity>,
    emitEvent: MapEventEmitter,
    onDrown: (victim: CharacterEntity) => void,
    releaseGrab: (c: CharacterEntity) => void,
    overtimeActive = false,
    gravityScaleRatio = 1.0,
    infiniteStamina = false
  ): void {
    this.radarAngle = (this.radarAngle + dt * 2.1) % (Math.PI * 2);
    this.periscopeAngle = Math.sin(this.elapsed * 0.85) * 1.1;

    if (!hazardsActive) {
      this.hullOffsetY = 0;
      this.diveStage = 0;
      this.hullBody?.setNextKinematicTranslation({ x: 0, y: 0, z: 0 });
      return;
    }

    this.elapsed += dt;
    const charList = Array.from(characters);
    const propList = Array.from(props);

    for (const [id, t] of this.ventHitCooldowns.entries()) {
      if (t <= dt) this.ventHitCooldowns.delete(id);
      else this.ventHitCooldowns.set(id, t - dt);
    }
    for (const [id, t] of this.splashCooldowns.entries()) {
      if (t <= dt) this.splashCooldowns.delete(id);
      else this.splashCooldowns.set(id, t - dt);
    }

    // ---------------------------------------------------------------------
    // 1. Staged Sonar Dive Flooding (22s -> Stage 1 -> Stage 2 -> Stage 3)
    // ---------------------------------------------------------------------
    let targetHullY = 0;
    let nextStage: 0 | 1 | 2 | 3 = 0;

    if (this.elapsed < SUBMARINE_DIVE_ALARM_TIME) {
      nextStage = 0;
      targetHullY = 0;
    } else if (this.elapsed < 38.0) {
      nextStage = 1;
      const t = clamp((this.elapsed - SUBMARINE_DIVE_ALARM_TIME) / 16.0, 0, 1);
      targetHullY = -0.72 * t;
    } else if (this.elapsed < 56.0 && !overtimeActive) {
      nextStage = 2;
      const t = clamp((this.elapsed - 38.0) / 18.0, 0, 1);
      targetHullY = -0.72 - 0.78 * t; // down to -1.50 (main deck flooded!)
    } else {
      nextStage = 3;
      const t = clamp((this.elapsed - 56.0) / 14.0, 0, 1);
      targetHullY = -1.5 - 0.65 * (overtimeActive ? Math.max(0.65, t) : t); // down to -2.15 (tower waist!)
    }

    // Trophy Heist protection: keep bow/stern goal platforms (+0.55m) permanently above water (-0.55m)!
    if (this.trophyHeistMode) {
      targetHullY = Math.max(SUBMARINE_TROPHY_MAX_DIVE, targetHullY);
      if (nextStage > 1) nextStage = 1;
    }

    // Subtle ocean heave while diving
    const seaHeave = Math.sin(this.elapsed * 1.4) * 0.04;
    this.hullOffsetY += (targetHullY + seaHeave - this.hullOffsetY) * Math.min(1, dt * 1.8);
    this.diveStage = nextStage;
    this.hullBody?.setNextKinematicTranslation({ x: 0, y: this.hullOffsetY, z: 0 });

    if (nextStage === 1 && this.alarmEmittedStage < 1) {
      this.alarmEmittedStage = 1;
      emitEvent('submarine_alarm', { x: 0, y: 2.5, z: 0 }, 1.35, {
        label: this.trophyHeistMode
          ? '🚨 声呐警报！潜艇轻度下潜，中段甲板进水！'
          : '🚨 声呐下潜警报！快登中央指挥塔！',
      });
    } else if (nextStage === 2 && this.alarmEmittedStage < 2) {
      this.alarmEmittedStage = 2;
      emitEvent('submarine_alarm', { x: 0, y: 2.4, z: 0 }, 1.45, {
        label: '🌊 主甲板即将淹没！抢占指挥塔高地！',
      });
    } else if (nextStage === 3 && this.alarmEmittedStage < 3) {
      this.alarmEmittedStage = 3;
      emitEvent('submarine_alarm', { x: 0, y: 2.2, z: 0 }, 1.55, {
        label: '🌊 狂暴深潜！塔顶护栏终极决战！',
      });
    }

    // ---------------------------------------------------------------------
    // 2. Hazard 1 — 4 Circular Missile Silo High-Pressure Steam Vents
    // ---------------------------------------------------------------------
    // Only trigger vents while main deck isn't completely drowned deep underwater
    const ventsOperable = this.hullOffsetY > -1.75;
    if (ventsOperable) {
      this.ventWaveTimer -= dt;
      if (this.ventWaveTimer <= 0) {
        this.ventWaveTimer = overtimeActive
          ? SUBMARINE_VENT_OVERTIME_INTERVAL
          : SUBMARINE_VENT_INTERVAL;
        const idleVents = this.vents.filter((v) => v.state === 'idle');
        if (idleVents.length > 0) {
          const triggerCount = overtimeActive ? Math.min(2, idleVents.length) : Math.random() < 0.45 ? 2 : 1;
          for (let i = 0; i < triggerCount; i++) {
            const idx = Math.floor(Math.random() * idleVents.length);
            const chosen = idleVents.splice(idx, 1)[0];
            chosen.state = 'warning';
            chosen.duration = SUBMARINE_VENT_WARN_DUR;
            chosen.timer = SUBMARINE_VENT_WARN_DUR;
            emitEvent('steam_warning', { x: chosen.x, y: this.hullOffsetY + 0.4, z: chosen.z }, 0.8);
          }
        }
      }
    }

    for (const v of this.vents) {
      if (v.state === 'idle') continue;
      v.timer -= dt;
      if (v.state === 'warning' && v.timer <= 0) {
        v.state = 'erupting';
        v.duration = SUBMARINE_VENT_ERUPT_DUR;
        v.timer = SUBMARINE_VENT_ERUPT_DUR;
        emitEvent('steam_blast', { x: v.x, y: this.hullOffsetY + 0.6, z: v.z }, 1.25, {
          label: '💨 高压蒸汽喷射!',
        });
      } else if (v.state === 'erupting') {
        // Blast characters standing in the steam column high into the air!
        for (const c of charList) {
          if (c.action === 'dead' || this.ventHitCooldowns.has(c.id)) continue;
          const cp = c.body.translation();
          const distXZ = Math.hypot(cp.x - v.x, cp.z - v.z);
          if (
            distXZ <= SUBMARINE_VENT_RADIUS + 0.25 &&
            cp.y >= this.hullOffsetY - 0.3 &&
            cp.y <= this.hullOffsetY + 4.4
          ) {
            this.ventHitCooldowns.set(c.id, 0.52);
            const outX = distXZ > 0.08 ? (cp.x - v.x) / distXZ : Math.cos(Math.random() * Math.PI * 2);
            const outZ = distXZ > 0.08 ? (cp.z - v.z) / distXZ : Math.sin(Math.random() * Math.PI * 2);
            c.body.applyImpulse(
              {
                x: outX * 68,
                y: 205 * Math.max(0.65, gravityScaleRatio),
                z: outZ * 68,
              },
              true
            );
            c.dizzy = Math.min(100, c.dizzy + 14);
            c.lastHazardCause = '💨高压蒸汽井';
            c.lastHazardTimer = 5.0;
            c.hitSquash = 0.72;
            emitEvent('steam_blast', { x: cp.x, y: cp.y + 0.3, z: cp.z }, 1.1, {
              targetId: c.id,
              label: '💨 吹飞啦!',
            });
          }
        }
        // Also launch loose props above the silo!
        for (const p of propList) {
          if (p.heldById || p.kind === 'airdrop_crate') continue;
          const pp = p.body.translation();
          if (
            Math.hypot(pp.x - v.x, pp.z - v.z) <= SUBMARINE_VENT_RADIUS + p.radius &&
            pp.y <= this.hullOffsetY + 3.5
          ) {
            const mult = p.kind === 'golden_trophy' ? 0.3 : 1.0;
            p.body.applyImpulse({ x: 0, y: 18 * mult * dt, z: 0 }, true);
          }
        }
        if (v.timer <= 0) {
          v.state = 'idle';
          v.timer = 0;
        }
      }
    }

    // ---------------------------------------------------------------------
    // 3. Seawater Flooding & Deep Sea Immersion Physics
    // ---------------------------------------------------------------------
    for (const c of charList) {
      if (c.action === 'dead') continue;
      // Pause seawater stamina drain, chill buildup & drag while clinging/climbing back onto the sub!
      if (c.grabKind === 'ledge' || c.mantleTimer > 0) {
        continue;
      }
      const cp = c.body.translation();
      const onHull =
        Math.abs(cp.x) <= SUBMARINE_HALF_X + 0.35 && Math.abs(cp.z) <= SUBMARINE_HALF_Z + 0.35;
      const inWater = cp.y < SUBMARINE_WATER_Y + 0.42;

      if (!inWater) {
        if (c.chillRatio > 0) {
          c.chillRatio = Math.max(0, c.chillRatio - dt * 0.65);
        }
        continue;
      }

      if (!this.splashCooldowns.has(c.id) && cp.y > SUBMARINE_WATER_Y - 0.8) {
        this.splashCooldowns.set(c.id, 1.5);
        emitEvent('water_splash', { x: cp.x, y: SUBMARINE_WATER_Y + 0.15, z: cp.z }, 0.95, {
          targetId: c.id,
        });
      }

      const lv = c.body.linvel();
      const depth = clamp(SUBMARINE_WATER_Y + 0.35 - cp.y, 0.05, 2.2);

      // Continuous water stamina drain + water drag slowing horizontal movement!
      const drainRate = onHull ? 22.0 : 38.0;
      if (!infiniteStamina) {
        c.stamina = Math.max(0, c.stamina - drainRate * dt);
        c.staminaRegenDelay = 1.0;
      }
      // Horizontal water drag slows flooded players cleanly (~0.68x effective speed)
      c.body.applyImpulse(
        {
          x: -lv.x * CHAR_MASS * (onHull ? 3.2 : 1.65) * dt,
          y: 0,
          z: -lv.z * CHAR_MASS * (onHull ? 3.2 : 1.65) * dt,
        },
        true
      );

      if (!onHull) {
        // Open ocean outside submarine hull: stay afloat until chill fills so player can swim & grab hull edge even at 0 stamina!
        c.chillRatio = clamp(c.chillRatio + 0.28 * dt, 0, 1);
        if (c.chillRatio < 0.98) {
          const baseBuoy = c.stamina > 1 ? 18.8 : 17.0;
          const buoy =
            (baseBuoy * gravityScaleRatio + depth * 11.5) * CHAR_MASS - lv.y * (CHAR_MASS * 2.6);
          c.body.applyImpulse({ x: 0, y: buoy * dt, z: 0 }, true);
        } else {
          releaseGrab(c);
          c.body.applyImpulse({ x: 0, y: -64 * dt, z: 0 }, true);
          if (cp.y < SUBMARINE_WATER_Y - 1.8 || cp.y < SUBMARINE_ABYSS_Y) {
            onDrown(c);
          }
        }
      } else {
        // Flooded on submarine deck: if deeply submerged AND exhausted in Stage 3, slowly drift/drown!
        if (depth > 1.1) {
          c.chillRatio = clamp(c.chillRatio + 0.2 * dt, 0, 1);
          const buoy = (13.0 * gravityScaleRatio + depth * 6.0) * CHAR_MASS - lv.y * (CHAR_MASS * 2.2);
          c.body.applyImpulse({ x: 0, y: buoy * dt, z: 0 }, true);
          if (c.stamina <= 0.5 && c.chillRatio >= 0.98 && !this.trophyHeistMode) {
            onDrown(c);
          }
        } else {
          c.chillRatio = clamp(c.chillRatio + 0.08 * dt, 0, 0.55);
        }
      }
    }
  }

  checkGrounded(pos: Vec3, standHeight = CHAR_STAND_HEIGHT): { grounded: boolean; groundY: number } {
    const pad = CHAR_TORSO_RADIUS * 0.72;
    const surfY = this.getDeckSurfaceYAt(pos.x, pos.z, pad);
    if (surfY === null) return { grounded: false, groundY: -100 };
    if (pos.y >= surfY + 0.14 && pos.y <= surfY + standHeight + 0.34) {
      return { grounded: true, groundY: surfY };
    }
    return { grounded: false, groundY: -100 };
  }

  /** Supports ledge-grabbing along BOTH the outer submarine hull edges AND the Conning Tower rim! */
  findNearestLedge(pos: Vec3): { point: Vec3; normal: Vec3; dist: number; body: RAPIER.RigidBody } | null {
    if (!this.hullBody) return null;

    const inWaterZone = pos.y < SUBMARINE_WATER_Y + 0.55;
    let best: { point: Vec3; normal: Vec3; dist: number; body: RAPIER.RigidBody } | null = null;

    const outerDeckYAtX = (x: number): number => {
      const ax = Math.abs(x);
      if (ax >= SUBMARINE_BOW_PLATFORM_X) return this.hullOffsetY + SUBMARINE_BOW_PLATFORM_Y;
      if (ax >= SUBMARINE_BOW_PLATFORM_X - 1.05) {
        const t = clamp((ax - (SUBMARINE_BOW_PLATFORM_X - 1.05)) / 1.05, 0, 1);
        return this.hullOffsetY + SUBMARINE_BOW_PLATFORM_Y * t;
      }
      return this.hullOffsetY;
    };

    const checkBoxLedges = (hx: number, hz: number, fixedTopY: number | null, isTower: boolean) => {
      const horizMargin = isTower
        ? LEDGE_GRAB_MARGIN + 0.18
        : inWaterZone
          ? LEDGE_GRAB_MARGIN + 0.55
          : LEDGE_GRAB_MARGIN + 0.2;

      const outside = Math.max(Math.abs(pos.x) - hx, Math.abs(pos.z) - hz);
      if (isTower && outside < -0.05) return;

      const clampedX = clamp(pos.x, -hx, hx);
      const topAtClampedX = fixedTopY ?? outerDeckYAtX(clampedX);
      const topAtEnds = fixedTopY ?? outerDeckYAtX(hx);

      const cands: { point: Vec3; normal: Vec3; topY: number }[] = [
        { point: { x: clampedX, y: topAtClampedX - 0.04, z: hz }, normal: { x: 0, y: 0, z: 1 }, topY: topAtClampedX },
        { point: { x: clampedX, y: topAtClampedX - 0.04, z: -hz }, normal: { x: 0, y: 0, z: -1 }, topY: topAtClampedX },
      ];

      // Exclude ±X ramp passage width on the Conning Tower so players climbing ramps never get sucked into the tower wall!
      const rampClearZ = SUBMARINE_RAMP_HALF_Z + 0.35;
      if (!isTower || Math.abs(pos.z) > rampClearZ) {
        const clampedZ = isTower
          ? pos.z >= 0
            ? clamp(pos.z, rampClearZ, hz)
            : clamp(pos.z, -hz, -rampClearZ)
          : clamp(pos.z, -hz, hz);
        cands.push(
          { point: { x: hx, y: topAtEnds - 0.04, z: clampedZ }, normal: { x: 1, y: 0, z: 0 }, topY: topAtEnds },
          { point: { x: -hx, y: topAtEnds - 0.04, z: clampedZ }, normal: { x: -1, y: 0, z: 0 }, topY: topAtEnds }
        );
      }

      for (const c of cands) {
        if (isTower) {
          if (pos.y < c.topY - 1.15 || pos.y > c.topY + 0.42) continue;
        } else {
          const minBelow = inWaterZone ? 2.45 : 2.1;
          const maxAbove = inWaterZone ? 0.72 : 0.55;
          if (pos.y < c.topY - minBelow || pos.y > c.topY + maxAbove) continue;
          if (outside < -0.45 && pos.y > c.topY + 0.24) continue;
        }
        const d = Math.hypot(pos.x - c.point.x, pos.z - c.point.z);
        if (d <= horizMargin && (!best || d < best.dist)) {
          best = { point: c.point, normal: c.normal, dist: d, body: this.hullBody! };
        }
      }
    };

    // 1. Conning Tower elevated rim ledges (excluding ±X ramp channels & requiring airborne exterior rim height)
    checkBoxLedges(SUBMARINE_TOWER_HALF_X, SUBMARINE_TOWER_HALF_Z, this.hullOffsetY + SUBMARINE_TOWER_HEIGHT, true);
    // 2. Outer submarine hull perimeter ledges (accounting for bow/stern raised wave-guard deck height!)
    checkBoxLedges(SUBMARINE_HALF_X, SUBMARINE_HALF_Z, null, false);

    return best;
  }

  pickSafeAirdropSpot(): Vec3 {
    // In Stage 2+, drop supplies right onto the Conning Tower or near its ramps!
    if (this.diveStage >= 2 && !this.trophyHeistMode) {
      return {
        x: (Math.random() * 2 - 1) * (SUBMARINE_TOWER_HALF_X - 0.7),
        y: 12.0,
        z: (Math.random() * 2 - 1) * (SUBMARINE_TOWER_HALF_Z - 0.7),
      };
    }
    return {
      x: (Math.random() * 2 - 1) * (SUBMARINE_HALF_X - 2.2),
      y: 12.0,
      z: (Math.random() * 2 - 1) * (SUBMARINE_HALF_Z - 1.4),
    };
  }

  /** Helps AI bots dodge warning/erupting steam vents */
  getSteamAvoidanceVector(x: number, z: number): Vec3 {
    let ax = 0;
    let az = 0;
    for (const v of this.vents) {
      if (v.state === 'idle') continue;
      const dx = x - v.x;
      const dz = z - v.z;
      const d = Math.hypot(dx, dz);
      if (d < SUBMARINE_VENT_RADIUS + 1.15 && d > 0.01) {
        ax += (dx / d) * 1.8;
        az += (dz / d) * 1.8;
      }
    }
    return { x: ax, y: 0, z: az };
  }

  getSnapshot(): SubmarineSnapshot {
    return {
      hullOffsetY: round3(this.hullOffsetY),
      waterY: SUBMARINE_WATER_Y,
      diveStage: this.diveStage,
      diveAlarmActive: this.diveStage > 0,
      radarAngle: round3(this.radarAngle),
      periscopeAngle: round3(this.periscopeAngle),
      vents: this.vents.map((v) => ({
        id: v.id,
        x: v.x,
        z: v.z,
        radius: SUBMARINE_VENT_RADIUS,
        state: v.state,
        progress:
          v.state === 'idle'
            ? 0
            : round3(clamp(1 - v.timer / Math.max(0.01, v.duration), 0, 1)),
      })),
    };
  }
}
