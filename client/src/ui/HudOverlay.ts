import * as THREE from 'three';
import { TEAM_META, WEAPON_SPECS } from '@shared/constants';
import type { CharacterSnapshot, ControlScheme, MatchPhase } from '@shared/protocol';
import type { InterpolatedCharacter } from '../net/NetClient';

interface TagElements {
  root: HTMLDivElement;
  teamBadge: HTMLSpanElement;
  name: HTMLDivElement;
  hpFill: HTMLDivElement;
  dizzyFill: HTMLDivElement;
  chip: HTMLDivElement;
}

const MOUSE_KB_GUIDE: [string, string][] = [
  ['摇摆移动', 'W A S D'],
  ['冲刺加速', '按住 Shift'],
  ['跳跃 / 爬墙', 'Space'],
  ['左右挥拳', '鼠标左键'],
  ['飞踢 / 踢击', '空中 E'],
  ['猛磕头槌', 'Q / 中键'],
  ['前扑翻滚', 'C / Ctrl'],
  ['抓取 / 攀爬', '按住右键'],
  ['举高蓄力扔', '右键+左键'],
  ['昏迷挣脱', '狂按 Space'],
];

const PURE_KB_GUIDE: [string, string][] = [
  ['摇摆移动', 'W A S D'],
  ['冲刺加速', '按住 Shift'],
  ['跳跃 / 爬墙', 'Space'],
  ['左右挥拳', 'J'],
  ['飞踢 / 踢击', '空中K / K'],
  ['猛磕头槌', 'L'],
  ['前扑翻滚', 'U'],
  ['抓取 / 攀爬', '按住 I'],
  ['举高蓄力扔', 'I + 长按 J'],
  ['昏迷挣脱', '狂按 Space'],
];

export class HudOverlay {
  private netStatusEl = document.getElementById('net-status')!;
  private perfPillEl = document.getElementById('perf-pill')!;
  private btnScheme = document.getElementById('btn-scheme') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnBackLobbyTop = document.getElementById('btn-back-lobby-top') as HTMLButtonElement;
  private btnHelp = document.getElementById('btn-help') as HTMLButtonElement;
  private helpPanel = document.getElementById('help-panel')!;
  private helpModeBadge = document.getElementById('help-mode-badge')!;
  private helpGrid = document.getElementById('help-grid')!;
  private contextBanner = document.getElementById('context-banner')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private barHp = document.getElementById('bar-hp')!;
  private barStamina = document.getElementById('bar-stamina')!;
  private barDizzy = document.getElementById('bar-dizzy')!;
  private numHp = document.getElementById('num-hp')!;
  private numStamina = document.getElementById('num-stamina')!;
  private numDizzy = document.getElementById('num-dizzy')!;
  private worldOverlay = document.getElementById('world-overlay')!;

  private tags = new Map<string, TagElements>();
  private projVec = new THREE.Vector3();

  constructor(callbacks: {
    initialMuted?: boolean;
    onToggleScheme: () => ControlScheme;
    onToggleMute: () => boolean;
    onReturnLobby: () => void;
  }) {
    this.renderGuide('mouse-keyboard');
    this.renderMuteState(Boolean(callbacks.initialMuted));

    this.btnScheme.addEventListener('click', () => {
      const next = callbacks.onToggleScheme();
      this.renderGuide(next);
    });

    this.btnMute.addEventListener('click', () => {
      const muted = callbacks.onToggleMute();
      this.renderMuteState(muted);
    });

    this.btnBackLobbyTop.addEventListener('click', () => {
      callbacks.onReturnLobby();
    });

    this.btnHelp.addEventListener('click', () => {
      this.helpPanel.classList.toggle('collapsed');
    });
  }

