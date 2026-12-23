import {
  ALL_MUTATOR_IDS,
  BRAWL_BALL_GOAL_RESET_PAUSE,
  BRAWL_BALL_GOAL_SLOWMO_DURATION,
  BRAWL_BALL_RESPAWN_DELAY,
  BRAWL_BALL_SPAWN_IMMUNITY,
  BRAWL_BALL_TIME_LIMIT,
  DEFAULT_BRAWL_BALL_GOALS,
  DEFAULT_CROWNS_TO_WIN,
  DEFAULT_TROPHY_TARGET_SCORE,
  FINAL_BLOW_SLOWMO_DURATION,
  FINAL_BLOW_TIME_SCALE,
  MAX_CROWNS_TO_WIN,
  MAX_ROOM_PLAYERS,
  MIN_CROWNS_TO_WIN,
  MIN_ROOM_PLAYERS,
  OVERTIME_REMAINING_THRESHOLD,
  PODIUM_BLOCKS,
  PODIUM_BRAWL_DURATION,
  RECONNECT_GRACE_SECONDS,
  RESPAWN_DELAY,
  ROUND_END_DURATION,
  ROUND_FIGHT_TIME_LIMIT,
  ROUND_INTRO_DURATION,
  SPECTATOR_GOLDEN_STREAK,
  SPECTATOR_THROW_COOLDOWN,
  TEAM_META,
  TROPHY_FRENZY_REMAINING_THRESHOLD,
  TROPHY_HEIST_TIME_LIMIT,
  TROPHY_RESPAWN_DELAY,
  TROPHY_SPAWN_IMMUNITY,
  type ActiveMutatorId,
} from '../shared/constants.js';
import {
  DEFAULT_CORGI_LOADOUT,
  SPECIES_LIST,
  createRandomLoadout,
  sanitizeLoadout,
  sanitizeSpecies,
  type CosmeticLoadout,
  type SpeciesId,
} from '../shared/cosmetics.js';
import type {
  BiscuitReward,
  GameMode,
  MapId,
  MapSelection,
  MatchAward,
  MatchPhase,
  MutatorId,
  RoomMemberInfo,
  RoomStateSnapshot,
  SlowMoSnapshot,
  SpectatorItemKind,
  TeamScoreInfo,
  Vec3,
} from '../shared/protocol.js';
import type { BotController } from './BotController.js';
import type { PhysicsStatEvent, PhysicsWorld } from './PhysicsWorld.js';

interface MemberStats {
  damageTaken: number;
  koTaken: number;
  koDealt: number;
  ringoutsDealt: number;
  friendlyHits: number;
  friendlyDamage: number;
  whiffCount: number;
  selfRingouts: number;
  bananaSlips: number;
  spectatorHits: number;
  throwsDealt: number;
  climbs: number;
  trophyPoints: number;
  trophiesDelivered: number;
  carrierInterrupts: number;
  goalsScored: number;
  ownGoals: number;
  superShots: number;
  ballSaves: number;
  overloadBlasts: number;
}

interface MemberRecord {
  id: string;
  name: string;
  isBot: boolean;
  ready: boolean;
  species: SpeciesId;
  loadout: CosmeticLoadout;
  accentColor: string;
  teamId: number | null;
  crowns: number;
  isSpectatorOnly: boolean;
  sessionToken: string | null;
  disconnected: boolean;
  reconnectTimer: number;
  spectatorCooldown: number;
  spectatorHitStreak: number;
  spectatorGoldenReady: boolean;
  botThrowDelay: number;
  eliminatedAtTick: number | null;
  stats: MemberStats;
}

const ACCENT_PALETTE = [
  '#FF6B6B',
  '#4ECDC4',
  '#FFD166',
  '#8E7DBE',
  '#FF9F1C',
  '#2EC4B6',
  '#E71D36',
  '#5BC0EB',
];

const BOT_NAMES = [
  '摸鱼阿呆',
  '卷王二哈',
  '带薪大橘',
  '茶水间鸭王',
  '淡定卡皮',
  '暴躁垂耳',
  '熬夜熊猫',
  '憨憨鳄霸',
  '干脆面大盗',
  '短手暴龙',
  'PPT战神',
  '带薪艇长',
];

const SPECIES_POOL: SpeciesId[] = [...SPECIES_LIST];

function emptyStats(): MemberStats {
  return {
    damageTaken: 0,
    koTaken: 0,
    koDealt: 0,
    ringoutsDealt: 0,
    friendlyHits: 0,
    friendlyDamage: 0,
    whiffCount: 0,
    selfRingouts: 0,
    bananaSlips: 0,
    spectatorHits: 0,
    throwsDealt: 0,
    climbs: 0,
    trophyPoints: 0,
    trophiesDelivered: 0,
    carrierInterrupts: 0,
    goalsScored: 0,
    ownGoals: 0,
    superShots: 0,
    ballSaves: 0,
    overloadBlasts: 0,
  };
}

export class RoomManager {
  private members = new Map<string, MemberRecord>();
  private teamCrowns = new Map<number, number>();
  private hostId: string | null = null;
  private mode: GameMode = 'ffa';
  private mapSelection: MapSelection = 'broken_ice';
  private mapId: MapId = 'broken_ice';
  private randomMapBag: MapId[] = [];
  private lastRandomMap: MapId | null = null;
  private crownsToWin = DEFAULT_CROWNS_TO_WIN;
  private survivalCrownsToWin = DEFAULT_CROWNS_TO_WIN;
  private trophyTargetScore = DEFAULT_TROPHY_TARGET_SCORE;
  private brawlBallTargetGoals = DEFAULT_BRAWL_BALL_GOALS;
  private goalResetTimer = 0;
  private goalBannerText: string | null = null;
  private chaosEnabled = false;
  private activeMutator: MutatorId = 'none';
  private mutatorBag: ActiveMutatorId[] = [];
  private lastMutator: ActiveMutatorId | null = null;
  private phase: MatchPhase = 'lobby';
  private roundNumber = 0;
  private phaseTimer = 0;
  private slowMoTimer = 0;
  private slowMoFocus: { x: number; y: number; z: number; id?: string } | null = null;
  private pendingSlowMoResolve: (() => void) | null = null;
  private lastCountdownInt = 0;
  private overtimeTriggered = false;
  private goldenOvertime = false;
  private roundWinnerText: string | null = null;
  private championText: string | null = null;
  private podiumOrder: string[] = [];
  private awards: MatchAward[] = [];
  private rewards: BiscuitReward[] = [];
  private nextPlayerSeq = 1;
  private nextBotSeq = 1;
  private dirtyState = false;

  public onRoomStateChanged?: (state: RoomStateSnapshot) => void;

  constructor(
    private physics: PhysicsWorld,
    private bots: BotController,
    private lanUrls: string[]
  ) {
    this.physics.onStatEvent = (evt) => this.handleStatEvent(evt);
    this.physics.autoRespawn = true;
    this.physics.inputLocked = false;
    this.physics.frozen = false;

    // Seed 2 lively AI bots by default so solo host can jump right in or adjust freely!
    this.spawnBotInternal();
    this.spawnBotInternal();
  }

  getPhase(): MatchPhase {
    return this.phase;
  }

  getPhaseTimer(): number {
    return this.phaseTimer;
  }

  getMapId(): MapId {
    return this.mapId;
  }

  getActiveMutator(): MutatorId {
    return this.activeMutator;
  }

  getMode(): GameMode {
    return this.mode;
  }

  isGoldenOvertime(): boolean {
    return this.goldenOvertime;
  }

  isTrophyHeistMode(): boolean {
    return this.mode === 'trophy_heist';
  }

  isBrawlBallMode(): boolean {
    return this.mode === 'brawl_ball';
  }

  getGoalBannerText(): string | undefined {
    return this.goalBannerText ?? undefined;
  }

  getPhysicsTimeScale(): number {
    return this.slowMoTimer > 0 ? FINAL_BLOW_TIME_SCALE : 1.0;
  }

  getSlowMoSnapshot(): SlowMoSnapshot | undefined {
    if (this.slowMoTimer <= 0 || !this.slowMoFocus) return undefined;
    return {
      active: true,
      scale: FINAL_BLOW_TIME_SCALE,
      focusX: Math.round(this.slowMoFocus.x * 100) / 100,
      focusY: Math.round(this.slowMoFocus.y * 100) / 100,
      focusZ: Math.round(this.slowMoFocus.z * 100) / 100,
      focusId: this.slowMoFocus.id,
      remaining: Math.round(this.slowMoTimer * 100) / 100,
    };
  }

  private getFighterMembers(): MemberRecord[] {
    return Array.from(this.members.values()).filter((m) => !m.isSpectatorOnly);
  }

  private getFighterCount(): number {
    let count = 0;
    for (const m of this.members.values()) {
      if (!m.isSpectatorOnly) count++;
    }
    return count;
  }

  private clearSlowMo(): void {
    this.slowMoTimer = 0;
    this.slowMoFocus = null;
    this.pendingSlowMoResolve = null;
    this.goalResetTimer = 0;
    this.goalBannerText = null;
  }

  private startFinalBlowSlowMo(
    focusPos: Vec3,
    focusId: string | undefined,
    onComplete: () => void,
    duration = FINAL_BLOW_SLOWMO_DURATION,
    emitFinalBlowEvent = true
  ): void {
    if (this.slowMoTimer > 0) return;
    this.slowMoTimer = duration;
    this.slowMoFocus = { x: focusPos.x, y: focusPos.y, z: focusPos.z, id: focusId };
    this.pendingSlowMoResolve = onComplete;
    if (emitFinalBlowEvent) {
      this.physics.emitCustomEvent('final_blow', focusPos, 1.55, {
        attackerId: focusId,
        label: '🎬 决胜一击!',
      });
    }
  }

