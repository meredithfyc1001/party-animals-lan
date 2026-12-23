import {
  BRAWL_BALL_GOAL_OPTIONS,
  MAP_CATALOG,
  MAX_ROOM_PLAYERS,
  MIN_ROOM_PLAYERS,
  MUTATOR_BY_ID,
  SPECTATOR_THROW_COOLDOWN,
  SURVIVAL_CROWN_OPTIONS,
  TEAM_META,
  TROPHY_SCORE_OPTIONS,
} from '@shared/constants';
import {
  COSMETIC_BY_ID,
  COSMETIC_CATALOG,
  COSMETIC_SLOTS,
  GACHA_MULTI_COST,
  GACHA_SINGLE_COST,
  RARITY_META,
  SPECIES_LIST,
  SPECIES_PALETTES,
  type CosmeticLoadout,
  type CosmeticRarity,
  type CosmeticSlot,
  type SpeciesId,
} from '@shared/cosmetics';
import type {
  FacialExpression,
  GameMode,
  MapDynamicSnapshot,
  MapId,
  MapSelection,
  MatchPhase,
  MutatorId,
  RoomStateSnapshot,
  SpectatorItemKind,
} from '@shared/protocol';
import { WardrobeStage3D } from './WardrobeStage3D';
import {
  PRESET_SLOT_COUNT,
  WARDROBE_V2_BONUS_BISCUITS,
  WardrobeStore,
  type GachaPullResult,
  type OutfitPreset,
} from './WardrobeStore';

const STORAGE_NICKNAME_KEY = 'party_animals_nickname';

export type LobbyTabId = 'room' | 'wardrobe' | 'gacha';

export interface LobbyAndMatchCallbacks {
  onChangeNickname: (name: string) => void;
  onChangeCosmetics: (species: SpeciesId, loadout: CosmeticLoadout) => void;
  onUpdateConfig: (patch: {
    mode?: GameMode;
    mapId?: MapId;
    mapSelection?: MapSelection;
    crownsToWin?: number;
    chaosEnabled?: boolean;
  }) => void;
  onAddBot: () => void;
  onRemoveBot: (botId?: string) => void;
  onSetTeam: (teamId: number, targetId?: string) => void;
  onSetReady: (ready: boolean) => void;
  onSetSpectating: (spectating: boolean) => void;
  onStartMatch: () => void;
  onPlayAgain: () => void;
  onReturnLobby: () => void;
  onSelectSpectatorItem: (item: SpectatorItemKind) => void;
  onPlayUiSfx?: (
    kind: 'click' | 'random' | 'purchase' | 'gacha_crank' | 'gacha_reveal',
    rarity?: CosmeticRarity
  ) => void;
}

export class LobbyAndMatchUI {
  private lobbyOverlay = document.getElementById('lobby-overlay')!;
  private lobbyTabsEl = document.getElementById('lobby-tabs')!;
  private lobbyTabRoom = document.getElementById('lobby-tab-room')!;
  private lobbyTabStudio = document.getElementById('lobby-tab-studio')!;
  private showcaseCanvas = document.getElementById('showcase-canvas') as HTMLCanvasElement;
  private showcaseBadge = document.getElementById('showcase-badge')!;
  private btnShowcaseReset = document.getElementById('btn-showcase-reset') as HTMLButtonElement;
  private showcasePreviewBar = document.getElementById('showcase-preview-bar')!;
  private showcasePreviewText = document.getElementById('showcase-preview-text')!;
  private btnPreviewBuyAll = document.getElementById('btn-preview-buy-all') as HTMLButtonElement;
  private btnPreviewReset = document.getElementById('btn-preview-reset') as HTMLButtonElement;
  private studioBiscuitsChip = document.getElementById('studio-biscuits-chip')!;

  private wardrobeStageControls = document.getElementById('wardrobe-stage-controls')!;
  private gachaStageControls = document.getElementById('gacha-stage-controls')!;
  private studioWardrobePanel = document.getElementById('studio-wardrobe-panel')!;
  private studioGachaPanel = document.getElementById('studio-gacha-panel')!;
  private exprSelector = document.getElementById('expr-selector')!;
  private btnPreviewRun = document.getElementById('btn-preview-run') as HTMLButtonElement;
  private btnRandomOutfit = document.getElementById('btn-random-outfit') as HTMLButtonElement;
  private btnBackToRoom1 = document.getElementById('btn-back-to-room-1') as HTMLButtonElement;
  private btnBackToRoom2 = document.getElementById('btn-back-to-room-2') as HTMLButtonElement;

  private speciesGrid = document.getElementById('species-grid')!;
  private presetsGrid = document.getElementById('wardrobe-presets-grid')!;
  private slotTabsEl = document.getElementById('cosmetic-slot-tabs')!;
  private cosmeticGrid = document.getElementById('cosmetic-grid')!;
  private wardrobeUnlockCounter = document.getElementById('wardrobe-unlock-counter')!;

  private btnGachaSingle = document.getElementById('btn-gacha-single') as HTMLButtonElement;
  private btnGachaMulti = document.getElementById('btn-gacha-multi') as HTMLButtonElement;
  private gachaProgressText = document.getElementById('gacha-progress-text')!;
  private gachaProgressFill = document.getElementById('gacha-progress-fill')!;
  private gachaResultsBox = document.getElementById('gacha-results-box')!;

  private roomMyPetEmoji = document.getElementById('room-my-pet-emoji')!;
  private roomMyPetName = document.getElementById('room-my-pet-name')!;
  private roomMyPetSub = document.getElementById('room-my-pet-sub')!;
  private btnQuickWardrobe = document.getElementById('btn-quick-wardrobe') as HTMLButtonElement;
  private btnQuickGacha = document.getElementById('btn-quick-gacha') as HTMLButtonElement;

  private inviteUrlEl = document.getElementById('lobby-invite-url')!;
  private btnCopyLink = document.getElementById('btn-copy-link') as HTMLButtonElement;
  private inputNickname = document.getElementById('input-nickname') as HTMLInputElement;
  private btnSaveName = document.getElementById('btn-save-name') as HTMLButtonElement;
  private rosterCountLabel = document.getElementById('roster-count-label')!;
  private btnToggleSpectator = document.getElementById('btn-toggle-spectator') as HTMLButtonElement;
  private hostBotControls = document.getElementById('host-bot-controls')!;
  private btnAddBot = document.getElementById('btn-add-bot') as HTMLButtonElement;
  private btnRemBot = document.getElementById('btn-rem-bot') as HTMLButtonElement;
  private teamFfTip = document.getElementById('team-ff-tip')!;
  private rosterList = document.getElementById('roster-list')!;
  private hostTagMode = document.getElementById('host-tag-mode')!;
  private modeSelector = document.getElementById('mode-selector')!;
  private targetScoreLabel = document.getElementById('target-score-label')!;
  private crownSelector = document.getElementById('crown-selector')!;
  private btnChaosToggle = document.getElementById('btn-chaos-toggle') as HTMLButtonElement;
  private mapSelector = document.getElementById('map-selector')!;
  private btnLobbyPrimary = document.getElementById('btn-lobby-primary') as HTMLButtonElement;
  private lobbyHint = document.getElementById('lobby-hint')!;

  private scoreboardBar = document.getElementById('scoreboard-bar')!;
  private matchBanner = document.getElementById('match-banner')!;
  private matchBannerSub = document.getElementById('match-banner-sub')!;
  private matchBannerMain = document.getElementById('match-banner-main')!;
  private matchBannerMutator = document.getElementById('match-banner-mutator')!;

  private spectatorHud = document.getElementById('spectator-hud')!;
  private specStreakBadge = document.getElementById('spec-streak-badge');
  private specCdBadge = document.getElementById('spec-cd-badge')!;
  private specCdFill = document.getElementById('spec-cd-fill')!;
  private specItemButtons = Array.from(
    document.querySelectorAll<HTMLButtonElement>('.spec-item-btn')
  );

  private photoOverlay = document.getElementById('photo-overlay')!;
  private shutterFlash = document.getElementById('shutter-flash')!;
  private photoChampionTitle = document.getElementById('photo-champion-title')!;
  private polaroidImg = document.getElementById('polaroid-img') as HTMLImageElement;
  private polaroidCaption = document.getElementById('polaroid-caption')!;
  private awardsGrid = document.getElementById('awards-grid')!;
  private rewardsList = document.getElementById('rewards-list')!;
  private btnPlayAgain = document.getElementById('btn-play-again') as HTMLButtonElement;
  private btnReturnLobby = document.getElementById('btn-return-lobby') as HTMLButtonElement;
  private photoWaitText = document.getElementById('photo-wait-text')!;

  private biscuitPill = document.getElementById('biscuit-pill')!;
  private toastPill = document.getElementById('toast-pill')!;

  public readonly wardrobeStore = new WardrobeStore();
  private stage3d: WardrobeStage3D;

  private activeTab: LobbyTabId = 'room';
  private activeSlot: CosmeticSlot = 'BodyMaterial';
  private previewOverrides: Partial<CosmeticLoadout> = {};
  private previewRunning = false;
  private lastGachaResults: GachaPullResult[] = [];
  private isLobbyVisible = true;

  private toastTimer: number | null = null;
  private currentRoom: RoomStateSnapshot | null = null;
  private localPlayerId: string | null = null;
  private inviteUrl = window.location.href;
  private awardedMatchKey = '';
  private lastBannerText = '';

