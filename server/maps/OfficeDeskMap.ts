import RAPIER from '@dimforge/rapier3d-compat';
import {
  CHAR_STAND_HEIGHT,
  CHAR_TORSO_RADIUS,
  COFFEE_ACTIVE_DUR,
  COFFEE_FIRST_DELAY,
  COFFEE_RADIUS,
  COFFEE_SCALD_BOUNCE_Y,
  COFFEE_SCALD_DAMAGE,
  COFFEE_SCALD_DIZZY,
  COFFEE_SPAWN_INTERVAL,
  COFFEE_WARNING_DUR,
  DESK_FAN_BLOW_DUR,
  DESK_FAN_IDLE_DUR,
  DESK_FAN_MAX_OSC,
  DESK_FAN_PUSH_FORCE,
  DESK_FAN_WINDUP_DUR,
  GROUP_CHAR_BODY,
  GROUP_CHAR_HAND,
  GROUP_PROP,
  GROUP_WORLD,
  LEDGE_GRAB_MARGIN,
  LEDGE_GRAB_MAX_Y,
  LEDGE_GRAB_MIN_Y,
  OFFICE_DESK_HALF_X,
  OFFICE_DESK_HALF_Z,
  OFFICE_DESK_THICKNESS,
  TOMATO_FIRST_DELAY,
  TOMATO_INTERVAL,
  TOMATO_KNOCKBACK,
  TOMATO_LENGTH,
  TOMATO_RADIUS,
  TOMATO_SPEED,
  TOMATO_WARNING_DUR,
  makeCollisionGroups,
} from '../../shared/constants.js';
import type {
  CoffeePuddleSnapshot,
  DeskFanSnapshot,
  MapDynamicSnapshot,
  Quat,
  TomatoTimerSnapshot,
  Vec3,
} from '../../shared/protocol.js';
import type { CharacterEntity, PropEntity } from '../PhysicsWorld.js';
import type { MapEventEmitter } from './BrokenIceMap.js';

interface CoffeePuddle {
  id: string;
  x: number;
  z: number;
  radius: number;
  age: number;
  state: CoffeePuddleSnapshot['state'];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function quatFromAxisAngle(ax: number, ay: number, az: number, angle: number): Quat {
  const half = angle * 0.5;
  const s = Math.sin(half);
  return { x: ax * s, y: ay * s, z: az * s, w: Math.cos(half) };
}

function quatMultiply(a: Quat, b: Quat): Quat {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  };
}

/**
 * Server-authoritative 《狂暴办公桌》(Office Desk Royale) Dynamic Hazard Map:
 * - Miniature figurine perspective on a giant 16m x 13m wooden office desk (top at y = 0)
 * - Right-side Giant USB Oscillating Fan periodically blows a sweeping strong wind push band
 * - Random Hot Americano Coffee spills scald feet, bounce characters upward & deal HP/dizzy
 * - Periodic rampaging cylindrical desktop Tomato Timer charges across lanes plowing everyone aside
 * - All 4 wooden desk edges support ledge-grabbing & climbing; below lies the Paper Shredder abyss
 */
export class OfficeDeskMap {
  private deskBody: RAPIER.RigidBody | null = null;
  private tomatoBody: RAPIER.RigidBody | null = null;

  private elapsed = 0;

  // Hazard 1: USB Oscillating Fan
  private fanState: DeskFanSnapshot['state'] = 'idle';
  private fanTimer = 3.5; // Starts blowing fairly soon so players feel it right away!
  private fanOscTime = 0;
  private fanOscAngle = 0;
  private fanBladeSpin = 0;
  private fanStrength = 0;

  // Hazard 2: Hot Americano Coffee Spills
  private coffeePuddles: CoffeePuddle[] = [];
  private coffeeSpawnTimer = COFFEE_FIRST_DELAY;
  private coffeeSeq = 1;
  private scaldCooldowns = new Map<string, number>();

  // Hazard 3: Rampaging Cylindrical Tomato Timer
  private tomatoTimer = TOMATO_FIRST_DELAY;
  private tomatoWarning = false;
  private tomatoActive = false;
  private tomatoPos: Vec3 = { x: 0, y: -20, z: 0 };
  private tomatoDirX = -1;
  private tomatoDirZ = 0;
  private tomatoLaneX = 0;
  private tomatoLaneZ = 0;
  private tomatoRollAngle = 0;
  private tomatoHitCooldowns = new Map<string, number>();

