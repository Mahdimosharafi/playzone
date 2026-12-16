import type { PlayerState } from './playerProgress';

export type AvatarId =
  | 'classic-neon'
  | 'hokm-king'
  | 'chess-grandmaster'
  | 'mafia-don'
  | 'cyber-samurai'
  | 'phoenix-mage'
  | 'golden-falcon'
  | 'galaxy-knight'
  | 'ruby-queen'
  | 'legend-dragon';

export type StickerPackId =
  | 'pack-starter'
  | 'pack-cards'
  | 'pack-mafia-party'
  | 'pack-royal';

export type StickerId =
  | 'stk-gg'
  | 'stk-laugh'
  | 'stk-thinking'
  | 'stk-fire'
  | 'stk-hokm-ace'
  | 'stk-kot'
  | 'stk-soor'
  | 'stk-bluff'
  | 'stk-suspect'
  | 'stk-shield'
  | 'stk-boom'
  | 'stk-uno-plus4'
  | 'stk-checkmate'
  | 'stk-mvp'
  | 'stk-hurry'
  | 'stk-trophy-gem';

export type CosmeticRarity = 'رایگان' | 'نادر' | 'حماسی' | 'افسانه‌ای';
export type CosmeticCurrency = 'coins' | 'gems';

export interface CustomAvatarItem {
  id: AvatarId;
  title: string;
  subtitle: string;
  rarity: CosmeticRarity;
  currency: CosmeticCurrency;
  price: number;
  ringGradient: string;
}

export interface ChatStickerItem {
  id: StickerId;
  packId: StickerPackId;
  label: string;
  chatFallbackText: string;
  accentColor: string;
}

export interface StickerPackItem {
  id: StickerPackId;
  title: string;
  subtitle: string;
  rarity: CosmeticRarity;
  currency: CosmeticCurrency;
  price: number;
  stickers: ChatStickerItem[];
}

export const DEFAULT_AVATAR_ID: AvatarId = 'classic-neon';
export const DEFAULT_STICKER_PACK_ID: StickerPackId = 'pack-starter';

export const CUSTOM_AVATARS: readonly CustomAvatarItem[] = [
  {
    id: 'classic-neon',
    title: 'گیمر شبانه',
    subtitle: 'آواتار کلاسیک پلی‌زون با هودی نئونی',
    rarity: 'رایگان',
    currency: 'coins',
    price: 0,
    ringGradient: 'from-violet-600 via-fuchsia-500 to-cyan-400',
  },
  {
    id: 'hokm-king',
    title: 'سلطان حکم',
    subtitle: 'تاج طلایی و شنل سلطنتی مخصوص میز حکم و پاسور',
    rarity: 'نادر',
    currency: 'coins',
    price: 900,
    ringGradient: 'from-amber-400 via-yellow-300 to-orange-500',
  },
  {
    id: 'chess-grandmaster',
    title: 'استاد بزرگ شطرنج',
    subtitle: 'عینک تحلیلی و نشان رخ سفید برای متفکران',
    rarity: 'نادر',
    currency: 'coins',
    price: 1400,
    ringGradient: 'from-cyan-400 via-sky-300 to-indigo-500',
  },
  {
    id: 'mafia-don',
    title: 'پدرخوانده مافیا',
    subtitle: 'کلاه فدورا، عینک دودی و نشان رز سرخ شب مافیا',
    rarity: 'حماسی',
    currency: 'coins',
    price: 1800,
    ringGradient: 'from-rose-600 via-red-500 to-amber-500',
  },
  {
    id: 'cyber-samurai',
    title: 'سامورایی سایبری',
    subtitle: 'کلاه‌خود رزمی با ویزور فیروزه‌ای درخشان',
    rarity: 'حماسی',
    currency: 'gems',
    price: 35,
    ringGradient: 'from-emerald-400 via-cyan-400 to-teal-500',
  },
  {
    id: 'phoenix-mage',
    title: 'جادوگر ققنوس',
    subtitle: 'کلاه جادو و شعله طلایی معماهای فکری',
    rarity: 'حماسی',
    currency: 'coins',
    price: 2600,
    ringGradient: 'from-orange-500 via-amber-400 to-rose-500',
  },
  {
    id: 'golden-falcon',
    title: 'عقاب طلایی',
    subtitle: 'نقاب طلایی قهرمانان لیگ‌ها و تورنمنت‌های هفتگی',
    rarity: 'حماسی',
    currency: 'gems',
    price: 60,
    ringGradient: 'from-yellow-300 via-amber-500 to-yellow-600',
  },
  {
    id: 'galaxy-knight',
    title: 'شوالیه کهکشانی',
    subtitle: 'زره فضایی بنفش و ویزور ستاره‌باران',
    rarity: 'افسانه‌ای',
    currency: 'coins',
    price: 4000,
    ringGradient: 'from-indigo-400 via-fuchsia-500 to-cyan-300',
  },
  {
    id: 'ruby-queen',
    title: 'ملکه یاقوت',
    subtitle: 'تاج زمرد و یاقوت سرخ با قاب سلطنتی درخشان',
    rarity: 'افسانه‌ای',
    currency: 'gems',
    price: 75,
    ringGradient: 'from-pink-500 via-rose-400 to-amber-300',
  },
  {
    id: 'legend-dragon',
    title: 'اژدهای افسانه‌ای',
    subtitle: 'تاج شعله‌ور اژدها — کمیاب‌ترین آواتار میدان نبرد',
    rarity: 'افسانه‌ای',
    currency: 'gems',
    price: 110,
    ringGradient: 'from-amber-300 via-rose-500 to-violet-500',
  },
];

