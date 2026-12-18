export type SpeciesId =
  | 'corgi'
  | 'orange_cat'
  | 'duck'
  | 'capybara'
  | 'bunny'
  | 'panda';

/** Standardized 5 cosmetic mounting slots per GDD v1.1 */
export type CosmeticSlot = 'BodyMaterial' | 'HeadTop' | 'Eyes' | 'Neck' | 'Back';

export type CosmeticRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface CosmeticLoadout {
  BodyMaterial: string;
  HeadTop: string | null;
  Eyes: string | null;
  Neck: string | null;
  Back: string | null;
}

export interface SpeciesPalette {
  id: SpeciesId;
  displayName: string;
  emoji: string;
  tagline: string;
  primaryColor: string;
  bellyColor: string;
  earInnerColor: string;
  noseColor: string;
  rimColor: string;
}

export interface CosmeticItemSpec {
  id: string;
  slot: CosmeticSlot;
  name: string;
  emoji: string;
  rarity: CosmeticRarity;
  description: string;
  starter?: boolean;
  /** Preview swatch color for UI cards */
  swatch: string;
}

export const COSMETIC_SLOTS: { slot: CosmeticSlot; label: string; emoji: string }[] = [
  { slot: 'BodyMaterial', label: '毛色材质', emoji: '🎨' },
  { slot: 'HeadTop', label: '头饰', emoji: '🎩' },
  { slot: 'Eyes', label: '面饰', emoji: '🕶️' },
  { slot: 'Neck', label: '颈部穿搭', emoji: '🧣' },
  { slot: 'Back', label: '背饰', emoji: '🎒' },
];

export const SPECIES_LIST: SpeciesId[] = [
  'corgi',
  'orange_cat',
  'duck',
  'capybara',
  'bunny',
  'panda',
];

export const SPECIES_PALETTES: Record<SpeciesId, SpeciesPalette> = {
  corgi: {
    id: 'corgi',
    displayName: '憨憨柯基',
    emoji: '🐶',
    tagline: '立耳短腿小翘臀',
    primaryColor: '#F3A148',
    bellyColor: '#FFF6E8',
    earInnerColor: '#F4979C',
    noseColor: '#2B2320',
    rimColor: '#FFE5B8',
  },
  orange_cat: {
    id: 'orange_cat',
    displayName: '大橘猫',
    emoji: '🐱',
    tagline: '十个橘猫九个胖',
    primaryColor: '#F59A3B',
    bellyColor: '#FFF0D4',
    earInnerColor: '#F6A5A0',
    noseColor: '#E57979',
    rimColor: '#FFE7BD',
  },
  duck: {
    id: 'duck',
    displayName: '呆萌鸭',
    emoji: '🦆',
    tagline: '扁黄嘴配头顶呆毛',
    primaryColor: '#FFE05C',
    bellyColor: '#FFF8D6',
    earInnerColor: '#FF9E3B',
    noseColor: '#FF8C24',
    rimColor: '#FFF9C4',
  },
  capybara: {
    id: 'capybara',
    displayName: '卡皮巴拉',
    emoji: '🦫',
    tagline: '情绪绝对稳定的水豚',
    primaryColor: '#A97852',
    bellyColor: '#D6B08E',
    earInnerColor: '#734E34',
    noseColor: '#3C291C',
    rimColor: '#E5C6A8',
  },
  bunny: {
    id: 'bunny',
    displayName: '垂耳暴躁兔',
    emoji: '🐰',
    tagline: '超长物理甩甩双耳',
    primaryColor: '#F6EFE9',
    bellyColor: '#FFFFFF',
    earInnerColor: '#F7A9B8',
    noseColor: '#EC7B96',
    rimColor: '#FFE4EE',
  },
  panda: {
    id: 'panda',
    displayName: '黑眼圈熊猫',
    emoji: '🐼',
    tagline: '自带熬夜加班黑眼圈',
    primaryColor: '#F6F7FA',
    bellyColor: '#FFFFFF',
    earInnerColor: '#24262E',
    noseColor: '#1E2026',
    rimColor: '#DCE8FF',
  },
};