  private drawNextRandomDynamicMap(): MapId {
    const pool: MapId[] = ['broken_ice', 'office_desk', 'black_hole', 'submarine'];
    if (this.randomMapBag.length === 0) {
      this.randomMapBag = [...pool];
      for (let i = this.randomMapBag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.randomMapBag[i], this.randomMapBag[j]] = [this.randomMapBag[j], this.randomMapBag[i]];
      }
      // Guarantee no back-to-back repeat across bag refills!
      if (this.lastRandomMap && this.randomMapBag[this.randomMapBag.length - 1] === this.lastRandomMap) {
        const swapIdx = 0;
        const lastIdx = this.randomMapBag.length - 1;
        [this.randomMapBag[swapIdx], this.randomMapBag[lastIdx]] = [
          this.randomMapBag[lastIdx],
          this.randomMapBag[swapIdx],
        ];
      }
    }
    const next = this.randomMapBag.pop()!;
    this.lastRandomMap = next;
    return next;
  }

  private drawNextMutator(): ActiveMutatorId {
    if (this.mutatorBag.length === 0) {
      this.mutatorBag = [...ALL_MUTATOR_IDS];
      for (let i = this.mutatorBag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.mutatorBag[i], this.mutatorBag[j]] = [this.mutatorBag[j], this.mutatorBag[i]];
      }
      if (this.lastMutator && this.mutatorBag[this.mutatorBag.length - 1] === this.lastMutator) {
        const lastIdx = this.mutatorBag.length - 1;
        [this.mutatorBag[0], this.mutatorBag[lastIdx]] = [this.mutatorBag[lastIdx], this.mutatorBag[0]];
      }
    }
    const next = this.mutatorBag.pop()!;
    this.lastMutator = next;
    return next;
  }

  getSpectatorCooldownMap(): Record<string, number> {
    const out: Record<string, number> = {};
    for (const m of this.members.values()) {
      if (m.spectatorCooldown > 0.01) {
        out[m.id] = Math.round(m.spectatorCooldown * 100) / 100;
      }
    }
    return out;
  }

  getSpectatorStatusMap(): Record<string, { hits: number; goldenReady: boolean }> {
    const out: Record<string, { hits: number; goldenReady: boolean }> = {};
    for (const m of this.members.values()) {
      const ch = this.physics.getCharacter(m.id);
      if ((ch && ch.action === 'dead') || m.spectatorHitStreak > 0 || m.spectatorGoldenReady) {
        out[m.id] = {
          hits: m.spectatorHitStreak,
          goldenReady: m.spectatorGoldenReady,
        };
      }
    }
    return out;
  }

  getTeamCountForMode(mode: GameMode): number {
    if (mode === 'ffa') return 0;
    if (mode === 'team_2v2v2') return 3;
    return 2; // team_2v2, team_4v4, and trophy_heist (Red vs Blue)
  }

  private getCircleSpawn(index: number, total: number, radius = 4.2): Vec3 {
    const count = Math.max(1, total);
    const angle = (index / count) * Math.PI * 2;
    return {
      x: Math.sin(angle) * radius,
      y: 1.8,
      z: Math.cos(angle) * radius,
    };
  }

  private assignBalancedTeamId(): number | null {
    const teamCount = this.getTeamCountForMode(this.mode);
    if (teamCount === 0) return null;
    const counts = new Array<number>(teamCount).fill(0);
    for (const m of this.members.values()) {
      if (m.isSpectatorOnly) continue;
      if (m.teamId !== null && m.teamId >= 0 && m.teamId < teamCount) {
        counts[m.teamId]++;
      }
    }
    let bestTeam = 0;
    for (let t = 1; t < teamCount; t++) {
      if (counts[t] < counts[bestTeam]) bestTeam = t;
    }
    return bestTeam;
  }

  private rebalanceTeamsForCurrentMode(): void {
    const teamCount = this.getTeamCountForMode(this.mode);
    let idx = 0;
    for (const m of this.members.values()) {
      if (m.isSpectatorOnly) {
        m.teamId = null;
        continue;
      }
      m.teamId = teamCount === 0 ? null : idx % teamCount;
      idx++;
      const ch = this.physics.getCharacter(m.id);
      if (ch) ch.teamId = m.teamId;
    }
  }

  private findNextConnectedHuman(excludeId?: string): MemberRecord | undefined {
    return Array.from(this.members.values()).find(
      (m) => !m.isBot && !m.disconnected && m.id !== excludeId
    );
  }

  connectHumanPlayer(sessionToken?: string | null): { playerId: string; reconnected: boolean } {
    const cleanToken = sessionToken?.trim() || null;

    // 1. Check for seamless 45-second reconnect matching sessionToken!
    if (cleanToken) {
      for (const rec of this.members.values()) {
        if (!rec.isBot && rec.sessionToken === cleanToken) {
          rec.disconnected = false;
          rec.reconnectTimer = 0;
          if (!this.hostId) {
            this.hostId = rec.id;
            rec.ready = true;
          }
          this.notifyRoomState();
          return { playerId: rec.id, reconnected: true };
        }
      }
    }

    // 2. Determine whether this new colleague enters as Fighter or ☕ Pure Spectator Seat!
    let isSpectatorOnly = false;
    if (this.getFighterCount() >= MAX_ROOM_PLAYERS) {
      // In lobby, evict 1 AI bot if possible so the real colleague gets to fight!
      const botToEvict =
        this.phase === 'lobby'
          ? Array.from(this.members.values()).find((m) => m.isBot && !m.isSpectatorOnly)
          : undefined;
      if (botToEvict) {
        this.removeMemberInternal(botToEvict.id);
      } else {
        // 8 active fighters already full -> 9th+ colleague joins ☕ Spectator Bench automatically!
        isSpectatorOnly = true;
      }
    }

    const seq = this.nextPlayerSeq++;
    const id = `player_${seq}`;
    const accentColor = ACCENT_PALETTE[(seq - 1) % ACCENT_PALETTE.length];
    const teamId = isSpectatorOnly ? null : this.assignBalancedTeamId();
    const fighterCount = this.getFighterCount();
    const spawnPos = this.getCircleSpawn(fighterCount, Math.max(2, fighterCount + 1), 4.8);

    const record: MemberRecord = {
      id,
      name: `工位猛兽 #${seq}`,
      isBot: false,
      ready: isSpectatorOnly,
      species: 'corgi',
      loadout: { ...DEFAULT_CORGI_LOADOUT },
      accentColor,
      teamId,
      crowns: 0,
      isSpectatorOnly,
      sessionToken: cleanToken,
      disconnected: false,
      reconnectTimer: 0,
      spectatorCooldown: 0,
      spectatorHitStreak: 0,
      spectatorGoldenReady: false,
      botThrowDelay: 0,
      eliminatedAtTick: null,
      stats: emptyStats(),
    };
    this.members.set(id, record);

    const currentHost = this.hostId ? this.members.get(this.hostId) : undefined;
    if (!this.hostId || (this.phase === 'lobby' && currentHost?.disconnected)) {
      this.hostId = id;
      record.ready = true;
    }

    if (!isSpectatorOnly) {
      this.physics.addCharacter({
        id,
        name: record.name,
        isBot: false,
        species: record.species,
        loadout: record.loadout,
        accentColor,
        teamId,
        spawnPos,
      });

      // If joining mid-round during fighting as a fighter, enter as eliminated spectator until next round!
      if (this.phase === 'fighting') {
        this.physics.markCharacterDeadSpectator(id);
        record.eliminatedAtTick = this.physics.getTick();
      }
    }

    this.notifyRoomState();
    return { playerId: id, reconnected: false };
  }

  handleHumanDisconnect(id: string): void {
    const rec = this.members.get(id);
    if (!rec || rec.isBot) return;

    rec.disconnected = true;
    rec.reconnectTimer = RECONNECT_GRACE_SECONDS;
    this.physics.clearInput(id);

    // Smoothly hand over host in lobby if host disconnects so the room never stalls!
    if (this.hostId === id && this.phase === 'lobby') {
      const nextHuman = this.findNextConnectedHuman(id);
      if (nextHuman) {
        this.hostId = nextHuman.id;
        nextHuman.ready = true;
      }
    }

    this.notifyRoomState();
  }

  private sweepDisconnectedPlayers(dt: number): void {
    let changed = false;
    for (const rec of Array.from(this.members.values())) {
      if (rec.isBot || !rec.disconnected) continue;
      rec.reconnectTimer -= dt;
      if (rec.reconnectTimer <= 0) {
        const wasHost = this.hostId === rec.id;
        this.removeMemberInternal(rec.id);
        if (wasHost) {
          const nextHuman =
            this.findNextConnectedHuman() ??
            Array.from(this.members.values()).find((m) => !m.isBot);
          this.hostId = nextHuman ? nextHuman.id : null;
          if (nextHuman) nextHuman.ready = true;
        }
        changed = true;
      }
    }
    if (changed) {
      this.notifyRoomState();
    }
  }

  setPlayerSpectating(playerId: string, spectating: boolean): void {
    if (this.phase !== 'lobby') return;
    const rec = this.members.get(playerId);
    if (!rec || rec.isBot) return;
    if (rec.isSpectatorOnly === spectating) return;

    if (spectating) {
      rec.isSpectatorOnly = true;
      rec.teamId = null;
      rec.ready = true;
      this.physics.removeCharacter(playerId);
    } else {
      // Switching back to fighter seat requires fighter count < MAX_ROOM_PLAYERS (8)
      if (this.getFighterCount() >= MAX_ROOM_PLAYERS) return;
      rec.isSpectatorOnly = false;
      rec.teamId = this.assignBalancedTeamId();
      rec.ready = playerId === this.hostId;
      const fighters = this.getFighterCount();
      const spawnPos = this.getCircleSpawn(Math.max(0, fighters - 1), Math.max(2, fighters), 4.8);
      this.physics.addCharacter({
        id: rec.id,
        name: rec.name,
        isBot: false,
        species: rec.species,
        loadout: rec.loadout,
        accentColor: rec.accentColor,
        teamId: rec.teamId,
        spawnPos,
      });
    }

    this.notifyRoomState();
  }

  private spawnBotInternal(): string | null {
    if (this.getFighterCount() >= MAX_ROOM_PLAYERS) return null;
    const seq = this.nextBotSeq++;
    const id = `bot_${seq}`;
    const name = `${BOT_NAMES[(seq - 1) % BOT_NAMES.length]}${seq > BOT_NAMES.length ? seq : ''}`;
    const accentColor = ACCENT_PALETTE[(seq + 2) % ACCENT_PALETTE.length];
    const species = SPECIES_LIST[(seq - 1) % SPECIES_LIST.length];
    const botLoadout = createRandomLoadout();
    // Keep ~50% of bots in native plush so species colors shine, while actively wearing new outfits & gear!
    if (Math.random() < 0.5) {
      botLoadout.BodyMaterial = 'plush_default';
    }
    const teamId = this.assignBalancedTeamId();
    const fighterCount = this.getFighterCount();
    const spawnPos = this.getCircleSpawn(fighterCount, Math.max(2, fighterCount + 1), 5.0);

    const record: MemberRecord = {
      id,
      name,
      isBot: true,
      ready: true,
      species,
      loadout: botLoadout,
      accentColor,
      teamId,
      crowns: 0,
      isSpectatorOnly: false,
      sessionToken: null,
      disconnected: false,
      reconnectTimer: 0,
      spectatorCooldown: 0,
      spectatorHitStreak: 0,
      spectatorGoldenReady: false,
      botThrowDelay: 3.5 + Math.random() * 3.5,
      eliminatedAtTick: null,
      stats: emptyStats(),
    };
    this.members.set(id, record);

    this.physics.addCharacter({
      id,
      name,
      isBot: true,
      species,
      loadout: botLoadout,
      accentColor,
      teamId,
      spawnPos,
    });
    this.bots.registerBot(id);
    return id;
  }

  private removeMemberInternal(id: string): void {
    const rec = this.members.get(id);
    if (!rec) return;
    if (rec.isBot) {
      this.bots.unregisterBot(id);
    }
    this.physics.removeCharacter(id);
    this.members.delete(id);
  }

  updatePlayerProfile(
    id: string,
    name?: string,
    species?: SpeciesId,
    loadout?: Partial<CosmeticLoadout>,
    sessionToken?: string
  ): void {
    const rec = this.members.get(id);
    if (!rec) return;
    if (typeof sessionToken === 'string' && sessionToken.trim() && !rec.sessionToken) {
      rec.sessionToken = sessionToken.trim().slice(0, 80);
    }
    if (typeof name === 'string' && name.trim()) {
      rec.name = name.trim().slice(0, 16);
      const ch = this.physics.getCharacter(id);
      if (ch) ch.name = rec.name;
    }
    if (species && SPECIES_POOL.includes(species)) {
      rec.species = sanitizeSpecies(species);
      const ch = this.physics.getCharacter(id);
      if (ch) ch.species = rec.species;
    }
    if (loadout) {
      rec.loadout = sanitizeLoadout(loadout);
      const ch = this.physics.getCharacter(id);
      if (ch) ch.loadout = rec.loadout;
    }
    this.notifyRoomState();
  }

  setPlayerReady(id: string, ready: boolean): void {
    const rec = this.members.get(id);
    if (!rec || rec.isBot) return;
    rec.ready = id === this.hostId || rec.isSpectatorOnly ? true : Boolean(ready);
    this.notifyRoomState();
  }

  setMemberTeam(requesterId: string, teamId: number, targetId?: string): void {
    if (this.phase !== 'lobby') return;
    const teamCount = this.getTeamCountForMode(this.mode);
    if (teamCount === 0) return;

    const resolvedTarget = targetId ?? requesterId;
    if (resolvedTarget !== requesterId && requesterId !== this.hostId) return;

    const rec = this.members.get(resolvedTarget);
    if (!rec || rec.isSpectatorOnly) return;
    const safeTeam = ((teamId % teamCount) + teamCount) % teamCount;
    rec.teamId = safeTeam;
    const ch = this.physics.getCharacter(resolvedTarget);
    if (ch) ch.teamId = safeTeam;
    this.notifyRoomState();
  }

  updateConfig(
    requesterId: string,
    patch: {
      mode?: GameMode;
      mapId?: MapId;
      mapSelection?: MapSelection;
      crownsToWin?: number;
      chaosEnabled?: boolean;
    }
  ): void {
    if (requesterId !== this.hostId || this.phase !== 'lobby') return;

    if (
      patch.mode &&
      ['ffa', 'team_2v2', 'team_2v2v2', 'team_4v4', 'trophy_heist', 'brawl_ball'].includes(
        patch.mode
      )
    ) {
      if (patch.mode !== this.mode) {
        if (this.mode === 'trophy_heist') this.trophyTargetScore = this.crownsToWin;
        else if (this.mode === 'brawl_ball') this.brawlBallTargetGoals = this.crownsToWin;
        else this.survivalCrownsToWin = this.crownsToWin;

        if (patch.mode === 'trophy_heist') this.crownsToWin = this.trophyTargetScore;
        else if (patch.mode === 'brawl_ball') this.crownsToWin = this.brawlBallTargetGoals;
        else this.crownsToWin = this.survivalCrownsToWin;

        this.mode = patch.mode;
        this.rebalanceTeamsForCurrentMode();
        if (this.mode === 'brawl_ball') {
          this.physics.setTrophyHeistMode(false);
          this.physics.setBrawlBallMode(false);
          this.physics.setStageMode('stadium');
        } else if (this.physics.getStageMode() === 'stadium') {
          this.physics.setBrawlBallMode(false);
          this.physics.setStageMode('arena', this.mapId);
        }
      }
    }

    const nextSelection: MapSelection | undefined = patch.mapSelection ?? patch.mapId;
    if (
      nextSelection &&
      ['cliffside', 'broken_ice', 'office_desk', 'black_hole', 'submarine', 'random'].includes(
        nextSelection
      )
    ) {
      this.mapSelection = nextSelection;
      const targetMap: MapId =
        nextSelection === 'random' ? this.drawNextRandomDynamicMap() : nextSelection;
      if (targetMap !== this.mapId) {
        this.mapId = targetMap;
        this.physics.hazardsActive = false;
        this.physics.setActiveMutator('none');
        this.physics.setTrophyHeistMode(false);
        this.physics.setStageMode('arena', this.mapId);
      }
    }
    if (typeof patch.crownsToWin === 'number' && Number.isFinite(patch.crownsToWin)) {
      if (this.mode === 'trophy_heist') {
        const allowed = [4, 6, 8, 10];
        const rounded = Math.round(patch.crownsToWin);
        const clamped = allowed.includes(rounded) ? rounded : Math.max(4, Math.min(10, rounded));
        this.crownsToWin = clamped;
        this.trophyTargetScore = clamped;
      } else {
        const clamped = Math.max(
          MIN_CROWNS_TO_WIN,
          Math.min(MAX_CROWNS_TO_WIN, Math.round(patch.crownsToWin))
        );
        this.crownsToWin = clamped;
        if (this.mode === 'brawl_ball') {
          this.brawlBallTargetGoals = clamped;
        } else {
          this.survivalCrownsToWin = clamped;
        }
      }
    }
    if (typeof patch.chaosEnabled === 'boolean') {
      this.chaosEnabled = patch.chaosEnabled;
      if (!this.chaosEnabled) {
        this.activeMutator = 'none';
        this.physics.setActiveMutator('none');
      }
    }
    this.notifyRoomState();
  }

  addBot(requesterId: string): void {
    if (requesterId !== this.hostId || this.phase !== 'lobby') return;
    const id = this.spawnBotInternal();
    if (id) {
      this.notifyRoomState();
    }
  }

  removeBot(requesterId: string, botId?: string): void {
    if (requesterId !== this.hostId || this.phase !== 'lobby') return;
    let targetId = botId;
    if (!targetId) {
      const botsList = Array.from(this.members.values()).filter((m) => m.isBot);
      targetId = botsList[botsList.length - 1]?.id;
    }
    if (!targetId) return;
    const rec = this.members.get(targetId);
    if (!rec || !rec.isBot) return;
    this.removeMemberInternal(targetId);
    this.notifyRoomState();
  }

  startMatch(requesterId: string): void {
    if (requesterId !== this.hostId) return;
    if (this.phase !== 'lobby' && this.phase !== 'podium_photo') return;
    const fighters = this.getFighterMembers();
    if (fighters.length < MIN_ROOM_PLAYERS) return;

    this.clearSlowMo();

    // Ensure at least 2 distinct teams have members when starting a team mode
    const teamCount = this.getTeamCountForMode(this.mode);
    if (teamCount > 0) {
      const activeTeams = new Set<number>();
      for (const m of fighters) {
        if (m.teamId !== null) activeTeams.add(m.teamId);
      }
      if (activeTeams.size < 2) {
        this.rebalanceTeamsForCurrentMode();
      }
    }

    // Reset full match scores & stats
    this.teamCrowns.clear();
    for (let t = 0; t < teamCount; t++) {
      this.teamCrowns.set(t, 0);
    }
    for (const m of this.members.values()) {
      m.crowns = 0;
      m.spectatorCooldown = 0;
      m.spectatorHitStreak = 0;
      m.spectatorGoldenReady = false;
      m.eliminatedAtTick = null;
      m.stats = emptyStats();
    }
    this.roundNumber = 1;
    this.roundWinnerText = null;
    this.championText = null;
    this.podiumOrder = [];
    this.awards = [];
    this.rewards = [];

    this.beginRound();
  }

  playAgain(requesterId: string): void {
    if (requesterId !== this.hostId) return;
    this.startMatch(requesterId);
  }

  returnToLobby(requesterId: string): void {
    if (requesterId !== this.hostId) return;
    this.clearSlowMo();
    this.phase = 'lobby';
    this.phaseTimer = 0;
    this.roundWinnerText = null;
    this.championText = null;
    this.awards = [];
    this.rewards = [];
    this.physics.frozen = false;
    this.physics.inputLocked = false;
    this.physics.autoRespawn = true;
    this.physics.respawnDelay = RESPAWN_DELAY;
    this.physics.respawnImmunity = 0;
    this.physics.hazardsActive = false;
    this.physics.overtimeActive = false;
    this.physics.goldenOvertime = false;
    this.overtimeTriggered = false;
    this.goldenOvertime = false;
    this.activeMutator = 'none';
    this.physics.setActiveMutator('none');
    this.physics.setTrophyHeistMode(false);
    this.physics.setBrawlBallMode(false);
    this.physics.setStageMode(this.mode === 'brawl_ball' ? 'stadium' : 'arena', this.mapId);

    const fighters = this.getFighterMembers();
    for (const m of this.members.values()) {
      m.spectatorCooldown = 0;
      m.spectatorHitStreak = 0;
      m.spectatorGoldenReady = false;
      m.eliminatedAtTick = null;
      if (!m.isBot) m.ready = m.id === this.hostId || m.isSpectatorOnly;
    }
    fighters.forEach((m, idx) => {
      const pos = this.getCircleSpawn(idx, fighters.length, 5.0);
      this.physics.respawnCharacter(m.id, pos);
    });
    this.notifyRoomState();
  }

  handleSpectatorThrow(
    playerId: string,
    item: SpectatorItemKind,
    targetX: number,
    targetZ: number
  ): void {
    if (
      this.phase !== 'fighting' ||
      this.mode === 'trophy_heist' ||
      this.mode === 'brawl_ball' ||
      this.slowMoTimer > 0
    ) {
      return;
    }
    const rec = this.members.get(playerId);
    if (!rec || rec.isSpectatorOnly) return; // Pure ☕ Spectator Bench watches fairly without throwing!
    const ch = this.physics.getCharacter(playerId);
    if (!ch || ch.action !== 'dead') return;
    if (rec.spectatorCooldown > 0.05) return;
    if (item !== 'banana' && item !== 'bomb' && item !== 'salted_fish') return;

    rec.spectatorCooldown = SPECTATOR_THROW_COOLDOWN;
    const isGolden = rec.spectatorGoldenReady;
    if (isGolden) {
      rec.spectatorGoldenReady = false;
    }
    this.physics.spawnSpectatorThrowable(
      playerId,
      isGolden ? 'bomb' : item,
      targetX,
      targetZ,
      isGolden
    );
  }

  private beginRound(): void {
    this.clearSlowMo();
    // Rotate non-repeatingly across 《浮冰派对》《狂暴办公桌》《黑洞实验室》 when mapSelection === 'random'!
    if (this.mapSelection === 'random') {
      this.mapId = this.drawNextRandomDynamicMap();
    } else {
      this.mapId = this.mapSelection;
    }

    // Draw non-repeating Chaos Round Mutator (or strictly reset to 'none' if disabled!)
    this.activeMutator = this.chaosEnabled ? this.drawNextMutator() : 'none';

    this.phase = 'round_intro';
    this.phaseTimer = ROUND_INTRO_DURATION;
    this.lastCountdownInt = 4;
    this.overtimeTriggered = false;
    this.goldenOvertime = false;
    this.roundWinnerText = null;

    const isTrophy = this.mode === 'trophy_heist';
    const isBrawlBall = this.mode === 'brawl_ball';
    this.physics.frozen = false;
    this.physics.autoRespawn = isTrophy || isBrawlBall;
    this.physics.respawnDelay = isBrawlBall
      ? BRAWL_BALL_RESPAWN_DELAY
      : isTrophy
        ? TROPHY_RESPAWN_DELAY
        : RESPAWN_DELAY;
    this.physics.respawnImmunity = isBrawlBall
      ? BRAWL_BALL_SPAWN_IMMUNITY
      : isTrophy
        ? TROPHY_SPAWN_IMMUNITY
        : 0;
    this.physics.inputLocked = true;
    this.physics.hazardsActive = false;
    this.physics.overtimeActive = false;
    this.physics.goldenOvertime = false;
    this.physics.setActiveMutator(this.activeMutator);
    if (isTrophy) {
      this.physics.setBrawlBallMode(false);
      this.physics.setTrophyHeistMode(true, (teamId, points, scorerIds, kind) =>
        this.handleTrophyScored(teamId, points, scorerIds, kind)
      );
      this.physics.setStageMode('arena', this.mapId);
    } else if (isBrawlBall) {
      this.physics.setTrophyHeistMode(false);
      this.physics.setBrawlBallMode(true, (scoringTeamId, scorerId, isOwnGoal, goalPos) =>
        this.handleBrawlGoalScored(scoringTeamId, scorerId, isOwnGoal, goalPos)
      );
      this.physics.setStageMode('stadium');
    } else {
      this.physics.setTrophyHeistMode(false);
      this.physics.setBrawlBallMode(false);
      this.physics.setStageMode('arena', this.mapId);
    }

    const list = this.getFighterMembers();
    if (isBrawlBall) {
      this.positionBrawlBallKickoff();
    } else if (isTrophy) {
      const redMembers = list.filter((m) => m.teamId === 0);
      const blueMembers = list.filter((m) => m.teamId !== 0);
      redMembers.forEach((m, idx) => {
        m.spectatorCooldown = 0;
        m.eliminatedAtTick = null;
        const pos = this.physics.getTeamBaseSpawnPos(0, idx, redMembers.length);
        this.physics.respawnCharacter(m.id, pos, Math.PI * 0.5);
      });
      blueMembers.forEach((m, idx) => {
        m.spectatorCooldown = 0;
        m.eliminatedAtTick = null;
        const pos = this.physics.getTeamBaseSpawnPos(1, idx, blueMembers.length);
        this.physics.respawnCharacter(m.id, pos, -Math.PI * 0.5);
      });
    } else {
      const spawnRadius = list.length >= 6 ? 6.5 : 5.4;
      list.forEach((m, idx) => {
        m.spectatorCooldown = 0;
        m.spectatorHitStreak = 0;
        m.spectatorGoldenReady = false;
        m.botThrowDelay = 3.0 + Math.random() * 3.0;
        m.eliminatedAtTick = null;
        let pos: Vec3;
        if (this.mapId === 'submarine') {
          // Spread neatly along submarine fore/aft deck (avoiding spawning embedded inside the central conning tower!)
          const sideX = idx % 2 === 0 ? -1 : 1;
          const rank = Math.floor(idx / 2);
          const xPos = sideX * (6.2 + (rank % 2) * 2.2);
          const zPos = ((rank % 3) - 1) * 2.3;
          pos = { x: xPos, y: 2.1, z: zPos };
        } else {
          pos = this.getCircleSpawn(idx, list.length, spawnRadius);
        }
        const facingCenter = Math.atan2(-pos.x, -pos.z);
        this.physics.respawnCharacter(m.id, pos, facingCenter);
      });
    }

    this.notifyRoomState();
  }

  update(dt: number): void {
    // Always tick 45-second reconnect grace timers in EVERY phase (including lobby & podium_photo)!
    this.sweepDisconnectedPlayers(dt);

    if (this.phase === 'lobby' || this.phase === 'podium_photo') {
      return;
    }

    // Dramatic 0.85s Final Blow Slow-Mo countdown runs in real time while physics steps at 0.25x!
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
      if (this.slowMoFocus?.id) {
        const focusChar = this.physics.getCharacter(this.slowMoFocus.id);
        if (focusChar && focusChar.action !== 'dead') {
          const fp = focusChar.body.translation();
          this.slowMoFocus.x = fp.x;
          this.slowMoFocus.y = fp.y;
          this.slowMoFocus.z = fp.z;
        }
      }
      if (this.slowMoTimer <= 0) {
        const resolve = this.pendingSlowMoResolve;
        this.clearSlowMo();
        resolve?.();
      }
      return;
    }

    if (this.phase === 'round_intro') {
      this.phaseTimer = Math.max(0, this.phaseTimer - dt);
      const ceilSec = Math.ceil(this.phaseTimer);
      if (ceilSec >= 1 && ceilSec <= 3 && ceilSec < this.lastCountdownInt) {
        this.lastCountdownInt = ceilSec;
        this.physics.emitCustomEvent('countdown', { x: 0, y: 2.2, z: 0 }, 0.6, {
          label: `${ceilSec}`,
        });
      }
      if (this.phaseTimer <= 0) {
        this.phase = 'fighting';
        this.phaseTimer =
          this.mode === 'trophy_heist'
            ? TROPHY_HEIST_TIME_LIMIT
            : this.mode === 'brawl_ball'
              ? BRAWL_BALL_TIME_LIMIT
              : ROUND_FIGHT_TIME_LIMIT;
        this.physics.inputLocked = false;
        this.physics.hazardsActive = true;
        this.physics.emitCustomEvent('fight', { x: 0, y: 2.2, z: 0 }, 1.0, {
          label:
            this.mode === 'trophy_heist'
              ? '抢杯!'
              : this.mode === 'brawl_ball'
                ? '⚽ 开球!'
                : 'FIGHT!',
        });
        this.notifyRoomState();
      }
      return;
    }

    if (this.phase === 'fighting') {
      if (this.mode === 'brawl_ball') {
        if (this.goalResetTimer > 0) {
          this.goalResetTimer = Math.max(0, this.goalResetTimer - dt);
          if (this.goalResetTimer <= 0) {
            this.goalBannerText = null;
            this.positionBrawlBallKickoff();
            this.physics.resetShockBallForKickoff();
            this.physics.emitCustomEvent('fight', { x: 0, y: 2.2, z: 0 }, 0.9, {
              label: '⚽ 中圈开球!',
            });
          }
          return;
        }
        if (!this.goldenOvertime) {
          this.phaseTimer = Math.max(0, this.phaseTimer - dt);
          if (!this.overtimeTriggered && this.phaseTimer <= 30.0) {
            this.overtimeTriggered = true;
            this.physics.overtimeActive = true;
            this.physics.emitCustomEvent('overtime', { x: 0, y: 2.5, z: 0 }, 1.4, {
              label: '🔥 最后 30 秒冲刺！',
            });
          }
          if (this.phaseTimer <= 0) {
            const redScore = this.teamCrowns.get(0) ?? 0;
            const blueScore = this.teamCrowns.get(1) ?? 0;
            if (redScore !== blueScore) {
              const winTeam = redScore > blueScore ? 0 : 1;
              const meta = TEAM_META[winTeam];
              this.finishBrawlBallMatch(
                `⚽ 终场哨响！${meta.name} 以 ${Math.max(redScore, blueScore)}:${Math.min(redScore, blueScore)} 捧起电球总冠军！`
              );
            } else {
              this.goldenOvertime = true;
              this.physics.goldenOvertime = true;
              this.physics.overtimeActive = true;
              this.physics.emitCustomEvent('golden_overtime', { x: 0, y: 2.6, z: 0 }, 1.55, {
                label: '⚡ 黄金金球加时！谁先进下一球瞬间绝杀！',
              });
              this.notifyRoomState();
            }
          }
        }
        if (this.dirtyState) {
          this.dirtyState = false;
          this.notifyRoomState();
        }
        return;
      }

      if (this.mode === 'trophy_heist') {
        if (!this.goldenOvertime) {
          this.phaseTimer = Math.max(0, this.phaseTimer - dt);

          // Final 35s Overtime Frenzy: drop a 2nd Golden Trophy right in the center!
          if (!this.overtimeTriggered && this.phaseTimer <= TROPHY_FRENZY_REMAINING_THRESHOLD) {
            this.overtimeTriggered = true;
            this.physics.overtimeActive = true;
            this.physics.activateTrophyFrenzy();
            this.physics.emitCustomEvent('overtime', { x: 0, y: 2.5, z: 0 }, 1.45, {
              label: '🔥 加班狂暴冲刺！中央双金杯空降！',
            });
          }

          if (this.phaseTimer <= 0) {
            const redScore = this.teamCrowns.get(0) ?? 0;
            const blueScore = this.teamCrowns.get(1) ?? 0;
            if (redScore !== blueScore) {
              const winTeam = redScore > blueScore ? 0 : 1;
              const meta = TEAM_META[winTeam];
              this.finishTrophyHeistMatch(
                `🏆 时间到！${meta.name} 以 ${Math.max(redScore, blueScore)}:${Math.min(redScore, blueScore)} 夺得金杯总冠军！`
              );
            } else {
              // Seamless Golden Overtime Sudden Death!
              this.goldenOvertime = true;
              this.physics.goldenOvertime = true;
              this.physics.overtimeActive = true;
              this.physics.activateTrophyFrenzy();
              this.physics.emitCustomEvent('golden_overtime', { x: 0, y: 2.6, z: 0 }, 1.55, {
                label: '⚡ 黄金加时！先得任意分立刻绝杀！',
              });
              this.notifyRoomState();
            }
          }
        }
        if (this.dirtyState) {
          this.dirtyState = false;
          this.notifyRoomState();
        }
        return;
      }

      this.phaseTimer = Math.max(0, this.phaseTimer - dt);

      // 60s Overtime Frenzy (Sudden Death during the final 30s of the round!)
      if (!this.overtimeTriggered && this.phaseTimer <= OVERTIME_REMAINING_THRESHOLD) {
        this.overtimeTriggered = true;
        this.physics.overtimeActive = true;
        this.physics.emitCustomEvent('overtime', { x: 0, y: 2.5, z: 0 }, 1.45, {
          label: '🔥 加班狂暴时刻！',
        });
      }

      // Update spectator throw cooldowns & optional bot spectator revenge
      const aliveChars = this.physics.getAllCharacters().filter((c) => c.action !== 'dead');
      for (const m of this.members.values()) {
        if (m.spectatorCooldown > 0) {
          m.spectatorCooldown = Math.max(0, m.spectatorCooldown - dt);
        }
        const ch = this.physics.getCharacter(m.id);
        if (ch && ch.action === 'dead') {
          if (m.eliminatedAtTick === null) {
            m.eliminatedAtTick = this.physics.getTick();
            m.spectatorCooldown = 0; // Ready to throw right after being eliminated!
            this.dirtyState = true;
          }
          // Eliminated AI bots occasionally toss a cheeky banana/bomb/fish too!
          if (m.isBot && m.spectatorCooldown <= 0 && aliveChars.length >= 1) {
            m.botThrowDelay -= dt;
            if (m.botThrowDelay <= 0) {
              const victim = aliveChars[Math.floor(Math.random() * aliveChars.length)];
              const vp = victim.body.translation();
              const items: SpectatorItemKind[] = ['banana', 'bomb', 'salted_fish'];
              const chosen = items[Math.floor(Math.random() * items.length)];
              this.handleSpectatorThrow(
                m.id,
                chosen,
                vp.x + (Math.random() - 0.5) * 1.4,
                vp.z + (Math.random() - 0.5) * 1.4
              );
              m.botThrowDelay = 3.0 + Math.random() * 4.5;
            }
          }
        }
      }

      if (this.dirtyState) {
        this.dirtyState = false;
        this.notifyRoomState();
      }

      this.evaluateRoundEnd(dt);
      return;
    }

    if (this.phase === 'round_end') {
      this.phaseTimer = Math.max(0, this.phaseTimer - dt);
      if (this.phaseTimer <= 0) {
        if (this.hasOverallChampion()) {
          this.enterPodiumBrawl();
        } else {
          this.roundNumber++;
          this.beginRound();
        }
      }
      return;
    }

    if (this.phase === 'podium_brawl') {
      this.phaseTimer = Math.max(0, this.phaseTimer - dt);
      const ceilSec = Math.ceil(this.phaseTimer);
      if (ceilSec >= 1 && ceilSec <= 3 && ceilSec < this.lastCountdownInt) {
        this.lastCountdownInt = ceilSec;
        this.physics.emitCustomEvent('countdown', { x: 0, y: 2.5, z: 0 }, 0.5, {
          label: `📸 ${ceilSec}`,
        });
      }
      if (this.phaseTimer <= 0) {
        this.triggerPodiumPhoto();
      }
    }
  }

  private evaluateRoundEnd(_dt: number): void {
    const fighters = this.getFighterMembers();
    const aliveMembers: MemberRecord[] = [];
    for (const m of fighters) {
      const ch = this.physics.getCharacter(m.id);
      if (ch && ch.action !== 'dead') {
        aliveMembers.push(m);
      }
    }

    const isTeamMode = this.mode !== 'ffa';
    let roundOver = false;
    if (isTeamMode) {
      const aliveTeams = new Set<number>();
      for (const m of aliveMembers) {
        if (m.teamId !== null) aliveTeams.add(m.teamId);
      }
      roundOver = aliveTeams.size <= 1;
    } else {
      roundOver = aliveMembers.length <= 1;
    }

    if (!roundOver && this.phaseTimer > 0) {
      return;
    }

    // Trigger dramatic 0.85s Final Blow Slow-Mo Zoom on decisive knockout/elimination!
    if (roundOver && this.phaseTimer > 0) {
      const hero = aliveMembers[0];
      const heroChar = hero ? this.physics.getCharacter(hero.id) : undefined;
      const focusPos = heroChar ? { ...heroChar.body.translation() } : { x: 0, y: 1.2, z: 0 };
      this.startFinalBlowSlowMo(focusPos, hero?.id, () => this.resolveSurvivalRoundEnd());
      return;
    }

    this.resolveSurvivalRoundEnd();
  }

  private resolveSurvivalRoundEnd(): void {
    const fighters = this.getFighterMembers();
    const aliveMembers: MemberRecord[] = [];
    for (const m of fighters) {
      const ch = this.physics.getCharacter(m.id);
      if (ch && ch.action !== 'dead') {
        aliveMembers.push(m);
      }
    }

    const isTeamMode = this.mode !== 'ffa';

    // Resolve round winner!
    if (isTeamMode) {
      const aliveTeams = new Set<number>();
      for (const m of aliveMembers) {
        if (m.teamId !== null) aliveTeams.add(m.teamId);
      }
      let winTeamId: number | null = null;
      if (aliveTeams.size === 1) {
        winTeamId = Array.from(aliveTeams)[0];
      } else if (aliveTeams.size > 1) {
        // Timeout tiebreak: highest combined HP
        let bestHp = -1;
        for (const tid of aliveTeams) {
          let sumHp = 0;
          for (const m of aliveMembers) {
            if (m.teamId === tid) {
              sumHp += this.physics.getCharacter(m.id)?.hp ?? 0;
            }
          }
          if (sumHp > bestHp) {
            bestHp = sumHp;
            winTeamId = tid;
          }
        }
      } else {
        // Simultaneous wipe: team of the last eliminated member
        let latest: MemberRecord | null = null;
        for (const m of fighters) {
          if (!latest || (m.eliminatedAtTick ?? 0) > (latest.eliminatedAtTick ?? 0)) {
            latest = m;
          }
        }
        winTeamId = latest?.teamId ?? null;
      }

      if (winTeamId !== null) {
        const nextCrowns = (this.teamCrowns.get(winTeamId) ?? 0) + 1;
        this.teamCrowns.set(winTeamId, nextCrowns);
        for (const m of fighters) {
          if (m.teamId === winTeamId) m.crowns = nextCrowns;
        }
        const meta = TEAM_META[winTeamId] ?? TEAM_META[0];
        this.roundWinnerText = `👑 ${meta.name} 赢得第 ${this.roundNumber} 回合皇冠！`;
      } else {
        this.roundWinnerText = `💥 第 ${this.roundNumber} 回合同归于尽，本局平手！`;
      }
    } else {
      let winner: MemberRecord | null = null;
      if (aliveMembers.length === 1) {
        winner = aliveMembers[0];
      } else if (aliveMembers.length > 1) {
        // Timeout tiebreak: highest HP
        winner = aliveMembers.sort(
          (a, b) =>
            (this.physics.getCharacter(b.id)?.hp ?? 0) -
            (this.physics.getCharacter(a.id)?.hp ?? 0)
        )[0];
      } else {
        // Simultaneous wipe: last one to die
        let latest: MemberRecord | null = null;
        for (const m of fighters) {
          if (!latest || (m.eliminatedAtTick ?? 0) > (latest.eliminatedAtTick ?? 0)) {
            latest = m;
          }
        }
        winner = latest;
      }

      if (winner) {
        winner.crowns += 1;
        this.roundWinnerText = `👑 ${winner.name} 拿下第 ${this.roundNumber} 回合皇冠！`;
      } else {
        this.roundWinnerText = `💥 全员出局，本回合平手！`;
      }
    }

    this.phase = 'round_end';
    this.phaseTimer = ROUND_END_DURATION;
    this.physics.hazardsActive = false;
    this.physics.overtimeActive = false;
    this.overtimeTriggered = false;
    this.physics.clearTemporaryProps();
    this.physics.emitCustomEvent('crown', { x: 0, y: 2.0, z: 0 }, 1.2, {
      label: '👑 +1 皇冠!',
    });
    this.notifyRoomState();
  }

  private positionBrawlBallKickoff(): void {
    const list = this.getFighterMembers();
    const redMembers = list.filter((m) => m.teamId === 0);
    const blueMembers = list.filter((m) => m.teamId !== 0);
    redMembers.forEach((m, idx) => {
      m.spectatorCooldown = 0;
      m.eliminatedAtTick = null;
      const pos = this.physics.getBrawlBallSpawnPos(0, idx, redMembers.length);
      this.physics.respawnCharacter(m.id, pos, Math.PI * 0.5);
    });
    blueMembers.forEach((m, idx) => {
      m.spectatorCooldown = 0;
      m.eliminatedAtTick = null;
      const pos = this.physics.getBrawlBallSpawnPos(1, idx, blueMembers.length);
      this.physics.respawnCharacter(m.id, pos, -Math.PI * 0.5);
    });
  }

  private handleBrawlGoalScored(
    scoringTeamId: 0 | 1,
    scorerId: string | null,
    isOwnGoal: boolean,
    goalPos: Vec3
  ): void {
    if (this.phase !== 'fighting' || this.mode !== 'brawl_ball') return;
    const nextScore = (this.teamCrowns.get(scoringTeamId) ?? 0) + 1;
    this.teamCrowns.set(scoringTeamId, nextScore);
    for (const m of this.getFighterMembers()) {
      if (m.teamId === scoringTeamId) m.crowns = nextScore;
    }
    const scorer = scorerId ? this.members.get(scorerId) : undefined;
    if (scorer) {
      if (isOwnGoal) scorer.stats.ownGoals += 1;
      else scorer.stats.goalsScored += 1;
    }
    this.dirtyState = true;

    const meta = TEAM_META[scoringTeamId] ?? TEAM_META[0];
    this.goalBannerText = isOwnGoal && scorer
      ? `🤡 乌龙球!! ${scorer.name} 帮${meta.name}破门 (${this.teamCrowns.get(0) ?? 0}:${this.teamCrowns.get(1) ?? 0})`
      : scorer
        ? `⚽ GOAL!! ${scorer.name} 劲射破门! (${this.teamCrowns.get(0) ?? 0}:${this.teamCrowns.get(1) ?? 0})`
        : `⚽ GOAL!! ${meta.name} 得分! (${this.teamCrowns.get(0) ?? 0}:${this.teamCrowns.get(1) ?? 0})`;
    this.notifyRoomState();

    const wonMatch = this.goldenOvertime || nextScore >= this.crownsToWin;
    this.startFinalBlowSlowMo(
      goalPos,
      undefined,
      () => {
        if (wonMatch) {
          const bannerText = this.goldenOvertime
            ? `⚡ 黄金金球绝杀！${meta.name} 夺得电球赛总冠军！`
            : `⚽ ${meta.name} 率先攻入 ${this.crownsToWin} 球！捧起冠军奖杯！`;
          this.finishBrawlBallMatch(bannerText);
        } else {
          this.goalResetTimer = BRAWL_BALL_GOAL_RESET_PAUSE;
        }
      },
      BRAWL_BALL_GOAL_SLOWMO_DURATION,
      false
    );
  }

  private finishBrawlBallMatch(bannerText: string): void {
    this.goalBannerText = null;
    this.goalResetTimer = 0;
    this.roundWinnerText = bannerText;
    this.phase = 'round_end';
    this.phaseTimer = 2.8;
    this.physics.hazardsActive = false;
    this.physics.overtimeActive = false;
    this.physics.goldenOvertime = false;
    this.overtimeTriggered = false;
    this.goldenOvertime = false;
    this.physics.clearTemporaryProps();
    this.physics.emitCustomEvent('crown', { x: 0, y: 2.2, z: 0 }, 1.4, {
      label: '🏆 夺冠!',
    });
    this.notifyRoomState();
  }

  private handleTrophyScored(
    teamId: 0 | 1,
    points: number,
    scorerIds: string[],
    _kind: 'golden_trophy' | 'slacker_pouch'
  ): void {
    if (this.phase !== 'fighting' || this.mode !== 'trophy_heist') return;
    const nextScore = (this.teamCrowns.get(teamId) ?? 0) + points;
    this.teamCrowns.set(teamId, nextScore);
    for (const m of this.getFighterMembers()) {
      if (m.teamId === teamId) m.crowns = nextScore;
    }
    for (const sid of scorerIds) {
      const m = this.members.get(sid);
      if (m) {
        m.stats.trophyPoints += points;
        m.stats.trophiesDelivered += 1;
      }
    }
    this.dirtyState = true;

    const meta = TEAM_META[teamId] ?? TEAM_META[0];
    if (this.goldenOvertime || nextScore >= this.crownsToWin) {
      const bannerText = this.goldenOvertime
        ? `⚡ 黄金加时绝杀！${meta.name} 夺得金杯总冠军！`
        : `🏆 ${meta.name} 率先达成 ${this.crownsToWin} 分！夺得总冠军！`;
      const scorerChar = scorerIds[0] ? this.physics.getCharacter(scorerIds[0]) : undefined;
      const goalZone = this.physics.getTrophyGoalZones().find((z) => z.teamId === teamId);
      const focusPos = scorerChar
        ? { ...scorerChar.body.translation() }
        : goalZone
          ? { x: goalZone.x, y: goalZone.y + 1.0, z: goalZone.z }
          : { x: 0, y: 1.5, z: 0 };
      this.notifyRoomState();
      this.startFinalBlowSlowMo(focusPos, scorerIds[0], () =>
        this.finishTrophyHeistMatch(bannerText)
      );
    } else {
      this.notifyRoomState();
    }
  }

  private finishTrophyHeistMatch(bannerText: string): void {
    this.roundWinnerText = bannerText;
    this.phase = 'round_end';
    this.phaseTimer = 2.8;
    this.physics.hazardsActive = false;
    this.physics.overtimeActive = false;
    this.physics.goldenOvertime = false;
    this.overtimeTriggered = false;
    this.goldenOvertime = false;
    this.physics.clearTemporaryProps();
    this.physics.emitCustomEvent('crown', { x: 0, y: 2.2, z: 0 }, 1.4, {
      label: '🏆 夺冠!',
    });
    this.notifyRoomState();
  }

  private hasOverallChampion(): boolean {
    if (this.mode === 'trophy_heist' || this.mode === 'brawl_ball') {
      return true; // Single-match objective mode goes straight to Podium Brawl!
    }
    if (this.mode !== 'ffa') {
      for (const crowns of this.teamCrowns.values()) {
        if (crowns >= this.crownsToWin) return true;
      }
      return false;
    }
    for (const m of this.members.values()) {
      if (m.crowns >= this.crownsToWin) return true;
    }
    return false;
  }

  private enterPodiumBrawl(): void {
    this.phase = 'podium_brawl';
    this.phaseTimer = PODIUM_BRAWL_DURATION;
    this.lastCountdownInt = 4;

    // Sort active fighters by placement for the 3-tier podium!
    const ranked = this.getFighterMembers().sort((a, b) => {
      if (b.crowns !== a.crowns) return b.crowns - a.crowns;
      if (this.mode === 'brawl_ball') {
        const sA = a.stats.goalsScored * 25 + a.stats.superShots * 8 + a.stats.ballSaves * 10 - a.stats.ownGoals * 8;
        const sB = b.stats.goalsScored * 25 + b.stats.superShots * 8 + b.stats.ballSaves * 10 - b.stats.ownGoals * 8;
        return sB - sA;
      }
      if (this.mode === 'trophy_heist') {
        const sA = a.stats.trophyPoints * 10 + a.stats.carrierInterrupts * 6 + a.stats.koDealt * 2;
        const sB = b.stats.trophyPoints * 10 + b.stats.carrierInterrupts * 6 + b.stats.koDealt * 2;
        return sB - sA;
      }
      const scoreA = a.stats.ringoutsDealt * 3 + a.stats.koDealt * 2;
      const scoreB = b.stats.ringoutsDealt * 3 + b.stats.koDealt * 2;
      return scoreB - scoreA;
    });
    this.podiumOrder = ranked.map((m) => m.id);

    const top = ranked[0];
    if (this.mode === 'brawl_ball' && top?.teamId !== null) {
      const tm = TEAM_META[top.teamId] ?? TEAM_META[0];
      const redS = this.teamCrowns.get(0) ?? 0;
      const blueS = this.teamCrowns.get(1) ?? 0;
      this.championText = `⚽ 电球总冠军：${tm.name}（${redS} : ${blueS}）！`;
    } else if (this.mode === 'trophy_heist' && top?.teamId !== null) {
      const tm = TEAM_META[top.teamId] ?? TEAM_META[0];
      const redS = this.teamCrowns.get(0) ?? 0;
      const blueS = this.teamCrowns.get(1) ?? 0;
      this.championText = `🏆 金杯总冠军：${tm.name}（${redS} : ${blueS}）！`;
    } else if (this.mode !== 'ffa' && top?.teamId !== null) {
      const tm = TEAM_META[top.teamId] ?? TEAM_META[0];
      this.championText = `🏆 总冠军：${tm.name}！`;
    } else if (top) {
      this.championText = `🏆 总冠军：${top.name}！`;
    }

    // Switch Rapier3D physics to the 3-tier Podium Stage — strictly clear any Chaos Mutator & Trophy mode!
    this.activeMutator = 'none';
    this.goldenOvertime = false;
    this.physics.frozen = false;
    this.physics.inputLocked = false;
    this.physics.autoRespawn = false;
    this.physics.respawnImmunity = 0;
    this.physics.hazardsActive = false;
    this.physics.goldenOvertime = false;
    this.physics.setActiveMutator('none');
    this.physics.setTrophyHeistMode(false);
    this.physics.setBrawlBallMode(false);
    this.physics.setStageMode('podium');

    // Teleport everyone onto the 3-tier podium & front red carpet facing the camera (+Z, yaw=0)
    ranked.forEach((m, idx) => {
      let spawnPos: Vec3;
      if (idx < PODIUM_BLOCKS.length) {
        const block = PODIUM_BLOCKS[idx];
        spawnPos = { x: block.x, y: block.height + 0.85, z: block.z };
      } else {
        const extraIdx = idx - PODIUM_BLOCKS.length;
        const extraCount = Math.max(1, ranked.length - PODIUM_BLOCKS.length);
        const spread = extraCount > 1 ? (extraIdx / (extraCount - 1) - 0.5) * 6.0 : 0;
        spawnPos = { x: spread, y: 0.9, z: 1.95 };
      }
      this.physics.respawnCharacter(m.id, spawnPos, 0);
    });

    this.physics.emitCustomEvent('fight', { x: 0, y: 2.6, z: 0 }, 1.2, {
      label: '📸 5秒抢C位！',
    });
    this.notifyRoomState();
  }

  private triggerPodiumPhoto(): void {
    this.phase = 'podium_photo';
    this.phaseTimer = 0;
    this.physics.frozen = true;
    this.physics.inputLocked = true;

    this.awards = this.computeFunAwards();
    this.rewards = this.computeBiscuitRewards();

    this.physics.emitCustomEvent('shutter', { x: 0, y: 2.0, z: 0 }, 1.5, {
      label: '📸 咔嚓!',
    });
    this.notifyRoomState();
  }

  private computeFunAwards(): MatchAward[] {
    const list = this.getFighterMembers();
    if (list.length === 0) return [];
    const awards: MatchAward[] = [];
    const usedIds = new Set<string>();

    const pickBest = (
      scoreFn: (m: MemberRecord) => number,
      allowReuse = false
    ): { member: MemberRecord; score: number } | null => {
      let best: MemberRecord | null = null;
      let bestScore = -Infinity;
      for (const m of list) {
        if (!allowReuse && usedIds.has(m.id)) continue;
        const s = scoreFn(m);
        if (s > bestScore) {
          bestScore = s;
          best = m;
        }
      }
      if (!best && !allowReuse) return pickBest(scoreFn, true);
      return best ? { member: best, score: bestScore } : null;
    };

    if (this.mode === 'brawl_ball') {
      // 1. 【⚽ 金靴射手王】
      const striker = pickBest(
        (m) => m.stats.goalsScored * 100 + m.stats.superShots * 18 + m.crowns * 5,
        true
      );
      if (striker) {
        usedIds.add(striker.member.id);
        const st = striker.member.stats;
        awards.push({
          title: '【⚽ 金靴射手王】',
          icon: '⚽',
          winnerId: striker.member.id,
          winnerName: striker.member.name,
          reason: `狂进 ${st.goalsScored} 球、轰出 ${st.superShots} 记超级重炮爆射，绿茵场绝对巨星！`,
        });
      }

      // 2. 【⚡ 电球爆破手】 or 【🧤 门前铁闸】
      const defender = pickBest(
        (m) => m.stats.ballSaves * 45 + m.stats.overloadBlasts * 35 + m.stats.superShots * 20 + m.stats.koDealt * 8,
        list.length <= 2
      );
      if (defender) {
        usedIds.add(defender.member.id);
        const st = defender.member.stats;
        const isKeeper = st.ballSaves >= Math.max(1, st.overloadBlasts);
        awards.push({
          title: isKeeper ? '【🧤 门前铁闸】' : '【⚡ 电球爆破手】',
          icon: isKeeper ? '🧤' : '⚡',
          winnerId: defender.member.id,
          winnerName: defender.member.name,
          reason: isKeeper
            ? `门前极限解围扑救 ${st.ballSaves} 次、击晕对手 ${st.koDealt} 次，铜墙铁壁！`
            : `引爆电球过载 ${st.overloadBlasts} 次、重炮轰射 ${st.superShots} 次，全场电麻！`,
        });
      }

      // 3. 【全场最佳沙包】
      const punchingBag = pickBest(
        (m) => m.stats.damageTaken + m.stats.koTaken * 40,
        list.length <= 3
      );
      if (punchingBag) {
        usedIds.add(punchingBag.member.id);
        awards.push({
          title: '【全场最佳沙包】',
          icon: '🥊',
          winnerId: punchingBag.member.id,
          winnerName: punchingBag.member.name,
          reason: `承受 ${Math.round(punchingBag.member.stats.damageTaken)} 伤害、被电球连人带球轰晕 ${punchingBag.member.stats.koTaken} 次！`,
        });
      }

      // 4. 【乌龙/摔跤喜剧球王】
      const clown = pickBest(
        (m) => m.stats.ownGoals * 80 + m.stats.whiffCount * 18 + m.stats.overloadBlasts * 20,
        list.length <= 4
      );
      if (clown) {
        usedIds.add(clown.member.id);
        const st = clown.member.stats;
        awards.push({
          title: st.ownGoals > 0 ? '【🤡 最佳第12人】' : '【平地摔跤王】',
          icon: st.ownGoals > 0 ? '🤡' : '🍌',
          winnerId: clown.member.id,
          winnerName: clown.member.name,
          reason:
            st.ownGoals > 0
              ? `不慎攻入 ${st.ownGoals} 记爆笑乌龙球，敌方全队热烈鼓掌！`
              : `飞踢扑空重摔 ${st.whiffCount} 次，绿茵场喜剧效果拉满！`,
        });
      }
      return awards;
    }

    if (this.mode === 'trophy_heist') {
      // 1. 【🏆 金牌搬运工】 Highest trophy scoring contribution
      const carrier = pickBest(
        (m) => m.stats.trophyPoints * 100 + m.stats.trophiesDelivered * 15 + m.crowns * 2,
        true
      );
      if (carrier) {
        usedIds.add(carrier.member.id);
        const st = carrier.member.stats;
        awards.push({
          title: '【金牌搬运工】',
          icon: '🏆',
          winnerId: carrier.member.id,
          winnerName: carrier.member.name,
          reason: `搬运打卡贡献 ${st.trophyPoints} 分（入圈 ${st.trophiesDelivered} 次），全队最强腿力！`,
        });
      }

      // 2. 【🏴‍☠️ 半路劫镖王】 Most enemy trophy-carrier interrupts / KOs
      const bandit = pickBest(
        (m) => m.stats.carrierInterrupts * 50 + m.stats.koDealt * 10 + m.stats.ringoutsDealt * 6,
        list.length <= 2
      );
      if (bandit) {
        usedIds.add(bandit.member.id);
        const st = bandit.member.stats;
        awards.push({
          title: '【半路劫镖王】',
          icon: '🏴‍☠️',
          winnerId: bandit.member.id,
          winnerName: bandit.member.name,
          reason: `截胡打断敌方持杯 ${st.carrierInterrupts} 次、击晕对手 ${st.koDealt} 次！`,
        });
      }

      // 3. 【全场最佳沙包】
      const punchingBag = pickBest(
        (m) => m.stats.damageTaken + m.stats.koTaken * 40,
        list.length <= 3
      );
      if (punchingBag) {
        usedIds.add(punchingBag.member.id);
        awards.push({
          title: '【全场最佳沙包】',
          icon: '🥊',
          winnerId: punchingBag.member.id,
          winnerName: punchingBag.member.name,
          reason: `承受 ${Math.round(punchingBag.member.stats.damageTaken)} 伤害、被揍晕 ${punchingBag.member.stats.koTaken} 次仍奋勇抢杯！`,
        });
      }

      // 4. 【平地摔跤王】
      const clumsy = pickBest(
        (m) => m.stats.whiffCount * 22 + m.stats.bananaSlips * 28 + m.stats.selfRingouts * 30,
        list.length <= 4
      );
      if (clumsy) {
        usedIds.add(clumsy.member.id);
        const st = clumsy.member.stats;
        awards.push({
          title: '【平地摔跤王】',
          icon: '🍌',
          winnerId: clumsy.member.id,
          winnerName: clumsy.member.name,
          reason:
            st.selfRingouts > 0
              ? `抢杯冲过头坠崖 ${st.selfRingouts} 次，喜剧效果拉满！`
              : `飞踢扑空重摔 ${st.whiffCount} 次，自带平地摔特效！`,
        });
      }
      return awards;
    }

    // 1. 【摸鱼战神】 MVP / Champion
    const mvp = pickBest(
      (m) => m.crowns * 100 + m.stats.ringoutsDealt * 18 + m.stats.koDealt * 8,
      true
    );
    if (mvp) {
      usedIds.add(mvp.member.id);
      awards.push({
        title: '【摸鱼战神】',
        icon: '👑',
        winnerId: mvp.member.id,
        winnerName: mvp.member.name,
        reason: `斩获 ${mvp.member.crowns} 颗皇冠，淘汰对手 ${mvp.member.stats.ringoutsDealt} 次！`,
      });
    }

    // 2. 【全场最佳沙包】 Most hits / KOs suffered
    const punchingBag = pickBest(
      (m) => m.stats.damageTaken + m.stats.koTaken * 40,
      list.length <= 2
    );
    if (punchingBag) {
      usedIds.add(punchingBag.member.id);
      awards.push({
        title: '【全场最佳沙包】',
        icon: '🥊',
        winnerId: punchingBag.member.id,
        winnerName: punchingBag.member.name,
        reason: `承受 ${Math.round(punchingBag.member.stats.damageTaken)} 伤害、被揍晕 ${punchingBag.member.stats.koTaken} 次仍屹立不倒！`,
      });
    }

    // 3. 【同事背刺王】 Friendly fire king (or sneaky throw / spectator revenge king in FFA)
    const backstabber = pickBest(
      (m) =>
        m.stats.friendlyHits * 35 +
        m.stats.friendlyDamage * 2 +
        m.stats.spectatorHits * 18 +
        m.stats.throwsDealt * 10,
      list.length <= 3
    );
    if (backstabber) {
      usedIds.add(backstabber.member.id);
      const st = backstabber.member.stats;
      const reason =
        st.friendlyHits > 0
          ? `痛击友军 ${st.friendlyHits} 次，堪称团队头号内鬼！`
          : st.spectatorHits > 0
            ? `场外暗算命中 ${st.spectatorHits} 次，死后也要拉人垫背！`
            : `把同事举高高扔飞 ${st.throwsDealt} 次，专挑背后下手！`;
      awards.push({
        title: '【同事背刺王】',
        icon: '🗡️',
        winnerId: backstabber.member.id,
        winnerName: backstabber.member.name,
        reason,
      });
    }

    // 4. 【平地摔跤王】 Most dropkick whiffs, banana slips & self ringouts
    const clumsy = pickBest(
      (m) => m.stats.whiffCount * 22 + m.stats.bananaSlips * 28 + m.stats.selfRingouts * 30,
      list.length <= 4
    );
    if (clumsy) {
      usedIds.add(clumsy.member.id);
      const st = clumsy.member.stats;
      const reason =
        st.bananaSlips > 0
          ? `踩香蕉皮滑倒 ${st.bananaSlips} 次，飞踢扑空 ${st.whiffCount} 次！`
          : st.selfRingouts > 0
            ? `自己冲下悬崖 ${st.selfRingouts} 次，喜剧效果拉满！`
            : `飞踢扑空重摔 ${st.whiffCount} 次，自带平地摔特效！`;
      awards.push({
        title: '【平地摔跤王】',
        icon: '🍌',
        winnerId: clumsy.member.id,
        winnerName: clumsy.member.name,
        reason,
      });
    }

    return awards;
  }

  private computeBiscuitRewards(): BiscuitReward[] {
    const awardWinnerIds = new Set(this.awards.map((a) => a.winnerId));
    const activeOrder = this.podiumOrder.filter((id) => this.members.has(id));
    return activeOrder.map((id, idx) => {
      const m = this.members.get(id)!;
      const placement = idx + 1;
      const placeBonus = placement === 1 ? 120 : placement === 2 ? 85 : placement === 3 ? 65 : 45;
      if (this.mode === 'brawl_ball') {
        const goalBonus = m.stats.goalsScored * 28;
        const playBonus = (m.stats.superShots + m.stats.ballSaves) * 12;
        const combatBonus = m.stats.koDealt * 8;
        const titleBonus = awardWinnerIds.has(id) ? 35 : 0;
        const total = placeBonus + goalBonus + playBonus + combatBonus + titleBonus;
        const parts = [`排名+${placeBonus}`];
        if (goalBonus > 0) parts.push(`进球+${goalBonus}`);
        if (playBonus > 0) parts.push(`重炮/扑救+${playBonus}`);
        if (combatBonus > 0) parts.push(`乱斗+${combatBonus}`);
        if (titleBonus > 0) parts.push(`头衔+${titleBonus}`);
        return {
          playerId: id,
          name: m.name,
          placement,
          crowns: m.crowns,
          biscuits: total,
          breakdown: parts.join(' · '),
        };
      }
      if (this.mode === 'trophy_heist') {
        const carryBonus = m.stats.trophyPoints * 18;
        const stealBonus = m.stats.carrierInterrupts * 15;
        const combatBonus = (m.stats.ringoutsDealt + m.stats.koDealt) * 8;
        const titleBonus = awardWinnerIds.has(id) ? 35 : 0;
        const total = placeBonus + carryBonus + stealBonus + combatBonus + titleBonus;
        const parts = [`排名+${placeBonus}`];
        if (carryBonus > 0) parts.push(`搬运+${carryBonus}`);
        if (stealBonus > 0) parts.push(`劫镖+${stealBonus}`);
        if (combatBonus > 0) parts.push(`乱斗+${combatBonus}`);
        if (titleBonus > 0) parts.push(`头衔+${titleBonus}`);
        return {
          playerId: id,
          name: m.name,
          placement,
          crowns: m.crowns,
          biscuits: total,
          breakdown: parts.join(' · '),
        };
      }
      const crownBonus = m.crowns * 25;
      const combatBonus = (m.stats.ringoutsDealt + m.stats.koDealt) * 12;
      const titleBonus = awardWinnerIds.has(id) ? 30 : 0;
      const total = placeBonus + crownBonus + combatBonus + titleBonus;
      const parts = [`排名+${placeBonus}`];
      if (crownBonus > 0) parts.push(`皇冠+${crownBonus}`);
      if (combatBonus > 0) parts.push(`乱斗+${combatBonus}`);
      if (titleBonus > 0) parts.push(`头衔+${titleBonus}`);
      return {
        playerId: id,
        name: m.name,
        placement,
        crowns: m.crowns,
        biscuits: total,
        breakdown: parts.join(' · '),
      };
    });
  }

  private rewardSpectatorHit(attacker: MemberRecord, targetId: string): void {
    if (attacker.id === targetId || this.mode === 'trophy_heist') return;
    const attackerChar = this.physics.getCharacter(attacker.id);
    if (!attackerChar || attackerChar.action !== 'dead') return;
    const targetChar = this.physics.getCharacter(targetId);
    const pos = targetChar ? targetChar.body.translation() : { x: 0, y: 1.5, z: 0 };

    if (!attacker.spectatorGoldenReady) {
      attacker.spectatorHitStreak++;
      if (attacker.spectatorHitStreak >= SPECTATOR_GOLDEN_STREAK) {
        attacker.spectatorGoldenReady = true;
        attacker.spectatorHitStreak = 0;
      }
    }

    this.physics.emitCustomEvent(
      'spectator_bounty',
      { x: pos.x, y: pos.y + 0.9, z: pos.z },
      1.05,
      {
        attackerId: attacker.id,
        targetId,
        label: attacker.spectatorGoldenReady
          ? '🌟 黄金巨弹已就绪! +5🍪'
          : '👻 场外精准狙击! +5🍪',
      }
    );
  }

  private handleStatEvent(evt: PhysicsStatEvent): void {
    if (this.phase !== 'fighting' && this.phase !== 'podium_brawl') return;

    if (evt.type === 'hit') {
      const target = this.members.get(evt.targetId);
      if (target) target.stats.damageTaken += evt.damage;
      const attacker = evt.attackerId ? this.members.get(evt.attackerId) : undefined;
      if (attacker) {
        if (evt.isFriendly) {
          attacker.stats.friendlyHits++;
          attacker.stats.friendlyDamage += evt.damage;
        }
        if (evt.isSpectator) {
          attacker.stats.spectatorHits++;
          this.rewardSpectatorHit(attacker, evt.targetId);
        }
      }
    } else if (evt.type === 'ko') {
      const target = this.members.get(evt.targetId);
      if (target) target.stats.koTaken++;
      const attacker = evt.attackerId ? this.members.get(evt.attackerId) : undefined;
      if (attacker && attacker.id !== evt.targetId) {
        attacker.stats.koDealt++;
        if (evt.isFriendly) attacker.stats.friendlyHits++;
      }
    } else if (evt.type === 'whiff') {
      const p = this.members.get(evt.playerId);
      if (p) p.stats.whiffCount++;
    } else if (evt.type === 'slip') {
      const target = this.members.get(evt.targetId);
      if (target) target.stats.bananaSlips++;
      const attacker = evt.attackerId ? this.members.get(evt.attackerId) : undefined;
      if (attacker && evt.isSpectator) {
        attacker.stats.spectatorHits++;
        this.rewardSpectatorHit(attacker, evt.targetId);
      }
    } else if (evt.type === 'ringout') {
      const victim = this.members.get(evt.victimId);
      if (victim && evt.isSelf) {
        victim.stats.selfRingouts++;
      }
      const killer = evt.killerId ? this.members.get(evt.killerId) : undefined;
      if (killer && !evt.isSelf) {
        killer.stats.ringoutsDealt++;
        if (evt.isFriendly) killer.stats.friendlyHits += 2;
      }
    } else if (evt.type === 'throw') {
      const thrower = this.members.get(evt.throwerId);
      if (thrower) thrower.stats.throwsDealt++;
    } else if (evt.type === 'climb_up') {
      const climber = this.members.get(evt.playerId);
      if (climber) climber.stats.climbs++;
    } else if (evt.type === 'carrier_interrupt') {
      const attacker = this.members.get(evt.attackerId);
      if (attacker) attacker.stats.carrierInterrupts++;
    } else if (evt.type === 'super_shot') {
      const p = this.members.get(evt.playerId);
      if (p) p.stats.superShots++;
    } else if (evt.type === 'overload_blast') {
      const p = this.members.get(evt.playerId);
      if (p) p.stats.overloadBlasts++;
    } else if (evt.type === 'ball_save') {
      const p = this.members.get(evt.playerId);
      if (p) p.stats.ballSaves++;
    }
  }

  buildRoomStateSnapshot(): RoomStateSnapshot {
    const members: RoomMemberInfo[] = Array.from(this.members.values()).map((m) => {
      const ch = this.physics.getCharacter(m.id);
      return {
        id: m.id,
        name: m.name,
        isBot: m.isBot,
        isHost: m.id === this.hostId,
        ready: m.ready,
        species: m.species,
        loadout: m.loadout,
        accentColor: m.accentColor,
        teamId: m.teamId,
        crowns: m.crowns,
        alive: ch ? ch.action !== 'dead' : false,
        isSpectatorOnly: m.isSpectatorOnly,
        disconnected: m.disconnected || undefined,
      };
    });

    const teamScores: TeamScoreInfo[] = [];
    const teamCount = this.getTeamCountForMode(this.mode);
    for (let tid = 0; tid < teamCount; tid++) {
      const meta = TEAM_META[tid] ?? TEAM_META[0];
      const teamMembers = members.filter((m) => !m.isSpectatorOnly && m.teamId === tid);
      teamScores.push({
        teamId: tid,
        name: meta.name,
        color: meta.color,
        crowns: this.teamCrowns.get(tid) ?? 0,
        aliveCount: teamMembers.filter((m) => m.alive).length,
        memberCount: teamMembers.length,
      });
    }

    return {
      phase: this.phase,
      hostId: this.hostId,
      mode: this.mode,
      mapId: this.mapId,
      mapSelection: this.mapSelection,
      crownsToWin: this.crownsToWin,
      chaosEnabled: this.chaosEnabled,
      activeMutator: this.activeMutator,
      roundNumber: this.roundNumber,
      phaseTimer: Math.round(this.phaseTimer * 100) / 100,
      roundWinnerText: this.roundWinnerText,
      championText: this.championText,
      goldenOvertime: this.goldenOvertime,
      members,
      teamScores,
      podiumOrder: this.podiumOrder,
      awards: this.awards,
      rewards: this.rewards,
      lanUrls: this.lanUrls,
    };
  }

  private notifyRoomState(): void {
    this.onRoomStateChanged?.(this.buildRoomStateSnapshot());
  }
}
