import type { CosmeticLoadout, SpeciesId } from './cosmetics.js';

export type ControlScheme = 'mouse-keyboard' | 'keyboard-only';

export type FacialExpression = 'normal' | 'angry' | 'hurt' | 'dizzy' | 'happy';

export type ActionState =
  | 'idle'
  | 'move'
  | 'punch_l'
  | 'punch_r'
  | 'charge_punch'
  | 'heavy_punch'
  | 'ground_kick'
  | 'dropkick'
  | 'headbutt'
  | 'roll'
  | 'grab'
  | 'lift'
  | 'climb'
  | 'weapon_swing'
  | 'whiff_stun'
  | 'tased'
  | 'frozen'
  | 'ko'
  | 'dead';

export type GrabKind = 'none' | 'character' | 'ledge' | 'prop' | 'weapon' | 'anchor';

export type GameMode = 'ffa' | 'team_2v2' | 'team_2v2v2' | 'team_4v4' | 'trophy_heist' | 'brawl_ball';

export type MapId = 'cliffside' | 'broken_ice' | 'office_desk' | 'black_hole' | 'submarine';

export type MapSelection = MapId | 'random';

export type MutatorId =
  | 'none'
  | 'big_head'
  | 'low_gravity'
  | 'bomb_party'
  | 'infinite_espresso'
  | 'giant_sumo';

export type MatchPhase =
  | 'lobby'
  | 'round_intro'
  | 'fighting'
  | 'round_end'
  | 'podium_brawl'
  | 'podium_photo';

export type SpectatorItemKind = 'banana' | 'bomb' | 'salted_fish';

export type WeaponKind =
  | 'keyboard'
  | 'frying_pan'
  | 'plunger'
  | 'salted_fish'
  | 'taser'
  | 'freeze_gun'
  | 'banana'
  | 'bomb'
  | 'americano'
  | 'boba_tea';

export type PropKind =
  | 'crate'
  | 'ball'
  | 'airdrop_crate'
  | 'golden_trophy'
  | 'slacker_pouch'
  | 'shock_ball'
  | WeaponKind;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Quat {
  x: number;
  y: number;
  z: number;
  w: number;
}

/** Bitmask for compact per-tick client input */
export const InputFlags = {
  SPRINT: 1 << 0,
  JUMP: 1 << 1,
  PUNCH: 1 << 2,
  KICK: 1 << 3,
  HEADBUTT: 1 << 4,
  ROLL: 1 << 5,
  GRAB: 1 << 6,
} as const;

export interface PlayerInputPacket {
  type: 'input';
  seq: number;
  /** Movement direction in world XZ plane (-1..1) */
  moveX: number;
  moveZ: number;
  /** Desired facing yaw in radians (used in mouse-keyboard aim or movement direction) */
  aimYaw: number;
  /** Whether aimYaw should actively steer facing even while standing still (mouse mode) */
  useAimYaw: boolean;
  /** Bitmask from InputFlags */
  flags: number;
}

export interface JoinPacket {
  type: 'join';
  name: string;
  species?: SpeciesId;
  loadout?: Partial<CosmeticLoadout>;
  sessionToken?: string;
}

export interface SetSpectatingPacket {
  type: 'set_spectating';
  spectating: boolean;
}

export interface UpdateCosmeticsPacket {
  type: 'update_cosmetics';
  species: SpeciesId;
  loadout: CosmeticLoadout;
}

export interface SetReadyPacket {
  type: 'set_ready';
  ready: boolean;
}

export interface SetTeamPacket {
  type: 'set_team';
  teamId: number;
  targetId?: string;
}

export interface UpdateRoomConfigPacket {
  type: 'update_config';
  mode?: GameMode;
  mapId?: MapId;
  mapSelection?: MapSelection;
  crownsToWin?: number;
  chaosEnabled?: boolean;
}

export interface AddBotPacket {
  type: 'add_bot';
}

export interface RemoveBotPacket {
  type: 'remove_bot';
  botId?: string;
}

export interface StartMatchPacket {
  type: 'start_match';
}

export interface SpectatorThrowPacket {
  type: 'spectator_throw';
  item: SpectatorItemKind;
  targetX: number;
  targetZ: number;
}

export interface PlayAgainPacket {
  type: 'play_again';
}

export interface ReturnLobbyPacket {
  type: 'return_lobby';
}

export interface RespawnRequestPacket {
  type: 'respawn';
}

