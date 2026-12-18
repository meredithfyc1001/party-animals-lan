import RAPIER from '@dimforge/rapier3d-compat';
import {
  ABYSS_Y,
  AIR_CONTROL,
  ARENA_HALF_SIZE,
  ARENA_THICKNESS,
  ARENA_TOP_Y,
  BANANA_LIFETIME,
  BANANA_SLIP_STUN,
  BIG_HEAD_CRIT_CHANCE,
  BIG_HEAD_HEADBUTT_MULT,
  BIG_HEAD_SCALE,
  BLACK_HOLE_ABYSS_Y,
  BLACK_HOLE_ANCHOR_GRAB_RANGE,
  BLACK_HOLE_ANCHOR_IDLE_STAMINA_COST,
  BLACK_HOLE_ANCHOR_RADIUS,
  BLACK_HOLE_ANCHOR_STAMINA_COST,
  BLACK_HOLE_HALF_SIZE,
  BOMB_BLAST_DAMAGE,
  BOMB_BLAST_DIZZY,
  BOMB_BLAST_IMPULSE,
  BOMB_BLAST_RADIUS,
  BOMB_BLAST_UP_IMPULSE,
  BOMB_FUSE_TIME,
  BOMB_WEAPON_FUSE,
  CHAR_HAND_RADIUS,
  CHAR_HEAD_OFFSET_Y,
  CHAR_HEAD_RADIUS,
  CHAR_MASS,
  CHAR_STAND_HEIGHT,
  CHAR_TORSO_HALF_HEIGHT,
  CHAR_TORSO_RADIUS,
  CLIMB_LEDGE_STAMINA_COST,
  CLIMB_MASH_REQUIRED,
  DEFAULT_GRAVITY_Y,
  DIZZY_DECAY_DELAY,
  DIZZY_DECAY_RATE,
  DROPKICK_ACTIVE,
  DROPKICK_COOLDOWN,
  DROPKICK_DAMAGE,
  DROPKICK_DIZZY,
  DROPKICK_HIT_IMPULSE,
  DROPKICK_LAUNCH_FORWARD,
  DROPKICK_LAUNCH_UP,
  DROPKICK_STAMINA,
  DROPKICK_WHIFF_STUN,
  EMOTE_COOLDOWN,
  EMOTE_TAUNTS,
  EXHAUST_LOCKOUT,
  FIXED_DT,
  FREEZE_IMMUNE_DURATION,
  FREEZE_MASH_REDUCTION,
  GIANT_SUMO_SCALE,
  GRAB_PLAYER_STAMINA_COST,
  GRAB_RANGE,
  GROUND_KICK_COOLDOWN,
  GROUND_KICK_DAMAGE,
  GROUND_KICK_DIZZY,
  GROUND_KICK_IMPULSE,
  GROUND_KICK_RANGE,
  GROUND_KICK_STAMINA,
  GROUP_CHAR_BODY,
  GROUP_CHAR_HAND,
  GROUP_PROP,
  GROUP_WORLD,
  HEADBUTT_ACTIVE,
  HEADBUTT_COOLDOWN,
  HEADBUTT_DAMAGE,
  HEADBUTT_DIZZY,
  HEADBUTT_IMPULSE,
  HEADBUTT_LUNGE,
  HEADBUTT_RANGE,
  HEADBUTT_STAMINA,
  HULK_IMPULSE_MULT,
  HULK_SCALE,
  ICE_WATER_Y,
  INFINITE_ESPRESSO_SPEED_MULT,
  JUMP_COOLDOWN,
  JUMP_SPEED,
  KO_BASE_DURATION,
  KO_EXTRA_PER_COUNT,
  KO_MASH_REDUCTION,
  KO_MAX_DURATION,
  KO_WAKE_IMMUNITY,
  LEDGE_COYOTE_WINDOW,
  LEDGE_GRAB_MARGIN,
  LEDGE_GRAB_MAX_Y,
  LEDGE_GRAB_MIN_Y,
  LIFT_STAMINA_COST,
  LOW_GRAVITY_AIR_CONTROL,
  LOW_GRAVITY_Y,
  MANTLE_DURATION,
  MAP_CATALOG,
  MAX_DIZZY,
  MAX_HP,
  MAX_KNOCKBACK_HORIZ_HEAVY,
  MAX_KNOCKBACK_HORIZ_NORMAL,
  MAX_KNOCKBACK_VERT,
  MAX_STAMINA,
  MOVE_ACCEL,
  OFFICE_DESK_HALF_X,
  OFFICE_DESK_HALF_Z,
  OFFICE_SHREDDER_Y,
  PODIUM_BLOCKS,
  PODIUM_STAGE_HALF_X,
  PODIUM_STAGE_HALF_Z,
  PODIUM_STAGE_THICKNESS,
  PUNCH_ACTIVE,
  PUNCH_COOLDOWN,
  PUNCH_DAMAGE,
  PUNCH_DIZZY,
  PUNCH_HEADSHOT_CRIT_CHANCE,
  PUNCH_HEADSHOT_MULT,
  PUNCH_IMPULSE,
  PUNCH_RANGE,
  PUNCH_WINDUP,
  RESPAWN_DELAY,
  ROLL_COOLDOWN,
  ROLL_DURATION,
  ROLL_SPEED,
  ROLL_STAMINA,
  SALTED_FISH_IMPULSE,
  SALTED_FISH_LIFETIME,
  SPRINT_SPEED,
  SPRINT_STAMINA_COST,
  STAMINA_REGEN_DELAY,
  STAMINA_REGEN_RATE,
  TASER_CONTAGION_DURATION,
  TASER_CONTAGION_IMMUNITY,
  TASER_CONTAGION_RANGE,
  TASER_MASH_REDUCTION,
  THROW_CHARGE_MAX,
  THROW_IMPULSE_MAX,
  THROW_IMPULSE_MIN,
  UPRIGHT_KD,
  UPRIGHT_KP,
  WALK_SPEED,
  WALK_WOBBLE_AMPLITUDE,
  WALK_WOBBLE_FREQ,
  WEAPON_SPECS,
  makeCollisionGroups,
} from '../shared/constants.js';
import {
  DEFAULT_CORGI_LOADOUT,
  sanitizeLoadout,
  type CosmeticLoadout,
  type SpeciesId,
} from '../shared/cosmetics.js';
import {
  InputFlags,
  type ActionState,
  type CharacterSnapshot,
  type CombatEvent,
  type CombatEventKind,
  type EmoteId,
  type FacialExpression,
  type GrabKind,
  type MapDynamicSnapshot,
  type MapId,
  type MutatorId,
  type PropKind,
  type PropSnapshot,
  type Quat,
  type SpectatorItemKind,
  type Vec3,
  type WeaponKind,
} from '../shared/protocol.js';
import { BlackHoleMap } from './maps/BlackHoleMap.js';
import { BrokenIceMap } from './maps/BrokenIceMap.js';
import { OfficeDeskMap } from './maps/OfficeDeskMap.js';
import { WeaponSystem, isWeaponKind, type WeaponHostBridge } from './WeaponSystem.js';

export type PhysicsStatEvent =
  | {
      type: 'hit';
      attackerId: string | null;
      targetId: string;
      damage: number;
      isFriendly: boolean;
      isSpectator: boolean;
    }
  | {
      type: 'ko';
      attackerId: string | null;
      targetId: string;
      isFriendly: boolean;
    }
  | { type: 'whiff'; playerId: string }
  | { type: 'slip'; attackerId: string | null; targetId: string; isSpectator: boolean }
  | {
      type: 'ringout';
      killerId: string | null;
      victimId: string;
      isFriendly: boolean;
      isSelf: boolean;
    }
  | { type: 'throw'; throwerId: string; targetId: string }
  | { type: 'climb_up'; playerId: string };

export interface CharacterInputState {
  moveX: number;
  moveZ: number;
  aimYaw: number;
  useAimYaw: boolean;
  flags: number;
}

export interface CharacterEntity {
  id: string;
  name: string;
  isBot: boolean;
  species: SpeciesId;
  loadout: CosmeticLoadout;
  accentColor: string;
  teamId: number | null;
  spawnPos: Vec3;

  body: RAPIER.RigidBody;
  leftHand: RAPIER.RigidBody;
  rightHand: RAPIER.RigidBody;
  torsoCollider: RAPIER.Collider;
  headCollider: RAPIER.Collider;

  input: CharacterInputState;
  prevFlags: number;

  yaw: number;
  grounded: boolean;
  walkPhase: number;

  hp: number;
  stamina: number;
  dizzy: number;
  staminaRegenDelay: number;
  exhaustTimer: number;
  dizzyDecayDelay: number;

  action: ActionState;
  actionTimer: number;
  actionDuration: number;
  actionHitApplied: boolean;
  nextPunchLeft: boolean;

  jumpCooldown: number;
  punchCooldown: number;
  kickCooldown: number;
  headbuttCooldown: number;
  rollCooldown: number;

  koCount: number;
  koTimer: number;
  koDuration: number;
  immuneTimer: number;
  hurtTimer: number;
  hitSquash: number;
  respawnTimer: number;
  mashPulse: number;
  mashCooldown: number;

  // Attribution for ringouts & friendly fire stats
  lastHitById: string | null;
  lastHitTimer: number;

  // Grab / lift / ledge climb state
  grabKind: GrabKind;
  grabTargetId: string | null;
  grabJoint: RAPIER.ImpulseJoint | null;
  ledgeBody: RAPIER.RigidBody | null;
  ledgeLocalPoint: Vec3 | null;
  ledgePoint: Vec3 | null;
  ledgeNormal: Vec3 | null;
  anchorPos: Vec3 | null;
  colliderScale: number;
  colliderHeadScale: number;
  climbProgress: number;
  throwCharge: number;
  struggleMeter: number;

  // Phase 3: Equipped weapon, plunger tow joint & status effects
  heldWeaponId: string | null;
  weaponGrabHoldTimer: number;
  justEquippedOnThisGrab: boolean;
  tasedTimer: number;
  taseContagionImmuneTimer: number;
  frozenTimer: number;
  freezeImmuneTimer: number;
  chillRatio: number;
  hulkTimer: number;
  plungerVictimId: string | null;
  plungerJoint: RAPIER.ImpulseJoint | null;
  emoteCooldown: number;
  // Forgiving ledge-grab coyote/buffer & smooth parabolic mantle
  ledgeCoyoteTimer: number;
  ledgeGrabBufferTimer: number;
  lastNearLedge: { point: Vec3; normal: Vec3; body: RAPIER.RigidBody } | null;
  mantleTimer: number;
  mantleDuration: number;
  mantleStart: Vec3 | null;
  mantleEnd: Vec3 | null;
  mantleNormal: Vec3 | null;
}

export interface PropEntity {
  id: string;
  kind: PropKind;
  body: RAPIER.RigidBody;
  radius: number;
  spawnPos: Vec3;
  thrownById: string | null;
  thrownTimer: number;
  /** Temporary spectator-thrown & airdrop items despawn instead of respawning */
  isTemporary: boolean;
  isSpectatorProp: boolean;
  ownerId: string | null;
  age: number;
  lifetime: number;
  fuseTimer: number;
  fuseDuration: number;
  triggered: boolean;
  /** Phase 3 weapon & airdrop metadata */
  heldById: string | null;
  attachedToId: string | null;
  attachPart?: 'face' | 'butt';
  attachTimer: number;
  ammo: number;
  maxAmmo: number;
  balloonActive: boolean;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(a: number, b: number, t: number): number {
  const diff = normalizeAngle(b - a);
  return normalizeAngle(a + diff * t);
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

function quatConjugate(q: Quat): Quat {
  return { x: -q.x, y: -q.y, z: -q.z, w: q.w };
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

function quatFromYXZ(yaw: number, pitch: number, roll: number): Quat {
  const qY = quatFromAxisAngle(0, 1, 0, yaw);
  const qX = quatFromAxisAngle(1, 0, 0, pitch);
  const qZ = quatFromAxisAngle(0, 0, 1, roll);
  return quatMultiply(quatMultiply(qY, qX), qZ);
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export class PhysicsWorld {
  private world!: RAPIER.World;
  private arenaBody!: RAPIER.RigidBody;
  private stageColliders: RAPIER.Collider[] = [];
  private stageMode: 'arena' | 'podium' = 'arena';
  private mapId: MapId = 'broken_ice';
  private characters = new Map<string, CharacterEntity>();
  private props = new Map<string, PropEntity>();
  private pendingEvents: CombatEvent[] = [];
  private nextEventId = 1;
  private nextTempPropSeq = 1;
  private tickCount = 0;

  public brokenIceMap = new BrokenIceMap();
  public officeDeskMap = new OfficeDeskMap();
  public blackHoleMap = new BlackHoleMap();
  public weaponSystem = new WeaponSystem();
  public hazardsActive = false;
  public overtimeActive = false;
  public activeMutator: MutatorId = 'none';

  public autoRespawn = true;
  public inputLocked = false;
  public frozen = false;
  public onStatEvent?: (evt: PhysicsStatEvent) => void;

  async init(): Promise<void> {
    await RAPIER.init();
    this.world = new RAPIER.World({ x: 0, y: DEFAULT_GRAVITY_Y, z: 0 });
    this.world.timestep = FIXED_DT;
    const arenaDesc = RAPIER.RigidBodyDesc.fixed().setTranslation(0, 0, 0);
    this.arenaBody = this.world.createRigidBody(arenaDesc);
    this.setStageMode('arena', this.mapId);
  }

  getCurrentGravityY(): number {
    return this.activeMutator === 'low_gravity' ? LOW_GRAVITY_Y : DEFAULT_GRAVITY_Y;
  }

  getMutatorBodyScale(): number {
    return this.activeMutator === 'giant_sumo' ? GIANT_SUMO_SCALE : 1.0;
  }

  getMutatorHeadScale(): number {
    return this.activeMutator === 'big_head' ? BIG_HEAD_SCALE : 1.0;
  }

  getStandHeight(): number {
    return CHAR_STAND_HEIGHT * this.getMutatorBodyScale();
  }

  /** Applies or resets Chaos Round Mutators cleanly with zero state leakage! */
  setActiveMutator(mutator: MutatorId): void {
    this.activeMutator = mutator;
    if (this.world) {
      this.world.gravity = { x: 0, y: this.getCurrentGravityY(), z: 0 };
    }
    this.weaponSystem.setBombPartyMode(mutator === 'bomb_party');

    for (const c of this.characters.values()) {
      this.syncCharacterCollidersForMutator(c);
      if (mutator === 'infinite_espresso') {
        c.stamina = MAX_STAMINA;
        c.exhaustTimer = 0;
        c.staminaRegenDelay = 0;
      }
    }
  }

  private syncCharacterCollidersForMutator(c: CharacterEntity): void {
    if (!this.world) return;
    const bodyScale = this.getMutatorBodyScale();
    const headMult = this.activeMutator === 'big_head' ? 1.25 : 1.0;
    if (c.colliderScale === bodyScale && c.colliderHeadScale === headMult) return;

    const groups = c.torsoCollider.collisionGroups();
    const torsoFriction = c.torsoCollider.friction();
    const headFriction = c.headCollider.friction();

    try {
      this.world.removeCollider(c.torsoCollider, false);
    } catch {
      // ignore
    }
    try {
      this.world.removeCollider(c.headCollider, false);
    } catch {
      // ignore
    }

    c.torsoCollider = this.world.createCollider(
      RAPIER.ColliderDesc.capsule(CHAR_TORSO_HALF_HEIGHT * bodyScale, CHAR_TORSO_RADIUS * bodyScale)
        .setMass(CHAR_MASS * 0.72)
        .setFriction(torsoFriction)
        .setRestitution(0.05)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min)
        .setCollisionGroups(groups),
      c.body
    );

    c.headCollider = this.world.createCollider(
      RAPIER.ColliderDesc.ball(CHAR_HEAD_RADIUS * bodyScale * headMult)
        .setTranslation(0, CHAR_HEAD_OFFSET_Y * bodyScale, 0)
        .setMass(CHAR_MASS * 0.28)
        .setFriction(headFriction)
        .setRestitution(0.05)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min)
        .setCollisionGroups(groups),
      c.body
    );

    c.colliderScale = bodyScale;
    c.colliderHeadScale = headMult;
  }

  getStageMode(): 'arena' | 'podium' {
    return this.stageMode;
  }

  getMapId(): MapId {
    return this.mapId;
  }

  getActiveStageBounds(): { hx: number; hz: number } {
    if (this.stageMode === 'podium') {
      return { hx: PODIUM_STAGE_HALF_X, hz: PODIUM_STAGE_HALF_Z };
    }
    if (this.mapId === 'office_desk') {
      return { hx: OFFICE_DESK_HALF_X, hz: OFFICE_DESK_HALF_Z };
    }
    if (this.mapId === 'black_hole') {
      return { hx: BLACK_HOLE_HALF_SIZE, hz: BLACK_HOLE_HALF_SIZE };
    }
    return { hx: ARENA_HALF_SIZE, hz: ARENA_HALF_SIZE };
  }

  getAllProps(): PropEntity[] {
    return Array.from(this.props.values());
  }

  private createWeaponBridge(): WeaponHostBridge {
    return {
      world: this.world,
      props: this.props,
      characters: this.characters,
      createWeaponProp: (kind, pos, opts) => {
        const radius = isWeaponKind(kind) ? WEAPON_SPECS[kind].radius : 0.48;
        const id = `wpn_${kind}_${this.nextTempPropSeq++}`;
        return this.createProp(id, kind, pos, radius, opts);
      },
      removeProp: (id) => this.removeProp(id),
      pickSafeAirdropSpot: () => {
        if (this.mapId === 'broken_ice') return this.brokenIceMap.pickSafeAirdropSpot();
        if (this.mapId === 'office_desk') return this.officeDeskMap.pickSafeAirdropSpot();
        if (this.mapId === 'black_hole') return this.blackHoleMap.pickSafeAirdropSpot();
        return {
          x: (Math.random() * 2 - 1) * (ARENA_HALF_SIZE - 2.0),
          y: 11.5,
          z: (Math.random() * 2 - 1) * (ARENA_HALF_SIZE - 2.0),
        };
      },
      emitEvent: (kind, pos, intensity, extra) => this.emitEvent(kind, pos, intensity, extra),
      releaseGrab: (c) => this.releaseGrab(c),
      applyHit: (attacker, target, hit, isSpectator) => {
        if (hit.forceDropWeapon) {
          this.weaponSystem.dropWeapon(this.createWeaponBridge(), target);
        }
        if (hit.breaksGrab) {
          this.releaseGrab(target);
        }
        this.applyHit(attacker, target, hit, isSpectator);
      },
      triggerKO: (target, attacker) => this.triggerKO(target, attacker),
      setCharacterFrozen: (target, duration, attacker) =>
        this.setCharacterFrozen(target, duration, attacker),
      setCharacterTased: (target, duration, attacker) =>
        this.setCharacterTased(target, duration, attacker),
    };
  }

  /** Helper to drop a weapon directly on the field (great for testing & lobby preview) */
  spawnWeapon(kind: WeaponKind, pos: Vec3): PropEntity {
    return this.weaponSystem.spawnWeaponDirect(this.createWeaponBridge(), kind, pos);
  }

  spawnAirdrop(pos?: Vec3): PropEntity {
    return this.weaponSystem.spawnAirdropCrate(this.createWeaponBridge(), pos);
  }

  setStageMode(mode: 'arena' | 'podium', mapId?: MapId): void {
    if (mapId) this.mapId = mapId;
    this.stageMode = mode;

    // Release any grabs & equipped weapons before rebuilding stage colliders
    const bridge = this.createWeaponBridge();
    for (const c of this.characters.values()) {
      this.releaseGrab(c);
      if (c.heldWeaponId) {
        this.weaponSystem.dropWeapon(bridge, c);
      }
      c.chillRatio = 0;
      c.tasedTimer = 0;
      c.taseContagionImmuneTimer = 0;
      c.frozenTimer = 0;
      c.freezeImmuneTimer = 0;
      c.hulkTimer = 0;
      c.ledgeCoyoteTimer = 0;
      c.ledgeGrabBufferTimer = 0;
      c.lastNearLedge = null;
      c.mantleTimer = 0;
      c.mantleStart = null;
      c.mantleEnd = null;
      c.mantleNormal = null;
      c.torsoCollider.setFriction(0.78);
      c.torsoCollider.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Average);
      c.headCollider.setFriction(0.45);
      c.headCollider.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Average);
    }

    this.brokenIceMap.dispose(this.world);
    this.officeDeskMap.dispose(this.world);
    this.blackHoleMap.dispose(this.world);

    for (const col of this.stageColliders) {
      try {
        this.world.removeCollider(col, true);
      } catch {
        // Ignore already removed
      }
    }
    this.stageColliders = [];
    this.weaponSystem.reset();
    this.overtimeActive = false;

    if (mode === 'podium') {
      this.setActiveMutator('none');
      this.buildPodiumColliders();
      this.clearAllProps();
    } else {
      this.clearAllProps();
      this.weaponSystem.setBombPartyMode(this.activeMutator === 'bomb_party');
      if (this.mapId === 'broken_ice') {
        this.brokenIceMap.init(this.world);
      } else if (this.mapId === 'office_desk') {
        this.officeDeskMap.init(this.world);
      } else if (this.mapId === 'black_hole') {
        this.blackHoleMap.init(this.world);
      } else {
        this.buildArenaColliders(this.mapId);
      }
      this.spawnInitialProps();
    }
  }

