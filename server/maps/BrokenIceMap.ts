import RAPIER from '@dimforge/rapier3d-compat';
import {
  CHAR_MASS,
  CHAR_STAND_HEIGHT,
  CHAR_TORSO_RADIUS,
  GROUP_CHAR_BODY,
  GROUP_CHAR_HAND,
  GROUP_PROP,
  GROUP_WORLD,
  ICE_CRACK_WARNING_TIME,
  ICE_FLOE_THICKNESS,
  ICE_FRICTION,
  ICE_SINK_FIRST_TIME,
  ICE_SINK_INTERVAL,
  ICE_SPLIT_TIME,
  ICE_WATER_CHILL_RATE,
  ICE_WATER_FREEZE_ABYSS_Y,
  ICE_WATER_STAMINA_DRAIN,
  ICE_WATER_Y,
  LEDGE_GRAB_MARGIN,
  LEDGE_GRAB_MAX_Y,
  LEDGE_GRAB_MIN_Y,
  makeCollisionGroups,
} from '../../shared/constants.js';
import type {
  CombatEventKind,
  IceFloeSnapshot,
  MapDynamicSnapshot,
  Quat,
  Vec3,
} from '../../shared/protocol.js';
import type { CharacterEntity } from '../PhysicsWorld.js';

interface IceFloe {
  id: string;
  isCenter: boolean;
  isProtectedBase: boolean;
  baseTeamId?: 0 | 1;
  baseX: number;
  baseZ: number;
  hx: number;
  hz: number;
  driftX: number;
  driftZ: number;
  body: RAPIER.RigidBody;
  collider: RAPIER.Collider;
  state: IceFloeSnapshot['state'];
  crack: number;
  sinkOrder: number; // -1 for center, 0..3 for outer floes
  sinkProgress: number;
  pos: Vec3;
  pitch: number;
  roll: number;
  pitchVel: number;
  rollVel: number;
  wavePhase: number;
  warned: boolean;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function quatFromEulerXZ(pitch: number, roll: number): Quat {
  const cx = Math.cos(pitch * 0.5);
  const sx = Math.sin(pitch * 0.5);
  const cz = Math.cos(roll * 0.5);
  const sz = Math.sin(roll * 0.5);
  return {
    x: sx * cz,
    y: -sx * sz,
    z: cx * sz,
    w: cx * cz,
  };
}

export type MapEventEmitter = (
  kind: CombatEventKind,
  pos: Vec3,
  intensity?: number,
  extra?: { attackerId?: string; targetId?: string; label?: string; tx?: number; ty?: number; tz?: number }
) => void;

/**
 * Server-authoritative 《浮冰派对》(Broken Ice) Dynamic Hazard Map:
 * - Pinwheel 5-piece mosaic covering 15m x 15m with ultra-low friction (0.06)
 * - 0..25s: Intact giant ice sheet
 * - 25..28s: Glowing fracture crack warning + trembling
 * - 28s+: Splits into 5 independent bobbing & weight-tilting physics ice floes
 * - Outer 4 floes warn, tilt steeply outward, and sink sequentially until only center floe remains
 * - Falling into icy sea rapidly drains stamina, chills body, freezes stiff & sinks to elimination
 */
export class BrokenIceMap {
  private floes: IceFloe[] = [];
  private elapsed = 0;
  private phase: 'intact' | 'cracking' | 'split' = 'intact';
  private crackProgress = 0;
  private crackEmitted = false;
  private splitEmitted = false;
  private trophyHeistMode = false;
  private waterSplashCooldowns = new Map<string, number>();