export type EmoteId = 1 | 2 | 3 | 4;

export interface EmotePacket {
  type: 'emote';
  emoteId: EmoteId;
}

export interface ResetArenaPacket {
  type: 'reset_arena';
}

export type ClientToServerMessage =
  | JoinPacket
  | SetSpectatingPacket
  | UpdateCosmeticsPacket
  | PlayerInputPacket
  | SetReadyPacket
  | SetTeamPacket
  | UpdateRoomConfigPacket
  | AddBotPacket
  | RemoveBotPacket
  | StartMatchPacket
  | SpectatorThrowPacket
  | PlayAgainPacket
  | ReturnLobbyPacket
  | RespawnRequestPacket
  | ResetArenaPacket
  | EmotePacket;

/** Compact character state broadcasted in world snapshots */
export interface CharacterSnapshot {
  id: string;
  name: string;
  isBot: boolean;
  species: SpeciesId;
  loadout: CosmeticLoadout;
  accentColor: string;
  teamId: number | null;
  /** Torso position [x, y, z] */
  p: [number, number, number];
  /** Torso quaternion [x, y, z, w] */
  q: [number, number, number, number];
  /** Torso linear velocity [x, y, z] */
  v: [number, number, number];
  /** Left hand world position [x, y, z] */
  lh: [number, number, number];
  /** Right hand world position [x, y, z] */
  rh: [number, number, number];
  /** Facing yaw radians */
  yaw: number;
  /** Grounded flag */
  g: boolean;
  /** Core stats 0..100 */
  hp: number;
  stamina: number;
  dizzy: number;
  /** Action & status */
  action: ActionState;
  expr: FacialExpression;
  koTimer: number;
  koDuration: number;
  immuneTimer: number;
  /** Grab state */
  grabKind: GrabKind;
  grabTargetId: string | null;
  /** Throw charge 0..1 when lifting */
  throwCharge: number;
  /** Climb progress 0..1 when hanging on ledge */
  climbProgress: number;
  /** Struggling / mashing pulse counter */
  mashPulse: number;
  /** Current squash/stretch impact timer (0..1) */
  hitSquash: number;
  /** Ledge anchor point if hanging */
  ledgePoint: [number, number, number] | null;
  /** Phase 3: Equipped weapon & status effects */
  heldWeaponId: string | null;
  heldWeaponKind: WeaponKind | null;
  heldWeaponAmmo: number;
  tasedTimer: number;
  frozenTimer: number;
  chillRatio: number;
  hulkTimer: number;
  bodyScale: number;
  headScale: number;
  plungerVictimId: string | null;
  /** Trophy Heist: remaining respawn countdown when eliminated */
  respawnTimer?: number;
  /** Trophy Heist: true when cooperatively lifting a golden trophy with teammate(s) */
  coopCarry?: boolean;
  /** Charged Haymaker charge ratio 0..1 */
  punchCharge?: number;
  /** True during the first 0.20s invincibility window of Roll */
  rollIframe?: boolean;
  /** True when grabbing an awake opponent (enables Collar Jab / Back Throw HUD hint) */
  grabbingAwake?: boolean;
  /** True when HP <= 35% MAX_HP — activates 🔥 绝境斗气 (Underdog Comeback Buff) */
  underdogActive?: boolean;
  /** True when currently recovering HP via out-of-combat "Catch Your Breath" regen */
  oocRegenActive?: boolean;
}

export interface PropSnapshot {
  id: string;
  kind: PropKind;
  p: [number, number, number];
  q: [number, number, number, number];
  radius: number;
  /** 0..1 fuse progress for timed bombs */
  fuseRatio?: number;
  /** Owner ID for spectator throwables */
  ownerId?: string;
  /** Character currently holding this weapon */
  heldById?: string;
  /** Character this plunger is suctioned onto */
  attachedToId?: string;
  attachPart?: 'face' | 'butt';
  /** Remaining uses / ammo */
  ammo?: number;
  maxAmmo?: number;
  /** Balloon airdrop crate descending with helium balloon */
  balloonActive?: boolean;
  /** True for two-handed heavy weapons */
  twoHanded?: boolean;
  /** Trophy Heist: live grabber count for cooperative lift / tug-of-war */
  grabberCount?: number;
  /** Trophy Heist: team ID currently achieving >=2 same-team coop lift on a golden trophy */
  coopTeamId?: number | null;
  /** Trophy Heist: true when red and blue teams simultaneously contest this trophy */
  tugOfWar?: boolean;
  /** Trophy Heist: point value when delivered to a goal zone */
  points?: number;
  /** Spectator landing warning target & shrinking progress (0..1 while in flight) */
  warnX?: number;
  warnZ?: number;
  warnProgress?: number;
  warnRadius?: number;
  /** True when this bomb is a Spectator 3-Hit Golden Mega Bomb */
  isGoldenBomb?: boolean;
  /** Brawl Ball: 0..1 overload countdown progress while held (3.5s -> self-destruct!) */
  shockChargeRatio?: number;
  /** Brawl Ball: true while blazing from a flying dropkick Super Shot! */
  shockSuperShot?: boolean;
}