  private renderMuteState(muted: boolean): void {
    this.btnMute.textContent = muted ? '🔇 已静音' : '🔊 音效开';
    this.btnMute.classList.toggle('is-muted', muted);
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
    phase: MatchPhase
  ): void {
    const showVitals =
      Boolean(self) &&
      (phase === 'round_intro' || phase === 'fighting' || phase === 'podium_brawl') &&
      self?.action !== 'dead';

    this.hudBottom.classList.toggle('hidden', !showVitals);

    if (!self || !showVitals) {
      this.contextBanner.classList.add('hidden');
      return;
    }

    this.barHp.style.width = `${Math.max(0, Math.min(100, self.hp))}%`;
    this.barStamina.style.width = `${Math.max(0, Math.min(100, self.stamina))}%`;
    this.barDizzy.style.width = `${Math.max(0, Math.min(100, self.dizzy))}%`;

    this.numHp.textContent = String(self.hp);
    this.numStamina.textContent = String(self.stamina);
    this.numDizzy.textContent = String(self.dizzy);

    // Contextual action prompts (Phase 3 statuses & weapons included!)
    let prompt = '';
    if (self.frozenTimer > 0) {
      prompt = `🧊 已被冻成冰块 (${self.frozenTimer.toFixed(1)}s)！小心被一推就滑下深渊！`;
    } else if (self.tasedTimer > 0) {
      prompt = `⚡ 遭电击高频抽搐麻痹 (${self.tasedTimer.toFixed(1)}s)！`;
    } else if (self.chillRatio > 0.25) {
      const pct = Math.round(self.chillRatio * 100);
      prompt = `🥶 落入刺骨冰海！体力急速流失，冻僵进度 ${pct}%！快扒冰边爬上去！`;
    } else if (self.action === 'ko') {
      prompt = `💫 昏迷瘫软中 (${self.koTimer.toFixed(1)}s)！狂按 Space / J 挣脱提前苏醒！`;
    } else if (self.action === 'whiff_stun') {
      prompt = '😵 滑倒/扑空重摔僵直中！';
    } else if (self.grabKind === 'ledge') {
      const pct = Math.round(self.climbProgress * 100);
      prompt = `🧗 悬崖抓边求生 (${pct}%)！连按 Space 翻身上岸！`;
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
      prompt = '🪠 马桶搋子吸住对手啦！拽着木柄把人一路拖下悬崖！';
    } else if (self.hulkTimer > 0) {
      prompt = `☕ 冰美式大力士 Buff (${self.hulkTimer.toFixed(1)}s)！体型+15% · 双倍击飞冲量！`;
    } else if (self.heldWeaponKind) {
      const spec = WEAPON_SPECS[self.heldWeaponKind];
      const useKey = scheme === 'mouse-keyboard' ? '左键使用' : 'J使用';
      const throwKey = scheme === 'mouse-keyboard' ? '右键+左键蓄力扔' : 'I+J蓄力扔';
      const dropKey = scheme === 'mouse-keyboard' ? '轻点右键丢弃' : '轻点I丢弃';
      const ammoStr = spec.category === 'ranged' || spec.category === 'melee' ? ` (余${self.heldWeaponAmmo})` : '';
      prompt = `${spec.emoji} 手持【${spec.name}】${ammoStr} · ${useKey} · ${throwKey} · ${dropKey}`;
    } else if (self.grabKind === 'character' || self.grabKind === 'prop') {
      const key = scheme === 'mouse-keyboard' ? '长按左键' : '长按 J';
      prompt = `🤝 已抓住目标！${key} 可举过头顶蓄力投掷！`;
    } else if (self.immuneTimer > 0) {
      prompt = `🛡️ 苏醒免晕保护 (${self.immuneTimer.toFixed(1)}s)`;
    }

    if (prompt) {
      this.contextBanner.textContent = prompt;
      this.contextBanner.classList.remove('hidden');
    } else {
      this.contextBanner.classList.add('hidden');
    }
  }

  updateWorldTags(
    characters: InterpolatedCharacter[],
    localPlayerId: string | null,
    camera: THREE.Camera,
    vw: number,
    vh: number,
    hideAll = false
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
      tag.hpFill.style.width = `${ch.snap.hp}%`;
      tag.dizzyFill.style.width = `${ch.snap.dizzy}%`;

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
      } else if (ch.snap.heldWeaponKind) {
        const spec = WEAPON_SPECS[ch.snap.heldWeaponKind];
        tag.chip.style.display = 'block';
        tag.chip.textContent = `${spec.emoji} ${spec.name}`;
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
    root.append(chip, nameRow, bars);
    this.worldOverlay.appendChild(root);

    return { root, teamBadge, name: nameEl, hpFill, dizzyFill, chip };
  }
}