  init(world: RAPIER.World, trophyHeistMode = false): void {
    this.dispose(world);
    this.trophyHeistMode = trophyHeistMode;

    const worldGroups = makeCollisionGroups(
      GROUP_WORLD,
      GROUP_CHAR_BODY | GROUP_CHAR_HAND | GROUP_PROP
    );

    // Exact non-overlapping 5-piece tiling of [-10.0, 10.0] x [-10.0, 10.0] (20m x 20m = 400m²):
    // - Survival mode: classic pinwheel mosaic (center 8.2x8.2 + four 14.1x5.9 outer floes)
    // - Trophy Heist mode: symmetric left/right Red(-X) & Blue(+X) base floes stay afloat forever!
    const specs: Array<{
      id: string;
      isCenter: boolean;
      isProtectedBase: boolean;
      baseTeamId?: 0 | 1;
      x: number;
      z: number;
      hx: number;
      hz: number;
      driftX: number;
      driftZ: number;
    }> = trophyHeistMode
      ? [
          { id: 'ice_center', isCenter: true, isProtectedBase: true, x: 0, z: 0, hx: 4.1, hz: 4.1, driftX: 0, driftZ: 0 },
          { id: 'ice_w', isCenter: false, isProtectedBase: true, baseTeamId: 0, x: -7.05, z: 0, hx: 2.95, hz: 4.1, driftX: -0.5, driftZ: 0 },
          { id: 'ice_e', isCenter: false, isProtectedBase: true, baseTeamId: 1, x: 7.05, z: 0, hx: 2.95, hz: 4.1, driftX: 0.5, driftZ: 0 },
          { id: 'ice_n', isCenter: false, isProtectedBase: false, x: 0, z: -7.05, hx: 10.0, hz: 2.95, driftX: 0, driftZ: -1.3 },
          { id: 'ice_s', isCenter: false, isProtectedBase: false, x: 0, z: 7.05, hx: 10.0, hz: 2.95, driftX: 0, driftZ: 1.3 },
        ]
      : [
          { id: 'ice_center', isCenter: true, isProtectedBase: true, x: 0, z: 0, hx: 4.1, hz: 4.1, driftX: 0, driftZ: 0 },
          { id: 'ice_n', isCenter: false, isProtectedBase: false, x: -2.95, z: -7.05, hx: 7.05, hz: 2.95, driftX: -0.3, driftZ: -1.25 },
          { id: 'ice_e', isCenter: false, isProtectedBase: false, x: 7.05, z: -2.95, hx: 2.95, hz: 7.05, driftX: 1.25, driftZ: -0.3 },
          { id: 'ice_s', isCenter: false, isProtectedBase: false, x: 2.95, z: 7.05, hx: 7.05, hz: 2.95, driftX: 0.3, driftZ: 1.25 },
          { id: 'ice_w', isCenter: false, isProtectedBase: false, x: -7.05, z: 2.95, hx: 2.95, hz: 7.05, driftX: -1.25, driftZ: 0.3 },
        ];

    // Shuffle sink order of sinkable outer floes for replay variety!
    const sinkableCount = specs.filter((s) => !s.isProtectedBase).length;
    const outerOrders = Array.from({ length: sinkableCount }, (_, i) => i);
    for (let i = outerOrders.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [outerOrders[i], outerOrders[j]] = [outerOrders[j], outerOrders[i]];
    }
    let outerIdx = 0;

    for (const s of specs) {
      const topCenterY = -ICE_FLOE_THICKNESS * 0.5;
      const bodyDesc = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(
        s.x,
        topCenterY,
        s.z
      );
      const body = world.createRigidBody(bodyDesc);
      const colDesc = RAPIER.ColliderDesc.cuboid(s.hx, ICE_FLOE_THICKNESS * 0.5, s.hz)
        .setFriction(ICE_FRICTION)
        .setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min)
        .setRestitution(0.12)
        .setCollisionGroups(worldGroups);
      const collider = world.createCollider(colDesc, body);

      this.floes.push({
        id: s.id,
        isCenter: s.isCenter,
        isProtectedBase: s.isProtectedBase,
        baseTeamId: s.baseTeamId,
        baseX: s.x,
        baseZ: s.z,
        hx: s.hx,
        hz: s.hz,
        driftX: s.driftX,
        driftZ: s.driftZ,
        body,
        collider,
        state: 'intact',
        crack: 0,
        sinkOrder: s.isProtectedBase ? -1 : outerOrders[outerIdx++],
        sinkProgress: 0,
        pos: { x: s.x, y: topCenterY, z: s.z },
        pitch: 0,
        roll: 0,
        pitchVel: 0,
        rollVel: 0,
        wavePhase: Math.random() * Math.PI * 2,
        warned: false,
      });
    }