/** 26 cross-species procedural cosmetics across 5 standardized mount slots */
export const COSMETIC_CATALOG: CosmeticItemSpec[] = [
  // ===== 1. BodyMaterial (6 items) =====
  {
    id: 'plush_default',
    slot: 'BodyMaterial',
    name: '原生绒毛',
    emoji: '🧸',
    rarity: 'common',
    description: '软乎乎的毛绒公仔原生质感',
    starter: true,
    swatch: '#F4A950',
  },
  {
    id: 'cow_spots',
    slot: 'BodyMaterial',
    name: '奶牛斑点',
    emoji: '🐄',
    rarity: 'rare',
    description: '经典黑白奶牛花纹，牧场最靓的仔',
    swatch: '#EAECEF',
  },
  {
    id: 'gummy_strawberry',
    slot: 'BodyMaterial',
    name: '草莓果冻',
    emoji: '🍓',
    rarity: 'epic',
    description: 'Q弹半透明草莓软糖 Gummy 着色器',
    swatch: '#FF5D8F',
  },
  {
    id: 'gummy_mint',
    slot: 'BodyMaterial',
    name: '薄荷果冻',
    emoji: '🍃',
    rarity: 'epic',
    description: '清凉半透明薄荷软糖 Gummy 着色器',
    swatch: '#38E4AE',
  },
  {
    id: 'midnight_neon',
    slot: 'BodyMaterial',
    name: '暗夜霓虹',
    emoji: '🌌',
    rarity: 'epic',
    description: '赛博深紫黑底配霓虹青粉流光边缘',
    swatch: '#7B2CBF',
  },
  {
    id: 'gold_legend',
    slot: 'BodyMaterial',
    name: '纯金传说',
    emoji: '✨',
    rarity: 'legendary',
    description: '24K 镜面反光土豪金，挨打也自带高光',
    swatch: '#FFD147',
  },

  // ===== 2. HeadTop (6 items) =====
  {
    id: 'hat_hardhat',
    slot: 'HeadTop',
    name: '工地安全帽',
    emoji: '⛑️',
    rarity: 'common',
    description: '防平底锅防键盘，工位安全第一条',
    starter: true,
    swatch: '#FFD000',
  },
  {
    id: 'hat_tangerine',
    slot: 'HeadTop',
    name: '头顶小橘子',
    emoji: '🍊',
    rarity: 'common',
    description: '卡皮巴拉同款头顶大橘，情绪瞬间稳定',
    swatch: '#FF8811',
  },
  {
    id: 'hat_nightcap',
    slot: 'HeadTop',
    name: '熬夜睡帽',
    emoji: '😴',
    rarity: 'rare',
    description: '蓝白条纹弯尖睡帽，随时准备带薪打盹',
    swatch: '#6EA8FE',
  },
  {
    id: 'hat_plunger',
    slot: 'HeadTop',
    name: '马桶搋子帽',
    emoji: '🪠',
    rarity: 'rare',
    description: '直接把吸盘扣天灵盖上，社死但搞笑',
    swatch: '#E63946',
  },
  {
    id: 'hat_bamboo_copter',
    slot: 'HeadTop',
    name: '竹蜻蜓帽',
    emoji: '🚁',
    rarity: 'epic',
    description: '奔跑跳跃时头顶螺旋桨呼呼狂转！',
    swatch: '#F4C430',
  },
  {
    id: 'hat_crown',
    slot: 'HeadTop',
    name: '金色皇冠',
    emoji: '👑',
    rarity: 'legendary',
    description: '镶嵌红蓝宝石的摸鱼之王专属小皇冠',
    swatch: '#FFBE0B',
  },

  // ===== 3. Eyes / Face (5 items) =====
  {
    id: 'face_geek_glasses',
    slot: 'Eyes',
    name: '程序员黑框镜',
    emoji: '🤓',
    rarity: 'common',
    description: '粗黑方框+反光镜片，一眼资深摸鱼专家',
    starter: true,
    swatch: '#2B2D42',
  },
  {
    id: 'face_bandaid',
    slot: 'Eyes',
    name: '搞笑创可贴',
    emoji: '🩹',
    rarity: 'common',
    description: '斜贴在脸颊的热血战损创可贴',
    swatch: '#F4C7A1',
  },
  {
    id: 'face_clown_nose',
    slot: 'Eyes',
    name: '小丑红鼻子',
    emoji: '🤡',
    rarity: 'rare',
    description: '捏一下好像会发出噗叽声的红球鼻',
    swatch: '#FF2A4B',
  },
  {
    id: 'face_pacifier',
    slot: 'Eyes',
    name: '安抚奶嘴',
    emoji: '👶',
    rarity: 'rare',
    description: '含着奶嘴把同事举过头顶扔下悬崖',
    swatch: '#72EFDD',
  },
  {
    id: 'face_pixel_shades',
    slot: 'Eyes',
    name: '像素墨镜',
    emoji: '🕶️',
    rarity: 'epic',
    description: 'Deal With It 8-bit 像素墨镜，全场最拽',
    swatch: '#1A1A2E',
  },

  // ===== 4. Neck (5 items) =====
  {
    id: 'neck_lanyard',
    slot: 'Neck',
    name: '工牌挂绳',
    emoji: '🪪',
    rarity: 'common',
    description: '蓝色工牌绳配「摸鱼专员」胸卡',
    starter: true,
    swatch: '#3A86FF',
  },
  {
    id: 'neck_red_tie',
    slot: 'Neck',
    name: '打工人红领带',
    emoji: '👔',
    rarity: 'common',
    description: '歪戴红领带，下班前五分钟绝不多干活',
    swatch: '#E63946',
  },
  {
    id: 'neck_bowtie',
    slot: 'Neck',
    name: '派对小领结',
    emoji: '🎀',
    rarity: 'rare',
    description: '粉红波点礼服领结，优雅地把人踹飞',
    swatch: '#FF6B9D',
  },
  {
    id: 'neck_raincoat',
    slot: 'Neck',
    name: '黄色小雨衣',
    emoji: '🧥',
    rarity: 'rare',
    description: '防冰水防滚烫美式咖啡的亮黄小雨衣',
    swatch: '#FFCA3A',
  },
  {
    id: 'neck_super_cape',
    slot: 'Neck',
    name: '超人小披风',
    emoji: '🦸',
    rarity: 'epic',
    description: '自带速度与惯性摆动物理的猩红披风！',
    swatch: '#D90429',
  },

  // ===== 5. Back (4 items) =====
  {
    id: 'back_laptop_bag',
    slot: 'Back',
    name: '双肩电脑包',
    emoji: '🎒',
    rarity: 'common',
    description: '装满沉重需求文档的程序员双肩大背包',
    starter: true,
    swatch: '#4A4E69',
  },
  {
    id: 'back_windup_key',
    slot: 'Back',
    name: '金属发条钥匙',
    emoji: '🔑',
    rarity: 'rare',
    description: '跑动和冲刺时会呼呼加速旋转的玩具发条！',
    swatch: '#F4B942',
  },
  {
    id: 'back_slacker_pennant',
    slot: 'Back',
    name: '「摸鱼冠军」锦旗',
    emoji: '🚩',
    rarity: 'epic',
    description: '背上插着金边大红锦旗，拉满全办公室仇恨！',
    swatch: '#E5383B',
  },
  {
    id: 'back_angel_wings',
    slot: 'Back',
    name: '天使小翅膀',
    emoji: '🪽',
    rarity: 'legendary',
    description: '跳跃冲刺时扑棱扇动的洁白软萌小翅膀',
    swatch: '#E0FBFC',
  },
];

