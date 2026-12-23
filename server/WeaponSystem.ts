import RAPIER from '@dimforge/rapier3d-compat';
import {
  AIRDROP_DESCENT_SPEED,
  AIRDROP_FIRST_DELAY,
  AIRDROP_INTERVAL,
  ALL_WEAPON_KINDS,
  AMERICANO_HEAL_HP,
  BANANA_LIFETIME,
  BOBA_TEA_HEAL_HP,
  BOMB_PARTY_AIRDROP_INTERVAL,
  BOMB_WEAPON_FUSE,
  CHAR_TORSO_RADIUS,
  DEFLECT_MIN_BOMB_FUSE,
  FREEZE_GUN_DURATION,
  GROUP_CHAR_BODY,
  GROUP_CHAR_HAND,
  GROUP_PROP,
  GROUP_WORLD,
  HULK_BUFF_DURATION,
  HULK_IMPULSE_MULT,
  MAX_ACTIVE_WEAPONS,
  MAX_HP,
  MAX_STAMINA,
  OVERTIME_AIRDROP_INTERVAL,
  PLUNGER_ATTACH_DURATION,
  TASER_DURATION,
  WEAPON_SPECS,
  isTrophyPropKind,
  makeCollisionGroups,
} from '../shared/constants.js';
import type { CombatEventKind, PropKind, Quat, Vec3, WeaponKind } from '../shared/protocol.js';
import type { CharacterEntity, PropEntity } from './PhysicsWorld.js';
import type { MapEventEmitter } from './maps/BrokenIceMap.js';