    this.elapsed = 0;
    this.phase = 'intact';
    this.crackProgress = 0;
    this.crackEmitted = false;
    this.splitEmitted = false;
    this.waterSplashCooldowns.clear();
  }

  dispose(world: RAPIER.World): void {
    for (const f of this.floes) {
      try {
        world.removeRigidBody(f.body);
      } catch {
        // Ignore already removed
      }
    }
    this.floes = [];
    this.waterSplashCooldowns.clear();
  }

  getElapsed(): number {
    return this.elapsed;
  }

  /** Helper for automated/debug acceleration if needed */
  advanceElapsed(seconds: number): void {
    this.elapsed = Math.max(0, this.elapsed + seconds);
  }

  step(
    dt: number,
    hazardsActive: boolean,
    characters: Iterable<CharacterEntity>,
    emitEvent: MapEventEmitter,
    onFreezeDeath: (c: CharacterEntity) => void,
    releaseGrab: (c: CharacterEntity) => void,
    overtimeActive = false,
    gravityScaleRatio = 1.0,
    infiniteStamina = false
  ): void {
    if (hazardsActive) {
      this.elapsed += dt;
    }

    // Decrement splash cooldowns
    for (const [id, t] of this.waterSplashCooldowns.entries()) {
      if (t <= dt) this.waterSplashCooldowns.delete(id);
      else this.waterSplashCooldowns.set(id, t - dt);
    }

    // 1. Update global phase (intact -> cracking at 25s -> split at 28s)
    if (this.elapsed < ICE_CRACK_WARNING_TIME) {
      this.phase = 'intact';
      this.crackProgress = 0;
    } else if (this.elapsed < ICE_SPLIT_TIME) {
      this.phase = 'cracking';
      this.crackProgress = clamp(
        (this.elapsed - ICE_CRACK_WARNING_TIME) / (ICE_SPLIT_TIME - ICE_CRACK_WARNING_TIME),
        0,
        1
      );
      if (!this.crackEmitted) {
        this.crackEmitted = true;
        emitEvent('ice_crack', { x: 0, y: 1.0, z: 0 }, 1.25, {
          label: '❄️ 冰面开裂预警！',
        });
      }
    } else {
      this.phase = 'split';
      this.crackProgress = 1;
      if (!this.splitEmitted) {
        this.splitEmitted = true;
        emitEvent('ice_split', { x: 0, y: 1.0, z: 0 }, 1.55, {
          label: '💥 巨冰分裂为5块浮冰！',
        });
      }
    }

    const charList = Array.from(characters);
    const splitElapsed = Math.max(0, this.elapsed - ICE_SPLIT_TIME);
    const driftFactor = clamp(splitElapsed / 2.2, 0, 1);
    const smoothDrift = 1 - Math.pow(1 - driftFactor, 3);

    // 2. Update each of the 5 floes
    for (const f of this.floes) {
      let targetX = f.baseX;
      let targetY = -ICE_FLOE_THICKNESS * 0.5;
      let targetZ = f.baseZ;
      let targetPitch = 0;
      let targetRoll = 0;

      if (this.phase === 'intact') {
        f.state = 'intact';
        f.crack = 0;
      } else if (this.phase === 'cracking') {
        f.state = 'cracking';
        f.crack = this.crackProgress;
        // Subtle cracking jitter
        const shake = this.crackProgress * 0.045;
        targetX += Math.sin(this.elapsed * 42 + f.wavePhase) * shake;
        targetZ += Math.cos(this.elapsed * 38 + f.wavePhase) * shake;
      } else {
        f.crack = 1;
        // Drift outer floes apart to open icy channels
        targetX = f.baseX + f.driftX * smoothDrift * 1.15;
        targetZ = f.baseZ + f.driftZ * smoothDrift * 1.15;

        // Gentle ocean bobbing
        const bobAmp = f.isCenter ? 0.06 : 0.09;
        targetY += Math.sin(this.elapsed * 1.9 + f.wavePhase) * bobAmp;

        // Player-weight responsive buoyancy tilt!
        let weightTorqueX = 0;
        let weightTorqueZ = 0;
        let weightSink = 0;
        for (const c of charList) {
          if (c.action === 'dead') continue;
          const cp = c.body.translation();
          const lx = cp.x - f.pos.x;
          const lz = cp.z - f.pos.z;
          if (
            Math.abs(lx) <= f.hx + 0.25 &&
            Math.abs(lz) <= f.hz + 0.25 &&
            cp.y >= f.pos.y + ICE_FLOE_THICKNESS * 0.5 - 0.1 &&
            cp.y <= f.pos.y + ICE_FLOE_THICKNESS * 0.5 + 1.4
          ) {
            weightTorqueX += (lz / Math.max(1.5, f.hz)) * 0.11;
            weightTorqueZ += (-lx / Math.max(1.5, f.hx)) * 0.11;
            weightSink += 0.035;
          }
        }
        targetY -= Math.min(0.16, weightSink);
        targetPitch += clamp(weightTorqueX, -0.18, 0.18) + Math.sin(this.elapsed * 1.3 + f.wavePhase) * 0.03;
        targetRoll += clamp(weightTorqueZ, -0.18, 0.18) + Math.cos(this.elapsed * 1.5 + f.wavePhase) * 0.03;

        // Overtime Frenzy: add gentle swaying tilt to the surviving center main floe (mild in Trophy Heist)!
        if (overtimeActive && f.isCenter) {
          const swayScale = this.trophyHeistMode ? 0.55 : 1.0;
          targetPitch += Math.sin(this.elapsed * 1.75) * 0.14 * swayScale;
          targetRoll += Math.cos(this.elapsed * 1.45) * 0.14 * swayScale;
        }

        // Sequential outer floe warning -> dramatic tilt & sink (protected Red/Blue bases never sink!)
        if (!f.isProtectedBase && f.sinkOrder >= 0) {
          const warnStart = ICE_SINK_FIRST_TIME + f.sinkOrder * ICE_SINK_INTERVAL;
          const sinkStart = warnStart + 2.5;
          const sinkDur = 4.6;

          if (this.elapsed < warnStart) {
            f.state = 'floating';
            f.sinkProgress = 0;
          } else if (this.elapsed < sinkStart) {
            f.state = 'warning';
            const wt = (this.elapsed - warnStart) / 2.5;
            if (!f.warned) {
              f.warned = true;
              emitEvent('ice_sink', { x: f.pos.x, y: 0.8, z: f.pos.z }, 1.15, {
                label: '⚠️ 浮冰即将倾覆下沉！',
              });
            }
            // Rapid warning wobble!
            targetX += Math.sin(this.elapsed * 36) * 0.08 * wt;
            targetZ += Math.cos(this.elapsed * 32) * 0.08 * wt;
            targetY -= wt * 0.16;
            targetPitch += f.driftZ * wt * 0.16;
            targetRoll += -f.driftX * wt * 0.16;
          } else {
            const st = clamp((this.elapsed - sinkStart) / sinkDur, 0, 1);
            f.sinkProgress = st;
            if (st < 1) {
              f.state = 'sinking';
              // Steep outward tilt so players slide dramatically off into the sea!
              const tiltCurve = Math.sin(Math.min(1, st * 1.35) * Math.PI * 0.5);
              targetPitch += f.driftZ * tiltCurve * 0.72;
              targetRoll += -f.driftX * tiltCurve * 0.72;
              targetY -= Math.pow(st, 1.55) * 6.2;
              targetX += f.driftX * st * 0.9;
              targetZ += f.driftZ * st * 0.9;
            } else {
              f.state = 'sunk';
              targetY = -22.0;
            }
          }
        } else {
          f.state = 'floating';
        }
      }

      // Smooth spring integration for pitch & roll
      const springK = f.state === 'sinking' ? 22 : 16;
      const dampK = 5.5;
      f.pitchVel += ((targetPitch - f.pitch) * springK - f.pitchVel * dampK) * dt;
      f.rollVel += ((targetRoll - f.roll) * springK - f.rollVel * dampK) * dt;
      f.pitch += f.pitchVel * dt;
      f.roll += f.rollVel * dt;

      f.pos.x = targetX;
      f.pos.y = targetY;
      f.pos.z = targetZ;

      const rot = quatFromEulerXZ(f.pitch, f.roll);
      f.body.setNextKinematicTranslation(f.pos);
      f.body.setNextKinematicRotation(rot);

      // Push characters sliding down steeply tilting sinking floes!
      if (f.state === 'sinking' && f.sinkProgress < 0.75) {
        for (const c of charList) {
          if (c.action === 'dead' || c.grabKind === 'ledge' || c.mantleTimer > 0) continue;
          const cp = c.body.translation();
          const lx = cp.x - f.pos.x;
          const lz = cp.z - f.pos.z;
          const topY = f.pos.y + ICE_FLOE_THICKNESS * 0.5;
          if (
            Math.abs(lx) <= f.hx + 0.3 &&
            Math.abs(lz) <= f.hz + 0.3 &&
            cp.y >= topY - 0.5 &&
            cp.y <= topY + 1.4
          ) {
            c.body.applyImpulse(
              {
                x: f.driftX * 78 * dt,
                y: 0,
                z: f.driftZ * 78 * dt,
              },
              true
            );
          }
        }
      }
    }

    // 3. Icy Water Freezing & Sinking Elimination Logic
    for (const c of charList) {
      if (c.action === 'dead') continue;
      // Pause icy water stamina drain, chill accumulation & buoyancy drag while clinging/climbing onto a floe!
      if (c.grabKind === 'ledge' || c.mantleTimer > 0) {
        continue;
      }
      const cp = c.body.translation();
      const inWater = cp.y < ICE_WATER_Y + 0.15 && !this.isStandingOnAnyFloe(cp);

      if (inWater) {
        if (!this.waterSplashCooldowns.has(c.id) && cp.y > ICE_WATER_Y - 0.9) {
          this.waterSplashCooldowns.set(c.id, 1.4);
          emitEvent('water_splash', { x: cp.x, y: ICE_WATER_Y + 0.2, z: cp.z }, 1.0, {
            targetId: c.id,
            label: '💦 掉进冰海!',
          });
        }

        // Rapid stamina drain & body chill buildup!
        if (!infiniteStamina) {
          c.stamina = Math.max(0, c.stamina - ICE_WATER_STAMINA_DRAIN * dt);
          c.staminaRegenDelay = 1.0;
        }
        c.chillRatio = clamp(c.chillRatio + ICE_WATER_CHILL_RATE * dt, 0, 1);

        const lv = c.body.linvel();
        if (c.chillRatio < 0.98 && c.frozenTimer <= 0) {
          // Struggling buoyancy in freezing sea (even at 0 stamina, stay afloat until fully frozen so player can grab edge!)
          const depth = clamp(ICE_WATER_Y - cp.y, -0.3, 1.5);
          const baseBuoy = c.stamina > 1 ? 19.2 : 17.2;
          const buoy = (baseBuoy * gravityScaleRatio + depth * 12.0) * CHAR_MASS - lv.y * (CHAR_MASS * 2.8);
          c.body.applyImpulse({ x: -lv.x * CHAR_MASS * 0.45 * dt, y: buoy * dt, z: -lv.z * CHAR_MASS * 0.45 * dt }, true);
        } else {
          // Frozen solid -> stiff ice block sinks rapidly to elimination!
          if (c.frozenTimer <= 0.1) {
            releaseGrab(c);
            c.frozenTimer = 4.0;
            c.action = 'frozen';
            emitEvent('freeze_death', { x: cp.x, y: cp.y + 0.5, z: cp.z }, 1.25, {
              targetId: c.id,
              label: '🥶 冻僵沉海!',
            });
          }
          // Sink steadily beneath the waves!
          c.body.applyImpulse({ x: -lv.x * CHAR_MASS * 0.5 * dt, y: -68 * dt, z: -lv.z * CHAR_MASS * 0.5 * dt }, true);
          if (cp.y < ICE_WATER_FREEZE_ABYSS_Y || (c.chillRatio >= 1 && cp.y < ICE_WATER_Y - 1.65)) {
            onFreezeDeath(c);
          }
        }
      } else if (c.chillRatio > 0) {
        // Warm back up once climbed safely back onto ice!
        c.chillRatio = Math.max(0, c.chillRatio - dt * 0.55);
      }
    }
  }