export const STICKER_PACKS: readonly StickerPackItem[] = [
  {
    id: 'pack-starter',
    title: 'پک پایه دورهمی',
    subtitle: 'واکنش‌های سریع و صمیمی برای شروع هر اتاق آنلاین',
    rarity: 'رایگان',
    currency: 'coins',
    price: 0,
    stickers: [
      {
        id: 'stk-gg',
        packId: 'pack-starter',
        label: 'عالی بود!',
        chatFallbackText: '🏆 عالی بود!',
        accentColor: '#fbbf24',
      },
      {
        id: 'stk-laugh',
        packId: 'pack-starter',
        label: 'از خنده ترکیدم!',
        chatFallbackText: '😂 از خنده ترکیدم!',
        accentColor: '#38bdf8',
      },
      {
        id: 'stk-thinking',
        packId: 'pack-starter',
        label: 'بذار فکر کنم...',
        chatFallbackText: '🤔 بذار فکر کنم...',
        accentColor: '#a78bfa',
      },
      {
        id: 'stk-fire',
        packId: 'pack-starter',
        label: 'آتیش زدی!',
        chatFallbackText: '🔥 آتیش زدی!',
        accentColor: '#fb7185',
      },
    ],
  },
  {
    id: 'pack-cards',
    title: 'پک کل‌کل حکم و پاسور',
    subtitle: 'استیکرهای مخصوص تک حکم، کُت کردن، سور زدن و بلوف',
    rarity: 'نادر',
    currency: 'coins',
    price: 1100,
    stickers: [
      {
        id: 'stk-hokm-ace',
        packId: 'pack-cards',
        label: 'تک حکم!',
        chatFallbackText: '♠️ تک حکم اومد!',
        accentColor: '#f59e0b',
      },
      {
        id: 'stk-kot',
        packId: 'pack-cards',
        label: 'کُت شدی!',
        chatFallbackText: '👑 حریف کُت شد!',
        accentColor: '#f43f5e',
      },
      {
        id: 'stk-soor',
        packId: 'pack-cards',
        label: 'سور زدم!',
        chatFallbackText: '✨ سور ۵ امتیازی!',
        accentColor: '#22d3ee',
      },
      {
        id: 'stk-bluff',
        packId: 'pack-cards',
        label: 'بلوف نزن!',
        chatFallbackText: '🦊 بلوف نزن حواسم هست!',
        accentColor: '#fb923c',
      },
    ],
  },
  {
    id: 'pack-mafia-party',
    title: 'پک شب مافیا و دورهمی',
    subtitle: 'مخصوص اتهام‌زنی مافیا، سپر دکتر، انفجار و +۴ اونو',
    rarity: 'حماسی',
    currency: 'gems',
    price: 30,
    stickers: [
      {
        id: 'stk-suspect',
        packId: 'pack-mafia-party',
        label: 'مشکوک میزنی!',
        chatFallbackText: '🕵️ خیلی مشکوک میزنی!',
        accentColor: '#f43f5e',
      },
      {
        id: 'stk-shield',
        packId: 'pack-mafia-party',
        label: 'دکتر نجاتت داد!',
        chatFallbackText: '🛡️ سیو طلایی دکتر!',
        accentColor: '#34d399',
      },
      {
        id: 'stk-boom',
        packId: 'pack-mafia-party',
        label: 'حذف شد!',
        chatFallbackText: '💥 بمب خورد و حذف شد!',
        accentColor: '#f97316',
      },
      {
        id: 'stk-uno-plus4',
        packId: 'pack-mafia-party',
        label: '+۴ بخور!',
        chatFallbackText: '🃏 چهار کارت بکش!',
        accentColor: '#c084fc',
      },
    ],
  },
  {
    id: 'pack-royal',
    title: 'پک افسانه‌ای قهرمانان',
    subtitle: 'استیکرهای کیش و مات، ستاره میدان و جام الماس',
    rarity: 'افسانه‌ای',
    currency: 'gems',
    price: 65,
    stickers: [
      {
        id: 'stk-checkmate',
        packId: 'pack-royal',
        label: 'کیش و مات!',
        chatFallbackText: '♟️ کیش و مات تمام!',
        accentColor: '#38bdf8',
      },
      {
        id: 'stk-mvp',
        packId: 'pack-royal',
        label: 'ستاره بازی!',
        chatFallbackText: '💎 ستاره برتر بازی!',
        accentColor: '#e879f9',
      },
      {
        id: 'stk-hurry',
        packId: 'pack-royal',
        label: 'زودتر بازی کن!',
        chatFallbackText: '⏳ نوبتت داره تموم میشه!',
        accentColor: '#fbbf24',
      },
      {
        id: 'stk-trophy-gem',
        packId: 'pack-royal',
        label: 'قهرمان لیگ!',
        chatFallbackText: '👑 قهرمان این دست!',
        accentColor: '#facc15',
      },
    ],
  },
];

