export const SERVER_PORT = 3000;
export const PHYSICS_HZ = 60;
export const FIXED_DT = 1 / PHYSICS_HZ;
export const SNAPSHOT_HZ = 30;
export const SNAPSHOT_INTERVAL_TICKS = Math.max(1, Math.round(PHYSICS_HZ / SNAPSHOT_HZ));

// Arena geometry (Expanded 20m x 20m Cliffside Arena)
export const ARENA_HALF_SIZE = 10.0; // 20m x 20m playable surface
export const ARENA_TOP_Y = 0;
export const ARENA_THICKNESS = 2.2;
export const ABYSS_Y = -9.0;
export const RESPAWN_DELAY = 2.0;

// Character physical capsule & head sizes
export const CHAR_TORSO_RADIUS = 0.36;
export const CHAR_TORSO_HALF_HEIGHT = 0.26;
export const CHAR_HEAD_RADIUS = 0.34;
export const CHAR_HEAD_OFFSET_Y = 0.54;
export const CHAR_HAND_RADIUS = 0.15;
export const CHAR_STAND_HEIGHT = 0.74; // Target torso COM Y when standing on y=0
export const CHAR_MASS = 18.0;

// Upright PD controller (Active Ragdoll spring balance, calibrated for 18kg hefty feel)
export const UPRIGHT_KP = 345.0;
export const UPRIGHT_KD = 44.0;
export const YAW_KP = 170.0;
export const YAW_KD = 25.0;
export const WALK_WOBBLE_AMPLITUDE = 0.18; // Natural playful sway angle in radians
export const WALK_WOBBLE_FREQ = 11.0;

// Movement
export const WALK_SPEED = 5.4;
export const SPRINT_SPEED = 8.3;
export const MOVE_ACCEL = 50.0;
export const AIR_CONTROL = 0.42;
export const JUMP_SPEED = 8.0;
export const JUMP_COOLDOWN = 0.34;

// Core stats
export const MAX_HP = 180;
export const MAX_STAMINA = 100;
export const MAX_DIZZY = 100;

export const STAMINA_REGEN_DELAY = 0.8;
export const STAMINA_REGEN_RATE = 35.0;
export const SPRINT_STAMINA_COST = 18.0;
export const GRAB_PLAYER_STAMINA_COST = 9.0;
export const LIFT_STAMINA_COST = 15.0;
export const CLIMB_LEDGE_STAMINA_COST = 11.0;
export const EXHAUST_LOCKOUT = 1.1;

// Dizzy & KO loop
export const DIZZY_DECAY_DELAY = 1.2;
export const DIZZY_DECAY_RATE = 15.0;
export const KO_BASE_DURATION = 2.5;
export const KO_EXTRA_PER_COUNT = 0.75;
export const KO_MAX_DURATION = 6.0;
export const KO_MASH_REDUCTION = 0.22;
export const KO_WAKE_IMMUNITY = 2.2;
export const KO_WAKE_WAVE_RADIUS = 1.85;
export const KO_WAKE_WAVE_IMPULSE = 108;

// Combat moves (calibrated for 18kg hefty feel: KO first, then lift & throw off!)
export const PUNCH_COOLDOWN = 0.30;
export const PUNCH_WINDUP = 0.05;
export const PUNCH_ACTIVE = 0.14;
export const PUNCH_DAMAGE = 6;
export const PUNCH_DIZZY = 24;
export const PUNCH_IMPULSE = 62;
export const PUNCH_RANGE = 1.28;
export const PUNCH_HEADSHOT_CRIT_CHANCE = 0.45;
export const PUNCH_HEADSHOT_MULT = 1.75;

export const GROUND_KICK_COOLDOWN = 0.48;
export const GROUND_KICK_STAMINA = 10;
export const GROUND_KICK_DAMAGE = 8;
export const GROUND_KICK_DIZZY = 28;
export const GROUND_KICK_IMPULSE = 82;
export const GROUND_KICK_RANGE = 1.42;

export const DROPKICK_COOLDOWN = 0.95;
export const DROPKICK_STAMINA = 22;
export const DROPKICK_LAUNCH_FORWARD = 11.2;
export const DROPKICK_LAUNCH_UP = 2.6;
export const DROPKICK_ACTIVE = 0.42;
export const DROPKICK_DAMAGE = 14;
export const DROPKICK_DIZZY = 58;
export const DROPKICK_HIT_IMPULSE = 132;
export const DROPKICK_WHIFF_STUN = 1.0; // Self flop ragdoll stun if dropkick misses