  private isStandingOnAnyFloe(pos: Vec3): boolean {
    for (const f of this.floes) {
      if (f.state === 'sunk') continue;
      const topY = f.pos.y + ICE_FLOE_THICKNESS * 0.5;
      if (
        Math.abs(pos.x - f.pos.x) <= f.hx + 0.2 &&
        Math.abs(pos.z - f.pos.z) <= f.hz + 0.2 &&
        pos.y >= topY + 0.12 &&
        pos.y <= topY + 1.15
      ) {
        return true;
      }
    }
    return false;
  }

  checkGrounded(pos: Vec3, standHeight = CHAR_STAND_HEIGHT): { grounded: boolean; groundY: number } {
    const pad = CHAR_TORSO_RADIUS * 0.65;
    for (const f of this.floes) {
      if (f.state === 'sunk') continue;
      const lx = pos.x - f.pos.x;
      const lz = pos.z - f.pos.z;
      if (Math.abs(lx) <= f.hx + pad && Math.abs(lz) <= f.hz + pad) {
        // Account for floe pitch & roll height offset at (lx, lz)
        const tiltOffsetY = -lz * Math.sin(f.pitch) + lx * Math.sin(f.roll);
        const surfY = f.pos.y + ICE_FLOE_THICKNESS * 0.5 + tiltOffsetY;
        if (pos.y >= surfY + 0.14 && pos.y <= surfY + standHeight + 0.28) {
          return { grounded: true, groundY: surfY };
        }
      }
    }
    return { grounded: false, groundY: -100 };
  }