  init(world: RAPIER.World): void {
    this.dispose(world);

    const worldGroups = makeCollisionGroups(
      GROUP_WORLD,
      GROUP_CHAR_BODY | GROUP_CHAR_HAND | GROUP_PROP
    );

    // Main giant wooden office desk surface (16m x 13m, top at y = 0)
    const deskDesc = RAPIER.RigidBodyDesc.fixed().setTranslation(0, 0, 0);
    this.deskBody = world.createRigidBody(deskDesc);

    const deskCol = RAPIER.ColliderDesc.cuboid(
      OFFICE_DESK_HALF_X,
      OFFICE_DESK_THICKNESS * 0.5,
      OFFICE_DESK_HALF_Z
    )
      .setTranslation(0, -OFFICE_DESK_THICKNESS * 0.5, 0)
      .setFriction(0.68)
      .setRestitution(0.15)
      .setCollisionGroups(worldGroups);
    world.createCollider(deskCol, this.deskBody);

    // Back-left Giant Ceramic Coffee Mug Bumper & Back-right Giant Pen Holder Bumper (synced with OfficeDeskVisuals!)
    const mugCol = RAPIER.ColliderDesc.cylinder(0.85, 0.78)
      .setTranslation(-OFFICE_DESK_HALF_X + 1.45, 0.85, -OFFICE_DESK_HALF_Z + 1.35)
      .setFriction(0.45)
      .setRestitution(0.4)
      .setCollisionGroups(worldGroups);
    world.createCollider(mugCol, this.deskBody);

    const penCupCol = RAPIER.ColliderDesc.cylinder(0.75, 0.65)
      .setTranslation(OFFICE_DESK_HALF_X - 1.55, 0.75, -OFFICE_DESK_HALF_Z + 1.3)
      .setFriction(0.45)
      .setRestitution(0.4)
      .setCollisionGroups(worldGroups);
    world.createCollider(penCupCol, this.deskBody);

    // Kinematic Cylindrical Tomato Timer body (parked underneath when inactive)
    const tomatoDesc = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -20, 0);
    this.tomatoBody = world.createRigidBody(tomatoDesc);
    const tomatoCol = RAPIER.ColliderDesc.cylinder(TOMATO_LENGTH * 0.5, TOMATO_RADIUS)
      .setFriction(0.35)
      .setRestitution(0.65)
      .setCollisionGroups(worldGroups);
    world.createCollider(tomatoCol, this.tomatoBody);

    this.elapsed = 0;
    this.fanState = 'idle';
    this.fanTimer = 3.2;
    this.fanOscTime = 0;
    this.fanOscAngle = 0;
    this.fanBladeSpin = 0;
    this.fanStrength = 0;

    this.coffeePuddles = [];
    this.coffeeSpawnTimer = COFFEE_FIRST_DELAY;
    this.scaldCooldowns.clear();

