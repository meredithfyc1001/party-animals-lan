import {
  COSMETIC_BY_ID,
  COSMETIC_CATALOG,
  DEFAULT_CORGI_LOADOUT,
  DEFAULT_UNLOCKED_IDS,
  DIRECT_BUY_COSTS,
  GACHA_DUPLICATE_REFUND,
  GACHA_MULTI_COST,
  GACHA_SINGLE_COST,
  SPECIES_LIST,
  STARTER_BISCUITS,
  sanitizeLoadout,
  sanitizeSpecies,
  type CosmeticItemSpec,
  type CosmeticLoadout,
  type CosmeticRarity,
  type CosmeticSlot,
  type SpeciesId,
} from '@shared/cosmetics';

const STORAGE_WARDROBE_KEY = 'party_animals_wardrobe_v1';
const STORAGE_BISCUITS_KEY = 'party_animals_biscuits';
const STORAGE_V2_BONUS_KEY = 'party_animals_wardrobe_v2_bonus';
export const WARDROBE_V2_BONUS_BISCUITS = 350;
export const PRESET_SLOT_COUNT = 4;

export interface OutfitPreset {
  species: SpeciesId;
  loadout: CosmeticLoadout;
  savedAt: number;
}

interface PersistedWardrobe {
  species: SpeciesId;
  loadout: CosmeticLoadout;
  unlockedIds: string[];
  biscuits: number;
  presets?: (OutfitPreset | null)[];
}

export interface GachaPullResult {
  item: CosmeticItemSpec;
  isNew: boolean;
  refund: number;
}

const RARITY_WEIGHTS: Record<CosmeticRarity, number> = {
  common: 44,
  rare: 32,
  epic: 17,
  legendary: 7,
};

export class WardrobeStore {
  public species: SpeciesId = 'corgi';
  public loadout: CosmeticLoadout = { ...DEFAULT_CORGI_LOADOUT };
  public unlockedIds = new Set<string>(DEFAULT_UNLOCKED_IDS);
  public biscuits = STARTER_BISCUITS;
  public v2BonusGranted = false;
  public presets: (OutfitPreset | null)[] = Array.from({ length: PRESET_SLOT_COUNT }, () => null);

  private listeners = new Set<() => void>();

  constructor() {
    this.load();
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(): void {
    this.save();
    for (const fn of this.listeners) fn();
  }

  private load(): void {
    try {
      const legacyBiscuitsRaw = localStorage.getItem(STORAGE_BISCUITS_KEY);
      const legacyBiscuits = legacyBiscuitsRaw ? Number(legacyBiscuitsRaw) : NaN;
      const raw = localStorage.getItem(STORAGE_WARDROBE_KEY);

      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedWardrobe>;
        this.species = sanitizeSpecies(parsed.species);
        this.loadout = sanitizeLoadout(parsed.loadout);
        const ids = Array.isArray(parsed.unlockedIds) ? parsed.unlockedIds : [];
        this.unlockedIds = new Set<string>([
          ...DEFAULT_UNLOCKED_IDS,
          ...ids.filter((id) => Boolean(COSMETIC_BY_ID[id])),
        ]);
        const b = Number(parsed.biscuits);
        this.biscuits = Number.isFinite(b) && b >= 0 ? Math.floor(b) : STARTER_BISCUITS;
        // One-time +350 biscuits wardrobe expansion bonus for returning players
        if (localStorage.getItem(STORAGE_V2_BONUS_KEY) !== '1') {
          this.biscuits += WARDROBE_V2_BONUS_BISCUITS;
          localStorage.setItem(STORAGE_V2_BONUS_KEY, '1');
          this.v2BonusGranted = true;
        }
        // Also ensure equipped items are unlocked
        if (!this.unlockedIds.has(this.loadout.BodyMaterial)) {
          this.loadout.BodyMaterial = 'plush_default';
        }
        for (const slot of ['Outfit', 'HeadTop', 'Eyes', 'Neck', 'Back'] as const) {
          const id = this.loadout[slot];
          if (id && !this.unlockedIds.has(id)) this.loadout[slot] = null;
        }
        // Load 4 saved outfit favorite presets safely
        this.presets = Array.from({ length: PRESET_SLOT_COUNT }, (_, idx) => {
          const rawPreset = Array.isArray(parsed.presets) ? parsed.presets[idx] : null;
          if (!rawPreset || typeof rawPreset !== 'object') return null;
          return {
            species: sanitizeSpecies(rawPreset.species),
            loadout: sanitizeLoadout(rawPreset.loadout),
            savedAt: Number.isFinite(Number(rawPreset.savedAt)) ? Number(rawPreset.savedAt) : Date.now(),
          };
        });
        this.save();
      } else {
        // Brand-new player: grant starter biscuits (500) + any existing legacy earnings!
        const bonus = Number.isFinite(legacyBiscuits) && legacyBiscuits > 0 ? Math.floor(legacyBiscuits) : 0;
        this.biscuits = Math.max(STARTER_BISCUITS, STARTER_BISCUITS + bonus);
        this.unlockedIds = new Set<string>(DEFAULT_UNLOCKED_IDS);
        this.species = 'corgi';
        this.loadout = { ...DEFAULT_CORGI_LOADOUT };
        localStorage.setItem(STORAGE_V2_BONUS_KEY, '1');
        this.save();
      }
    } catch {
      this.biscuits = STARTER_BISCUITS;
      this.unlockedIds = new Set<string>(DEFAULT_UNLOCKED_IDS);
    }
  }