  findNearestLedge(pos: Vec3): { point: Vec3; normal: Vec3; dist: number; body: RAPIER.RigidBody } | null {
    if (pos.y < LEDGE_GRAB_MIN_Y - 0.65 || pos.y > LEDGE_GRAB_MAX_Y + 0.25) return null;

    const inWaterZone = pos.y < ICE_WATER_Y + 0.55;
    const horizMargin = inWaterZone ? LEDGE_GRAB_MARGIN + 0.55 : LEDGE_GRAB_MARGIN + 0.22;
    const minBelowEdge = inWaterZone ? 2.35 : 1.9;
    const maxAboveEdge = inWaterZone ? 0.7 : 0.55;

    let best: { point: Vec3; normal: Vec3; dist: number; body: RAPIER.RigidBody } | null = null;

    for (const f of this.floes) {
      if (f.state === 'sunk' || (f.state === 'sinking' && f.sinkProgress > 0.55)) continue;
      const baseTopY = f.pos.y + ICE_FLOE_THICKNESS * 0.5;

      const lx = pos.x - f.pos.x;
      const lz = pos.z - f.pos.z;
      const outsideAmount = Math.max(Math.abs(lx) - f.hx, Math.abs(lz) - f.hz);
      if (outsideAmount < -0.4 && pos.y > baseTopY + 0.24) continue;

      const makeEdge = (x: number, z: number, normal: Vec3): { point: Vec3; normal: Vec3; topY: number } => {
        const clx = x - f.pos.x;
        const clz = z - f.pos.z;
        const tiltOffsetY = -clz * Math.sin(f.pitch) + clx * Math.sin(f.roll);
        const edgeTopY = baseTopY + tiltOffsetY;
        return { point: { x, y: edgeTopY - 0.04, z }, normal, topY: edgeTopY };
      };

      const cands = [
        makeEdge(f.pos.x + f.hx, clamp(pos.z, f.pos.z - f.hz, f.pos.z + f.hz), { x: 1, y: 0, z: 0 }),
        makeEdge(f.pos.x - f.hx, clamp(pos.z, f.pos.z - f.hz, f.pos.z + f.hz), { x: -1, y: 0, z: 0 }),
        makeEdge(clamp(pos.x, f.pos.x - f.hx, f.pos.x + f.hx), f.pos.z + f.hz, { x: 0, y: 0, z: 1 }),
        makeEdge(clamp(pos.x, f.pos.x - f.hx, f.pos.x + f.hx), f.pos.z - f.hz, { x: 0, y: 0, z: -1 }),
      ];

      for (const c of cands) {
        if (pos.y < c.topY - minBelowEdge || pos.y > c.topY + maxAboveEdge) continue;
        const d = Math.hypot(pos.x - c.point.x, pos.z - c.point.z);
        if (d <= horizMargin && (!best || d < best.dist)) {
          best = { point: c.point, normal: c.normal, dist: d, body: f.body };
        }
      }
    }

    return best;
  }