    this.tomatoTimer = TOMATO_FIRST_DELAY;
    this.tomatoWarning = false;
    this.tomatoActive = false;
    this.tomatoPos = { x: 0, y: -20, z: 0 };
    this.tomatoRollAngle = 0;
    this.tomatoHitCooldowns.clear();
  }

  dispose(world: RAPIER.World): void {
    if (this.deskBody) {
      try {
        world.removeRigidBody(this.deskBody);
      } catch {
        // Ignore
      }
      this.deskBody = null;
    }
    if (this.tomatoBody) {
      try {
        world.removeRigidBody(this.tomatoBody);
      } catch {
        // Ignore
      }
      this.tomatoBody = null;
    }
    this.coffeePuddles = [];
    this.scaldCooldowns.clear();
    this.tomatoHitCooldowns.clear();
  }

  getDeskBody(): RAPIER.RigidBody | null {
    return this.deskBody;
  }

  /** Returns active coffee puddle containing (x, z), if any (used for Taser water/coffee conduction) */
  isInActiveCoffeePuddle(x: number, z: number, pad = 0.25): { x: number; z: number; radius: number } | null {
    for (const p of this.coffeePuddles) {
      if (p.state !== 'active') continue;
      if (Math.hypot(x - p.x, z - p.z) <= p.radius + pad) {
        return { x: p.x, z: p.z, radius: p.radius };
      }
    }
    return null;
  }

  /** Checks whether a forward ray (e.g. Taser beam) passes over an active coffee puddle */
  findCoffeePuddleAlongRay(
    origin: Vec3,
    dirX: number,
    dirZ: number,
    maxDist: number
  ): { x: number; z: number; radius: number } | null {
    let best: { x: number; z: number; radius: number } | null = null;
    let bestAlong = Infinity;
    for (const p of this.coffeePuddles) {
      if (p.state !== 'active') continue;
      const dx = p.x - origin.x;
      const dz = p.z - origin.z;
      const along = dx * dirX + dz * dirZ;
      if (along < 0.2 || along > maxDist + p.radius) continue;
      const perp = Math.abs(-dx * dirZ + dz * dirX);
      if (perp <= p.radius + 0.35 && along < bestAlong) {
        bestAlong = along;
        best = { x: p.x, z: p.z, radius: p.radius };
      }
    }
    return best;
  }

  step(
    dt: number,
    hazardsActive: boolean,
    characters: Iterable<CharacterEntity>,
    props: Iterable<PropEntity>,
    emitEvent: MapEventEmitter,
    applyHazardHit: (
      target: CharacterEntity,
      damage: number,
      dizzy: number,
      impulse: Vec3,
      kind: 'coffee_scald' | 'tomato_smash',
      label: string,
      breaksGrab: boolean
    ) => void,
    overtimeActive = false,
    onCoffeeThaw?: (target: CharacterEntity) => void
  ): void {
    const charList = Array.from(characters);
    const propList = Array.from(props);

    // Always spin fan gently in lobby preview
    if (!hazardsActive) {
      this.fanBladeSpin += dt * 4.0;
      this.fanOscTime += dt * 0.5;
      this.fanOscAngle = Math.sin(this.fanOscTime) * 0.25;
      this.fanStrength = 0;
      this.fanState = 'idle';
      return;
    }

    this.elapsed += dt;

    // Decrement per-character hazard cooldowns
    for (const [id, t] of this.scaldCooldowns.entries()) {
      if (t <= dt) this.scaldCooldowns.delete(id);
      else this.scaldCooldowns.set(id, t - dt);
    }
    for (const [id, t] of this.tomatoHitCooldowns.entries()) {
      if (t <= dt) this.tomatoHitCooldowns.delete(id);
      else this.tomatoHitCooldowns.set(id, t - dt);
    }

    // ---------------------------------------------------------------------
    // 1. Right-Side Giant USB Oscillating Fan (runs continuously in Overtime Frenzy!)
    // ---------------------------------------------------------------------
    if (overtimeActive && this.fanState !== 'blowing') {
      this.fanState = 'blowing';
      this.fanTimer = DESK_FAN_BLOW_DUR;
    }
    this.fanTimer -= dt;
    if (overtimeActive && this.fanState === 'blowing' && this.fanTimer < 1.0) {
      this.fanTimer = 2.0;
    }
    if (this.fanState === 'idle') {
      this.fanStrength = Math.max(0, this.fanStrength - dt * 2.5);
      this.fanBladeSpin += dt * 3.5;
      this.fanOscTime += dt * 0.45;
      this.fanOscAngle = Math.sin(this.fanOscTime) * DESK_FAN_MAX_OSC * 0.55;
      if (this.fanTimer <= 0) {
        this.fanState = 'windup';
        this.fanTimer = DESK_FAN_WINDUP_DUR;
        emitEvent('fan_gust', { x: OFFICE_DESK_HALF_X - 1.5, y: 1.5, z: 0 }, 0.9, {
          label: '🌀 USB强风扇蓄力！',
        });
      }
    } else if (this.fanState === 'windup') {
      this.fanStrength = clamp(1 - this.fanTimer / DESK_FAN_WINDUP_DUR, 0, 1) * 0.3;
      this.fanBladeSpin += dt * (10 + this.fanStrength * 30);
      this.fanOscTime += dt * 0.9;
      this.fanOscAngle = Math.sin(this.fanOscTime) * DESK_FAN_MAX_OSC;
      if (this.fanTimer <= 0) {
        this.fanState = 'blowing';
        this.fanTimer = DESK_FAN_BLOW_DUR;
        emitEvent('fan_gust', { x: 2.0, y: 1.5, z: 0 }, 1.25, {
          label: '💨 强风来袭！抓稳桌面！',
        });
      }
    } else {
      // blowing!
      this.fanStrength = Math.min(1, this.fanStrength + dt * 3.0);
      this.fanBladeSpin += dt * 34.0;
      this.fanOscTime += dt * 1.45;
      this.fanOscAngle = Math.sin(this.fanOscTime) * DESK_FAN_MAX_OSC;

      const fanOriginX = OFFICE_DESK_HALF_X + 0.8;
      const fanOriginZ = 0;
      const windDirX = -Math.cos(this.fanOscAngle);
      const windDirZ = Math.sin(this.fanOscAngle);

      // Push characters in the sweeping wind cone across the full expanded 21.6m desk!
      for (const c of charList) {
        if (c.action === 'dead') continue;
        const cp = c.body.translation();
        if (cp.y < -1.0 || cp.y > 4.2) continue;
        const rx = cp.x - fanOriginX;
        const rz = cp.z - fanOriginZ;
        const along = rx * windDirX + rz * windDirZ;
        if (along < 0.5 || along > 23.8) continue;
        const perp = Math.abs(-rx * windDirZ + rz * windDirX);
        const coneHalfWidth = 2.1 + along * 0.35;
        if (perp <= coneHalfWidth) {
          const distFalloff = clamp(1.2 - along / 27.5, 0.48, 1.12);
          const grabResist = c.grabKind === 'ledge' ? 0.35 : c.action === 'roll' ? 0.55 : 1.0;
          const iceMult = c.frozenTimer > 0 ? 1.55 : 1.0;
          const force = DESK_FAN_PUSH_FORCE * this.fanStrength * distFalloff * grabResist * iceMult;
          c.body.applyImpulse(
            {
              x: windDirX * force * dt,
              y: 8.0 * this.fanStrength * dt,
              z: windDirZ * force * dt,
            },
            true
          );
        }
      }

      // Also blow dynamic loose props, weapons & airborne projectiles across the desk!
      for (const p of propList) {
        if (p.heldById || p.kind === 'airdrop_crate') continue;
        const pp = p.body.translation();
        if (pp.y < -0.5 || pp.y > 7.5) continue;
        const rx = pp.x - fanOriginX;
        const rz = pp.z - fanOriginZ;
        const along = rx * windDirX + rz * windDirZ;
        if (along < 0.5 || along > 24.5) continue;
        const perp = Math.abs(-rx * windDirZ + rz * windDirX);
        if (perp <= 2.25 + along * 0.36) {
          const isTrophy = p.kind === 'golden_trophy' || p.kind === 'slacker_pouch';
          const trophyResist =
            p.kind === 'golden_trophy' ? 0.22 : p.kind === 'slacker_pouch' ? 0.5 : 1.0;
          const isAirborneProj =
            !isTrophy && (pp.y > 0.55 || p.thrownTimer > 0 || p.isSpectatorProp);
          // Strong aerodynamic deflection on flying bombs, bananas, salted fish & thrown weapons!
          const windMag = isAirborneProj ? 16.5 : 8.5;
          const upLift = isAirborneProj ? 1.8 : 0.6;
          p.body.applyImpulse(
            {
              x: windDirX * windMag * this.fanStrength * trophyResist * dt,
              y: upLift * this.fanStrength * trophyResist * dt,
              z: windDirZ * windMag * this.fanStrength * trophyResist * dt,
            },
            true
          );
        }
      }

      if (this.fanTimer <= 0) {
        this.fanState = 'idle';
        this.fanTimer = DESK_FAN_IDLE_DUR;
      }
    }

    // ---------------------------------------------------------------------
    // 2. Random Hot Americano Coffee Spills
    // ---------------------------------------------------------------------
    this.coffeeSpawnTimer -= dt;
    if (this.coffeeSpawnTimer <= 0 && this.coffeePuddles.length < 3) {
      this.coffeeSpawnTimer = COFFEE_SPAWN_INTERVAL;
      const cx = (Math.random() * 2 - 1) * (OFFICE_DESK_HALF_X - 2.3);
      const cz = (Math.random() * 2 - 1) * (OFFICE_DESK_HALF_Z - 1.9);
      this.coffeePuddles.push({
        id: `coffee_${this.coffeeSeq++}`,
        x: round3(cx),
        z: round3(cz),
        radius: COFFEE_RADIUS,
        age: 0,
        state: 'warning',
      });
    }

    const totalCoffeeLife = COFFEE_WARNING_DUR + COFFEE_ACTIVE_DUR + 1.0;
    for (let i = this.coffeePuddles.length - 1; i >= 0; i--) {
      const p = this.coffeePuddles[i];
      p.age += dt;
      if (p.age < COFFEE_WARNING_DUR) {
        p.state = 'warning';
      } else if (p.age < COFFEE_WARNING_DUR + COFFEE_ACTIVE_DUR) {
        p.state = 'active';
        // Check characters stepping into hot coffee!
        for (const c of charList) {
          if (c.action === 'dead' || this.scaldCooldowns.has(c.id)) continue;
          const cp = c.body.translation();
          if (cp.y > 0.98 || cp.y < -0.2) continue;
          const dx = cp.x - p.x;
          const dz = cp.z - p.z;
          const dist = Math.hypot(dx, dz);
          if (dist < p.radius + 0.15) {
            if (c.frozenTimer > 0 && onCoffeeThaw) {
              // Hot coffee instantly thaws frozen ice-cube characters with scald immunity!
              this.scaldCooldowns.set(c.id, 1.25);
              onCoffeeThaw(c);
              continue;
            }
            this.scaldCooldowns.set(c.id, 0.7);
            const nx = dist > 0.05 ? dx / dist : Math.cos(Math.random() * Math.PI * 2);
            const nz = dist > 0.05 ? dz / dist : Math.sin(Math.random() * Math.PI * 2);
            applyHazardHit(
              c,
              COFFEE_SCALD_DAMAGE,
              COFFEE_SCALD_DIZZY,
              { x: nx * 58, y: COFFEE_SCALD_BOUNCE_Y, z: nz * 58 },
              'coffee_scald',
              '☕ 好烫！烫脚！',
              false
            );
          }
        }
      } else if (p.age < totalCoffeeLife) {
        p.state = 'fading';
      } else {
        this.coffeePuddles.splice(i, 1);
      }
    }

    // ---------------------------------------------------------------------
    // 3. Periodic Rampaging Cylindrical Desktop Tomato Timer
    // ---------------------------------------------------------------------
    if (!this.tomatoWarning && !this.tomatoActive) {
      this.tomatoTimer -= dt;
      if (this.tomatoTimer <= 0) {
        this.tomatoWarning = true;
        this.tomatoTimer = TOMATO_WARNING_DUR;
        // Alternate horizontal (X-crossing) or vertical (Z-crossing) rampage!
        const horizontal = Math.random() < 0.65;
        if (horizontal) {
          const fromRight = Math.random() < 0.5;
          this.tomatoDirX = fromRight ? -1 : 1;
          this.tomatoDirZ = 0;
          this.tomatoLaneZ = round3((Math.random() * 2 - 1) * (OFFICE_DESK_HALF_Z - 2.0));
          this.tomatoLaneX = 0;
          this.tomatoPos = {
            x: fromRight ? OFFICE_DESK_HALF_X + 0.9 : -OFFICE_DESK_HALF_X - 0.9,
            y: TOMATO_RADIUS,
            z: this.tomatoLaneZ,
          };
        } else {
          const fromBack = Math.random() < 0.5;
          this.tomatoDirX = 0;
          this.tomatoDirZ = fromBack ? 1 : -1;
          this.tomatoLaneX = round3((Math.random() * 2 - 1) * (OFFICE_DESK_HALF_X - 2.4));
          this.tomatoLaneZ = 0;
          this.tomatoPos = {
            x: this.tomatoLaneX,
            y: TOMATO_RADIUS,
            z: fromBack ? -OFFICE_DESK_HALF_Z - 0.9 : OFFICE_DESK_HALF_Z + 0.9,
          };
        }
        emitEvent('tomato_alarm', { ...this.tomatoPos, y: 1.4 }, 1.15, {
          label: '🍅 叮铃铃! 番茄钟暴走预警!',
        });
      }
    } else if (this.tomatoWarning) {
      this.tomatoTimer -= dt;
      // Keep collider parked during warning so nobody clips before charge
      this.tomatoBody?.setNextKinematicTranslation({ x: 0, y: -20, z: 0 });
      if (this.tomatoTimer <= 0) {
        this.tomatoWarning = false;
        this.tomatoActive = true;
        this.tomatoRollAngle = 0;
      }
    } else if (this.tomatoActive) {
      this.tomatoPos.x += this.tomatoDirX * TOMATO_SPEED * dt;
      this.tomatoPos.z += this.tomatoDirZ * TOMATO_SPEED * dt;
      this.tomatoRollAngle += (TOMATO_SPEED / TOMATO_RADIUS) * dt;

      const rot = this.computeTomatoRotation();
      this.tomatoBody?.setNextKinematicTranslation(this.tomatoPos);
      this.tomatoBody?.setNextKinematicRotation(rot);

      // Plow characters in the cylinder's path!
      for (const c of charList) {
        if (c.action === 'dead' || this.tomatoHitCooldowns.has(c.id)) continue;
        const cp = c.body.translation();
        if (cp.y > TOMATO_RADIUS * 2 + 0.65 || cp.y < -0.3) continue;

        const rx = cp.x - this.tomatoPos.x;
        const rz = cp.z - this.tomatoPos.z;
        // Distance along travel axis vs along cylinder length axis
        const along = Math.abs(rx * this.tomatoDirX + rz * this.tomatoDirZ);
        const sideAxisX = -this.tomatoDirZ;
        const sideAxisZ = this.tomatoDirX;
        const lateralSigned = rx * sideAxisX + rz * sideAxisZ;
        const lateral = Math.abs(lateralSigned);

        if (along < TOMATO_RADIUS + CHAR_TORSO_RADIUS + 0.18 && lateral < TOMATO_LENGTH * 0.5 + CHAR_TORSO_RADIUS) {
          this.tomatoHitCooldowns.set(c.id, 0.55);
          const sideSign = lateralSigned >= 0 ? 1 : -1;
          const ix = this.tomatoDirX * TOMATO_KNOCKBACK * 0.72 + sideAxisX * sideSign * TOMATO_KNOCKBACK * 0.62;
          const iz = this.tomatoDirZ * TOMATO_KNOCKBACK * 0.72 + sideAxisZ * sideSign * TOMATO_KNOCKBACK * 0.62;
          applyHazardHit(
            c,
            14,
            56,
            { x: ix, y: 66, z: iz },
            'tomato_smash',
            '🍅 番茄钟碾压!',
            true
          );
        }
      }

      // Bat loose props too!
      for (const p of propList) {
        if (p.heldById || p.kind === 'airdrop_crate') continue;
        const pp = p.body.translation();
        const dist = Math.hypot(pp.x - this.tomatoPos.x, pp.z - this.tomatoPos.z);
        if (dist < TOMATO_LENGTH * 0.5 + p.radius + 0.3 && pp.y < 1.8) {
          p.body.applyImpulse(
            { x: this.tomatoDirX * 4.5, y: 2.2, z: this.tomatoDirZ * 4.5 },
            true
          );
        }
      }

      // Finish crossing once past opposite edge
      const done =
        Math.abs(this.tomatoPos.x) > OFFICE_DESK_HALF_X + 2.4 ||
        Math.abs(this.tomatoPos.z) > OFFICE_DESK_HALF_Z + 2.4;
      if (done) {
        this.tomatoActive = false;
        this.tomatoTimer = TOMATO_INTERVAL;
        this.tomatoPos = { x: 0, y: -20, z: 0 };
        this.tomatoBody?.setNextKinematicTranslation(this.tomatoPos);
      }
    }
  }

  private computeTomatoRotation(): Quat {
    // Cylinder local Y is its long axis.
    // If moving along X (dirX = ±1), cylinder long axis lies along Z -> rotate X by 90° then roll around Z!
    if (Math.abs(this.tomatoDirX) > 0.5) {
      const alignZ = quatFromAxisAngle(1, 0, 0, Math.PI * 0.5);
      const roll = quatFromAxisAngle(0, 0, 1, -this.tomatoDirX * this.tomatoRollAngle);
      return quatMultiply(roll, alignZ);
    }
    // Moving along Z (dirZ = ±1), cylinder long axis lies along X -> rotate Z by 90° then roll around X!
    const alignX = quatFromAxisAngle(0, 0, 1, Math.PI * 0.5);
    const roll = quatFromAxisAngle(1, 0, 0, this.tomatoDirZ * this.tomatoRollAngle);
    return quatMultiply(roll, alignX);
  }

  checkGrounded(pos: Vec3, standHeight = CHAR_STAND_HEIGHT): { grounded: boolean; groundY: number } {
    const pad = CHAR_TORSO_RADIUS * 0.72;
    if (
      Math.abs(pos.x) <= OFFICE_DESK_HALF_X + pad &&
      Math.abs(pos.z) <= OFFICE_DESK_HALF_Z + pad &&
      pos.y >= 0.18 &&
      pos.y <= standHeight + 0.26
    ) {
      return { grounded: true, groundY: 0 };
    }
    return { grounded: false, groundY: -100 };
  }

  findNearestLedge(pos: Vec3): { point: Vec3; normal: Vec3; dist: number; body: RAPIER.RigidBody } | null {
    if (!this.deskBody) return null;
    if (pos.y < LEDGE_GRAB_MIN_Y || pos.y > LEDGE_GRAB_MAX_Y) return null;

    const HX = OFFICE_DESK_HALF_X;
    const HZ = OFFICE_DESK_HALF_Z;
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
    return { ...best, body: this.deskBody };
  }

  pickSafeAirdropSpot(): Vec3 {
    return {
      x: (Math.random() * 2 - 1) * (OFFICE_DESK_HALF_X - 2.2),
      y: 11.5,
      z: (Math.random() * 2 - 1) * (OFFICE_DESK_HALF_Z - 1.8),
    };
  }

  /** Helps AI bots avoid hot coffee puddles & oncoming tomato timer */
  getAvoidanceVector(x: number, z: number): Vec3 {
    let ax = 0;
    let az = 0;
    for (const p of this.coffeePuddles) {
      if (p.state === 'fading') continue;
      const dx = x - p.x;
      const dz = z - p.z;
      const d = Math.hypot(dx, dz);
      if (d < p.radius + 1.0 && d > 0.01) {
        ax += (dx / d) * 1.4;
        az += (dz / d) * 1.4;
      }
    }
    if (this.tomatoWarning || this.tomatoActive) {
      const rx = x - this.tomatoPos.x;
      const rz = z - this.tomatoPos.z;
      const sideAxisX = -this.tomatoDirZ;
      const sideAxisZ = this.tomatoDirX;
      const lateral = rx * sideAxisX + rz * sideAxisZ;
      if (Math.abs(lateral) < TOMATO_LENGTH * 0.5 + 1.2) {
        const sign = lateral >= 0 ? 1 : -1;
        ax += sideAxisX * sign * 2.0;
        az += sideAxisZ * sign * 2.0;
      }
    }
    return { x: ax, y: 0, z: az };
  }

  getSnapshot(): NonNullable<MapDynamicSnapshot['officeDesk']> {
    const q = this.computeTomatoRotation();
    return {
      fan: {
        state: this.fanState,
        oscAngle: round3(this.fanOscAngle),
        bladeSpin: round3(this.fanBladeSpin % (Math.PI * 2)),
        strength: round3(this.fanStrength),
      },
      coffeePuddles: this.coffeePuddles.map((p) => {
        const prog =
          p.state === 'warning'
            ? clamp(p.age / COFFEE_WARNING_DUR, 0, 1)
            : p.state === 'active'
              ? clamp((p.age - COFFEE_WARNING_DUR) / COFFEE_ACTIVE_DUR, 0, 1)
              : clamp((p.age - COFFEE_WARNING_DUR - COFFEE_ACTIVE_DUR) / 1.0, 0, 1);
        return {
          id: p.id,
          x: p.x,
          z: p.z,
          radius: p.radius,
          state: p.state,
          progress: round3(prog),
        };
      }),
      tomato: {
        active: this.tomatoActive,
        warning: this.tomatoWarning,
        p: [round3(this.tomatoPos.x), round3(this.tomatoPos.y), round3(this.tomatoPos.z)],
        q: [round3(q.x), round3(q.y), round3(q.z), round3(q.w)],
        dirX: this.tomatoDirX,
        dirZ: this.tomatoDirZ,
        laneX: this.tomatoLaneX,
        laneZ: this.tomatoLaneZ,
        radius: TOMATO_RADIUS,
        length: TOMATO_LENGTH,
      },
    };
  }
}
