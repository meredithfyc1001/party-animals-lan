import {
  ALL_MUTATOR_IDS,
  DEFAULT_CROWNS_TO_WIN,
  MAX_CROWNS_TO_WIN,
  MAX_ROOM_PLAYERS,
  MIN_CROWNS_TO_WIN,
  MIN_ROOM_PLAYERS,
  OVERTIME_REMAINING_THRESHOLD,
  PODIUM_BLOCKS,
  PODIUM_BRAWL_DURATION,
  ROUND_END_DURATION,
  ROUND_FIGHT_TIME_LIMIT,
  ROUND_INTRO_DURATION,
  SPECTATOR_THROW_COOLDOWN,
  TEAM_META,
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
  spectatorCooldown: number;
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
  'PPT战神',
];

const SPECIES_POOL: SpeciesId[] = ['corgi', 'orange_cat', 'duck', 'capybara', 'bunny', 'panda'];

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
  private chaosEnabled = false;
  private activeMutator: MutatorId = 'none';
  private mutatorBag: ActiveMutatorId[] = [];
  private lastMutator: ActiveMutatorId | null = null;
  private phase: MatchPhase = 'lobby';
  private roundNumber = 0;
  private phaseTimer = 0;
  private roundWinGraceTimer = 0;
  private lastCountdownInt = 0;
  private overtimeTriggered = false;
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

  private drawNextRandomDynamicMap(): MapId {
    const pool: MapId[] = ['broken_ice', 'office_desk', 'black_hole'];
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

  getTeamCountForMode(mode: GameMode): number {
    if (mode === 'ffa') return 0;
    if (mode === 'team_2v2v2') return 3;
    return 2; // team_2v2 and team_4v4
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
      m.teamId = teamCount === 0 ? null : idx % teamCount;
      idx++;
      const ch = this.physics.getCharacter(m.id);
      if (ch) ch.teamId = m.teamId;
    }
  }

  addHumanPlayer(): string {
    // If room is full (8) and has bots, evict a bot so the real colleague can join!
    if (this.members.size >= MAX_ROOM_PLAYERS) {
      const botToEvict = Array.from(this.members.values()).find((m) => m.isBot);
      if (botToEvict) {
        this.removeMemberInternal(botToEvict.id);
      }
    }

    const seq = this.nextPlayerSeq++;
    const id = `player_${seq}`;
    const accentColor = ACCENT_PALETTE[(seq - 1) % ACCENT_PALETTE.length];
    const teamId = this.assignBalancedTeamId();
    const spawnPos = this.getCircleSpawn(this.members.size, Math.max(2, this.members.size + 1), 3.6);

    const record: MemberRecord = {
      id,
      name: `工位猛兽 #${seq}`,
      isBot: false,
      ready: false,
      species: 'corgi',
      loadout: { ...DEFAULT_CORGI_LOADOUT },
      accentColor,
      teamId,
      crowns: 0,
      spectatorCooldown: 0,
      botThrowDelay: 0,
      eliminatedAtTick: null,
      stats: emptyStats(),
    };
    this.members.set(id, record);

    if (!this.hostId) {
      this.hostId = id;
      record.ready = true;
    }

    const ch = this.physics.addCharacter({
      id,
      name: record.name,
      isBot: false,
      species: record.species,
      loadout: record.loadout,
      accentColor,
      teamId,
      spawnPos,
    });
    void ch;

    // If joining mid-round during fighting, enter as eliminated spectator until next round!
    if (this.phase === 'fighting') {
      this.physics.markCharacterDeadSpectator(id);
      record.eliminatedAtTick = this.physics.getTick();
    }

    this.notifyRoomState();
    return id;
  }

  removeHumanPlayer(id: string): void {
    this.removeMemberInternal(id);
    if (this.hostId === id) {
      const nextHuman = Array.from(this.members.values()).find((m) => !m.isBot);
      this.hostId = nextHuman ? nextHuman.id : null;
      if (nextHuman) nextHuman.ready = true;
    }
    this.notifyRoomState();
  }

  private spawnBotInternal(): string | null {
    if (this.members.size >= MAX_ROOM_PLAYERS) return null;
    const seq = this.nextBotSeq++;
    const id = `bot_${seq}`;
    const name = `${BOT_NAMES[(seq - 1) % BOT_NAMES.length]}${seq > BOT_NAMES.length ? seq : ''}`;
    const accentColor = ACCENT_PALETTE[(seq + 2) % ACCENT_PALETTE.length];
    const species = SPECIES_LIST[(seq - 1) % SPECIES_LIST.length];
    const botLoadout = createRandomLoadout();
    // Keep ~55% of bots in native plush so species colors shine, while giving fun hats/faces/necks/backs!
    if (Math.random() < 0.55) {
      botLoadout.BodyMaterial = 'plush_default';
    }
    const teamId = this.assignBalancedTeamId();
    const spawnPos = this.getCircleSpawn(this.members.size, Math.max(2, this.members.size + 1), 3.8);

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
      spectatorCooldown: 0,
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
    loadout?: Partial<CosmeticLoadout>
  ): void {
    const rec = this.members.get(id);
    if (!rec) return;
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
    rec.ready = id === this.hostId ? true : Boolean(ready);
    this.notifyRoomState();
  }

  setMemberTeam(requesterId: string, teamId: number, targetId?: string): void {
    if (this.phase !== 'lobby') return;
    const teamCount = this.getTeamCountForMode(this.mode);
    if (teamCount === 0) return;

    const resolvedTarget = targetId ?? requesterId;
    if (resolvedTarget !== requesterId && requesterId !== this.hostId) return;

    const rec = this.members.get(resolvedTarget);
    if (!rec) return;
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

    if (patch.mode && ['ffa', 'team_2v2', 'team_2v2v2', 'team_4v4'].includes(patch.mode)) {
      if (patch.mode !== this.mode) {
        this.mode = patch.mode;
        this.rebalanceTeamsForCurrentMode();
      }
    }

    const nextSelection: MapSelection | undefined = patch.mapSelection ?? patch.mapId;
    if (
      nextSelection &&
      ['cliffside', 'broken_ice', 'office_desk', 'black_hole', 'random'].includes(nextSelection)
    ) {
      this.mapSelection = nextSelection;
      const targetMap: MapId =
        nextSelection === 'random' ? this.drawNextRandomDynamicMap() : nextSelection;
      if (targetMap !== this.mapId) {
        this.mapId = targetMap;
        this.physics.hazardsActive = false;
        this.physics.setActiveMutator('none');
        this.physics.setStageMode('arena', this.mapId);
      }
    }
    if (typeof patch.crownsToWin === 'number' && Number.isFinite(patch.crownsToWin)) {
      this.crownsToWin = Math.max(
        MIN_CROWNS_TO_WIN,
        Math.min(MAX_CROWNS_TO_WIN, Math.round(patch.crownsToWin))
      );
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
    if (this.members.size < MIN_ROOM_PLAYERS) return;

    // Ensure at least 2 distinct teams have members when starting a team mode
    const teamCount = this.getTeamCountForMode(this.mode);
    if (teamCount > 0) {
      const activeTeams = new Set<number>();
      for (const m of this.members.values()) {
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
    this.phase = 'lobby';
    this.phaseTimer = 0;
    this.roundWinnerText = null;
    this.championText = null;
    this.awards = [];
    this.rewards = [];
    this.physics.frozen = false;
    this.physics.inputLocked = false;
    this.physics.autoRespawn = true;
    this.physics.hazardsActive = false;
    this.physics.overtimeActive = false;
    this.overtimeTriggered = false;
    this.activeMutator = 'none';
    this.physics.setActiveMutator('none');
    this.physics.setStageMode('arena', this.mapId);

    const list = Array.from(this.members.values());
    list.forEach((m, idx) => {
      m.spectatorCooldown = 0;
      m.eliminatedAtTick = null;
      if (!m.isBot) m.ready = m.id === this.hostId;
      const pos = this.getCircleSpawn(idx, list.length, 3.8);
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
    if (this.phase !== 'fighting') return;
    const rec = this.members.get(playerId);
    const ch = this.physics.getCharacter(playerId);
    if (!rec || !ch || ch.action !== 'dead') return;
    if (rec.spectatorCooldown > 0.05) return;
    if (item !== 'banana' && item !== 'bomb' && item !== 'salted_fish') return;

    rec.spectatorCooldown = SPECTATOR_THROW_COOLDOWN;
    this.physics.spawnSpectatorThrowable(playerId, item, targetX, targetZ);
  }

  private beginRound(): void {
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
    this.roundWinGraceTimer = 0;
    this.lastCountdownInt = 4;
    this.overtimeTriggered = false;
    this.roundWinnerText = null;

    this.physics.frozen = false;
    this.physics.autoRespawn = false;
    this.physics.inputLocked = true;
    this.physics.hazardsActive = false;
    this.physics.overtimeActive = false;
    this.physics.setActiveMutator(this.activeMutator);
    this.physics.setStageMode('arena', this.mapId);

    const list = Array.from(this.members.values());
    const spawnRadius = list.length >= 6 ? 4.8 : 4.0;
    list.forEach((m, idx) => {
      m.spectatorCooldown = 0;
      m.botThrowDelay = 3.0 + Math.random() * 3.0;
      m.eliminatedAtTick = null;
      const pos = this.getCircleSpawn(idx, list.length, spawnRadius);
      const facingCenter = Math.atan2(-pos.x, -pos.z);
      this.physics.respawnCharacter(m.id, pos, facingCenter);
    });

    this.notifyRoomState();
  }

  update(dt: number): void {
    if (this.phase === 'lobby' || this.phase === 'podium_photo') {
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
        this.phaseTimer = ROUND_FIGHT_TIME_LIMIT;
        this.physics.inputLocked = false;
        this.physics.hazardsActive = true;
        this.physics.emitCustomEvent('fight', { x: 0, y: 2.2, z: 0 }, 1.0, {
          label: 'FIGHT!',
        });
        this.notifyRoomState();
      }
      return;
    }

    if (this.phase === 'fighting') {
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

  private evaluateRoundEnd(dt: number): void {
    const aliveMembers: MemberRecord[] = [];
    for (const m of this.members.values()) {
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
      this.roundWinGraceTimer = 0;
      return;
    }

    // Small 0.55s dramatic grace window when 1 survivor remains (instant on timeout or 0 alive)
    if (aliveMembers.length > 0 && this.phaseTimer > 0) {
      this.roundWinGraceTimer += dt;
      if (this.roundWinGraceTimer < 0.55) return;
    }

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
        for (const m of this.members.values()) {
          if (!latest || (m.eliminatedAtTick ?? 0) > (latest.eliminatedAtTick ?? 0)) {
            latest = m;
          }
        }
        winTeamId = latest?.teamId ?? null;
      }

      if (winTeamId !== null) {
        const nextCrowns = (this.teamCrowns.get(winTeamId) ?? 0) + 1;
        this.teamCrowns.set(winTeamId, nextCrowns);
        for (const m of this.members.values()) {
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
        for (const m of this.members.values()) {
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

  private hasOverallChampion(): boolean {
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

    // Sort members by placement for the 3-tier podium!
    const ranked = Array.from(this.members.values()).sort((a, b) => {
      if (b.crowns !== a.crowns) return b.crowns - a.crowns;
      const scoreA = a.stats.ringoutsDealt * 3 + a.stats.koDealt * 2;
      const scoreB = b.stats.ringoutsDealt * 3 + b.stats.koDealt * 2;
      return scoreB - scoreA;
    });
    this.podiumOrder = ranked.map((m) => m.id);

    const top = ranked[0];
    if (this.mode !== 'ffa' && top?.teamId !== null) {
      const tm = TEAM_META[top.teamId] ?? TEAM_META[0];
      this.championText = `🏆 总冠军：${tm.name}！`;
    } else if (top) {
      this.championText = `🏆 总冠军：${top.name}！`;
    }

    // Switch Rapier3D physics to the 3-tier Podium Stage — strictly clear any Chaos Mutator!
    this.activeMutator = 'none';
    this.physics.frozen = false;
    this.physics.inputLocked = false;
    this.physics.autoRespawn = false;
    this.physics.hazardsActive = false;
    this.physics.setActiveMutator('none');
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
    const list = Array.from(this.members.values());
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
      if (attacker && evt.isSpectator) attacker.stats.spectatorHits++;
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
      };
    });

    const teamScores: TeamScoreInfo[] = [];
    const teamCount = this.getTeamCountForMode(this.mode);
    for (let tid = 0; tid < teamCount; tid++) {
      const meta = TEAM_META[tid] ?? TEAM_META[0];
      const teamMembers = members.filter((m) => m.teamId === tid);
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