  pickSafeAirdropSpot(): Vec3 {
    const safeFloes = this.floes.filter(
      (f) => f.state === 'intact' || f.state === 'cracking' || f.state === 'floating'
    );
    const chosen =
      safeFloes.length > 0
        ? safeFloes[Math.floor(Math.random() * safeFloes.length)]
        : this.floes[0];
    if (!chosen) return { x: 0, y: 11.5, z: 0 };
    const marginX = Math.max(0.5, chosen.hx - 0.9);
    const marginZ = Math.max(0.5, chosen.hz - 0.9);
    return {
      x: chosen.pos.x + (Math.random() * 2 - 1) * marginX,
      y: 11.5,
      z: chosen.pos.z + (Math.random() * 2 - 1) * marginZ,
    };
  }

  /** Tells AI bots if a world XZ position is unsafe (warning/sinking/water) */
  isPositionDangerous(x: number, z: number): boolean {
    for (const f of this.floes) {
      if (f.state === 'sunk' || f.state === 'sinking' || f.state === 'warning') continue;
      const pad = 0.75;
      if (Math.abs(x - f.pos.x) <= Math.max(0.4, f.hx - pad) && Math.abs(z - f.pos.z) <= Math.max(0.4, f.hz - pad)) {
        return false;
      }
    }
    return true;
  }