  public selectedSpectatorItem: SpectatorItemKind = 'banana';

  constructor(private cb: LobbyAndMatchCallbacks) {
    this.stage3d = new WardrobeStage3D(this.showcaseCanvas);
    this.stage3d.onMachineClick = () => this.triggerGachaPull(1);

    this.renderMapCards();
    this.renderSpeciesGrid();
    this.renderSlotTabs();
    this.initNickname();
    this.bindEvents();

    this.wardrobeStore.subscribe(() => {
      this.syncWardrobeViews();
    });
    this.syncWardrobeViews();

    if (this.wardrobeStore.v2BonusGranted) {
      window.setTimeout(() => {
        this.showToast(
          `🎁 衣橱大扩充福利已到账：+${WARDROBE_V2_BONUS_BISCUITS} 🍪 摸鱼小饼干！快去试穿 13 套立体衣服！`
        );
      }, 650);
    }
  }

  getSavedNickname(): string {
    try {
      return localStorage.getItem(STORAGE_NICKNAME_KEY) || '';
    } catch {
      return '';
    }
  }

  getSavedCosmetics(): { species: SpeciesId; loadout: CosmeticLoadout } {
    return {
      species: this.wardrobeStore.species,
      loadout: { ...this.wardrobeStore.loadout },
    };
  }

  private initNickname(): void {
    const saved = this.getSavedNickname();
    if (saved) {
      this.inputNickname.value = saved;
    }
  }

  private renderMapCards(): void {
    this.mapSelector.innerHTML = MAP_CATALOG.map(
      (m) => `
      <button class="map-card" data-map="${m.id}">
        <div class="map-card-name">${m.name}</div>
        <div class="map-card-tag">${m.tag}</div>
        <div class="map-card-desc">${m.description}</div>
      </button>
    `
    ).join('');
  }

  private renderSpeciesGrid(): void {
    this.speciesGrid.innerHTML = SPECIES_LIST.map((sid) => {
      const sp = SPECIES_PALETTES[sid];
      return `
        <button class="species-card" data-species="${sid}">
          <span class="species-emoji">${sp.emoji}</span>
          <div>
            <div class="species-card-name">${sp.displayName}</div>
            <div class="species-card-tag">${sp.tagline}</div>
          </div>
        </button>
      `;
    }).join('');
  }

  private renderSlotTabs(): void {
    this.slotTabsEl.innerHTML = COSMETIC_SLOTS.map(
      (s) => `
      <button class="slot-tab-btn ${s.slot === this.activeSlot ? 'active' : ''}" data-slot="${s.slot}">
        ${s.emoji} ${s.label}
      </button>
    `
    ).join('');
  }

  private getActivePreviewEntries(): Array<{ slot: CosmeticSlot; itemId: string }> {
    const entries: Array<{ slot: CosmeticSlot; itemId: string }> = [];
    for (const { slot } of COSMETIC_SLOTS) {
      const id = this.previewOverrides[slot];
      if (typeof id === 'string' && !this.wardrobeStore.isUnlocked(id) && COSMETIC_BY_ID[id]) {
        entries.push({ slot, itemId: id });
      }
    }
    return entries;
  }

  private getEffectiveStageLoadout(): CosmeticLoadout {
    const merged: CosmeticLoadout = { ...this.wardrobeStore.loadout };
    for (const { slot, itemId } of this.getActivePreviewEntries()) {
      if (slot === 'BodyMaterial') {
        merged.BodyMaterial = itemId;
      } else {
        merged[slot] = itemId;
      }
    }
    return merged;
  }

  private clearPreviewOverrides(syncNow = true): void {
    if (Object.keys(this.previewOverrides).length === 0) return;
    this.previewOverrides = {};
    if (syncNow) {
      this.syncWardrobeViews();
    }
  }

  setLobbyTab(tab: LobbyTabId): void {
    if (tab !== 'wardrobe') {
      this.clearPreviewOverrides(false);
    }
    this.activeTab = tab;
    for (const btn of Array.from(this.lobbyTabsEl.querySelectorAll<HTMLButtonElement>('[data-tab]'))) {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    }

    const isRoom = tab === 'room';
    const isWardrobe = tab === 'wardrobe';
    const isGacha = tab === 'gacha';

    this.lobbyTabRoom.classList.toggle('hidden', !isRoom);
    this.lobbyTabStudio.classList.toggle('hidden', isRoom);

    this.wardrobeStageControls.classList.toggle('hidden', !isWardrobe);
    this.studioWardrobePanel.classList.toggle('hidden', !isWardrobe);

    this.gachaStageControls.classList.toggle('hidden', !isGacha);
    this.studioGachaPanel.classList.toggle('hidden', !isGacha);

    this.showcaseBadge.textContent = isGacha
      ? '🎰 点击 3D 扭蛋机或按钮摇出惊喜盲盒！'
      : '🖱️ 左右拖拽旋转 · 双击或点左上角回正';
    this.btnShowcaseReset.classList.toggle('hidden', !isWardrobe);

    this.syncWardrobeViews();
    this.updateStageMode();
    if (isWardrobe) {
      this.stage3d.setTargetView(this.activeSlot === 'Back' ? 'back' : 'front');
    }
  }

  private updateStageMode(): void {
    if (!this.isLobbyVisible || this.activeTab === 'room') {
      this.stage3d.setMode('hidden');
      return;
    }
    const me = this.currentRoom?.members.find((m) => m.id === this.localPlayerId);
    this.stage3d.setCharacter(
      this.wardrobeStore.species,
      this.activeTab === 'wardrobe' ? this.getEffectiveStageLoadout() : this.wardrobeStore.loadout,
      me?.accentColor ?? '#FF9F1C'
    );
    this.stage3d.setMode(this.activeTab === 'gacha' ? 'gacha' : 'wardrobe');
  }