  private save(): void {
    const payload: PersistedWardrobe = {
      species: this.species,
      loadout: this.loadout,
      unlockedIds: Array.from(this.unlockedIds),
      biscuits: this.biscuits,
      presets: this.presets,
    };
    try {
      localStorage.setItem(STORAGE_WARDROBE_KEY, JSON.stringify(payload));
      localStorage.setItem(STORAGE_BISCUITS_KEY, String(this.biscuits));
    } catch {
      // Ignore storage quota errors
    }
  }

  addBiscuits(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) return;
    this.biscuits = Math.floor(this.biscuits + amount);
    this.emit();
  }

  setSpecies(species: SpeciesId): void {
    this.species = sanitizeSpecies(species);
    this.emit();
  }

  getPresets(): (OutfitPreset | null)[] {
    return this.presets;
  }

  savePreset(slotIndex: number): OutfitPreset | null {
    if (slotIndex < 0 || slotIndex >= PRESET_SLOT_COUNT) return null;
    const preset: OutfitPreset = {
      species: this.species,
      loadout: { ...this.loadout },
      savedAt: Date.now(),
    };
    this.presets = this.presets.map((p, i) => (i === slotIndex ? preset : p));
    this.emit();
    return preset;
  }

  applyPreset(slotIndex: number): OutfitPreset | null {
    if (slotIndex < 0 || slotIndex >= PRESET_SLOT_COUNT) return null;
    const preset = this.presets[slotIndex];
    if (!preset) return null;

    this.species = sanitizeSpecies(preset.species);
    const next = sanitizeLoadout(preset.loadout);
    if (!this.unlockedIds.has(next.BodyMaterial)) {
      next.BodyMaterial = 'plush_default';
    }
    for (const slot of ['Outfit', 'HeadTop', 'Eyes', 'Neck', 'Back'] as const) {
      const id = next[slot];
      if (id && !this.unlockedIds.has(id)) next[slot] = null;
    }
    this.loadout = next;
    this.emit();
    return preset;
  }

  clearPreset(slotIndex: number): boolean {
    if (slotIndex < 0 || slotIndex >= PRESET_SLOT_COUNT) return false;
    if (!this.presets[slotIndex]) return false;
    this.presets = this.presets.map((p, i) => (i === slotIndex ? null : p));
    this.emit();
    return true;
  }

  isUnlocked(itemId: string): boolean {
    return this.unlockedIds.has(itemId);
  }

  getDirectBuyCost(itemId: string): number {
    const spec = COSMETIC_BY_ID[itemId];
    return spec ? DIRECT_BUY_COSTS[spec.rarity] : 9999;
  }

  canAffordDirectBuy(itemId: string): boolean {
    const spec = COSMETIC_BY_ID[itemId];
    if (!spec || this.unlockedIds.has(itemId)) return false;
    return this.biscuits >= DIRECT_BUY_COSTS[spec.rarity];
  }

  buyAndEquipItem(itemId: string): { spec: CosmeticItemSpec; cost: number } | null {
    const spec = COSMETIC_BY_ID[itemId];
    if (!spec || this.unlockedIds.has(itemId)) return null;
    const cost = DIRECT_BUY_COSTS[spec.rarity];
    if (this.biscuits < cost) return null;

    this.biscuits -= cost;
    this.unlockedIds.add(itemId);
    this.loadout = { ...this.loadout, [spec.slot]: itemId };
    this.emit();
    return { spec, cost };
  }

  equipItem(slot: CosmeticSlot, itemId: string | null): boolean {
    if (itemId === null) {
      if (slot === 'BodyMaterial') {
        this.loadout = { ...this.loadout, BodyMaterial: 'plush_default' };
      } else {
        this.loadout = { ...this.loadout, [slot]: null };
      }
      this.emit();
      return true;
    }

    const spec = COSMETIC_BY_ID[itemId];
    if (!spec || spec.slot !== slot || !this.unlockedIds.has(itemId)) {
      return false;
    }

    // Clicking an already-equipped non-body cosmetic unequips it cleanly
    if (slot !== 'BodyMaterial' && this.loadout[slot] === itemId) {
      this.loadout = { ...this.loadout, [slot]: null };
    } else {
      this.loadout = { ...this.loadout, [slot]: itemId };
    }
    this.emit();
    return true;
  }

  /** One-click Random Wacky Outfit across all 6 species and all unlocked cosmetics! */
  randomizeWackyOutfit(): void {
    // Pick a different species if possible so every click feels lively
    const otherSpecies = SPECIES_LIST.filter((s) => s !== this.species);
    this.species = otherSpecies[Math.floor(Math.random() * otherSpecies.length)] ?? 'corgi';

    const pickUnlocked = (slot: CosmeticSlot): string | null => {
      const pool = COSMETIC_CATALOG.filter(
        (item) => item.slot === slot && this.unlockedIds.has(item.id)
      );
      if (pool.length === 0) return slot === 'BodyMaterial' ? 'plush_default' : null;
      // Slightly prefer non-default BodyMaterial if player unlocked cool skins!
      if (slot === 'BodyMaterial' && pool.length > 1 && Math.random() < 0.72) {
        const nonDefault = pool.filter((i) => i.id !== 'plush_default');
        return nonDefault[Math.floor(Math.random() * nonDefault.length)].id;
      }
      return pool[Math.floor(Math.random() * pool.length)].id;
    };

    this.loadout = {
      BodyMaterial: pickUnlocked('BodyMaterial') ?? 'plush_default',
      Outfit: pickUnlocked('Outfit'),
      HeadTop: pickUnlocked('HeadTop'),
      Eyes: pickUnlocked('Eyes'),
      Neck: pickUnlocked('Neck'),
      Back: pickUnlocked('Back'),
    };
    this.emit();
  }

  getUnlockedCount(): number {
    return this.unlockedIds.size;
  }

  getTotalCosmeticCount(): number {
    return COSMETIC_CATALOG.length;
  }

  canAffordPull(count: 1 | 5): boolean {
    const cost = count === 5 ? GACHA_MULTI_COST : GACHA_SINGLE_COST;
    return this.biscuits >= cost;
  }

  /** Pulls 1 or 5 blind-box capsules from the Gacha pool! */
  pullGacha(count: 1 | 5): GachaPullResult[] | null {
    const cost = count === 5 ? GACHA_MULTI_COST : GACHA_SINGLE_COST;
    if (this.biscuits < cost) return null;

    this.biscuits -= cost;
    const gachaPool = COSMETIC_CATALOG.filter((item) => item.id !== 'plush_default');
    const results: GachaPullResult[] = [];

    for (let i = 0; i < count; i++) {
      const locked = gachaPool.filter((item) => !this.unlockedIds.has(item.id));
      // 92% chance to pull a brand-new item if any remain locked — keeps collection fun & rewarding!
      const candidatePool = locked.length > 0 && Math.random() < 0.92 ? locked : gachaPool;
      const picked = this.weightedPick(candidatePool);

      const isNew = !this.unlockedIds.has(picked.id);
      let refund = 0;
      if (isNew) {
        this.unlockedIds.add(picked.id);
      } else {
        refund = GACHA_DUPLICATE_REFUND;
        this.biscuits += refund;
      }
      results.push({ item: picked, isNew, refund });
    }

    this.emit();
    return results;
  }

  private weightedPick(pool: CosmeticItemSpec[]): CosmeticItemSpec {
    let total = 0;
    for (const item of pool) {
      total += RARITY_WEIGHTS[item.rarity] ?? 20;
    }
    let roll = Math.random() * total;
    for (const item of pool) {
      roll -= RARITY_WEIGHTS[item.rarity] ?? 20;
      if (roll <= 0) return item;
    }
    return pool[pool.length - 1];
  }
}