export const ALL_CHAT_STICKERS: readonly ChatStickerItem[] = STICKER_PACKS.flatMap(
  (pack) => pack.stickers
);

export function getAvatarMeta(avatarId: string | undefined | null): CustomAvatarItem {
  return (
    CUSTOM_AVATARS.find((item) => item.id === avatarId) || CUSTOM_AVATARS[0]
  );
}

export function isValidAvatarId(avatarId: unknown): avatarId is AvatarId {
  return typeof avatarId === 'string' && CUSTOM_AVATARS.some((a) => a.id === avatarId);
}

export function getStickerMeta(stickerId: string | undefined | null): ChatStickerItem | null {
  if (!stickerId) return null;
  return ALL_CHAT_STICKERS.find((s) => s.id === stickerId) || null;
}

export function isValidStickerId(stickerId: unknown): stickerId is StickerId {
  return typeof stickerId === 'string' && ALL_CHAT_STICKERS.some((s) => s.id === stickerId);
}

export function getOwnedAvatarList(ownedAvatars?: readonly string[]): AvatarId[] {
  const valid = new Set<AvatarId>([DEFAULT_AVATAR_ID]);
  if (Array.isArray(ownedAvatars)) {
    for (const id of ownedAvatars) {
      if (isValidAvatarId(id)) valid.add(id);
    }
  }
  return Array.from(valid);
}