export const HEADBUTT_COOLDOWN = 0.65;
export const HEADBUTT_STAMINA = 14;
export const HEADBUTT_LUNGE = 7.4;
export const HEADBUTT_ACTIVE = 0.20;
export const HEADBUTT_DAMAGE = 10;
export const HEADBUTT_DIZZY = 42;
export const HEADBUTT_IMPULSE = 95;
export const HEADBUTT_RANGE = 1.32;

export const ROLL_COOLDOWN = 0.75;
export const ROLL_STAMINA = 18;
export const ROLL_SPEED = 10.6;
export const ROLL_DURATION = 0.36;
export const ROLL_IFRAME_DURATION = 0.20;
export const PERFECT_DODGE_STAMINA_REFUND = 18;

// Charged Haymaker (空手蓄力重勾拳)
export const HAYMAKER_HOLD_THRESHOLD = 0.20;
export const HAYMAKER_CHARGE_MAX = 0.85;
export const HAYMAKER_COOLDOWN = 0.56;
export const HAYMAKER_STAMINA = 12;
export const HAYMAKER_RANGE = 1.48;
export const HAYMAKER_DAMAGE_MIN = 10;
export const HAYMAKER_DAMAGE_MAX = 16;
export const HAYMAKER_DIZZY_MIN = 38;
export const HAYMAKER_DIZZY_MAX = 65;
export const HAYMAKER_IMPULSE_MIN = 92;
export const HAYMAKER_IMPULSE_MAX = 138;

// Awake-opponent clinch derivatives (抓衣领捣拳 & 过肩背摔)
export const COLLAR_JAB_COOLDOWN = 0.42;
export const COLLAR_JAB_STAMINA = 8;
export const COLLAR_JAB_DAMAGE = 5;
export const COLLAR_JAB_DIZZY = 18;
export const BACK_THROW_COOLDOWN = 0.75;
export const BACK_THROW_STAMINA = 14;
export const BACK_THROW_DAMAGE = 8;
export const BACK_THROW_DIZZY = 26;

// Edge stomp & mantle counterplay
export const EDGE_STOMP_STAMINA_DRAIN = 32;
export const EDGE_STOMP_CLIMB_REDUCTION = 0.35;

// Out-of-combat "Catch Your Breath" auto-regen & Underdog Comeback Buff (🔥 绝境斗气)
export const OOC_REGEN_DELAY = 4.5; // Seconds since last damage before gentle auto-regen begins
export const OOC_REGEN_RATE = 8.0; // HP per second recovered out of combat
export const OOC_REGEN_CAP_RATIO = 0.75; // Auto-regens up to 75% MAX_HP (135 HP)

export const UNDERDOG_HP_RATIO = 0.35; // Activates at HP <= 35% MAX_HP (63 HP)
export const UNDERDOG_HP_THRESHOLD = Math.round(MAX_HP * UNDERDOG_HP_RATIO);
export const UNDERDOG_STAMINA_REGEN_MULT = 1.35; // +35% stamina regen speed
export const UNDERDOG_OFFENSE_MULT = 1.22; // +22% outgoing dizzy & knockback on attacks/throws
export const UNDERDOG_KO_MASH_MULT = 1.25; // +25% faster KO left-click mash recovery
export const LOW_HP_KNOCKBACK_MULT = 1.1; // Mild +10% knockback feel only (no dizzy penalty!)

// Elemental chemistry & melee deflect
export const ELECTRIC_CONDUCTION_RADIUS = 2.2;
export const ELECTRIC_CONDUCTION_DURATION = 1.0;
export const DEFLECT_MIN_BOMB_FUSE = 0.9;

// Grab, lift, throw, ledge climb
export const GRAB_RANGE = 1.45;
export const LEDGE_GRAB_MARGIN = 1.05;
export const LEDGE_GRAB_MIN_Y = -2.2;
export const LEDGE_GRAB_MAX_Y = 0.55;
export const LEDGE_COYOTE_WINDOW = 0.25; // Forgiving latch & grab-input buffer window
export const MANTLE_DURATION = 0.24; // Smooth parabolic climb-up arc duration
export const CLIMB_MASH_REQUIRED = 3; // 3 quick left-click (or Space) taps to mantle over ledge
export const THROW_CHARGE_MAX = 1.0;
export const THROW_IMPULSE_MIN = 115;
export const THROW_IMPULSE_MAX = 215;

// Knockback velocity safety clamps (prevent single-hit cross-arena launches)
export const MAX_KNOCKBACK_HORIZ_NORMAL = 7.0;
export const MAX_KNOCKBACK_HORIZ_HEAVY = 9.8;
export const MAX_KNOCKBACK_VERT = 5.8;