  private buildArenaColliders(mapId: MapId): void {
    const worldGroups = makeCollisionGroups(
      GROUP_WORLD,
      GROUP_CHAR_BODY | GROUP_CHAR_HAND | GROUP_PROP
    );
    const mapInfo = MAP_CATALOG.find((m) => m.id === mapId) ?? MAP_CATALOG[0];

    // Main cliffside platform: top surface at y = ARENA_TOP_Y (0)
    const deck = RAPIER.ColliderDesc.cuboid(
      ARENA_HALF_SIZE,
      ARENA_THICKNESS * 0.5,
      ARENA_HALF_SIZE
    )
      .setTranslation(0, ARENA_TOP_Y - ARENA_THICKNESS * 0.5, 0)
      .setFriction(mapInfo.friction)
      .setRestitution(0.15)
      .setCollisionGroups(worldGroups);
    this.stageColliders.push(this.world.createCollider(deck, this.arenaBody));

    // Four cute low corner bumper bollards (leaving wide open cliffs all around)
    const cornerOffset = ARENA_HALF_SIZE - 0.85;
    const corners: [number, number][] = [
      [-cornerOffset, -cornerOffset],
      [cornerOffset, -cornerOffset],
      [-cornerOffset, cornerOffset],
      [cornerOffset, cornerOffset],
    ];
    for (const [cx, cz] of corners) {
      const bollard = RAPIER.ColliderDesc.cylinder(0.45, 0.36)
        .setTranslation(cx, ARENA_TOP_Y + 0.45, cz)
        .setFriction(0.5)
        .setRestitution(0.45)
        .setCollisionGroups(worldGroups);
      this.stageColliders.push(this.world.createCollider(bollard, this.arenaBody));
    }
  }

  private buildPodiumColliders(): void {
    const worldGroups = makeCollisionGroups(
      GROUP_WORLD,
      GROUP_CHAR_BODY | GROUP_CHAR_HAND | GROUP_PROP
    );

    // Wide red-carpet podium stage platform (top surface at y = 0)
    const stageDeck = RAPIER.ColliderDesc.cuboid(
      PODIUM_STAGE_HALF_X,
      PODIUM_STAGE_THICKNESS * 0.5,
      PODIUM_STAGE_HALF_Z
    )
      .setTranslation(0, -PODIUM_STAGE_THICKNESS * 0.5, 0)
      .setFriction(0.8)
      .setRestitution(0.12)
      .setCollisionGroups(worldGroups);
    this.stageColliders.push(this.world.createCollider(stageDeck, this.arenaBody));

    // Three stepped solid podium blocks (1st Gold, 2nd Silver, 3rd Bronze)
    for (const block of PODIUM_BLOCKS) {
      const col = RAPIER.ColliderDesc.cuboid(block.halfX, block.height * 0.5, block.halfZ)
        .setTranslation(block.x, block.height * 0.5, block.z)
        .setFriction(0.82)
        .setRestitution(0.12)
        .setCollisionGroups(worldGroups);
      this.stageColliders.push(this.world.createCollider(col, this.arenaBody));
    }
  }

  clearTemporaryProps(): void {
    for (const [id, prop] of Array.from(this.props.entries())) {
      if (prop.isTemporary) {
        this.removeProp(id);
      }
    }
  }

  private clearAllProps(): void {
    for (const id of Array.from(this.props.keys())) {
      this.removeProp(id);
    }
  }

  private removeProp(id: string): void {
    const prop = this.props.get(id);
    if (!prop) return;
    for (const c of this.characters.values()) {
      if (c.grabKind === 'prop' && c.grabTargetId === id) {
        this.releaseGrab(c);
      }
      if (c.heldWeaponId === id) {
        c.heldWeaponId = null;
        c.plungerVictimId = null;
        if (c.plungerJoint) {
          try {
            this.world.removeImpulseJoint(c.plungerJoint, true);
          } catch {
            // Ignore
          }
          c.plungerJoint = null;
        }
      }
    }
    try {
      this.world.removeRigidBody(prop.body);
    } catch {
      // Ignore already removed
    }
    this.props.delete(id);
  }

  private spawnInitialProps(): void {
    if (this.mapId === 'cliffside') {
      this.createProp('prop_crate_1', 'crate', { x: -3.2, y: 1.0, z: -2.4 }, 0.42);
      this.createProp('prop_ball_1', 'ball', { x: 3.2, y: 1.0, z: 2.2 }, 0.46);
    } else if (this.mapId === 'broken_ice') {
      // Spawn 2 fun melee starter weapons on the ice (Freeze Gun is rare balloon airdrop only!)
      const bridge = this.createWeaponBridge();
      this.weaponSystem.spawnWeaponDirect(bridge, 'plunger', { x: -2.2, y: 0.9, z: 0 });
      this.weaponSystem.spawnWeaponDirect(bridge, 'frying_pan', { x: 2.2, y: 0.9, z: 0 });
    } else if (this.mapId === 'office_desk') {
      // Spawn 2 office-themed starter weapons right on the giant desk!
      const bridge = this.createWeaponBridge();
      this.weaponSystem.spawnWeaponDirect(bridge, 'keyboard', { x: -2.4, y: 0.9, z: 0.6 });
      this.weaponSystem.spawnWeaponDirect(bridge, 'americano', { x: 2.4, y: 0.9, z: -0.6 });
    } else if (this.mapId === 'black_hole') {
      // Spawn 2 fun pillar-disruptor starter weapons in the sci-fi lab!
      const bridge = this.createWeaponBridge();
      this.weaponSystem.spawnWeaponDirect(bridge, 'taser', { x: -2.2, y: 0.9, z: 0 });
      this.weaponSystem.spawnWeaponDirect(bridge, 'salted_fish', { x: 2.2, y: 0.9, z: 0 });
    }
  }

