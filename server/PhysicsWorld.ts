import RAPIER from '@dimforge/rapier3d-compat';
import {
  ABYSS_Y,
  AIR_CONTROL,
  ARENA_HALF_SIZE,
  ARENA_THICKNESS,
  ARENA_TOP_Y,
  BACK_THROW_COOLDOWN,
  BACK_THROW_DAMAGE,
  BACK_THROW_DIZZY,
  BACK_THROW_STAMINA,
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
  COLLAR_JAB_COOLDOWN,
  COLLAR_JAB_DAMAGE,
  COLLAR_JAB_DIZZY,
  COLLAR_JAB_STAMINA,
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
  EDGE_STOMP_CLIMB_REDUCTION,
  EDGE_STOMP_STAMINA_DRAIN,
  ELECTRIC_CONDUCTION_DURATION,
  ELECTRIC_CONDUCTION_RADIUS,
  EMOTE_COOLDOWN,
  EMOTE_TAUNTS,
  EXHAUST_LOCKOUT,
  FIXED_DT,
  FREEZE_IMMUNE_DURATION,
  FREEZE_MASH_REDUCTION,
  GIANT_SUMO_SCALE,
  GOLDEN_BOMB_BLAST_RADIUS_MULT,
  GOLDEN_BOMB_POWER_MULT,
  GOLDEN_BOMB_RADIUS,
  GOLDEN_TROPHY_COOP_SPEED_MULT,
  GOLDEN_TROPHY_COOP_STAMINA_MULT,
  GOLDEN_TROPHY_MASS,
  GOLDEN_TROPHY_POINTS,
  GOLDEN_TROPHY_RADIUS,
  GOLDEN_TROPHY_SOLO_SPEED_MULT,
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
  HAYMAKER_CHARGE_MAX,
  HAYMAKER_COOLDOWN,
  HAYMAKER_DAMAGE_MAX,
  HAYMAKER_DAMAGE_MIN,
  HAYMAKER_DIZZY_MAX,
  HAYMAKER_DIZZY_MIN,
  HAYMAKER_HOLD_THRESHOLD,
  HAYMAKER_IMPULSE_MAX,
  HAYMAKER_IMPULSE_MIN,
  HAYMAKER_RANGE,
  HAYMAKER_STAMINA,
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
  ICE_WATER_FLAP_COOLDOWN,
  ICE_WATER_FLAP_VY,
  ICE_WATER_Y,
  INFINITE_ESPRESSO_SPEED_MULT,
  JUMP_COOLDOWN,
  JUMP_SPEED,
  KO_BASE_DURATION,
  KO_EXTRA_PER_COUNT,
  KO_MASH_REDUCTION,
  KO_MAX_DURATION,
  KO_WAKE_IMMUNITY,
  KO_WAKE_WAVE_IMPULSE,
  KO_WAKE_WAVE_RADIUS,
  LEDGE_COYOTE_WINDOW,
  LEDGE_GRAB_MARGIN,
  LEDGE_GRAB_MAX_Y,
  LEDGE_GRAB_MIN_Y,
  LIFT_STAMINA_COST,
  LOW_GRAVITY_AIR_CONTROL,
  LOW_GRAVITY_Y,
  LOW_HP_KNOCKBACK_MULT,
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
  OOC_REGEN_CAP_RATIO,
  OOC_REGEN_DELAY,
  OOC_REGEN_RATE,
  PERFECT_DODGE_STAMINA_REFUND,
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
  ROLL_IFRAME_DURATION,
  ROLL_SPEED,
  ROLL_STAMINA,
  SALTED_FISH_IMPULSE,
  SALTED_FISH_LIFETIME,
  SHOCK_BALL_BLAST_RADIUS,
  SHOCK_BALL_MASS,
  SHOCK_BALL_OVERLOAD_TIME,
  SHOCK_BALL_RADIUS,
  SHOCK_BALL_TASE_DURATION,
  SLACKER_POUCH_MASS,
  SLACKER_POUCH_POINTS,
  SLACKER_POUCH_RADIUS,
  SLACKER_POUCH_SPEED_MULT,
  SPECTATOR_FLIGHT_TIME,
  SPRINT_SPEED,
  SPRINT_STAMINA_COST,
  STADIUM_CORNER_CHAMFER,
  STADIUM_GOAL_DEPTH,
  STADIUM_GOAL_HALF_Z,
  STADIUM_GOAL_HEIGHT,
  STADIUM_HALF_X,
  STADIUM_HALF_Z,
  STADIUM_WALL_HEIGHT,
  STAMINA_REGEN_DELAY,
  STAMINA_REGEN_RATE,
  SUBMARINE_ABYSS_Y,
  SUBMARINE_HALF_X,
  SUBMARINE_HALF_Z,
  SUBMARINE_TOWER_HEIGHT,
  SUBMARINE_WATER_Y,
  TASER_CONTAGION_DURATION,
  TASER_CONTAGION_IMMUNITY,
  TASER_CONTAGION_RANGE,
  TASER_MASH_REDUCTION,
  TEAM_META,
  THROW_CHARGE_MAX,
  THROW_IMPULSE_MAX,
  THROW_IMPULSE_MIN,
  TROPHY_FALL_RESPAWN_DELAY,
  TROPHY_GOAL_RADIUS,
  TROPHY_GOAL_SHOCKWAVE_RADIUS,
  TROPHY_GRAB_STAMINA_COST,
  UNDERDOG_HP_RATIO,
  UNDERDOG_KO_MASH_MULT,
  UNDERDOG_OFFENSE_MULT,
  UNDERDOG_STAMINA_REGEN_MULT,
  UPRIGHT_KD,
  UPRIGHT_KP,
  WALK_SPEED,
  WALK_WOBBLE_AMPLITUDE,
  WALK_WOBBLE_FREQ,
  WEAPON_SPECS,
  isTrophyPropKind,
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
  type KillFeedInfo,
  type MapDynamicSnapshot,
  type MapId,
  type MutatorId,
  type PropKind,
  type PropSnapshot,
  type Quat,
  type SpectatorItemKind,
  type TrophyGoalZoneSnapshot,
  type Vec3,
  type WeaponKind,
} from '../shared/protocol.js';
import { BlackHoleMap } from './maps/BlackHoleMap.js';
import { BrokenIceMap } from './maps/BrokenIceMap.js';
import { OfficeDeskMap } from './maps/OfficeDeskMap.js';
import { SubmarineMap } from './maps/SubmarineMap.js';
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
  | { type: 'climb_up'; playerId: string }
  | { type: 'carrier_interrupt'; attackerId: string; targetId: string }
  | { type: 'super_shot'; playerId: string }
  | { type: 'overload_blast'; playerId: string; victims: number }
  | { type: 'ball_save'; playerId: string };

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
  lastHitCause: string | null;
  lastHazardCause: string | null;
  lastHazardTimer: number;
  lastHitTimer: number;
  /** Seconds since last HP damage (drives 4.5s out-of-combat "Catch Your Breath" regen) */
  timeSinceDamage: number;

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
  mantleCounterIntent: boolean;
  // Quiet water flap, roll i-frames, charged haymaker, clinch & edge stomp
  waterFlapCooldown: number;
  rollPerfectTriggered: boolean;
  punchHoldTimer: number;
  punchCharge: number;
  heavyPunchPower: number;
  collarJabCooldown: number;
  collarJabAnimTimer: number;
  edgeStompTargetId: string | null;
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
  /** Spectator landing warning ring & Golden Mega Bomb metadata */
  landingX: number;
  landingZ: number;
  landingDuration: number;
  landingRadius: number;
  isGoldenBomb: boolean;
  /** Brawl Ball: Shock Ball overload & super-shot tracking */
  shockHoldTimer: number;
  shockSuperShotTimer: number;
  shockSuperById: string | null;
  shockLastTouchId: string | null;
  shockLastTouchTeamId: number | null;
  shockSuperHitIds: Set<string>;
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
  private stageMode: 'arena' | 'podium' | 'stadium' = 'arena';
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
  public submarineMap = new SubmarineMap();
  public weaponSystem = new WeaponSystem();
  public hazardsActive = false;
  public overtimeActive = false;
  public goldenOvertime = false;
  public activeMutator: MutatorId = 'none';

  public trophyHeistMode = false;
  public brawlBallMode = false;
  private brawlGoalLocked = false;
  public respawnDelay = RESPAWN_DELAY;
  public respawnImmunity = 0;
  private trophyFrenzyActive = false;
  private trophyRespawnTimers = new Map<
    string,
    { kind: 'golden_trophy' | 'slacker_pouch'; timer: number; offsetX: number; offsetZ: number }
  >();
  private trophyLastGrabbers = new Map<
    string,
    Map<number, { ids: string[]; timer: number }>
  >();
  private trophyLiveMeta = new Map<
    string,
    { grabberCount: number; coopTeamId: number | null; tugOfWar: boolean; coopEventCd: number }
  >();
  private nextTrophySeq = 1;

  public autoRespawn = true;
  public inputLocked = false;
  public frozen = false;
  public onStatEvent?: (evt: PhysicsStatEvent) => void;
  public onTrophyScored?: (
    teamId: 0 | 1,
    points: number,
    scorerIds: string[],
    kind: 'golden_trophy' | 'slacker_pouch'
  ) => void;
  public onGoalScored?: (
    scoringTeamId: 0 | 1,
    scorerId: string | null,
    isOwnGoal: boolean,
    goalPos: Vec3
  ) => void;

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

  getStageMode(): 'arena' | 'podium' | 'stadium' {
    return this.stageMode;
  }

  getMapId(): MapId {
    return this.mapId;
  }

  getActiveStageBounds(): { hx: number; hz: number } {
    if (this.stageMode === 'podium') {
      return { hx: PODIUM_STAGE_HALF_X, hz: PODIUM_STAGE_HALF_Z };
    }
    if (this.stageMode === 'stadium') {
      return { hx: STADIUM_HALF_X, hz: STADIUM_HALF_Z };
    }
    if (this.mapId === 'office_desk') {
      return { hx: OFFICE_DESK_HALF_X, hz: OFFICE_DESK_HALF_Z };
    }
    if (this.mapId === 'black_hole') {
      return { hx: BLACK_HOLE_HALF_SIZE, hz: BLACK_HOLE_HALF_SIZE };
    }
    if (this.mapId === 'submarine') {
      return { hx: SUBMARINE_HALF_X, hz: SUBMARINE_HALF_Z };
    }
    return { hx: ARENA_HALF_SIZE, hz: ARENA_HALF_SIZE };
  }

  getAllProps(): PropEntity[] {
    return Array.from(this.props.values());
  }

  /** Configures Trophy Heist mode cleanly (called before setStageMode('arena', mapId)) */
  setTrophyHeistMode(
    enabled: boolean,
    onScored?: (
      teamId: 0 | 1,
      points: number,
      scorerIds: string[],
      kind: 'golden_trophy' | 'slacker_pouch'
    ) => void
  ): void {
    this.trophyHeistMode = enabled;
    this.onTrophyScored = enabled ? onScored : undefined;
    this.trophyFrenzyActive = false;
    this.goldenOvertime = false;
    this.trophyRespawnTimers.clear();
    this.trophyLastGrabbers.clear();
    this.trophyLiveMeta.clear();
  }

  /** Symmetric Red (-X) / Blue (+X) Team Goal Circles tailored safely for every expanded map */
  getTrophyGoalZones(): TrophyGoalZoneSnapshot[] {
    if (!this.trophyHeistMode || this.stageMode !== 'arena') return [];
    if (this.mapId === 'broken_ice') {
      const red = this.brokenIceMap.getTeamBaseCenter(0) ?? { x: -7.05, y: 0, z: 0 };
      const blue = this.brokenIceMap.getTeamBaseCenter(1) ?? { x: 7.05, y: 0, z: 0 };
      return [
        { teamId: 0, x: round3(red.x), y: round3(red.y), z: round3(red.z), radius: TROPHY_GOAL_RADIUS },
        { teamId: 1, x: round3(blue.x), y: round3(blue.y), z: round3(blue.z), radius: TROPHY_GOAL_RADIUS },
      ];
    }
    if (this.mapId === 'submarine') {
      const red = this.submarineMap.getTeamBaseCenter(0);
      const blue = this.submarineMap.getTeamBaseCenter(1);
      return [
        { teamId: 0, x: round3(red.x), y: round3(red.y), z: round3(red.z), radius: TROPHY_GOAL_RADIUS },
        { teamId: 1, x: round3(blue.x), y: round3(blue.y), z: round3(blue.z), radius: TROPHY_GOAL_RADIUS },
      ];
    }
    const goalX = this.mapId === 'office_desk' ? 7.6 : this.mapId === 'black_hole' ? 7.2 : 7.1;
    return [
      { teamId: 0, x: -goalX, y: 0, z: 0, radius: TROPHY_GOAL_RADIUS },
      { teamId: 1, x: goalX, y: 0, z: 0, radius: TROPHY_GOAL_RADIUS },
    ];
  }

  /** Safe spawn position on a team's base side (tracks live ice floes on Broken Ice!) */
  getTeamBaseSpawnPos(teamId: number, slotIdx = 0, teamSize = 1): Vec3 {
    const zones = this.getTrophyGoalZones();
    const safeTeam: 0 | 1 = teamId === 1 ? 1 : 0;
    const zone = zones.find((z) => z.teamId === safeTeam) ?? {
      teamId: safeTeam,
      x: safeTeam === 0 ? -7.05 : 7.05,
      y: 0,
      z: 0,
      radius: TROPHY_GOAL_RADIUS,
    };
    const inward = safeTeam === 0 ? 1.25 : -1.25;
    const zOffset =
      teamSize > 1 ? ((slotIdx % teamSize) / (teamSize - 1) - 0.5) * Math.min(4.2, teamSize * 1.15) : 0;
    return {
      x: zone.x + inward,
      y: zone.y + 1.65,
      z: clamp(zone.z + zOffset, -3.5, 3.5),
    };
  }

  /** Spawns the initial 1 golden trophy + 1 slacker pouch at center spotlight pad */
  spawnTrophiesForRound(): void {
    this.trophyRespawnTimers.clear();
    this.trophyLastGrabbers.clear();
    this.trophyLiveMeta.clear();
    this.trophyFrenzyActive = false;
    const dropY = this.mapId === 'submarine' ? SUBMARINE_TOWER_HEIGHT + 1.45 : 1.65;
    this.spawnTrophyProp('golden_trophy', 0, -0.55, dropY);
    this.spawnTrophyProp('slacker_pouch', 0, 0.95, dropY);
  }

  /** Triggers final 35s frenzy (or golden overtime): ensures 2 golden trophies are in play! */
  activateTrophyFrenzy(): void {
    this.trophyFrenzyActive = true;
    if (!this.trophyHeistMode || this.stageMode !== 'arena') return;
    let goldenCount = 0;
    for (const p of this.props.values()) {
      if (p.kind === 'golden_trophy') goldenCount++;
    }
    for (const r of this.trophyRespawnTimers.values()) {
      if (r.kind === 'golden_trophy') goldenCount++;
    }
    if (goldenCount < 2) {
      this.spawnTrophyProp('golden_trophy', 0, -1.65, 4.2);
      this.emitEvent('trophy_respawn', { x: 0, y: 2.8, z: -1.65 }, 1.25, {
        label: '🏆 双金杯空降!',
      });
    }
  }

  getTrophyMeta(propId: string): { grabberCount: number; coopTeamId: number | null; tugOfWar: boolean } | undefined {
    const meta = this.trophyLiveMeta.get(propId);
    if (!meta) return undefined;
    return {
      grabberCount: meta.grabberCount,
      coopTeamId: meta.coopTeamId,
      tugOfWar: meta.tugOfWar,
    };
  }

  private spawnTrophyProp(
    kind: 'golden_trophy' | 'slacker_pouch',
    offsetX: number,
    offsetZ: number,
    dropY = 1.65
  ): PropEntity {
    const id = `${kind}_${this.nextTrophySeq++}`;
    const radius = kind === 'golden_trophy' ? GOLDEN_TROPHY_RADIUS : SLACKER_POUCH_RADIUS;
    const prop = this.createProp(id, kind, { x: offsetX, y: dropY, z: offsetZ }, radius, {
      isTemporary: false,
    });
    this.trophyLiveMeta.set(id, {
      grabberCount: 0,
      coopTeamId: null,
      tugOfWar: false,
      coopEventCd: 0,
    });
    return prop;
  }

  /** Configures Beast Brawl Ball mode cleanly */
  setBrawlBallMode(
    enabled: boolean,
    onGoal?: (
      scoringTeamId: 0 | 1,
      scorerId: string | null,
      isOwnGoal: boolean,
      goalPos: Vec3
    ) => void
  ): void {
    this.brawlBallMode = enabled;
    this.brawlGoalLocked = false;
    this.onGoalScored = enabled ? onGoal : undefined;
  }

  getBrawlBallSpawnPos(teamId: number, slotIdx = 0, teamSize = 1): Vec3 {
    const safeTeam: 0 | 1 = teamId === 1 ? 1 : 0;
    const baseX = safeTeam === 0 ? -5.8 : 5.8;
    const isKeeperSlot = slotIdx === 0 && teamSize >= 2;
    const x = isKeeperSlot ? (safeTeam === 0 ? -8.6 : 8.6) : baseX;
    const fieldCount = isKeeperSlot ? 1 : Math.max(1, teamSize - (teamSize >= 2 ? 1 : 0));
    const fieldIdx = isKeeperSlot ? 0 : Math.max(0, slotIdx - (teamSize >= 2 ? 1 : 0));
    const zOffset =
      fieldCount > 1
        ? ((fieldIdx / (fieldCount - 1)) - 0.5) * Math.min(7.2, fieldCount * 2.4)
        : 0;
    return { x, y: 1.3, z: zOffset };
  }

  spawnShockBall(): PropEntity {
    for (const [id, p] of Array.from(this.props.entries())) {
      if (p.kind === 'shock_ball') this.removeProp(id);
    }
    this.brawlGoalLocked = false;
    const prop = this.createProp('shock_ball_main', 'shock_ball', { x: 0, y: 1.35, z: 0 }, SHOCK_BALL_RADIUS, {
      isTemporary: false,
    });
    prop.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    prop.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    return prop;
  }

  getShockBall(): PropEntity | undefined {
    for (const p of this.props.values()) {
      if (p.kind === 'shock_ball') return p;
    }
    return undefined;
  }

  resetShockBallForKickoff(): void {
    this.brawlGoalLocked = false;
    for (const c of this.characters.values()) {
      this.cancelMantleAndRestoreCollision(c);
      this.releaseGrab(c);
    }
    this.spawnShockBall();
  }

  strikeShockBall(
    attacker: CharacterEntity,
    prop: PropEntity,
    style: 'punch' | 'heavy_punch' | 'headbutt' | 'kick' | 'dropkick' | 'weapon',
    dirX: number,
    dirZ: number
  ): void {
    for (const other of this.characters.values()) {
      if (other.grabKind === 'prop' && other.grabTargetId === prop.id) {
        this.releaseGrab(other);
      }
    }
    const len = Math.max(0.01, Math.hypot(dirX, dirZ));
    const nx = dirX / len;
    const nz = dirZ / len;
    const hulkMult = attacker.hulkTimer > 0 ? 1.18 : 1.0;

    // Detect defensive goalkeeper save when clearing ball away from own goal!
    const pp = prop.body.translation();
    const myGoalX = attacker.teamId === 1 ? STADIUM_HALF_X : -STADIUM_HALF_X;
    const ballMovingTowardMyGoal =
      attacker.teamId === 0 ? prop.body.linvel().x < -3.5 : prop.body.linvel().x > 3.5;
    if (
      Math.abs(pp.x - myGoalX) < 4.5 &&
      Math.abs(pp.z) < STADIUM_GOAL_HALF_Z + 1.5 &&
      ballMovingTowardMyGoal &&
      (attacker.teamId === 0 ? nx > 0.25 : nx < -0.25)
    ) {
      this.onStatEvent?.({ type: 'ball_save', playerId: attacker.id });
    }

    prop.shockLastTouchId = attacker.id;
    prop.shockLastTouchTeamId = attacker.teamId;
    prop.shockHoldTimer = 0;

    if (style === 'dropkick') {
      const speed = 24.0 * hulkMult;
      prop.body.setLinvel({ x: nx * speed, y: 3.6, z: nz * speed }, true);
      prop.body.setAngvel({ x: nz * 22, y: 12, z: -nx * 22 }, true);
      prop.shockSuperShotTimer = 1.65;
      prop.shockSuperById = attacker.id;
      prop.shockSuperHitIds.clear();
      this.onStatEvent?.({ type: 'super_shot', playerId: attacker.id });
      this.emitEvent('ball_super_shot', pp, 1.55, {
        attackerId: attacker.id,
        tx: pp.x + nx * 3.0,
        ty: pp.y + 0.5,
        tz: pp.z + nz * 3.0,
        label: '🔥 超级重炮爆射!',
      });
      return;
    }

    const speed =
      (style === 'weapon'
        ? 18.5
        : style === 'heavy_punch'
          ? 16.5
          : style === 'kick'
            ? 15.8
            : style === 'headbutt'
              ? 14.8
              : 11.4) * hulkMult;
    const up =
      style === 'headbutt' ? 5.6 : style === 'weapon' ? 4.2 : style === 'punch' ? 2.6 : 3.9;
    prop.body.setLinvel({ x: nx * speed, y: up, z: nz * speed }, true);
    prop.body.setAngvel({ x: nz * 12, y: 6, z: -nx * 12 }, true);
    prop.shockSuperShotTimer = Math.max(0, prop.shockSuperShotTimer - 0.5);
    const label =
      style === 'weapon'
        ? '🏒 曲棍球猛抽!'
        : style === 'headbutt'
          ? '⚽ 头球攻门!'
          : style === 'heavy_punch'
            ? '⚽ 爆抽!'
            : '⚽ 传射!';
    this.emitEvent('ball_kick', pp, style === 'punch' ? 0.8 : 1.15, {
      attackerId: attacker.id,
      tx: pp.x + nx * 2.0,
      ty: pp.y + 0.4,
      tz: pp.z + nz * 2.0,
      label,
    });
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
        if (this.mapId === 'submarine') return this.submarineMap.pickSafeAirdropSpot();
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
      tryRollEvade: (target, attacker) => this.tryRollEvade(target, attacker),
      triggerWetElectricConduction: (shooter, primaryTarget, muzzle, dirX, dirZ, range) =>
        this.triggerWetElectricConduction(shooter, primaryTarget, muzzle, dirX, dirZ, range),
      strikeShockBall: (attacker, prop, style, dirX, dirZ) =>
        this.strikeShockBall(attacker, prop, style, dirX, dirZ),
    };
  }

  /** Helper to drop a weapon directly on the field (great for testing & lobby preview) */
  spawnWeapon(kind: WeaponKind, pos: Vec3): PropEntity {
    return this.weaponSystem.spawnWeaponDirect(this.createWeaponBridge(), kind, pos);
  }

  spawnAirdrop(pos?: Vec3): PropEntity {
    return this.weaponSystem.spawnAirdropCrate(this.createWeaponBridge(), pos);
  }

  setStageMode(mode: 'arena' | 'podium' | 'stadium', mapId?: MapId): void {
    if (mapId) this.mapId = mapId;
    this.stageMode = mode;

    // Release any grabs & equipped weapons before rebuilding stage colliders
    const bridge = this.createWeaponBridge();
    for (const c of this.characters.values()) {
      this.cancelMantleAndRestoreCollision(c);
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
      c.mantleCounterIntent = false;
      c.waterFlapCooldown = 0;
      c.rollPerfectTriggered = false;
      c.punchHoldTimer = 0;
      c.punchCharge = 0;
      c.heavyPunchPower = 0;
      c.collarJabCooldown = 0;
      c.collarJabAnimTimer = 0;
      c.edgeStompTargetId = null;
      c.torsoCollider.setFriction(0.78);
      c.torsoCollider.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Average);
      c.headCollider.setFriction(0.45);
      c.headCollider.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Average);
    }

    this.brokenIceMap.dispose(this.world);
    this.officeDeskMap.dispose(this.world);
    this.blackHoleMap.dispose(this.world);
    this.submarineMap.dispose(this.world);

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
    this.trophyRespawnTimers.clear();
    this.trophyLastGrabbers.clear();
    this.trophyLiveMeta.clear();
    this.trophyFrenzyActive = false;

    if (mode === 'podium') {
      this.setActiveMutator('none');
      this.buildPodiumColliders();
      this.clearAllProps();
    } else if (mode === 'stadium') {
      this.clearAllProps();
      this.weaponSystem.setBombPartyMode(this.activeMutator === 'bomb_party');
      this.buildStadiumColliders();
      this.spawnShockBall();
    } else {
      this.clearAllProps();
      this.weaponSystem.setBombPartyMode(this.activeMutator === 'bomb_party');
      if (this.mapId === 'broken_ice') {
        this.brokenIceMap.init(this.world, this.trophyHeistMode);
      } else if (this.mapId === 'office_desk') {
        this.officeDeskMap.init(this.world);
      } else if (this.mapId === 'black_hole') {
        this.blackHoleMap.init(this.world);
      } else if (this.mapId === 'submarine') {
        this.submarineMap.init(this.world, this.trophyHeistMode);
      } else {
        this.buildArenaColliders(this.mapId);
      }
      this.spawnInitialProps();
      if (this.trophyHeistMode) {
        this.spawnTrophiesForRound();
      }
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

  private buildStadiumColliders(): void {
    const worldGroups = makeCollisionGroups(
      GROUP_WORLD,
      GROUP_CHAR_BODY | GROUP_CHAR_HAND | GROUP_PROP
    );

    const floorHX = STADIUM_HALF_X + STADIUM_GOAL_DEPTH + 1.0;
    const floorHZ = STADIUM_HALF_Z + 1.0;
    const floorThick = 2.0;

    // 1. Flat bright turf pitch floor (top at y = 0)
    this.stageColliders.push(
      this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(floorHX, floorThick * 0.5, floorHZ)
          .setTranslation(0, -floorThick * 0.5, 0)
          .setFriction(0.66)
          .setRestitution(0.24)
          .setCollisionGroups(worldGroups),
        this.arenaBody
      )
    );

    const wallThick = 0.55;
    const wallH = STADIUM_WALL_HEIGHT;

    // 2. North & South high-elasticity perimeter energy walls
    for (const sideZ of [-1, 1]) {
      this.stageColliders.push(
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(STADIUM_HALF_X + 0.4, wallH * 0.5, wallThick * 0.5)
            .setTranslation(0, wallH * 0.5, sideZ * (STADIUM_HALF_Z + wallThick * 0.5))
            .setFriction(0.12)
            .setRestitution(0.88)
            .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max)
            .setCollisionGroups(worldGroups),
          this.arenaBody
        )
      );
    }

    // 3. West (-X) & East (+X) end-wall wings flanking the goal mouths + upper wall above crossbar
    const wingLen = STADIUM_HALF_Z - STADIUM_GOAL_HALF_Z;
    const wingCenterZ = STADIUM_GOAL_HALF_Z + wingLen * 0.5;
    for (const sideX of [-1, 1]) {
      for (const sideZ of [-1, 1]) {
        this.stageColliders.push(
          this.world.createCollider(
            RAPIER.ColliderDesc.cuboid(wallThick * 0.5, wallH * 0.5, wingLen * 0.5)
              .setTranslation(sideX * (STADIUM_HALF_X + wallThick * 0.5), wallH * 0.5, sideZ * wingCenterZ)
              .setFriction(0.12)
              .setRestitution(0.88)
              .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max)
              .setCollisionGroups(worldGroups),
            this.arenaBody
          )
        );
      }
      const upperH = Math.max(1.2, wallH - STADIUM_GOAL_HEIGHT);
      this.stageColliders.push(
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(wallThick * 0.5, upperH * 0.5, STADIUM_GOAL_HALF_Z)
            .setTranslation(
              sideX * (STADIUM_HALF_X + wallThick * 0.5),
              STADIUM_GOAL_HEIGHT + upperH * 0.5,
              0
            )
            .setFriction(0.12)
            .setRestitution(0.86)
            .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max)
            .setCollisionGroups(worldGroups),
          this.arenaBody
        )
      );

      // Physical Cylindrical Goalposts (North & South)
      for (const sideZ of [-1, 1]) {
        this.stageColliders.push(
          this.world.createCollider(
            RAPIER.ColliderDesc.cylinder(STADIUM_GOAL_HEIGHT * 0.5, 0.16)
              .setTranslation(sideX * STADIUM_HALF_X, STADIUM_GOAL_HEIGHT * 0.5, sideZ * STADIUM_GOAL_HALF_Z)
              .setFriction(0.15)
              .setRestitution(0.92)
              .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max)
              .setCollisionGroups(worldGroups),
            this.arenaBody
          )
        );
      }

      // Goal Interior Back Net, Side Nets & Top Net Roof
      const backX = sideX * (STADIUM_HALF_X + STADIUM_GOAL_DEPTH + 0.2);
      const midX = sideX * (STADIUM_HALF_X + STADIUM_GOAL_DEPTH * 0.5);
      this.stageColliders.push(
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(0.22, STADIUM_GOAL_HEIGHT * 0.5, STADIUM_GOAL_HALF_Z + 0.25)
            .setTranslation(backX, STADIUM_GOAL_HEIGHT * 0.5, 0)
            .setFriction(0.45)
            .setRestitution(0.25)
            .setCollisionGroups(worldGroups),
          this.arenaBody
        )
      );
      for (const sideZ of [-1, 1]) {
        this.stageColliders.push(
          this.world.createCollider(
            RAPIER.ColliderDesc.cuboid(STADIUM_GOAL_DEPTH * 0.5, STADIUM_GOAL_HEIGHT * 0.5, 0.2)
              .setTranslation(midX, STADIUM_GOAL_HEIGHT * 0.5, sideZ * (STADIUM_GOAL_HALF_Z + 0.2))
              .setFriction(0.35)
              .setRestitution(0.35)
              .setCollisionGroups(worldGroups),
            this.arenaBody
          )
        );
      }
      this.stageColliders.push(
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(STADIUM_GOAL_DEPTH * 0.5, 0.2, STADIUM_GOAL_HALF_Z + 0.2)
            .setTranslation(midX, STADIUM_GOAL_HEIGHT + 0.16, 0)
            .setFriction(0.3)
            .setRestitution(0.35)
            .setCollisionGroups(worldGroups),
          this.arenaBody
        )
      );
    }

    // 4. Four 45° Chamfered Corner Bumpers (rounded-corner feel — ball rebounds smoothly!)
    const chamferLen = Math.SQRT2 * STADIUM_CORNER_CHAMFER + 0.4;
    const cornerSpecs: Array<[number, number, number]> = [
      [-STADIUM_HALF_X + STADIUM_CORNER_CHAMFER * 0.5, -STADIUM_HALF_Z + STADIUM_CORNER_CHAMFER * 0.5, Math.PI / 4],
      [-STADIUM_HALF_X + STADIUM_CORNER_CHAMFER * 0.5, STADIUM_HALF_Z - STADIUM_CORNER_CHAMFER * 0.5, -Math.PI / 4],
      [STADIUM_HALF_X - STADIUM_CORNER_CHAMFER * 0.5, -STADIUM_HALF_Z + STADIUM_CORNER_CHAMFER * 0.5, -Math.PI / 4],
      [STADIUM_HALF_X - STADIUM_CORNER_CHAMFER * 0.5, STADIUM_HALF_Z - STADIUM_CORNER_CHAMFER * 0.5, Math.PI / 4],
    ];
    for (const [cx, cz, rot] of cornerSpecs) {
      this.stageColliders.push(
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(chamferLen * 0.5, wallH * 0.5, 0.28)
            .setTranslation(cx, wallH * 0.5, cz)
            .setRotation(quatFromAxisAngle(0, 1, 0, rot))
            .setFriction(0.1)
            .setRestitution(0.9)
            .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max)
            .setCollisionGroups(worldGroups),
          this.arenaBody
        )
      );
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
    const zSide = this.trophyHeistMode ? 4.2 : 0;
    if (this.mapId === 'cliffside') {
      if (!this.trophyHeistMode) {
        this.createProp('prop_crate_1', 'crate', { x: -4.2, y: 1.0, z: -3.2 }, 0.42);
        this.createProp('prop_ball_1', 'ball', { x: 4.2, y: 1.0, z: 3.0 }, 0.46);
      } else {
        const bridge = this.createWeaponBridge();
        this.weaponSystem.spawnWeaponDirect(bridge, 'salted_fish', { x: -2.4, y: 0.9, z: -4.1 });
        this.weaponSystem.spawnWeaponDirect(bridge, 'frying_pan', { x: 2.4, y: 0.9, z: 4.1 });
      }
    } else if (this.mapId === 'broken_ice') {
      // Spawn 2 fun melee starter weapons on the ice (kept off center lane in Trophy Heist!)
      const bridge = this.createWeaponBridge();
      this.weaponSystem.spawnWeaponDirect(bridge, 'plunger', { x: -2.8, y: 0.9, z: zSide ? -3.0 : 0 });
      this.weaponSystem.spawnWeaponDirect(bridge, 'frying_pan', { x: 2.8, y: 0.9, z: zSide ? 3.0 : 0 });
    } else if (this.mapId === 'office_desk') {
      // Spawn 2 office-themed starter weapons right on the giant desk!
      const bridge = this.createWeaponBridge();
      this.weaponSystem.spawnWeaponDirect(bridge, 'keyboard', { x: -3.2, y: 0.9, z: zSide ? -3.6 : 0.8 });
      this.weaponSystem.spawnWeaponDirect(bridge, 'americano', { x: 3.2, y: 0.9, z: zSide ? 3.6 : -0.8 });
    } else if (this.mapId === 'black_hole') {
      // Spawn 2 fun pillar-disruptor starter weapons in the sci-fi lab!
      const bridge = this.createWeaponBridge();
      this.weaponSystem.spawnWeaponDirect(bridge, 'taser', { x: -3.0, y: 0.9, z: zSide ? -3.4 : 0 });
      this.weaponSystem.spawnWeaponDirect(bridge, 'salted_fish', { x: 3.0, y: 0.9, z: zSide ? 3.4 : 0 });
    } else if (this.mapId === 'submarine') {
      // Spawn 2 fun deck weapons on the submarine fore & aft flanks!
      const bridge = this.createWeaponBridge();
      this.weaponSystem.spawnWeaponDirect(bridge, 'frying_pan', { x: -4.2, y: 0.9, z: 3.2 });
      this.weaponSystem.spawnWeaponDirect(bridge, 'plunger', { x: 4.2, y: 0.9, z: -3.2 });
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
      landingX?: number;
      landingZ?: number;
      landingDuration?: number;
      landingRadius?: number;
      isGoldenBomb?: boolean;
    }
  ): PropEntity {
    const rbDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(pos.x, pos.y, pos.z)
      .setLinearDamping(
        kind === 'golden_trophy'
          ? 4.4
          : kind === 'shock_ball'
            ? 0.46
            : kind === 'slacker_pouch'
              ? 2.1
              : kind === 'banana'
                ? 2.2
                : kind === 'airdrop_crate'
                  ? 2.0
                  : 1.0
      )
      .setAngularDamping(
        kind === 'golden_trophy'
          ? 6.0
          : kind === 'shock_ball'
            ? 0.55
            : kind === 'slacker_pouch'
              ? 3.0
              : kind === 'banana'
                ? 2.8
                : 1.2
      )
      .setCanSleep(false)
      .setCcdEnabled(
        kind === 'salted_fish' ||
          kind === 'bomb' ||
          kind === 'shock_ball' ||
          isWeaponKind(kind) ||
          kind === 'golden_trophy' ||
          kind === 'slacker_pouch'
      );
    if (kind === 'golden_trophy') {
      rbDesc.enabledRotations(false, true, false);
    }
    const body = this.world.createRigidBody(rbDesc);

    const groups = makeCollisionGroups(
      GROUP_PROP,
      GROUP_WORLD | GROUP_CHAR_BODY | GROUP_CHAR_HAND | GROUP_PROP
    );

    const spec = isWeaponKind(kind) ? WEAPON_SPECS[kind] : null;
    // Keep ground weapons & airdrop props ultra-light (0.3~0.7kg) with low restitution (0.1~0.2)
    // so 18kg characters kick them aside instead of getting tripped or launched!
    const propMass =
      kind === 'golden_trophy'
        ? GOLDEN_TROPHY_MASS
        : kind === 'shock_ball'
          ? SHOCK_BALL_MASS
          : kind === 'slacker_pouch'
            ? SLACKER_POUCH_MASS
            : spec
              ? clamp(spec.mass, 0.3, 0.7)
              : kind === 'ball'
                ? 0.55
                : 0.7;

    let colDesc: RAPIER.ColliderDesc;
    if (kind === 'golden_trophy') {
      colDesc = RAPIER.ColliderDesc.cylinder(0.46, 0.42)
        .setMass(propMass)
        .setFriction(0.72)
        .setRestitution(0.1)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min)
        .setCollisionGroups(groups);
    } else if (kind === 'shock_ball') {
      colDesc = RAPIER.ColliderDesc.ball(radius)
        .setMass(propMass)
        .setFriction(0.24)
        .setRestitution(0.86)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max)
        .setCollisionGroups(groups);
    } else if (kind === 'slacker_pouch') {
      colDesc = RAPIER.ColliderDesc.ball(radius * 0.92)
        .setMass(propMass)
        .setFriction(0.65)
        .setRestitution(0.24)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min)
        .setCollisionGroups(groups);
    } else if (kind === 'ball' || kind === 'bomb') {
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
    } else if (kind === 'americano' || kind === 'boba_tea') {
      colDesc = RAPIER.ColliderDesc.cylinder(0.22, kind === 'boba_tea' ? 0.16 : 0.15)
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
      landingX: opts?.landingX ?? pos.x,
      landingZ: opts?.landingZ ?? pos.z,
      landingDuration: opts?.landingDuration ?? 0,
      landingRadius: opts?.landingRadius ?? 0,
      isGoldenBomb: Boolean(opts?.isGoldenBomb),
      shockHoldTimer: 0,
      shockSuperShotTimer: 0,
      shockSuperById: null,
      shockLastTouchId: null,
      shockLastTouchTeamId: null,
      shockSuperHitIds: new Set<string>(),
    };
    this.props.set(id, prop);
    return prop;
  }

  spawnSpectatorThrowable(
    ownerId: string,
    item: SpectatorItemKind,
    rawTargetX: number,
    rawTargetZ: number,
    isGoldenBomb = false
  ): void {
    if (this.stageMode !== 'arena') return;
    const effectiveItem: SpectatorItemKind = isGoldenBomb ? 'bomb' : item;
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
      y: effectiveItem === 'salted_fish' ? 4.8 : 6.4,
      z: outDirZ * launchDist,
    };

    const flightTime = SPECTATOR_FLIGHT_TIME;
    const g = Math.abs(this.getCurrentGravityY());
    const targetY = effectiveItem === 'salted_fish' ? 0.7 : 0.25;
    const vx = (tx - startPos.x) / flightTime;
    const vz = (tz - startPos.z) / flightTime;
    const vy = (targetY - startPos.y + 0.5 * g * flightTime * flightTime) / flightTime;

    const id = `spec_${effectiveItem}_${this.nextTempPropSeq++}`;
    const radius = isGoldenBomb
      ? GOLDEN_BOMB_RADIUS
      : effectiveItem === 'banana'
        ? 0.32
        : effectiveItem === 'bomb'
          ? 0.36
          : 0.42;
    const lifetime =
      effectiveItem === 'banana'
        ? BANANA_LIFETIME
        : effectiveItem === 'salted_fish'
          ? SALTED_FISH_LIFETIME
          : BOMB_FUSE_TIME + 1.0;
    const landingRadius = isGoldenBomb ? 2.4 : effectiveItem === 'bomb' ? 1.55 : 0.95;

    this.createProp(id, effectiveItem, startPos, radius, {
      isTemporary: true,
      isSpectatorProp: true,
      ownerId,
      lifetime,
      fuseDuration: effectiveItem === 'bomb' ? BOMB_FUSE_TIME : 0,
      linvel: { x: vx, y: vy, z: vz },
      angvel:
        effectiveItem === 'salted_fish'
          ? { x: 2.5, y: 12.0, z: 3.0 }
          : { x: (Math.random() - 0.5) * 6, y: 5.0, z: (Math.random() - 0.5) * 6 },
      landingX: tx,
      landingZ: tz,
      landingDuration: flightTime,
      landingRadius,
      isGoldenBomb,
    });

    const label = isGoldenBomb
      ? '🌟 超级黄金巨弹来袭!'
      : effectiveItem === 'banana'
        ? '🍌 飞来香蕉皮!'
        : effectiveItem === 'bomb'
          ? '💣 小心炸弹!'
          : '🐟 咸鱼来袭!';
    this.emitEvent('spectator_throw', { x: tx, y: 1.5, z: tz }, isGoldenBomb ? 1.35 : 0.85, {
      attackerId: ownerId,
      label,
    });
  }

  emitCustomEvent(
    kind: CombatEventKind,
    pos: Vec3,
    intensity = 1.0,
    extra?: { attackerId?: string; targetId?: string; label?: string; killFeed?: KillFeedInfo }
  ): void {
    this.emitEvent(kind, pos, intensity, extra);
  }

  clearInput(id: string): void {
    const c = this.characters.get(id);
    if (!c) return;
    c.input = { moveX: 0, moveZ: 0, aimYaw: c.yaw, useAimYaw: false, flags: 0 };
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
      lastHitCause: null,
      lastHazardCause: null,
      lastHazardTimer: 0,
      lastHitTimer: 0,
      timeSinceDamage: OOC_REGEN_DELAY,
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
      mantleCounterIntent: false,
      waterFlapCooldown: 0,
      rollPerfectTriggered: false,
      punchHoldTimer: 0,
      punchCharge: 0,
      heavyPunchPower: 0,
      collarJabCooldown: 0,
      collarJabAnimTimer: 0,
      edgeStompTargetId: null,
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
    c.mantleCounterIntent = false;
    c.waterFlapCooldown = 0;
    c.rollPerfectTriggered = false;
    c.punchHoldTimer = 0;
    c.punchCharge = 0;
    c.heavyPunchPower = 0;
    c.collarJabCooldown = 0;
    c.collarJabAnimTimer = 0;
    c.edgeStompTargetId = null;
    c.torsoCollider.setFriction(0.78);
    c.torsoCollider.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Average);
    c.headCollider.setFriction(0.45);
    c.headCollider.setFrictionCombineRule(RAPIER.CoefficientCombineRule.Average);
    c.lastHitById = null;
    c.lastHitCause = null;
    c.lastHazardCause = null;
    c.lastHazardTimer = 0;
    c.lastHitTimer = 0;
    c.timeSinceDamage = OOC_REGEN_DELAY;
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
    extra?: {
      attackerId?: string;
      targetId?: string;
      label?: string;
      tx?: number;
      ty?: number;
      tz?: number;
      killFeed?: KillFeedInfo;
    }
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
      killFeed: extra?.killFeed,
    });
  }

  private resolveHitCauseLabel(kind: CombatEventKind, attacker?: CharacterEntity | null): string {
    switch (kind) {
      case 'keyboard_smash':
        return '⌨️机械键盘';
      case 'pan_clang':
        return '🍳平底锅';
      case 'fish_slap':
        return '🐟巨型咸鱼';
      case 'taser_zap':
      case 'electric_chain':
        return '⚡电击枪';
      case 'freeze_hit':
        return '🧊冰冻枪';
      case 'plunger_stick':
        return '🪠马桶搋子';
      case 'explosion':
        return '💣定时炸弹';
      case 'slip':
        return '🍌香蕉皮';
      case 'dropkick':
        return '🦵飞踢';
      case 'heavy_punch':
        return '💥蓄力重拳';
      case 'headbutt':
        return '🤯头槌';
      case 'back_throw':
        return '🤼过肩背摔';
      case 'throw':
        return '💪举高扔飞';
      case 'edge_stomp':
        return '👟崖边踩手';
      case 'kick':
        return '🦶扫腿';
      case 'crit':
        return '🥊暴击重拳';
      case 'punch':
        return '🥊快拳';
      case 'tomato_smash':
        return '🍅暴走番茄钟';
      case 'coffee_scald':
        return '☕滚烫咖啡';
      case 'fan_gust':
        return '🌀摇头风扇';
      default: {
        if (attacker?.heldWeaponId) {
          const prop = this.props.get(attacker.heldWeaponId);
          if (prop && isWeaponKind(prop.kind)) {
            const spec = WEAPON_SPECS[prop.kind];
            return `${spec.emoji}${spec.name}`;
          }
        }
        return '🥊重击';
      }
    }
  }

  drainEvents(): CombatEvent[] {
    const out = this.pendingEvents;
    this.pendingEvents = [];
    return out;
  }

  getTick(): number {
    return this.tickCount;
  }

  step(dtScale = 1.0): void {
    this.tickCount++;
    if (this.frozen) {
      return;
    }
    const safeScale = clamp(dtScale, 0.1, 1.0);
    const dt = FIXED_DT * safeScale;
    this.world.timestep = dt;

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
          this.overtimeActive,
          (target) => this.unfreezeCharacter(target, 'coffee')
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
      } else if (this.mapId === 'submarine') {
        this.submarineMap.step(
          dt,
          this.hazardsActive,
          this.characters.values(),
          this.props.values(),
          (k, p, i, ex) => this.emitEvent(k, p, i, ex),
          (victim) => this.eliminateCharacter(victim, 'ringout', '🌊 沉入深海淘汰!'),
          (c) => this.releaseGrab(c),
          this.overtimeActive,
          gravityRatio,
          this.activeMutator === 'infinite_espresso'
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
      (this.stageMode === 'arena' || this.stageMode === 'stadium') && this.hazardsActive,
      this.overtimeActive
    );
    this.updateProps(dt);
    if (this.trophyHeistMode && this.stageMode === 'arena') {
      this.updateTrophyProps(dt);
    }
    if (this.brawlBallMode && this.stageMode === 'stadium') {
      this.updateBrawlBall(dt);
    }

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
    c.respawnTimer = this.respawnDelay;
    c.hp = 0;
    this.parkDeadBody(c);
    const killerId = c.lastHitTimer > 0 ? c.lastHitById : null;
    const killer = killerId && killerId !== c.id ? this.characters.get(killerId) : undefined;
    const isSelf = !killer;
    let cause = c.lastHitCause ?? '🥊击飞';
    if (isSelf) {
      if (eventKind === 'shredder') {
        cause = '📄 掉进了碎纸机!';
      } else if (eventKind === 'freeze_death') {
        cause = '🧊 在冰海冻成冰棍!';
      } else if (eventKind === 'black_hole_swallow') {
        cause = '🌀 被黑洞一口吞噬!';
      } else if (c.lastHazardTimer > 0 && c.lastHazardCause) {
        cause = `${c.lastHazardCause} 送出场外!`;
      } else if (c.hp <= 0) {
        cause = '💔 重伤倒地出局!';
      } else if (this.mapId === 'black_hole') {
        cause = '🌌 坠入了反应堆深渊!';
      } else {
        cause = '🍌 脚滑掉下悬崖!';
      }
    }
    const killFeed: KillFeedInfo = {
      kind: 'elimination',
      cause,
      killerName: killer?.name,
      killerSpecies: killer?.species,
      killerTeamId: killer?.teamId ?? null,
      victimName: c.name,
      victimSpecies: c.species,
      victimTeamId: c.teamId,
      isSelf,
    };
    this.emitEvent(eventKind, pos, 1.35, {
      attackerId: killerId ?? undefined,
      targetId: c.id,
      label,
      killFeed,
    });
    this.onStatEvent?.({
      type: 'ringout',
      killerId,
      victimId: c.id,
      isFriendly: this.isFriendlyPair(killerId, c),
      isSelf,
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
    this.cancelPunchCharge(target);
    this.cancelMantleAndRestoreCollision(target);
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
      target.lastHitCause = '⚡电击枪';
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
    this.cancelPunchCharge(target);
    this.cancelMantleAndRestoreCollision(target);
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
      target.lastHitCause = '🧊冰冻枪';
      target.lastHitTimer = 6.5;
    }
  }

  private unfreezeCharacter(
    c: CharacterEntity,
    reason: 'expire' | 'mash' | 'shatter' | 'cliff' | 'coffee'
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
      reason === 'coffee'
        ? '♨️ 热咖啡秒解冻!'
        : reason === 'mash'
          ? '🧊 震碎冰块!'
          : reason === 'shatter'
            ? '💥 重击碎冰!'
            : reason === 'cliff'
              ? '🧊 破冰救命!'
              : '🧊 解冻!';
    const eventKind: CombatEventKind =
      reason === 'coffee' ? 'coffee_thaw' : reason === 'expire' ? 'wake' : 'ice_shatter';
    this.emitEvent(eventKind, { x: pos.x, y: pos.y + 0.5, z: pos.z }, reason === 'expire' ? 0.8 : 1.05, {
      targetId: c.id,
      label,
    });
  }

  isRollInvincible(target: CharacterEntity): boolean {
    if (target.action !== 'roll') return false;
    const elapsed = target.actionDuration - target.actionTimer;
    return elapsed >= 0 && elapsed <= ROLL_IFRAME_DURATION;
  }

  tryRollEvade(target: CharacterEntity, attacker: CharacterEntity | null): boolean {
    if (!this.isRollInvincible(target)) return false;
    if (!target.rollPerfectTriggered) {
      target.rollPerfectTriggered = true;
      target.stamina = Math.min(MAX_STAMINA, target.stamina + PERFECT_DODGE_STAMINA_REFUND);
      target.exhaustTimer = 0;
      target.punchCooldown = 0;
      target.hitSquash = 0.45;
      const tp = target.body.translation();
      this.emitEvent('perfect_dodge', { x: tp.x, y: tp.y + 0.55, z: tp.z }, 1.05, {
        attackerId: attacker?.id,
        targetId: target.id,
        label: '✨ 极限闪避!',
      });
    }
    return true;
  }

  private triggerWetElectricConduction(
    shooter: CharacterEntity,
    primaryTarget: CharacterEntity | null,
    muzzle: Vec3,
    dirX: number,
    dirZ: number,
    range: number
  ): { hitPuddlePos?: Vec3 } {
    if (this.stageMode !== 'arena') return {};

    let conductOrigin: Vec3 | null = null;
    let mode: 'coffee' | 'ice_wet' | null = null;
    let hitPuddlePos: Vec3 | undefined;

    if (this.mapId === 'office_desk') {
      if (primaryTarget) {
        const tp = primaryTarget.body.translation();
        const puddle = this.officeDeskMap.isInActiveCoffeePuddle(tp.x, tp.z, 0.35);
        if (puddle) {
          conductOrigin = { x: tp.x, y: tp.y + 0.25, z: tp.z };
          mode = 'coffee';
        }
      } else {
        const puddle = this.officeDeskMap.findCoffeePuddleAlongRay(muzzle, dirX, dirZ, range);
        if (puddle) {
          conductOrigin = { x: puddle.x, y: 0.22, z: puddle.z };
          hitPuddlePos = { x: puddle.x, y: 0.14, z: puddle.z };
          mode = 'coffee';
        }
      }
    } else if (this.mapId === 'broken_ice' && primaryTarget && primaryTarget.chillRatio > 0.15) {
      const tp = primaryTarget.body.translation();
      conductOrigin = { x: tp.x, y: tp.y + 0.25, z: tp.z };
      mode = 'ice_wet';
    }

    if (!conductOrigin || !mode) return {};

    let zappedAny = false;
    for (const other of this.characters.values()) {
      if (other.id === shooter.id || other.id === primaryTarget?.id) continue;
      if (other.action === 'dead' || other.action === 'ko' || other.tasedTimer > 0) continue;
      const op = other.body.translation();
      const dist = Math.hypot(op.x - conductOrigin.x, op.z - conductOrigin.z);
      if (dist > ELECTRIC_CONDUCTION_RADIUS) continue;

      const isWet =
        mode === 'coffee'
          ? Boolean(this.officeDeskMap.isInActiveCoffeePuddle(op.x, op.z, 0.4))
          : other.chillRatio > 0.15;
      if (!isWet) continue;

      this.setCharacterTased(other, ELECTRIC_CONDUCTION_DURATION, shooter);
      this.emitEvent('electric_chain', conductOrigin, 1.15, {
        attackerId: shooter.id,
        targetId: other.id,
        tx: op.x,
        ty: op.y + 0.35,
        tz: op.z,
        label: '⚡ 水滩导电!',
      });
      zappedAny = true;
    }

    if (!zappedAny && hitPuddlePos) {
      this.emitEvent('electric_chain', hitPuddlePos, 0.9, {
        attackerId: shooter.id,
        tx: hitPuddlePos.x + 0.6,
        ty: hitPuddlePos.y + 0.35,
        tz: hitPuddlePos.z + 0.6,
        label: '⚡ 水滩导电!',
      });
    }

    return { hitPuddlePos };
  }

  private isFriendlyPair(aId: string | null, b: CharacterEntity): boolean {
    if (!aId || aId === b.id || b.teamId === null) return false;
    const a = this.characters.get(aId);
    return Boolean(a && a.teamId !== null && a.teamId === b.teamId);
  }

  private detonateBomb(prop: PropEntity): void {
    const bp = prop.body.translation();
    const isGolden = prop.isGoldenBomb;
    const blastRadius = isGolden ? BOMB_BLAST_RADIUS * GOLDEN_BOMB_BLAST_RADIUS_MULT : BOMB_BLAST_RADIUS;
    const powerMult = isGolden ? GOLDEN_BOMB_POWER_MULT : 1.0;

    this.emitEvent('explosion', { x: bp.x, y: bp.y + 0.4, z: bp.z }, isGolden ? 2.35 : 1.9, {
      attackerId: prop.ownerId ?? undefined,
      label: isGolden ? '🌟 黄金大爆炸!' : 'BOOM!',
    });

    for (const target of this.characters.values()) {
      if (target.action === 'dead') continue;
      const tp = target.body.translation();
      const dx = tp.x - bp.x;
      const dy = tp.y - bp.y;
      const dz = tp.z - bp.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > blastRadius) continue;

      const falloff = clamp(1 - dist / blastRadius, 0.35, 1.0);
      const distXZ = Math.max(0.05, Math.hypot(dx, dz));
      const attacker = prop.ownerId ? this.characters.get(prop.ownerId) ?? null : null;

      this.applyHit(
        attacker,
        target,
        {
          damage: BOMB_BLAST_DAMAGE * falloff * powerMult,
          dizzy: BOMB_BLAST_DIZZY * falloff * powerMult,
          impulse: {
            x: (dx / distXZ) * BOMB_BLAST_IMPULSE * falloff * powerMult,
            y: BOMB_BLAST_UP_IMPULSE * falloff * Math.min(1.3, powerMult),
            z: (dz / distXZ) * BOMB_BLAST_IMPULSE * falloff * powerMult,
          },
          kind: 'explosion',
          label: isGolden ? '🌟 黄金炸飞!' : falloff > 0.6 ? '炸飞!' : undefined,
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

      // Out of bounds / abyss handling (skip held, attached, trophy, or shock_ball props)
      if (
        !prop.heldById &&
        !prop.attachedToId &&
        !isTrophyPropKind(prop.kind) &&
        prop.kind !== 'shock_ball' &&
        p.y < ABYSS_Y
      ) {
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
              target.lastHitCause = '🍌香蕉皮';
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
      if (prop.thrownTimer > 0 && !isTrophyPropKind(prop.kind) && prop.kind !== 'shock_ball') {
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

  private updateBrawlBall(dt: number): void {
    const ball = this.getShockBall();
    if (!ball) return;

    const bp = ball.body.translation();
    const blv = ball.body.linvel();

    // Safety clamp if ball ever glitched out of stadium bounds
    if (
      bp.y < -1.5 ||
      bp.y > 14.0 ||
      Math.abs(bp.x) > STADIUM_HALF_X + STADIUM_GOAL_DEPTH + 1.5 ||
      Math.abs(bp.z) > STADIUM_HALF_Z + 1.8
    ) {
      ball.body.setTranslation({ x: 0, y: 1.5, z: 0 }, true);
      ball.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      ball.shockSuperShotTimer = 0;
      ball.shockHoldTimer = 0;
      return;
    }

    const speed = Math.hypot(blv.x, blv.y, blv.z);
    if (speed > 26.5) {
      const s = 26.5 / speed;
      ball.body.setLinvel({ x: blv.x * s, y: blv.y * s, z: blv.z * s }, true);
    }

    // 1. Check if anyone is currently holding the Shock Ball -> 3.5s Overload Self-Destruct!
    let holder: CharacterEntity | null = null;
    for (const c of this.characters.values()) {
      if (c.action !== 'dead' && c.grabKind === 'prop' && c.grabTargetId === ball.id) {
        holder = c;
        break;
      }
    }

    if (holder && !this.brawlGoalLocked) {
      ball.shockLastTouchId = holder.id;
      ball.shockLastTouchTeamId = holder.teamId;
      ball.shockHoldTimer += dt;
      ball.shockSuperShotTimer = 0;

      if (ball.shockHoldTimer >= SHOCK_BALL_OVERLOAD_TIME) {
        const blastPos = { ...ball.body.translation() };
        for (const c of this.characters.values()) {
          if (c.grabKind === 'prop' && c.grabTargetId === ball.id) {
            this.releaseGrab(c);
          }
        }
        let victims = 0;
        for (const c of this.characters.values()) {
          if (c.action === 'dead') continue;
          const cp = c.body.translation();
          const dx = cp.x - blastPos.x;
          const dz = cp.z - blastPos.z;
          const dist = Math.hypot(dx, cp.y - blastPos.y, dz);
          if (dist <= SHOCK_BALL_BLAST_RADIUS) {
            victims++;
            this.setCharacterTased(c, SHOCK_BALL_TASE_DURATION, holder);
            const distXZ = Math.max(0.08, Math.hypot(dx, dz));
            c.body.applyImpulse(
              { x: (dx / distXZ) * 78, y: 52, z: (dz / distXZ) * 78 },
              true
            );
          }
        }
        const popAngle = Math.random() * Math.PI * 2;
        ball.body.setLinvel(
          { x: Math.cos(popAngle) * 4.8, y: 11.4, z: Math.sin(popAngle) * 4.8 },
          true
        );
        ball.shockHoldTimer = 0;
        this.onStatEvent?.({ type: 'overload_blast', playerId: holder.id, victims });
        this.emitEvent('ball_overload', blastPos, 1.55, {
          attackerId: holder.id,
          label: '⚡ 过载自爆!',
        });
      }
    } else {
      ball.shockHoldTimer = Math.max(0, ball.shockHoldTimer - dt * 2.5);
    }

    // 2. Super-Shot Blazing Goalkeeper Smash & Soft Body Dribble Touch!
    if (ball.shockSuperShotTimer > 0) {
      ball.shockSuperShotTimer = Math.max(0, ball.shockSuperShotTimer - dt);
      if (speed > 8.5) {
        for (const target of this.characters.values()) {
          if (target.action === 'dead') continue;
          if (target.id === ball.shockSuperById && ball.shockSuperShotTimer > 1.35) continue;
          if (ball.shockSuperHitIds.has(target.id)) continue;
          const tp = target.body.translation();
          const d = Math.hypot(tp.x - bp.x, tp.y + 0.1 - bp.y, tp.z - bp.z);
          if (d < ball.radius + CHAR_TORSO_RADIUS + 0.34) {
            ball.shockSuperHitIds.add(target.id);
            const hLen = Math.max(0.05, Math.hypot(blv.x, blv.z));
            const nx = blv.x / hLen;
            const nz = blv.z / hLen;
            const shooter = ball.shockSuperById ? this.characters.get(ball.shockSuperById) ?? null : null;
            this.releaseGrab(target);
            this.applyHit(shooter, target, {
              damage: 10,
              dizzy: 46,
              impulse: { x: nx * 138, y: 42, z: nz * 138 },
              kind: 'dropkick',
              label: '🔥 连人带球轰飞!',
            });
            ball.body.setLinvel({ x: blv.x * 0.78, y: Math.max(blv.y * 0.6, 1.4), z: blv.z * 0.78 }, true);
          }
        }
      }
    } else if (!holder && !this.brawlGoalLocked) {
      for (const c of this.characters.values()) {
        if (c.action === 'dead' || c.action === 'ko') continue;
        const cp = c.body.translation();
        const dx = bp.x - cp.x;
        const dz = bp.z - cp.z;
        const distXZ = Math.hypot(dx, dz);
        if (distXZ < ball.radius + CHAR_TORSO_RADIUS + 0.16 && Math.abs(bp.y - cp.y) < 0.95) {
          const clv = c.body.linvel();
          const cSpd = Math.hypot(clv.x, clv.z);
          if (cSpd > 1.2) {
            ball.shockLastTouchId = c.id;
            ball.shockLastTouchTeamId = c.teamId;
            const nx = dx / Math.max(0.05, distXZ);
            const nz = dz / Math.max(0.05, distXZ);
            ball.body.applyImpulse({ x: nx * 2.8 * dt * 16, y: 0.3, z: nz * 2.8 * dt * 16 }, true);
          }
        }
      }
    }

    // 3. Goal-Line Detection!
    if (this.brawlGoalLocked || !this.hazardsActive) return;
    if (Math.abs(bp.z) <= STADIUM_GOAL_HALF_Z && bp.y <= STADIUM_GOAL_HEIGHT + 0.15) {
      let scoringTeamId: 0 | 1 | null = null;
      if (bp.x < -(STADIUM_HALF_X + 0.38)) {
        scoringTeamId = 1; // Ball crossed Red's (-X) goal line -> Blue scores!
      } else if (bp.x > STADIUM_HALF_X + 0.38) {
        scoringTeamId = 0; // Ball crossed Blue's (+X) goal line -> Red scores!
      }

      if (scoringTeamId !== null) {
        this.brawlGoalLocked = true;
        ball.shockHoldTimer = 0;
        ball.shockSuperShotTimer = 0;

        for (const c of this.characters.values()) {
          if (c.grabKind === 'prop' && c.grabTargetId === ball.id) {
            this.releaseGrab(c);
          }
        }

        // Comical Goal-Mouth Shockwave blasting nearby keepers & strikers!
        const goalX = scoringTeamId === 1 ? -STADIUM_HALF_X : STADIUM_HALF_X;
        const goalPos: Vec3 = { x: goalX, y: 1.2, z: clamp(bp.z, -1.8, 1.8) };
        for (const c of this.characters.values()) {
          if (c.action === 'dead') continue;
          const cp = c.body.translation();
          const dx = cp.x - goalPos.x;
          const dz = cp.z - goalPos.z;
          const d = Math.hypot(dx, dz);
          if (d < 5.2) {
            const nx = d > 0.1 ? dx / d : scoringTeamId === 1 ? 1 : -1;
            const nz = d > 0.1 ? dz / d : 0;
            const falloff = clamp(1 - d / 5.5, 0.3, 1);
            c.body.applyImpulse(
              { x: nx * 125 * falloff, y: 68 * falloff, z: nz * 125 * falloff },
              true
            );
            c.hitSquash = 0.85;
          }
        }

        const scorer = ball.shockLastTouchId ? this.characters.get(ball.shockLastTouchId) : undefined;
        const isOwnGoal = Boolean(
          scorer && scorer.teamId !== null && scorer.teamId !== scoringTeamId
        );
        const scoreMeta = TEAM_META[scoringTeamId];
        const scoreText = isOwnGoal && scorer
          ? `🤡 乌龙球！${scorer.name} 帮${scoreMeta.name}攻破自家大门！`
          : scorer
            ? `⚽ GOAL!! ${scorer.name} 为${scoreMeta.name}劲射破门！`
            : `⚽ GOAL!! ${scoreMeta.name} 攻破球门 +1 球！`;

        this.emitEvent(isOwnGoal ? 'own_goal' : 'goal_scored', goalPos, 1.65, {
          attackerId: scorer?.id,
          tx: scoringTeamId,
          label: isOwnGoal ? '🤡 乌龙球!!' : '⚽ GOAL!!',
          killFeed: {
            kind: 'goal_scored',
            cause: isOwnGoal ? '🤡乌龙球' : '⚽破门得分',
            scoreTeamId: scoringTeamId,
            scorePoints: 1,
            scoreText,
          },
        });

        this.onGoalScored?.(scoringTeamId, scorer?.id ?? null, isOwnGoal, goalPos);
      }
    }
  }

  private scheduleTrophyRespawn(
    kind: 'golden_trophy' | 'slacker_pouch',
    delaySec: number,
    offsetZ?: number
  ): void {
    const key = `resp_${this.nextTrophySeq++}`;
    const z =
      offsetZ ??
      (kind === 'golden_trophy'
        ? this.trophyFrenzyActive
          ? (Math.random() < 0.5 ? -1.4 : 0.4)
          : -0.55
        : 0.95);
    const x = (Math.random() - 0.5) * 0.7;
    this.trophyRespawnTimers.set(key, { kind, timer: delaySec, offsetX: x, offsetZ: z });
  }

  private updateTrophyProps(dt: number): void {
    // 1. Tick pending trophy respawns at center spotlight pad
    for (const [key, entry] of Array.from(this.trophyRespawnTimers.entries())) {
      entry.timer -= dt;
      if (entry.timer <= 0) {
        this.trophyRespawnTimers.delete(key);
        const dropY = this.mapId === 'submarine' ? this.submarineMap.getTowerTopY() + 1.8 : 2.2;
        this.spawnTrophyProp(entry.kind, entry.offsetX, entry.offsetZ, dropY);
        this.emitEvent('trophy_respawn', { x: entry.offsetX, y: dropY, z: entry.offsetZ }, 1.0, {
          label: entry.kind === 'golden_trophy' ? '🏆 金杯已回归中央!' : '🧧 福袋已回归中央!',
        });
      }
    }

    // 2. Decay recent grabber attribution timers (for alley-oop thrown pouches)
    for (const [propId, teamMap] of Array.from(this.trophyLastGrabbers.entries())) {
      if (!this.props.has(propId)) {
        this.trophyLastGrabbers.delete(propId);
        continue;
      }
      for (const [tid, rec] of Array.from(teamMap.entries())) {
        rec.timer -= dt;
        if (rec.timer <= 0) teamMap.delete(tid);
      }
    }

    const goalZones = this.getTrophyGoalZones();
    const toRemove: string[] = [];
    const fallThreshold =
      this.mapId === 'office_desk'
        ? -4.5
        : this.mapId === 'black_hole'
          ? -6.3
          : this.mapId === 'broken_ice'
            ? -3.2
            : -6.5;

    for (const prop of Array.from(this.props.values())) {
      if (!isTrophyPropKind(prop.kind)) continue;
      const pp = prop.body.translation();

      // A. Fallen into abyss / shredder / icy depths / black hole singularity core!
      const swallowedByBH =
        this.mapId === 'black_hole' &&
        this.blackHoleMap.isPulling() &&
        Math.hypot(pp.x, pp.y - 2.7, pp.z) < 1.25;
      if (pp.y < fallThreshold || swallowedByBH) {
        for (const c of this.characters.values()) {
          if (c.grabKind === 'prop' && c.grabTargetId === prop.id) {
            this.releaseGrab(c);
          }
        }
        this.scheduleTrophyRespawn(prop.kind, TROPHY_FALL_RESPAWN_DELAY);
        this.emitEvent('trophy_respawn', { x: 0, y: 1.8, z: 0 }, 0.9, {
          label: '✨ 奖杯掉落，1.5s后重置中央！',
        });
        toRemove.push(prop.id);
        continue;
      }

      // B. Gather active grabbers & compute coop / tug-of-war state
      const grabbers: CharacterEntity[] = [];
      for (const c of this.characters.values()) {
        if (c.action !== 'dead' && c.grabKind === 'prop' && c.grabTargetId === prop.id) {
          grabbers.push(c);
        }
      }
      const redGrabbers = grabbers.filter((g) => g.teamId === 0);
      const blueGrabbers = grabbers.filter((g) => g.teamId === 1);
      const tugOfWar = redGrabbers.length > 0 && blueGrabbers.length > 0;
      const coopTeamId: number | null =
        prop.kind === 'golden_trophy'
          ? redGrabbers.length >= 2 && blueGrabbers.length === 0
            ? 0
            : blueGrabbers.length >= 2 && redGrabbers.length === 0
              ? 1
              : null
          : null;

      let meta = this.trophyLiveMeta.get(prop.id);
      if (!meta) {
        meta = { grabberCount: 0, coopTeamId: null, tugOfWar: false, coopEventCd: 0 };
        this.trophyLiveMeta.set(prop.id, meta);
      }
      meta.coopEventCd = Math.max(0, meta.coopEventCd - dt);
      const enteredCoop = coopTeamId !== null && meta.coopTeamId === null;
      meta.grabberCount = grabbers.length;
      meta.coopTeamId = coopTeamId;
      meta.tugOfWar = tugOfWar;

      // Record attribution for alley-oop thrown pouches / last carriers
      if (grabbers.length > 0) {
        let teamMap = this.trophyLastGrabbers.get(prop.id);
        if (!teamMap) {
          teamMap = new Map();
          this.trophyLastGrabbers.set(prop.id, teamMap);
        }
        if (redGrabbers.length > 0) {
          teamMap.set(0, { ids: redGrabbers.map((g) => g.id), timer: 5.0 });
        }
        if (blueGrabbers.length > 0) {
          teamMap.set(1, { ids: blueGrabbers.map((g) => g.id), timer: 5.0 });
        }
      }

      if (enteredCoop && meta.coopEventCd <= 0) {
        meta.coopEventCd = 2.5;
        this.emitEvent('trophy_coop', { x: pp.x, y: pp.y + 1.0, z: pp.z }, 0.9, {
          attackerId: grabbers[0]?.id,
          label: '🤝 合力狂奔!',
        });
      }

      // C. Golden Trophy custom weighty drag / coop levitation / real tug-of-war physics!
      if (prop.kind === 'golden_trophy') {
        const plv = prop.body.linvel();
        if (coopTeamId !== null) {
          // 2+ same-team teammates lift the golden trophy slightly off the ground and sprint fast!
          prop.body.setLinearDamping(1.65);
          let avgX = 0;
          let avgY = 0;
          let avgZ = 0;
          let avgFwdX = 0;
          let avgFwdZ = 0;
          for (const g of grabbers) {
            const gp = g.body.translation();
            const gf = forwardFromYaw(g.yaw);
            avgX += gp.x;
            avgY += gp.y;
            avgZ += gp.z;
            avgFwdX += gf.x;
            avgFwdZ += gf.z;
          }
          const n = grabbers.length;
          avgX /= n;
          avgY /= n;
          avgZ /= n;
          const fLen = Math.hypot(avgFwdX, avgFwdZ);
          const fx = fLen > 0.05 ? avgFwdX / fLen : 0;
          const fz = fLen > 0.05 ? avgFwdZ / fLen : 0;
          const desired = { x: avgX + fx * 0.65, y: Math.max(0.76, avgY + 0.16), z: avgZ + fz * 0.65 };
          prop.body.applyImpulse(
            {
              x: clamp((desired.x - pp.x) * 195 - plv.x * 26, -240, 240) * dt,
              y: clamp((desired.y - pp.y) * 260 - plv.y * 30 + Math.abs(this.getCurrentGravityY()) * GOLDEN_TROPHY_MASS, -220, 420) * dt,
              z: clamp((desired.z - pp.z) * 195 - plv.z * 26, -240, 240) * dt,
            },
            true
          );
          // Gently keep teammates clustered alongside the cup so they feel locked in sync!
          for (const g of grabbers) {
            const gp = g.body.translation();
            const dx = pp.x - gp.x;
            const dz = pp.z - gp.z;
            const d = Math.hypot(dx, dz);
            if (d > 1.35) {
              g.body.applyImpulse({ x: (dx / d) * 65 * dt, y: 0, z: (dz / d) * 65 * dt }, true);
            }
          }
        } else if (grabbers.length === 1) {
          // Single grabber: heavy ground drag right ahead of them!
          prop.body.setLinearDamping(4.0);
          const g = grabbers[0];
          const gp = g.body.translation();
          const gf = forwardFromYaw(g.yaw);
          const desired = { x: gp.x + gf.x * 0.92, y: Math.max(0.46, gp.y - 0.18), z: gp.z + gf.z * 0.92 };
          const hulkMult = g.hulkTimer > 0 ? 1.28 : 1.0;
          prop.body.applyImpulse(
            {
              x: clamp((desired.x - pp.x) * 125 * hulkMult - plv.x * 20, -165, 165) * dt,
              y: clamp((desired.y - pp.y) * 90 - plv.y * 14, -90, 140) * dt,
              z: clamp((desired.z - pp.z) * 125 * hulkMult - plv.z * 20, -165, 165) * dt,
            },
            true
          );
        } else if (grabbers.length >= 2) {
          // Multi-team tug-of-war! Each grabber tugs the cup toward their facing/move direction!
          prop.body.setLinearDamping(3.6);
          for (const g of grabbers) {
            const gp = g.body.translation();
            const gf = forwardFromYaw(g.yaw);
            const mvLen = Math.hypot(g.input.moveX, g.input.moveZ);
            const tx = mvLen > 0.15 ? g.input.moveX / mvLen : gf.x;
            const tz = mvLen > 0.15 ? g.input.moveZ / mvLen : gf.z;
            const pullStr = (g.hulkTimer > 0 ? 1.3 : 1.0) * (this.activeMutator === 'giant_sumo' ? 1.15 : 1.0);
            const desiredX = gp.x + tx * 1.05;
            const desiredZ = gp.z + tz * 1.05;
            prop.body.applyImpulse(
              {
                x: clamp((desiredX - pp.x) * 98 * pullStr, -140, 140) * dt,
                y: 0,
                z: clamp((desiredZ - pp.z) * 98 * pullStr, -140, 140) * dt,
              },
              true
            );
            // Counter-pull on grabber so tug-of-war feels genuinely weighty!
            const dx = pp.x - gp.x;
            const dz = pp.z - gp.z;
            const d = Math.hypot(dx, dz);
            if (d > 1.2) {
              g.body.applyImpulse({ x: (dx / d) * 58 * dt, y: 0, z: (dz / d) * 58 * dt }, true);
            }
          }
        } else {
          prop.body.setLinearDamping(4.4);
        }
      }

      // D. Check Scoring inside Red / Blue Team Goal Zones!
      if (!this.hazardsActive) continue;
      for (const zone of goalZones) {
        const dXZ = Math.hypot(pp.x - zone.x, pp.z - zone.z);
        if (dXZ <= zone.radius + prop.radius * 0.28 && pp.y >= zone.y - 0.65 && pp.y <= zone.y + 3.2) {
          const points = prop.kind === 'golden_trophy' ? GOLDEN_TROPHY_POINTS : SLACKER_POUCH_POINTS;
          const teamGrabbers = grabbers.filter((g) => g.teamId === zone.teamId).map((g) => g.id);
          const recentTeamIds = this.trophyLastGrabbers.get(prop.id)?.get(zone.teamId)?.ids ?? [];
          const scorerIds = teamGrabbers.length > 0 ? teamGrabbers : recentTeamIds;

          // Release everyone holding this trophy
          for (const c of grabbers) {
            this.releaseGrab(c);
          }

          // Gentle celebratory shockwave pushing opposing defenders away from the goal circle!
          for (const other of this.characters.values()) {
            if (other.action === 'dead' || other.teamId === zone.teamId) continue;
            const op = other.body.translation();
            const dx = op.x - zone.x;
            const dz = op.z - zone.z;
            const d = Math.hypot(dx, dz);
            if (d < TROPHY_GOAL_SHOCKWAVE_RADIUS) {
              const safeD = Math.max(0.1, d);
              const falloff = clamp(1 - d / TROPHY_GOAL_SHOCKWAVE_RADIUS, 0.35, 1);
              other.body.applyImpulse(
                {
                  x: (dx / safeD) * 95 * falloff,
                  y: 34 * falloff,
                  z: (dz / safeD) * 95 * falloff,
                },
                true
              );
            }
          }

          const scoreLabel =
            prop.kind === 'golden_trophy' ? '🏆 +2 金杯打卡!' : '🧧 +1 福袋入账!';
          const scoreTeamMeta = TEAM_META[zone.teamId] ?? TEAM_META[0];
          const isCoopDelivery = grabbers.filter((g) => g.teamId === zone.teamId).length >= 2;
          const scoreFeedText =
            prop.kind === 'golden_trophy'
              ? isCoopDelivery
                ? `🏆 ${scoreTeamMeta.name} 合力金杯打卡 +${points}!`
                : `🏆 ${scoreTeamMeta.name} 金杯打卡 +${points}!`
              : `🧧 ${scoreTeamMeta.name} 摸鱼福袋入账 +${points}!`;
          this.emitEvent('trophy_score', { x: zone.x, y: zone.y + 1.0, z: zone.z }, 1.5, {
            attackerId: scorerIds[0],
            tx: zone.teamId, // Encode scoring teamId for red/blue confetti VFX!
            ty: zone.y + 1.0,
            tz: points,
            label: scoreLabel,
            killFeed: {
              kind: 'trophy_score',
              cause: prop.kind === 'golden_trophy' ? '🏆金杯' : '🧧福袋',
              scoreTeamId: zone.teamId,
              scorePoints: points,
              scoreText: scoreFeedText,
            },
          });

          const respawnDelay =
            prop.kind === 'golden_trophy'
              ? this.trophyFrenzyActive || this.goldenOvertime
                ? 1.4
                : 1.8
              : 2.0;
          this.scheduleTrophyRespawn(prop.kind, respawnDelay);
          toRemove.push(prop.id);
          this.onTrophyScored?.(zone.teamId, points, scorerIds, prop.kind);
          break;
        }
      }
    }

    for (const id of toRemove) {
      this.removeProp(id);
      this.trophyLiveMeta.delete(id);
      this.trophyLastGrabbers.delete(id);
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
    } else if (this.stageMode === 'stadium') {
      if (
        Math.abs(pos.x) <= STADIUM_HALF_X + STADIUM_GOAL_DEPTH + pad &&
        Math.abs(pos.z) <= STADIUM_HALF_Z + pad &&
        pos.y >= 0.16 &&
        pos.y <= standHeight + 0.26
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
    } else if (this.mapId === 'submarine') {
      const subGround = this.submarineMap.checkGrounded(pos, standHeight);
      if (subGround.grounded) return subGround;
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

  private isUnderdog(c: CharacterEntity): boolean {
    return c.action !== 'dead' && c.hp > 0 && c.hp <= MAX_HP * UNDERDOG_HP_RATIO;
  }

  private isOocRegenActive(c: CharacterEntity): boolean {
    return (
      !this.inputLocked &&
      c.action !== 'dead' &&
      c.action !== 'ko' &&
      c.hp > 0 &&
      c.hp < MAX_HP * OOC_REGEN_CAP_RATIO &&
      c.timeSinceDamage >= OOC_REGEN_DELAY
    );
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
    c.waterFlapCooldown = Math.max(0, c.waterFlapCooldown - dt);
    c.collarJabCooldown = Math.max(0, c.collarJabCooldown - dt);
    c.collarJabAnimTimer = Math.max(0, c.collarJabAnimTimer - dt);
    if (c.ledgeCoyoteTimer <= 0) {
      c.lastNearLedge = null;
    }
    if (c.lastHitTimer > 0) {
      c.lastHitTimer = Math.max(0, c.lastHitTimer - dt);
      if (c.lastHitTimer === 0) {
        c.lastHitById = null;
        c.lastHitCause = null;
      }
    }
    if (c.lastHazardTimer > 0) {
      c.lastHazardTimer = Math.max(0, c.lastHazardTimer - dt);
      if (c.lastHazardTimer === 0) {
        c.lastHazardCause = null;
      }
    }

    // Dead / respawn loop (autoRespawn is true in lobby & Trophy Heist!)
    if (c.action === 'dead') {
      if (this.autoRespawn) {
        c.respawnTimer -= dt;
        if (c.respawnTimer <= 0) {
          if (this.brawlBallMode && this.stageMode === 'stadium') {
            const basePos = this.getBrawlBallSpawnPos(c.teamId ?? 0, 1, 2);
            const facingCenter = c.teamId === 1 ? -Math.PI * 0.5 : Math.PI * 0.5;
            this.respawnCharacter(c.id, basePos, facingCenter);
            c.immuneTimer = this.respawnImmunity;
            this.emitEvent('wake', basePos, 0.75, {
              targetId: c.id,
              label: '⚽ 快速返场!',
            });
          } else if (this.trophyHeistMode && this.stageMode === 'arena') {
            const basePos = this.getTeamBaseSpawnPos(c.teamId ?? 0, 0, 1);
            const facingCenter = Math.atan2(-basePos.x, -basePos.z);
            this.respawnCharacter(c.id, basePos, facingCenter);
            c.immuneTimer = this.respawnImmunity;
            this.emitEvent('wake', basePos, 0.75, {
              targetId: c.id,
              label: '🛡️ 满血复活!',
            });
          } else {
            this.respawnCharacter(c.id);
          }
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
    if (this.stageMode === 'arena' && this.mapId === 'submarine' && pos.y < SUBMARINE_ABYSS_Y) {
      this.eliminateCharacter(c, 'ringout', '🌊 坠入深海渊底!');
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

    // Stamina regen (+35% faster when 🔥 绝境斗气 Underdog Comeback Buff is active, or 100% in Infinite Espresso!)
    const underdogActive = this.isUnderdog(c);
    if (this.activeMutator === 'infinite_espresso') {
      c.stamina = MAX_STAMINA;
      c.exhaustTimer = 0;
      c.staminaRegenDelay = 0;
    } else if (c.staminaRegenDelay > 0) {
      c.staminaRegenDelay = Math.max(0, c.staminaRegenDelay - dt);
    } else if (c.stamina < MAX_STAMINA) {
      const regenMult = underdogActive ? UNDERDOG_STAMINA_REGEN_MULT : 1.0;
      c.stamina = Math.min(MAX_STAMINA, c.stamina + STAMINA_REGEN_RATE * regenMult * dt);
    }

    // Out-of-combat "Catch Your Breath" gentle HP auto-regen (> 4.5s without taking damage -> +8 HP/s up to 75% MAX_HP)
    c.timeSinceDamage += dt;
    if (c.action !== 'ko' && c.timeSinceDamage >= OOC_REGEN_DELAY) {
      const regenCap = MAX_HP * OOC_REGEN_CAP_RATIO;
      if (c.hp > 0 && c.hp < regenCap) {
        c.hp = Math.min(regenCap, c.hp + OOC_REGEN_RATE * dt);
      }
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
    // Left Click (PUNCH / J) is primary for quiet office play; Space (JUMP) remains silently compatible.
    const grabber = this.findGrabberOf(c.id);
    const mashPressed =
      this.justPressed(c, InputFlags.PUNCH) || this.justPressed(c, InputFlags.JUMP);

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

    // Smooth parabolic mantle arc over cliff rim (world collision temporarily disabled for snag-free vault!)
    if (c.mantleTimer > 0 && c.mantleStart && c.mantleEnd && c.mantleNormal) {
      c.mantleTimer = Math.max(0, c.mantleTimer - dt);
      const u = clamp(1 - c.mantleTimer / Math.max(0.05, c.mantleDuration), 0, 1);
      if (
        this.isPressed(c, InputFlags.HEADBUTT) ||
        (u > 0.35 && this.isPressed(c, InputFlags.PUNCH))
      ) {
        c.mantleCounterIntent = true;
      }
      const horizEase = 1 - Math.pow(1 - u, 2);
      const arcPeak = Math.sin(u * Math.PI) * 0.65;
      const nextPos: Vec3 = {
        x: lerp(c.mantleStart.x, c.mantleEnd.x, horizEase),
        y: lerp(c.mantleStart.y, c.mantleEnd.y, u) + arcPeak,
        z: lerp(c.mantleStart.z, c.mantleEnd.z, horizEase),
      };
      c.body.setTranslation(nextPos, true);
      c.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      c.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      this.applyUprightPD(c, dt, 0.22 * (1 - u), 0);
      if (c.mantleTimer <= 0) {
        // Restore full world collision the exact instant the character lands safely on deck!
        this.setWorldCollisionEnabled(c, true);
        c.exhaustTimer = 0;
        c.stamina = Math.max(c.stamina, 20);
        const ln = c.mantleNormal;
        const doCounterRam = c.mantleCounterIntent;
        c.mantleCounterIntent = false;
        if (doCounterRam) {
          // Forward vault-ram counter-slam! Shoves careless edge-guarders staggering back!
          c.body.setLinvel({ x: -ln.x * 6.2, y: 1.5, z: -ln.z * 6.2 }, true);
          c.hitSquash = 0.78;
          const landPos = c.body.translation();
          let slammedAny = false;
          for (const other of this.characters.values()) {
            if (other.id === c.id || other.action === 'dead') continue;
            const op = other.body.translation();
            const dx = op.x - landPos.x;
            const dy = op.y - landPos.y;
            const dz = op.z - landPos.z;
            const distXZ = Math.hypot(dx, dz);
            if (distXZ <= 1.95 && Math.abs(dy) <= 1.45) {
              const pushX = distXZ > 0.05 ? dx / distXZ : -ln.x;
              const pushZ = distXZ > 0.05 ? dz / distXZ : -ln.z;
              // Angle slight deflection outward if enemy is hugging the rim, or stagger straight back
              const outBlendX = pushX * 0.65 + ln.x * 0.35;
              const outBlendZ = pushZ * 0.65 + ln.z * 0.35;
              const bLen = Math.max(0.05, Math.hypot(outBlendX, outBlendZ));
              this.releaseGrab(other);
              this.applyHit(c, other, {
                damage: 6,
                dizzy: 34,
                impulse: {
                  x: (outBlendX / bLen) * 116,
                  y: 44,
                  z: (outBlendZ / bLen) * 116,
                },
                kind: 'headbutt',
                label: '💥 翻身反扑!',
              });
              slammedAny = true;
            }
          }
          if (!slammedAny) {
            this.emitEvent('swing', landPos, 0.65, { attackerId: c.id });
          }
        } else {
          c.body.setLinvel({ x: -ln.x * 1.9, y: 0.45, z: -ln.z * 1.9 }, true);
        }
        c.mantleStart = null;
        c.mantleEnd = null;
        c.mantleNormal = null;
        c.action = 'idle';
      }
      return;
    }

    // Frozen into a square ice cube (1.7s Freeze Gun with 3 active counterplay escapes!)
    if (c.frozenTimer > 0) {
      c.punchHoldTimer = 0;
      c.punchCharge = 0;
      // Counterplay 3: Falling off platform edge + pressing Grab/Punch/Jump auto-shatters ice for Ledge Grab!
      if (
        !c.grounded &&
        pos.y < -0.1 &&
        c.chillRatio < 0.95 &&
        (this.isPressed(c, InputFlags.GRAB) ||
          this.justPressed(c, InputFlags.PUNCH) ||
          this.justPressed(c, InputFlags.JUMP))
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
        const mashMult = this.isUnderdog(c) ? UNDERDOG_KO_MASH_MULT : 1.0;
        c.koTimer -= KO_MASH_REDUCTION * mashMult;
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
        // Wake up! Grant 2.2s stun immunity + gentle "Wake-Up Knockback Wave" (起床气震退波) against face-campers!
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

        let pushedEnemy = false;
        for (const other of this.characters.values()) {
          if (other.id === c.id || other.action === 'dead') continue;
          if (this.isFriendlyPair(c.id, other)) continue;
          const op = other.body.translation();
          const dx = op.x - pos.x;
          const dy = op.y - pos.y;
          const dz = op.z - pos.z;
          const distXZ = Math.hypot(dx, dz);
          if (distXZ <= KO_WAKE_WAVE_RADIUS && Math.abs(dy) <= 1.65) {
            const safeD = Math.max(0.05, distXZ);
            const nx = distXZ > 0.05 ? dx / safeD : Math.sin(c.yaw);
            const nz = distXZ > 0.05 ? dz / safeD : Math.cos(c.yaw);
            const falloff = clamp(1.05 - (distXZ / KO_WAKE_WAVE_RADIUS) * 0.45, 0.55, 1.0);
            // Interrupt enemy charge/grab and nudge them a fair step back (zero HP damage!)
            this.cancelPunchCharge(other);
            if (other.grabTargetId === c.id || other.grabKind === 'character') {
              this.releaseGrab(other);
            }
            other.body.applyImpulse(
              {
                x: nx * KO_WAKE_WAVE_IMPULSE * falloff,
                y: 26 * falloff,
                z: nz * KO_WAKE_WAVE_IMPULSE * falloff,
              },
              true
            );
            const olv = other.body.linvel();
            const oHoriz = Math.hypot(olv.x, olv.z);
            if (oHoriz > 5.8) {
              const s = 5.8 / oHoriz;
              other.body.setLinvel({ x: olv.x * s, y: Math.min(olv.y, 3.8), z: olv.z * s }, true);
            }
            other.hitSquash = 0.55;
            pushedEnemy = true;
          }
        }
        this.emitEvent('wake', pos, pushedEnemy ? 1.25 : 0.95, {
          targetId: c.id,
        });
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
        this.handleActionInputs(c, dt);
      } else {
        this.applyUprightPD(c, dt, 0.14, 0);
        return;
      }
    }

    // Handle active timed actions (punch, heavy_punch, weapon_swing, kick, dropkick, headbutt, roll)
    this.updateActiveCombatAction(c, dt);

    // Quiet left-click (and Space) water splash-hop survival on BOTH Broken Ice & Submarine!
    const inWater =
      this.stageMode === 'arena' &&
      !c.grounded &&
      ((this.mapId === 'broken_ice' && pos.y < ICE_WATER_Y + 0.45) ||
        (this.mapId === 'submarine' && pos.y < SUBMARINE_WATER_Y + 0.48));
    if (inWater && mashPressed && c.waterFlapCooldown <= 0 && c.chillRatio < 0.98) {
      c.waterFlapCooldown = ICE_WATER_FLAP_COOLDOWN;
      const lv = c.body.linvel();
      const inputLen = Math.hypot(c.input.moveX, c.input.moveZ);
      const swimDir =
        inputLen > 0.15
          ? { x: c.input.moveX / inputLen, z: c.input.moveZ / inputLen }
          : forwardFromYaw(c.yaw);
      c.body.setLinvel(
        {
          x: clamp(lv.x + swimDir.x * 2.1, -5.2, 5.2),
          y: Math.max(lv.y + 3.0, ICE_WATER_FLAP_VY),
          z: clamp(lv.z + swimDir.z * 2.1, -5.2, 5.2),
        },
        true
      );
      c.mashPulse++;
      c.hitSquash = 0.45;
      const waterSurfaceY = this.mapId === 'submarine' ? SUBMARINE_WATER_Y : ICE_WATER_Y;
      this.emitEvent('water_splash', { x: pos.x, y: waterSurfaceY + 0.16, z: pos.z }, 0.55, {
        targetId: c.id,
      });
    }

    // Handle new action triggers if not locked in a strike/roll
    const inLockedMove =
      c.action === 'dropkick' ||
      c.action === 'headbutt' ||
      c.action === 'roll' ||
      c.action === 'weapon_swing' ||
      c.action === 'heavy_punch';

    if (!inLockedMove) {
      this.handleActionInputs(c, dt, inWater, Boolean(grabber));
    } else {
      c.punchHoldTimer = 0;
      c.punchCharge = 0;
    }

    // Locomotion & facing
    this.updateLocomotion(c, dt, groundInfo);
  }

  private findEdgeStompTarget(c: CharacterEntity): CharacterEntity | null {
    const ap = c.body.translation();
    const fwd = forwardFromYaw(c.yaw);
    let best: CharacterEntity | null = null;
    let bestDist = Infinity;
    for (const other of this.characters.values()) {
      if (other.id === c.id || other.action === 'dead') continue;
      if (other.grabKind !== 'ledge' || other.mantleTimer > 0) continue;
      const tp = other.body.translation();
      const dx = tp.x - ap.x;
      const dz = tp.z - ap.z;
      const dy = ap.y - tp.y; // stomper is above ledge-hanger
      if (dy < -0.25 || dy > 2.2) continue;
      const distXZ = Math.hypot(dx, dz);
      if (distXZ > 1.95) continue;
      const dot = distXZ > 0.05 ? (dx / distXZ) * fwd.x + (dz / distXZ) * fwd.z : 1;
      if (distXZ > 0.9 && dot < 0.05) continue;
      if (distXZ < bestDist) {
        bestDist = distXZ;
        best = other;
      }
    }
    return best;
  }

  private performEdgeStomp(attacker: CharacterEntity, targetId: string): boolean {
    const target = this.characters.get(targetId);
    if (!target || target.action === 'dead' || target.grabKind !== 'ledge' || target.mantleTimer > 0) {
      return false;
    }
    const ap = attacker.body.translation();
    const tp = target.body.translation();
    if (Math.hypot(tp.x - ap.x, tp.z - ap.z) > 2.25) return false;

    const ledgeNormal = target.ledgeNormal ? { ...target.ledgeNormal } : null;
    const isSpawnProtected = this.trophyHeistMode && target.immuneTimer > 0;
    if (!isSpawnProtected) {
      target.hp = Math.max(0, target.hp - 6);
      target.timeSinceDamage = 0;
    }
    target.hurtTimer = 0.42;
    target.hitSquash = 0.95;
    target.lastHitById = attacker.id;
    target.lastHitCause = '👟崖边踩手';
    target.lastHitTimer = 6.0;
    target.climbProgress = Math.max(0, target.climbProgress - EDGE_STOMP_CLIMB_REDUCTION);
    target.body.applyImpulse({ x: 0, y: -38, z: 0 }, true);

    if (this.activeMutator !== 'infinite_espresso') {
      target.stamina = Math.max(0, target.stamina - EDGE_STOMP_STAMINA_DRAIN);
      target.staminaRegenDelay = STAMINA_REGEN_DELAY;
    }

    const evtPos = target.ledgePoint ?? { x: tp.x, y: tp.y + 0.4, z: tp.z };
    this.emitEvent('edge_stomp', evtPos, 1.35, {
      attackerId: attacker.id,
      targetId: target.id,
      label: '👟 踩手!',
    });
    this.onStatEvent?.({
      type: 'hit',
      attackerId: attacker.id,
      targetId: target.id,
      damage: 6,
      isFriendly: this.isFriendlyPair(attacker.id, target),
      isSpectator: false,
    });

    if (this.activeMutator !== 'infinite_espresso' && target.stamina <= 0.01) {
      target.stamina = 0;
      target.exhaustTimer = EXHAUST_LOCKOUT;
      this.releaseGrab(target);
      if (ledgeNormal) {
        target.body.applyImpulse(
          { x: ledgeNormal.x * 38, y: -26, z: ledgeNormal.z * 38 },
          true
        );
      }
    }
    return true;
  }

  private cancelPunchCharge(c: CharacterEntity): void {
    c.punchHoldTimer = 0;
    c.punchCharge = 0;
    if (c.action === 'charge_punch') {
      c.action = 'idle';
    }
  }

  private handleActionInputs(
    c: CharacterEntity,
    dt: number,
    inIcyWater = false,
    isBeingGrabbed = false
  ): void {
    const isLifting = c.action === 'lift';
    const isGrabbingEntity = c.grabKind === 'character' || c.grabKind === 'prop';

    // Jump
    if (this.justPressed(c, InputFlags.JUMP) && c.grounded && c.jumpCooldown <= 0 && !isLifting) {
      this.cancelPunchCharge(c);
      const lv = c.body.linvel();
      c.body.setLinvel({ x: lv.x, y: JUMP_SPEED, z: lv.z }, true);
      c.jumpCooldown = JUMP_COOLDOWN;
      c.grounded = false;
      c.hitSquash = 0.55;
    }

    // Roll (dodge forward with 0.20s true i-frame window!)
    if (
      this.justPressed(c, InputFlags.ROLL) &&
      c.rollCooldown <= 0 &&
      !isGrabbingEntity &&
      c.stamina >= 6 &&
      c.exhaustTimer <= 0
    ) {
      this.cancelPunchCharge(c);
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
      c.rollPerfectTriggered = false;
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
      this.cancelPunchCharge(c);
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

    // Edge Stomp / Dropkick / Ground Kick
    if (this.justPressed(c, InputFlags.KICK) && c.kickCooldown <= 0 && !isGrabbingEntity) {
      this.cancelPunchCharge(c);
      // Priority: if standing near cliff rim with a ledge-hanging opponent right below, do Edge Stomp!
      if (c.grounded && c.exhaustTimer <= 0) {
        const stompTarget = this.findEdgeStompTarget(c);
        if (stompTarget) {
          this.consumeStamina(c, GROUND_KICK_STAMINA);
          c.action = 'ground_kick';
          c.actionTimer = 0.24;
          c.actionDuration = 0.24;
          c.kickCooldown = GROUND_KICK_COOLDOWN;
          c.actionHitApplied = false;
          c.edgeStompTargetId = stompTarget.id;
          // Face down toward the hanging foe without lunging off the cliff!
          const tp = stompTarget.body.translation();
          const ap = c.body.translation();
          c.yaw = Math.atan2(tp.x - ap.x, tp.z - ap.z);
          this.emitEvent('swing', ap, 0.45, { attackerId: c.id });
          return;
        }
      }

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
        c.edgeStompTargetId = null;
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
        c.edgeStompTargetId = null;
        const fwd = forwardFromYaw(c.yaw);
        c.body.applyImpulse({ x: fwd.x * 40, y: 12, z: fwd.z * 40 }, true);
        return;
      }
    }

    // Equipped Weapon Use (instant on press!)
    if (c.heldWeaponId) {
      this.cancelPunchCharge(c);
      if (
        this.justPressed(c, InputFlags.PUNCH) &&
        c.punchCooldown <= 0 &&
        !isGrabbingEntity &&
        !this.isPressed(c, InputFlags.GRAB) &&
        c.action !== 'weapon_swing'
      ) {
        this.weaponSystem.triggerWeaponUse(this.createWeaponBridge(), c);
      }
      return;
    }

    // Unarmed Punch (<0.20s tap) vs Charged Haymaker (hold >=0.20s, max 0.85s)
    // Zero conflict with grabbing, water flapping, or struggling free when grabbed!
    const eligibleForUnarmedPunch =
      !isGrabbingEntity &&
      !this.isPressed(c, InputFlags.GRAB) &&
      !inIcyWater &&
      !isBeingGrabbed &&
      (c.action === 'idle' || c.action === 'move' || c.action === 'charge_punch');

    if (!eligibleForUnarmedPunch) {
      this.cancelPunchCharge(c);
      return;
    }

    const holdingPunch = this.isPressed(c, InputFlags.PUNCH);
    if (holdingPunch && (c.punchHoldTimer > 0 || c.punchCooldown <= 0)) {
      c.punchHoldTimer += dt;
      if (c.punchHoldTimer >= HAYMAKER_HOLD_THRESHOLD) {
        c.action = 'charge_punch';
        c.punchCharge = clamp(
          (c.punchHoldTimer - HAYMAKER_HOLD_THRESHOLD) /
            (HAYMAKER_CHARGE_MAX - HAYMAKER_HOLD_THRESHOLD),
          0,
          1
        );
      }
    } else if (c.punchHoldTimer > 0) {
      const held = c.punchHoldTimer;
      c.punchHoldTimer = 0;
      c.punchCharge = 0;

      if (held >= HAYMAKER_HOLD_THRESHOLD) {
        // Release Charged Haymaker!
        const power = clamp(
          (held - HAYMAKER_HOLD_THRESHOLD) / (HAYMAKER_CHARGE_MAX - HAYMAKER_HOLD_THRESHOLD),
          0,
          1
        );
        if (c.stamina > 0) {
          this.consumeStamina(c, Math.min(c.stamina, HAYMAKER_STAMINA));
        }
        c.heavyPunchPower = power;
        c.action = 'heavy_punch';
        c.actionTimer = 0.28;
        c.actionDuration = 0.28;
        c.punchCooldown = HAYMAKER_COOLDOWN;
        c.actionHitApplied = false;
        const fwd = forwardFromYaw(c.yaw);
        const stepImpulse = 54 + power * 42;
        c.body.applyImpulse({ x: fwd.x * stepImpulse, y: 10, z: fwd.z * stepImpulse }, true);
        this.emitEvent('swing', c.body.translation(), 0.75 + power * 0.3, { attackerId: c.id });
      } else {
        // Snappy alternating light punch!
        c.action = c.nextPunchLeft ? 'punch_l' : 'punch_r';
        c.nextPunchLeft = !c.nextPunchLeft;
        c.actionTimer = PUNCH_WINDUP + PUNCH_ACTIVE;
        c.actionDuration = PUNCH_WINDUP + PUNCH_ACTIVE;
        c.punchCooldown = PUNCH_COOLDOWN;
        c.actionHitApplied = false;

        const fwd = forwardFromYaw(c.yaw);
        c.body.applyImpulse({ x: fwd.x * 24, y: 0, z: fwd.z * 24 }, true);
        this.emitEvent('swing', c.body.translation(), 0.35, { attackerId: c.id });
      }
    }
  }

  private updateActiveCombatAction(c: CharacterEntity, dt: number): void {
    if (
      c.action !== 'punch_l' &&
      c.action !== 'punch_r' &&
      c.action !== 'heavy_punch' &&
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
      } else if (c.action === 'heavy_punch' && elapsed >= 0.06) {
        const power = clamp(c.heavyPunchPower, 0, 1);
        const hit = this.performMeleeHitCheck(c, {
          range: HAYMAKER_RANGE,
          coneCos: 0.15,
          damage: lerp(HAYMAKER_DAMAGE_MIN, HAYMAKER_DAMAGE_MAX, power),
          dizzy: lerp(HAYMAKER_DIZZY_MIN, HAYMAKER_DIZZY_MAX, power),
          impulseMag: lerp(HAYMAKER_IMPULSE_MIN, HAYMAKER_IMPULSE_MAX, power),
          upImpulse: lerp(30, 48, power),
          canHeadshotCrit: false,
          breaksGrab: true,
          forceDropWeapon: true,
          eventKind: 'heavy_punch',
          customLabel: power >= 0.85 ? '💥 满蓄重勾拳!' : '👊 重勾拳!',
        });
        if (hit) c.actionHitApplied = true;
      } else if (c.action === 'ground_kick' && elapsed >= 0.06) {
        if (c.edgeStompTargetId) {
          this.performEdgeStomp(c, c.edgeStompTargetId);
          c.edgeStompTargetId = null;
          c.actionHitApplied = true;
        } else {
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
        }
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
      forceDropWeapon?: boolean;
      eventKind: CombatEventKind;
      customLabel?: string;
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
      // Mantling climbers are immune to edge-interrupt strikes during their brief vault!
      if (target.mantleTimer > 0) continue;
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

      // True Roll Invincibility Window (0.20s) + Perfect Dodge reward!
      if (this.tryRollEvade(target, attacker)) {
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
        // Charged Haymaker & Headbutt knock weapons out of opponent's hands!
        if (cfg.forceDropWeapon && target.heldWeaponId) {
          this.weaponSystem.dropWeapon(this.createWeaponBridge(), target);
        } else if (cfg.eventKind === 'headbutt' && target.heldWeaponId && Math.random() < 0.72) {
          this.weaponSystem.dropWeapon(this.createWeaponBridge(), target);
        }
        if (target.grabTargetId === attacker.id) {
          this.releaseGrab(target);
        }
      }

      const label =
        cfg.customLabel ??
        (isCrit
          ? '暴击!'
          : undefined);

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

      // Golden Trophy is super heavy & high-damping — punches barely nudge it instead of punting it!
      if (prop.kind === 'golden_trophy') {
        prop.body.applyImpulse(
          {
            x: (dx / distXZ) * Math.min(1.8, cfg.impulseMag * 0.015),
            y: 0,
            z: (dz / distXZ) * Math.min(1.8, cfg.impulseMag * 0.015),
          },
          true
        );
        this.emitEvent(cfg.eventKind, pp, 0.5, { attackerId: attacker.id });
        hitSomething = true;
        continue;
      }

      if (prop.kind === 'slacker_pouch') {
        prop.body.applyImpulse(
          {
            x: (dx / distXZ) * Math.min(3.4, cfg.impulseMag * 0.03),
            y: Math.min(1.4, cfg.upImpulse * 0.03),
            z: (dz / distXZ) * Math.min(3.4, cfg.impulseMag * 0.03),
          },
          true
        );
        this.emitEvent(cfg.eventKind, pp, 0.65, { attackerId: attacker.id });
        hitSomething = true;
        continue;
      }

      if (prop.kind === 'shock_ball') {
        const strikeStyle =
          cfg.eventKind === 'dropkick'
            ? 'dropkick'
            : cfg.eventKind === 'heavy_punch'
              ? 'heavy_punch'
              : cfg.eventKind === 'headbutt'
                ? 'headbutt'
                : cfg.eventKind === 'kick'
                  ? 'kick'
                  : 'punch';
        const aimX = fwd.x * 0.72 + (dx / distXZ) * 0.28;
        const aimZ = fwd.z * 0.72 + (dz / distXZ) * 0.28;
        this.strikeShockBall(attacker, prop, strikeStyle, aimX, aimZ);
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
      this.emitEvent(cfg.eventKind, pp, 0.75, { attackerId: attacker.id });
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
    const isSpawnProtected = this.trophyHeistMode && target.immuneTimer > 0;
    if (!isSpawnProtected && hit.damage > 0) {
      target.hp = Math.max(0, target.hp - hit.damage);
      target.timeSinceDamage = 0;
    }
    target.hurtTimer = 0.42;
    target.hitSquash = 1.0;

    if (attacker && attacker.id !== target.id) {
      target.lastHitById = attacker.id;
      target.lastHitCause = this.resolveHitCauseLabel(hit.kind, attacker);
      target.lastHitTimer = 6.0;
    } else if (!attacker) {
      target.lastHazardCause = this.resolveHitCauseLabel(hit.kind, null);
      target.lastHazardTimer = 4.5;
    }

    const isFriendly = attacker ? this.isFriendlyPair(attacker.id, target) : false;

    // Track Trophy Heist carrier interruptions (hitting/breaking/KOing enemy holding trophy or pouch!)
    const targetGrabbedProp =
      target.grabKind === 'prop' && target.grabTargetId
        ? this.props.get(target.grabTargetId)
        : undefined;
    const wasCarryingTrophy = Boolean(targetGrabbedProp && isTrophyPropKind(targetGrabbedProp.kind));

    // Apply physical knockback + comical tip-over torque!
    // Ice shell grants 0.55x knockback armor; Hulk buff grants 0.72x.
    // Underdog Comeback Buff (🔥 绝境斗气): low-HP attackers deal +22% knockback & dizzy,
    // while low-HP defenders only feel a mild +10% knockback (ZERO extra incoming dizzy penalty!).
    const wasFrozen = target.frozenTimer > 0;
    const resist = isSpawnProtected ? 0.25 : wasFrozen ? 0.55 : target.hulkTimer > 0 ? 0.72 : 1.0;
    const lowHpKbMult = !isSpawnProtected && this.isUnderdog(target) ? LOW_HP_KNOCKBACK_MULT : 1.0;
    const underdogOffense = attacker && this.isUnderdog(attacker) ? UNDERDOG_OFFENSE_MULT : 1.0;
    const scaledImp = {
      x: hit.impulse.x * resist * lowHpKbMult * underdogOffense,
      y: hit.impulse.y * resist * Math.min(1.12, lowHpKbMult) * Math.min(1.18, underdogOffense),
      z: hit.impulse.z * resist * lowHpKbMult * underdogOffense,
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
      hit.kind === 'dropkick' ||
      hit.kind === 'heavy_punch';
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
      hit.kind === 'heavy_punch' ||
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

    // Interrupt target grab & punch charge on heavy impacts
    const heavyBreaksGrab =
      hit.kind === 'dropkick' ||
      hit.kind === 'headbutt' ||
      hit.kind === 'heavy_punch' ||
      hit.kind === 'crit' ||
      hit.kind === 'explosion' ||
      hit.kind === 'fish_slap' ||
      hit.kind === 'keyboard_smash' ||
      hit.kind === 'pan_clang' ||
      hit.kind === 'tomato_smash' ||
      hit.kind === 'taser_zap' ||
      hit.kind === 'freeze_hit';
    if (heavyBreaksGrab && !isSpawnProtected) {
      this.cancelPunchCharge(target);
      this.releaseGrab(target);
      if (wasCarryingTrophy && attacker && attacker.id !== target.id && !isFriendly) {
        this.onStatEvent?.({
          type: 'carrier_interrupt',
          attackerId: attacker.id,
          targetId: target.id,
        });
      }
    }

    const intensity =
      hit.kind === 'explosion' || hit.kind === 'tomato_smash'
        ? 1.65
        : hit.kind === 'dropkick' ||
            hit.kind === 'heavy_punch' ||
            hit.kind === 'keyboard_smash' ||
            hit.kind === 'pan_clang'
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

    // Dizzy accumulation (blocked during wake immunity or when ice armor absorbs shatter; boosted +22% by attacker's 🔥 绝境斗气, never penalized on low-HP defender!)
    if (!exemptDizzy && target.action !== 'ko' && target.immuneTimer <= 0) {
      target.dizzy = Math.min(MAX_DIZZY, target.dizzy + hit.dizzy * underdogOffense);
      target.dizzyDecayDelay = DIZZY_DECAY_DELAY;

      if (target.dizzy >= MAX_DIZZY) {
        if (wasCarryingTrophy && attacker && attacker.id !== target.id && !isFriendly && !heavyBreaksGrab) {
          this.onStatEvent?.({
            type: 'carrier_interrupt',
            attackerId: attacker.id,
            targetId: target.id,
          });
        }
        this.triggerKO(target, attacker);
      }
    }
  }

  private triggerKO(target: CharacterEntity, attacker: CharacterEntity | null): void {
    this.cancelPunchCharge(target);
    this.cancelMantleAndRestoreCollision(target);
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

  private setWorldCollisionEnabled(c: CharacterEntity, enabled: boolean): void {
    if (c.action === 'dead') return;
    const groups = enabled
      ? makeCollisionGroups(GROUP_CHAR_BODY, GROUP_WORLD | GROUP_CHAR_BODY | GROUP_PROP)
      : makeCollisionGroups(GROUP_CHAR_BODY, GROUP_CHAR_BODY | GROUP_PROP);
    c.torsoCollider.setCollisionGroups(groups);
    c.headCollider.setCollisionGroups(groups);
  }

  private cancelMantleAndRestoreCollision(c: CharacterEntity): void {
    if (c.mantleTimer > 0) {
      c.mantleTimer = 0;
      c.mantleStart = null;
      c.mantleEnd = null;
      c.mantleNormal = null;
      c.mantleCounterIntent = false;
    }
    if (c.action !== 'dead') {
      this.setWorldCollisionEnabled(c, true);
    }
  }

  private releaseGrab(c: CharacterEntity): void {
    const wasLedge = c.grabKind === 'ledge';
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
    if (wasLedge && c.mantleTimer <= 0) {
      this.setWorldCollisionEnabled(c, true);
    }
    if (c.action === 'grab' || c.action === 'lift' || c.action === 'climb') {
      c.action = 'idle';
    }
  }

  private findNearestLedge(
    pos: Vec3
  ): { point: Vec3; normal: Vec3; dist: number; body: RAPIER.RigidBody } | null {
    if (this.stageMode === 'stadium') return null;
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
      if (this.mapId === 'submarine') {
        return this.submarineMap.findNearestLedge(pos);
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
    if (pos.y < LEDGE_GRAB_MIN_Y - 0.85 || pos.y > LEDGE_GRAB_MAX_Y + 0.35) return null;
    const lp = c.lastNearLedge.point;
    const dist = Math.hypot(pos.x - lp.x, pos.z - lp.z);
    if (dist > LEDGE_GRAB_MARGIN + 0.78) return null;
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
    anchor: { id: string; x: number; y?: number; z: number; body: RAPIER.RigidBody },
    pos: Vec3,
    label = '⛓️ 抱紧铁链柱!'
  ): void {
    const isSubRail = this.mapId === 'submarine';
    const anchorY = anchor.y ?? clamp(pos.y, 0.58, 1.35);
    c.grabKind = 'anchor';
    c.grabTargetId = anchor.id;
    c.anchorPos = { x: anchor.x, y: anchorY, z: anchor.z };
    c.action = 'grab';
    c.throwCharge = 0;

    // High-stiffness Rapier Spring joint firmly locks player onto the Anchor Pillar or Conning Tower Railing!
    const localAnchorY = isSubRail ? SUBMARINE_TOWER_HEIGHT + 0.42 : anchorY;
    const restLen = isSubRail
      ? 0.34 + CHAR_TORSO_RADIUS * this.getMutatorBodyScale() * 0.55
      : (BLACK_HOLE_ANCHOR_RADIUS + CHAR_TORSO_RADIUS * this.getMutatorBodyScale()) * 0.92;
    const jointParams = RAPIER.JointData.spring(
      restLen,
      720.0,
      62.0,
      { x: 0, y: 0.14, z: 0.28 },
      { x: anchor.x, y: localAnchorY, z: anchor.z }
    );
    c.grabJoint = this.world.createImpulseJoint(jointParams, c.body, anchor.body, true);
    this.emitEvent('grab', { x: anchor.x, y: anchorY + 0.35, z: anchor.z }, 0.85, {
      attackerId: c.id,
      label,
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

    const canEmergencyLedgeSave = c.chillRatio < 0.98 && c.frozenTimer <= 0;

    if (!wantsLedgeGrab) {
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
    if (c.exhaustTimer > 0 && c.grabKind !== 'ledge') {
      if (c.grabKind !== 'none') {
        if (c.action === 'lift' && c.throwCharge > 0.15) {
          this.executeThrow(c);
        } else {
          this.releaseGrab(c);
        }
      }
      // Lifesaving ledge-grab bypasses exhaustion as long as player isn't fully frozen!
      if (!canEmergencyLedgeSave) {
        return;
      }
    }
    if (!holdingGrab && c.grabKind !== 'none') {
      if (c.action === 'lift' && c.throwCharge > 0.15) {
        this.executeThrow(c);
      } else {
        this.releaseGrab(c);
      }
      return;
    }

    // Already grabbing something -> maintain controlled hang / climb without fighting springs
    if (c.grabKind === 'ledge' && c.ledgePoint && c.ledgeNormal) {
      // Follow dynamic/moving ledges (e.g. drifting/tilting Broken Ice floes & diving Submarine)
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
        if (this.mapId === 'broken_ice' && c.ledgePoint.y < ICE_WATER_Y - 0.55) {
          this.releaseGrab(c);
          return;
        }
      }

      if (!canEmergencyLedgeSave) {
        this.releaseGrab(c);
        return;
      }

      c.action = 'climb';
      // Gently drain remaining stamina if available, but NEVER auto-drop while actively hanging & trying to climb!
      if (this.activeMutator !== 'infinite_espresso' && c.stamina > 0) {
        c.stamina = Math.max(0, c.stamina - CLIMB_LEDGE_STAMINA_COST * 0.65 * dt);
        c.staminaRegenDelay = STAMINA_REGEN_DELAY;
      }

      // Face inward cleanly toward the platform rim
      const inwardYaw = Math.atan2(-c.ledgeNormal.x, -c.ledgeNormal.z);
      c.yaw = lerpAngle(c.yaw, inwardYaw, 0.28);

      // Single critically damped velocity servo outside the cliff face — zero dual-spring jitter!
      const pos = c.body.translation();
      const hangOffset = CHAR_TORSO_RADIUS * this.getMutatorBodyScale() + 0.16;
      const targetPos: Vec3 = {
        x: c.ledgePoint.x + c.ledgeNormal.x * hangOffset,
        y: c.ledgePoint.y - 0.50 + c.climbProgress * 0.64,
        z: c.ledgePoint.z + c.ledgeNormal.z * hangOffset,
      };
      const followGain = 14.5;
      c.body.setLinvel(
        {
          x: clamp((targetPos.x - pos.x) * followGain, -8.5, 8.5),
          y: clamp((targetPos.y - pos.y) * followGain, -7.5, 7.5),
          z: clamp((targetPos.z - pos.z) * followGain, -8.5, 8.5),
        },
        true
      );
      const curAng = c.body.angvel();
      c.body.setAngvel({ x: curAng.x * 0.35, y: curAng.y * 0.35, z: curAng.z * 0.35 }, true);

      // Quiet Left-Click (PUNCH / J) primary climb tap (2 taps -> smooth lift, NO violent upward impulse!)
      if (this.justPressed(c, InputFlags.PUNCH) || this.justPressed(c, InputFlags.JUMP)) {
        c.climbProgress = Math.min(1, c.climbProgress + 1 / CLIMB_MASH_REQUIRED);
        c.mashPulse++;
        c.hitSquash = 0.35;
      }

      // Holding WASD inward toward the platform also gently auto-fills the climb bar!
      const inwardInput =
        c.input.moveX * -c.ledgeNormal.x + c.input.moveZ * -c.ledgeNormal.z;
      if (inwardInput > 0.25) {
        c.climbProgress = Math.min(1, c.climbProgress + dt * 0.68);
      }

      if (c.climbProgress >= 0.99) {
        const lp = { ...c.ledgePoint };
        const ln = { ...c.ledgeNormal };
        const startPos = { ...c.body.translation() };
        this.releaseGrab(c);
        // Disable world collision across the 0.24s parabolic vault so corners/edges NEVER snag!
        this.setWorldCollisionEnabled(c, false);
        c.action = 'climb';
        c.mantleDuration = MANTLE_DURATION;
        c.mantleTimer = MANTLE_DURATION;
        c.mantleStart = startPos;
        c.mantleEnd = {
          x: lp.x - ln.x * 0.95,
          y: lp.y + this.getStandHeight() + 0.16,
          z: lp.z - ln.z * 0.95,
        };
        c.mantleNormal = ln;
        c.mantleCounterIntent = this.isPressed(c, InputFlags.HEADBUTT);
        c.hitSquash = 0.55;
        this.emitEvent('climb_up', lp, 0.9, {
          attackerId: c.id,
        });
        this.onStatEvent?.({ type: 'climb_up', playerId: c.id });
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
      const isSubRail = this.mapId === 'submarine';
      if (isSubRail) {
        c.anchorPos.y = this.submarineMap.getTowerTopY() + 0.42;
      }
      const dx = c.anchorPos.x - pos.x;
      const dz = c.anchorPos.z - pos.z;
      const distXZ = Math.hypot(dx, dz);
      const minY = isSubRail ? this.submarineMap.getTowerTopY() - 1.3 : -0.6;
      if (distXZ > 2.35 || pos.y < minY) {
        this.releaseGrab(c);
        return;
      }

      // Face toward the iron chain pillar / tower railing
      if (distXZ > 0.05) {
        const faceYaw = Math.atan2(dx, dz);
        c.yaw = lerpAngle(c.yaw, faceYaw, 0.25);
      }

      // Stabilizing anchor hug tether keeps body planted tightly against pillar or tower railing
      const bodyScale = this.getMutatorBodyScale();
      const hugRadius = isSubRail
        ? 0.26 + CHAR_TORSO_RADIUS * bodyScale
        : BLACK_HOLE_ANCHOR_RADIUS + CHAR_TORSO_RADIUS * bodyScale + 0.08;
      const dirX = distXZ > 0.02 ? -dx / distXZ : 0;
      const dirZ = distXZ > 0.02 ? -dz / distXZ : 1;
      const targetPos: Vec3 = {
        x: c.anchorPos.x + dirX * hugRadius,
        y: isSubRail
          ? this.submarineMap.getTowerTopY() + this.getStandHeight() * 0.92
          : Math.max(this.getStandHeight(), Math.min(1.25, c.anchorPos.y)),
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
          // Awake-opponent clinch derivatives: Back Throw (HEADBUTT) & Collar Jab (PUNCH)!
          if (!canLift) {
            // 1. Over-the-shoulder Back Throw (过肩背摔) on Headbutt key (Q / Middle Click / L)!
            if (
              this.justPressed(c, InputFlags.HEADBUTT) &&
              c.headbuttCooldown <= 0 &&
              c.stamina >= 8 &&
              c.exhaustTimer <= 0
            ) {
              this.consumeStamina(c, BACK_THROW_STAMINA);
              c.headbuttCooldown = BACK_THROW_COOLDOWN;
              const fwd = forwardFromYaw(c.yaw);
              const backX = -fwd.x;
              const backZ = -fwd.z;
              const hulkMult = c.hulkTimer > 0 ? HULK_IMPULSE_MULT : 1.0;
              const underdogMult = this.isUnderdog(c) ? UNDERDOG_OFFENSE_MULT : 1.0;
              const throwPowerMult = hulkMult * underdogMult;

              this.releaseGrab(c);
              if (target.grabTargetId === c.id) {
                this.releaseGrab(target);
              }
              this.weaponSystem.dropWeapon(this.createWeaponBridge(), target);

              target.body.setTranslation(
                { x: gp.x + backX * 0.78, y: gp.y + 0.82, z: gp.z + backZ * 0.78 },
                true
              );
              target.body.setLinvel(
                {
                  x: backX * 8.6 * throwPowerMult,
                  y: 5.7 * Math.min(1.28, throwPowerMult),
                  z: backZ * 8.6 * throwPowerMult,
                },
                true
              );
              target.body.setAngvel(
                { x: -backZ * 10, y: (Math.random() - 0.5) * 4, z: backX * 10 },
                true
              );
              target.lastHitById = c.id;
              target.lastHitCause = '🤼过肩背摔';
              target.lastHitTimer = 6.0;
              target.hurtTimer = 0.55;
              target.hitSquash = 0.95;
              const isSpawnProt = this.trophyHeistMode && target.immuneTimer > 0;
              if (!isSpawnProt) {
                target.hp = Math.max(0, target.hp - BACK_THROW_DAMAGE);
                target.timeSinceDamage = 0;
                if (target.action !== 'ko' && target.immuneTimer <= 0) {
                  target.dizzy = Math.min(MAX_DIZZY, target.dizzy + BACK_THROW_DIZZY * underdogMult);
                  target.dizzyDecayDelay = DIZZY_DECAY_DELAY;
                  if (target.dizzy >= MAX_DIZZY) {
                    this.triggerKO(target, c);
                  }
                }
              }

              c.body.applyImpulse({ x: fwd.x * 28, y: 12, z: fwd.z * 28 }, true);
              c.hitSquash = 0.72;
              this.emitEvent('back_throw', target.body.translation(), 1.4, {
                attackerId: c.id,
                targetId: target.id,
                tx: gp.x + backX * 2.4,
                ty: gp.y + 1.1,
                tz: gp.z + backZ * 2.4,
                label: '🤼 过肩背摔!',
              });
              this.onStatEvent?.({ type: 'throw', throwerId: c.id, targetId: target.id });
              return;
            }

            // 2. Collar Jab (抓衣领捣拳) on light Left Click tap!
            if (
              this.justPressed(c, InputFlags.PUNCH) &&
              c.collarJabCooldown <= 0 &&
              c.stamina >= 6 &&
              c.exhaustTimer <= 0
            ) {
              this.consumeStamina(c, COLLAR_JAB_STAMINA);
              c.collarJabCooldown = COLLAR_JAB_COOLDOWN;
              c.collarJabAnimTimer = 0.16;
              const fwd = forwardFromYaw(c.yaw);
              this.applyHit(c, target, {
                damage: COLLAR_JAB_DAMAGE,
                dizzy: COLLAR_JAB_DIZZY,
                impulse: { x: fwd.x * 26, y: 12, z: fwd.z * 26 },
                kind: 'punch',
                label: '👊 捣拳揍脸!',
              });
            }
          }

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

      // Golden Trophy: heavy multi-grabber carry! Cannot be lifted overhead or thrown solo.
      if (prop.kind === 'golden_trophy') {
        const meta = this.trophyLiveMeta.get(prop.id);
        const isCoop = Boolean(meta && meta.coopTeamId !== null && meta.coopTeamId === c.teamId);
        const stamCost = TROPHY_GRAB_STAMINA_COST * (isCoop ? GOLDEN_TROPHY_COOP_STAMINA_MULT : 1.0);
        const hasStam = this.consumeStamina(c, stamCost * dt);
        if (!hasStam) {
          this.releaseGrab(c);
          return;
        }
        const gp = c.body.translation();
        const pp = prop.body.translation();
        if (Math.hypot(pp.x - gp.x, pp.y - gp.y, pp.z - gp.z) > 2.85) {
          this.releaseGrab(c);
          return;
        }
        c.action = 'grab';
        c.throwCharge = 0;
        // Actual drag / coop levitation / tug-of-war forces are applied centrally in updateTrophyProps!
        return;
      }

      // Slacker Pouch: medium weight, allows overhead charge-throw alley-oop pass!
      if (prop.kind === 'slacker_pouch') {
        const hasStam = this.consumeStamina(c, TROPHY_GRAB_STAMINA_COST * 0.85 * dt);
        if (!hasStam) {
          this.releaseGrab(c);
          return;
        }
        const holdingPunch = this.isPressed(c, InputFlags.PUNCH);
        if (holdingPunch) {
          c.action = 'lift';
          c.throwCharge = Math.min(1, c.throwCharge + dt / THROW_CHARGE_MAX);
          this.applyOverheadLiftForce(c, prop.body, dt, SLACKER_POUCH_MASS / CHAR_MASS);
        } else if (c.action === 'lift' && this.justReleased(c, InputFlags.PUNCH)) {
          this.executeThrow(c);
          return;
        } else {
          c.action = 'grab';
          c.throwCharge = 0;
          const gp = c.body.translation();
          const pp = prop.body.translation();
          if (Math.hypot(pp.x - gp.x, pp.y - gp.y, pp.z - gp.z) > 2.8) {
            this.releaseGrab(c);
            return;
          }
          const fwd = forwardFromYaw(c.yaw);
          const desired = { x: gp.x + fwd.x * 0.88, y: gp.y + 0.16, z: gp.z + fwd.z * 0.88 };
          const plv = prop.body.linvel();
          prop.body.applyImpulse(
            {
              x: ((desired.x - pp.x) * 44 - plv.x * 7.5) * dt,
              y: ((desired.y - pp.y) * 44 - plv.y * 7.5) * dt,
              z: ((desired.z - pp.z) * 44 - plv.z * 7.5) * dt,
            },
            true
          );
        }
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

    // Priority 1: Ledge Rescue Grab (with 0.25s forgiving coyote + grab buffer window, works even when exhausted!)
    const ledge = this.findNearestLedge(pos) ?? this.getCoyoteLedge(c, pos);
    if (ledge && canEmergencyLedgeSave && (!c.grounded || pos.y < ledge.point.y + 0.25)) {
      c.ledgeGrabBufferTimer = 0;
      c.ledgeCoyoteTimer = 0;
      c.grabKind = 'ledge';
      c.grabJoint = null; // Single-controller hang: no fighting Rapier spring joint!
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

      // Temporarily disable wall/edge collision & clear chaotic tumble so hanging is butter-smooth!
      this.setWorldCollisionEnabled(c, false);
      c.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      this.emitEvent('grab', ledge.point, 0.7, { attackerId: c.id });
      return;
    }

    if (!holdingGrab || c.exhaustTimer > 0) return;

    // Priority 1.5: Black Hole Lab Iron Chain Anchor Pillar (HIGHEST priority during warning/pulling!)
    const nearAnchor =
      this.stageMode === 'arena' && this.mapId === 'black_hole'
        ? this.blackHoleMap.findNearestAnchor(pos, BLACK_HOLE_ANCHOR_GRAB_RANGE)
        : null;
    if (nearAnchor && this.blackHoleMap.isDangerActive()) {
      this.acquireAnchorGrab(c, nearAnchor, pos);
      return;
    }

    // Priority 1.8: Brawl Ball Shock Ball Grab OR Trophy Heist Grab!
    if (this.brawlBallMode) {
      const ball = this.getShockBall();
      if (ball) {
        const bp = ball.body.translation();
        const dist = Math.hypot(bp.x - pos.x, bp.y - pos.y, bp.z - pos.z);
        if (dist <= GRAB_RANGE + ball.radius * 0.85) {
          c.grabKind = 'prop';
          c.grabTargetId = ball.id;
          c.action = 'grab';
          c.throwCharge = 0;
          ball.shockLastTouchId = c.id;
          ball.shockLastTouchTeamId = c.teamId;
          const jointParams = RAPIER.JointData.spring(
            0.88,
            24.0,
            4.5,
            { x: 0, y: 0.14, z: 0.35 },
            { x: 0, y: 0, z: 0 }
          );
          c.grabJoint = this.world.createImpulseJoint(jointParams, c.body, ball.body, true);
          this.emitEvent('grab', bp, 0.72, {
            attackerId: c.id,
            label: '⚡ 抱起电球! (3.5s过载)',
          });
          return;
        }
      }
    }

    if (this.trophyHeistMode) {
      let bestTrophy: PropEntity | null = null;
      let bestTrophyDist = Infinity;
      for (const prop of this.props.values()) {
        if (!isTrophyPropKind(prop.kind)) continue;
        const pp = prop.body.translation();
        const dist = Math.hypot(pp.x - pos.x, pp.y - pos.y, pp.z - pos.z);
        if (dist <= GRAB_RANGE + prop.radius * 0.82 && dist < bestTrophyDist) {
          bestTrophyDist = dist;
          bestTrophy = prop;
        }
      }
      if (bestTrophy) {
        c.grabKind = 'prop';
        c.grabTargetId = bestTrophy.id;
        c.action = 'grab';
        c.throwCharge = 0;
        const isGold = bestTrophy.kind === 'golden_trophy';
        const jointParams = RAPIER.JointData.spring(
          isGold ? 0.96 : 0.86,
          isGold ? 28.0 : 22.0,
          isGold ? 6.0 : 4.0,
          { x: 0, y: 0.12, z: 0.35 },
          { x: 0, y: 0, z: 0 }
        );
        c.grabJoint = this.world.createImpulseJoint(jointParams, c.body, bestTrophy.body, true);
        this.emitEvent('grab', bestTrophy.body.translation(), 0.72, {
          attackerId: c.id,
          label: isGold ? '🏆 抓住金杯!' : '🧧 抓起福袋!',
        });
        return;
      }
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

    // Priority 4: Grab Anchor Pillar (Black Hole Lab) OR Conning Tower Lifesaving Railing (Submarine Deck)!
    if (nearAnchor) {
      this.acquireAnchorGrab(c, nearAnchor, pos);
      return;
    }
    if (this.stageMode === 'arena' && this.mapId === 'submarine') {
      const railAnchor = this.submarineMap.findNearestRailingAnchor(pos);
      if (railAnchor) {
        this.acquireAnchorGrab(c, railAnchor, pos, '🛟 死死扒住护栏!');
      }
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
    const underdogMult = this.isUnderdog(c) ? UNDERDOG_OFFENSE_MULT : 1.0;
    const powerMult = hulkMult * underdogMult;
    const impulseMag = lerp(THROW_IMPULSE_MIN, THROW_IMPULSE_MAX, charge) * powerMult;
    const upMag = lerp(68, 118, charge) * Math.min(1.32, powerMult);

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
        target.lastHitCause = '💪举高扔飞';
        target.lastHitTimer = 6.0;
        // Recoil on thrower
        c.body.applyImpulse({ x: -fwd.x * 32, y: 10, z: -fwd.z * 32 }, true);
        this.emitEvent('throw', target.body.translation(), 1.25, {
          attackerId: c.id,
          targetId: target.id,
          label: charge > 0.65 ? '起飞!' : undefined,
        });
        this.onStatEvent?.({ type: 'throw', throwerId: c.id, targetId: target.id });
      }
      return;
    }

    if (c.grabKind === 'prop' && c.grabTargetId) {
      const prop = this.props.get(c.grabTargetId);
      // Heavy golden trophy can never be thrown solo!
      if (prop?.kind === 'golden_trophy') {
        c.throwCharge = 0;
        c.action = 'grab';
        return;
      }
      this.releaseGrab(c);
      if (prop) {
        const cp = c.body.translation();
        const safeDist = CHAR_TORSO_RADIUS + prop.radius + 0.35;
        prop.body.setTranslation(
          { x: cp.x + fwd.x * safeDist, y: cp.y + 0.72, z: cp.z + fwd.z * safeDist },
          true
        );
        const speed =
          lerp(
            prop.kind === 'shock_ball' ? 12.2 : prop.kind === 'slacker_pouch' ? 8.8 : 9.5,
            prop.kind === 'shock_ball' ? 20.0 : prop.kind === 'slacker_pouch' ? 14.8 : 16.5,
            charge
          ) * hulkMult;
        const up = lerp(
          prop.kind === 'shock_ball' ? 4.2 : prop.kind === 'slacker_pouch' ? 3.8 : 3.2,
          prop.kind === 'shock_ball' ? 7.0 : prop.kind === 'slacker_pouch' ? 6.8 : 6.0,
          charge
        );
        prop.body.setLinvel({ x: fwd.x * speed, y: up, z: fwd.z * speed }, true);
        prop.thrownById = c.id;
        prop.thrownTimer = prop.kind === 'slacker_pouch' || prop.kind === 'shock_ball' ? 0 : 2.0;
        if (prop.kind === 'shock_ball') {
          prop.shockHoldTimer = 0;
          prop.shockLastTouchId = c.id;
          prop.shockLastTouchTeamId = c.teamId;
        }
        if (prop.kind === 'slacker_pouch' && c.teamId !== null) {
          let tm = this.trophyLastGrabbers.get(prop.id);
          if (!tm) {
            tm = new Map();
            this.trophyLastGrabbers.set(prop.id, tm);
          }
          tm.set(c.teamId, { ids: [c.id], timer: 5.0 });
        }
        this.emitEvent(prop.kind === 'shock_ball' ? 'ball_kick' : 'throw', prop.body.translation(), 1.0, {
          attackerId: c.id,
          label:
            prop.kind === 'shock_ball' && charge > 0.55
              ? '⚡ 远射!'
              : undefined,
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

    const grabbedProp =
      c.grabKind === 'prop' && c.grabTargetId ? this.props.get(c.grabTargetId) : undefined;
    const isCoopTrophy = Boolean(
      grabbedProp?.kind === 'golden_trophy' &&
        this.trophyLiveMeta.get(grabbedProp.id)?.coopTeamId === c.teamId &&
        c.teamId !== null
    );

    if (wantsSprint && c.grounded) {
      this.consumeStamina(
        c,
        SPRINT_STAMINA_COST * (isCoopTrophy ? GOLDEN_TROPHY_COOP_STAMINA_MULT : 1.0) * dt
      );
    }

    const heldProp = c.heldWeaponId ? this.props.get(c.heldWeaponId) : undefined;
    const weaponSpeedMult =
      heldProp && isWeaponKind(heldProp.kind) ? WEAPON_SPECS[heldProp.kind].speedMult : 1.0;
    const hulkSpeedMult = c.hulkTimer > 0 ? 1.18 : 1.0;
    const espressoSpeedMult =
      this.activeMutator === 'infinite_espresso' ? INFINITE_ESPRESSO_SPEED_MULT : 1.0;

    let grabCarrySpeed = 1.0;
    if (grabbedProp?.kind === 'golden_trophy') {
      grabCarrySpeed = isCoopTrophy ? GOLDEN_TROPHY_COOP_SPEED_MULT : GOLDEN_TROPHY_SOLO_SPEED_MULT;
    } else if (grabbedProp?.kind === 'slacker_pouch') {
      grabCarrySpeed = SLACKER_POUCH_SPEED_MULT;
    } else if (c.action === 'lift') {
      grabCarrySpeed = 0.62;
    } else if (c.grabKind === 'character') {
      grabCarrySpeed = 0.72;
    }

    const chargeSlowdown = c.action === 'charge_punch' ? 0.68 : 1.0;
    const carrySlowdown = grabCarrySpeed * weaponSpeedMult * chargeSlowdown;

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
    } else if (c.action === 'charge_punch') {
      // Lean back & wind up waist for Charged Haymaker!
      extraYaw = -0.45 - c.punchCharge * 0.48;
      targetPitch = -0.22 - c.punchCharge * 0.16;
    } else if (c.action === 'heavy_punch') {
      extraYaw = 0.65;
      targetPitch = 0.34;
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
    } else if (c.action === 'charge_punch') {
      // Left arm forward balance, right fist pulled far back coiled up!
      localL = { x: 0.36, y: 0.18, z: 0.56 };
      localR = { x: -0.58, y: 0.16, z: -0.36 - c.punchCharge * 0.24 };
      stiffness = 115;
    } else if (c.action === 'heavy_punch') {
      // Wide roaring right haymaker hook!
      localL = { x: 0.54, y: 0.04, z: -0.28 };
      localR = { x: 0.14, y: 0.22, z: 1.04 };
      stiffness = 155;
    } else if (c.action === 'grab') {
      if (c.collarJabAnimTimer > 0) {
        // One-handed collar grip + right fist punching face!
        localL = { x: 0.28, y: 0.16, z: 0.72 };
        localR = { x: -0.14, y: 0.24, z: 0.96 };
        stiffness = 130;
      } else {
        localL = { x: 0.30, y: 0.14, z: 0.72 };
        localR = { x: -0.30, y: 0.14, z: 0.72 };
        stiffness = 85;
      }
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
    } else if (c.grabKind === 'prop' && c.grabTargetId && isTrophyPropKind(this.props.get(c.grabTargetId)?.kind ?? '')) {
      // Both plush paws hug/lift the giant golden trophy or slacker pouch together!
      const trophy = this.props.get(c.grabTargetId)!;
      const tp = trophy.body.translation();
      const left = leftFromYaw(c.yaw);
      const sideOff = trophy.kind === 'golden_trophy' ? 0.36 : 0.24;
      worldTargetL = {
        x: tp.x + left.x * sideOff,
        y: tp.y + (c.action === 'lift' ? 0.1 : 0.08),
        z: tp.z + left.z * sideOff,
      };
      worldTargetR = {
        x: tp.x - left.x * sideOff,
        y: tp.y + (c.action === 'lift' ? 0.1 : 0.08),
        z: tp.z - left.z * sideOff,
      };
      stiffness = 132;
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
      c.action === 'charge_punch' ||
      c.action === 'heavy_punch' ||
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
      const grabbedProp =
        c.grabKind === 'prop' && c.grabTargetId ? this.props.get(c.grabTargetId) : undefined;
      const coopCarry = Boolean(
        grabbedProp?.kind === 'golden_trophy' &&
          this.trophyLiveMeta.get(grabbedProp.id)?.coopTeamId === c.teamId &&
          c.teamId !== null
      );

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
        respawnTimer: c.action === 'dead' && this.autoRespawn ? Math.max(0, round3(c.respawnTimer)) : undefined,
        coopCarry: coopCarry || undefined,
        punchCharge: c.punchCharge > 0.01 ? round3(c.punchCharge) : undefined,
        rollIframe: this.isRollInvincible(c) || undefined,
        grabbingAwake:
          c.grabKind === 'character' && c.grabTargetId
            ? (() => {
                const gt = this.characters.get(c.grabTargetId!);
                return Boolean(gt && gt.action !== 'ko' && gt.action !== 'whiff_stun' && gt.action !== 'dead');
              })() || undefined
            : undefined,
        underdogActive: this.isUnderdog(c) || undefined,
        oocRegenActive: this.isOocRegenActive(c) || undefined,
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
      if (isTrophyPropKind(prop.kind)) {
        const meta = this.trophyLiveMeta.get(prop.id);
        snap.grabberCount = meta?.grabberCount ?? 0;
        snap.coopTeamId = meta?.coopTeamId ?? null;
        snap.tugOfWar = Boolean(meta?.tugOfWar);
        snap.points = prop.kind === 'golden_trophy' ? GOLDEN_TROPHY_POINTS : SLACKER_POUCH_POINTS;
      }
      if (
        prop.landingDuration > 0 &&
        prop.age < prop.landingDuration &&
        !prop.heldById &&
        !prop.triggered
      ) {
        snap.warnX = round3(prop.landingX);
        snap.warnZ = round3(prop.landingZ);
        snap.warnProgress = round3(clamp(prop.age / prop.landingDuration, 0, 1));
        snap.warnRadius = prop.landingRadius;
      }
      if (prop.isGoldenBomb) {
        snap.isGoldenBomb = true;
      }
      if (prop.kind === 'shock_ball') {
        if (prop.shockHoldTimer > 0.01) {
          snap.shockChargeRatio = round3(clamp(prop.shockHoldTimer / SHOCK_BALL_OVERLOAD_TIME, 0, 1));
        }
        if (prop.shockSuperShotTimer > 0.01) {
          snap.shockSuperShot = true;
        }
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
    if (this.mapId === 'submarine') {
      return {
        elapsed: round3(this.submarineMap.getElapsed()),
        submarine: this.submarineMap.getSnapshot(),
      };
    }
    return undefined;
  }
}