// Collision groups (16-bit membership << 16 | 16-bit filter)
export const GROUP_WORLD = 0x0001;
export const GROUP_CHAR_BODY = 0x0002;
export const GROUP_CHAR_HAND = 0x0004;
export const GROUP_PROP = 0x0008;

export function makeCollisionGroups(membership: number, filter: number): number {
  return ((membership & 0xffff) << 16) | (filter & 0xffff);
}

// =========================================================================
// Phase 2: Room Lobby, Last Stand Rules, Spectator Revenge & Podium Brawl
// =========================================================================
export const MIN_ROOM_PLAYERS = 2;
export const MAX_ROOM_PLAYERS = 8;
export const RECONNECT_GRACE_SECONDS = 45.0;
export const FINAL_BLOW_SLOWMO_DURATION = 0.85;
export const FINAL_BLOW_TIME_SCALE = 0.25;
export const MIN_CROWNS_TO_WIN = 2;
export const MAX_CROWNS_TO_WIN = 5;
export const DEFAULT_CROWNS_TO_WIN = 3;

export const ROUND_INTRO_DURATION = 3.2; // 3 - 2 - 1 - FIGHT!
export const ROUND_FIGHT_TIME_LIMIT = 90.0;
export const OVERTIME_REMAINING_THRESHOLD = 30.0; // Triggers at 60s elapsed (last 30s)
export const OVERTIME_AIRDROP_INTERVAL = 3.5;
export const ROUND_END_DURATION = 3.2;
export const PODIUM_BRAWL_DURATION = 5.0; // 5s live brawl before shutter snaps!

export const EMOTE_COOLDOWN = 1.8;
export const EMOTE_TAUNTS: Record<1 | 2 | 3 | 4, string> = {
  1: '🥺 大哥别杀我!',
  2: '🤪 就这?',
  3: '👆 先揍第一名!',
  4: '👋 下班愉快!',
};

export const SPECTATOR_THROW_COOLDOWN = 5.0;
export const SPECTATOR_FLIGHT_TIME = 0.65;
export const SPECTATOR_BOUNTY_BISCUITS = 5;
export const SPECTATOR_GOLDEN_STREAK = 3;
export const GOLDEN_BOMB_RADIUS = 0.56;
export const GOLDEN_BOMB_BLAST_RADIUS_MULT = 1.48;
export const GOLDEN_BOMB_POWER_MULT = 1.38;
export const BOMB_FUSE_TIME = 2.2;
export const BOMB_BLAST_RADIUS = 3.4;
export const BOMB_BLAST_IMPULSE = 158;
export const BOMB_BLAST_UP_IMPULSE = 72;
export const BOMB_BLAST_DAMAGE = 18;
export const BOMB_BLAST_DIZZY = 85;
export const BANANA_LIFETIME = 16.0;
export const BANANA_SLIP_STUN = 1.35;
export const SALTED_FISH_LIFETIME = 7.5;
export const SALTED_FISH_IMPULSE = 138;

export interface TeamMeta {
  id: number;
  name: string;
  shortName: string;
  color: string;
  bgColor: string;
}

export const TEAM_META: TeamMeta[] = [
  { id: 0, name: '红队', shortName: '红', color: '#FF5964', bgColor: 'rgba(255, 89, 100, 0.92)' },
  { id: 1, name: '蓝队', shortName: '蓝', color: '#35A7FF', bgColor: 'rgba(53, 167, 255, 0.92)' },
  { id: 2, name: '绿队', shortName: '绿', color: '#2EC4B6', bgColor: 'rgba(46, 196, 182, 0.92)' },
  { id: 3, name: '黄队', shortName: '黄', color: '#FFB703', bgColor: 'rgba(255, 183, 3, 0.92)' },
];

export interface MapMeta {
  id: 'broken_ice' | 'office_desk' | 'black_hole' | 'submarine' | 'random' | 'cliffside';
  name: string;
  tag: string;
  description: string;
  friction: number;
}

