import * as THREE from 'three';
import {
  BLACK_HOLE_ANCHOR_HEIGHT,
  BLACK_HOLE_ANCHOR_POSITIONS,
  MAX_DIZZY,
  MAX_HP,
  MAX_STAMINA,
  TEAM_META,
  WEAPON_SPECS,
  isTrophyPropKind,
} from '@shared/constants';
import { SPECIES_PALETTES } from '@shared/cosmetics';
import type {
  CharacterSnapshot,
  ControlScheme,
  GameMode,
  KillFeedInfo,
  MapDynamicSnapshot,
  MapId,
  MatchPhase,
  TrophyGoalZoneSnapshot,
  WeaponKind,
} from '@shared/protocol';
import type { InterpolatedCharacter, InterpolatedProp } from '../net/NetClient';

function isWeaponPropKind(kind: string): kind is WeaponKind {
  return kind in WEAPON_SPECS;
}

interface TagElements {
  root: HTMLDivElement;
  bossBadge: HTMLDivElement;
  teamBadge: HTMLSpanElement;
  name: HTMLDivElement;
  hpFill: HTMLDivElement;
  dizzyFill: HTMLDivElement;
  chip: HTMLDivElement;
}

const MOUSE_KB_GUIDE: [string, string][] = [
  ['摇摆移动', 'W A S D'],
  ['冲刺加速', '按住 Shift'],
  ['跳跃', 'Space'],
  ['挥拳 / 蓄力重拳', '左键 / 长按左键'],
  ['飞踢 / 踢 / 踩手', '空中 E / 崖边 E'],
  ['头槌 / 过肩摔', 'Q / 中键'],
  ['无敌闪避翻滚', 'C / Ctrl'],
  ['抓人 / 捡 / 扒边', '按住右键'],
  ['举扔 / 捣拳', '右键 + 左键'],
  ['爬墙/挣脱/扑腾', '狂点左键'],
  ['表情嘲讽', '数字键 1-4'],
];

const PURE_KB_GUIDE: [string, string][] = [
  ['摇摆移动', 'W A S D'],
  ['冲刺加速', '按住 Shift'],
  ['跳跃', 'Space'],
  ['挥拳 / 蓄力重拳', 'J / 长按 J'],
  ['飞踢 / 踢 / 踩手', '空中 K / 崖边 K'],
  ['头槌 / 过肩摔', 'L'],
  ['无敌闪避翻滚', 'U'],
  ['抓人 / 捡 / 扒边', '按住 I'],
  ['举扔 / 捣拳', 'I + J'],
  ['爬墙/挣脱/扑腾', '连按 J'],
  ['表情嘲讽', '数字键 1-4'],
];

const MOUSE_KB_BAR: [string, string][] = [
  ['WASD', '移动'],
  ['Shift', '冲刺'],
  ['Space', '跳跃'],
  ['左键', '拳/长按重拳/连点爬墙挣脱'],
  ['按住右键', '抓人/捡道具/扒悬崖'],
  ['右键+左键', '举扔/捣拳'],
  ['E', '飞踢/踩手'],
  ['Q', '头槌/背摔'],
  ['C', '无敌翻滚'],
  ['1-4', '表情嘲讽'],
];

const PURE_KB_BAR: [string, string][] = [
  ['WASD', '移动'],
  ['Shift', '冲刺'],
  ['Space', '跳跃'],
  ['J', '拳/长按重拳/连按爬墙挣脱'],
  ['按住I', '抓人/捡道具/扒悬崖'],
  ['I+J', '举扔/捣拳'],
  ['K', '飞踢/踩手'],
  ['L', '头槌/背摔'],
  ['U', '无敌翻滚'],
  ['1-4', '表情嘲讽'],
];

export class HudOverlay {
  private netStatusEl = document.getElementById('net-status')!;
  private perfPillEl = document.getElementById('perf-pill')!;
  private btnQuality = document.getElementById('btn-quality') as HTMLButtonElement;
  private btnScheme = document.getElementById('btn-scheme') as HTMLButtonElement;
  private btnBgm = document.getElementById('btn-bgm') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnBackLobbyTop = document.getElementById('btn-back-lobby-top') as HTMLButtonElement;
  private btnHelp = document.getElementById('btn-help') as HTMLButtonElement;
  private killFeedEl = document.getElementById('kill-feed')!;
  private slowMoVignetteEl = document.getElementById('slowmo-vignette')!;
  private pureSpectatorBannerEl = document.getElementById('pure-spectator-banner')!;
  private helpPanel = document.getElementById('help-panel')!;
  private helpModeBadge = document.getElementById('help-mode-badge')!;
  private helpGrid = document.getElementById('help-grid')!;
  private helpTipEl = document.getElementById('help-tip');
  private onboardingStep3El = document.getElementById('onboarding-step3-title');
  private quickControlsBar = document.getElementById('quick-controls-bar')!;
  private quickControlsList = document.getElementById('quick-controls-list')!;
  private btnQuickControlsHide = document.getElementById('btn-quick-controls-hide') as HTMLButtonElement;
  private contextBanner = document.getElementById('context-banner')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private vitalsCard = document.getElementById('vitals-card');
  private underdogBanner = document.getElementById('underdog-banner');
  private barHp = document.getElementById('bar-hp')!;
  private barStamina = document.getElementById('bar-stamina')!;
  private barDizzy = document.getElementById('bar-dizzy')!;
  private numHp = document.getElementById('num-hp')!;
  private numStamina = document.getElementById('num-stamina')!;
  private numDizzy = document.getElementById('num-dizzy')!;
  private worldOverlay = document.getElementById('world-overlay')!;

  private tags = new Map<string, TagElements>();
  private weaponPromptEl: HTMLDivElement;
  private koPromptEl: HTMLDivElement;
  private anchorPromptEl: HTMLDivElement;
  private trophyPromptEl: HTMLDivElement;
  private goalGuideEl: HTMLDivElement;
  private projVec = new THREE.Vector3();