export const COSMETIC_BY_ID: Record<string, CosmeticItemSpec> = Object.fromEntries(
  COSMETIC_CATALOG.map((item) => [item.id, item])
);

export const DEFAULT_UNLOCKED_IDS: string[] = COSMETIC_CATALOG.filter((item) => item.starter).map(
  (item) => item.id
);

export const STARTER_BISCUITS = 300;
export const GACHA_SINGLE_COST = 50;
export const GACHA_MULTI_COST = 225; // 5 pulls for 10% off
export const GACHA_DUPLICATE_REFUND = 25;

export const RARITY_META: Record<
  CosmeticRarity,
  { label: string; color: string; bg: string; glow: string }
> = {
  common: { label: '普通', color: '#4A5568', bg: '#EDF2F7', glow: '#CBD5E0' },
  rare: { label: '稀有', color: '#1A73E8', bg: '#E3F2FD', glow: '#64B5F6' },
  epic: { label: '史诗', color: '#8E24AA', bg: '#F3E5F5', glow: '#CE93D8' },
  legendary: { label: '传说', color: '#C76B00', bg: '#FFF8DC', glow: '#FFD147' },
};

export const DEFAULT_CORGI_LOADOUT: CosmeticLoadout = {
  BodyMaterial: 'plush_default',
  HeadTop: null,
  Eyes: null,
  Neck: null,
  Back: null,
};

export function sanitizeSpecies(species?: unknown): SpeciesId {
  if (typeof species === 'string' && SPECIES_LIST.includes(species as SpeciesId)) {
    return species as SpeciesId;
  }
  return 'corgi';
}

export function sanitizeLoadout(input?: Partial<CosmeticLoadout> | null): CosmeticLoadout {
  const validForSlot = (slot: CosmeticSlot, id: unknown): string | null => {
    if (typeof id !== 'string') return null;
    const item = COSMETIC_BY_ID[id];
    return item && item.slot === slot ? item.id : null;
  };
  return {
    BodyMaterial: validForSlot('BodyMaterial', input?.BodyMaterial) ?? 'plush_default',
    HeadTop: validForSlot('HeadTop', input?.HeadTop),
    Eyes: validForSlot('Eyes', input?.Eyes),
    Neck: validForSlot('Neck', input?.Neck),
    Back: validForSlot('Back', input?.Back),
  };
}

export function createRandomLoadout(allowedIds?: Set<string>): CosmeticLoadout {
  const pickFrom = (slot: CosmeticSlot, allowNone: boolean): string | null => {
    const pool = COSMETIC_CATALOG.filter(
      (i) => i.slot === slot && (!allowedIds || allowedIds.has(i.id))
    );
    if (pool.length === 0) return slot === 'BodyMaterial' ? 'plush_default' : null;
    if (allowNone && Math.random() < 0.14) return null;
    return pool[Math.floor(Math.random() * pool.length)].id;
  };
  return {
    BodyMaterial: pickFrom('BodyMaterial', false) ?? 'plush_default',
    HeadTop: pickFrom('HeadTop', true),
    Eyes: pickFrom('Eyes', true),
    Neck: pickFrom('Neck', true),
    Back: pickFrom('Back', true),
  };
}