export const MAP_CATALOG: MapMeta[] = [
  {
    id: 'broken_ice',
    name: '🧊 浮冰派对',
    tag: '裂冰沉没 · 极滑',
    description: '超滑冰面！25秒开裂为5块浮冰，外围轮流倾斜沉海，落水冻僵淘汰！',
    friction: 0.06,
  },
  {
    id: 'office_desk',
    name: '🖥️ 狂暴办公桌',
    tag: '手办视角 · 多机关',
    description: 'USB摇头强风扇、滚烫美式咖啡滩、暴走番茄钟！桌沿可抓边，下方碎纸机！',
    friction: 0.68,
  },
  {
    id: 'black_hole',
    name: '🌀 黑洞实验室',
    tag: '引力风暴 · 抱柱求生',
    description: '深空反应堆甲板！周期性开启黑洞吸力风暴，快抱紧4根救命铁链柱或队友！',
    friction: 0.74,
  },
  {
    id: 'submarine',
    name: '🚢 深海潜艇',
    tag: '下潜淹没 · 蒸汽喷井',
    description: '深海核潜艇双层甲板！导弹井喷射高压蒸汽，22秒后声呐下潜淹没甲板，速登中央指挥塔护栏求生！',
    friction: 0.72,
  },
  {
    id: 'random',
    name: '🎲 随机轮换',
    tag: '四图交替',
    description: '每回合在《浮冰派对》《狂暴办公桌》《黑洞实验室》《深海潜艇》四张动态地图间不重复轮换！',
    friction: 0.5,
  },
  {
    id: 'cliffside',
    name: '☀️ 阳光悬崖擂台',
    tag: '经典均衡',
    description: '360° 全开放经典测试擂台，适合纯拳脚切磋与抓边反杀。',
    friction: 0.75,
  },
];

// =========================================================================
// Phase 3: Dynamic Hazard Maps & 9 Wacky Weapons Arsenal
// =========================================================================

// Map 1: Broken Ice (浮冰派对)
export const ICE_FLOE_THICKNESS = 1.15;
export const ICE_FRICTION = 0.06;
export const ICE_CRACK_WARNING_TIME = 25.0; // Crack warning starts at 25s
export const ICE_SPLIT_TIME = 28.0; // Splits into 5 independent floes at 28s
export const ICE_SINK_FIRST_TIME = 32.0; // First outer floe starts warning/sinking
export const ICE_SINK_INTERVAL = 9.0; // Subsequent outer floes sink every 9s
export const ICE_WATER_Y = -0.65;
export const ICE_WATER_FREEZE_ABYSS_Y = -4.8;
export const ICE_WATER_STAMINA_DRAIN = 42.0; // Rapid stamina drain in freezing water
export const ICE_WATER_CHILL_RATE = 0.42; // 0 -> 1 over ~2.4s in icy water
export const ICE_WATER_FLAP_COOLDOWN = 0.26; // Left-click quiet splash-hop throttle in icy sea
export const ICE_WATER_FLAP_VY = 5.4;

// Map 2: Office Desk Royale (狂暴办公桌 - Expanded 21.6m x 17.2m)
export const OFFICE_DESK_HALF_X = 10.8;
export const OFFICE_DESK_HALF_Z = 8.6;
export const OFFICE_DESK_THICKNESS = 1.1;
export const OFFICE_SHREDDER_Y = -4.8;

export const DESK_FAN_IDLE_DUR = 5.5;
export const DESK_FAN_WINDUP_DUR = 1.6;
export const DESK_FAN_BLOW_DUR = 5.5;
export const DESK_FAN_PUSH_FORCE = 265.0; // Strong wind acceleration across desk (calibrated for 18kg)
export const DESK_FAN_MAX_OSC = 0.52; // ~30 deg oscillation

export const COFFEE_FIRST_DELAY = 4.5;
export const COFFEE_SPAWN_INTERVAL = 9.5;
export const COFFEE_WARNING_DUR = 1.3;
export const COFFEE_ACTIVE_DUR = 13.0;
export const COFFEE_RADIUS = 1.45;
export const COFFEE_SCALD_DAMAGE = 10;
export const COFFEE_SCALD_DIZZY = 18;
export const COFFEE_SCALD_BOUNCE_Y = 88;

export const TOMATO_FIRST_DELAY = 9.5;
export const TOMATO_INTERVAL = 14.0;
export const TOMATO_WARNING_DUR = 2.1;
export const TOMATO_RADIUS = 0.74;
export const TOMATO_LENGTH = 1.75;
export const TOMATO_SPEED = 12.6;
export const TOMATO_KNOCKBACK = 145;

// Map 3: Black Hole Lab (黑洞实验室 - Expanded 20m x 20m)
export const BLACK_HOLE_HALF_SIZE = 10.0;
export const BLACK_HOLE_THICKNESS = 1.6;
export const BLACK_HOLE_ABYSS_Y = -6.8;
export const BLACK_HOLE_ANCHOR_RADIUS = 0.36;
export const BLACK_HOLE_ANCHOR_HEIGHT = 1.95;
export const BLACK_HOLE_ANCHOR_GRAB_RANGE = 1.65;
export const BLACK_HOLE_ANCHOR_STAMINA_COST = 3.2; // Gentle drain during pulling so full stamina holds easily
export const BLACK_HOLE_ANCHOR_IDLE_STAMINA_COST = 5.0;