  getSafeReturnTarget(): Vec3 {
    const center = this.floes[0];
    return center ? { x: center.pos.x, y: 0, z: center.pos.z } : { x: 0, y: 0, z: 0 };
  }

  /** Live surface center of protected Red (0) / Blue (1) base floe in Trophy Heist */
  getTeamBaseCenter(teamId: 0 | 1): Vec3 | null {
    const floe = this.floes.find((f) => f.baseTeamId === teamId);
    if (!floe) return null;
    return { x: floe.pos.x, y: floe.pos.y + ICE_FLOE_THICKNESS * 0.5, z: floe.pos.z };
  }

  getSnapshot(): NonNullable<MapDynamicSnapshot['brokenIce']> {
    return {
      phase: this.phase,
      crackProgress: round3(this.crackProgress),
      waterY: ICE_WATER_Y,
      floes: this.floes.map((f) => {
        const q = quatFromEulerXZ(f.pitch, f.roll);
        return {
          id: f.id,
          p: [round3(f.pos.x), round3(f.pos.y), round3(f.pos.z)],
          q: [round3(q.x), round3(q.y), round3(q.z), round3(q.w)],
          hx: f.hx,
          hz: f.hz,
          state: f.state,
          crack: round3(f.crack),
          sinkProgress: round3(f.sinkProgress),
        };
      }),
    };
  }
}