  private controlsBarCollapsed = false;
  private inMatchHudActive = false;
  private lastTrackedPhase: MatchPhase = 'lobby';
  private fightStartMs = 0;
  private killFeedEntries: Array<{ el: HTMLDivElement; timer: number }> = [];

  constructor(callbacks: {
    initialMuted?: boolean;
    initialBgmMuted?: boolean;
    initialQuality?: 'high' | 'low';
    onToggleQuality: () => 'high' | 'low';
    onToggleScheme: () => ControlScheme;
    onToggleBgmMute: () => boolean;
    onToggleMute: () => boolean;
    onReturnLobby: () => void;
  }) {
    // Create pooled 3D proximity interaction prompt bubbles
    this.weaponPromptEl = document.createElement('div');
    this.weaponPromptEl.className = 'proximity-prompt proximity-prompt--weapon';
    this.weaponPromptEl.style.display = 'none';
    this.worldOverlay.appendChild(this.weaponPromptEl);

    this.koPromptEl = document.createElement('div');
    this.koPromptEl.className = 'proximity-prompt proximity-prompt--ko';
    this.koPromptEl.style.display = 'none';
    this.worldOverlay.appendChild(this.koPromptEl);

    this.anchorPromptEl = document.createElement('div');
    this.anchorPromptEl.className = 'proximity-prompt proximity-prompt--anchor';
    this.anchorPromptEl.style.display = 'none';
    this.worldOverlay.appendChild(this.anchorPromptEl);

    this.trophyPromptEl = document.createElement('div');
    this.trophyPromptEl.className = 'proximity-prompt proximity-prompt--trophy';
    this.trophyPromptEl.style.display = 'none';
    this.worldOverlay.appendChild(this.trophyPromptEl);

    this.goalGuideEl = document.createElement('div');
    this.goalGuideEl.className = 'trophy-goal-guide';
    this.goalGuideEl.style.display = 'none';
    this.worldOverlay.appendChild(this.goalGuideEl);

    this.renderGuide('mouse-keyboard');
    this.renderQualityState(callbacks.initialQuality ?? 'high');
    this.renderBgmState(Boolean(callbacks.initialBgmMuted));
    this.renderMuteState(Boolean(callbacks.initialMuted));

    this.btnQuality.addEventListener('click', () => {
      const next = callbacks.onToggleQuality();
      this.renderQualityState(next);
    });

    this.btnScheme.addEventListener('click', () => {
      const next = callbacks.onToggleScheme();
      this.renderGuide(next);
    });

    this.btnBgm.addEventListener('click', () => {
      const bgmMuted = callbacks.onToggleBgmMute();
      this.renderBgmState(bgmMuted);
    });

    this.btnMute.addEventListener('click', () => {
      const muted = callbacks.onToggleMute();
      this.renderMuteState(muted);
    });

    this.btnBackLobbyTop.addEventListener('click', () => {
      callbacks.onReturnLobby();
    });

    this.btnHelp.addEventListener('click', () => {
      if (this.inMatchHudActive) {
        this.toggleQuickControlsBar();
      } else {
        this.helpPanel.classList.toggle('collapsed');
      }
    });

    this.btnQuickControlsHide.addEventListener('click', () => {
      this.toggleQuickControlsBar();
    });

    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'KeyH' && !e.repeat) {
        if (this.inMatchHudActive) {
          this.toggleQuickControlsBar();
        } else {
          this.helpPanel.classList.toggle('collapsed');
        }
      }
    });
  }

  private toggleQuickControlsBar(): void {
    this.controlsBarCollapsed = !this.controlsBarCollapsed;
    this.syncQuickControlsVisibility();
  }

  private syncQuickControlsVisibility(): void {
    const showBar = this.inMatchHudActive && !this.controlsBarCollapsed;
    this.quickControlsBar.classList.toggle('hidden', !showBar);
    this.hudBottom.classList.toggle('has-controls-bar', showBar);
    this.contextBanner.classList.toggle('has-controls-bar', showBar);
    if (this.inMatchHudActive) {
      this.btnHelp.textContent = this.controlsBarCollapsed ? '⌨️ 展开键位 [H]' : '⌨️ 收起键位 [H]';
    } else {
      this.btnHelp.textContent = '⌨️ 键位栏 [H]';
    }
  }

  private renderQualityState(mode: 'high' | 'low'): void {
    const isLow = mode === 'low';
    this.btnQuality.textContent = isLow ? '⚡ 画质: 流畅' : '✨ 画质: 高清';
    this.btnQuality.classList.toggle('is-low-quality', isLow);
  }

  private renderBgmState(bgmMuted: boolean): void {
    this.btnBgm.textContent = bgmMuted ? '🎵 音乐关' : '🎵 音乐开';
    this.btnBgm.classList.toggle('is-bgm-muted', bgmMuted);
  }

  private renderMuteState(muted: boolean): void {
    this.btnMute.textContent = muted ? '🔇 已静音' : '🔊 音效开';
    this.btnMute.classList.toggle('is-muted', muted);
  }

  setSlowMoOverlay(active: boolean): void {
    this.slowMoVignetteEl.classList.toggle('hidden', !active);
  }

  setPureSpectatorBanner(visible: boolean): void {
    this.pureSpectatorBannerEl.classList.toggle('hidden', !visible);
  }

  clearKillFeed(): void {
    for (const item of this.killFeedEntries) {
      window.clearTimeout(item.timer);
      item.el.remove();
    }
    this.killFeedEntries = [];
  }

  pushKillFeed(info: KillFeedInfo): void {
    const el = document.createElement('div');
    el.className = `kill-feed-item ${info.kind === 'trophy_score' || info.kind === 'goal_scored' ? 'is-score' : info.isSelf ? 'is-self-out' : ''}`;

    const teamColor = (tid: number | null | undefined) =>
      tid !== null && tid !== undefined && TEAM_META[tid] ? TEAM_META[tid].color : '#362642';

    const makeNameSpan = (
      name: string,
      species: keyof typeof SPECIES_PALETTES | undefined,
      tid: number | null | undefined
    ): HTMLSpanElement => {
      const span = document.createElement('span');
      span.className = 'kf-name';
      const emoji = species && SPECIES_PALETTES[species] ? SPECIES_PALETTES[species].emoji : '🐾';
      span.textContent = `${emoji}${name}`;
      if (tid !== null && tid !== undefined && TEAM_META[tid]) {
        span.style.color = teamColor(tid);
      }
      return span;
    };

    if (info.kind === 'trophy_score' || info.kind === 'goal_scored') {
      const badge = document.createElement('span');
      badge.className = 'kf-score-text';
      badge.textContent = info.scoreText ?? `🏆 得分 +${info.scorePoints ?? 1}!`;
      if (info.scoreTeamId !== undefined && TEAM_META[info.scoreTeamId]) {
        el.style.borderLeftColor = TEAM_META[info.scoreTeamId].color;
      }
      el.appendChild(badge);
    } else if (!info.isSelf && info.killerName && info.victimName) {
      const killerEl = makeNameSpan(info.killerName, info.killerSpecies, info.killerTeamId);
      const midEl = document.createElement('span');
      midEl.className = 'kf-cause';
      midEl.textContent = `──[${info.cause}]──▶`;
      const victimEl = makeNameSpan(info.victimName, info.victimSpecies, info.victimTeamId);
      if (info.killerTeamId !== null && info.killerTeamId !== undefined && TEAM_META[info.killerTeamId]) {
        el.style.borderLeftColor = TEAM_META[info.killerTeamId].color;
      }
      el.append(killerEl, midEl, victimEl);
    } else if (info.victimName) {
      const victimEl = makeNameSpan(info.victimName, info.victimSpecies, info.victimTeamId);
      const causeEl = document.createElement('span');
      causeEl.className = 'kf-self-cause';
      causeEl.textContent = info.cause;
      if (info.victimTeamId !== null && info.victimTeamId !== undefined && TEAM_META[info.victimTeamId]) {
        el.style.borderLeftColor = TEAM_META[info.victimTeamId].color;
      }
      el.append(victimEl, causeEl);
    }

    this.killFeedEl.appendChild(el);

    const removeEntry = (targetEl: HTMLDivElement) => {
      const idx = this.killFeedEntries.findIndex((e) => e.el === targetEl);
      if (idx !== -1) {
        window.clearTimeout(this.killFeedEntries[idx].timer);
        this.killFeedEntries.splice(idx, 1);
      }
      targetEl.classList.add('is-leaving');
      window.setTimeout(() => targetEl.remove(), 260);
    };

    // Cap to 4 visible broadcast pills at once
    while (this.killFeedEntries.length >= 4) {
      const oldest = this.killFeedEntries.shift();
      if (oldest) {
        window.clearTimeout(oldest.timer);
        oldest.el.remove();
      }
    }

    const timer = window.setTimeout(() => removeEntry(el), 4500);
    this.killFeedEntries.push({ el, timer });
  }

  private renderGuide(scheme: ControlScheme): void {
    const isMouse = scheme === 'mouse-keyboard';
    this.btnScheme.textContent = isMouse ? '🖱️ 键鼠模式' : '⌨️ 纯键盘模式';
    this.helpModeBadge.textContent = isMouse ? '当前：键鼠标准模式' : '当前：纯键盘便捷模式';
    const items = isMouse ? MOUSE_KB_GUIDE : PURE_KB_GUIDE;
    this.helpGrid.innerHTML = items
      .map(
        ([label, key]) =>
          `<div class="help-item"><span>${label}</span><span class="k">${key}</span></div>`
      )
      .join('');

    const barItems = isMouse ? MOUSE_KB_BAR : PURE_KB_BAR;
    this.quickControlsList.innerHTML = barItems
      .map(
        ([key, label]) =>
          `<div class="qc-chip"><kbd>${key}</kbd><span>${label}</span></div>`
      )
      .join('');

    if (this.helpTipEl) {
      this.helpTipEl.innerHTML = isMouse
        ? '💡 <strong>连招技巧：</strong>轻点左键快拳、<strong>长按左键蓄力破防重勾拳</strong>；抓住清醒对手可轻点左键捣拳或按 <code>Q</code> <strong>过肩背摔</strong>；掉下悬崖时按住右键扒边，<strong>连点左键</strong>安静翻身上岸！'
        : '💡 <strong>连招技巧：</strong>轻按 <code>J</code> 快拳、<strong>长按 J 蓄力破防重勾拳</strong>；抓住清醒对手可轻按 <code>J</code> 捣拳或按 <code>L</code> <strong>过肩背摔</strong>；掉下悬崖时按住 <code>I</code> 扒边，<strong>连按 J</strong> 翻身上岸！';
    }
    if (this.onboardingStep3El) {
      this.onboardingStep3El.textContent = isMouse
        ? '🧗 掉下边缘按住右键扒边 + 狂点左键爬回场内'
        : '🧗 掉下边缘按住 I 扒边 + 连按 J 爬回场内';
    }
  }

  setConnectionStatus(connected: boolean, lanUrl?: string): void {
    if (connected) {
      this.netStatusEl.textContent = lanUrl
        ? `🟢 60Hz 权威物理已连 · ${lanUrl}`
        : '🟢 60Hz 权威物理已连接';
    } else {
      this.netStatusEl.textContent = '🟠 连接断开，正在自动重连...';
    }
  }

  setHostBackLobbyVisible(visible: boolean): void {
    this.btnBackLobbyTop.classList.toggle('hidden', !visible);
  }

  updatePerf(fps: number, tick: number): void {
    this.perfPillEl.textContent = `${Math.round(fps)} FPS · Tick ${tick}`;
  }

  updateSelfVitals(
    self: CharacterSnapshot | null,
    scheme: ControlScheme,
    phase: MatchPhase,
    mapState?: MapDynamicSnapshot,
    gameMode?: GameMode,
    props?: InterpolatedProp[]
  ): void {
    if (phase !== this.lastTrackedPhase) {
      if (phase === 'fighting') {
        this.fightStartMs = performance.now();
      }
      if (phase === 'round_intro') {
        this.helpPanel.classList.add('collapsed');
      }
      this.lastTrackedPhase = phase;
    }

    const isTrophyHeist = gameMode === 'trophy_heist';
    const isBrawlBall = gameMode === 'brawl_ball';
    const isRespawningMode =
      (isTrophyHeist || isBrawlBall) && phase === 'fighting' && Boolean(self && self.action === 'dead');

    const showVitals =
      Boolean(self) &&
      (phase === 'round_intro' || phase === 'fighting' || phase === 'podium_brawl') &&
      self?.action !== 'dead';

    this.inMatchHudActive = showVitals;
    this.hudBottom.classList.toggle('hidden', !showVitals);
    this.syncQuickControlsVisibility();

    if (isRespawningMode && self) {
      const rem = (self.respawnTimer ?? (isBrawlBall ? 2.5 : 3.0)).toFixed(1);
      this.contextBanner.textContent = isBrawlBall
        ? `⏳ 重伤倒地！${rem}s 后快速满血返场继续踢球！`
        : `⏳ 阵亡啦！${rem}s 后在己方基地满血复活（带 2s 复活保护）`;
      this.contextBanner.classList.remove('hidden', 'is-gentle');
      return;
    }

    if (!self || !showVitals) {
      this.contextBanner.classList.add('hidden');
      this.contextBanner.classList.remove('is-gentle');
      return;
    }

    const hpPct = Math.max(0, Math.min(100, (self.hp / MAX_HP) * 100));
    const stamPct = Math.max(0, Math.min(100, (self.stamina / MAX_STAMINA) * 100));
    const dizzyPct = Math.max(0, Math.min(100, (self.dizzy / MAX_DIZZY) * 100));

    this.barHp.style.width = `${hpPct.toFixed(1)}%`;
    this.barStamina.style.width = `${stamPct.toFixed(1)}%`;
    this.barDizzy.style.width = `${dizzyPct.toFixed(1)}%`;

    this.numHp.textContent = `${self.hp}/${MAX_HP}`;
    this.numStamina.textContent = String(self.stamina);
    this.numDizzy.textContent = String(self.dizzy);

    // 🔥 Underdog Comeback Buff & 💚 Out-of-Combat Auto-Regen HUD feedback!
    const isUnderdog = Boolean(self.underdogActive);
    const isRegen = Boolean(self.oocRegenActive);
    this.vitalsCard?.classList.toggle('is-underdog', isUnderdog);
    this.barHp.classList.toggle('is-underdog', isUnderdog);
    this.barHp.classList.toggle('is-regen', isRegen);
    if (this.underdogBanner) {
      if (isUnderdog) {
        this.underdogBanner.textContent =
          '🔥 绝境斗气已激活！回体+35% · 攻/摔+22% · 醒+25%';
        this.underdogBanner.classList.remove('hidden', 'is-regen-pill');
      } else if (isRegen) {
        this.underdogBanner.textContent = '💚 脱战喘口气 · 自动回血中 (+8/秒)';
        this.underdogBanner.classList.remove('hidden');
        this.underdogBanner.classList.add('is-regen-pill');
      } else {
        this.underdogBanner.classList.add('hidden');
        this.underdogBanner.classList.remove('is-regen-pill');
      }
    }

    const punchKey = scheme === 'mouse-keyboard' ? '左键' : 'J';
    const grabKey = scheme === 'mouse-keyboard' ? '右键' : 'I';
    const headbuttKey = scheme === 'mouse-keyboard' ? 'Q / 中键' : 'L';
    const mashText = scheme === 'mouse-keyboard' ? '狂点左键' : '连按 J';
    const tapText = scheme === 'mouse-keyboard' ? '连点左键' : '连按 J';

    // Contextual action prompts (quiet left-click office controls + Phase 3 statuses & weapons!)
    let prompt = '';
    let isGentle = false;
    if (self.frozenTimer > 0) {
      prompt = `🧊 被冻住啦 (${self.frozenTimer.toFixed(1)}s)！${mashText} 震碎冰块！（滑入热咖啡可秒解冻）`;
    } else if (self.tasedTimer > 0) {
      prompt = `⚡ 遭电击抽搐 (${self.tasedTimer.toFixed(1)}s)！${mashText} 加速恢复，贴近对手会连电！`;
    } else if (self.chillRatio > 0.25) {
      const pct = Math.round(self.chillRatio * 100);
      prompt = `🥶 落入刺骨冰海 (冻僵 ${pct}%)！${tapText} 扑腾求生，按住 [${grabKey}] 扒冰边！`;
    } else if (self.action === 'ko') {
      prompt = `💫 昏迷瘫软中 (${self.koTimer.toFixed(1)}s)！${mashText} 挣脱提前苏醒！`;
    } else if (self.action === 'whiff_stun') {
      prompt = '😵 滑倒/扑空重摔僵直中！';
    } else if (self.grabKind === 'ledge') {
      const pct = Math.round(self.climbProgress * 100);
      prompt = `🧗 悬崖抓边求生 (${pct}%)！${tapText} 翻身上岸！（上岸瞬间按 [${punchKey}/${headbuttKey}] 可反扑撞人）`;
    } else if (self.grabKind === 'anchor') {
      prompt = mapState?.submarine
        ? '🛟 已死死扒住指挥塔救命护栏！小心被对手撞松手！'
        : '⛓️ 已死死抱紧铁链柱！小心对手头槌/飞踢撞松手！';
    } else if (
      mapState?.blackHole &&
      (mapState.blackHole.phase === 'warning' || mapState.blackHole.phase === 'pulling')
    ) {
      prompt =
        mapState.blackHole.phase === 'pulling'
          ? `🌀 黑洞引力风暴中！快按住 [${grabKey}] 抱紧四周铁链柱或抱住队友！`
          : `🌀 黑洞引力预警！快冲向四周铁链柱按住 [${grabKey}] 抱紧！`;
    } else if (
      mapState?.submarine &&
      mapState.submarine.diveStage >= 1 &&
      self.chillRatio > 0.05
    ) {
      prompt = `🌊 潜艇正在下潜进水！快沿两侧斜坡登上中央指挥塔，按住 [${grabKey}] 扒紧塔顶护栏！`;
    } else if (self.action === 'charge_punch') {
      const pct = Math.round((self.punchCharge ?? 0) * 100);
      prompt = `💥 蓄力重勾拳 ${pct}%！松开 [${punchKey}] 踏步破防重击（震落对手武器）！`;
    } else if (self.action === 'lift' && self.heldWeaponKind) {
      const spec = WEAPON_SPECS[self.heldWeaponKind];
      const pct = Math.round(self.throwCharge * 100);
      const key = scheme === 'mouse-keyboard' ? '松开左键' : '松开 J';
      prompt = `${spec.emoji} ${spec.name} 投掷蓄力 ${pct}%！${key} 砸向对手！`;
    } else if (self.action === 'lift') {
      const pct = Math.round(self.throwCharge * 100);
      const key = scheme === 'mouse-keyboard' ? '松开左键' : '松开 J';
      prompt = `💪 举过头顶蓄力 ${pct}%！${key} 扔下悬崖！`;
    } else if (self.plungerVictimId) {
      prompt = '🪠 马桶搋子吸住对手啦！拽着木柄把人平稳拖向悬崖！';
    } else if (self.hulkTimer > 0) {
      prompt = `☕ 冰美式大力士 Buff (${self.hulkTimer.toFixed(1)}s)！体型+15% · 1.35x 强力击退！`;
    } else if (self.heldWeaponKind) {
      const spec = WEAPON_SPECS[self.heldWeaponKind];
      const useKey = scheme === 'mouse-keyboard' ? '左键使用' : 'J使用';
      const throwKey = scheme === 'mouse-keyboard' ? '右键+左键蓄力扔' : 'I+J蓄力扔';
      const dropKey = scheme === 'mouse-keyboard' ? '轻点右键丢弃' : '轻点I丢弃';
      const ammoStr = spec.category === 'ranged' || spec.category === 'melee' ? ` (余${self.heldWeaponAmmo})` : '';
      const deflectTip =
        self.heldWeaponKind === 'frying_pan' ||
        self.heldWeaponKind === 'keyboard' ||
        self.heldWeaponKind === 'salted_fish'
          ? ' · ⚾可抽飞炸弹/飞来道具'
          : '';
      prompt = `${spec.emoji} 手持【${spec.name}】${ammoStr} · ${useKey}${deflectTip} · ${throwKey} · ${dropKey}`;
    } else if (self.grabKind === 'prop' && self.grabTargetId && isBrawlBall) {
      const ball = props?.find((p) => p.id === self.grabTargetId && p.kind === 'shock_ball');
      if (ball) {
        const rem = Math.max(0, 3.5 * (1 - (ball.shockChargeRatio ?? 0)));
        const enemyGoalLabel = self.teamId === 1 ? '🔴左侧红门' : '🔵右侧蓝门';
        prompt = `⚡ 抱球冲刺中！距离过载自爆还剩 ${rem.toFixed(1)}s！长按 [${punchKey}] 蓄力朝【${enemyGoalLabel}】抛射！`;
      } else {
        prompt = `🤝 已抓住目标！长按 [${punchKey}] 蓄力投掷！`;
      }
    } else if (self.grabKind === 'prop' && self.grabTargetId && isTrophyHeist) {
      const grabbed = props?.find((p) => p.id === self.grabTargetId);
      const myTeamName = self.teamId === 1 ? '🔵蓝队打卡圈' : '🔴红队打卡圈';
      if (grabbed?.kind === 'golden_trophy') {
        if (self.coopCarry) {
          prompt = `🤝 合力狂奔中！(0.92x 移速 · 体力消耗减半) 快冲向【${myTeamName}】+2 分！`;
        } else if (grabbed.tugOfWar) {
          prompt = `💪 红蓝拔河角力中！快叫队友飞踢/头槌打松敌军！`;
        } else {
          prompt = `🏆 独自拖金杯 (0.48x 慢速)！呼唤队友按住 [${grabKey}] 合力狂奔 → 送回【${myTeamName}】`;
        }
      } else if (grabbed?.kind === 'slacker_pouch') {
        prompt = `🧧 搬运福袋 (+1分)！送回【${myTeamName}】，按住 [${grabKey}]+长按 [${punchKey}] 可抛传！`;
      } else {
        const key = scheme === 'mouse-keyboard' ? '长按左键' : '长按 J';
        prompt = `🤝 已抓住目标！${key} 可举过头顶蓄力投掷！`;
      }
    } else if (self.grabKind === 'character' && self.grabbingAwake) {
      prompt = `🤼 揪住衣领！轻点 [${punchKey}] 捣拳揍脸 · 按 [${headbuttKey}] 过肩背摔！`;
    } else if (self.grabKind === 'character' || self.grabKind === 'prop') {
      const key = scheme === 'mouse-keyboard' ? '长按左键' : '长按 J';
      prompt = `🤝 已抓住目标！${key} 可举过头顶蓄力投掷！`;
    } else if (self.immuneTimer > 0) {
      prompt = `🛡️ 复活无敌保护 (${self.immuneTimer.toFixed(1)}s)`;
    } else if (phase === 'round_intro' && isBrawlBall) {
      isGentle = true;
      const enemyGoalLabel = self.teamId === 1 ? '🔴左侧红门' : '🔵右侧蓝门';
      prompt = `⚽ 电球贴士：冲刺飞踢触发🔥超级重炮爆射！按住 [${grabKey}] 抱球跑 3.5s 会⚡过载自爆，快把电球轰进【${enemyGoalLabel}】！`;
    } else if (phase === 'round_intro' && isTrophyHeist) {
      isGentle = true;
      prompt = `🏆 抢杯贴士：按住 [${grabKey}] 搬运金杯(+2)或福袋(+1)，2名同队队友同抓金杯触发【合力狂奔】！`;
    } else if (phase === 'round_intro') {
      isGentle = true;
      prompt = `💡 新手贴士：轻点 [${punchKey}] 快拳 / 长按 [${punchKey}] 蓄力重拳，落崖按住 [${grabKey}] + ${tapText} 静音爬回！`;
    } else if (phase === 'fighting' && performance.now() - this.fightStartMs < 9000) {
      isGentle = true;
      prompt = `💡 靠近道具按 [${grabKey}] 拾取，翻滚前0.2s无敌触发✨极限闪避，崖边按 E 可👟踩手！（按 H 收起键位栏）`;
    }

    if (prompt) {
      this.contextBanner.textContent = prompt;
      this.contextBanner.classList.toggle('is-gentle', isGentle);
      this.contextBanner.classList.remove('hidden');
    } else {
      this.contextBanner.classList.add('hidden');
      this.contextBanner.classList.remove('is-gentle');
    }
  }

  updateProximityPrompts(
    selfChar: InterpolatedCharacter | null,
    characters: InterpolatedCharacter[],
    props: InterpolatedProp[],
    scheme: ControlScheme,
    camera: THREE.Camera,
    vw: number,
    vh: number,
    hideAll = false,
    mapId?: MapId,
    mapState?: MapDynamicSnapshot,
    trophyGoalZones?: TrophyGoalZoneSnapshot[],
    charactersForCheck?: InterpolatedCharacter[]
  ): void {
    void charactersForCheck;
    const aliveAwake =
      !hideAll &&
      Boolean(selfChar) &&
      selfChar!.snap.action !== 'dead' &&
      selfChar!.snap.action !== 'ko' &&
      selfChar!.snap.action !== 'frozen' &&
      selfChar!.snap.action !== 'tased';

    // -1. Trophy Heist Home-Goal Floating Arrow Guide when carrying a Trophy or Pouch!
    const carryingTrophy =
      aliveAwake &&
      selfChar &&
      selfChar.snap.grabKind === 'prop' &&
      selfChar.snap.grabTargetId &&
      props.some((p) => p.id === selfChar.snap.grabTargetId && isTrophyPropKind(p.kind));
    if (carryingTrophy && selfChar && trophyGoalZones && trophyGoalZones.length === 2) {
      const myTeam = selfChar.snap.teamId === 1 ? 1 : 0;
      const myGoal = trophyGoalZones.find((z) => z.teamId === myTeam);
      if (myGoal) {
        this.projVec.set(myGoal.x, myGoal.y + 1.95, myGoal.z).project(camera);
        if (this.projVec.z <= 1) {
          const sx = Math.max(85, Math.min(vw - 85, (this.projVec.x * 0.5 + 0.5) * vw));
          const sy = Math.max(92, Math.min(vh - 92, (-this.projVec.y * 0.5 + 0.5) * vh));
          this.goalGuideEl.style.display = 'block';
          this.goalGuideEl.style.transform = `translate(-50%, -100%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
          this.goalGuideEl.classList.toggle('is-red', myTeam === 0);
          this.goalGuideEl.classList.toggle('is-blue', myTeam === 1);
          this.goalGuideEl.textContent =
            myTeam === 0 ? '⬇ 送进红队打卡圈！' : '⬇ 送进蓝队打卡圈！';
        } else {
          this.goalGuideEl.style.display = 'none';
        }
      }
    } else {
      this.goalGuideEl.style.display = 'none';
    }

    // 0. Black Hole Anchor Pillar 3D Proximity Bubble during warning & pulling!
    const bhPhase = mapState?.blackHole?.phase;
    const showAnchorHint =
      aliveAwake &&
      mapId === 'black_hole' &&
      (bhPhase === 'warning' || bhPhase === 'pulling') &&
      selfChar!.snap.grabKind !== 'anchor';

    if (showAnchorHint && selfChar) {
      let bestAnchor: { x: number; z: number } | null = null;
      let bestDist = 7.2;
      for (const a of BLACK_HOLE_ANCHOR_POSITIONS) {
        const d = Math.hypot(a.x - selfChar.pos.x, a.z - selfChar.pos.z);
        if (d < bestDist) {
          bestDist = d;
          bestAnchor = a;
        }
      }
      if (bestAnchor) {
        this.projVec
          .set(bestAnchor.x, BLACK_HOLE_ANCHOR_HEIGHT + 0.52, bestAnchor.z)
          .project(camera);
        if (this.projVec.z <= 1) {
          const sx = (this.projVec.x * 0.5 + 0.5) * vw;
          const sy = (-this.projVec.y * 0.5 + 0.5) * vh;
          this.anchorPromptEl.style.display = 'flex';
          this.anchorPromptEl.style.transform = `translate(-50%, -100%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
          this.anchorPromptEl.classList.toggle('in-range', bestDist <= 1.9);
          this.anchorPromptEl.innerHTML = `⛓️ 按住 <kbd>${scheme === 'mouse-keyboard' ? '右键' : 'I'}</kbd> 抱紧铁链柱！`;
        } else {
          this.anchorPromptEl.style.display = 'none';
        }
      } else {
        this.anchorPromptEl.style.display = 'none';
      }
    } else {
      this.anchorPromptEl.style.display = 'none';
    }

    const canInteract =
      aliveAwake &&
      !selfChar!.snap.heldWeaponKind &&
      selfChar!.snap.grabKind === 'none';

    if (!canInteract || !selfChar) {
      this.weaponPromptEl.style.display = 'none';
      this.koPromptEl.style.display = 'none';
      this.trophyPromptEl.style.display = 'none';
      return;
    }

    const grabKey = scheme === 'mouse-keyboard' ? '右键' : 'I';
    const punchKey = scheme === 'mouse-keyboard' ? '左键' : 'J';

    // 0.5. Closest Golden Trophy / Slacker Pouch interaction prompt!
    let bestTrophy: InterpolatedProp | null = null;
    let bestTrophyDist = 3.8;
    for (const prop of props) {
      if (!isTrophyPropKind(prop.kind)) continue;
      const d = Math.hypot(prop.pos.x - selfChar.pos.x, prop.pos.z - selfChar.pos.z);
      if (d < bestTrophyDist) {
        bestTrophyDist = d;
        bestTrophy = prop;
      }
    }
    if (bestTrophy) {
      this.projVec.set(bestTrophy.pos.x, bestTrophy.pos.y + 1.25, bestTrophy.pos.z).project(camera);
      if (this.projVec.z <= 1) {
        const sx = (this.projVec.x * 0.5 + 0.5) * vw;
        const sy = (-this.projVec.y * 0.5 + 0.5) * vh;
        const isGold = bestTrophy.kind === 'golden_trophy';
        const allyDragging =
          isGold &&
          characters.some(
            (c) =>
              c.id !== selfChar.id &&
              c.snap.teamId === selfChar.snap.teamId &&
              c.snap.grabKind === 'prop' &&
              c.snap.grabTargetId === bestTrophy!.id
          );
        this.trophyPromptEl.style.display = 'flex';
        this.trophyPromptEl.style.transform = `translate(-50%, -100%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
        this.trophyPromptEl.classList.toggle('in-range', bestTrophyDist <= 2.1);
        this.trophyPromptEl.classList.toggle('is-coop', allyDragging);
        this.trophyPromptEl.innerHTML = allyDragging
          ? `🤝 按住 <kbd>${grabKey}</kbd> 合力抬杯狂奔！`
          : isGold
            ? `按住 <kbd>${grabKey}</kbd> 搬运金杯 (+2分 · 双人合力飞快!)`
            : `按住 <kbd>${grabKey}</kbd> 搬运福袋 (+1分 · 可抛传!)`;
      } else {
        this.trophyPromptEl.style.display = 'none';
      }
    } else {
      this.trophyPromptEl.style.display = 'none';
    }

    // 1. Closest pickupable ground weapon
    let bestWeapon: InterpolatedProp | null = null;
    let bestWeaponDist = 2.65;
    for (const prop of props) {
      if (!isWeaponPropKind(prop.kind)) continue;
      if (prop.heldById || prop.attachedToId === selfChar.id) continue;
      const dy = Math.abs(prop.pos.y - selfChar.pos.y);
      if (dy > 1.8) continue;
      const d = Math.hypot(prop.pos.x - selfChar.pos.x, prop.pos.z - selfChar.pos.z);
      if (d < bestWeaponDist) {
        bestWeaponDist = d;
        bestWeapon = prop;
      }
    }

    if (bestWeapon && isWeaponPropKind(bestWeapon.kind)) {
      this.projVec.set(bestWeapon.pos.x, bestWeapon.pos.y + 0.88, bestWeapon.pos.z).project(camera);
      if (this.projVec.z <= 1) {
        const sx = (this.projVec.x * 0.5 + 0.5) * vw;
        const sy = (-this.projVec.y * 0.5 + 0.5) * vh;
        const spec = WEAPON_SPECS[bestWeapon.kind];
        this.weaponPromptEl.style.display = 'flex';
        this.weaponPromptEl.style.transform = `translate(-50%, -100%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
        this.weaponPromptEl.classList.toggle('in-range', bestWeaponDist <= 1.85);
        this.weaponPromptEl.innerHTML = `按 <kbd>${grabKey}</kbd> 拾取 <strong>${spec.emoji}${spec.name}</strong>`;
      } else {
        this.weaponPromptEl.style.display = 'none';
      }
    } else {
      this.weaponPromptEl.style.display = 'none';
    }

    // 2. Closest KO'd / stunned opponent to grab & throw
    let bestKo: InterpolatedCharacter | null = null;
    let bestKoDist = 2.9;
    for (const ch of characters) {
      if (ch.id === selfChar.id || ch.snap.action === 'dead') continue;
      if (ch.snap.action !== 'ko' && ch.snap.action !== 'whiff_stun') continue;
      const dy = Math.abs(ch.pos.y - selfChar.pos.y);
      if (dy > 2.0) continue;
      const d = Math.hypot(ch.pos.x - selfChar.pos.x, ch.pos.z - selfChar.pos.z);
      if (d < bestKoDist) {
        bestKoDist = d;
        bestKo = ch;
      }
    }

    if (bestKo) {
      this.projVec.set(bestKo.pos.x, bestKo.pos.y + 1.95, bestKo.pos.z).project(camera);
      if (this.projVec.z <= 1) {
        const sx = (this.projVec.x * 0.5 + 0.5) * vw;
        const sy = (-this.projVec.y * 0.5 + 0.5) * vh;
        this.koPromptEl.style.display = 'flex';
        this.koPromptEl.style.transform = `translate(-50%, -100%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
        this.koPromptEl.classList.toggle('in-range', bestKoDist <= 1.65);
        this.koPromptEl.innerHTML = `按住 <kbd>${grabKey}</kbd> 抓起 → 长按 <kbd>${punchKey}</kbd> 扔出场！`;
      } else {
        this.koPromptEl.style.display = 'none';
      }
    } else {
      this.koPromptEl.style.display = 'none';
    }
  }

  updateWorldTags(
    characters: InterpolatedCharacter[],
    localPlayerId: string | null,
    camera: THREE.Camera,
    vw: number,
    vh: number,
    hideAll = false,
    matchPointIds?: Set<string>,
    props?: InterpolatedProp[]
  ): void {
    const activeIds = new Set<string>();

    for (const ch of characters) {
      activeIds.add(ch.id);
      let tag = this.tags.get(ch.id);
      if (!tag) {
        tag = this.createTag(ch.snap.name, ch.id === localPlayerId);
        this.tags.set(ch.id, tag);
      }

      if (hideAll || ch.snap.action === 'dead') {
        tag.root.style.display = 'none';
        continue;
      }

      this.projVec.set(ch.pos.x, ch.pos.y + 1.28, ch.pos.z).project(camera);
      if (this.projVec.z > 1) {
        tag.root.style.display = 'none';
        continue;
      }

      const sx = (this.projVec.x * 0.5 + 0.5) * vw;
      const sy = (-this.projVec.y * 0.5 + 0.5) * vh;

      tag.root.style.display = 'flex';
      tag.root.style.transform = `translate(-50%, -100%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
      tag.name.textContent = ch.id === localPlayerId ? `${ch.snap.name} (你)` : ch.snap.name;
      const miniHpPct = Math.max(0, Math.min(100, (ch.snap.hp / MAX_HP) * 100));
      const miniDizzyPct = Math.max(0, Math.min(100, (ch.snap.dizzy / MAX_DIZZY) * 100));
      tag.hpFill.style.width = `${miniHpPct.toFixed(1)}%`;
      tag.dizzyFill.style.width = `${miniDizzyPct.toFixed(1)}%`;
      tag.hpFill.classList.toggle('is-underdog', Boolean(ch.snap.underdogActive));

      const isMatchPointBoss = Boolean(matchPointIds && matchPointIds.has(ch.id));
      tag.bossBadge.style.display = isMatchPointBoss ? 'inline-flex' : 'none';

      // Team color badge above head in team modes!
      if (ch.snap.teamId !== null && TEAM_META[ch.snap.teamId]) {
        const tm = TEAM_META[ch.snap.teamId];
        tag.teamBadge.style.display = 'inline-block';
        tag.teamBadge.textContent = tm.shortName;
        tag.teamBadge.style.background = tm.color;
      } else {
        tag.teamBadge.style.display = 'none';
      }

      if (ch.snap.frozenTimer > 0) {
        tag.chip.style.display = 'block';
        tag.chip.textContent = `🧊 冰冻 ${ch.snap.frozenTimer.toFixed(1)}s`;
      } else if (ch.snap.tasedTimer > 0) {
        tag.chip.style.display = 'block';
        tag.chip.textContent = `⚡ 麻痹 ${ch.snap.tasedTimer.toFixed(1)}s`;
      } else if (ch.snap.chillRatio > 0.25) {
        tag.chip.style.display = 'block';
        tag.chip.textContent = `🥶 冻僵 ${Math.round(ch.snap.chillRatio * 100)}%`;
      } else if (ch.snap.hulkTimer > 0) {
        tag.chip.style.display = 'block';
        tag.chip.textContent = `☕ 大力士 ${ch.snap.hulkTimer.toFixed(1)}s`;
      } else if (ch.snap.action === 'ko') {
        tag.chip.style.display = 'block';
        tag.chip.textContent = `💫 昏迷 ${ch.snap.koTimer.toFixed(1)}s`;
      } else if (ch.snap.immuneTimer > 0) {
        tag.chip.style.display = 'block';
        tag.chip.textContent = '🛡️ 防晕';
      } else if (ch.snap.grabKind === 'ledge') {
        tag.chip.style.display = 'block';
        tag.chip.textContent = '🧗 抓边中';
      } else if (ch.snap.grabKind === 'anchor') {
        tag.chip.style.display = 'block';
        tag.chip.textContent = '⛓️ 抱柱求生';
      } else if (ch.snap.coopCarry) {
        tag.chip.style.display = 'block';
        tag.chip.textContent = '🤝 合力狂奔!';
      } else if (ch.snap.grabKind === 'prop' && ch.snap.grabTargetId && props) {
        const gp = props.find((p) => p.id === ch.snap.grabTargetId);
        if (gp?.kind === 'golden_trophy') {
          tag.chip.style.display = 'block';
          tag.chip.textContent = '🏆 搬金杯';
        } else if (gp?.kind === 'slacker_pouch') {
          tag.chip.style.display = 'block';
          tag.chip.textContent = '🧧 搬福袋';
        } else {
          tag.chip.style.display = 'none';
        }
      } else if (ch.snap.heldWeaponKind) {
        const spec = WEAPON_SPECS[ch.snap.heldWeaponKind];
        tag.chip.style.display = 'block';
        tag.chip.textContent = `${spec.emoji} ${spec.name}`;
      } else if (ch.snap.underdogActive) {
        tag.chip.style.display = 'block';
        tag.chip.textContent = '🔥 绝境斗气';
      } else {
        tag.chip.style.display = 'none';
      }
    }

    for (const [id, tag] of this.tags.entries()) {
      if (!activeIds.has(id)) {
        tag.root.remove();
        this.tags.delete(id);
      }
    }
  }

  private createTag(name: string, isSelf: boolean): TagElements {
    const root = document.createElement('div');
    root.className = 'char-tag';

    const bossBadge = document.createElement('div');
    bossBadge.className = 'char-boss-badge';
    bossBadge.textContent = '🎯 赛点大魔王';
    bossBadge.style.display = 'none';

    const chip = document.createElement('div');
    chip.className = 'char-state-chip';
    chip.style.display = 'none';

    const nameRow = document.createElement('div');
    nameRow.className = 'char-name-row';

    const teamBadge = document.createElement('span');
    teamBadge.className = 'char-team-badge';
    teamBadge.style.display = 'none';

    const nameEl = document.createElement('div');
    nameEl.className = `char-name ${isSelf ? 'is-self' : ''}`;
    nameEl.textContent = name;

    nameRow.append(teamBadge, nameEl);

    const bars = document.createElement('div');
    bars.className = 'char-mini-bars';

    const hpTrack = document.createElement('div');
    hpTrack.className = 'mini-track';
    const hpFill = document.createElement('div');
    hpFill.className = 'mini-hp';
    hpTrack.appendChild(hpFill);

    const dizzyTrack = document.createElement('div');
    dizzyTrack.className = 'mini-track';
    const dizzyFill = document.createElement('div');
    dizzyFill.className = 'mini-dizzy';
    dizzyTrack.appendChild(dizzyFill);

    bars.append(hpTrack, dizzyTrack);
    root.append(bossBadge, chip, nameRow, bars);
    this.worldOverlay.appendChild(root);

    return { root, bossBadge, teamBadge, name: nameEl, hpFill, dizzyFill, chip };
  }
}