// 4 symmetric anchor pillars ~5.87m from center (diagonal placement keeps central singularity clear from camera!)
export const BLACK_HOLE_ANCHOR_POSITIONS: ReadonlyArray<{ id: string; x: number; z: number }> = [
  { id: 'anchor_nw', x: -4.15, z: -4.15 },
  { id: 'anchor_ne', x: 4.15, z: -4.15 },
  { id: 'anchor_sw', x: -4.15, z: 4.15 },
  { id: 'anchor_se', x: 4.15, z: 4.15 },
];

export const BLACK_HOLE_FIRST_DELAY = 14.0;
export const BLACK_HOLE_INTERVAL = 18.0;
export const BLACK_HOLE_OVERTIME_INTERVAL = 9.0;
export const BLACK_HOLE_WARNING_DUR = 3.2;
export const BLACK_HOLE_PULL_DUR = 5.5;
export const BLACK_HOLE_COLLAPSE_DUR = 0.9;
export const BLACK_HOLE_CORE_Y = 2.7;
export const BLACK_HOLE_SWALLOW_RADIUS = 1.15;

// Map 4: Submarine Deck (深海潜艇 - 22.5m x 11.5m Double-Deck Nuclear Sub)
export const SUBMARINE_HALF_X = 11.25;
export const SUBMARINE_HALF_Z = 5.75;
export const SUBMARINE_HULL_THICKNESS = 2.0;
export const SUBMARINE_BOW_PLATFORM_X = 7.8; // Raised wave-guard fore/aft decks for |x| >= 7.8
export const SUBMARINE_BOW_PLATFORM_Y = 0.55;
export const SUBMARINE_TOWER_HALF_X = 2.6;
export const SUBMARINE_TOWER_HALF_Z = 2.4;
export const SUBMARINE_TOWER_HEIGHT = 1.9;
export const SUBMARINE_RAMP_OUTER_X = 5.5;
export const SUBMARINE_RAMP_HALF_Z = 1.25;
export const SUBMARINE_WATER_Y = -0.55;
export const SUBMARINE_ABYSS_Y = -6.2;
export const SUBMARINE_DIVE_ALARM_TIME = 22.0;
export const SUBMARINE_TROPHY_MAX_DIVE = -0.82; // Shallow mid-deck wading water; raised bow/stern (+0.55) stay dry!

export const SUBMARINE_VENT_RADIUS = 1.15;
export const SUBMARINE_VENT_WARN_DUR = 1.6;
export const SUBMARINE_VENT_ERUPT_DUR = 1.35;
export const SUBMARINE_VENT_INTERVAL = 5.4;
export const SUBMARINE_VENT_OVERTIME_INTERVAL = 3.5;

export const SUBMARINE_VENT_POSITIONS: ReadonlyArray<{ id: string; x: number; z: number }> = [
  { id: 'vent_fl', x: -5.85, z: -2.75 },
  { id: 'vent_fr', x: -5.85, z: 2.75 },
  { id: 'vent_bl', x: 5.85, z: -2.75 },
  { id: 'vent_br', x: 5.85, z: 2.75 },
];

export const SUBMARINE_RAILING_ANCHORS: ReadonlyArray<{ id: string; x: number; z: number }> = [
  { id: 'rail_n1', x: -1.3, z: -2.28 },
  { id: 'rail_n2', x: 1.3, z: -2.28 },
  { id: 'rail_s1', x: -1.3, z: 2.28 },
  { id: 'rail_s2', x: 1.3, z: 2.28 },
  { id: 'rail_w1', x: -2.48, z: -1.55 },
  { id: 'rail_w2', x: -2.48, z: 1.55 },
  { id: 'rail_e1', x: 2.48, z: -1.55 },
  { id: 'rail_e2', x: 2.48, z: 1.55 },
];

// =========================================================================
// Chaos Round Mutators (胡闹回合词条)
// =========================================================================
export const DEFAULT_GRAVITY_Y = -22.0;
export const LOW_GRAVITY_Y = -10.5;
export const LOW_GRAVITY_AIR_CONTROL = 0.72;
export const BIG_HEAD_SCALE = 1.85;
export const BIG_HEAD_HEADBUTT_MULT = 1.45;
export const BIG_HEAD_CRIT_CHANCE = 0.75;
export const BOMB_PARTY_AIRDROP_INTERVAL = 3.8;
export const INFINITE_ESPRESSO_SPEED_MULT = 1.15;
export const GIANT_SUMO_SCALE = 1.32;

export type ActiveMutatorId =
  | 'big_head'
  | 'low_gravity'
  | 'bomb_party'
  | 'infinite_espresso'
  | 'giant_sumo';