  private syncWardrobeViews(): void {
    const store = this.wardrobeStore;
    const sp = SPECIES_PALETTES[store.species];
    const bodySpec = COSMETIC_BY_ID[store.loadout.BodyMaterial];
    const unlocked = store.getUnlockedCount();
    const total = store.getTotalCosmeticCount();

    // Update top-left + studio biscuits badges
    this.biscuitPill.textContent = `🍪 ${store.biscuits} 摸鱼小饼干`;
    this.studioBiscuitsChip.textContent = `🍪 ${store.biscuits} 饼干`;

    // Room quick summary bar
    this.roomMyPetEmoji.textContent = sp.emoji;
    this.roomMyPetName.textContent = `${sp.displayName} · ${bodySpec?.name ?? '原生绒毛'}`;
    const wornCount = (['Outfit', 'HeadTop', 'Eyes', 'Neck', 'Back'] as const).filter(
      (s) => Boolean(store.loadout[s])
    ).length;
    this.roomMyPetSub.textContent = `已穿戴 ${wornCount} 件穿搭 · 图鉴解锁 ${unlocked}/${total}`;

    // Species selection highlight
    for (const btn of Array.from(this.speciesGrid.querySelectorAll<HTMLButtonElement>('[data-species]'))) {
      btn.classList.toggle('active', btn.dataset.species === store.species);
    }

    // Slot tabs highlight
    for (const btn of Array.from(this.slotTabsEl.querySelectorAll<HTMLButtonElement>('[data-slot]'))) {
      btn.classList.toggle('active', btn.dataset.slot === this.activeSlot);
    }

    // Unlock counter & Gacha progress bar
    this.wardrobeUnlockCounter.textContent = `已解锁 ${unlocked} / ${total}`;
    this.gachaProgressText.textContent = `${unlocked} / ${total} (${Math.round((unlocked / total) * 100)}%)`;
    this.gachaProgressFill.style.width = `${Math.round((unlocked / total) * 100)}%`;

    // Gacha button affordability
    const busy = this.stage3d.isGachaAnimating();
    this.btnGachaSingle.disabled = busy || !store.canAffordPull(1);
    this.btnGachaMulti.disabled = busy || !store.canAffordPull(5);

    // Prune any preview overrides that were just unlocked via purchase or gacha
    for (const { slot } of COSMETIC_SLOTS) {
      const ov = this.previewOverrides[slot];
      if (typeof ov === 'string' && store.isUnlocked(ov)) {
        delete this.previewOverrides[slot];
      }
    }
    const previewEntries = this.getActivePreviewEntries();
    const hasPreview = previewEntries.length > 0 && this.activeTab === 'wardrobe';
    const previewTotalCost = previewEntries.reduce(
      (sum, entry) => sum + store.getDirectBuyCost(entry.itemId),
      0
    );

    this.showcasePreviewBar.classList.toggle('hidden', !hasPreview);
    this.showcaseBadge.classList.toggle('hidden', hasPreview);
    if (hasPreview) {
      const canAffordPreview = store.biscuits >= previewTotalCost;
      this.showcasePreviewText.textContent =
        previewEntries.length > 1 ? `👁️ 试穿 ${previewEntries.length}件` : '👁️ 试穿预览';
      this.btnPreviewBuyAll.textContent = !canAffordPreview
        ? `🍪 饼干不足 (需${previewTotalCost}🍪)`
        : previewEntries.length > 1
          ? `🛒 购入 (${previewTotalCost}🍪)`
          : `🛒 购入 (${previewTotalCost}🍪)`;
      this.btnPreviewBuyAll.disabled = !canAffordPreview;
      this.btnPreviewBuyAll.title = canAffordPreview
        ? `花费 ${previewTotalCost} 摸鱼小饼干正式购入当前试穿穿搭`
        : `当前饼干 ${store.biscuits}🍪，还差 ${previewTotalCost - store.biscuits}🍪`;
    }

    // Render cosmetic cards for active slot
    const items = COSMETIC_CATALOG.filter((i) => i.slot === this.activeSlot);
    const equippedId = store.loadout[this.activeSlot];
    const previewId = this.previewOverrides[this.activeSlot] ?? null;

    const unequipCard =
      this.activeSlot !== 'BodyMaterial'
        ? `
        <button class="cosmetic-card ${equippedId === null && !previewId ? 'equipped' : ''}" data-item="__none__">
          <div class="cosmetic-card-top">
            <span class="cosmetic-emoji">🚫</span>
            <span class="rarity-chip rarity-common">卸下</span>
          </div>
          <div class="cosmetic-name">不佩戴此槽位</div>
          <div class="cosmetic-desc">展示萌宠原生软萌造型</div>
          ${equippedId === null && !previewId ? '<span class="cosmetic-status-badge is-equipped">✓ 当前</span>' : ''}
        </button>
      `
        : '';

    this.cosmeticGrid.innerHTML =
      unequipCard +
      items
        .map((item) => {
          const isUnlocked = store.isUnlocked(item.id);
          const isEquipped = equippedId === item.id;
          const isPreviewing = !isUnlocked && previewId === item.id;
          const rMeta = RARITY_META[item.rarity];
          const cost = store.getDirectBuyCost(item.id);
          const canBuy = !isUnlocked && store.biscuits >= cost;

          if (isUnlocked) {
            return `
              <button class="cosmetic-card ${isEquipped ? 'equipped' : ''}" data-item="${item.id}">
                <div class="cosmetic-card-top">
                  <div class="cosmetic-icon-wrap">
                    <span class="cosmetic-emoji">${item.emoji}</span>
                    <span class="cosmetic-swatch" style="background:${item.swatch}"></span>
                  </div>
                  <span class="rarity-chip rarity-${item.rarity}">${rMeta.label}</span>
                </div>
                <div class="cosmetic-name">${item.name}</div>
                <div class="cosmetic-desc">${item.description}</div>
                <span class="cosmetic-status-badge ${isEquipped ? 'is-equipped' : ''}">${isEquipped ? '✓ 穿戴中' : '已解锁'}</span>
              </button>
            `;
          }

          return `
            <div class="cosmetic-card locked ${isPreviewing ? 'previewing' : ''} ${canBuy ? 'can-buy' : 'cannot-buy'}" data-item="${item.id}" role="button" tabindex="0">
              <div class="cosmetic-card-top">
                <div class="cosmetic-icon-wrap">
                  <span class="cosmetic-emoji">${item.emoji}</span>
                  <span class="cosmetic-swatch" style="background:${item.swatch}"></span>
                </div>
                <span class="rarity-chip rarity-${item.rarity}">${rMeta.label}</span>
              </div>
              <div class="cosmetic-name">${item.name}</div>
              <div class="cosmetic-desc">${item.description}</div>
              <div class="cosmetic-locked-actions">
                <button type="button" class="cosmetic-try-btn ${isPreviewing ? 'is-active' : ''}" data-try-item="${item.id}" title="在左侧 3D 展台免费试穿，不扣饼干">
                  ${isPreviewing ? '👁️ 试穿中' : '👁️ 试穿'}
                </button>
                <button type="button" class="cosmetic-buy-btn ${canBuy ? 'can-buy' : 'cannot-buy'}" data-buy-item="${item.id}" title="花费 ${cost} 摸鱼小饼干正式解锁穿戴">
                  🛒 ${cost}🍪 购买
                </button>
              </div>
            </div>
          `;
        })
        .join('');

    // Sync 3D turntable rig with local preview overlay (formal wardrobeStore.loadout remains strictly untouched!)
    const me = this.currentRoom?.members.find((m) => m.id === this.localPlayerId);
    this.stage3d.setCharacter(
      store.species,
      this.activeTab === 'wardrobe' ? this.getEffectiveStageLoadout() : store.loadout,
      me?.accentColor ?? '#FF9F1C'
    );
    this.renderPresetSlots();
  }

  private summarizePreset(preset: OutfitPreset): string {
    const sp = SPECIES_PALETTES[preset.species] ?? SPECIES_PALETTES.corgi;
    const outfitSpec = preset.loadout.Outfit ? COSMETIC_BY_ID[preset.loadout.Outfit] : null;
    const headSpec = preset.loadout.HeadTop ? COSMETIC_BY_ID[preset.loadout.HeadTop] : null;
    const bodySpec =
      preset.loadout.BodyMaterial && preset.loadout.BodyMaterial !== 'plush_default'
        ? COSMETIC_BY_ID[preset.loadout.BodyMaterial]
        : null;
    const extraCount = (['Outfit', 'HeadTop', 'Eyes', 'Neck', 'Back'] as const).filter((s) =>
      Boolean(preset.loadout[s])
    ).length;
    const headline = outfitSpec?.name ?? headSpec?.name ?? bodySpec?.name ?? '原生萌宠';
    const suffix = extraCount > 1 ? ` +${extraCount - 1}件` : '';
    return `${sp.displayName.replace(/^[^\u4e00-\u9fa5]*/, '').slice(0, 4)} · ${headline}${suffix}`;
  }

  private renderPresetSlots(): void {
    const presets = this.wardrobeStore.getPresets();
    this.presetsGrid.innerHTML = Array.from({ length: PRESET_SLOT_COUNT }, (_, idx) => {
      const preset = presets[idx];
      if (!preset) {
        return `
          <div class="preset-slot-card is-empty" data-preset-idx="${idx}">
            <div class="preset-slot-head">
              <span class="preset-slot-num">槽位 ${idx + 1}</span>
              <span class="preset-empty-tag">空槽位</span>
            </div>
            <button class="preset-save-btn" data-preset-action="save" data-preset-idx="${idx}">
              💾 存入当前造型
            </button>
          </div>
        `;
      }
      const sp = SPECIES_PALETTES[preset.species] ?? SPECIES_PALETTES.corgi;
      const summary = this.summarizePreset(preset);
      return `
        <div class="preset-slot-card is-filled" data-preset-idx="${idx}">
          <button class="preset-apply-btn" data-preset-action="apply" data-preset-idx="${idx}" title="点击 1 秒换上此套造型">
            <span class="preset-emoji">${sp.emoji}</span>
            <span class="preset-meta">
              <span class="preset-slot-num">槽位 ${idx + 1}</span>
              <span class="preset-summary">${summary}</span>
            </span>
          </button>
          <div class="preset-mini-actions">
            <button class="preset-mini-btn" data-preset-action="save" data-preset-idx="${idx}" title="用当前造型覆盖此槽位">💾 更新</button>
            <button class="preset-mini-btn is-del" data-preset-action="clear" data-preset-idx="${idx}" title="清空此槽位">🗑️</button>
          </div>
        </div>
      `;
    }).join('');
  }

  private renderGachaResults(): void {
    if (this.lastGachaResults.length === 0) return;
    this.gachaResultsBox.innerHTML = this.lastGachaResults
      .map((res, idx) => {
        const { item, isNew, refund } = res;
        const rMeta = RARITY_META[item.rarity];
        const slotMeta = COSMETIC_SLOTS.find((s) => s.slot === item.slot);
        return `
          <div class="gacha-result-card">
            <div class="gacha-result-left">
              <span class="gacha-result-emoji">${item.emoji}</span>
              <div>
                <div class="gacha-result-title">
                  <span>${item.name}</span>
                  <span class="rarity-chip rarity-${item.rarity}">${rMeta.label}</span>
                  ${
                    isNew
                      ? '<span class="gacha-new-tag">NEW!</span>'
                      : `<span class="gacha-dup-tag">重复 +${refund}🍪</span>`
                  }
                </div>
                <div class="gacha-result-sub">${slotMeta?.emoji ?? ''} ${slotMeta?.label ?? ''} · ${item.description}</div>
              </div>
            </div>
            <button class="toy-btn btn-equip-now" data-equip-idx="${idx}">✨ 立即穿戴</button>
          </div>
        `;
      })
      .join('');
  }

  private triggerGachaPull(count: 1 | 5): void {
    if (this.stage3d.isGachaAnimating()) return;
    const cost = count === 5 ? GACHA_MULTI_COST : GACHA_SINGLE_COST;
    if (!this.wardrobeStore.canAffordPull(count)) {
      this.showToast(`🍪 饼干不足！需要 ${cost} 🍪（打一局生存赛即可赚取大量饼干！）`);
      return;
    }

    const results = this.wardrobeStore.pullGacha(count);
    if (!results) return;

    this.cb.onPlayUiSfx?.('gacha_crank');
    this.btnGachaSingle.disabled = true;
    this.btnGachaMulti.disabled = true;

    // Pick highest rarity from pull to color the dropped 3D capsule!
    const rarityRank: Record<CosmeticRarity, number> = { common: 1, rare: 2, epic: 3, legendary: 4 };
    let topRarity: CosmeticRarity = 'common';
    for (const r of results) {
      if (rarityRank[r.item.rarity] > rarityRank[topRarity]) {
        topRarity = r.item.rarity;
      }
    }

    this.stage3d.playGachaAnimation(topRarity, () => {
      this.lastGachaResults = results;
      this.renderGachaResults();
      this.syncWardrobeViews();
      this.cb.onPlayUiSfx?.('gacha_reveal', topRarity);

      const newCount = results.filter((r) => r.isNew).length;
      if (count === 1) {
        const r = results[0];
        this.showToast(
          r.isNew
            ? `🎉 抽中新品【${r.item.name}】(${RARITY_META[r.item.rarity].label})！`
            : `🍪 抽中已有【${r.item.name}】，已贴心返还 +${r.refund} 饼干！`
        );
      } else {
        this.showToast(`🔥 五连抽完成！解锁 ${newCount} 件全新盲盒饰品！`);
      }
    });
  }