export interface TrophyGoalZoneSnapshot {
  teamId: 0 | 1;
  x: number;
  y: number;
  z: number;
  radius: number;
}

export interface IceFloeSnapshot {
  id: string;
  p: [number, number, number];
  q: [number, number, number, number];
  hx: number;
  hz: number;
  state: 'intact' | 'cracking' | 'floating' | 'warning' | 'sinking' | 'sunk';
  crack: number;
  sinkProgress: number;
}

export interface CoffeePuddleSnapshot {
  id: string;
  x: number;
  z: number;
  radius: number;
  state: 'warning' | 'active' | 'fading';
  progress: number;
}

export interface TomatoTimerSnapshot {
  active: boolean;
  warning: boolean;
  p: [number, number, number];
  q: [number, number, number, number];
  dirX: number;
  dirZ: number;
  laneX: number;
  laneZ: number;
  radius: number;
  length: number;
}

export interface DeskFanSnapshot {
  state: 'idle' | 'windup' | 'blowing';
  oscAngle: number;
  bladeSpin: number;
  strength: number;
}

export type BlackHolePhase = 'idle' | 'warning' | 'pulling' | 'collapse';

export interface BlackHoleSnapshot {
  phase: BlackHolePhase;
  phaseProgress: number;
  pullStrength: number;
  coreY: number;
  coreRadius: number;
  countdown: number;
}

export interface SubmarineSteamVentSnapshot {
  id: string;
  x: number;
  z: number;
  radius: number;
  state: 'idle' | 'warning' | 'erupting';
  progress: number;
}

export interface SubmarineSnapshot {
  hullOffsetY: number;
  waterY: number;
  diveStage: 0 | 1 | 2 | 3;
  diveAlarmActive: boolean;
  radarAngle: number;
  periscopeAngle: number;
  vents: SubmarineSteamVentSnapshot[];
}

export interface MapDynamicSnapshot {
  elapsed: number;
  brokenIce?: {
    phase: 'intact' | 'cracking' | 'split';
    crackProgress: number;
    waterY: number;
    floes: IceFloeSnapshot[];
  };
  officeDesk?: {
    fan: DeskFanSnapshot;
    coffeePuddles: CoffeePuddleSnapshot[];
    tomato: TomatoTimerSnapshot;
  };
  blackHole?: BlackHoleSnapshot;
  submarine?: SubmarineSnapshot;
}

export type CombatEventKind =
  | 'swing'
  | 'punch'
  | 'crit'
  | 'kick'
  | 'dropkick'
  | 'whiff'
  | 'headbutt'
  | 'ko'
  | 'wake'
  | 'grab'
  | 'throw'
  | 'climb_up'
  | 'ringout'
  | 'roll'
  | 'slip'
  | 'explosion'
  | 'fish_slap'
  | 'spectator_throw'
  | 'countdown'
  | 'fight'
  | 'crown'
  | 'shutter'
  | 'ice_crack'
  | 'ice_split'
  | 'ice_sink'
  | 'water_splash'
  | 'freeze_death'
  | 'fan_gust'
  | 'coffee_scald'
  | 'tomato_alarm'
  | 'tomato_smash'
  | 'shredder'
  | 'airdrop_spawn'
  | 'airdrop_open'
  | 'weapon_pickup'
  | 'keyboard_smash'
  | 'pan_clang'
  | 'plunger_stick'
  | 'plunger_pop'
  | 'taser_zap'
  | 'freeze_hit'
  | 'ice_shatter'
  | 'americano_drink'
  | 'overtime'
  | 'emote'
  | 'black_hole_warning'
  | 'black_hole_pull'
  | 'black_hole_swallow'
  | 'black_hole_collapse'
  | 'submarine_alarm'
  | 'steam_warning'
  | 'steam_blast'
  | 'ball_kick'
  | 'ball_super_shot'
  | 'ball_overload'
  | 'goal_scored'
  | 'own_goal'
  | 'trophy_score'
  | 'trophy_respawn'
  | 'trophy_coop'
  | 'golden_overtime'
  | 'perfect_dodge'
  | 'heavy_punch'
  | 'back_throw'
  | 'edge_stomp'
  | 'deflect'
  | 'electric_chain'
  | 'coffee_thaw'
  | 'boba_drink'
  | 'spectator_bounty'
  | 'final_blow';