export interface MutatorMeta {
  id: ActiveMutatorId;
  name: string;
  emoji: string;
  title: string;
  shortDesc: string;
  bannerDesc: string;
  color: string;
}

export const MUTATOR_CATALOG: MutatorMeta[] = [
  {
    id: 'big_head',
    name: '大头娃娃局',
    emoji: '🤯',
    title: '【🤯 大头娃娃局】',
    shortDesc: '头部1.85x · 头槌+45% · 爆头率75%',
    bannerDesc: '全员头部放大 1.85 倍！头槌范围与威力 +45%，挥拳爆头暴击率飙升至 75%！',
    color: '#FF5964',
  },
  {
    id: 'low_gravity',
    name: '月球失重局',
    emoji: '🌙',
    title: '【🌙 月球失重局】',
    shortDesc: '低重力 -10.5 · 空中超强变向',
    bannerDesc: '月球低重力场开启！滞空滑翔与空中控制大幅提升，武侠慢动作超级飞踢！',
    color: '#6366F1',
  },
  {
    id: 'bomb_party',
    name: '炸弹人狂欢',
    emoji: '💣',
    title: '【💣 炸弹人狂欢】',
    shortDesc: '3.8s极速空投 · 满场定时炸弹',
    bannerDesc: '空投间隔缩短至 3.8 秒！高密度爆出定时圆球炸弹与咸鱼，满场互扔烫手山芋！',
    color: '#F97316',
  },
  {
    id: 'infinite_espresso',
    name: '冰美式无限续杯',
    emoji: '☕',
    title: '【☕ 冰美式无限续杯】',
    shortDesc: '体力锁定满值 · 移速 +15%',
    bannerDesc: '全员无限体力零消耗！无限冲刺、飞踢、爬墙、举人，基础移速提升 15%！',
    color: '#10B981',
  },
  {
    id: 'giant_sumo',
    name: '巨兽相扑局',
    emoji: '🦖',
    title: '【🦖 巨兽相扑局】',
    shortDesc: '全员体型与碰撞 1.32x',
    bannerDesc: '全员体型与碰撞体积放大 1.32 倍！肉弹相扑正面碰撞与飞踢压迫感拉满！',
    color: '#EC4899',
  },
];

export const MUTATOR_BY_ID: Record<ActiveMutatorId, MutatorMeta> = Object.fromEntries(
  MUTATOR_CATALOG.map((m) => [m.id, m])
) as Record<ActiveMutatorId, MutatorMeta>;

export const ALL_MUTATOR_IDS: ActiveMutatorId[] = MUTATOR_CATALOG.map((m) => m.id);

// Airdrop & 9 Weapons System
export const AIRDROP_FIRST_DELAY = 3.0;
export const AIRDROP_INTERVAL = 8.5;
export const MAX_ACTIVE_WEAPONS = 7;
export const AIRDROP_DESCENT_SPEED = 2.4;

export const TASER_DURATION = 1.6;
export const TASER_MASH_REDUCTION = 0.14;
export const TASER_CONTAGION_RANGE = 0.95;
export const TASER_CONTAGION_DURATION = 0.8;
export const TASER_CONTAGION_IMMUNITY = 2.6;
export const FREEZE_GUN_DURATION = 1.7;
export const FREEZE_IMMUNE_DURATION = 2.5;
export const FREEZE_MASH_REDUCTION = 0.25;
export const HULK_BUFF_DURATION = 6.0;
export const HULK_SCALE = 1.15;
export const HULK_IMPULSE_MULT = 1.35;
export const PLUNGER_ATTACH_DURATION = 4.6;
export const BOMB_WEAPON_FUSE = 3.0;
export const BOBA_TEA_HEAL_HP = 75;
export const AMERICANO_HEAL_HP = 25;

export interface WeaponSpec {
  kind:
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
  name: string;
  emoji: string;
  category: 'melee' | 'ranged' | 'trap' | 'bomb' | 'consumable';
  twoHanded: boolean;
  mass: number;
  speedMult: number;
  radius: number;
  cooldown: number;
  range: number;
  damage: number;
  dizzy: number;
  impulse: number;
  upImpulse: number;
  maxAmmo: number;
  throwImpulseMult: number;
}