export function isWeaponKind(kind: PropKind): kind is WeaponKind {
  return kind in WEAPON_SPECS;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function forwardFromYaw(yaw: number): Vec3 {
  return { x: Math.sin(yaw), y: 0, z: Math.cos(yaw) };
}

function leftFromYaw(yaw: number): Vec3 {
  return { x: Math.cos(yaw), y: 0, z: -Math.sin(yaw) };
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

function rotateVecByQuat(v: Vec3, q: Quat): Vec3 {
  const tx = 2 * (q.y * v.z - q.z * v.y);
  const ty = 2 * (q.z * v.x - q.x * v.z);
  const tz = 2 * (q.x * v.y - q.y * v.x);
  return {
    x: v.x + q.w * tx + (q.y * tz - q.z * ty),
    y: v.y + q.w * ty + (q.z * tx - q.x * tz),
    z: v.z + q.w * tz + (q.x * ty - q.y * tx),
  };
}

export interface WeaponHostBridge {
  world: RAPIER.World;
  props: Map<string, PropEntity>;
  characters: Map<string, CharacterEntity>;
  createWeaponProp: (kind: PropKind, pos: Vec3, opts?: {
    isTemporary?: boolean;
    ownerId?: string | null;
    lifetime?: number;
    fuseDuration?: number;
    linvel?: Vec3;
    angvel?: Vec3;
    balloonActive?: boolean;
    ammo?: number;
    maxAmmo?: number;
  }) => PropEntity;
  removeProp: (id: string) => void;
  pickSafeAirdropSpot: () => Vec3;
  emitEvent: MapEventEmitter;
  releaseGrab: (c: CharacterEntity) => void;
  applyHit: (
    attacker: CharacterEntity | null,
    target: CharacterEntity,
    hit: {
      damage: number;
      dizzy: number;
      impulse: Vec3;
      kind: CombatEventKind;
      label?: string;
      tx?: number;
      ty?: number;
      tz?: number;
      forceDropWeapon?: boolean;
      breaksGrab?: boolean;
      suppressEvent?: boolean;
    },
    isSpectator?: boolean
  ) => void;
  triggerKO: (target: CharacterEntity, attacker: CharacterEntity | null) => void;
  setCharacterFrozen: (target: CharacterEntity, duration: number, attacker: CharacterEntity | null) => void;
  setCharacterTased: (target: CharacterEntity, duration: number, attacker: CharacterEntity | null) => void;
  tryRollEvade: (target: CharacterEntity, attacker: CharacterEntity | null) => boolean;
  triggerWetElectricConduction: (
    shooter: CharacterEntity,
    primaryTarget: CharacterEntity | null,
    muzzle: Vec3,
    dirX: number,
    dirZ: number,
    range: number
  ) => { hitPuddlePos?: Vec3 };
  strikeShockBall?: (
    attacker: CharacterEntity,
    prop: PropEntity,
    style: 'weapon',
    dirX: number,
    dirZ: number
  ) => void;
}

/**
 * Phase 3 Balloon Airdrop Crates & 9 Wacky Weapons Arsenal:
 * - Periodic Balloon Airdrop Supply Crates descending gently onto safe terrain
 * - 9 unique physics weapons with real weight, 1H/2H holding poses, melee/ranged/consumable/trap use,
 *   charge-throwing, and plunger suction-cup physics joint dragging!
 */
export class WeaponSystem {
  private airdropTimer = AIRDROP_FIRST_DELAY;
  private shuffleBag: WeaponKind[] = [];
  private overtimeActive = false;
  private bombPartyActive = false;

  reset(): void {
    this.airdropTimer = AIRDROP_FIRST_DELAY;
    this.shuffleBag = [];
    this.overtimeActive = false;
    this.bombPartyActive = false;
  }

  setBombPartyMode(enabled: boolean): void {
    this.bombPartyActive = enabled;
    if (enabled) {
      this.airdropTimer = Math.min(this.airdropTimer, 1.8);
    }
  }

  private drawNextWeaponKind(): WeaponKind {
    // During 【💣 炸弹人狂欢】 mutator, heavily spawn timed round bombs + occasional salted fish!
    if (this.bombPartyActive) {
      return Math.random() < 0.8 ? 'bomb' : 'salted_fish';
    }
    // During 60s Overtime Frenzy, heavily bias toward chaotic Bombs & Salted Fish!
    if (this.overtimeActive && Math.random() < 0.72) {
      return Math.random() < 0.5 ? 'bomb' : 'salted_fish';
    }
    if (this.shuffleBag.length === 0) {
      // Lower weight for freeze_gun (1 copy vs 2 copies for every other weapon)
      this.shuffleBag = [];
      for (const k of ALL_WEAPON_KINDS) {
        this.shuffleBag.push(k);
        if (k !== 'freeze_gun') {
          this.shuffleBag.push(k);
        }
      }
      for (let i = this.shuffleBag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.shuffleBag[i], this.shuffleBag[j]] = [this.shuffleBag[j], this.shuffleBag[i]];
      }
    }
    return this.shuffleBag.pop()!;
  }

  spawnAirdropCrate(host: WeaponHostBridge, forcedPos?: Vec3): PropEntity {
    const spot = forcedPos ?? host.pickSafeAirdropSpot();
    const crate = host.createWeaponProp('airdrop_crate', spot, {
      isTemporary: true,
      lifetime: 26,
      balloonActive: true,
      linvel: { x: 0, y: -AIRDROP_DESCENT_SPEED, z: 0 },
    });
    crate.body.setGravityScale(0.08, true);
    crate.body.setLinearDamping(2.0);
    crate.body.setAngularDamping(4.0);
    host.emitEvent('airdrop_spawn', { x: spot.x, y: 3.5, z: spot.z }, 0.85, {
      label: '🎈 空投补给箱来啦!',
    });
    return crate;
  }

  spawnWeaponDirect(host: WeaponHostBridge, kind: WeaponKind, pos: Vec3): PropEntity {
    const spec = WEAPON_SPECS[kind];
    return host.createWeaponProp(kind, pos, {
      isTemporary: true,
      lifetime: kind === 'banana' ? 45 : 48,
      fuseDuration: 0, // Bomb lights fuse when picked up or thrown!
      ammo: spec.maxAmmo,
      maxAmmo: spec.maxAmmo,
    });
  }

  popAirdropCrate(host: WeaponHostBridge, crate: PropEntity): void {
    if (crate.triggered) return;
    crate.triggered = true;
    const cp = crate.body.translation();
    host.emitEvent('airdrop_open', { x: cp.x, y: cp.y + 0.5, z: cp.z }, 1.1, {
      label: '🎁 补给箱打开!',
    });

    // Release 2 wacky weapons popping out in cute little arcs (3 in Bomb Party mutator!)
    const count = this.bombPartyActive ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const kind = this.drawNextWeaponKind();
      const angle = Math.random() * Math.PI * 2 + (i * Math.PI * 2) / count;
      const w = this.spawnWeaponDirect(host, kind, {
        x: cp.x + Math.cos(angle) * 0.35,
        y: Math.max(0.75, cp.y + 0.35),
        z: cp.z + Math.sin(angle) * 0.35,
      });
      w.body.setLinvel(
        {
          x: Math.cos(angle) * 2.6,
          y: 4.8 + Math.random() * 1.4,
          z: Math.sin(angle) * 2.6,
        },
        true
      );
      w.body.setAngvel(
        { x: (Math.random() - 0.5) * 6, y: (Math.random() - 0.5) * 6, z: (Math.random() - 0.5) * 6 },
        true
      );
    }

    host.removeProp(crate.id);
  }

  step(host: WeaponHostBridge, dt: number, airdropsActive: boolean, overtimeActive = false): void {
    if (overtimeActive && !this.overtimeActive) {
      // Immediately accelerate the next airdrop when entering Overtime Frenzy!
      this.airdropTimer = Math.min(this.airdropTimer, 0.8);
    }
    this.overtimeActive = overtimeActive;

    // 1. Periodic Balloon Airdrops during fighting
    if (airdropsActive) {
      this.airdropTimer -= dt;
      if (this.airdropTimer <= 0) {
        this.airdropTimer = this.bombPartyActive
          ? Math.min(BOMB_PARTY_AIRDROP_INTERVAL, overtimeActive ? OVERTIME_AIRDROP_INTERVAL : BOMB_PARTY_AIRDROP_INTERVAL)
          : overtimeActive
            ? OVERTIME_AIRDROP_INTERVAL
            : AIRDROP_INTERVAL;
        let activeWeaponCount = 0;
        let activeCrateCount = 0;
        for (const p of host.props.values()) {
          if (isWeaponKind(p.kind)) activeWeaponCount++;
          if (p.kind === 'airdrop_crate') activeCrateCount++;
        }
        const maxWeapons = this.bombPartyActive
          ? MAX_ACTIVE_WEAPONS + 4
          : overtimeActive
            ? MAX_ACTIVE_WEAPONS + 2
            : MAX_ACTIVE_WEAPONS;
        const maxCrates = this.bombPartyActive || overtimeActive ? 3 : 2;
        if (activeWeaponCount < maxWeapons && activeCrateCount < maxCrates) {
          this.spawnAirdropCrate(host);
        }
      }
    }

    // 2. Update Balloon Airdrop Crates descent & touchdown auto-pop
    for (const prop of Array.from(host.props.values())) {
      if (prop.kind !== 'airdrop_crate' || prop.triggered) continue;
      const pp = prop.body.translation();
      const lv = prop.body.linvel();

      if (prop.balloonActive) {
        // Gentle buoyant sway under helium balloon at steady descent speed
        const swayX = Math.sin(prop.age * 2.2) * 0.45;
        const swayZ = Math.cos(prop.age * 1.8) * 0.45;
        const targetVy = pp.y > 0.65 ? -AIRDROP_DESCENT_SPEED : Math.max(-AIRDROP_DESCENT_SPEED, lv.y);
        prop.body.setLinvel(
          {
            x: swayX,
            y: targetVy,
            z: swayZ,
          },
          true
        );
      }

      // Pop open shortly after landing on the deck/floe!
      if (pp.y <= 0.72 && Math.abs(lv.y) < 1.2) {
        prop.balloonActive = false;
        prop.fuseTimer += dt;
        if (prop.fuseTimer >= 0.25) {
          this.popAirdropCrate(host, prop);
        }
      }
    }

    // 3. Update Plunger suction-cup attachments & dragging physics!
    for (const prop of Array.from(host.props.values())) {
      if (prop.kind !== 'plunger' || !prop.attachedToId) continue;
      const victim = host.characters.get(prop.attachedToId);
      prop.attachTimer = Math.max(0, prop.attachTimer - dt);

      if (!victim || victim.action === 'dead' || prop.attachTimer <= 0) {
        this.detachPlunger(host, prop, true);
        continue;
      }

      // Position plunger visually & physically stuck onto victim's face (+Z) or butt (-Z)!
      const vp = victim.body.translation();
      const vq = victim.body.rotation();
      const isFace = prop.attachPart === 'face';
      const localAnchor: Vec3 = isFace ? { x: 0, y: 0.48, z: 0.44 } : { x: 0, y: -0.1, z: -0.44 };
      const worldOff = rotateVecByQuat(localAnchor, vq);
      const targetPos: Vec3 = {
        x: vp.x + worldOff.x,
        y: vp.y + worldOff.y,
        z: vp.z + worldOff.z,
      };

      const pp = prop.body.translation();
      const plv = prop.body.linvel();
      // Keep plunger suctioned solidly onto the victim
      prop.body.setTranslation(targetPos, true);
      prop.body.setLinvel(victim.body.linvel(), true);
      const orientQ = isFace
        ? quatMultiply(vq, quatFromAxisAngle(1, 0, 0, Math.PI * 0.5))
        : quatMultiply(vq, quatFromAxisAngle(1, 0, 0, -Math.PI * 0.5));
      prop.body.setRotation(orientQ, true);

      // If a holder is gripping the wooden handle -> drag victim physically with real towing pull!
      if (prop.heldById) {
        const holder = host.characters.get(prop.heldById);
        if (!holder || holder.action === 'dead' || holder.action === 'ko' || holder.action === 'tased' || holder.action === 'frozen') {
          if (holder) {
            holder.heldWeaponId = null;
            holder.plungerVictimId = null;
            if (holder.plungerJoint) {
              try {
                host.world.removeImpulseJoint(holder.plungerJoint, true);
              } catch {
                // ignore
              }
              holder.plungerJoint = null;
            }
          }
          prop.heldById = null;
        } else {
          const hp = holder.body.translation();
          const dist = Math.hypot(vp.x - hp.x, vp.y - hp.y, vp.z - hp.z);
          if (dist > 3.6) {
            // Overstretched -> pop off!
            this.detachPlunger(host, prop, true);
          } else {
            // Single smooth grounded horizontal tow (NO stacked Rapier spring joint, NO upward sky-lift!)
            const fwd = forwardFromYaw(holder.yaw);
            const desiredX = hp.x + fwd.x * 1.15;
            const desiredZ = hp.z + fwd.z * 1.15;
            const vlv = victim.body.linvel();
            const hulkMult = holder.hulkTimer > 0 ? 1.25 : 1.0;
            const pullX = clamp(((desiredX - vp.x) * 165 - vlv.x * 22) * hulkMult, -220, 220);
            const pullZ = clamp(((desiredZ - vp.z) * 165 - vlv.z * 22) * hulkMult, -220, 220);
            victim.body.applyImpulse(
              {
                x: pullX * dt,
                y: 0,
                z: pullZ * dt,
              },
              true
            );
            // Clamp towed victim velocity to prevent any spring-like runaway launch
            const afterV = victim.body.linvel();
            const afterH = Math.hypot(afterV.x, afterV.z);
            if (afterH > 6.4 || afterV.y > 2.8) {
              const s = afterH > 6.4 ? 6.4 / afterH : 1;
              victim.body.setLinvel(
                { x: afterV.x * s, y: Math.min(afterV.y, 2.8), z: afterV.z * s },
                true
              );
            }
            // Light equal-and-opposite pull resistance on holder
            holder.body.applyImpulse(
              {
                x: clamp((vp.x - desiredX) * 18, -32, 32) * dt,
                y: 0,
                z: clamp((vp.z - desiredZ) * 18, -32, 32) * dt,
              },
              true
            );
            void pp;
            void plv;
          }
        }
      }
    }

    // 4. Update all held weapons' physical poses (synced to hands + swing arc!)
    for (const c of host.characters.values()) {
      if (!c.heldWeaponId) continue;
      const weapon = host.props.get(c.heldWeaponId);
      if (!weapon || weapon.heldById !== c.id) {
        c.heldWeaponId = null;
        continue;
      }
      // Attached plunger pose is driven by victim above
      if (weapon.kind === 'plunger' && weapon.attachedToId) {
        continue;
      }

      const cp = c.body.translation();
      const fwd = forwardFromYaw(c.yaw);
      const left = leftFromYaw(c.yaw);
      const spec = isWeaponKind(weapon.kind) ? WEAPON_SPECS[weapon.kind] : null;
      const twoHanded = Boolean(spec?.twoHanded);

      let targetPos: Vec3;
      let swingPitch = 0;
      let swingYaw = 0;

      if (c.action === 'lift') {
        // Overhead throw charge pose!
        targetPos = {
          x: cp.x + fwd.x * 0.2,
          y: cp.y + 1.18,
          z: cp.z + fwd.z * 0.2,
        };
        swingPitch = -0.55 - c.throwCharge * 0.45;
      } else if (c.action === 'weapon_swing') {
        const t = c.actionDuration > 0 ? clamp(1 - c.actionTimer / c.actionDuration, 0, 1) : 1;
        // Dramatic windup -> smash arc!
        const arc = Math.sin(t * Math.PI);
        if (weapon.kind === 'plunger') {
          // Forward jab thrust!
          targetPos = {
            x: cp.x + fwd.x * (0.62 + arc * 0.65) - left.x * 0.22,
            y: cp.y + 0.16,
            z: cp.z + fwd.z * (0.62 + arc * 0.65) - left.z * 0.22,
          };
          swingPitch = Math.PI * 0.45;
        } else {
          // Sweeping horizontal/overhead slam arc!
          const sideSweep = (0.5 - t) * 1.1;
          targetPos = {
            x: cp.x + fwd.x * (0.55 + arc * 0.48) + left.x * (twoHanded ? sideSweep * 0.55 : -0.25 + sideSweep * 0.7),
            y: cp.y + 0.28 + Math.sin((1 - t) * Math.PI) * 0.38,
            z: cp.z + fwd.z * (0.55 + arc * 0.48) + left.z * (twoHanded ? sideSweep * 0.55 : -0.25 + sideSweep * 0.7),
          };
          swingPitch = 0.25 + arc * 1.15;
          swingYaw = sideSweep * 0.9;
        }
      } else if (twoHanded) {
        // Two-handed carry across chest
        targetPos = {
          x: cp.x + fwd.x * 0.58,
          y: cp.y + 0.12,
          z: cp.z + fwd.z * 0.58,
        };
      } else {
        // One-handed carry in right hand
        targetPos = {
          x: cp.x + fwd.x * 0.48 - left.x * 0.36,
          y: cp.y + 0.14,
          z: cp.z + fwd.z * 0.48 - left.z * 0.36,
        };
      }

      weapon.body.setTranslation(targetPos, true);
      weapon.body.setLinvel(c.body.linvel(), true);
      weapon.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      const qYaw = quatFromAxisAngle(0, 1, 0, c.yaw + swingYaw);
      const qPitch = quatFromAxisAngle(1, 0, 0, swingPitch);
      weapon.body.setRotation(quatMultiply(qYaw, qPitch), true);
    }
  }

  equipWeapon(host: WeaponHostBridge, c: CharacterEntity, prop: PropEntity): boolean {
    if (!isWeaponKind(prop.kind)) return false;
    if (prop.heldById && prop.heldById !== c.id) return false;
    if (c.heldWeaponId) return false;

    c.heldWeaponId = prop.id;
    prop.heldById = c.id;
    prop.thrownById = null;
    prop.thrownTimer = 0;
    prop.ownerId = c.id;

    // Disable body-vs-char collision while neatly held so weapon never glitches holder's physics
    const numCols = prop.body.numColliders();
    for (let i = 0; i < numCols; i++) {
      prop.body.collider(i).setCollisionGroups(makeCollisionGroups(GROUP_PROP, GROUP_WORLD));
    }
    prop.body.setGravityScale(0, true);

    // Hot-potato 3s Bomb lights fuse immediately upon pickup if not already ticking!
    if (prop.kind === 'bomb' && prop.fuseDuration <= 0) {
      prop.fuseDuration = BOMB_WEAPON_FUSE;
      prop.fuseTimer = BOMB_WEAPON_FUSE;
      prop.lifetime = BOMB_WEAPON_FUSE + 1.5;
      prop.age = 0;
    }

    // If grabbing the handle of a plunger ALREADY stuck to someone -> link tow joint immediately!
    if (prop.kind === 'plunger' && prop.attachedToId) {
      const victim = host.characters.get(prop.attachedToId);
      if (victim && victim.id !== c.id && victim.action !== 'dead') {
        this.linkPlungerTowJoint(host, c, victim);
      }
    }

    const spec = WEAPON_SPECS[prop.kind];
    host.emitEvent('weapon_pickup', prop.body.translation(), 0.65, {
      attackerId: c.id,
      label: `${spec.emoji} ${spec.name}`,
    });
    return true;
  }

  dropWeapon(
    host: WeaponHostBridge,
    c: CharacterEntity,
    tossVel?: Vec3,
    customPos?: Vec3
  ): PropEntity | null {
    if (!c.heldWeaponId) return null;
    const prop = host.props.get(c.heldWeaponId);
    c.heldWeaponId = null;
    c.plungerVictimId = null;
    if (c.plungerJoint) {
      try {
        host.world.removeImpulseJoint(c.plungerJoint, true);
      } catch {
        // ignore
      }
      c.plungerJoint = null;
    }

    if (!prop) return null;
    prop.heldById = null;

    // Position safely outside character torso/head collider BEFORE re-enabling collisions
    // to completely prevent overlap-penetration explosion!
    const fwd = forwardFromYaw(c.yaw);
    const cp = c.body.translation();
    const safeDist = CHAR_TORSO_RADIUS + Math.max(0.42, prop.radius) + 0.3;
    const dropPos: Vec3 = customPos ?? {
      x: cp.x + fwd.x * safeDist,
      y: cp.y + 0.36,
      z: cp.z + fwd.z * safeDist,
    };
    prop.body.setTranslation(dropPos, true);
    prop.body.setAngvel({ x: 0, y: 0, z: 0 }, true);

    // Restore full physical world+character+prop collisions & gravity
    const groups = makeCollisionGroups(
      GROUP_PROP,
      GROUP_WORLD | GROUP_CHAR_BODY | GROUP_CHAR_HAND | GROUP_PROP
    );
    const numCols = prop.body.numColliders();
    for (let i = 0; i < numCols; i++) {
      prop.body.collider(i).setCollisionGroups(groups);
    }
    prop.body.setGravityScale(1, true);

    if (tossVel) {
      prop.body.setLinvel(tossVel, true);
    } else {
      prop.body.setLinvel({ x: fwd.x * 2.0, y: 1.5, z: fwd.z * 2.0 }, true);
    }
    return prop;
  }

  throwEquippedWeapon(host: WeaponHostBridge, c: CharacterEntity, charge: number): void {
    if (!c.heldWeaponId) return;
    const prop = host.props.get(c.heldWeaponId);
    if (!prop || !isWeaponKind(prop.kind)) return;

    // If holding an attached plunger, detach first so we can fling it
    if (prop.kind === 'plunger' && prop.attachedToId) {
      this.detachPlunger(host, prop, false);
    }

    const spec = WEAPON_SPECS[prop.kind];
    const fwd = forwardFromYaw(c.yaw);
    const cp = c.body.translation();
    const hulkMult = c.hulkTimer > 0 ? 1.2 : 1.0;
    const speed = (9.5 + charge * 7.5) * spec.throwImpulseMult * hulkMult;
    const up = (3.0 + charge * 3.0) * spec.throwImpulseMult;
    const safeDist = CHAR_TORSO_RADIUS + Math.max(0.45, prop.radius) + 0.34;
    const spawnPos: Vec3 = {
      x: cp.x + fwd.x * safeDist,
      y: cp.y + 0.72,
      z: cp.z + fwd.z * safeDist,
    };

    const dropped = this.dropWeapon(
      host,
      c,
      {
        x: fwd.x * speed,
        y: up,
        z: fwd.z * speed,
      },
      spawnPos
    );
    if (!dropped) return;

    dropped.body.setAngvel({ x: fwd.z * 10, y: 5, z: -fwd.x * 10 }, true);
    dropped.thrownById = c.id;
    dropped.ownerId = c.id;
    dropped.thrownTimer = 2.6;
    dropped.triggered = false;

    if (dropped.kind === 'banana') {
      dropped.age = 0;
      dropped.lifetime = BANANA_LIFETIME;
    } else if (dropped.kind === 'bomb' && dropped.fuseDuration <= 0) {
      dropped.fuseDuration = BOMB_WEAPON_FUSE;
      dropped.fuseTimer = BOMB_WEAPON_FUSE;
      dropped.lifetime = BOMB_WEAPON_FUSE + 1.5;
      dropped.age = 0;
    }

    // Slight throw recoil
    c.body.applyImpulse({ x: -fwd.x * 22, y: 4, z: -fwd.z * 22 }, true);
    host.emitEvent('throw', dropped.body.translation(), 0.9, {
      attackerId: c.id,
      label: charge > 0.65 ? `${spec.emoji} 重掷!` : `${spec.emoji} 丢!`,
    });
  }

  /** Called when player taps PUNCH while holding a weapon */
  triggerWeaponUse(host: WeaponHostBridge, c: CharacterEntity): boolean {
    if (!c.heldWeaponId || c.punchCooldown > 0) return false;
    const prop = host.props.get(c.heldWeaponId);
    if (!prop || !isWeaponKind(prop.kind)) return false;

    const spec = WEAPON_SPECS[prop.kind];

    // 1. Consumable: Iced Americano Espresso Can!
    if (prop.kind === 'americano') {
      c.heldWeaponId = null;
      prop.heldById = null;
      host.removeProp(prop.id);

      c.stamina = MAX_STAMINA;
      c.exhaustTimer = 0;
      c.staminaRegenDelay = 0;
      c.hp = Math.min(MAX_HP, c.hp + AMERICANO_HEAL_HP);
      c.hulkTimer = HULK_BUFF_DURATION;
      c.hitSquash = 0.75;
      c.punchCooldown = spec.cooldown;

      host.emitEvent('americano_drink', c.body.translation(), 1.25, {
        attackerId: c.id,
        targetId: c.id,
        label: `☕ 冰美式大力士! +${AMERICANO_HEAL_HP}HP`,
      });
      return true;
    }

    // 1b. Consumable: Slacker Boba Tea (摸鱼珍珠奶茶)! +75 HP, clears non-KO dizzy & chill!
    if (prop.kind === 'boba_tea') {
      c.heldWeaponId = null;
      prop.heldById = null;
      host.removeProp(prop.id);

      c.hp = Math.min(MAX_HP, c.hp + BOBA_TEA_HEAL_HP);
      if (c.action !== 'ko') {
        c.dizzy = 0;
      }
      c.chillRatio = 0;
      c.hitSquash = 0.72;
      c.punchCooldown = spec.cooldown;

      host.emitEvent('boba_drink', c.body.translation(), 1.15, {
        attackerId: c.id,
        targetId: c.id,
        label: `🧋 续命奶茶! +${BOBA_TEA_HEAL_HP}HP`,
      });
      return true;
    }

    // 2. Trap: Banana Peel -> drop/toss right onto the floor!
    if (prop.kind === 'banana') {
      const fwd = forwardFromYaw(c.yaw);
      const dropped = this.dropWeapon(host, c, { x: fwd.x * 5.8, y: 2.6, z: fwd.z * 5.8 });
      if (dropped) {
        dropped.age = 0;
        dropped.lifetime = BANANA_LIFETIME;
        dropped.ownerId = c.id;
        dropped.thrownById = c.id;
        dropped.triggered = false;
      }
      c.punchCooldown = spec.cooldown;
      host.emitEvent('throw', c.body.translation(), 0.65, {
        attackerId: c.id,
        label: '🍌 放香蕉皮!',
      });
      return true;
    }

    // 3. Hot-Potato 3s Timed Bomb -> quick toss!
    if (prop.kind === 'bomb') {
      this.throwEquippedWeapon(host, c, 0.38);
      c.punchCooldown = spec.cooldown;
      return true;
    }

    // 4. Ranged Control: Taser & Freeze Gun!
    if (prop.kind === 'taser' || prop.kind === 'freeze_gun') {
      c.punchCooldown = spec.cooldown;
      c.action = 'weapon_swing';
      c.actionDuration = 0.22;
      c.actionTimer = 0.22;
      c.actionHitApplied = true; // Ranged executes immediately on pull!
      this.fireRangedWeapon(host, c, prop, prop.kind);
      return true;
    }

    // 5. Melee Weapons (Keyboard, Frying Pan, Plunger, Salted Fish)
    // If plunger is already attached to a victim, tapping punch gives a grounded horizontal tug!
    if (prop.kind === 'plunger' && prop.attachedToId) {
      const victim = host.characters.get(prop.attachedToId);
      if (victim) {
        const fwd = forwardFromYaw(c.yaw);
        const hulkMult = c.hulkTimer > 0 ? HULK_IMPULSE_MULT : 1.0;
        victim.body.applyImpulse({ x: fwd.x * 78 * hulkMult, y: 18, z: fwd.z * 78 * hulkMult }, true);
        const vv = victim.body.linvel();
        const vh = Math.hypot(vv.x, vv.z);
        if (vh > 6.8 || vv.y > 3.2) {
          const s = vh > 6.8 ? 6.8 / vh : 1;
          victim.body.setLinvel({ x: vv.x * s, y: Math.min(vv.y, 3.2), z: vv.z * s }, true);
        }
        host.emitEvent('plunger_stick', victim.body.translation(), 0.9, {
          attackerId: c.id,
          targetId: victim.id,
          label: '🪠 猛拽!',
        });
      }
      c.punchCooldown = 0.35;
      return true;
    }

    const swingDur = prop.kind === 'keyboard' ? 0.34 : prop.kind === 'salted_fish' ? 0.2 : 0.26;
    c.action = 'weapon_swing';
    c.actionDuration = swingDur;
    c.actionTimer = swingDur;
    c.punchCooldown = spec.cooldown;
    c.actionHitApplied = false;

    // Physical weight forward swing momentum!
    const fwd = forwardFromYaw(c.yaw);
    const lunge = prop.kind === 'keyboard' ? 38 : prop.kind === 'plunger' ? 30 : 24;
    c.body.applyImpulse({ x: fwd.x * lunge, y: 0, z: fwd.z * lunge }, true);
    return true;
  }

  /** Called during active frames of `weapon_swing` for melee weapons */
  performMeleeWeaponHit(host: WeaponHostBridge, c: CharacterEntity): boolean {
    if (!c.heldWeaponId) return false;
    const prop = host.props.get(c.heldWeaponId);
    if (!prop || !isWeaponKind(prop.kind)) return false;

    const spec = WEAPON_SPECS[prop.kind];
    if (spec.category !== 'melee') return false;

    const ap = c.body.translation();
    const fwd = forwardFromYaw(c.yaw);
    const hulkMult = c.hulkTimer > 0 ? HULK_IMPULSE_MULT : 1.0;
    let hitAny = false;

    // Also allow smashing airdrop crates open early & Baseball Home-Run Deflect!
    const canDeflect =
      prop.kind === 'frying_pan' || prop.kind === 'keyboard' || prop.kind === 'salted_fish';
    for (const otherProp of Array.from(host.props.values())) {
      if (otherProp.id === prop.id || otherProp.heldById || otherProp.attachedToId) continue;
      if (otherProp.kind === 'airdrop_crate' && !otherProp.triggered) {
        const op = otherProp.body.translation();
        if (Math.hypot(op.x - ap.x, op.y - ap.y, op.z - ap.z) < spec.range + 0.8) {
          this.popAirdropCrate(host, otherProp);
          hitAny = true;
        }
        continue;
      }
      if (otherProp.kind === 'shock_ball' && host.strikeShockBall) {
        const op = otherProp.body.translation();
        const dx = op.x - ap.x;
        const dy = op.y - ap.y;
        const dz = op.z - ap.z;
        const dist3D = Math.hypot(dx, dy, dz);
        if (dist3D <= spec.range + otherProp.radius + 0.55) {
          const distXZ = Math.max(0.01, Math.hypot(dx, dz));
          const dot = (dx / distXZ) * fwd.x + (dz / distXZ) * fwd.z;
          if (distXZ <= 0.8 || dot >= -0.05) {
            host.strikeShockBall(c, otherProp, 'weapon', fwd.x, fwd.z);
            hitAny = true;
          }
        }
        continue;
      }
      if (canDeflect && !isTrophyPropKind(otherProp.kind)) {
        const op = otherProp.body.translation();
        const olv = otherProp.body.linvel();
        const oSpeed = Math.hypot(olv.x, olv.y, olv.z);
        const isBomb = otherProp.kind === 'bomb';
        const isIncoming =
          isBomb || otherProp.thrownTimer > 0 || otherProp.isSpectatorProp || oSpeed > 3.0;
        if (!isIncoming) continue;

        const dx = op.x - ap.x;
        const dy = op.y - ap.y;
        const dz = op.z - ap.z;
        const distXZ = Math.hypot(dx, dz);
        const dist3D = Math.hypot(dx, dy, dz);
        if (dist3D > spec.range + otherProp.radius + 0.85) continue;

        const dirX = distXZ > 0.01 ? dx / distXZ : fwd.x;
        const dirZ = distXZ > 0.01 ? dz / distXZ : fwd.z;
        const dot = dirX * fwd.x + dirZ * fwd.z;
        if (distXZ > 0.72 && dot < -0.05) continue;

        // Home-Run Deflect along batter's facing direction!
        const deflectSpeed = (prop.kind === 'salted_fish' ? 17.5 : 16.5) * Math.min(1.25, hulkMult);
        const deflectUp = isBomb ? 5.2 : 4.2;
        otherProp.body.setLinvel(
          { x: fwd.x * deflectSpeed, y: deflectUp, z: fwd.z * deflectSpeed },
          true
        );
        otherProp.body.setAngvel({ x: fwd.z * 14, y: 10, z: -fwd.x * 14 }, true);
        otherProp.thrownById = c.id;
        otherProp.ownerId = c.id;
        otherProp.isSpectatorProp = false;
        otherProp.thrownTimer = 2.8;
        otherProp.triggered = false;
        otherProp.landingDuration = 0;

        if (isBomb) {
          if (otherProp.fuseDuration <= 0) {
            otherProp.fuseDuration = BOMB_WEAPON_FUSE;
            otherProp.fuseTimer = BOMB_WEAPON_FUSE;
          } else if (otherProp.fuseTimer < DEFLECT_MIN_BOMB_FUSE) {
            otherProp.fuseTimer = DEFLECT_MIN_BOMB_FUSE;
          }
          otherProp.lifetime = Math.max(otherProp.lifetime, otherProp.age + otherProp.fuseTimer + 1.0);
        }

        host.emitEvent('deflect', op, 1.55, {
          attackerId: c.id,
          tx: op.x + fwd.x * 2.0,
          ty: op.y + 0.6,
          tz: op.z + fwd.z * 2.0,
          label: '⚾ 本垒打回击!',
        });
        hitAny = true;
      }
    }

    for (const target of host.characters.values()) {
      if (target.id === c.id || target.action === 'dead') continue;
      const tp = target.body.translation();
      const dx = tp.x - ap.x;
      const dy = tp.y - ap.y;
      const dz = tp.z - ap.z;
      const distXZ = Math.hypot(dx, dz);
      const dist3D = Math.hypot(dx, dy, dz);
      if (dist3D > spec.range + CHAR_TORSO_RADIUS) continue;

      const dirX = distXZ > 0.01 ? dx / distXZ : fwd.x;
      const dirZ = distXZ > 0.01 ? dz / distXZ : fwd.z;
      const dot = dirX * fwd.x + dirZ * fwd.z;
      if (distXZ > 0.55 && dot < 0.12) continue;

      // True Roll Invincibility Frame check -> Perfect Dodge!
      if (host.tryRollEvade(target, c)) {
        continue;
      }

      hitAny = true;

      if (prop.kind === 'plunger') {
        this.attachPlungerToTarget(host, prop, c, target);
        break; // Plunger sticks to one target!
      } else if (prop.kind === 'keyboard') {
        host.applyHit(c, target, {
          damage: spec.damage,
          dizzy: spec.dizzy,
          impulse: {
            x: dirX * spec.impulse * hulkMult,
            y: spec.upImpulse * Math.min(1.5, hulkMult),
            z: dirZ * spec.impulse * hulkMult,
          },
          kind: 'keyboard_smash',
          label: '⌨️ 咔哒暴击!',
          breaksGrab: true,
        });
      } else if (prop.kind === 'frying_pan') {
        // High crit rate (72%) -> One-Pan KO ("一锅拍晕")!
        const isCrit = Math.random() < 0.72;
        const dizzyAmt = isCrit ? 105 : spec.dizzy;
        host.applyHit(c, target, {
          damage: isCrit ? spec.damage + 4 : spec.damage,
          dizzy: dizzyAmt,
          impulse: {
            x: dirX * spec.impulse * (isCrit ? 1.25 : 1.0) * hulkMult,
            y: spec.upImpulse * (isCrit ? 1.3 : 1.0),
            z: dirZ * spec.impulse * (isCrit ? 1.25 : 1.0) * hulkMult,
          },
          kind: 'pan_clang',
          label: isCrit ? '🍳 当! BONK!' : '🍳 当!',
          breaksGrab: true,
        });
      } else if (prop.kind === 'salted_fish') {
        host.applyHit(c, target, {
          damage: spec.damage,
          dizzy: spec.dizzy,
          impulse: {
            x: dirX * spec.impulse * hulkMult,
            y: spec.upImpulse * Math.min(1.45, hulkMult),
            z: dirZ * spec.impulse * hulkMult,
          },
          kind: 'fish_slap',
          label: '🐟 咸鱼弹飞!',
          breaksGrab: true,
        });
      }
    }

    if (hitAny && prop.kind !== 'plunger') {
      prop.ammo = Math.max(0, prop.ammo - 1);
      if (prop.ammo <= 0) {
        c.heldWeaponId = null;
        prop.heldById = null;
        host.removeProp(prop.id);
      }
    }

    return hitAny;
  }

  private fireRangedWeapon(
    host: WeaponHostBridge,
    shooter: CharacterEntity,
    prop: PropEntity,
    kind: 'taser' | 'freeze_gun'
  ): void {
    const spec = WEAPON_SPECS[kind];
    const sp = shooter.body.translation();
    const fwd = forwardFromYaw(shooter.yaw);
    const muzzle: Vec3 = {
      x: sp.x + fwd.x * 0.75,
      y: sp.y + 0.25,
      z: sp.z + fwd.z * 0.75,
    };

    // Find closest enemy within forward cone along the beam!
    let bestTarget: CharacterEntity | null = null;
    let bestScore = Infinity;

    for (const target of host.characters.values()) {
      if (target.id === shooter.id || target.action === 'dead') continue;
      const tp = target.body.translation();
      const dx = tp.x - sp.x;
      const dy = tp.y - sp.y;
      const dz = tp.z - sp.z;
      const dist = Math.hypot(dx, dz);
      if (dist > spec.range || Math.abs(dy) > 2.6) continue;

      const along = dx * fwd.x + dz * fwd.z;
      if (along < 0.2) continue;
      const perp = Math.abs(-dx * fwd.z + dz * fwd.x);
      // Narrowed (~40%) skill-based ranged aim cone for Freeze Gun & Taser balance
      const maxPerp = 0.50 + along * 0.085;
      if (perp > maxPerp) continue;

      const score = dist + perp * 2.5;
      if (score < bestScore) {
        bestScore = score;
        bestTarget = target;
      }
    }

    const endPos: Vec3 = bestTarget
      ? {
          x: bestTarget.body.translation().x,
          y: bestTarget.body.translation().y + 0.25,
          z: bestTarget.body.translation().z,
        }
      : {
          x: muzzle.x + fwd.x * spec.range * 0.75,
          y: muzzle.y,
          z: muzzle.z + fwd.z * spec.range * 0.75,
        };

    // Recoil on shooter
    shooter.body.applyImpulse({ x: -fwd.x * 16, y: 2, z: -fwd.z * 16 }, true);

    // Check if target cleanly roll-dodged the ranged beam during their 0.20s i-frame window!
    const evadedByRoll = Boolean(bestTarget && host.tryRollEvade(bestTarget, shooter));
    const effectiveTarget = evadedByRoll ? null : bestTarget;

    if (kind === 'taser') {
      const conduction = host.triggerWetElectricConduction(
        shooter,
        effectiveTarget,
        muzzle,
        fwd.x,
        fwd.z,
        spec.range
      );
      const beamEnd = !effectiveTarget && conduction.hitPuddlePos ? conduction.hitPuddlePos : endPos;

      host.emitEvent('taser_zap', muzzle, 1.15, {
        attackerId: shooter.id,
        targetId: effectiveTarget?.id,
        tx: beamEnd.x,
        ty: beamEnd.y,
        tz: beamEnd.z,
        label: effectiveTarget ? '⚡ 电麻了!' : undefined,
      });

      if (effectiveTarget) {
        // Force drop weapon & break ledge/character grab + twitching paralysis!
        this.dropWeapon(host, effectiveTarget);
        host.releaseGrab(effectiveTarget);
        host.setCharacterTased(effectiveTarget, TASER_DURATION, shooter);
        host.applyHit(shooter, effectiveTarget, {
          damage: spec.damage,
          dizzy: spec.dizzy,
          impulse: { x: fwd.x * spec.impulse, y: spec.upImpulse, z: fwd.z * spec.impulse },
          kind: 'taser_zap',
          tx: beamEnd.x,
          ty: beamEnd.y,
          tz: beamEnd.z,
          breaksGrab: true,
          forceDropWeapon: true,
          suppressEvent: true,
        });
      }
    } else {
      // Freeze Gun! Respect target's post-unfreeze 2.5s freeze immunity
      const isImmune = Boolean(effectiveTarget && effectiveTarget.freezeImmuneTimer > 0);
      host.emitEvent('freeze_hit', muzzle, 1.1, {
        attackerId: shooter.id,
        targetId: effectiveTarget?.id,
        tx: endPos.x,
        ty: endPos.y,
        tz: endPos.z,
        label: !effectiveTarget
          ? undefined
          : isImmune
            ? '🛡️ 冰冻免疫!'
            : '🧊 冻住 1.7s! 狂点左键破冰!',
      });

      if (effectiveTarget) {
        if (!isImmune) {
          host.releaseGrab(effectiveTarget);
          host.setCharacterFrozen(effectiveTarget, FREEZE_GUN_DURATION, shooter);
        }
        host.applyHit(shooter, effectiveTarget, {
          damage: spec.damage,
          dizzy: isImmune ? 0 : spec.dizzy,
          impulse: { x: fwd.x * spec.impulse, y: spec.upImpulse, z: fwd.z * spec.impulse },
          kind: 'freeze_hit',
          tx: endPos.x,
          ty: endPos.y,
          tz: endPos.z,
          breaksGrab: !isImmune,
          suppressEvent: true,
        });
      }
    }

    prop.ammo = Math.max(0, prop.ammo - 1);
    if (prop.ammo <= 0) {
      shooter.heldWeaponId = null;
      prop.heldById = null;
      host.removeProp(prop.id);
    }
  }

  attachPlungerToTarget(
    host: WeaponHostBridge,
    prop: PropEntity,
    attacker: CharacterEntity | null,
    target: CharacterEntity
  ): void {
    // Detach if previously attached elsewhere
    if (prop.attachedToId) {
      this.detachPlunger(host, prop, false);
    }

    const ap = attacker ? attacker.body.translation() : prop.body.translation();
    const tp = target.body.translation();
    const tFwd = forwardFromYaw(target.yaw);
    const toAtkX = ap.x - tp.x;
    const toAtkZ = ap.z - tp.z;
    const dot = toAtkX * tFwd.x + toAtkZ * tFwd.z;
    const part: 'face' | 'butt' = dot >= 0 ? 'face' : 'butt';

    prop.attachedToId = target.id;
    prop.attachPart = part;
    prop.attachTimer = PLUNGER_ATTACH_DURATION;
    prop.thrownTimer = 0;

    // Disable plunger collider against chars while suctioned so it doesn't jitter-explode
    const numCols = prop.body.numColliders();
    for (let i = 0; i < numCols; i++) {
      prop.body.collider(i).setCollisionGroups(makeCollisionGroups(GROUP_PROP, GROUP_WORLD));
    }
    prop.body.setGravityScale(0, true);

    if (attacker && prop.heldById === attacker.id) {
      this.linkPlungerTowJoint(host, attacker, target);
    }

    target.hurtTimer = 0.5;
    target.hitSquash = 0.7;
    if (attacker) {
      target.lastHitById = attacker.id;
      target.lastHitCause = '🪠马桶搋子';
      target.lastHitTimer = 6.5;
    }

    host.emitEvent('plunger_stick', { x: tp.x, y: tp.y + 0.5, z: tp.z }, 1.15, {
      attackerId: attacker?.id,
      targetId: target.id,
      label: part === 'face' ? '🪠 吸住大脸！拖走！' : '🪠 吸住屁股！拖走！',
    });
  }

  private linkPlungerTowJoint(
    host: WeaponHostBridge,
    holder: CharacterEntity,
    victim: CharacterEntity
  ): void {
    // Clean up any legacy Rapier spring joint; dragging is driven solely by the smooth grounded
    // horizontal tow controller in step() so there is zero spring-joint + impulse resonance!
    if (holder.plungerJoint) {
      try {
        host.world.removeImpulseJoint(holder.plungerJoint, true);
      } catch {
        // ignore
      }
      holder.plungerJoint = null;
    }
    holder.plungerVictimId = victim.id;
  }

  detachPlunger(host: WeaponHostBridge, prop: PropEntity, emitPop: boolean): void {
    if (!prop.attachedToId) return;
    const prevVictim = host.characters.get(prop.attachedToId);
    prop.attachedToId = null;
    prop.attachPart = undefined;
    prop.attachTimer = 0;

    if (prop.heldById) {
      const holder = host.characters.get(prop.heldById);
      if (holder) {
        holder.plungerVictimId = null;
        if (holder.plungerJoint) {
          try {
            host.world.removeImpulseJoint(holder.plungerJoint, true);
          } catch {
            // ignore
          }
          holder.plungerJoint = null;
        }
      }
    } else {
      // Restore gravity & collisions for loose plunger
      const groups = makeCollisionGroups(
        GROUP_PROP,
        GROUP_WORLD | GROUP_CHAR_BODY | GROUP_CHAR_HAND | GROUP_PROP
      );
      const numCols = prop.body.numColliders();
      for (let i = 0; i < numCols; i++) {
        prop.body.collider(i).setCollisionGroups(groups);
      }
      prop.body.setGravityScale(1, true);
    }

    if (emitPop && prevVictim) {
      host.emitEvent('plunger_pop', prevVictim.body.translation(), 0.8, {
        targetId: prevVictim.id,
        label: '🪠 啵! 拔下来了!',
      });
    }
  }

  /** Handle thrown weapon projectile colliding mid-air with a character */
  handleThrownWeaponImpact(
    host: WeaponHostBridge,
    prop: PropEntity,
    target: CharacterEntity,
    lv: Vec3
  ): boolean {
    if (!isWeaponKind(prop.kind)) return false;
    const spec = WEAPON_SPECS[prop.kind];
    const dirLen = Math.max(0.05, Math.hypot(lv.x, lv.z));
    const dirX = lv.x / dirLen;
    const dirZ = lv.z / dirLen;
    const attacker = prop.thrownById ? host.characters.get(prop.thrownById) ?? null : null;
    if (host.tryRollEvade(target, attacker)) {
      return false;
    }

    if (prop.kind === 'plunger') {
      this.attachPlungerToTarget(host, prop, attacker, target);
      return true;
    }

    const isSpec = prop.isSpectatorProp;
    // Dampen prop & residual rigidbody collision push BEFORE applying controlled applyHit impulse
    // to completely eliminate "rigidbody collision impulse + code applyHit impulse" double-stacking!
    prop.thrownTimer = 0;
    prop.thrownById = null;
    prop.body.setLinvel({ x: -lv.x * 0.18, y: 2.2, z: -lv.z * 0.18 }, true);
    prop.body.setAngvel({ x: 0, y: 0, z: 0 }, true);

    const tv = target.body.linvel();
    const along = tv.x * dirX + tv.z * dirZ;
    if (along > 2.0) {
      const trim = along - 2.0;
      target.body.setLinvel(
        { x: tv.x - dirX * trim, y: Math.min(tv.y, 1.5), z: tv.z - dirZ * trim },
        true
      );
    }

    if (prop.kind === 'keyboard') {
      host.applyHit(
        attacker,
        target,
        {
          damage: 14,
          dizzy: 66,
          impulse: { x: dirX * 110, y: 42, z: dirZ * 110 },
          kind: 'keyboard_smash',
          label: '⌨️ 飞来键盘!',
          breaksGrab: true,
        },
        isSpec
      );
      return true;
    }

    if (prop.kind === 'frying_pan') {
      const isCrit = Math.random() < 0.72;
      host.applyHit(
        attacker,
        target,
        {
          damage: 14,
          dizzy: isCrit ? 105 : 64,
          impulse: { x: dirX * 92, y: 36, z: dirZ * 92 },
          kind: 'pan_clang',
          label: isCrit ? '🍳 飞锅拍晕!' : '🍳 当!',
          breaksGrab: true,
        },
        isSpec
      );
      return true;
    }

    if (prop.kind === 'salted_fish') {
      host.applyHit(
        attacker,
        target,
        {
          damage: 4,
          dizzy: 44,
          impulse: { x: dirX * 135, y: 50, z: dirZ * 135 },
          kind: 'fish_slap',
          label: '🐟 咸鱼飞击!',
          breaksGrab: true,
        },
        isSpec
      );
      return true;
    }

    // Generic thrown weapon bonk (taser, freeze_gun, americano, boba_tea, bomb)
    host.applyHit(
      attacker,
      target,
      {
        damage: Math.max(6, spec.damage * 0.7),
        dizzy: 38,
        impulse: { x: dirX * 82, y: 30, z: dirZ * 82 },
        kind: 'punch',
        label: `${spec.emoji} BONK!`,
      },
      isSpec
    );
    return true;
  }
}