  private createProp(
    id: string,
    kind: PropKind,
    pos: Vec3,
    radius: number,
    opts?: {
      isTemporary?: boolean;
      isSpectatorProp?: boolean;
      ownerId?: string | null;
      lifetime?: number;
      fuseDuration?: number;
      linvel?: Vec3;
      angvel?: Vec3;
      balloonActive?: boolean;
      ammo?: number;
      maxAmmo?: number;
    }
  ): PropEntity {
    const rbDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(pos.x, pos.y, pos.z)
      .setLinearDamping(kind === 'banana' ? 2.2 : kind === 'airdrop_crate' ? 2.0 : 1.0)
      .setAngularDamping(kind === 'banana' ? 2.8 : 1.2)
      .setCanSleep(false)
      .setCcdEnabled(kind === 'salted_fish' || kind === 'bomb' || isWeaponKind(kind));
    const body = this.world.createRigidBody(rbDesc);

    const groups = makeCollisionGroups(
      GROUP_PROP,
      GROUP_WORLD | GROUP_CHAR_BODY | GROUP_CHAR_HAND | GROUP_PROP
    );

    const spec = isWeaponKind(kind) ? WEAPON_SPECS[kind] : null;
    // Keep ground weapons & airdrop props ultra-light (0.3~0.7kg) with low restitution (0.1~0.2)
    // so 18kg characters kick them aside instead of getting tripped or launched!
    const propMass = spec ? clamp(spec.mass, 0.3, 0.7) : kind === 'ball' ? 0.55 : 0.7;

    let colDesc: RAPIER.ColliderDesc;
    if (kind === 'ball' || kind === 'bomb') {
      colDesc = RAPIER.ColliderDesc.ball(radius)
        .setMass(propMass)
        .setFriction(0.6)
        .setRestitution(kind === 'bomb' ? 0.18 : 0.2)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min)
        .setCollisionGroups(groups);
    } else if (kind === 'banana') {
      colDesc = RAPIER.ColliderDesc.cylinder(0.11, radius)
        .setMass(0.3)
        .setFriction(0.92)
        .setRestitution(0.1)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min)
        .setCollisionGroups(groups);
    } else if (kind === 'salted_fish') {
      colDesc = RAPIER.ColliderDesc.capsule(0.32, 0.22)
        .setMass(propMass)
        .setFriction(0.55)
        .setRestitution(0.18)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min)
        .setCollisionGroups(groups);
    } else if (kind === 'keyboard') {
      colDesc = RAPIER.ColliderDesc.cuboid(0.52, 0.1, 0.24)
        .setMass(propMass)
        .setFriction(0.68)
        .setRestitution(0.12)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min)
        .setCollisionGroups(groups);
    } else if (kind === 'frying_pan') {
      colDesc = RAPIER.ColliderDesc.cylinder(0.12, 0.34)
        .setMass(propMass)
        .setFriction(0.65)
        .setRestitution(0.15)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min)
        .setCollisionGroups(groups);
    } else if (kind === 'plunger') {
      colDesc = RAPIER.ColliderDesc.capsule(0.32, 0.16)
        .setMass(propMass)
        .setFriction(0.7)
        .setRestitution(0.15)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min)
        .setCollisionGroups(groups);
    } else if (kind === 'taser' || kind === 'freeze_gun') {
      colDesc = RAPIER.ColliderDesc.cuboid(
        kind === 'freeze_gun' ? 0.22 : 0.15,
        kind === 'freeze_gun' ? 0.2 : 0.14,
        kind === 'freeze_gun' ? 0.44 : 0.28
      )
        .setMass(propMass)
        .setFriction(0.6)
        .setRestitution(0.12)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min)
        .setCollisionGroups(groups);
    } else if (kind === 'americano') {
      colDesc = RAPIER.ColliderDesc.cylinder(0.22, 0.15)
        .setMass(propMass)
        .setFriction(0.58)
        .setRestitution(0.12)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min)
        .setCollisionGroups(groups);
    } else if (kind === 'airdrop_crate') {
      colDesc = RAPIER.ColliderDesc.cuboid(0.46, 0.46, 0.46)
        .setMass(0.7)
        .setFriction(0.8)
        .setRestitution(0.1)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min)
        .setCollisionGroups(groups);
    } else {
      colDesc = RAPIER.ColliderDesc.cuboid(radius, radius, radius)
        .setMass(propMass)
        .setFriction(0.72)
        .setRestitution(0.16)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min)
        .setCollisionGroups(groups);
    }
    this.world.createCollider(colDesc, body);

    if (opts?.linvel) {
      body.setLinvel(opts.linvel, true);
    }
    if (opts?.angvel) {
      body.setAngvel(opts.angvel, true);
    }

    const prop: PropEntity = {
      id,
      kind,
      body,
      radius,
      spawnPos: { ...pos },
      thrownById: opts?.ownerId ?? null,
      thrownTimer: kind === 'salted_fish' && opts?.linvel ? 3.2 : 0,
      isTemporary: Boolean(opts?.isTemporary),
      isSpectatorProp: Boolean(opts?.isSpectatorProp),
      ownerId: opts?.ownerId ?? null,
      age: 0,
      lifetime: opts?.lifetime ?? 0,
      fuseTimer: opts?.fuseDuration ?? 0,
      fuseDuration: opts?.fuseDuration ?? 0,
      triggered: false,
      heldById: null,
      attachedToId: null,
      attachTimer: 0,
      ammo: opts?.ammo ?? spec?.maxAmmo ?? 1,
      maxAmmo: opts?.maxAmmo ?? spec?.maxAmmo ?? 1,
      balloonActive: Boolean(opts?.balloonActive),
    };
    this.props.set(id, prop);
    return prop;
  }

  spawnSpectatorThrowable(
    ownerId: string,
    item: SpectatorItemKind,
    rawTargetX: number,
    rawTargetZ: number
  ): void {
    if (this.stageMode !== 'arena') return;
    const { hx, hz } = this.getActiveStageBounds();
    const tx = clamp(rawTargetX, -(hx - 0.35), hx - 0.35);
    const tz = clamp(rawTargetZ, -(hz - 0.35), hz - 0.35);

    // Launch from just outside the nearest arena edge high up in a satisfying visible arc!
    const distFromCenter = Math.hypot(tx, tz);
    const outDirX = distFromCenter > 0.25 ? tx / distFromCenter : 0;
    const outDirZ = distFromCenter > 0.25 ? tz / distFromCenter : 1;
    const launchDist = Math.max(hx, hz) + 2.8;
    const startPos: Vec3 = {
      x: outDirX * launchDist,
      y: item === 'salted_fish' ? 4.6 : 6.2,
      z: outDirZ * launchDist,
    };

    const flightTime = item === 'salted_fish' ? 0.56 : 0.72;
    const g = Math.abs(this.getCurrentGravityY());
    const targetY = item === 'salted_fish' ? 0.7 : 0.25;
    const vx = (tx - startPos.x) / flightTime;
    const vz = (tz - startPos.z) / flightTime;
    const vy = (targetY - startPos.y + 0.5 * g * flightTime * flightTime) / flightTime;

    const id = `spec_${item}_${this.nextTempPropSeq++}`;
    const radius = item === 'banana' ? 0.32 : item === 'bomb' ? 0.36 : 0.42;
    const lifetime =
      item === 'banana'
        ? BANANA_LIFETIME
        : item === 'salted_fish'
          ? SALTED_FISH_LIFETIME
          : BOMB_FUSE_TIME + 1.0;

    this.createProp(id, item, startPos, radius, {
      isTemporary: true,
      isSpectatorProp: true,
      ownerId,
      lifetime,
      fuseDuration: item === 'bomb' ? BOMB_FUSE_TIME : 0,
      linvel: { x: vx, y: vy, z: vz },
      angvel:
        item === 'salted_fish'
          ? { x: 2.5, y: 12.0, z: 3.0 }
          : { x: (Math.random() - 0.5) * 6, y: 5.0, z: (Math.random() - 0.5) * 6 },
    });

    const label =
      item === 'banana' ? '🍌 飞来香蕉皮!' : item === 'bomb' ? '💣 小心炸弹!' : '🐟 咸鱼来袭!';
    this.emitEvent('spectator_throw', { x: tx, y: 1.5, z: tz }, 0.85, {
      attackerId: ownerId,
      label,
    });
  }

  emitCustomEvent(
    kind: CombatEventKind,
    pos: Vec3,
    intensity = 1.0,
    extra?: { attackerId?: string; targetId?: string; label?: string }
  ): void {
    this.emitEvent(kind, pos, intensity, extra);
  }

  addCharacter(params: {
    id: string;
    name: string;
    isBot: boolean;
    species: SpeciesId;
    loadout?: CosmeticLoadout;
    accentColor: string;
    teamId?: number | null;
    spawnPos: Vec3;
  }): CharacterEntity {
    const { id, name, isBot, species, accentColor, spawnPos } = params;
    const loadout = sanitizeLoadout(params.loadout ?? DEFAULT_CORGI_LOADOUT);
    const teamId = params.teamId ?? null;

    const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(spawnPos.x, spawnPos.y, spawnPos.z)
      .setLinearDamping(2.35)
      .setAngularDamping(3.0)
      .setCanSleep(false)
      .setCcdEnabled(true);
    const body = this.world.createRigidBody(bodyDesc);

    const bodyGroups = makeCollisionGroups(
      GROUP_CHAR_BODY,
      GROUP_WORLD | GROUP_CHAR_BODY | GROUP_PROP
    );

    const torsoCollider = this.world.createCollider(
      RAPIER.ColliderDesc.capsule(CHAR_TORSO_HALF_HEIGHT, CHAR_TORSO_RADIUS)
        .setMass(CHAR_MASS * 0.72)
        .setFriction(0.78)
        .setRestitution(0.05)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min)
        .setCollisionGroups(bodyGroups),
      body
    );

    // Top-heavy cute bobble head sphere collider for accurate headshots & comedy tipping
    const headCollider = this.world.createCollider(
      RAPIER.ColliderDesc.ball(CHAR_HEAD_RADIUS)
        .setTranslation(0, CHAR_HEAD_OFFSET_Y, 0)
        .setMass(CHAR_MASS * 0.28)
        .setFriction(0.45)
        .setRestitution(0.05)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min)
        .setCollisionGroups(bodyGroups),
      body
    );

    const handGroups = makeCollisionGroups(GROUP_CHAR_HAND, GROUP_WORLD | GROUP_PROP);

    const makeHand = (sideSign: number): RAPIER.RigidBody => {
      const hDesc = RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(spawnPos.x + sideSign * 0.45, spawnPos.y + 0.1, spawnPos.z + 0.2)
        .setLinearDamping(6.0)
        .setAngularDamping(6.0)
        .setGravityScale(0.35)
        .setCanSleep(false);
      const hb = this.world.createRigidBody(hDesc);
      this.world.createCollider(
        RAPIER.ColliderDesc.ball(CHAR_HAND_RADIUS)
          .setMass(0.55)
          .setFriction(0.6)
          .setRestitution(0.2)
          .setCollisionGroups(handGroups),
        hb
      );
      return hb;
    };

    const leftHand = makeHand(1);
    const rightHand = makeHand(-1);

    const entity: CharacterEntity = {
      id,
      name,
      isBot,
      species,
      loadout,
      accentColor,
      teamId,
      spawnPos: { ...spawnPos },
      body,
      leftHand,
      rightHand,
      torsoCollider,
      headCollider,
      input: { moveX: 0, moveZ: 0, aimYaw: 0, useAimYaw: false, flags: 0 },
      prevFlags: 0,
      yaw: 0,
      grounded: false,
      walkPhase: 0,
      hp: MAX_HP,
      stamina: MAX_STAMINA,
      dizzy: 0,
      staminaRegenDelay: 0,
      exhaustTimer: 0,
      dizzyDecayDelay: 0,
      action: 'idle',
      actionTimer: 0,
      actionDuration: 0,
      actionHitApplied: false,
      nextPunchLeft: true,
      jumpCooldown: 0,
      punchCooldown: 0,
      kickCooldown: 0,
      headbuttCooldown: 0,
      rollCooldown: 0,
      koCount: 0,
      koTimer: 0,
      koDuration: KO_BASE_DURATION,
      immuneTimer: 0,
      hurtTimer: 0,
      hitSquash: 0,
      respawnTimer: 0,
      mashPulse: 0,
      mashCooldown: 0,
      lastHitById: null,
      lastHitTimer: 0,
      grabKind: 'none',
      grabTargetId: null,
      grabJoint: null,
      ledgeBody: null,
      ledgeLocalPoint: null,
      ledgePoint: null,
      ledgeNormal: null,
      anchorPos: null,
      colliderScale: 1.0,
      colliderHeadScale: 1.0,
      climbProgress: 0,
      throwCharge: 0,
      struggleMeter: 0,
      heldWeaponId: null,
      weaponGrabHoldTimer: 0,
      justEquippedOnThisGrab: false,
      tasedTimer: 0,
      taseContagionImmuneTimer: 0,
      frozenTimer: 0,
      freezeImmuneTimer: 0,
      chillRatio: 0,
      hulkTimer: 0,
      plungerVictimId: null,
      plungerJoint: null,
      emoteCooldown: 0,
      ledgeCoyoteTimer: 0,
      ledgeGrabBufferTimer: 0,
      lastNearLedge: null,
      mantleTimer: 0,
      mantleDuration: MANTLE_DURATION,
      mantleStart: null,
      mantleEnd: null,
      mantleNormal: null,
    };

    this.characters.set(id, entity);
    this.syncCharacterCollidersForMutator(entity);
    return entity;
  }

  removeCharacter(id: string): void {
    const c = this.characters.get(id);
    if (!c) return;
    this.releaseGrab(c);
    this.weaponSystem.dropWeapon(this.createWeaponBridge(), c);
    // Release anyone grabbing this character or plungered to this character
    for (const other of this.characters.values()) {
      if (other.grabTargetId === id) {
        this.releaseGrab(other);
      }
    }
    for (const prop of this.props.values()) {
      if (prop.attachedToId === id) {
        this.weaponSystem.detachPlunger(this.createWeaponBridge(), prop, false);
      }
    }
    this.world.removeRigidBody(c.leftHand);
    this.world.removeRigidBody(c.rightHand);
    this.world.removeRigidBody(c.body);
    this.characters.delete(id);
  }

  getCharacter(id: string): CharacterEntity | undefined {
    return this.characters.get(id);
  }

  getAllCharacters(): CharacterEntity[] {
    return Array.from(this.characters.values());
  }

  setInput(id: string, input: CharacterInputState): void {
    const c = this.characters.get(id);
    if (!c) return;
    const len = Math.hypot(input.moveX, input.moveZ);
    const scale = len > 1 ? 1 / len : 1;
    c.input.moveX = input.moveX * scale;
    c.input.moveZ = input.moveZ * scale;
    c.input.aimYaw = input.aimYaw;
    c.input.useAimYaw = input.useAimYaw;
    c.input.flags = input.flags;
  }

  respawnCharacter(id: string, customPos?: Vec3, facingYaw?: number): void {
    const c = this.characters.get(id);
    if (!c) return;
    this.releaseGrab(c);
    this.weaponSystem.dropWeapon(this.createWeaponBridge(), c);
    for (const other of this.characters.values()) {
      if (other.grabTargetId === id) {
        this.releaseGrab(other);
      }
    }
    for (const prop of this.props.values()) {
      if (prop.attachedToId === id) {
        this.weaponSystem.detachPlunger(this.createWeaponBridge(), prop, false);
      }
    }

    const p = customPos ?? {
      x: c.spawnPos.x + (Math.random() - 0.5) * 1.4,
      y: 2.2,
      z: c.spawnPos.z + (Math.random() - 0.5) * 1.4,
    };
    const yaw = facingYaw ?? Math.atan2(-p.x, -p.z);
    const rot = quatFromYXZ(yaw, 0, 0);

    c.body.setTranslation(p, true);
    c.body.setRotation(rot, true);
    c.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    c.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    c.body.setGravityScale(1.0, true);
    c.body.setLinearDamping(2.35);
    c.body.setAngularDamping(3.0);

    const bodyGroups = makeCollisionGroups(
      GROUP_CHAR_BODY,
      GROUP_WORLD | GROUP_CHAR_BODY | GROUP_PROP
    );
    c.torsoCollider.setCollisionGroups(bodyGroups);
    c.headCollider.setCollisionGroups(bodyGroups);

    c.leftHand.setTranslation({ x: p.x + 0.45, y: p.y, z: p.z }, true);
    c.leftHand.setLinvel({ x: 0, y: 0, z: 0 }, true);
    c.leftHand.setGravityScale(0.35, true);
    c.rightHand.setTranslation({ x: p.x - 0.45, y: p.y, z: p.z }, true);
    c.rightHand.setLinvel({ x: 0, y: 0, z: 0 }, true);
    c.rightHand.setGravityScale(0.35, true);

    c.yaw = yaw;
    c.hp = MAX_HP;
    c.stamina = MAX_STAMINA;
    c.dizzy = 0;
    c.staminaRegenDelay = 0;
    c.exhaustTimer = 0;
    c.dizzyDecayDelay = 0;
    c.action = 'idle';
    c.actionTimer = 0;
    c.actionDuration = 0;
    c.actionHitApplied = false;
    c.jumpCooldown = 0;
    c.punchCooldown = 0;
    c.kickCooldown = 0;
    c.headbuttCooldown = 0;
    c.rollCooldown = 0;
    c.koTimer = 0;
    c.koCount = 0;
    c.immuneTimer = 0;
    c.hurtTimer = 0;
    c.hitSquash = 0;
    c.respawnTimer = 0;
    c.climbProgress = 0;
    c.throwCharge = 0;
    c.struggleMeter = 0;
    c.heldWeaponId = null;
    c.weaponGrabHoldTimer = 0;
    c.justEquippedOnThisGrab = false;
    c.tasedTimer = 0;
    c.taseContagionImmuneTimer = 0;
    c.frozenTimer = 0;
    c.freezeImmuneTimer = 0;
    c.chillRatio = 0;
    c.hulkTimer = 0;
    c.plungerVictimId = null;
    c.emoteCooldown = 0;
    c.ledgeCoyoteTimer = 0;
    c.ledgeGrabBufferTimer = 0;
    c.lastNearLedge = null;
    c.mantleTimer = 0;
    c.mantleStart = null;
    c.mantleEnd = null;
    c.mantleNormal = null;
    c.torsoCollider.setFriction(0.78);
    c.torsoCollider.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Average);
    c.headCollider.setFriction(0.45);
    c.headCollider.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Average);
    c.lastHitById = null;
    c.lastHitTimer = 0;
    c.input = { moveX: 0, moveZ: 0, aimYaw: yaw, useAimYaw: false, flags: 0 };
    c.prevFlags = 0;
  }

  resetArena(): void {
    this.clearTemporaryProps();
    for (const c of this.characters.values()) {
      this.respawnCharacter(c.id, { ...c.spawnPos, y: 2.0 });
    }
    for (const prop of this.props.values()) {
      prop.body.setTranslation(prop.spawnPos, true);
      prop.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
      prop.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      prop.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      prop.thrownById = null;
      prop.thrownTimer = 0;
    }
  }

  private emitEvent(
    kind: CombatEventKind,
    pos: Vec3,
    intensity = 1.0,
    extra?: { attackerId?: string; targetId?: string; label?: string; tx?: number; ty?: number; tz?: number }
  ): void {
    this.pendingEvents.push({
      id: this.nextEventId++,
      kind,
      x: round3(pos.x),
      y: round3(pos.y),
      z: round3(pos.z),
      tx: extra?.tx !== undefined ? round3(extra.tx) : undefined,
      ty: extra?.ty !== undefined ? round3(extra.ty) : undefined,
      tz: extra?.tz !== undefined ? round3(extra.tz) : undefined,
      intensity: round3(intensity),
      attackerId: extra?.attackerId,
      targetId: extra?.targetId,
      label: extra?.label,
    });
  }

  drainEvents(): CombatEvent[] {
    const out = this.pendingEvents;
    this.pendingEvents = [];
    return out;
  }

  getTick(): number {
    return this.tickCount;
  }

  step(): void {
    this.tickCount++;
    if (this.frozen) {
      return;
    }
    const dt = FIXED_DT;

    // 1. Dynamic Map Hazards (Broken Ice / Office Desk / Black Hole Lab)
    if (this.stageMode === 'arena') {
      const gravityRatio = Math.abs(this.getCurrentGravityY()) / Math.abs(DEFAULT_GRAVITY_Y);
      if (this.mapId === 'broken_ice') {
        this.brokenIceMap.step(
          dt,
          this.hazardsActive,
          this.characters.values(),
          (k, p, i, ex) => this.emitEvent(k, p, i, ex),
          (victim) => this.eliminateCharacter(victim, 'freeze_death', '🥶 冻僵淘汰!'),
          (c) => this.releaseGrab(c),
          this.overtimeActive,
          gravityRatio,
          this.activeMutator === 'infinite_espresso'
        );
      } else if (this.mapId === 'office_desk') {
        this.officeDeskMap.step(
          dt,
          this.hazardsActive,
          this.characters.values(),
          this.props.values(),
          (k, p, i, ex) => this.emitEvent(k, p, i, ex),
          (target, damage, dizzy, impulse, kind, label, breaksGrab) => {
            if (breaksGrab) {
              this.releaseGrab(target);
              this.weaponSystem.dropWeapon(this.createWeaponBridge(), target);
            }
            this.applyHit(null, target, { damage, dizzy, impulse, kind, label });
          },
          this.overtimeActive
        );
      } else if (this.mapId === 'black_hole') {
        this.blackHoleMap.step(
          dt,
          this.hazardsActive,
          this.characters.values(),
          this.props.values(),
          (k, p, i, ex) => this.emitEvent(k, p, i, ex),
          (victim) => this.eliminateCharacter(victim, 'black_hole_swallow', '🌀 被黑洞吞噬!'),
          (id) => this.removeProp(id),
          this.overtimeActive,
          gravityRatio
        );
      }
    }

    // 2. Character Pre-Step physics, combat & status effects
    for (const c of this.characters.values()) {
      this.updateCharacterPreStep(c, dt);
    }

    // 3. Balloon Airdrops, Weapons & Props
    const bridge = this.createWeaponBridge();
    this.weaponSystem.step(
      bridge,
      dt,
      this.stageMode === 'arena' && this.hazardsActive,
      this.overtimeActive
    );
    this.updateProps(dt);

    // 4. Advance Rapier3D 60Hz world
    this.world.step();

    // 5. Post-Step hand tracking
    for (const c of this.characters.values()) {
      this.updateHandsPostStep(c, dt);
      c.prevFlags = c.input.flags;
    }
  }

  /** Parks a dead/spectating character body off-stage with disabled collisions so it never blocks live players */
  private parkDeadBody(c: CharacterEntity): void {
    const noCollide = makeCollisionGroups(0, 0);
    c.torsoCollider.setCollisionGroups(noCollide);
    c.headCollider.setCollisionGroups(noCollide);
    c.body.setGravityScale(0, true);
    c.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    c.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    c.body.setTranslation({ x: 0, y: -42, z: 0 }, true);
    c.leftHand.setGravityScale(0, true);
    c.leftHand.setLinvel({ x: 0, y: 0, z: 0 }, true);
    c.leftHand.setTranslation({ x: 0.4, y: -42, z: 0 }, true);
    c.rightHand.setGravityScale(0, true);
    c.rightHand.setLinvel({ x: 0, y: 0, z: 0 }, true);
    c.rightHand.setTranslation({ x: -0.4, y: -42, z: 0 }, true);
  }

  /** Used when a human player joins mid-round during fighting and enters as spectator until next round */
  markCharacterDeadSpectator(id: string): void {
    const c = this.characters.get(id);
    if (!c) return;
    this.releaseGrab(c);
    this.weaponSystem.dropWeapon(this.createWeaponBridge(), c);
    c.action = 'dead';
    c.hp = 0;
    this.parkDeadBody(c);
  }

  private eliminateCharacter(
    c: CharacterEntity,
    eventKind: CombatEventKind = 'ringout',
    label = 'OUT!'
  ): void {
    if (c.action === 'dead') return;
    const pos = { ...c.body.translation() };
    this.releaseGrab(c);
    this.weaponSystem.dropWeapon(this.createWeaponBridge(), c);
    for (const other of this.characters.values()) {
      if (other.grabTargetId === c.id) this.releaseGrab(other);
    }
    for (const prop of this.props.values()) {
      if (prop.attachedToId === c.id) {
        this.weaponSystem.detachPlunger(this.createWeaponBridge(), prop, false);
      }
    }
    c.action = 'dead';
    c.respawnTimer = RESPAWN_DELAY;
    c.hp = 0;
    this.parkDeadBody(c);
    const killerId = c.lastHitTimer > 0 ? c.lastHitById : null;
    this.emitEvent(eventKind, pos, 1.35, {
      attackerId: killerId ?? undefined,
      targetId: c.id,
      label,
    });
    this.onStatEvent?.({
      type: 'ringout',
      killerId,
      victimId: c.id,
      isFriendly: this.isFriendlyPair(killerId, c),
      isSelf: !killerId || killerId === c.id,
    });
  }

  triggerEmote(id: string, emoteId: EmoteId): boolean {
    const c = this.characters.get(id);
    if (!c || c.action === 'dead' || c.emoteCooldown > 0) return false;
    const text = EMOTE_TAUNTS[emoteId];
    if (!text) return false;

    c.emoteCooldown = EMOTE_COOLDOWN;
    c.hitSquash = 0.55;
    if (
      c.grounded &&
      c.action !== 'ko' &&
      c.action !== 'frozen' &&
      c.action !== 'tased' &&
      c.grabKind !== 'ledge' &&
      !this.inputLocked
    ) {
      c.body.applyImpulse({ x: 0, y: 42, z: 0 }, true);
      c.body.applyTorqueImpulse(
        { x: (Math.random() - 0.5) * 6, y: (Math.random() - 0.5) * 14, z: (Math.random() - 0.5) * 6 },
        true
      );
    }
    const pos = c.body.translation();
    this.emitEvent('emote', { x: pos.x, y: pos.y + 1.05, z: pos.z }, 0.35, {
      attackerId: c.id,
      targetId: c.id,
      label: text,
    });
    return true;
  }

  setCharacterTased(target: CharacterEntity, duration: number, attacker: CharacterEntity | null): void {
    if (target.action === 'dead') return;
    this.releaseGrab(target);
    this.weaponSystem.dropWeapon(this.createWeaponBridge(), target);
    target.tasedTimer = Math.max(target.tasedTimer, duration);
    target.taseContagionImmuneTimer = Math.max(
      target.taseContagionImmuneTimer,
      TASER_CONTAGION_IMMUNITY
    );
    target.action = 'tased';
    if (attacker && attacker.id !== target.id) {
      target.lastHitById = attacker.id;
      target.lastHitTimer = 6.5;
    }
  }

  setCharacterFrozen(
    target: CharacterEntity,
    duration: number,
    attacker: CharacterEntity | null,
    ignoreImmunity = false
  ): void {
    if (target.action === 'dead') return;
    if (!ignoreImmunity && target.freezeImmuneTimer > 0) return;
    this.releaseGrab(target);
    target.frozenTimer = Math.max(target.frozenTimer, duration);
    target.action = 'frozen';
    // Balanced ice-block grip: slippery nudge, not infinite cross-arena sliding!
    target.torsoCollider.setFriction(0.2);
    target.torsoCollider.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Average);
    target.headCollider.setFriction(0.2);
    target.headCollider.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Average);
    target.body.setLinearDamping(0.95);
    target.body.setAngularDamping(2.0);
    if (attacker && attacker.id !== target.id) {
      target.lastHitById = attacker.id;
      target.lastHitTimer = 6.5;
    }
  }

  private unfreezeCharacter(
    c: CharacterEntity,
    reason: 'expire' | 'mash' | 'shatter' | 'cliff'
  ): void {
    c.frozenTimer = 0;
    c.freezeImmuneTimer = FREEZE_IMMUNE_DURATION;
    if (c.action === 'frozen') {
      c.action = 'idle';
    }
    c.torsoCollider.setFriction(0.78);
    c.torsoCollider.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Average);
    c.headCollider.setFriction(0.45);
    c.headCollider.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Average);
    c.body.setLinearDamping(2.35);
    c.body.setAngularDamping(3.0);
    c.hitSquash = 0.6;

    const pos = c.body.translation();
    const label =
      reason === 'mash'
        ? '🧊 震碎冰块!'
        : reason === 'shatter'
          ? '💥 重击碎冰!'
          : reason === 'cliff'
            ? '🧊 破冰救命!'
            : '🧊 解冻!';
    const eventKind: CombatEventKind = reason === 'expire' ? 'wake' : 'ice_shatter';
    this.emitEvent(eventKind, { x: pos.x, y: pos.y + 0.5, z: pos.z }, reason === 'expire' ? 0.8 : 1.05, {
      targetId: c.id,
      label,
    });
  }

  private isFriendlyPair(aId: string | null, b: CharacterEntity): boolean {
    if (!aId || aId === b.id || b.teamId === null) return false;
    const a = this.characters.get(aId);
    return Boolean(a && a.teamId !== null && a.teamId === b.teamId);
  }

  private detonateBomb(prop: PropEntity): void {
    const bp = prop.body.translation();
    this.emitEvent('explosion', { x: bp.x, y: bp.y + 0.4, z: bp.z }, 1.9, {
      attackerId: prop.ownerId ?? undefined,
      label: 'BOOM!',
    });

    for (const target of this.characters.values()) {
      if (target.action === 'dead') continue;
      const tp = target.body.translation();
      const dx = tp.x - bp.x;
      const dy = tp.y - bp.y;
      const dz = tp.z - bp.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > BOMB_BLAST_RADIUS) continue;

      const falloff = clamp(1 - dist / BOMB_BLAST_RADIUS, 0.35, 1.0);
      const distXZ = Math.max(0.05, Math.hypot(dx, dz));
      const attacker = prop.ownerId ? this.characters.get(prop.ownerId) ?? null : null;

      this.applyHit(
        attacker,
        target,
        {
          damage: BOMB_BLAST_DAMAGE * falloff,
          dizzy: BOMB_BLAST_DIZZY * falloff,
          impulse: {
            x: (dx / distXZ) * BOMB_BLAST_IMPULSE * falloff,
            y: BOMB_BLAST_UP_IMPULSE * falloff,
            z: (dz / distXZ) * BOMB_BLAST_IMPULSE * falloff,
          },
          kind: 'explosion',
          label: falloff > 0.6 ? '炸飞!' : undefined,
        },
        prop.isSpectatorProp
      );
    }
  }

  private updateProps(dt: number): void {
    const toRemove: string[] = [];

    for (const prop of this.props.values()) {
      prop.age += dt;
      const p = prop.body.translation();

      // Out of bounds / abyss handling (skip held or attached props)
      if (!prop.heldById && !prop.attachedToId && p.y < ABYSS_Y) {
        if (prop.isTemporary) {
          toRemove.push(prop.id);
        } else {
          prop.body.setTranslation({ ...prop.spawnPos, y: 3.5 }, true);
          prop.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
          prop.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
          prop.thrownById = null;
          prop.thrownTimer = 0;
        }
        continue;
      }

      // Temporary lifetime expiration (don't expire while actively held in a player's hands, except lit bombs!)
      if (
        prop.isTemporary &&
        prop.lifetime > 0 &&
        prop.age >= prop.lifetime &&
        (!prop.heldById || prop.kind === 'bomb')
      ) {
        toRemove.push(prop.id);
        continue;
      }

      // 1. Timed Round Bomb (3s weapon bomb or spectator bomb) fuse countdown & detonation
      if (prop.kind === 'bomb' && prop.fuseDuration > 0) {
        prop.fuseTimer = Math.max(0, prop.fuseTimer - dt);
        if (prop.fuseTimer <= 0 && !prop.triggered) {
          prop.triggered = true;
          this.detonateBomb(prop);
          toRemove.push(prop.id);
          continue;
        }
      }

      // Skip floor trap / projectile collision while held in hand or stuck to someone
      if (prop.heldById || prop.attachedToId) {
        continue;
      }

      // 2. Banana Peel slip trap
      if (prop.kind === 'banana' && !prop.triggered && prop.age > 0.28) {
        for (const target of this.characters.values()) {
          if (target.action === 'dead' || target.action === 'ko' || target.action === 'whiff_stun') {
            continue;
          }
          // Brief grace for the player who just dropped/threw the peel
          if (prop.ownerId === target.id && prop.age < 0.75) continue;
          const tp = target.body.translation();
          const distXZ = Math.hypot(tp.x - p.x, tp.z - p.z);
          if (distXZ < 0.88 && Math.abs(tp.y - p.y) < 1.05) {
            prop.triggered = true;
            this.releaseGrab(target);
            this.weaponSystem.dropWeapon(this.createWeaponBridge(), target);
            target.action = 'whiff_stun';
            target.actionTimer = BANANA_SLIP_STUN;
            target.actionDuration = BANANA_SLIP_STUN;
            target.hitSquash = 0.95;
            target.hurtTimer = 0.5;
            if (prop.ownerId && prop.ownerId !== target.id) {
              target.lastHitById = prop.ownerId;
              target.lastHitTimer = 6.0;
            }
            const tlv = target.body.linvel();
            const spd = Math.max(2.5, Math.hypot(tlv.x, tlv.z));
            const sx = Math.hypot(tlv.x, tlv.z) > 0.2 ? tlv.x / spd : Math.sin(target.yaw);
            const sz = Math.hypot(tlv.x, tlv.z) > 0.2 ? tlv.z / spd : Math.cos(target.yaw);
            target.body.applyImpulse({ x: sx * 76, y: 46, z: sz * 76 }, true);
            target.body.applyTorqueImpulse(
              { x: -sz * 28 + (Math.random() - 0.5) * 12, y: 12, z: sx * 28 + (Math.random() - 0.5) * 12 },
              true
            );
            const slipV = target.body.linvel();
            const slipH = Math.hypot(slipV.x, slipV.z);
            if (slipH > 6.5 || slipV.y > 4.5) {
              const s = slipH > 6.5 ? 6.5 / slipH : 1;
              target.body.setLinvel({ x: slipV.x * s, y: Math.min(slipV.y, 4.5), z: slipV.z * s }, true);
            }
            this.emitEvent('slip', { x: tp.x, y: tp.y + 0.5, z: tp.z }, 1.15, {
              attackerId: prop.ownerId ?? undefined,
              targetId: target.id,
              label: '🍌 滑倒啦!',
            });
            this.onStatEvent?.({
              type: 'slip',
              attackerId: prop.ownerId,
              targetId: target.id,
              isSpectator: prop.isSpectatorProp,
            });
            toRemove.push(prop.id);
            break;
          }
        }
        if (prop.triggered) continue;
      }

      // 3. Thrown Weapon / Salted Fish / Crate / Ball Mid-Air Impact!
      if (prop.thrownTimer > 0) {
        prop.thrownTimer = Math.max(0, prop.thrownTimer - dt);
        const lv = prop.body.linvel();
        const speed = Math.hypot(lv.x, lv.y, lv.z);
        const minSpeed = prop.kind === 'salted_fish' ? 2.2 : 3.8;
        if (speed > minSpeed) {
          for (const target of this.characters.values()) {
            if (target.id === prop.thrownById || target.action === 'dead') continue;
            const tp = target.body.translation();
            const d = Math.hypot(tp.x - p.x, tp.y + 0.15 - p.y, tp.z - p.z);
            if (d < prop.radius + CHAR_TORSO_RADIUS + 0.32) {
              if (isWeaponKind(prop.kind)) {
                this.weaponSystem.handleThrownWeaponImpact(
                  this.createWeaponBridge(),
                  prop,
                  target,
                  lv
                );
              } else {
                const dirLen = Math.max(0.01, Math.hypot(lv.x, lv.z));
                const dirX = lv.x / dirLen;
                const dirZ = lv.z / dirLen;
                const attacker = prop.thrownById ? this.characters.get(prop.thrownById) ?? null : null;
                // Dampen prop & residual rigidbody push to prevent double-impulse stacking
                prop.body.setLinvel({ x: -lv.x * 0.18, y: 2.2, z: -lv.z * 0.18 }, true);
                prop.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
                const tv = target.body.linvel();
                const along = tv.x * dirX + tv.z * dirZ;
                if (along > 2.0) {
                  const trim = along - 2.0;
                  target.body.setLinvel({ x: tv.x - dirX * trim, y: Math.min(tv.y, 1.5), z: tv.z - dirZ * trim }, true);
                }
                this.applyHit(attacker, target, {
                  damage: 8,
                  dizzy: 38,
                  impulse: {
                    x: dirX * 82,
                    y: 30,
                    z: dirZ * 82,
                  },
                  kind: 'punch',
                  label: 'BONK!',
                });
                prop.thrownTimer = 0;
                prop.thrownById = null;
              }
              break;
            }
          }
        }
      }
    }

    for (const id of toRemove) {
      this.removeProp(id);
    }
  }

  private isPressed(c: CharacterEntity, flag: number): boolean {
    return (c.input.flags & flag) !== 0;
  }

  private justPressed(c: CharacterEntity, flag: number): boolean {
    return (c.input.flags & flag) !== 0 && (c.prevFlags & flag) === 0;
  }

  private justReleased(c: CharacterEntity, flag: number): boolean {
    return (c.input.flags & flag) === 0 && (c.prevFlags & flag) !== 0;
  }

  private consumeStamina(c: CharacterEntity, amount: number): boolean {
    if (this.activeMutator === 'infinite_espresso') {
      c.stamina = MAX_STAMINA;
      c.exhaustTimer = 0;
      c.staminaRegenDelay = 0;
      return true;
    }
    if (c.exhaustTimer > 0) return false;
    c.stamina = Math.max(0, c.stamina - amount);
    c.staminaRegenDelay = STAMINA_REGEN_DELAY;
    if (c.stamina <= 0.01) {
      c.stamina = 0;
      c.exhaustTimer = EXHAUST_LOCKOUT;
      return false;
    }
    return true;
  }

  private checkGrounded(c: CharacterEntity): { grounded: boolean; groundY: number } {
    const pos = c.body.translation();
    const standHeight = this.getStandHeight();
    const pad = CHAR_TORSO_RADIUS * this.getMutatorBodyScale() * 0.72;

    if (this.stageMode === 'podium') {
      // Check standing on top of any of the 3 stepped podium blocks first!
      for (const b of PODIUM_BLOCKS) {
        if (
          Math.abs(pos.x - b.x) <= b.halfX + pad &&
          Math.abs(pos.z - b.z) <= b.halfZ + pad &&
          pos.y >= b.height + 0.18 &&
          pos.y <= b.height + standHeight + 0.26
        ) {
          return { grounded: true, groundY: b.height };
        }
      }
      // Check main podium stage floor
      if (
        Math.abs(pos.x) <= PODIUM_STAGE_HALF_X + pad &&
        Math.abs(pos.z) <= PODIUM_STAGE_HALF_Z + pad &&
        pos.y >= 0.2 &&
        pos.y <= standHeight + 0.24
      ) {
        return { grounded: true, groundY: 0 };
      }
    } else if (this.mapId === 'broken_ice') {
      const iceGround = this.brokenIceMap.checkGrounded(pos, standHeight);
      if (iceGround.grounded) return iceGround;
    } else if (this.mapId === 'office_desk') {
      const deskGround = this.officeDeskMap.checkGrounded(pos, standHeight);
      if (deskGround.grounded) return deskGround;
    } else if (this.mapId === 'black_hole') {
      const bhGround = this.blackHoleMap.checkGrounded(pos, standHeight);
      if (bhGround.grounded) return bhGround;
    } else {
      // Simple & ultra-reliable geometric check against cliffside arena
      const onDeckXZ =
        Math.abs(pos.x) <= ARENA_HALF_SIZE + pad &&
        Math.abs(pos.z) <= ARENA_HALF_SIZE + pad;

      if (onDeckXZ && pos.y >= ARENA_TOP_Y + 0.2 && pos.y <= ARENA_TOP_Y + standHeight + 0.24) {
        return { grounded: true, groundY: ARENA_TOP_Y };
      }
    }

    // Raycast fallback for standing on top of props or corner bollards
    const ray = new RAPIER.Ray(
      { x: pos.x, y: pos.y - 0.1, z: pos.z },
      { x: 0, y: -1, z: 0 }
    );
    const maxToi = standHeight + 0.16;
    const hit = this.world.castRay(
      ray,
      maxToi,
      true,
      undefined,
      makeCollisionGroups(GROUP_CHAR_BODY, GROUP_WORLD | GROUP_PROP),
      c.torsoCollider
    );
    if (hit) {
      return { grounded: true, groundY: pos.y - 0.1 - hit.timeOfImpact };
    }
    return { grounded: false, groundY: -100 };
  }

  private findGrabberOf(targetId: string): CharacterEntity | null {
    for (const c of this.characters.values()) {
      if (c.grabKind === 'character' && c.grabTargetId === targetId) {
        return c;
      }
    }
    return null;
  }

  private updateCharacterPreStep(c: CharacterEntity, dt: number): void {
    // Decrement timers
    c.jumpCooldown = Math.max(0, c.jumpCooldown - dt);
    c.punchCooldown = Math.max(0, c.punchCooldown - dt);
    c.kickCooldown = Math.max(0, c.kickCooldown - dt);
    c.headbuttCooldown = Math.max(0, c.headbuttCooldown - dt);
    c.rollCooldown = Math.max(0, c.rollCooldown - dt);
    c.immuneTimer = Math.max(0, c.immuneTimer - dt);
    c.hurtTimer = Math.max(0, c.hurtTimer - dt);
    c.hitSquash = Math.max(0, c.hitSquash - dt * 4.5);
    c.exhaustTimer = Math.max(0, c.exhaustTimer - dt);
    c.mashCooldown = Math.max(0, c.mashCooldown - dt);
    c.hulkTimer = Math.max(0, c.hulkTimer - dt);
    c.freezeImmuneTimer = Math.max(0, c.freezeImmuneTimer - dt);
    c.taseContagionImmuneTimer = Math.max(0, c.taseContagionImmuneTimer - dt);
    c.emoteCooldown = Math.max(0, c.emoteCooldown - dt);
    c.ledgeCoyoteTimer = Math.max(0, c.ledgeCoyoteTimer - dt);
    c.ledgeGrabBufferTimer = Math.max(0, c.ledgeGrabBufferTimer - dt);
    if (c.ledgeCoyoteTimer <= 0) {
      c.lastNearLedge = null;
    }
    if (c.lastHitTimer > 0) {
      c.lastHitTimer = Math.max(0, c.lastHitTimer - dt);
      if (c.lastHitTimer === 0) c.lastHitById = null;
    }

    // Dead / respawn loop (autoRespawn is false during Last Stand fighting!)
    if (c.action === 'dead') {
      if (this.autoRespawn) {
        c.respawnTimer -= dt;
        if (c.respawnTimer <= 0) {
          this.respawnCharacter(c.id);
        }
      }
      return;
    }

    const pos = c.body.translation();

    // Abyss / Shredder / Reactor Abyss / ring-out check
    if (this.stageMode === 'arena' && this.mapId === 'office_desk' && pos.y < OFFICE_SHREDDER_Y) {
      this.eliminateCharacter(c, 'shredder', '📄 碎纸机粉碎!');
      return;
    }
    if (this.stageMode === 'arena' && this.mapId === 'black_hole' && pos.y < BLACK_HOLE_ABYSS_Y) {
      this.eliminateCharacter(c, 'ringout', '🌌 坠入反应堆深渊!');
      return;
    }
    if (pos.y < ABYSS_Y || c.hp <= 0) {
      this.eliminateCharacter(c, 'ringout', 'OUT!');
      return;
    }

    // Ground check
    const groundInfo = this.checkGrounded(c);
    c.grounded = groundInfo.grounded && c.grabKind !== 'ledge';

    // When inputLocked (e.g., 3-2-1 round intro), keep standing neatly upright without moving/attacking
    if (this.inputLocked) {
      c.body.setLinearDamping(3.5);
      c.body.setAngularDamping(3.5);
      this.applyUprightPD(c, dt, 0, 0);
      return;
    }

    // Stamina regen (or Infinite Espresso lock at 100%)
    if (this.activeMutator === 'infinite_espresso') {
      c.stamina = MAX_STAMINA;
      c.exhaustTimer = 0;
      c.staminaRegenDelay = 0;
    } else if (c.staminaRegenDelay > 0) {
      c.staminaRegenDelay = Math.max(0, c.staminaRegenDelay - dt);
    } else if (c.stamina < MAX_STAMINA) {
      c.stamina = Math.min(MAX_STAMINA, c.stamina + STAMINA_REGEN_RATE * dt);
    }

    // Dizzy decay when awake
    if (c.action !== 'ko') {
      if (c.dizzyDecayDelay > 0) {
        c.dizzyDecayDelay = Math.max(0, c.dizzyDecayDelay - dt);
      } else if (c.dizzy > 0) {
        c.dizzy = Math.max(0, c.dizzy - DIZZY_DECAY_RATE * dt);
      }
    }

    // Struggle / mash detection when KO'd, grabbed, or stuck with a toilet plunger!
    const grabber = this.findGrabberOf(c.id);
    const mashPressed =
      this.justPressed(c, InputFlags.JUMP) || this.justPressed(c, InputFlags.PUNCH);

    // Check if stuck with a plunger -> mashing pops it off!
    let stuckPlunger: PropEntity | null = null;
    for (const p of this.props.values()) {
      if (p.kind === 'plunger' && p.attachedToId === c.id) {
        stuckPlunger = p;
        break;
      }
    }
    if (stuckPlunger && mashPressed && c.mashCooldown <= 0) {
      c.struggleMeter += 0.28;
      c.mashPulse++;
      c.mashCooldown = 0.08;
      if (c.struggleMeter >= 1.0) {
        c.struggleMeter = 0;
        this.weaponSystem.detachPlunger(this.createWeaponBridge(), stuckPlunger, true);
      }
    }

    // Smooth parabolic mantle arc over cliff rim (replaces jarring instant teleport!)
    if (c.mantleTimer > 0 && c.mantleStart && c.mantleEnd && c.mantleNormal) {
      c.mantleTimer = Math.max(0, c.mantleTimer - dt);
      const u = clamp(1 - c.mantleTimer / Math.max(0.05, c.mantleDuration), 0, 1);
      const horizEase = 1 - Math.pow(1 - u, 2);
      const arcPeak = Math.sin(u * Math.PI) * 0.62;
      const nextPos: Vec3 = {
        x: lerp(c.mantleStart.x, c.mantleEnd.x, horizEase),
        y: lerp(c.mantleStart.y, c.mantleEnd.y, u) + arcPeak,
        z: lerp(c.mantleStart.z, c.mantleEnd.z, horizEase),
      };
      c.body.setTranslation(nextPos, true);
      c.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      this.applyUprightPD(c, dt, 0.25 * (1 - u), 0);
      if (c.mantleTimer <= 0) {
        c.body.setLinvel(
          { x: -c.mantleNormal.x * 2.2, y: 0.6, z: -c.mantleNormal.z * 2.2 },
          true
        );
        c.mantleStart = null;
        c.mantleEnd = null;
        c.mantleNormal = null;
        c.action = 'idle';
      }
      return;
    }

    // Frozen into a square ice cube (1.7s Freeze Gun with 3 active counterplay escapes!)
    if (c.frozenTimer > 0) {
      // Counterplay 3: Falling off platform edge + pressing Grab/Jump auto-shatters ice for Ledge Grab!
      if (
        !c.grounded &&
        pos.y < -0.1 &&
        c.chillRatio < 0.95 &&
        (this.isPressed(c, InputFlags.GRAB) || this.justPressed(c, InputFlags.JUMP))
      ) {
        this.unfreezeCharacter(c, 'cliff');
        c.ledgeGrabBufferTimer = LEDGE_COYOTE_WINDOW;
        // Fall through immediately so updateGrabSystem catches the ledge on this tick!
      } else {
        c.frozenTimer = Math.max(0, c.frozenTimer - dt);
        c.action = 'frozen';
        c.torsoCollider.setFriction(0.2);
        c.torsoCollider.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Average);
        c.headCollider.setFriction(0.2);
        c.headCollider.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Average);
        c.body.setLinearDamping(0.95);
        c.body.setAngularDamping(2.0);

        // Counterplay 1: Mash Space / Attack to rattle & shatter ice (-0.25s per press)!
        if (mashPressed && c.mashCooldown <= 0 && c.chillRatio < 0.95) {
          c.frozenTimer = Math.max(0, c.frozenTimer - FREEZE_MASH_REDUCTION);
          c.mashPulse++;
          c.mashCooldown = 0.08;
          c.hitSquash = 0.48;
          c.body.applyTorqueImpulse(
            {
              x: (Math.random() - 0.5) * 14,
              y: (Math.random() - 0.5) * 18,
              z: (Math.random() - 0.5) * 14,
            },
            true
          );
          c.body.applyImpulse({ x: 0, y: 16, z: 0 }, true);
        }

        // Keep ice cube upright
        this.applyUprightPD(c, dt, 0, 0);

        if (c.frozenTimer <= 0) {
          this.unfreezeCharacter(c, mashPressed ? 'mash' : 'expire');
        }
        return;
      }
    }

    // Tased high-frequency twitching paralysis (1.6s) + Mash Recovery + Chain-Shock Contagion!
    if (c.tasedTimer > 0) {
      c.tasedTimer = Math.max(0, c.tasedTimer - dt);
      c.action = 'tased';
      c.body.setLinearDamping(2.2);
      c.body.setAngularDamping(1.6);

      // Mashing Space / Attack slightly accelerates recovery
      if (mashPressed && c.mashCooldown <= 0) {
        c.tasedTimer = Math.max(0, c.tasedTimer - TASER_MASH_REDUCTION);
        c.mashPulse++;
        c.mashCooldown = 0.08;
      }

      // Hilarious high-frequency electrical spasm jitter!
      const spasm = Math.sin(this.tickCount * 1.9) * 28;
      c.body.applyTorqueImpulse(
        {
          x: (Math.random() - 0.5) * 38 + spasm * 0.4,
          y: (Math.random() - 0.5) * 24,
          z: (Math.random() - 0.5) * 38 - spasm * 0.4,
        },
        true
      );
      if (this.tickCount % 6 === 0 && c.grounded) {
        c.body.applyImpulse({ x: (Math.random() - 0.5) * 12, y: 24, z: (Math.random() - 0.5) * 12 }, true);
      }

      // Comedy Chain-Shock Contagion: touching awake nearby players (< 0.95m) zaps them for 0.8s!
      for (const other of this.characters.values()) {
        if (
          other.id === c.id ||
          other.action === 'dead' ||
          other.action === 'ko' ||
          other.tasedTimer > 0 ||
          other.frozenTimer > 0 ||
          other.taseContagionImmuneTimer > 0
        ) {
          continue;
        }
        const op = other.body.translation();
        const dist = Math.hypot(op.x - pos.x, op.y - pos.y, op.z - pos.z);
        if (dist < TASER_CONTAGION_RANGE) {
          this.setCharacterTased(other, TASER_CONTAGION_DURATION, c);
          this.emitEvent('taser_zap', { x: pos.x, y: pos.y + 0.35, z: pos.z }, 1.0, {
            attackerId: c.id,
            targetId: other.id,
            tx: op.x,
            ty: op.y + 0.35,
            tz: op.z,
            label: '⚡ 连电啦!',
          });
        }
      }

      if (c.tasedTimer <= 0) {
        c.action = 'idle';
        c.body.setLinearDamping(2.35);
        c.body.setAngularDamping(3.0);
      }
      return;
    }

    if (c.action === 'ko') {
      // 100% limp ragdoll! No upright torque; weighty damping so KO'd bodies settle on the arena!
      c.body.setLinearDamping(1.1);
      c.body.setAngularDamping(1.2);
      c.koTimer -= dt;

      if (mashPressed && c.mashCooldown <= 0) {
        c.koTimer -= KO_MASH_REDUCTION;
        c.mashPulse++;
        c.mashCooldown = 0.08;
        // Hilarious squirm wiggle impulse!
        c.body.applyTorqueImpulse(
          {
            x: (Math.random() - 0.5) * 8.0,
            y: (Math.random() - 0.5) * 8.0,
            z: (Math.random() - 0.5) * 8.0,
          },
          true
        );
        c.body.applyImpulse({ x: 0, y: 20, z: 0 }, true);
      }

      if (c.koTimer <= 0) {
        // Wake up!
        c.action = 'idle';
        c.dizzy = 0;
        c.koTimer = 0;
        c.immuneTimer = KO_WAKE_IMMUNITY;
        c.body.setLinearDamping(2.35);
        c.body.setAngularDamping(3.0);
        // If someone is carrying us when we wake up, break free with a pop!
        if (grabber) {
          this.releaseGrab(grabber);
          grabber.body.applyImpulse({ x: 0, y: 36, z: 0 }, true);
        }
        c.body.applyImpulse({ x: 0, y: 58, z: 0 }, true);
        this.emitEvent('wake', pos, 0.9, { targetId: c.id, label: '醒了!' });
      }
      return;
    }

    // If awake and grabbed by someone, mashing breaks free!
    if (grabber && mashPressed && c.mashCooldown <= 0) {
      c.struggleMeter += 0.34;
      c.mashPulse++;
      c.mashCooldown = 0.08;
      if (c.struggleMeter >= 1.0) {
        c.struggleMeter = 0;
        this.releaseGrab(grabber);
        const gp = grabber.body.translation();
        const dx = pos.x - gp.x;
        const dz = pos.z - gp.z;
        const d = Math.max(0.01, Math.hypot(dx, dz));
        c.body.applyImpulse({ x: (dx / d) * 72, y: 40, z: (dz / d) * 72 }, true);
        grabber.body.applyImpulse({ x: (-dx / d) * 52, y: 20, z: (-dz / d) * 52 }, true);
      }
    } else if (!grabber) {
      c.struggleMeter = Math.max(0, c.struggleMeter - dt * 0.6);
    }

    // Whiff stun (missed dropkick self-flop!)
    if (c.action === 'whiff_stun') {
      c.body.setLinearDamping(1.05);
      c.body.setAngularDamping(1.2);
      c.actionTimer -= dt;
      if (c.actionTimer <= 0) {
        c.action = 'idle';
        c.body.setLinearDamping(2.35);
        c.body.setAngularDamping(3.0);
        c.body.applyImpulse({ x: 0, y: 42, z: 0 }, true);
      }
      return;
    }

    // Ensure hefty grounded grip when awake (slippery yet controllable on Broken Ice!)
    const onIce = this.stageMode === 'arena' && this.mapId === 'broken_ice' && c.grounded;
    c.body.setLinearDamping(onIce ? 0.38 : c.grounded ? 2.35 : 0.85);
    c.body.setAngularDamping(3.0);

    // Handle active grab / weapon throw-charge / ledge climb / lift-and-throw
    this.updateGrabSystem(c, dt);

    // If hanging on ledge, skip normal locomotion (climbing handled inside updateGrabSystem)
    if (c.grabKind === 'ledge') {
      this.applyUprightPD(c, dt, 0.15, 0);
      return;
    }

    // If hugging an iron chain anchor pillar, hold steady (allow Headbutt tap to break off & knock rivals!)
    if (c.grabKind === 'anchor') {
      if (
        this.justPressed(c, InputFlags.HEADBUTT) &&
        c.headbuttCooldown <= 0 &&
        c.stamina >= 6 &&
        c.exhaustTimer <= 0
      ) {
        this.handleActionInputs(c);
      } else {
        this.applyUprightPD(c, dt, 0.14, 0);
        return;
      }
    }

    // Handle active timed actions (punch, weapon_swing, kick, dropkick, headbutt, roll)
    this.updateActiveCombatAction(c, dt);

    // Handle new action triggers if not locked in a strike/roll
    const inLockedMove =
      c.action === 'dropkick' ||
      c.action === 'headbutt' ||
      c.action === 'roll' ||
      c.action === 'weapon_swing';

    if (!inLockedMove) {
      this.handleActionInputs(c);
    }

    // Locomotion & facing
    this.updateLocomotion(c, dt, groundInfo);
  }

  private handleActionInputs(c: CharacterEntity): void {
    const isLifting = c.action === 'lift';
    const isGrabbingEntity = c.grabKind === 'character' || c.grabKind === 'prop';

    // Jump
    if (this.justPressed(c, InputFlags.JUMP) && c.grounded && c.jumpCooldown <= 0 && !isLifting) {
      const lv = c.body.linvel();
      c.body.setLinvel({ x: lv.x, y: JUMP_SPEED, z: lv.z }, true);
      c.jumpCooldown = JUMP_COOLDOWN;
      c.grounded = false;
      c.hitSquash = 0.55;
    }

    // Roll (dodge forward)
    if (
      this.justPressed(c, InputFlags.ROLL) &&
      c.rollCooldown <= 0 &&
      !isGrabbingEntity &&
      c.stamina >= 6 &&
      c.exhaustTimer <= 0
    ) {
      this.consumeStamina(c, ROLL_STAMINA);
      const fwd = forwardFromYaw(c.yaw);
      const lv = c.body.linvel();
      c.body.setLinvel(
        { x: fwd.x * ROLL_SPEED, y: Math.max(lv.y, 2.8), z: fwd.z * ROLL_SPEED },
        true
      );
      c.action = 'roll';
      c.actionTimer = ROLL_DURATION;
      c.actionDuration = ROLL_DURATION;
      c.rollCooldown = ROLL_COOLDOWN;
      c.actionHitApplied = false;
      this.emitEvent('roll', c.body.translation(), 0.7, { attackerId: c.id });
      return;
    }

    // Headbutt (close-range guard & grab breaker)
    if (
      this.justPressed(c, InputFlags.HEADBUTT) &&
      c.headbuttCooldown <= 0 &&
      !isLifting &&
      c.stamina >= 6 &&
      c.exhaustTimer <= 0
    ) {
      this.releaseGrab(c);
      this.consumeStamina(c, HEADBUTT_STAMINA);
      const fwd = forwardFromYaw(c.yaw);
      const lv = c.body.linvel();
      c.body.setLinvel(
        { x: fwd.x * HEADBUTT_LUNGE, y: Math.max(lv.y, 2.1), z: fwd.z * HEADBUTT_LUNGE },
        true
      );
      c.action = 'headbutt';
      c.actionTimer = HEADBUTT_ACTIVE;
      c.actionDuration = HEADBUTT_ACTIVE;
      c.headbuttCooldown = HEADBUTT_COOLDOWN;
      c.actionHitApplied = false;
      this.emitEvent('swing', c.body.translation(), 0.4, { attackerId: c.id });
      return;
    }

    // Dropkick (airborne kick or sprinting kick -> jump+dropkick!) vs Ground Kick
    if (this.justPressed(c, InputFlags.KICK) && c.kickCooldown <= 0 && !isGrabbingEntity) {
      const sprinting = this.isPressed(c, InputFlags.SPRINT) && c.stamina > 8;
      const shouldDropkick = !c.grounded || sprinting;

      if (shouldDropkick && c.exhaustTimer <= 0 && c.stamina >= 8) {
        this.consumeStamina(c, DROPKICK_STAMINA);
        const fwd = forwardFromYaw(c.yaw);
        const boost = sprinting ? 1.2 : 1.0;
        c.body.setLinvel(
          {
            x: fwd.x * DROPKICK_LAUNCH_FORWARD * boost,
            y: Math.max(c.body.linvel().y + 1.4, DROPKICK_LAUNCH_UP),
            z: fwd.z * DROPKICK_LAUNCH_FORWARD * boost,
          },
          true
        );
        c.action = 'dropkick';
        c.actionTimer = DROPKICK_ACTIVE;
        c.actionDuration = DROPKICK_ACTIVE;
        c.kickCooldown = DROPKICK_COOLDOWN;
        c.actionHitApplied = false;
        c.grounded = false;
        this.emitEvent('swing', c.body.translation(), 0.5, { attackerId: c.id });
        return;
      } else if (c.grounded && c.exhaustTimer <= 0) {
        this.consumeStamina(c, GROUND_KICK_STAMINA);
        c.action = 'ground_kick';
        c.actionTimer = 0.22;
        c.actionDuration = 0.22;
        c.kickCooldown = GROUND_KICK_COOLDOWN;
        c.actionHitApplied = false;
        const fwd = forwardFromYaw(c.yaw);
        c.body.applyImpulse({ x: fwd.x * 40, y: 12, z: fwd.z * 40 }, true);
        return;
      }
    }

    // Punch OR Equipped Weapon Use (skipped if currently grabbing/charging a throw)
    if (
      this.justPressed(c, InputFlags.PUNCH) &&
      c.punchCooldown <= 0 &&
      !isGrabbingEntity &&
      !this.isPressed(c, InputFlags.GRAB) &&
      c.action !== 'punch_l' &&
      c.action !== 'punch_r' &&
      c.action !== 'weapon_swing'
    ) {
      if (c.heldWeaponId) {
        this.weaponSystem.triggerWeaponUse(this.createWeaponBridge(), c);
        return;
      }

      c.action = c.nextPunchLeft ? 'punch_l' : 'punch_r';
      c.nextPunchLeft = !c.nextPunchLeft;
      c.actionTimer = PUNCH_WINDUP + PUNCH_ACTIVE;
      c.actionDuration = PUNCH_WINDUP + PUNCH_ACTIVE;
      c.punchCooldown = PUNCH_COOLDOWN;
      c.actionHitApplied = false;

      // Subtle forward momentum step on punch + airy whoosh SFX
      const fwd = forwardFromYaw(c.yaw);
      c.body.applyImpulse({ x: fwd.x * 24, y: 0, z: fwd.z * 24 }, true);
      this.emitEvent('swing', c.body.translation(), 0.35, { attackerId: c.id });
    }
  }

  private updateActiveCombatAction(c: CharacterEntity, dt: number): void {
    if (
      c.action !== 'punch_l' &&
      c.action !== 'punch_r' &&
      c.action !== 'weapon_swing' &&
      c.action !== 'ground_kick' &&
      c.action !== 'dropkick' &&
      c.action !== 'headbutt' &&
      c.action !== 'roll'
    ) {
      return;
    }

    c.actionTimer -= dt;
    const elapsed = c.actionDuration - c.actionTimer;

    // Active hitbox checks
    if (!c.actionHitApplied) {
      if (c.action === 'weapon_swing' && elapsed >= 0.06) {
        const hit = this.weaponSystem.performMeleeWeaponHit(this.createWeaponBridge(), c);
        if (hit) c.actionHitApplied = true;
      } else if ((c.action === 'punch_l' || c.action === 'punch_r') && elapsed >= PUNCH_WINDUP) {
        const hit = this.performMeleeHitCheck(c, {
          range: PUNCH_RANGE,
          coneCos: 0.25,
          damage: PUNCH_DAMAGE,
          dizzy: PUNCH_DIZZY,
          impulseMag: PUNCH_IMPULSE,
          upImpulse: 20,
          canHeadshotCrit: true,
          breaksGrab: false,
          eventKind: 'punch',
        });
        if (hit) c.actionHitApplied = true;
      } else if (c.action === 'ground_kick' && elapsed >= 0.06) {
        const hit = this.performMeleeHitCheck(c, {
          range: GROUND_KICK_RANGE,
          coneCos: 0.2,
          damage: GROUND_KICK_DAMAGE,
          dizzy: GROUND_KICK_DIZZY,
          impulseMag: GROUND_KICK_IMPULSE,
          upImpulse: 28,
          canHeadshotCrit: false,
          breaksGrab: false,
          eventKind: 'kick',
        });
        if (hit) c.actionHitApplied = true;
      } else if (c.action === 'headbutt' && elapsed >= 0.05) {
        const bhMult = this.activeMutator === 'big_head' ? BIG_HEAD_HEADBUTT_MULT : 1.0;
        const hit = this.performMeleeHitCheck(c, {
          range: HEADBUTT_RANGE * bhMult,
          coneCos: 0.15,
          damage: HEADBUTT_DAMAGE * bhMult,
          dizzy: HEADBUTT_DIZZY * bhMult,
          impulseMag: HEADBUTT_IMPULSE * bhMult,
          upImpulse: 32 * (this.activeMutator === 'big_head' ? 1.25 : 1.0),
          canHeadshotCrit: false,
          breaksGrab: true,
          eventKind: 'headbutt',
        });
        if (hit) c.actionHitApplied = true;
      } else if (c.action === 'dropkick' && elapsed >= 0.04) {
        const hit = this.performMeleeHitCheck(c, {
          range: 1.55,
          coneCos: 0.1,
          damage: DROPKICK_DAMAGE,
          dizzy: DROPKICK_DIZZY,
          impulseMag: DROPKICK_HIT_IMPULSE,
          upImpulse: 50,
          canHeadshotCrit: false,
          breaksGrab: true,
          eventKind: 'dropkick',
        });
        if (hit) {
          c.actionHitApplied = true;
          // Clean martial arts bounce-back when dropkick connects!
          const fwd = forwardFromYaw(c.yaw);
          c.body.setLinvel({ x: -fwd.x * 3.0, y: 4.5, z: -fwd.z * 3.0 }, true);
          c.action = 'idle';
          c.actionTimer = 0;
          return;
        }
      }
    }

    // End of action
    if (c.actionTimer <= 0) {
      if (c.action === 'dropkick' && !c.actionHitApplied) {
        // Missed dropkick -> hilarious 1.0s self ragdoll flop!
        c.action = 'whiff_stun';
        c.actionTimer = DROPKICK_WHIFF_STUN;
        c.actionDuration = DROPKICK_WHIFF_STUN;
        c.hitSquash = 0.9;
        this.emitEvent('whiff', c.body.translation(), 0.9, {
          targetId: c.id,
          label: '啪叽!',
        });
        this.onStatEvent?.({ type: 'whiff', playerId: c.id });
      } else {
        c.action = 'idle';
      }
    }
  }

  private performMeleeHitCheck(
    attacker: CharacterEntity,
    cfg: {
      range: number;
      coneCos: number;
      damage: number;
      dizzy: number;
      impulseMag: number;
      upImpulse: number;
      canHeadshotCrit: boolean;
      breaksGrab: boolean;
      eventKind: CombatEventKind;
    }
  ): boolean {
    const ap = attacker.body.translation();
    const fwd = forwardFromYaw(attacker.yaw);
    let hitSomething = false;

    // Check characters
    const sumoReachBonus = (this.getMutatorBodyScale() - 1) * 0.42;
    const sumoImpulseMult = this.activeMutator === 'giant_sumo' ? 1.12 : 1.0;
    for (const target of this.characters.values()) {
      if (target.id === attacker.id || target.action === 'dead') continue;
      const tp = target.body.translation();
      const dx = tp.x - ap.x;
      const dy = tp.y - ap.y;
      const dz = tp.z - ap.z;
      const distXZ = Math.hypot(dx, dz);
      const dist3D = Math.hypot(dx, dy, dz);
      if (dist3D > cfg.range + CHAR_TORSO_RADIUS + sumoReachBonus) continue;

      const dirX = distXZ > 0.001 ? dx / distXZ : fwd.x;
      const dirZ = distXZ > 0.001 ? dz / distXZ : fwd.z;
      const dot = dirX * fwd.x + dirZ * fwd.z;
      if (distXZ > 0.55 && dot < cfg.coneCos) continue;

      // Roll dodge gives small evasion window against punches
      if (target.action === 'roll' && cfg.eventKind === 'punch' && distXZ > 0.85) {
        continue;
      }

      let isCrit = false;
      if (cfg.canHeadshotCrit) {
        // Higher chance if attacker is slightly elevated, or 75% in 【🤯 大头娃娃局】!
        const chance =
          this.activeMutator === 'big_head'
            ? BIG_HEAD_CRIT_CHANCE
            : ap.y >= tp.y - 0.15
              ? PUNCH_HEADSHOT_CRIT_CHANCE
              : 0.2;
        isCrit = Math.random() < chance;
      }

      const mult = isCrit ? PUNCH_HEADSHOT_MULT : 1.0;
      const impMult = (isCrit ? 1.35 : 1.0) * sumoImpulseMult;

      const hulkMult = attacker.hulkTimer > 0 ? HULK_IMPULSE_MULT : 1.0;

      if (cfg.breaksGrab) {
        this.releaseGrab(target);
        // Headbutt & dropkick also knock weapons out of opponent's hands!
        if (cfg.eventKind === 'headbutt' && target.heldWeaponId && Math.random() < 0.72) {
          this.weaponSystem.dropWeapon(this.createWeaponBridge(), target);
        }
        if (target.grabTargetId === attacker.id) {
          this.releaseGrab(target);
        }
      }

      const label = isCrit
        ? Math.random() < 0.5
          ? '暴击!'
          : 'BONK!'
        : cfg.eventKind === 'dropkick'
          ? '飞踢 POW!'
          : cfg.eventKind === 'headbutt'
            ? 'BONK!'
            : cfg.eventKind === 'kick'
              ? '啪!'
              : Math.random() < 0.55
                ? '啪!'
                : undefined;

      this.applyHit(attacker, target, {
        damage: cfg.damage * mult,
        dizzy: cfg.dizzy * mult,
        impulse: {
          x: dirX * cfg.impulseMag * impMult * hulkMult,
          y: cfg.upImpulse * (isCrit ? 1.15 : 1.0) * Math.min(1.25, hulkMult),
          z: dirZ * cfg.impulseMag * impMult * hulkMult,
        },
        kind: isCrit ? 'crit' : cfg.eventKind,
        label,
      });
      hitSomething = true;
    }

    // Check props & airdrop crates too!
    for (const prop of Array.from(this.props.values())) {
      if (prop.heldById) continue;
      const pp = prop.body.translation();
      const dx = pp.x - ap.x;
      const dy = pp.y - ap.y;
      const dz = pp.z - ap.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > cfg.range + prop.radius + 0.25) continue;
      const distXZ = Math.max(0.01, Math.hypot(dx, dz));
      const dot = (dx / distXZ) * fwd.x + (dz / distXZ) * fwd.z;
      if (distXZ > 0.5 && dot < cfg.coneCos) continue;

      if (prop.kind === 'airdrop_crate') {
        this.weaponSystem.popAirdropCrate(this.createWeaponBridge(), prop);
        hitSomething = true;
        continue;
      }

      prop.body.applyImpulse(
        {
          x: (dx / distXZ) * Math.min(4.8, cfg.impulseMag * 0.045),
          y: Math.min(2.4, cfg.upImpulse * 0.05),
          z: (dz / distXZ) * Math.min(4.8, cfg.impulseMag * 0.045),
        },
        true
      );
      prop.thrownById = attacker.id;
      prop.thrownTimer = 1.4;
      this.emitEvent(cfg.eventKind, pp, 0.75, { attackerId: attacker.id, label: 'BOING!' });
      hitSomething = true;
    }

    return hitSomething;
  }

  private applyHit(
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
      suppressEvent?: boolean;
    },
    isSpectator = false
  ): void {
    const tp = target.body.translation();
    target.hp = Math.max(0, target.hp - hit.damage);
    target.hurtTimer = 0.42;
    target.hitSquash = 1.0;

    if (attacker && attacker.id !== target.id) {
      target.lastHitById = attacker.id;
      target.lastHitTimer = 6.0;
    }

    const isFriendly = attacker ? this.isFriendlyPair(attacker.id, target) : false;

    // Apply physical knockback + comical tip-over torque!
    // Ice shell grants 0.55x knockback armor (resists being shoved off-map); Hulk buff grants 0.72x!
    const wasFrozen = target.frozenTimer > 0;
    const resist = wasFrozen ? 0.55 : target.hulkTimer > 0 ? 0.72 : 1.0;
    const scaledImp = {
      x: hit.impulse.x * resist,
      y: hit.impulse.y * resist,
      z: hit.impulse.z * resist,
    };
    target.body.applyImpulse(scaledImp, true);
    target.body.applyTorqueImpulse(
      {
        x: (scaledImp.z * 0.032) + (Math.random() - 0.5) * 3.0,
        y: (Math.random() - 0.5) * 3.0,
        z: (-scaledImp.x * 0.032) + (Math.random() - 0.5) * 3.0,
      },
      true
    );

    // Knockback Velocity Hard Clamp: keep fights on-arena so players KO first, then lift & throw off!
    const isHeavyKnockback =
      hit.kind === 'explosion' ||
      hit.kind === 'tomato_smash' ||
      hit.kind === 'fish_slap' ||
      hit.kind === 'dropkick';
    const hulkBonus = attacker && attacker.hulkTimer > 0 ? 0.5 : 0;
    const maxHoriz =
      (isHeavyKnockback ? MAX_KNOCKBACK_HORIZ_HEAVY : MAX_KNOCKBACK_HORIZ_NORMAL) +
      hulkBonus;
    const vAfter = target.body.linvel();
    const horizMag = Math.hypot(vAfter.x, vAfter.z);
    let clampedX = vAfter.x;
    let clampedY = Math.min(vAfter.y, MAX_KNOCKBACK_VERT);
    let clampedZ = vAfter.z;
    if (horizMag > maxHoriz) {
      const s = maxHoriz / horizMag;
      clampedX *= s;
      clampedZ *= s;
    }
    if (clampedX !== vAfter.x || clampedY !== vAfter.y || clampedZ !== vAfter.z) {
      target.body.setLinvel({ x: clampedX, y: clampedY, z: clampedZ }, true);
    }

    // Counterplay 2: Any heavy melee / dropkick / explosion shatters ice early & exempts dizzy!
    const isHeavyShatterHit =
      hit.kind === 'crit' ||
      hit.kind === 'kick' ||
      hit.kind === 'headbutt' ||
      hit.kind === 'dropkick' ||
      hit.kind === 'keyboard_smash' ||
      hit.kind === 'pan_clang' ||
      hit.kind === 'fish_slap' ||
      hit.kind === 'explosion' ||
      hit.kind === 'tomato_smash';
    let exemptDizzy = false;
    if (wasFrozen && isHeavyShatterHit) {
      this.unfreezeCharacter(target, 'shatter');
      exemptDizzy = true;
    }

    // Interrupt target grab on heavy impacts
    if (
      hit.kind === 'dropkick' ||
      hit.kind === 'headbutt' ||
      hit.kind === 'crit' ||
      hit.kind === 'explosion' ||
      hit.kind === 'fish_slap' ||
      hit.kind === 'keyboard_smash' ||
      hit.kind === 'pan_clang' ||
      hit.kind === 'tomato_smash' ||
      hit.kind === 'taser_zap' ||
      hit.kind === 'freeze_hit'
    ) {
      this.releaseGrab(target);
    }

    const intensity =
      hit.kind === 'explosion' || hit.kind === 'tomato_smash'
        ? 1.65
        : hit.kind === 'dropkick' || hit.kind === 'keyboard_smash' || hit.kind === 'pan_clang'
          ? 1.45
          : hit.kind === 'crit'
            ? 1.25
            : hit.kind === 'headbutt' || hit.kind === 'fish_slap' || hit.kind === 'coffee_scald'
              ? 1.15
              : 0.85;

    const finalLabel = isFriendly && !isSpectator && !hit.label ? '误伤友军!' : hit.label;

    if (!hit.suppressEvent) {
      this.emitEvent(hit.kind, { x: tp.x, y: tp.y + 0.55, z: tp.z }, intensity, {
        attackerId: attacker?.id,
        targetId: target.id,
        tx: hit.tx ?? tp.x + hit.impulse.x * 0.015,
        ty: hit.ty ?? tp.y + 0.55 + hit.impulse.y * 0.015,
        tz: hit.tz ?? tp.z + hit.impulse.z * 0.015,
        label: finalLabel,
      });
    }

    this.onStatEvent?.({
      type: 'hit',
      attackerId: attacker?.id ?? null,
      targetId: target.id,
      damage: hit.damage,
      isFriendly,
      isSpectator,
    });

    // Dizzy accumulation (blocked during wake immunity or when ice armor absorbs shatter!)
    if (!exemptDizzy && target.action !== 'ko' && target.immuneTimer <= 0) {
      target.dizzy = Math.min(MAX_DIZZY, target.dizzy + hit.dizzy);
      target.dizzyDecayDelay = DIZZY_DECAY_DELAY;

      if (target.dizzy >= MAX_DIZZY) {
        this.triggerKO(target, attacker);
      }
    }
  }

  private triggerKO(target: CharacterEntity, attacker: CharacterEntity | null): void {
    this.releaseGrab(target);
    this.weaponSystem.dropWeapon(this.createWeaponBridge(), target);
    target.koCount++;
    const duration = Math.min(
      KO_MAX_DURATION,
      KO_BASE_DURATION + (target.koCount - 1) * KO_EXTRA_PER_COUNT
    );
    target.action = 'ko';
    target.koDuration = duration;
    target.koTimer = duration;
    target.dizzy = MAX_DIZZY;
    target.body.setLinearDamping(1.1);
    target.body.setAngularDamping(1.2);

    const tp = target.body.translation();
    this.emitEvent('ko', { x: tp.x, y: tp.y + 0.75, z: tp.z }, 1.5, {
      attackerId: attacker?.id,
      targetId: target.id,
      label: 'KO!',
    });
    this.onStatEvent?.({
      type: 'ko',
      attackerId: attacker?.id ?? null,
      targetId: target.id,
      isFriendly: attacker ? this.isFriendlyPair(attacker.id, target) : false,
    });
  }

  private releaseGrab(c: CharacterEntity): void {
    if (c.grabJoint) {
      try {
        this.world.removeImpulseJoint(c.grabJoint, true);
      } catch {
        // Joint may already be removed if body was despawned
      }
      c.grabJoint = null;
    }
    c.grabKind = 'none';
    c.grabTargetId = null;
    c.ledgeBody = null;
    c.ledgeLocalPoint = null;
    c.ledgePoint = null;
    c.ledgeNormal = null;
    c.anchorPos = null;
    c.climbProgress = 0;
    c.throwCharge = 0;
    if (c.action === 'grab' || c.action === 'lift' || c.action === 'climb') {
      c.action = 'idle';
    }
  }

  private findNearestLedge(
    pos: Vec3
  ): { point: Vec3; normal: Vec3; dist: number; body: RAPIER.RigidBody } | null {
    if (this.stageMode === 'arena') {
      if (this.mapId === 'broken_ice') {
        return this.brokenIceMap.findNearestLedge(pos);
      }
      if (this.mapId === 'office_desk') {
        return this.officeDeskMap.findNearestLedge(pos);
      }
      if (this.mapId === 'black_hole') {
        return this.blackHoleMap.findNearestLedge(pos);
      }
    }

    if (pos.y < LEDGE_GRAB_MIN_Y || pos.y > LEDGE_GRAB_MAX_Y) return null;

    const HX = this.stageMode === 'podium' ? PODIUM_STAGE_HALF_X : ARENA_HALF_SIZE;
    const HZ = this.stageMode === 'podium' ? PODIUM_STAGE_HALF_Z : ARENA_HALF_SIZE;
    // Project onto each of the 4 edges of the cliff square
    const candidates: { point: Vec3; normal: Vec3 }[] = [
      { point: { x: HX, y: ARENA_TOP_Y - 0.05, z: clamp(pos.z, -HZ, HZ) }, normal: { x: 1, y: 0, z: 0 } },
      { point: { x: -HX, y: ARENA_TOP_Y - 0.05, z: clamp(pos.z, -HZ, HZ) }, normal: { x: -1, y: 0, z: 0 } },
      { point: { x: clamp(pos.x, -HX, HX), y: ARENA_TOP_Y - 0.05, z: HZ }, normal: { x: 0, y: 0, z: 1 } },
      { point: { x: clamp(pos.x, -HX, HX), y: ARENA_TOP_Y - 0.05, z: -HZ }, normal: { x: 0, y: 0, z: -1 } },
    ];

    let best: { point: Vec3; normal: Vec3; dist: number } | null = null;
    for (const cand of candidates) {
      const d = Math.hypot(pos.x - cand.point.x, pos.z - cand.point.z);
      if (!best || d < best.dist) {
        best = { point: cand.point, normal: cand.normal, dist: d };
      }
    }
    if (!best || best.dist > LEDGE_GRAB_MARGIN) return null;

    // Only allow ledge grab when outside or right on the cliff rim and falling/low
    const outsideAmount = Math.max(Math.abs(pos.x) - HX, Math.abs(pos.z) - HZ);
    if (outsideAmount < -0.45 && pos.y > 0.25) return null;

    return { ...best, body: this.arenaBody };
  }

  /** Forgiving 0.25s coyote ledge latch when character just slipped slightly past the rim */
  private getCoyoteLedge(
    c: CharacterEntity,
    pos: Vec3
  ): { point: Vec3; normal: Vec3; dist: number; body: RAPIER.RigidBody } | null {
    if (c.ledgeCoyoteTimer <= 0 || !c.lastNearLedge) return null;
    if (pos.y < LEDGE_GRAB_MIN_Y - 0.55 || pos.y > LEDGE_GRAB_MAX_Y + 0.2) return null;
    const lp = c.lastNearLedge.point;
    const dist = Math.hypot(pos.x - lp.x, pos.z - lp.z);
    if (dist > LEDGE_GRAB_MARGIN + 0.72) return null;
    return {
      point: lp,
      normal: c.lastNearLedge.normal,
      dist,
      body: c.lastNearLedge.body,
    };
  }

  /** Returns true if character is hugging an anchor pillar or chained via grab to one */
  private isCharacterAnchoredToPillar(c: CharacterEntity): boolean {
    if (c.grabKind === 'anchor') return true;
    const visited = new Set<string>([c.id]);
    let cur: CharacterEntity | undefined = c;
    for (let depth = 0; depth < 6; depth++) {
      if (!cur || cur.grabKind !== 'character' || !cur.grabTargetId) break;
      if (visited.has(cur.grabTargetId)) break;
      visited.add(cur.grabTargetId);
      const next = this.characters.get(cur.grabTargetId);
      if (!next || next.action === 'dead') break;
      if (next.grabKind === 'anchor') return true;
      cur = next;
    }
    return false;
  }

  private acquireAnchorGrab(
    c: CharacterEntity,
    anchor: { id: string; x: number; z: number; body: RAPIER.RigidBody },
    pos: Vec3
  ): void {
    const anchorY = clamp(pos.y, 0.58, 1.35);
    c.grabKind = 'anchor';
    c.grabTargetId = anchor.id;
    c.anchorPos = { x: anchor.x, y: anchorY, z: anchor.z };
    c.action = 'grab';
    c.throwCharge = 0;

    // High-stiffness Rapier Spring joint firmly locks player onto the Iron Chain Anchor Pillar!
    const restLen = (BLACK_HOLE_ANCHOR_RADIUS + CHAR_TORSO_RADIUS * this.getMutatorBodyScale()) * 0.92;
    const jointParams = RAPIER.JointData.spring(
      restLen,
      720.0,
      62.0,
      { x: 0, y: 0.14, z: 0.28 },
      { x: anchor.x, y: anchorY, z: anchor.z }
    );
    c.grabJoint = this.world.createImpulseJoint(jointParams, c.body, anchor.body, true);
    this.emitEvent('grab', { x: anchor.x, y: anchorY + 0.35, z: anchor.z }, 0.85, {
      attackerId: c.id,
      label: '⛓️ 抱紧铁链柱!',
    });
  }

  private updateGrabSystem(c: CharacterEntity, dt: number): void {
    const holdingGrab = this.isPressed(c, InputFlags.GRAB);
    if (this.justPressed(c, InputFlags.GRAB)) {
      c.ledgeGrabBufferTimer = LEDGE_COYOTE_WINDOW;
    }
    const wantsLedgeGrab = holdingGrab || c.ledgeGrabBufferTimer > 0;

    // Continuously record nearby ledge for 0.25s forgiving coyote latch when slipping off edges!
    const curPos = c.body.translation();
    if (c.grabKind !== 'ledge') {
      const near = this.findNearestLedge(curPos);
      if (near) {
        c.lastNearLedge = { point: near.point, normal: near.normal, body: near.body };
        c.ledgeCoyoteTimer = LEDGE_COYOTE_WINDOW;
      }
    }

    // Phase 3: Equipped weapon handling (quick-tap GRAB to drop, hold GRAB + PUNCH to charge-throw,
    // or auto-drop to grab a ledge or emergency anchor pillar during Black Hole danger!)
    if (c.heldWeaponId) {
      const pos = curPos;
      // Emergency anchor-pillar save during Black Hole warning/pulling overrides held weapon!
      if (
        holdingGrab &&
        this.stageMode === 'arena' &&
        this.mapId === 'black_hole' &&
        this.blackHoleMap.isDangerActive()
      ) {
        const anchor = this.blackHoleMap.findNearestAnchor(pos, BLACK_HOLE_ANCHOR_GRAB_RANGE);
        if (anchor) {
          this.weaponSystem.dropWeapon(this.createWeaponBridge(), c);
          c.justEquippedOnThisGrab = false;
          c.weaponGrabHoldTimer = 0;
          this.acquireAnchorGrab(c, anchor, pos);
          return;
        }
      }

      // Emergency ledge-save overrides held weapon!
      if (wantsLedgeGrab && (!c.grounded || pos.y < 0.35)) {
        const ledge = this.findNearestLedge(pos) ?? this.getCoyoteLedge(c, pos);
        if (ledge) {
          this.weaponSystem.dropWeapon(this.createWeaponBridge(), c);
          c.justEquippedOnThisGrab = false;
          c.weaponGrabHoldTimer = 0;
          // Fall through to acquire ledge grab below!
        }
      }

      if (c.heldWeaponId) {
        if (!holdingGrab) {
          if (c.justEquippedOnThisGrab) {
            c.justEquippedOnThisGrab = false;
          } else if (c.action === 'lift' && c.throwCharge > 0.1) {
            this.weaponSystem.throwEquippedWeapon(this.createWeaponBridge(), c, c.throwCharge);
            c.throwCharge = 0;
            c.action = 'idle';
          } else if (c.weaponGrabHoldTimer > 0.005 && c.weaponGrabHoldTimer < 0.32) {
            // Crisp quick-tap of GRAB drops the held weapon!
            this.weaponSystem.dropWeapon(this.createWeaponBridge(), c);
          }
          c.weaponGrabHoldTimer = 0;
          if (c.action === 'lift') {
            c.action = 'idle';
            c.throwCharge = 0;
          }
          return;
        }

        // Still holding GRAB while holding a weapon
        if (c.justEquippedOnThisGrab) {
          return;
        }

        c.weaponGrabHoldTimer += dt;
        const holdingPunch = this.isPressed(c, InputFlags.PUNCH);
        if (holdingPunch) {
          c.action = 'lift';
          c.throwCharge = Math.min(1, c.throwCharge + dt / THROW_CHARGE_MAX);
        } else if (c.action === 'lift' && this.justReleased(c, InputFlags.PUNCH)) {
          this.weaponSystem.throwEquippedWeapon(this.createWeaponBridge(), c, c.throwCharge);
          c.throwCharge = 0;
          c.action = 'idle';
          c.weaponGrabHoldTimer = 0;
        }
        return;
      }
    }

    if (!wantsLedgeGrab || c.exhaustTimer > 0) {
      if (c.grabKind !== 'none') {
        // If releasing grab while lifting with charge, still throw gently!
        if (c.action === 'lift' && c.throwCharge > 0.15) {
          this.executeThrow(c);
        } else {
          this.releaseGrab(c);
        }
      }
      return;
    }
    if (!holdingGrab && c.grabKind !== 'none') {
      if (c.action === 'lift' && c.throwCharge > 0.15) {
        this.executeThrow(c);
      } else {
        this.releaseGrab(c);
      }
      return;
    }

    // Already grabbing something -> maintain physics joint & stamina
    if (c.grabKind === 'ledge' && c.ledgePoint && c.ledgeNormal) {
      // Follow dynamic/moving ledges (e.g. drifting/sinking Broken Ice floes) & auto-release if sunk!
      if (c.ledgeBody && c.ledgeLocalPoint) {
        try {
          const lbPos = c.ledgeBody.translation();
          const lbRot = c.ledgeBody.rotation();
          const worldOff = rotateVecByQuat(c.ledgeLocalPoint, lbRot);
          c.ledgePoint = {
            x: lbPos.x + worldOff.x,
            y: lbPos.y + worldOff.y,
            z: lbPos.z + worldOff.z,
          };
        } catch {
          this.releaseGrab(c);
          return;
        }
        if (this.mapId === 'broken_ice' && c.ledgePoint.y < ICE_WATER_Y - 0.45) {
          this.releaseGrab(c);
          return;
        }
      }

      c.action = 'climb';
      const hasStam = this.consumeStamina(c, CLIMB_LEDGE_STAMINA_COST * dt);
      if (!hasStam) {
        this.releaseGrab(c);
        return;
      }

      // Face inward toward the cliff
      const inwardYaw = Math.atan2(-c.ledgeNormal.x, -c.ledgeNormal.z);
      c.yaw = lerpAngle(c.yaw, inwardYaw, 0.22);

      // Keep torso dangling cleanly right outside the cliff face with spring pull
      const pos = c.body.translation();
      const targetPos: Vec3 = {
        x: c.ledgePoint.x + c.ledgeNormal.x * 0.48,
        y: c.ledgePoint.y - 0.55 + c.climbProgress * 0.65,
        z: c.ledgePoint.z + c.ledgeNormal.z * 0.48,
      };
      const lv = c.body.linvel();
      const fx = (targetPos.x - pos.x) * 240 - lv.x * 28;
      const fy = (targetPos.y - pos.y) * 300 - lv.y * 32;
      const fz = (targetPos.z - pos.z) * 240 - lv.z * 28;
      c.body.applyImpulse({ x: fx * dt, y: fy * dt, z: fz * dt }, true);

      // Mash Space to climb over the cliff edge!
      if (this.justPressed(c, InputFlags.JUMP)) {
        c.climbProgress += 1 / CLIMB_MASH_REQUIRED;
        c.mashPulse++;
        c.body.applyImpulse({ x: 0, y: 65, z: 0 }, true);

        if (c.climbProgress >= 0.99) {
          const lp = { ...c.ledgePoint };
          const ln = { ...c.ledgeNormal };
          const startPos = { ...c.body.translation() };
          this.releaseGrab(c);
          // Smooth upward-forward parabolic mantle vault onto the deck (zero jarring teleport!)
          c.action = 'climb';
          c.mantleDuration = MANTLE_DURATION;
          c.mantleTimer = MANTLE_DURATION;
          c.mantleStart = startPos;
          c.mantleEnd = {
            x: lp.x - ln.x * 0.72,
            y: lp.y + this.getStandHeight() + 0.12,
            z: lp.z - ln.z * 0.72,
          };
          c.mantleNormal = ln;
          c.hitSquash = 0.6;
          this.emitEvent('climb_up', lp, 0.9, {
            attackerId: c.id,
            label: '爬上来啦!',
          });
          this.onStatEvent?.({ type: 'climb_up', playerId: c.id });
        }
      }
      return;
    }

    // Holding an Iron Chain Anchor Pillar (Black Hole Lab)!
    if (c.grabKind === 'anchor' && c.anchorPos) {
      c.action = 'grab';
      c.throwCharge = 0;
      const isPulling = this.mapId === 'black_hole' && this.blackHoleMap.isPulling();
      const stamCost = isPulling ? BLACK_HOLE_ANCHOR_STAMINA_COST : BLACK_HOLE_ANCHOR_IDLE_STAMINA_COST;
      const hasStam = this.consumeStamina(c, stamCost * dt);
      if (!hasStam) {
        this.releaseGrab(c);
        return;
      }

      const pos = c.body.translation();
      const dx = c.anchorPos.x - pos.x;
      const dz = c.anchorPos.z - pos.z;
      const distXZ = Math.hypot(dx, dz);
      if (distXZ > 2.35 || pos.y < -0.6) {
        this.releaseGrab(c);
        return;
      }

      // Face toward the iron chain pillar
      if (distXZ > 0.05) {
        const faceYaw = Math.atan2(dx, dz);
        c.yaw = lerpAngle(c.yaw, faceYaw, 0.25);
      }

      // Stabilizing anchor hug tether keeps body planted tightly against the pillar during full suction
      const bodyScale = this.getMutatorBodyScale();
      const hugRadius = BLACK_HOLE_ANCHOR_RADIUS + CHAR_TORSO_RADIUS * bodyScale + 0.08;
      const dirX = distXZ > 0.02 ? -dx / distXZ : 0;
      const dirZ = distXZ > 0.02 ? -dz / distXZ : 1;
      const targetPos: Vec3 = {
        x: c.anchorPos.x + dirX * hugRadius,
        y: Math.max(this.getStandHeight(), Math.min(1.25, c.anchorPos.y)),
        z: c.anchorPos.z + dirZ * hugRadius,
      };
      const lv = c.body.linvel();
      const fx = (targetPos.x - pos.x) * 320 - lv.x * 38;
      const fy = (targetPos.y - pos.y) * 280 - lv.y * 34;
      const fz = (targetPos.z - pos.z) * 320 - lv.z * 38;
      c.body.applyImpulse({ x: fx * dt, y: fy * dt, z: fz * dt }, true);
      return;
    }

    if (c.grabKind === 'character' && c.grabTargetId) {
      const target = this.characters.get(c.grabTargetId);
      if (!target || target.action === 'dead') {
        this.releaseGrab(c);
        return;
      }

      const canLift = target.action === 'ko' || target.action === 'whiff_stun';
      const holdingPunch = this.isPressed(c, InputFlags.PUNCH);

      if (canLift && holdingPunch) {
        c.action = 'lift';
        c.throwCharge = Math.min(1, c.throwCharge + dt / THROW_CHARGE_MAX);
        const hasStam = this.consumeStamina(c, LIFT_STAMINA_COST * dt);
        if (!hasStam) {
          this.releaseGrab(c);
          return;
        }
        // Hoist target overhead with spring PD force so they dangle above head!
        this.applyOverheadLiftForce(c, target.body, dt);
      } else if (c.action === 'lift' && this.justReleased(c, InputFlags.PUNCH)) {
        this.executeThrow(c);
        return;
      } else {
        c.action = 'grab';
        c.throwCharge = Math.max(0, c.throwCharge - dt * 2.5);
        const targetAnchored = this.isCharacterAnchoredToPillar(target);
        const bhPulling = this.mapId === 'black_hole' && this.blackHoleMap.isPulling();
        const grabCost = targetAnchored && bhPulling ? 4.2 : GRAB_PLAYER_STAMINA_COST;
        const hasStam = this.consumeStamina(c, grabCost * dt);
        if (!hasStam) {
          this.releaseGrab(c);
          return;
        }
        const gp = c.body.translation();
        const tp = target.body.translation();
        const dist = Math.hypot(tp.x - gp.x, tp.y - gp.y, tp.z - gp.z);
        const maxDist = targetAnchored && bhPulling ? 3.55 : 2.6;
        if (dist > maxDist) {
          this.releaseGrab(c);
          return;
        }

        if (targetAnchored && bhPulling) {
          // Human Kite Chain! Pull the grabber toward the anchored colleague instead of yanking them off the pillar!
          const glv = c.body.linvel();
          const dirX = dist > 0.05 ? (gp.x - tp.x) / dist : 0;
          const dirZ = dist > 0.05 ? (gp.z - tp.z) / dist : 1;
          const desiredSelf = {
            x: tp.x + dirX * 1.12,
            y: Math.max(tp.y + 0.12, gp.y),
            z: tp.z + dirZ * 1.12,
          };
          c.body.applyImpulse(
            {
              x: ((desiredSelf.x - gp.x) * 210 - glv.x * 24) * dt,
              y: ((desiredSelf.y - gp.y) * 145 - glv.y * 18) * dt,
              z: ((desiredSelf.z - gp.z) * 210 - glv.z * 24) * dt,
            },
            true
          );
          c.yaw = lerpAngle(c.yaw, Math.atan2(tp.x - gp.x, tp.z - gp.z), 0.22);
        } else {
          // Pull grabbed target gently in front of grabber
          const fwd = forwardFromYaw(c.yaw);
          const desired = {
            x: gp.x + fwd.x * 0.95,
            y: gp.y + (canLift ? 0.25 : 0.05),
            z: gp.z + fwd.z * 0.95,
          };
          const tlv = target.body.linvel();
          target.body.applyImpulse(
            {
              x: ((desired.x - tp.x) * 85 - tlv.x * 9) * dt,
              y: ((desired.y - tp.y) * 76 - tlv.y * 9) * dt,
              z: ((desired.z - tp.z) * 85 - tlv.z * 9) * dt,
            },
            true
          );
        }
      }
      return;
    }

    if (c.grabKind === 'prop' && c.grabTargetId) {
      const prop = this.props.get(c.grabTargetId);
      if (!prop) {
        this.releaseGrab(c);
        return;
      }
      const holdingPunch = this.isPressed(c, InputFlags.PUNCH);
      if (holdingPunch) {
        c.action = 'lift';
        c.throwCharge = Math.min(1, c.throwCharge + dt / THROW_CHARGE_MAX);
        this.applyOverheadLiftForce(c, prop.body, dt, 0.06);
      } else if (c.action === 'lift' && this.justReleased(c, InputFlags.PUNCH)) {
        this.executeThrow(c);
        return;
      } else {
        c.action = 'grab';
        c.throwCharge = 0;
        const gp = c.body.translation();
        const pp = prop.body.translation();
        const fwd = forwardFromYaw(c.yaw);
        const desired = { x: gp.x + fwd.x * 0.9, y: gp.y + 0.15, z: gp.z + fwd.z * 0.9 };
        const plv = prop.body.linvel();
        prop.body.applyImpulse(
          {
            x: ((desired.x - pp.x) * 12 - plv.x * 2.2) * dt,
            y: ((desired.y - pp.y) * 12 - plv.y * 2.2) * dt,
            z: ((desired.z - pp.z) * 12 - plv.z * 2.2) * dt,
          },
          true
        );
      }
      return;
    }

    // Not yet grabbing -> try to acquire a grab target!
    const pos = c.body.translation();

    // Priority 1: Ledge Rescue Grab (with 0.25s forgiving coyote + grab buffer window!)
    const ledge = this.findNearestLedge(pos) ?? this.getCoyoteLedge(c, pos);
    if (ledge && (!c.grounded || pos.y < 0.35)) {
      c.ledgeGrabBufferTimer = 0;
      c.ledgeCoyoteTimer = 0;
      c.grabKind = 'ledge';
      c.ledgePoint = ledge.point;
      c.ledgeNormal = ledge.normal;
      c.climbProgress = 0;
      c.action = 'climb';

      const anchorLocal =
        ledge.body === this.arenaBody
          ? { x: ledge.point.x, y: ledge.point.y, z: ledge.point.z }
          : rotateVecByQuat(
              {
                x: ledge.point.x - ledge.body.translation().x,
                y: ledge.point.y - ledge.body.translation().y,
                z: ledge.point.z - ledge.body.translation().z,
              },
              quatConjugate(ledge.body.rotation())
            );
      c.ledgeBody = ledge.body;
      c.ledgeLocalPoint = anchorLocal;
      const jointParams = RAPIER.JointData.spring(
        0.52,
        240.0,
        32.0,
        { x: 0, y: 0.32, z: 0.2 },
        anchorLocal
      );
      c.grabJoint = this.world.createImpulseJoint(jointParams, c.body, ledge.body, true);
      this.emitEvent('grab', ledge.point, 0.7, { attackerId: c.id, label: '抓住了!' });
      return;
    }

    if (!holdingGrab) return;

    // Priority 1.5: Black Hole Lab Iron Chain Anchor Pillar (HIGHEST priority during warning/pulling!)
    const nearAnchor =
      this.stageMode === 'arena' && this.mapId === 'black_hole'
        ? this.blackHoleMap.findNearestAnchor(pos, BLACK_HOLE_ANCHOR_GRAB_RANGE)
        : null;
    if (nearAnchor && this.blackHoleMap.isDangerActive()) {
      this.acquireAnchorGrab(c, nearAnchor, pos);
      return;
    }

    // Priority 2: Equip nearby wacky weapon (unless a KO'd enemy is right under our nose!)
    const fwd = forwardFromYaw(c.yaw);
    let bestWeapon: PropEntity | null = null;
    let bestWeaponDist = Infinity;
    for (const prop of this.props.values()) {
      if (!isWeaponKind(prop.kind) || prop.heldById) continue;
      if (prop.attachedToId === c.id) continue; // Can't grab plunger stuck on own face!
      const pp = prop.body.translation();
      const dist = Math.hypot(pp.x - pos.x, pp.y - pos.y, pp.z - pos.z);
      if (dist <= GRAB_RANGE + 0.32 && dist < bestWeaponDist) {
        bestWeaponDist = dist;
        bestWeapon = prop;
      }
    }

    // Also check characters in front
    let bestTarget: CharacterEntity | null = null;
    let bestScore = Infinity;

    for (const other of this.characters.values()) {
      if (other.id === c.id || other.action === 'dead') continue;
      const op = other.body.translation();
      const dx = op.x - pos.x;
      const dy = op.y - pos.y;
      const dz = op.z - pos.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > GRAB_RANGE) continue;
      const distXZ = Math.max(0.01, Math.hypot(dx, dz));
      const dot = (dx / distXZ) * fwd.x + (dz / distXZ) * fwd.z;
      if (dist > 0.85 && dot < 0.1) continue;

      // Prefer KO'd targets slightly so picking up stunned foes feels snappy
      const score = dist - (other.action === 'ko' ? 0.35 : 0);
      if (score < bestScore) {
        bestScore = score;
        bestTarget = other;
      }
    }

    // Equip weapon if available and closer than a KO'd opponent (or no KO'd opponent)
    const preferWeapon =
      bestWeapon &&
      (!bestTarget || (bestTarget.action !== 'ko' && bestWeaponDist <= bestScore + 0.45) || bestWeaponDist < bestScore);

    if (preferWeapon && bestWeapon) {
      if (this.weaponSystem.equipWeapon(this.createWeaponBridge(), c, bestWeapon)) {
        c.justEquippedOnThisGrab = true;
        c.weaponGrabHoldTimer = 0;
        return;
      }
    }

    if (bestTarget) {
      c.grabKind = 'character';
      c.grabTargetId = bestTarget.id;
      c.action = 'grab';
      c.throwCharge = 0;

      const jointParams = RAPIER.JointData.spring(
        0.92,
        165.0,
        22.0,
        { x: 0, y: 0.08, z: 0.35 },
        { x: 0, y: 0.05, z: 0 }
      );
      c.grabJoint = this.world.createImpulseJoint(jointParams, c.body, bestTarget.body, true);
      this.emitEvent('grab', bestTarget.body.translation(), 0.75, {
        attackerId: c.id,
        targetId: bestTarget.id,
      });
      return;
    }

    // Priority 3: Grab generic dynamic prop (crate / ball)
    let bestProp: PropEntity | null = null;
    let bestPropDist = Infinity;
    for (const prop of this.props.values()) {
      if (prop.heldById || prop.kind === 'airdrop_crate') continue;
      const pp = prop.body.translation();
      const dist = Math.hypot(pp.x - pos.x, pp.y - pos.y, pp.z - pos.z);
      if (dist <= GRAB_RANGE + prop.radius * 0.5 && dist < bestPropDist) {
        bestPropDist = dist;
        bestProp = prop;
      }
    }

    if (bestProp) {
      c.grabKind = 'prop';
      c.grabTargetId = bestProp.id;
      c.action = 'grab';
      c.throwCharge = 0;
      const jointParams = RAPIER.JointData.spring(
        0.85,
        18.0,
        3.0,
        { x: 0, y: 0.1, z: 0.35 },
        { x: 0, y: 0, z: 0 }
      );
      c.grabJoint = this.world.createImpulseJoint(jointParams, c.body, bestProp.body, true);
      this.emitEvent('grab', bestProp.body.translation(), 0.6, { attackerId: c.id });
      return;
    }

    // Priority 4: Grab Anchor Pillar anytime when idle in Black Hole Lab (practice / pre-anchor!)
    if (nearAnchor) {
      this.acquireAnchorGrab(c, nearAnchor, pos);
    }
  }

  private applyOverheadLiftForce(
    lifter: CharacterEntity,
    targetBody: RAPIER.RigidBody,
    dt: number,
    massScale = 1.0
  ): void {
    const gp = lifter.body.translation();
    const tp = targetBody.translation();
    const fwd = forwardFromYaw(lifter.yaw);
    const desired = {
      x: gp.x + fwd.x * 0.22,
      y: gp.y + 1.24,
      z: gp.z + fwd.z * 0.22,
    };
    const tlv = targetBody.linvel();
    const kp = 460 * massScale;
    const kd = 50 * massScale;
    const gravMag = Math.abs(this.getCurrentGravityY());
    targetBody.applyImpulse(
      {
        x: ((desired.x - tp.x) * kp - tlv.x * kd) * dt,
        y: ((desired.y - tp.y) * kp - tlv.y * kd + gravMag * CHAR_MASS * massScale) * dt,
        z: ((desired.z - tp.z) * kp - tlv.z * kd) * dt,
      },
      true
    );
  }

  private executeThrow(c: CharacterEntity): void {
    const charge = clamp(c.throwCharge, 0, 1);
    const fwd = forwardFromYaw(c.yaw);
    const hulkMult = c.hulkTimer > 0 ? HULK_IMPULSE_MULT : 1.0;
    const impulseMag = lerp(THROW_IMPULSE_MIN, THROW_IMPULSE_MAX, charge) * hulkMult;
    const upMag = lerp(68, 118, charge) * Math.min(1.25, hulkMult);

    if (c.grabKind === 'character' && c.grabTargetId) {
      const target = this.characters.get(c.grabTargetId);
      this.releaseGrab(c);
      if (target && target.action !== 'dead') {
        target.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        target.body.applyImpulse(
          { x: fwd.x * impulseMag, y: upMag, z: fwd.z * impulseMag },
          true
        );
        target.body.applyTorqueImpulse(
          { x: fwd.z * 22, y: (Math.random() - 0.5) * 14, z: -fwd.x * 22 },
          true
        );
        target.lastHitById = c.id;
        target.lastHitTimer = 6.0;
        // Recoil on thrower
        c.body.applyImpulse({ x: -fwd.x * 32, y: 10, z: -fwd.z * 32 }, true);
        this.emitEvent('throw', target.body.translation(), 1.25, {
          attackerId: c.id,
          targetId: target.id,
          label: charge > 0.65 ? '起飞!' : '扔!',
        });
        this.onStatEvent?.({ type: 'throw', throwerId: c.id, targetId: target.id });
      }
      return;
    }

    if (c.grabKind === 'prop' && c.grabTargetId) {
      const prop = this.props.get(c.grabTargetId);
      this.releaseGrab(c);
      if (prop) {
        const cp = c.body.translation();
        const safeDist = CHAR_TORSO_RADIUS + prop.radius + 0.35;
        prop.body.setTranslation(
          { x: cp.x + fwd.x * safeDist, y: cp.y + 0.72, z: cp.z + fwd.z * safeDist },
          true
        );
        const speed = lerp(9.5, 16.5, charge) * hulkMult;
        const up = lerp(3.2, 6.0, charge);
        prop.body.setLinvel({ x: fwd.x * speed, y: up, z: fwd.z * speed }, true);
        prop.thrownById = c.id;
        prop.thrownTimer = 2.0;
        this.emitEvent('throw', prop.body.translation(), 0.9, {
          attackerId: c.id,
          label: '丢!',
        });
      }
    }
  }

  private updateLocomotion(
    c: CharacterEntity,
    dt: number,
    groundInfo: { grounded: boolean; groundY: number }
  ): void {
    const moveMag = Math.hypot(c.input.moveX, c.input.moveZ);
    const wantsSprint =
      this.isPressed(c, InputFlags.SPRINT) &&
      moveMag > 0.15 &&
      c.exhaustTimer <= 0 &&
      c.stamina > 0.5 &&
      c.action !== 'lift';

    if (wantsSprint && c.grounded) {
      this.consumeStamina(c, SPRINT_STAMINA_COST * dt);
    }

    const heldProp = c.heldWeaponId ? this.props.get(c.heldWeaponId) : undefined;
    const weaponSpeedMult =
      heldProp && isWeaponKind(heldProp.kind) ? WEAPON_SPECS[heldProp.kind].speedMult : 1.0;
    const hulkSpeedMult = c.hulkTimer > 0 ? 1.18 : 1.0;
    const espressoSpeedMult =
      this.activeMutator === 'infinite_espresso' ? INFINITE_ESPRESSO_SPEED_MULT : 1.0;

    const carrySlowdown =
      (c.action === 'lift' ? 0.62 : c.grabKind === 'character' ? 0.72 : 1.0) * weaponSpeedMult;

    const maxSpeed =
      (wantsSprint ? SPRINT_SPEED : WALK_SPEED) * carrySlowdown * hulkSpeedMult * espressoSpeedMult;

    // Facing yaw steering
    if (c.action !== 'dropkick' && c.action !== 'roll') {
      if (c.input.useAimYaw) {
        c.yaw = lerpAngle(c.yaw, c.input.aimYaw, 0.24);
      } else if (moveMag > 0.15) {
        const targetYaw = Math.atan2(c.input.moveX, c.input.moveZ);
        c.yaw = lerpAngle(c.yaw, targetYaw, 0.24);
      }
    }

    // Horizontal velocity steering (skip during dropkick/roll/headbutt lunge; icy low traction on Broken Ice!)
    const lv = c.body.linvel();
    const onIce = this.stageMode === 'arena' && this.mapId === 'broken_ice' && c.grounded;
    const airControl = this.activeMutator === 'low_gravity' ? LOW_GRAVITY_AIR_CONTROL : AIR_CONTROL;
    if (c.action !== 'dropkick' && c.action !== 'roll' && c.action !== 'headbutt') {
      const targetVx = c.input.moveX * maxSpeed;
      const targetVz = c.input.moveZ * maxSpeed;
      const baseAccel = c.grounded
        ? onIce
          ? MOVE_ACCEL * 0.42
          : MOVE_ACCEL
        : MOVE_ACCEL * airControl;
      const accel = baseAccel * CHAR_MASS;
      const maxDelta = accel * dt;

      const dvx = clamp((targetVx - lv.x) * CHAR_MASS, -maxDelta, maxDelta);
      const dvz = clamp((targetVz - lv.z) * CHAR_MASS, -maxDelta, maxDelta);

      if (moveMag > 0.05 || (c.grounded && !onIce)) {
        c.body.applyImpulse({ x: dvx, y: 0, z: dvz }, true);
      } else if (onIce) {
        // Gentle ice skate drag when releasing movement keys so characters glide comically yet stay controllable!
        c.body.applyImpulse({ x: -lv.x * CHAR_MASS * 0.45 * dt, y: 0, z: -lv.z * CHAR_MASS * 0.45 * dt }, true);
      }

      if (c.action === 'idle' || c.action === 'move') {
        c.action = moveMag > 0.12 ? 'move' : 'idle';
      }
    }

    // Walk wobble phase & subtle plush foot-bounce
    const horizSpeed = Math.hypot(lv.x, lv.z);
    if (c.grounded && horizSpeed > 0.35) {
      c.walkPhase += dt * WALK_WOBBLE_FREQ * (wantsSprint ? 1.38 : 1.0);
    } else {
      // Gently return wobble phase toward neutral
      c.walkPhase += dt * 2.0;
    }

    // Soft spring suspension lift when standing so the cute legs have bouncy shock absorption
    if (
      c.grounded &&
      c.action !== 'dropkick' &&
      c.action !== 'roll' &&
      c.jumpCooldown <= 0.15
    ) {
      const pos = c.body.translation();
      const bounceOffset =
        horizSpeed > 0.4 ? Math.abs(Math.sin(c.walkPhase)) * 0.065 : 0;
      const desiredY = groundInfo.groundY + this.getStandHeight() + bounceOffset;
      const errY = desiredY - pos.y;
      if (errY > -0.12 && errY < 0.25) {
        const springF = clamp(errY * 580 - lv.y * 44, -75, 470);
        c.body.applyImpulse({ x: 0, y: springF * dt, z: 0 }, true);
      }
    }

    // Compute dynamic target pitch & roll for Active Ragdoll PD Upright Controller
    const speedRatio = clamp(horizSpeed / WALK_SPEED, 0, 1.4);
    let targetPitch = speedRatio * (wantsSprint ? 0.22 : 0.11);
    let targetRoll =
      c.grounded && horizSpeed > 0.35
        ? Math.sin(c.walkPhase) * WALK_WOBBLE_AMPLITUDE * Math.min(1.2, speedRatio)
        : 0;
    let extraYaw = 0;

    if (c.action === 'punch_l') {
      extraYaw = -0.36;
      targetPitch = 0.22;
    } else if (c.action === 'punch_r') {
      extraYaw = 0.36;
      targetPitch = 0.22;
    } else if (c.action === 'headbutt') {
      targetPitch = 0.85;
    } else if (c.action === 'dropkick') {
      // Lean backward horizontally feet-first!
      targetPitch = -1.25;
      targetRoll = 0;
    } else if (c.action === 'ground_kick') {
      targetPitch = -0.25;
    } else if (c.action === 'lift') {
      targetPitch = -0.12;
    } else if (c.action === 'roll') {
      // Forward somersault torque instead of upright PD!
      const left = leftFromYaw(c.yaw);
      c.body.applyTorqueImpulse({ x: left.x * 22, y: 0, z: left.z * 22 }, true);
      return;
    }

    this.applyUprightPD(c, dt, targetPitch, targetRoll, extraYaw);
  }

  private applyUprightPD(
    c: CharacterEntity,
    dt: number,
    targetPitch: number,
    targetRoll: number,
    extraYaw = 0
  ): void {
    const qCur = c.body.rotation();
    const qTarget = quatFromYXZ(c.yaw + extraYaw, targetPitch, targetRoll);

    // qErr = qTarget * conj(qCur)
    let qErr = quatMultiply(qTarget, quatConjugate(qCur));
    if (qErr.w < 0) {
      qErr = { x: -qErr.x, y: -qErr.y, z: -qErr.z, w: -qErr.w };
    }

    const sinHalf = Math.hypot(qErr.x, qErr.y, qErr.z);
    let rx = 0;
    let ry = 0;
    let rz = 0;
    if (sinHalf > 1e-5) {
      const angle = 2 * Math.atan2(sinHalf, qErr.w);
      const scale = angle / sinHalf;
      rx = qErr.x * scale;
      ry = qErr.y * scale;
      rz = qErr.z * scale;
    }

    const av = c.body.angvel();
    const kp = c.action === 'dropkick' ? UPRIGHT_KP * 1.15 : UPRIGHT_KP;
    const kd = UPRIGHT_KD;

    let tx = rx * kp - av.x * kd;
    let ty = ry * kp * 0.72 - av.y * kd * 0.75;
    let tz = rz * kp - av.z * kd;

    // Clamp max restoring torque (calibrated for 18kg inertia) so heavy impacts wobble without flopping weakly
    const maxTorque = 280.0;
    const tMag = Math.hypot(tx, ty, tz);
    if (tMag > maxTorque) {
      const s = maxTorque / tMag;
      tx *= s;
      ty *= s;
      tz *= s;
    }

    c.body.applyTorqueImpulse({ x: tx * dt, y: ty * dt, z: tz * dt }, true);
  }

  private updateHandsPostStep(c: CharacterEntity, dt: number): void {
    if (c.action === 'dead') return;
    const pos = c.body.translation();
    const q = c.body.rotation();
    const lv = c.body.linvel();
    const horizSpeed = Math.hypot(lv.x, lv.z);
    const swing = c.grounded && horizSpeed > 0.35 ? Math.sin(c.walkPhase) * 0.28 : 0;

    // Local shoulder-relative hand targets (+X is character LEFT, -X is character RIGHT, +Z is forward)
    let localL: Vec3 = { x: 0.44, y: 0.02, z: 0.16 + swing };
    let localR: Vec3 = { x: -0.44, y: 0.02, z: 0.16 - swing };
    let stiffness = 55;
    let damping = 7.5;

    if (c.action === 'ko' || c.action === 'whiff_stun') {
      // Limp trailing arms!
      localL = { x: 0.55, y: -0.15, z: 0.05 };
      localR = { x: -0.55, y: -0.15, z: 0.05 };
      stiffness = 14;
      damping = 3.0;
    } else if (c.action === 'punch_l') {
      localL = { x: 0.22, y: 0.16, z: 0.92 };
      localR = { x: -0.46, y: 0.06, z: -0.12 };
      stiffness = 120;
    } else if (c.action === 'punch_r') {
      localL = { x: 0.46, y: 0.06, z: -0.12 };
      localR = { x: -0.22, y: 0.16, z: 0.92 };
      stiffness = 120;
    } else if (c.action === 'grab') {
      localL = { x: 0.30, y: 0.14, z: 0.72 };
      localR = { x: -0.30, y: 0.14, z: 0.72 };
      stiffness = 85;
    } else if (c.action === 'lift') {
      localL = { x: 0.34, y: 0.85, z: 0.18 };
      localR = { x: -0.34, y: 0.85, z: 0.18 };
      stiffness = 100;
    } else if (c.action === 'dropkick') {
      localL = { x: 0.62, y: 0.1, z: -0.18 };
      localR = { x: -0.62, y: 0.1, z: -0.18 };
      stiffness = 65;
    } else if (c.action === 'headbutt') {
      localL = { x: 0.52, y: -0.05, z: -0.22 };
      localR = { x: -0.52, y: -0.05, z: -0.22 };
      stiffness = 75;
    }

    let worldTargetL: Vec3;
    let worldTargetR: Vec3;

    if (c.grabKind === 'anchor' && c.anchorPos) {
      // Wrap both plush arms around the Iron Chain Anchor Pillar!
      const dx = c.anchorPos.x - pos.x;
      const dz = c.anchorPos.z - pos.z;
      const d = Math.max(0.05, Math.hypot(dx, dz));
      const nx = dx / d;
      const nz = dz / d;
      const tx = -nz;
      const tz = nx;
      const r = BLACK_HOLE_ANCHOR_RADIUS + 0.04;
      worldTargetL = {
        x: c.anchorPos.x - nx * (r * 0.35) + tx * r,
        y: pos.y + 0.16,
        z: c.anchorPos.z - nz * (r * 0.35) + tz * r,
      };
      worldTargetR = {
        x: c.anchorPos.x - nx * (r * 0.35) - tx * r,
        y: pos.y + 0.16,
        z: c.anchorPos.z - nz * (r * 0.35) - tz * r,
      };
      stiffness = 145;
    } else if (c.grabKind === 'ledge' && c.ledgePoint && c.ledgeNormal) {
      // Tangent vector along ledge edge
      const tx = -c.ledgeNormal.z;
      const tz = c.ledgeNormal.x;
      worldTargetL = {
        x: c.ledgePoint.x + tx * 0.28,
        y: c.ledgePoint.y + 0.08,
        z: c.ledgePoint.z + tz * 0.28,
      };
      worldTargetR = {
        x: c.ledgePoint.x - tx * 0.28,
        y: c.ledgePoint.y + 0.08,
        z: c.ledgePoint.z - tz * 0.28,
      };
      stiffness = 135;
    } else if (c.heldWeaponId) {
      // Authentic 1-Handed vs 2-Handed Weapon Grip Posture!
      const weapon = this.props.get(c.heldWeaponId);
      const spec = weapon && isWeaponKind(weapon.kind) ? WEAPON_SPECS[weapon.kind] : null;
      if (weapon && spec) {
        const wp = weapon.body.translation();
        const left = leftFromYaw(c.yaw);
        if (spec.twoHanded || c.action === 'lift' || weapon.attachedToId) {
          worldTargetL = {
            x: wp.x + left.x * 0.26,
            y: wp.y + 0.04,
            z: wp.z + left.z * 0.26,
          };
          worldTargetR = {
            x: wp.x - left.x * 0.26,
            y: wp.y + 0.04,
            z: wp.z - left.z * 0.26,
          };
          stiffness = 130;
        } else {
          // One-handed grip in right hand; left arm balances naturally!
          const offL = rotateVecByQuat(localL, q);
          worldTargetL = { x: pos.x + offL.x, y: pos.y + offL.y, z: pos.z + offL.z };
          worldTargetR = { x: wp.x, y: wp.y, z: wp.z };
          stiffness = 125;
        }
      } else {
        const offL = rotateVecByQuat(localL, q);
        const offR = rotateVecByQuat(localR, q);
        worldTargetL = { x: pos.x + offL.x, y: pos.y + offL.y, z: pos.z + offL.z };
        worldTargetR = { x: pos.x + offR.x, y: pos.y + offR.y, z: pos.z + offR.z };
      }
    } else {
      const offL = rotateVecByQuat(localL, q);
      const offR = rotateVecByQuat(localR, q);
      worldTargetL = { x: pos.x + offL.x, y: pos.y + offL.y, z: pos.z + offL.z };
      worldTargetR = { x: pos.x + offR.x, y: pos.y + offR.y, z: pos.z + offR.z };
    }

    this.driveHandToward(c.leftHand, worldTargetL, stiffness, damping, dt);
    this.driveHandToward(c.rightHand, worldTargetR, stiffness, damping, dt);
  }

  private driveHandToward(
    hand: RAPIER.RigidBody,
    target: Vec3,
    stiffness: number,
    damping: number,
    dt: number
  ): void {
    const hp = hand.translation();
    const hv = hand.linvel();
    const dx = target.x - hp.x;
    const dy = target.y - hp.y;
    const dz = target.z - hp.z;

    // Teleport snap if hand ever drifted too far (e.g. respawn or extreme collision)
    if (dx * dx + dy * dy + dz * dz > 4.0) {
      hand.setTranslation(target, true);
      hand.setLinvel({ x: 0, y: 0, z: 0 }, true);
      return;
    }

    hand.applyImpulse(
      {
        x: (dx * stiffness - hv.x * damping) * dt,
        y: (dy * stiffness - hv.y * damping) * dt,
        z: (dz * stiffness - hv.z * damping) * dt,
      },
      true
    );
  }

  private computeExpression(c: CharacterEntity): FacialExpression {
    if (c.action === 'ko' || c.action === 'whiff_stun' || c.action === 'dead') return 'dizzy';
    if (c.hurtTimer > 0 || c.action === 'tased' || c.action === 'frozen') return 'hurt';
    if (
      c.action === 'punch_l' ||
      c.action === 'punch_r' ||
      c.action === 'weapon_swing' ||
      c.action === 'dropkick' ||
      c.action === 'headbutt' ||
      c.action === 'ground_kick' ||
      c.action === 'lift' ||
      c.hulkTimer > 0
    ) {
      return 'angry';
    }
    return 'normal';
  }

  buildCharacterSnapshots(): CharacterSnapshot[] {
    const list: CharacterSnapshot[] = [];
    for (const c of this.characters.values()) {
      const p = c.body.translation();
      const q = c.body.rotation();
      const v = c.body.linvel();
      const lh = c.leftHand.translation();
      const rh = c.rightHand.translation();
      const heldProp = c.heldWeaponId ? this.props.get(c.heldWeaponId) : undefined;
      const heldWeaponKind = heldProp && isWeaponKind(heldProp.kind) ? heldProp.kind : null;

      list.push({
        id: c.id,
        name: c.name,
        isBot: c.isBot,
        species: c.species,
        loadout: c.loadout,
        accentColor: c.accentColor,
        teamId: c.teamId,
        p: [round3(p.x), round3(p.y), round3(p.z)],
        q: [round3(q.x), round3(q.y), round3(q.z), round3(q.w)],
        v: [round3(v.x), round3(v.y), round3(v.z)],
        lh: [round3(lh.x), round3(lh.y), round3(lh.z)],
        rh: [round3(rh.x), round3(rh.y), round3(rh.z)],
        yaw: round3(c.yaw),
        g: c.grounded,
        hp: Math.round(c.hp),
        stamina: Math.round(c.stamina),
        dizzy: Math.round(c.dizzy),
        action: c.action,
        expr: this.computeExpression(c),
        koTimer: round3(c.koTimer),
        koDuration: round3(c.koDuration),
        immuneTimer: round3(c.immuneTimer),
        grabKind: c.grabKind,
        grabTargetId: c.grabTargetId,
        throwCharge: round3(c.throwCharge),
        climbProgress: round3(c.climbProgress),
        mashPulse: c.mashPulse,
        hitSquash: round3(c.hitSquash),
        ledgePoint: c.ledgePoint
          ? [round3(c.ledgePoint.x), round3(c.ledgePoint.y), round3(c.ledgePoint.z)]
          : null,
        heldWeaponId: c.heldWeaponId,
        heldWeaponKind,
        heldWeaponAmmo: heldProp?.ammo ?? 0,
        tasedTimer: round3(c.tasedTimer),
        frozenTimer: round3(c.frozenTimer),
        chillRatio: round3(c.chillRatio),
        hulkTimer: round3(c.hulkTimer),
        bodyScale: round3((c.hulkTimer > 0 ? HULK_SCALE : 1.0) * this.getMutatorBodyScale()),
        headScale: this.getMutatorHeadScale(),
        plungerVictimId: c.plungerVictimId,
      });
    }
    return list;
  }

  buildPropSnapshots(): PropSnapshot[] {
    const list: PropSnapshot[] = [];
    for (const prop of this.props.values()) {
      const p = prop.body.translation();
      const q = prop.body.rotation();
      const snap: PropSnapshot = {
        id: prop.id,
        kind: prop.kind,
        p: [round3(p.x), round3(p.y), round3(p.z)],
        q: [round3(q.x), round3(q.y), round3(q.z), round3(q.w)],
        radius: prop.radius,
      };
      if (prop.kind === 'bomb' && prop.fuseDuration > 0) {
        snap.fuseRatio = round3(clamp(1 - prop.fuseTimer / prop.fuseDuration, 0, 1));
      }
      if (prop.ownerId) {
        snap.ownerId = prop.ownerId;
      }
      if (prop.heldById) {
        snap.heldById = prop.heldById;
      }
      if (prop.attachedToId) {
        snap.attachedToId = prop.attachedToId;
        snap.attachPart = prop.attachPart;
      }
      if (isWeaponKind(prop.kind)) {
        snap.ammo = prop.ammo;
        snap.maxAmmo = prop.maxAmmo;
        snap.twoHanded = WEAPON_SPECS[prop.kind].twoHanded;
      }
      if (prop.kind === 'airdrop_crate') {
        snap.balloonActive = prop.balloonActive;
      }
      list.push(snap);
    }
    return list;
  }

  buildMapDynamicSnapshot(): MapDynamicSnapshot | undefined {
    if (this.stageMode !== 'arena') return undefined;
    if (this.mapId === 'broken_ice') {
      return {
        elapsed: round3(this.brokenIceMap.getElapsed()),
        brokenIce: this.brokenIceMap.getSnapshot(),
      };
    }
    if (this.mapId === 'office_desk') {
      return {
        elapsed: round3(this.tickCount * FIXED_DT),
        officeDesk: this.officeDeskMap.getSnapshot(),
      };
    }
    if (this.mapId === 'black_hole') {
      return {
        elapsed: round3(this.blackHoleMap.getElapsed()),
        blackHole: this.blackHoleMap.getSnapshot(),
      };
    }
    return undefined;
  }
}