export const WEAPON_SPECS: Record<WeaponSpec['kind'], WeaponSpec> = {
  keyboard: {
    kind: 'keyboard',
    name: '青轴机械键盘',
    emoji: '⌨️',
    category: 'melee',
    twoHanded: true,
    mass: 0.65,
    speedMult: 0.85,
    radius: 0.48,
    cooldown: 0.72,
    range: 1.85,
    damage: 14,
    dizzy: 72,
    impulse: 112,
    upImpulse: 44,
    maxAmmo: 6,
    throwImpulseMult: 0.85,
  },
  frying_pan: {
    kind: 'frying_pan',
    name: '平底锅',
    emoji: '🍳',
    category: 'melee',
    twoHanded: false,
    mass: 0.55,
    speedMult: 0.93,
    radius: 0.4,
    cooldown: 0.56,
    range: 1.62,
    damage: 13,
    dizzy: 66, // 72% crit rate bumps dizzy to 105 -> instant one-pan KO!
    impulse: 86,
    upImpulse: 34,
    maxAmmo: 6,
    throwImpulseMult: 0.92,
  },
  plunger: {
    kind: 'plunger',
    name: '马桶搋子',
    emoji: '🪠',
    category: 'melee',
    twoHanded: false,
    mass: 0.35,
    speedMult: 0.97,
    radius: 0.36,
    cooldown: 0.46,
    range: 1.72,
    damage: 4,
    dizzy: 18,
    impulse: 42,
    upImpulse: 12,
    maxAmmo: 5,
    throwImpulseMult: 1.02,
  },
  salted_fish: {
    kind: 'salted_fish',
    name: '巨型咸鱼',
    emoji: '🐟',
    category: 'melee',
    twoHanded: false,
    mass: 0.40,
    speedMult: 1.0,
    radius: 0.42,
    cooldown: 0.28,
    range: 1.68,
    damage: 3,
    dizzy: 30,
    impulse: 138,
    upImpulse: 52,
    maxAmmo: 8,
    throwImpulseMult: 1.08,
  },
  taser: {
    kind: 'taser',
    name: '电击枪',
    emoji: '⚡',
    category: 'ranged',
    twoHanded: false,
    mass: 0.35,
    speedMult: 0.97,
    radius: 0.32,
    cooldown: 0.95,
    range: 7.0,
    damage: 6,
    dizzy: 30,
    impulse: 45,
    upImpulse: 16,
    maxAmmo: 2,
    throwImpulseMult: 1.02,
  },
  freeze_gun: {
    kind: 'freeze_gun',
    name: '冰冻枪',
    emoji: '🧊',
    category: 'ranged',
    twoHanded: true,
    mass: 0.55,
    speedMult: 0.9,
    radius: 0.44,
    cooldown: 1.35,
    range: 6.5,
    damage: 5,
    dizzy: 14,
    impulse: 34,
    upImpulse: 10,
    maxAmmo: 2,
    throwImpulseMult: 0.9,
  },
  banana: {
    kind: 'banana',
    name: '香蕉皮',
    emoji: '🍌',
    category: 'trap',
    twoHanded: false,
    mass: 0.30,
    speedMult: 1.0,
    radius: 0.32,
    cooldown: 0.35,
    range: 1.0,
    damage: 0,
    dizzy: 18,
    impulse: 65,
    upImpulse: 36,
    maxAmmo: 1,
    throwImpulseMult: 1.1,
  },
  bomb: {
    kind: 'bomb',
    name: '3秒定时炸弹',
    emoji: '💣',
    category: 'bomb',
    twoHanded: false,
    mass: 0.60,
    speedMult: 0.95,
    radius: 0.36,
    cooldown: 0.35,
    range: 1.0,
    damage: 22,
    dizzy: 90,
    impulse: 158,
    upImpulse: 72,
    maxAmmo: 1,
    throwImpulseMult: 1.05,
  },
  americano: {
    kind: 'americano',
    name: '冰美式浓缩罐头',
    emoji: '☕',
    category: 'consumable',
    twoHanded: false,
    mass: 0.32,
    speedMult: 1.0,
    radius: 0.28,
    cooldown: 0.4,
    range: 1.0,
    damage: 6,
    dizzy: 25,
    impulse: 65,
    upImpulse: 26,
    maxAmmo: 1,
    throwImpulseMult: 1.1,
  },
  boba_tea: {
    kind: 'boba_tea',
    name: '摸鱼珍珠奶茶',
    emoji: '🧋',
    category: 'consumable',
    twoHanded: false,
    mass: 0.34,
    speedMult: 1.0,
    radius: 0.30,
    cooldown: 0.4,
    range: 1.0,
    damage: 5,
    dizzy: 22,
    impulse: 60,
    upImpulse: 24,
    maxAmmo: 1,
    throwImpulseMult: 1.05,
  },
};

export const ALL_WEAPON_KINDS: WeaponSpec['kind'][] = [
  'keyboard',
  'frying_pan',
  'plunger',
  'salted_fish',
  'taser',
  'freeze_gun',
  'banana',
  'bomb',
  'americano',
  'boba_tea',
];