export interface KillFeedInfo {
  kind: 'elimination' | 'trophy_score' | 'goal_scored';
  cause: string;
  killerName?: string;
  killerSpecies?: SpeciesId;
  killerTeamId?: number | null;
  victimName?: string;
  victimSpecies?: SpeciesId;
  victimTeamId?: number | null;
  isSelf?: boolean;
  scoreTeamId?: number;
  scorePoints?: number;
  scoreText?: string;
}

export interface SlowMoSnapshot {
  active: boolean;
  scale: number;
  focusX: number;
  focusY: number;
  focusZ: number;
  focusId?: string;
  remaining: number;
}

export interface CombatEvent {
  id: number;
  kind: CombatEventKind;
  x: number;
  y: number;
  z: number;
  /** Optional target endpoint (for lightning arcs, freeze beams, etc.) */
  tx?: number;
  ty?: number;
  tz?: number;
  attackerId?: string;
  targetId?: string;
  label?: string;
  intensity: number;
  killFeed?: KillFeedInfo;
}

export interface RoomMemberInfo {
  id: string;
  name: string;
  isBot: boolean;
  isHost: boolean;
  ready: boolean;
  species: SpeciesId;
  loadout: CosmeticLoadout;
  accentColor: string;
  teamId: number | null;
  crowns: number;
  alive: boolean;
  isSpectatorOnly: boolean;
  disconnected?: boolean;
}

export interface TeamScoreInfo {
  teamId: number;
  name: string;
  color: string;
  crowns: number;
  aliveCount: number;
  memberCount: number;
}

export interface MatchAward {
  title: string;
  icon: string;
  winnerId: string;
  winnerName: string;
  reason: string;
}

export interface BiscuitReward {
  playerId: string;
  name: string;
  placement: number;
  crowns: number;
  biscuits: number;
  breakdown: string;
}

export interface RoomStateSnapshot {
  phase: MatchPhase;
  hostId: string | null;
  mode: GameMode;
  mapId: MapId;
  mapSelection: MapSelection;
  crownsToWin: number;
  chaosEnabled: boolean;
  activeMutator: MutatorId;
  roundNumber: number;
  phaseTimer: number;
  roundWinnerText: string | null;
  championText: string | null;
  goldenOvertime?: boolean;
  members: RoomMemberInfo[];
  teamScores: TeamScoreInfo[];
  podiumOrder: string[];
  awards: MatchAward[];
  rewards: BiscuitReward[];
  lanUrls: string[];
}

export interface WelcomePacket {
  type: 'welcome';
  playerId: string;
  reconnected?: boolean;
  tickRate: number;
  snapshotRate: number;
  arenaHalfSize: number;
  lanUrls: string[];
  room: RoomStateSnapshot;
}

export interface RoomStatePacket {
  type: 'room_state';
  room: RoomStateSnapshot;
}

export interface SnapshotPacket {
  type: 'snapshot';
  tick: number;
  serverTime: number;
  phase: MatchPhase;
  phaseTimer: number;
  gameMode?: GameMode;
  overtimeActive?: boolean;
  goldenOvertime?: boolean;
  slowMo?: SlowMoSnapshot;
  goalBannerText?: string;
  trophyGoalZones?: TrophyGoalZoneSnapshot[];
  activeMutator?: MutatorId;
  mapId: MapId;
  mapState?: MapDynamicSnapshot;
  spectatorCooldowns: Record<string, number>;
  spectatorStatus?: Record<string, { hits: number; goldenReady: boolean }>;
  characters: CharacterSnapshot[];
  props: PropSnapshot[];
  events: CombatEvent[];
}

export type ServerToClientMessage = WelcomePacket | RoomStatePacket | SnapshotPacket;