export function getOwnedStickerPackList(ownedPacks?: readonly string[]): StickerPackId[] {
  const valid = new Set<StickerPackId>([DEFAULT_STICKER_PACK_ID]);
  if (Array.isArray(ownedPacks)) {
    for (const id of ownedPacks) {
      if (STICKER_PACKS.some((p) => p.id === id)) {
        valid.add(id as StickerPackId);
      }
    }
  }
  return Array.from(valid);
}

export function getUnlockedStickersForPlayer(ownedPacks?: readonly string[]): ChatStickerItem[] {
  const ownedSet = new Set(getOwnedStickerPackList(ownedPacks));
  return STICKER_PACKS.filter((p) => ownedSet.has(p.id)).flatMap((p) => p.stickers);
}

export function purchaseAvatar(
  state: PlayerState,
  avatarId: AvatarId
): { nextState: PlayerState; error?: string; item?: CustomAvatarItem } {
  const item = CUSTOM_AVATARS.find((a) => a.id === avatarId);
  if (!item) {
    return { nextState: state, error: 'آواتار مورد نظر پیدا نشد.' };
  }
  const owned = getOwnedAvatarList(state.ownedAvatars);
  if (owned.includes(avatarId)) {
    return {
      nextState: { ...state, ownedAvatars: owned, equippedAvatar: avatarId },
      item,
    };
  }
  if (item.currency === 'coins' && state.coins < item.price) {
    return { nextState: state, error: 'سکه کافی برای خرید این آواتار ندارید!' };
  }
  if (item.currency === 'gems' && state.gems < item.price) {
    return { nextState: state, error: 'الماس کافی برای خرید این آواتار ندارید!' };
  }

  return {
    nextState: {
      ...state,
      coins: item.currency === 'coins' ? state.coins - item.price : state.coins,
      gems: item.currency === 'gems' ? state.gems - item.price : state.gems,
      ownedAvatars: [...owned, avatarId],
      equippedAvatar: avatarId,
    },
    item,
  };
}

export function equipAvatar(
  state: PlayerState,
  avatarId: AvatarId
): { nextState: PlayerState; error?: string } {
  const owned = getOwnedAvatarList(state.ownedAvatars);
  if (!owned.includes(avatarId)) {
    return { nextState: state, error: 'ابتدا باید این آواتار را از فروشگاه خریداری کنید.' };
  }
  return {
    nextState: {
      ...state,
      ownedAvatars: owned,
      equippedAvatar: avatarId,
    },
  };
}

export function purchaseStickerPack(
  state: PlayerState,
  packId: StickerPackId
): { nextState: PlayerState; error?: string; pack?: StickerPackItem } {
  const pack = STICKER_PACKS.find((p) => p.id === packId);
  if (!pack) {
    return { nextState: state, error: 'پک استیکر مورد نظر پیدا نشد.' };
  }
  const owned = getOwnedStickerPackList(state.ownedStickerPacks);
  if (owned.includes(packId)) {
    return { nextState: state, error: 'این پک استیکر قبلاً برای شما باز شده است.' };
  }
  if (pack.currency === 'coins' && state.coins < pack.price) {
    return { nextState: state, error: 'سکه کافی برای خرید این پک استیکر ندارید!' };
  }
  if (pack.currency === 'gems' && state.gems < pack.price) {
    return { nextState: state, error: 'الماس کافی برای خرید این پک استیکر ندارید!' };
  }

  return {
    nextState: {
      ...state,
      coins: pack.currency === 'coins' ? state.coins - pack.price : state.coins,
      gems: pack.currency === 'gems' ? state.gems - pack.price : state.gems,
      ownedStickerPacks: [...owned, packId],
    },
    pack,
  };
}