  private broadcastCosmetics(): void {
    this.cb.onChangeCosmetics(this.wardrobeStore.species, { ...this.wardrobeStore.loadout });
  }

  private bindEvents(): void {
    // Lobby 3-Tab switching
    this.lobbyTabsEl.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-tab]');
      if (!btn) return;
      this.cb.onPlayUiSfx?.('click');
      this.setLobbyTab(btn.dataset.tab as LobbyTabId);
    });
    this.btnQuickWardrobe.addEventListener('click', () => {
      this.cb.onPlayUiSfx?.('click');
      this.setLobbyTab('wardrobe');
    });
    this.btnQuickGacha.addEventListener('click', () => {
      this.cb.onPlayUiSfx?.('click');
      this.setLobbyTab('gacha');
    });
    this.btnBackToRoom1.addEventListener('click', () => {
      this.cb.onPlayUiSfx?.('click');
      this.setLobbyTab('room');
    });
    this.btnBackToRoom2.addEventListener('click', () => {
      this.cb.onPlayUiSfx?.('click');
      this.setLobbyTab('room');
    });

    // Species Picker
    this.speciesGrid.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-species]');
      if (!btn) return;
      const species = btn.dataset.species as SpeciesId;
      this.wardrobeStore.setSpecies(species);
      this.stage3d.setTargetView('front');
      this.broadcastCosmetics();
      this.cb.onPlayUiSfx?.('click');
      this.showToast(`🐾 已切换萌宠为「${SPECIES_PALETTES[species].displayName}」`);
    });

    // 4-Slot Favorite Outfit Presets (Save / 1-Second Apply / Overwrite / Clear)
    this.presetsGrid.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-preset-action]');
      if (!btn) return;
      const action = btn.dataset.presetAction;
      const idx = Number(btn.dataset.presetIdx);
      if (!Number.isInteger(idx)) return;

      if (action === 'save') {
        const saved = this.wardrobeStore.savePreset(idx);
        if (saved) {
          this.cb.onPlayUiSfx?.('purchase', 'rare');
          const sp = SPECIES_PALETTES[saved.species];
          this.showToast(`💾 已将「${sp.emoji} ${sp.displayName}」整套造型存入收藏槽位 ${idx + 1}！`);
        }
      } else if (action === 'apply') {
        this.clearPreviewOverrides(false);
        const applied = this.wardrobeStore.applyPreset(idx);
        if (applied) {
          this.broadcastCosmetics();
          this.cb.onPlayUiSfx?.('random');
          const sp = SPECIES_PALETTES[applied.species];
          this.showToast(`⭐ 已 1 秒换上槽位 ${idx + 1} 收藏造型：${sp.emoji} ${sp.displayName}！`);
        }
      } else if (action === 'clear') {
        if (this.wardrobeStore.clearPreset(idx)) {
          this.cb.onPlayUiSfx?.('click');
          this.showToast(`🗑️ 已清空穿搭收藏槽位 ${idx + 1}`);
        }
      }
    });

    // Showcase Reset View & Free Try-On Preview Actions
    this.btnShowcaseReset.addEventListener('click', () => {
      this.stage3d.resetView();
      this.cb.onPlayUiSfx?.('click');
    });

    this.btnPreviewReset.addEventListener('click', () => {
      this.clearPreviewOverrides(true);
      this.cb.onPlayUiSfx?.('click');
      this.showToast('↩️ 已还原为已解锁的正式穿搭！');
    });

    this.btnPreviewBuyAll.addEventListener('click', () => {
      const entries = this.getActivePreviewEntries();
      if (entries.length === 0) return;
      const totalCost = entries.reduce(
        (sum, entry) => sum + this.wardrobeStore.getDirectBuyCost(entry.itemId),
        0
      );
      if (this.wardrobeStore.biscuits < totalCost) {
        this.cb.onPlayUiSfx?.('click');
        this.showToast(`🍪 饼干不足！购入当前 ${entries.length} 件试穿穿搭共需 ${totalCost} 🍪`);
        return;
      }
      let topRarity: CosmeticRarity = 'common';
      const rank: Record<CosmeticRarity, number> = { common: 1, rare: 2, epic: 3, legendary: 4 };
      const boughtNames: string[] = [];
      for (const entry of entries) {
        const purchased = this.wardrobeStore.buyAndEquipItem(entry.itemId);
        if (purchased) {
          boughtNames.push(purchased.spec.name);
          delete this.previewOverrides[entry.slot];
          if (rank[purchased.spec.rarity] > rank[topRarity]) {
            topRarity = purchased.spec.rarity;
          }
        }
      }
      if (boughtNames.length > 0) {
        this.broadcastCosmetics();
        this.syncWardrobeViews();
        this.cb.onPlayUiSfx?.('purchase', topRarity);
        this.showToast(`🛍️ 花费 ${totalCost} 🍪 正式购入并穿戴：${boughtNames.join(' + ')}！`);
      }
    });

    // Cosmetic Slot Tabs (smoothly turn to back view for Back accessories, front for others)
    this.slotTabsEl.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-slot]');
      if (!btn) return;
      this.activeSlot = btn.dataset.slot as CosmeticSlot;
      this.stage3d.setTargetView(this.activeSlot === 'Back' ? 'back' : 'front');
      this.cb.onPlayUiSfx?.('click');
      this.syncWardrobeViews();
    });

    // Cosmetic Item Equip / Free Try-On Preview / Explicit Purchase Separation!
    this.cosmeticGrid.addEventListener('click', (e) => {
      const targetEl = e.target as HTMLElement;

      // 1) Explicit "🛒 XX🍪 购买" button — the ONLY path that deducts biscuits!
      const buyBtn = targetEl.closest<HTMLButtonElement>('[data-buy-item]');
      if (buyBtn) {
        e.stopPropagation();
        const itemId = buyBtn.dataset.buyItem!;
        const spec = COSMETIC_BY_ID[itemId];
        if (!spec) return;
        const cost = this.wardrobeStore.getDirectBuyCost(itemId);
        const purchased = this.wardrobeStore.buyAndEquipItem(itemId);
        if (purchased) {
          delete this.previewOverrides[spec.slot];
          this.broadcastCosmetics();
          this.syncWardrobeViews();
          this.cb.onPlayUiSfx?.('purchase', spec.rarity);
          this.showToast(`🛍️ 花费 ${purchased.cost} 🍪 正式购入并穿戴【${spec.name}】！`);
        } else {
          this.cb.onPlayUiSfx?.('click');
          this.showToast(`🍪 饼干不足！购买【${spec.name}】需要 ${cost} 🍪（或去 🎰 扭蛋机 50🍪 碰运气！）`);
        }
        return;
      }

      // 2) Card body or "👁️ 试穿" button
      const card = targetEl.closest<HTMLElement>('[data-item]');
      if (!card) return;
      const itemId = card.dataset.item!;

      if (itemId === '__none__') {
        delete this.previewOverrides[this.activeSlot];
        this.wardrobeStore.equipItem(this.activeSlot, null);
        this.broadcastCosmetics();
        this.cb.onPlayUiSfx?.('click');
        return;
      }

      if (!this.wardrobeStore.isUnlocked(itemId)) {
        // Free local 3D try-on preview (NEVER spends biscuits, NEVER syncs to server!)
        const spec = COSMETIC_BY_ID[itemId];
        if (!spec) return;
        if (this.previewOverrides[spec.slot] === itemId) {
          delete this.previewOverrides[spec.slot];
          this.showToast(`👁️ 已取消试穿【${spec.name}】`);
        } else {
          this.previewOverrides[spec.slot] = itemId;
          if (spec.slot === 'Back') {
            this.stage3d.setTargetView('back');
          }
          this.showToast(`👁️ 正在 3D 展台免费试穿【${spec.name}】（不扣饼干，点 🛒 购买后可带入房间）`);
        }
        this.cb.onPlayUiSfx?.('click');
        this.syncWardrobeViews();
        return;
      }

      // 3) Already unlocked item: clear any preview on this slot and equip formally!
      delete this.previewOverrides[this.activeSlot];
      this.wardrobeStore.equipItem(this.activeSlot, itemId);
      if (this.activeSlot === 'Back') {
        this.stage3d.setTargetView('back');
      }
      this.broadcastCosmetics();
      this.cb.onPlayUiSfx?.('click');
    });

    // Expression & Running Animation Test Buttons
    this.exprSelector.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-expr]');
      if (!btn) return;
      for (const b of Array.from(this.exprSelector.querySelectorAll<HTMLButtonElement>('[data-expr]'))) {
        b.classList.toggle('active', b === btn);
      }
      this.stage3d.setPreviewOptions({ expr: btn.dataset.expr as FacialExpression });
      this.cb.onPlayUiSfx?.('click');
    });

    this.btnPreviewRun.addEventListener('click', () => {
      this.previewRunning = !this.previewRunning;
      this.btnPreviewRun.classList.toggle('active', this.previewRunning);
      this.btnPreviewRun.textContent = this.previewRunning ? '🧍 停止跑动' : '🏃 跑动测试';
      this.stage3d.setPreviewOptions({ running: this.previewRunning });
      this.cb.onPlayUiSfx?.('click');
    });

    // One-click Random Wacky Outfit!
    this.btnRandomOutfit.addEventListener('click', () => {
      this.clearPreviewOverrides(false);
      this.wardrobeStore.randomizeWackyOutfit();
      this.broadcastCosmetics();
      this.cb.onPlayUiSfx?.('random');
      const sp = SPECIES_PALETTES[this.wardrobeStore.species];
      this.showToast(`🎲 随机奇葩穿搭生成：${sp.emoji} ${sp.displayName}！`);
    });

    // Gacha Pull Buttons & Instant Equip from Reveal List
    this.btnGachaSingle.addEventListener('click', () => this.triggerGachaPull(1));
    this.btnGachaMulti.addEventListener('click', () => this.triggerGachaPull(5));

    this.gachaResultsBox.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-equip-idx]');
      if (!btn) return;
      const idx = Number(btn.dataset.equipIdx);
      const res = this.lastGachaResults[idx];
      if (!res) return;
      // Ensure we explicitly equip (don't toggle off if already worn) & focus that slot!
      if (this.wardrobeStore.loadout[res.item.slot] !== res.item.id) {
        this.wardrobeStore.equipItem(res.item.slot, res.item.id);
      }
      this.activeSlot = res.item.slot;
      this.syncWardrobeViews();
      this.broadcastCosmetics();
      this.cb.onPlayUiSfx?.('click');
      this.showToast(`✨ 已立即穿戴「${res.item.name}」！切换到衣橱即可 360° 欣赏！`);
      this.setLobbyTab('wardrobe');
    });

    // Nickname save
    const saveNickname = () => {
      const trimmed = this.inputNickname.value.trim().slice(0, 16);
      if (!trimmed) return;
      try {
        localStorage.setItem(STORAGE_NICKNAME_KEY, trimmed);
      } catch {
        // Ignore
      }
      this.cb.onChangeNickname(trimmed);
      this.showToast(`✅ 昵称已更新为「${trimmed}」`);
    };

    this.btnSaveName.addEventListener('click', saveNickname);
    this.inputNickname.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        saveNickname();
        this.inputNickname.blur();
      }
    });

    this.btnCopyLink.addEventListener('click', async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(this.inviteUrl);
        } else {
          const ta = document.createElement('textarea');
          ta.value = this.inviteUrl;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        this.showToast(`📋 已复制局域网链接：${this.inviteUrl}`);
      } catch {
        this.showToast(`🔗 请手动复制：${this.inviteUrl}`);
      }
    });

    this.btnAddBot.addEventListener('click', () => this.cb.onAddBot());
    this.btnRemBot.addEventListener('click', () => this.cb.onRemoveBot());
    this.btnToggleSpectator.addEventListener('click', () => {
      if (!this.currentRoom || !this.localPlayerId) return;
      const me = this.currentRoom.members.find((m) => m.id === this.localPlayerId);
      if (!me) return;
      const nextSpectating = !me.isSpectatorOnly;
      const fighterCount = this.currentRoom.members.filter((m) => !m.isSpectatorOnly).length;
      if (!nextSpectating && fighterCount >= MAX_ROOM_PLAYERS) {
        this.showToast(`⚠️ 场上参战名额已满 (${MAX_ROOM_PLAYERS}/${MAX_ROOM_PLAYERS})，暂无法切回参战！`);
        return;
      }
      this.cb.onPlayUiSfx?.('click');
      this.cb.onSetSpectating(nextSpectating);
      this.showToast(
        nextSpectating
          ? '☕ 已切入吃瓜观战席！开局后自动俯视围观同事互殴'
          : '⚔️ 已切回参战席！准备好上场互殴吧'
      );
    });

    this.modeSelector.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-mode]');
      if (!btn || btn.disabled) return;
      this.cb.onUpdateConfig({ mode: btn.dataset.mode as GameMode });
    });

    this.crownSelector.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-crowns]');
      if (!btn || btn.disabled) return;
      this.cb.onUpdateConfig({ crownsToWin: Number(btn.dataset.crowns) });
    });

    this.btnChaosToggle.addEventListener('click', () => {
      if (this.btnChaosToggle.disabled || !this.currentRoom) return;
      this.cb.onPlayUiSfx?.('click');
      this.cb.onUpdateConfig({ chaosEnabled: !this.currentRoom.chaosEnabled });
    });

    this.mapSelector.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-map]');
      if (!btn || btn.disabled) return;
      this.cb.onUpdateConfig({ mapSelection: btn.dataset.map as MapSelection });
    });

    this.btnLobbyPrimary.addEventListener('click', () => {
      if (!this.currentRoom || !this.localPlayerId) return;
      const isHost = this.currentRoom.hostId === this.localPlayerId;
      if (isHost) {
        this.cb.onStartMatch();
      } else {
        const me = this.currentRoom.members.find((m) => m.id === this.localPlayerId);
        this.cb.onSetReady(!me?.ready);
      }
    });

    this.btnPlayAgain.addEventListener('click', () => this.cb.onPlayAgain());
    this.btnReturnLobby.addEventListener('click', () => this.cb.onReturnLobby());

    for (const btn of this.specItemButtons) {
      btn.addEventListener('click', () => {
        const item = btn.dataset.item as SpectatorItemKind;
        this.setSpectatorItem(item);
      });
    }

    window.addEventListener('resize', () => {
      if (this.isLobbyVisible && this.activeTab !== 'room') {
        this.stage3d.resizeToCanvas();
      }
    });
  }

  setSpectatorItem(item: SpectatorItemKind): void {
    this.selectedSpectatorItem = item;
    for (const btn of this.specItemButtons) {
      btn.classList.toggle('active', btn.dataset.item === item);
    }
    this.cb.onSelectSpectatorItem(item);
  }

  showToast(message: string): void {
    this.toastPill.textContent = message;
    this.toastPill.classList.remove('hidden');
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastPill.classList.add('hidden');
      this.toastTimer = null;
    }, 2600);
  }

  triggerShutterFlashAndPhoto(dataUrl: string, room: RoomStateSnapshot): void {
    this.shutterFlash.classList.add('flash-active');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        this.shutterFlash.classList.remove('flash-active');
      });
    });

    if (dataUrl) {
      this.polaroidImg.src = dataUrl;
    }
    this.renderPhotoSettlement(room);
  }

  updateRoomState(room: RoomStateSnapshot, localPlayerId: string | null): void {
    this.currentRoom = room;
    this.localPlayerId = localPlayerId;

    const lanCandidate =
      room.lanUrls.find((u) => !u.includes('localhost')) ?? room.lanUrls[0] ?? window.location.origin;
    this.inviteUrl = lanCandidate;
    this.inviteUrlEl.textContent = lanCandidate;

    if (!this.inputNickname.value && localPlayerId) {
      const me = room.members.find((m) => m.id === localPlayerId);
      if (me && document.activeElement !== this.inputNickname) {
        this.inputNickname.value = me.name;
      }
    }

    const isLobby = room.phase === 'lobby';
    const isPhoto = room.phase === 'podium_photo';
    if (!isLobby) {
      this.clearPreviewOverrides(false);
    }
    if (!isPhoto) {
      this.awardedMatchKey = '';
    }
    this.isLobbyVisible = isLobby;
    this.lobbyOverlay.classList.toggle('hidden', !isLobby);
    this.photoOverlay.classList.toggle('hidden', !isPhoto);
    this.updateStageMode();

    if (isLobby) {
      this.renderLobby(room, localPlayerId);
    }
    if (isPhoto) {
      this.renderPhotoSettlement(room);
    }

    const showScoreboard =
      room.phase === 'round_intro' ||
      room.phase === 'fighting' ||
      room.phase === 'round_end' ||
      room.phase === 'podium_brawl';
    this.scoreboardBar.classList.toggle('hidden', !showScoreboard);
    if (showScoreboard) {
      this.renderScoreboard(room, localPlayerId, room.phaseTimer);
    }
  }

  private renderLobby(room: RoomStateSnapshot, localPlayerId: string | null): void {
    const isHost = room.hostId === localPlayerId;
    const isTrophyHeist = room.mode === 'trophy_heist';
    const isBrawlBall = room.mode === 'brawl_ball';
    const isTeamMode = room.mode !== 'ffa';
    const teamCount = room.mode === 'team_2v2v2' ? 3 : isTeamMode ? 2 : 0;

    const fighters = room.members.filter((m) => !m.isSpectatorOnly);
    const spectators = room.members.filter((m) => m.isSpectatorOnly);
    const me = room.members.find((m) => m.id === localPlayerId);

    this.rosterCountLabel.textContent =
      spectators.length > 0
        ? `🦁 参战猛兽 (${fighters.length}/${MAX_ROOM_PLAYERS}) · ☕ 吃瓜 ${spectators.length} 人`
        : `🦁 参战猛兽 (${fighters.length}/${MAX_ROOM_PLAYERS})`;

    if (me) {
      const amSpec = Boolean(me.isSpectatorOnly);
      this.btnToggleSpectator.classList.toggle('is-spectating', amSpec);
      this.btnToggleSpectator.disabled = amSpec && fighters.length >= MAX_ROOM_PLAYERS;
      this.btnToggleSpectator.textContent = amSpec
        ? fighters.length >= MAX_ROOM_PLAYERS
          ? '☕ 吃瓜中 (参战已满)'
          : '☕ 吃瓜观战中 · 切回⚔️参战'
        : '⚔️ 参战中 · 切换☕吃瓜';
    }

    this.hostBotControls.classList.toggle('hidden', !isHost);
    this.btnAddBot.disabled = fighters.length >= MAX_ROOM_PLAYERS;
    const botCount = fighters.filter((m) => m.isBot).length;
    this.btnRemBot.disabled = botCount === 0;
    this.teamFfTip.classList.toggle('hidden', !isTeamMode);
    if (isBrawlBall) {
      this.teamFfTip.innerHTML =
        '⚽ <strong>猛兽电球赛：红队(守左门) vs 蓝队(守右门)</strong> · 飞踢触发🔥超级重炮 · 抱球3.5秒⚡过载自爆！点击色标换队';
    } else if (isTrophyHeist) {
      this.teamFfTip.innerHTML =
        '🏆 <strong>金杯争夺战：红队 vs 蓝队</strong> · 3秒基地复活 · 双人合力抬金杯飞快！点击队员色标可换队';
    } else if (isTeamMode) {
      this.teamFfTip.innerHTML =
        '⚠️ 小队模式保留<strong>友军真实物理碰撞与误伤</strong>！点击队员色标可切换队伍';
    }
    this.hostTagMode.textContent = isHost ? '你是房主' : '房主配置中';

    for (const btn of Array.from(this.modeSelector.querySelectorAll<HTMLButtonElement>('[data-mode]'))) {
      btn.classList.toggle('active', btn.dataset.mode === room.mode);
      btn.disabled = !isHost;
    }

    // Dynamically switch target selector between Crowns (2/3/4/5), Trophy Points (4/6/8/10), and Brawl Ball Goals (2/3/4/5)!
    this.targetScoreLabel.textContent = isBrawlBall
      ? '⚽ 获胜目标进球'
      : isTrophyHeist
        ? '🏆 夺冠目标积分'
        : '👑 夺冠所需皇冠数';
    const scoreOpts = isTrophyHeist
      ? TROPHY_SCORE_OPTIONS
      : isBrawlBall
        ? BRAWL_BALL_GOAL_OPTIONS
        : SURVIVAL_CROWN_OPTIONS;
    const crownBtns = Array.from(this.crownSelector.querySelectorAll<HTMLButtonElement>('[data-crowns]'));
    crownBtns.forEach((btn, idx) => {
      const val = scoreOpts[idx] ?? scoreOpts[scoreOpts.length - 1];
      btn.dataset.crowns = String(val);
      btn.textContent = isBrawlBall ? `⚽ ${val} 球` : isTrophyHeist ? `🏆 ${val} 分` : `👑 ${val} 颗`;
      btn.classList.toggle('active', val === room.crownsToWin);
      btn.disabled = !isHost;
    });

    const chaosOn = Boolean(room.chaosEnabled);
    this.btnChaosToggle.classList.toggle('active', chaosOn);
    this.btnChaosToggle.disabled = !isHost;
    this.btnChaosToggle.textContent = chaosOn ? '🔥 已开启' : '关闭中';

    const activeSel = room.mapSelection ?? room.mapId;
    this.mapSelector.classList.toggle('is-stadium-locked', isBrawlBall);
    for (const btn of Array.from(this.mapSelector.querySelectorAll<HTMLButtonElement>('[data-map]'))) {
      btn.classList.toggle('active', !isBrawlBall && btn.dataset.map === activeSel);
      btn.disabled = !isHost || isBrawlBall;
    }

    this.rosterList.innerHTML = '';
    for (const m of room.members) {
      const card = document.createElement('div');
      card.className = `roster-card ${m.id === localPlayerId ? 'is-self' : ''} ${m.isSpectatorOnly ? 'is-spectator-card' : ''} ${m.disconnected ? 'is-disconnected-card' : ''}`;

      const left = document.createElement('div');
      left.className = 'roster-left';

      const spMeta = SPECIES_PALETTES[m.species] ?? SPECIES_PALETTES.corgi;
      const avatar = document.createElement('div');
      avatar.className = 'roster-avatar';
      avatar.style.background = m.isSpectatorOnly
        ? '#8D99AE'
        : isTeamMode && m.teamId !== null && TEAM_META[m.teamId]
          ? TEAM_META[m.teamId].color
          : m.accentColor;
      avatar.textContent = m.isSpectatorOnly ? '☕' : spMeta.emoji;
      avatar.title = m.isSpectatorOnly ? '吃瓜纯观战席' : spMeta.displayName;

      const nameEl = document.createElement('div');
      nameEl.className = 'roster-name';
      nameEl.textContent = m.id === localPlayerId ? `${m.name} (你)` : m.name;
      nameEl.title = `${m.name} · ${spMeta.displayName}`;

      left.append(avatar, nameEl);

      if (m.isHost) {
        const b = document.createElement('span');
        b.className = 'badge-mini badge-host';
        b.textContent = '房主';
        left.appendChild(b);
      } else if (m.isBot) {
        const b = document.createElement('span');
        b.className = 'badge-mini badge-bot';
        b.textContent = 'AI';
        left.appendChild(b);
      }

      if (m.disconnected) {
        const dc = document.createElement('span');
        dc.className = 'badge-mini badge-reconnecting';
        dc.textContent = '📡 重连中';
        left.appendChild(dc);
      }

      const right = document.createElement('div');
      right.className = 'roster-right';

      if (m.isSpectatorOnly) {
        const specBadge = document.createElement('span');
        specBadge.className = 'badge-mini badge-spectator';
        specBadge.textContent = '☕ 吃瓜观战';
        right.appendChild(specBadge);
      } else {
        if (isTeamMode && m.teamId !== null && TEAM_META[m.teamId]) {
          const tm = TEAM_META[m.teamId];
          const swapBtn = document.createElement('button');
          swapBtn.className = 'team-swap-btn';
          swapBtn.style.background = tm.color;
          swapBtn.textContent = tm.name;
          const canSwap = isHost || m.id === localPlayerId;
          swapBtn.disabled = !canSwap;
          if (canSwap) {
            swapBtn.title = '点击切换队伍';
            swapBtn.addEventListener('click', () => {
              this.cb.onSetTeam(((m.teamId ?? 0) + 1) % teamCount, m.id);
            });
          }
          right.appendChild(swapBtn);
        }

        const readyEl = document.createElement('span');
        readyEl.className = `badge-mini ${m.ready ? 'badge-ready' : 'badge-wait'}`;
        readyEl.textContent = m.ready ? '✅ 就绪' : '⏳ 未准备';
        right.appendChild(readyEl);
      }

      if (isHost && m.isBot) {
        const del = document.createElement('button');
        del.className = 'bot-del-btn';
        del.textContent = '✖';
        del.title = '移除该 AI 猛兽';
        del.addEventListener('click', () => this.cb.onRemoveBot(m.id));
        right.appendChild(del);
      }

      card.append(left, right);
      this.rosterList.appendChild(card);
    }

    if (isHost) {
      const canStart = fighters.length >= MIN_ROOM_PLAYERS;
      this.btnLobbyPrimary.disabled = !canStart;
      this.btnLobbyPrimary.textContent = canStart
        ? `🚀 开始派对！(${fighters.length} 只参战${spectators.length > 0 ? ` · ${spectators.length} 吃瓜` : ''})`
        : '至少需要 2 只参战猛兽才能开局';
      this.lobbyHint.textContent = canStart
        ? isBrawlBall
          ? `🏟️ 专属封闭科幻绿茵球场！率先踢进 ${room.crownsToWin} 球或 150 秒领先夺冠（平分进入⚡黄金金球加时！），赛后领奖台互殴拍照！`
          : isTrophyHeist
            ? `红蓝抢杯对决！率先达成 ${room.crownsToWin} 分或 150 秒高分夺冠（双人合力抬大金杯飞快！），赛后领奖台互殴拍照！`
            : `先集齐 ${room.crownsToWin} 颗皇冠夺得总冠军，赛后 5 秒领奖台互殴抢 C 位拍照！`
        : '点击上方「🤖 + AI」或切回参战席凑齐至少 2 只猛兽开战！';
    } else if (me?.isSpectatorOnly) {
      this.btnLobbyPrimary.disabled = true;
      this.btnLobbyPrimary.textContent = '☕ 你在吃瓜观战席（开局自动俯视围观）';
      this.lobbyHint.textContent = '等待房主开局… 若参战席未满 8 人可随时点上方切换回参战！';
    } else {
      this.btnLobbyPrimary.disabled = false;
      this.btnLobbyPrimary.textContent = me?.ready ? '✅ 已准备（点击取消）' : '✋ 点击准备就绪';
      this.lobbyHint.textContent = '等待房主点击开始派对...';
    }
  }

  getMatchPointBossInfo(room: RoomStateSnapshot | null): {
    bossIds: Set<string>;
    bossNames: string[];
  } {
    const bossIds = new Set<string>();
    const bossNames: string[] = [];
    if (!room || room.crownsToWin < 2 || room.mode === 'trophy_heist' || room.mode === 'brawl_ball') {
      return { bossIds, bossNames };
    }
    const threshold = room.crownsToWin - 1;

    if (room.mode !== 'ffa') {
      const bossTeams = new Set<number>();
      for (const ts of room.teamScores) {
        if (ts.memberCount > 0 && ts.crowns === threshold) {
          bossTeams.add(ts.teamId);
          bossNames.push(ts.name);
        }
      }
      for (const m of room.members) {
        if (m.teamId !== null && bossTeams.has(m.teamId)) {
          bossIds.add(m.id);
        }
      }
    } else {
      for (const m of room.members) {
        if (m.isSpectatorOnly) continue;
        if (m.crowns === threshold) {
          bossIds.add(m.id);
          bossNames.push(m.name);
        }
      }
    }
    return { bossIds, bossNames };
  }

  renderScoreboard(
    room: RoomStateSnapshot,
    localPlayerId: string | null,
    liveTimer: number,
    liveGoldenOt = false
  ): void {
    if (room.mode === 'trophy_heist' || room.mode === 'brawl_ball') {
      const isBall = room.mode === 'brawl_ball';
      const icon = isBall ? '⚽' : '🏆';
      const redScore = room.teamScores.find((t) => t.teamId === 0)?.crowns ?? 0;
      const blueScore = room.teamScores.find((t) => t.teamId === 1)?.crowns ?? 0;
      const isGoldenOt = liveGoldenOt || Boolean(room.goldenOvertime);
      const isFrenzy = room.phase === 'fighting' && !isGoldenOt && liveTimer <= (isBall ? 30.05 : 35.05);
      const secTotal = Math.max(0, Math.ceil(liveTimer));
      const mm = String(Math.floor(secTotal / 60)).padStart(2, '0');
      const ss = String(secTotal % 60).padStart(2, '0');
      const centerText =
        room.phase === 'podium_brawl'
          ? `📸 ${Math.max(1, Math.ceil(liveTimer))}s`
          : isGoldenOt
            ? isBall
              ? '⚡ 黄金金球!'
              : '⚡ 黄金加时!'
            : room.phase === 'fighting'
              ? `${isFrenzy ? '🔥 ' : '⏱️ '}${mm}:${ss}`
              : isBall
                ? '⚽ 猛兽电球赛'
                : '🏆 金杯争夺战';

      const parts: string[] = [
        `
        <div class="trophy-score-strip">
          <div class="trophy-team-box is-red">🔴 红队 <span class="trophy-score-num">${redScore}/${room.crownsToWin}</span> ${icon}</div>
          <div class="trophy-timer-pill ${isGoldenOt ? 'is-golden-ot' : isFrenzy ? 'is-frenzy' : ''}">${centerText}</div>
          <div class="trophy-team-box is-blue">${icon} <span class="trophy-score-num">${blueScore}/${room.crownsToWin}</span> 蓝队 🔵</div>
        </div>
      `,
      ];
      const mut = room.activeMutator && room.activeMutator !== 'none' ? MUTATOR_BY_ID[room.activeMutator] : null;
      if (mut && (room.phase === 'round_intro' || room.phase === 'fighting' || room.phase === 'round_end')) {
        parts.push(
          `<div class="score-mutator-pill" style="--mut-color:${mut.color}" title="${mut.bannerDesc}">${mut.emoji} ${mut.name}</div>`
        );
      }
      this.scoreboardBar.innerHTML = parts.join('');
      return;
    }

    const isOvertime = room.phase === 'fighting' && liveTimer <= 30.05;
    const timeText =
      room.phase === 'fighting'
        ? `${isOvertime ? '🔥 加班狂暴 · ' : ''}⏱️ ${Math.ceil(liveTimer)}s`
        : room.phase === 'podium_brawl'
          ? `📸 ${Math.ceil(liveTimer)}s`
          : `第 ${room.roundNumber} 回合`;

    const parts: string[] = [
      `<div class="score-round-pill ${isOvertime ? 'is-overtime' : ''}">R${room.roundNumber} · ${timeText} · 满${room.crownsToWin}冠胜</div>`,
    ];

    const mut = room.activeMutator && room.activeMutator !== 'none' ? MUTATOR_BY_ID[room.activeMutator] : null;
    if (mut && (room.phase === 'round_intro' || room.phase === 'fighting' || room.phase === 'round_end')) {
      parts.push(
        `<div class="score-mutator-pill" style="--mut-color:${mut.color}" title="${mut.bannerDesc}">${mut.emoji} ${mut.name}</div>`
      );
    }

    const renderCrowns = (count: number) =>
      '👑'.repeat(count) + '⚪'.repeat(Math.max(0, room.crownsToWin - count));
    const mpThreshold = room.crownsToWin >= 2 ? room.crownsToWin - 1 : -1;

    if (room.mode !== 'ffa') {
      for (const ts of room.teamScores) {
        if (ts.memberCount === 0) continue;
        const isOut = room.phase === 'fighting' && ts.aliveCount === 0;
        const isBoss = ts.crowns === mpThreshold;
        parts.push(`
          <div class="score-entry ${isOut ? 'is-out' : ''} ${isBoss ? 'is-boss' : ''}">
            <span class="score-dot" style="background:${ts.color}"></span>
            <span>${ts.name} (${ts.aliveCount}/${ts.memberCount})${isBoss ? ' <b class="score-mp-tag">🎯赛点</b>' : ''}</span>
            <span class="score-crowns">${renderCrowns(ts.crowns)}</span>
          </div>
        `);
      }
    } else {
      const sorted = room.members
        .filter((m) => !m.isSpectatorOnly)
        .sort((a, b) => b.crowns - a.crowns);
      for (const m of sorted) {
        const isOut = room.phase === 'fighting' && !m.alive;
        const isBoss = m.crowns === mpThreshold;
        parts.push(`
          <div class="score-entry ${isOut ? 'is-out' : ''} ${m.id === localPlayerId ? 'is-self' : ''} ${isBoss ? 'is-boss' : ''}">
            <span class="score-dot" style="background:${m.accentColor}"></span>
            <span>${m.name}${isBoss ? ' <b class="score-mp-tag">🎯赛点</b>' : ''}${isOut ? ' 💀' : ''}</span>
            <span class="score-crowns">${renderCrowns(m.crowns)}</span>
          </div>
        `);
      }
    }

    this.scoreboardBar.innerHTML = parts.join('');
  }

  updateLivePhaseHud(
    phase: MatchPhase,
    phaseTimer: number,
    room: RoomStateSnapshot | null,
    localPlayerId: string | null,
    isSpectating: boolean,
    spectatorCooldown: number,
    overtimeActive = false,
    mapState?: MapDynamicSnapshot,
    liveMutator?: MutatorId,
    liveGoldenOt = false,
    spectatorStatus?: { hits: number; goldenReady: boolean },
    goalBannerText?: string
  ): void {
    if (room && (phase === 'fighting' || phase === 'podium_brawl')) {
      this.renderScoreboard(room, localPlayerId, phaseTimer, liveGoldenOt);
    }

    const activeMutId: MutatorId = liveMutator ?? room?.activeMutator ?? 'none';
    const activeMut = activeMutId !== 'none' ? MUTATOR_BY_ID[activeMutId] : null;
    const isTrophyHeist = room?.mode === 'trophy_heist';
    const isBrawlBall = room?.mode === 'brawl_ball';

    const { bossNames } = this.getMatchPointBossInfo(room);
    let sub = '';
    let main = '';
    let mutatorLine = '';
    let compact = false;
    let topStrip = false;
    let podiumMode = false;
    let bossAlert = false;
    let overtimeMode = false;
    let goldenOtMode = false;
    let blackHoleMode = false;

    if (phase === 'round_intro') {
      const sec = Math.ceil(phaseTimer);
      if (isBrawlBall) {
        sub = '⚽ 猛兽电球赛 · 飞踢重炮爆射 · 抱球 3.5 秒过载自爆！';
        main = sec >= 1 ? String(Math.min(3, sec)) : '开球!';
      } else if (isTrophyHeist) {
        sub = '🏆 红蓝抢杯对决 · 双人合力抬金杯飞快！';
        main = sec >= 1 ? String(Math.min(3, sec)) : '抢杯!';
      } else if (bossNames.length > 0) {
        bossAlert = true;
        sub = `🎯 赛点大魔王【${bossNames.join(' / ')}】差 1 冠夺冠！全员集火围殴阻止！`;
        main = sec >= 1 ? String(Math.min(3, sec)) : 'FIGHT!';
      } else {
        sub = `第 ${room?.roundNumber ?? 1} 回合 · 生存淘汰赛`;
        main = sec >= 1 ? String(Math.min(3, sec)) : 'FIGHT!';
      }
      if (activeMut) {
        mutatorLine = `🎲 胡闹词条 ${activeMut.title} · ${activeMut.bannerDesc}`;
      }
    } else if (isBrawlBall && phase === 'fighting' && goalBannerText) {
      goldenOtMode = goalBannerText.includes('GOAL');
      compact = true;
      topStrip = true;
      sub = '进球回放';
      main = goalBannerText;
    } else if (isBrawlBall && phase === 'fighting' && phaseTimer > 148.4 && !liveGoldenOt) {
      sub = '🔴 红队守左门 · 🔵 蓝队守右门 · 助跑飞踢触发超级重炮爆射！';
      main = '⚽ 开球!';
      if (activeMut) {
        mutatorLine = `🎲 ${activeMut.title} · ${activeMut.shortDesc}`;
      }
    } else if (isBrawlBall && phase === 'fighting' && liveGoldenOt) {
      goldenOtMode = true;
      compact = true;
      topStrip = true;
      sub = '突然死亡';
      main = '⚡ 黄金金球加时！下一球立刻绝杀';
    } else if (isTrophyHeist && phase === 'fighting' && phaseTimer > 148.4 && !liveGoldenOt) {
      sub = '把 🏆巨型金杯(+2分) / 🧧摸鱼福袋(+1分) 搬进自家打卡圈！';
      main = '抢杯!';
      if (activeMut) {
        mutatorLine = `🎲 ${activeMut.title} · ${activeMut.shortDesc}`;
      }
    } else if (isTrophyHeist && phase === 'fighting' && liveGoldenOt) {
      goldenOtMode = true;
      compact = true;
      topStrip = true;
      sub = '突然死亡';
      main = '⚡ 黄金加时！先得任意分数立刻绝杀';
    } else if (!isTrophyHeist && !isBrawlBall && phase === 'fighting' && phaseTimer > 88.8) {
      if (bossNames.length > 0) {
        bossAlert = true;
        sub = `🎯 围殴【${bossNames.join(' / ')}】！别让赛点大魔王拿冠！`;
      } else {
        sub = '全员开打！活到最后赢皇冠！';
      }
      main = 'FIGHT!';
      if (activeMut) {
        mutatorLine = `🎲 ${activeMut.title} · ${activeMut.shortDesc}`;
      }
    } else if (phase === 'fighting' && mapState?.blackHole?.phase === 'warning') {
      blackHoleMode = true;
      compact = true;
      topStrip = true;
      const remain = Math.max(0.1, (1 - mapState.blackHole.phaseProgress) * 3.2);
      sub = `${remain.toFixed(1)}s 后爆发强引力`;
      main = '🌀 黑洞引力预警！按住 [右键 / I] 抱紧铁链柱';
    } else if (
      phase === 'fighting' &&
      mapState?.submarine &&
      mapState.submarine.diveStage >= 1 &&
      mapState.elapsed >= 22.0 &&
      mapState.elapsed <= 25.4
    ) {
      blackHoleMode = true;
      compact = true;
      topStrip = true;
      sub = isTrophyHeist ? '中段甲板进水' : '速登中央指挥塔护栏';
      main = '🚨 声呐警报！核潜艇开始下潜';
    } else if (
      isTrophyHeist &&
      phase === 'fighting' &&
      !liveGoldenOt &&
      (overtimeActive || phaseTimer <= 35.0) &&
      phaseTimer > 31.6
    ) {
      overtimeMode = true;
      compact = true;
      topStrip = true;
      sub = '最后 35 秒';
      main = '🔥 加班狂暴冲刺！中央双金杯空降';
    } else if (!isTrophyHeist && !isBrawlBall && phase === 'fighting' && (overtimeActive || phaseTimer <= 30.0) && phaseTimer > 26.8) {
      overtimeMode = true;
      compact = true;
      topStrip = true;
      sub = '最后 30 秒 · 空投狂飙';
      main = '🔥 加班狂暴时刻！';
    } else if (isBrawlBall && phase === 'fighting' && !liveGoldenOt && (overtimeActive || phaseTimer <= 30.0) && phaseTimer > 26.8) {
      overtimeMode = true;
      compact = true;
      topStrip = true;
      sub = '最后 30 秒';
      main = '🔥 终场冲刺时刻！';
    } else if (phase === 'round_end' && room?.roundWinnerText) {
      sub = isTrophyHeist || isBrawlBall ? '比赛结束' : '回合结算';
      main = room.roundWinnerText;
      compact = true;
    } else if (phase === 'podium_brawl') {
      podiumMode = true;
      compact = true;
      sub = `${room?.championText ?? '🏆 总冠军诞生！'} · 不锁操作，快把第一名踹下台抢 C 位！`;
      main = `📸 拍照倒计时 ${Math.max(1, Math.ceil(phaseTimer))} 秒！`;
    }

    if (main) {
      this.matchBanner.classList.remove('hidden');
      this.matchBanner.classList.toggle('compact', compact);
      this.matchBanner.classList.toggle('top-strip', topStrip);
      this.matchBanner.classList.toggle('podium-mode', podiumMode);
      this.matchBanner.classList.toggle('overtime-mode', overtimeMode);
      this.matchBanner.classList.toggle('golden-ot-mode', goldenOtMode);
      this.matchBanner.classList.toggle('blackhole-mode', blackHoleMode);
      this.matchBannerSub.classList.toggle('boss-alert', bossAlert);
      this.matchBannerSub.textContent = sub;
      if (mutatorLine && activeMut) {
        this.matchBannerMutator.classList.remove('hidden');
        this.matchBannerMutator.textContent = mutatorLine;
        this.matchBannerMutator.style.setProperty('--mut-color', activeMut.color);
      } else {
        this.matchBannerMutator.classList.add('hidden');
      }
      if (this.lastBannerText !== main) {
        this.lastBannerText = main;
        this.matchBannerMain.textContent = main;
        this.matchBannerMain.style.animation = 'none';
        void this.matchBannerMain.offsetWidth;
        this.matchBannerMain.style.animation = '';
      }
    } else {
      this.matchBanner.classList.add('hidden');
      this.matchBanner.classList.remove('top-strip', 'overtime-mode', 'golden-ot-mode', 'blackhole-mode');
      this.matchBannerSub.classList.remove('boss-alert');
      this.matchBannerMutator.classList.add('hidden');
      this.lastBannerText = '';
    }

    this.spectatorHud.classList.toggle('hidden', !isSpectating);
    if (isSpectating) {
      const ready = spectatorCooldown <= 0.05;
      const goldenReady = Boolean(spectatorStatus?.goldenReady);
      const streakHits = spectatorStatus?.hits ?? 0;
      const pct = ready
        ? 100
        : Math.max(
            0,
            Math.min(
              100,
              ((SPECTATOR_THROW_COOLDOWN - spectatorCooldown) / SPECTATOR_THROW_COOLDOWN) * 100
            )
          );
      this.specCdFill.style.width = `${pct}%`;
      this.specCdBadge.classList.toggle('cooling', !ready);
      this.specCdBadge.textContent = ready
        ? goldenReady
          ? '🌟 左键发射黄金巨弹!'
          : '✅ 已就绪 · 左键投掷'
        : `⏳ 冷却 ${spectatorCooldown.toFixed(1)}s`;
      if (this.specStreakBadge) {
        this.specStreakBadge.classList.toggle('golden-ready', goldenReady);
        this.specStreakBadge.textContent = goldenReady
          ? '🌟 超级黄金巨弹就绪!'
          : `🎯 狙击充能 ${streakHits}/3`;
      }
    }
  }

  private renderPhotoSettlement(room: RoomStateSnapshot): void {
    this.photoChampionTitle.textContent = room.championText ?? '🏆 本局总冠军诞生！';
    this.polaroidCaption.textContent = `🐾 ${room.championText ?? '摸鱼派对'} · 第 ${room.roundNumber} 回合定格合影`;

    this.awardsGrid.innerHTML = room.awards
      .map(
        (a) => `
      <div class="award-card">
        <div class="award-title">${a.icon} ${a.title}</div>
        <div class="award-winner">${a.winnerName}</div>
        <div class="award-reason">${a.reason}</div>
      </div>
    `
      )
      .join('');

    this.rewardsList.innerHTML = room.rewards
      .map((r) => {
        const medal =
          r.placement === 1 ? '🥇' : r.placement === 2 ? '🥈' : r.placement === 3 ? '🥉' : `#${r.placement}`;
        const isSelf = r.playerId === this.localPlayerId;
        return `
          <div class="reward-row ${isSelf ? 'is-self' : ''}">
            <span><strong>${medal} ${r.name}${isSelf ? ' (你)' : ''}</strong> · <small>${r.breakdown}</small></span>
            <span class="reward-biscuits">+${r.biscuits} 🍪</span>
          </div>
        `;
      })
      .join('');

    // Persist local player's biscuit earnings into WardrobeStore once per finished match!
    const matchKey = `${room.roundNumber}_${room.rewards.map((r) => `${r.playerId}:${r.biscuits}`).join(',')}`;
    if (this.localPlayerId && this.awardedMatchKey !== matchKey) {
      const myReward = room.rewards.find((r) => r.playerId === this.localPlayerId);
      if (myReward) {
        this.awardedMatchKey = matchKey;
        this.wardrobeStore.addBiscuits(myReward.biscuits);
        this.showToast(`🍪 恭喜获得 +${myReward.biscuits} 摸鱼小饼干！回大厅去摇 3D 扭蛋机吧！`);
      }
    }

    const isHost = room.hostId === this.localPlayerId;
    this.btnPlayAgain.classList.toggle('hidden', !isHost);
    this.btnReturnLobby.classList.toggle('hidden', !isHost);
    this.photoWaitText.classList.toggle('hidden', isHost);
  }
}