// =========================================================================
// Feature E: Trophy Heist (摸鱼金杯争夺战) Team Objective Mode
// =========================================================================
export const SURVIVAL_CROWN_OPTIONS = [2, 3, 4, 5] as const;
export const TROPHY_SCORE_OPTIONS = [4, 6, 8, 10] as const;
export const DEFAULT_TROPHY_TARGET_SCORE = 6;
export const TROPHY_HEIST_TIME_LIMIT = 150.0;
export const TROPHY_FRENZY_REMAINING_THRESHOLD = 35.0; // Final 35s: double golden trophies!
export const TROPHY_RESPAWN_DELAY = 3.0;
export const TROPHY_SPAWN_IMMUNITY = 2.0;
export const TROPHY_FALL_RESPAWN_DELAY = 1.5;

export const TROPHY_GOAL_RADIUS = 1.68;
export const GOLDEN_TROPHY_RADIUS = 0.54;
export const GOLDEN_TROPHY_POINTS = 2;
export const GOLDEN_TROPHY_MASS = 9.0;
export const GOLDEN_TROPHY_SOLO_SPEED_MULT = 0.48;
export const GOLDEN_TROPHY_COOP_SPEED_MULT = 0.92;
export const GOLDEN_TROPHY_COOP_STAMINA_MULT = 0.5;

export const SLACKER_POUCH_RADIUS = 0.42;
export const SLACKER_POUCH_POINTS = 1;
export const SLACKER_POUCH_MASS = 2.4;
export const SLACKER_POUCH_SPEED_MULT = 0.78;

export const TROPHY_GRAB_STAMINA_COST = 7.5;
export const TROPHY_GOAL_SHOCKWAVE_RADIUS = 3.4;

export function isTrophyPropKind(kind: string): kind is 'golden_trophy' | 'slacker_pouch' {
  return kind === 'golden_trophy' || kind === 'slacker_pouch';
}

// =========================================================================
// Feature F: Beast Brawl Ball (⚽ 猛兽电球赛) Red vs Blue Arcade Soccer Mode
// =========================================================================
export const BRAWL_BALL_GOAL_OPTIONS = [2, 3, 4, 5] as const;
export const DEFAULT_BRAWL_BALL_GOALS = 3;
export const BRAWL_BALL_TIME_LIMIT = 150.0;
export const BRAWL_BALL_RESPAWN_DELAY = 2.5;
export const BRAWL_BALL_SPAWN_IMMUNITY = 1.6;
export const BRAWL_BALL_GOAL_SLOWMO_DURATION = 0.9;
export const BRAWL_BALL_GOAL_RESET_PAUSE = 0.85;

// Enclosed Sci-Fi Elastic Stadium Geometry (22.0m x 14.5m)
export const STADIUM_HALF_X = 11.0;
export const STADIUM_HALF_Z = 7.25;
export const STADIUM_WALL_HEIGHT = 4.2;
export const STADIUM_GOAL_HALF_Z = 2.25;
export const STADIUM_GOAL_DEPTH = 2.2;
export const STADIUM_GOAL_HEIGHT = 2.65;
export const STADIUM_CORNER_CHAMFER = 2.05;

// High-Energy Shock Ball (⚡ 高能充能电球)
export const SHOCK_BALL_RADIUS = 0.56;
export const SHOCK_BALL_MASS = 1.45;
export const SHOCK_BALL_OVERLOAD_TIME = 3.5; // Self-destructs if held 3.5s!
export const SHOCK_BALL_BLAST_RADIUS = 2.8;
export const SHOCK_BALL_TASE_DURATION = 1.5;

// Three-tier Podium Stage Geometry (shared between Rapier3D physics & Three.js visuals)
export const PODIUM_STAGE_HALF_X = 6.2;
export const PODIUM_STAGE_HALF_Z = 4.2;
export const PODIUM_STAGE_THICKNESS = 1.6;

export interface PodiumBlockSpec {
  rank: 1 | 2 | 3;
  x: number;
  z: number;
  halfX: number;
  halfZ: number;
  height: number;
  color: string;
  label: string;
}

export const PODIUM_BLOCKS: PodiumBlockSpec[] = [
  { rank: 1, x: 0, z: -0.45, halfX: 0.98, halfZ: 0.98, height: 1.55, color: '#FFD147', label: '1' },
  { rank: 2, x: -2.06, z: -0.3, halfX: 0.9, halfZ: 0.9, height: 1.05, color: '#D7E2EC', label: '2' },
  { rank: 3, x: 2.06, z: -0.3, halfX: 0.9, halfZ: 0.9, height: 0.72, color: '#E89B6C', label: '3' },
];
