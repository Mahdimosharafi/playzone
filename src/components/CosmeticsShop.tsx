import React, { useState } from 'react';
import { Check, Coins, Gem, Lock, ShoppingBag, Smile, UserCheck } from 'lucide-react';
import {
  CUSTOM_AVATARS,
  STICKER_PACKS,
  getAvatarMeta,
  getOwnedAvatarList,
  getOwnedStickerPackList,
  type AvatarId,
  type StickerPackId,
} from '../logic/cosmeticsCatalog';
import type { PlayerState } from '../logic/playerProgress';
import { ChatStickerArt } from './artwork/ChatStickerArt';
import { UserAvatar } from './artwork/UserAvatar';

export type ShopSectionTab = 'avatars' | 'stickers' | 'currency';

interface CosmeticsShopProps {
  player: PlayerState;
  initialTab?: ShopSectionTab;
  onBuyOrEquipAvatar: (avatarId: AvatarId) => { ok: boolean; message: string };
  onBuyStickerPack: (packId: StickerPackId) => { ok: boolean; message: string };
  onExchangeGems: (gems: number, coins: number) => void;
}

const RARITY_COLOR: Record<string, string> = {
  رایگان: 'text-slate-300',
  نادر: 'text-cyan-300',
  حماسی: 'text-violet-300',
  افسانه‌ای: 'text-amber-300',
};

export const CosmeticsShop: React.FC<CosmeticsShopProps> = ({
  player,
  initialTab = 'avatars',
  onBuyOrEquipAvatar,
  onBuyStickerPack,
  onExchangeGems,
}) => {
  const [tab, setTab] = useState<ShopSectionTab>(initialTab);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const ownedAvatars = getOwnedAvatarList(player.ownedAvatars);
  const ownedPacks = getOwnedStickerPackList(player.ownedStickerPacks);
  const equippedMeta = getAvatarMeta(player.equippedAvatar);

  const handleAvatarAction = (avatarId: AvatarId) => {
    const res = onBuyOrEquipAvatar(avatarId);
    setNotice({ ok: res.ok, text: res.message });
  };

  const handlePackBuy = (packId: StickerPackId) => {
    const res = onBuyStickerPack(packId);
    setNotice({ ok: res.ok, text: res.message });
  };

  return (
    <div className="space-y-4">
      {/* Shop Header & Live Currency Balance */}
      <div className="flex flex-wrap items-center justify-between gap-3 pl-9">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-violet-600/25 border border-violet-400/40 flex items-center justify-center text-violet-300 shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white">فروشگاه PlayZone</h2>
            <p className="text-xs text-slate-400">
              آواتارهای سفارشی، پک استیکرهای چت و تبدیل الماس
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
          <span className="inline-flex items-center gap-1.5 text-amber-300">
            <Coins className="w-4 h-4" />
            <span>{player.coins.toLocaleString('en-US')} سکه</span>
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5 text-fuchsia-300">
            <Gem className="w-4 h-4" />
            <span>{player.gems.toLocaleString('en-US')} الماس</span>
          </span>
        </div>
      </div>

      {/* Segmented Section Tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#090713] border border-white/10">
        <button
          type="button"
          onClick={() => {
            setTab('avatars');
            setNotice(null);
          }}
          className={`py-2 px-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
            tab === 'avatars'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'text-slate-300 hover:text-white hover:bg-white/5'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5 shrink-0" />
          <span>آواتارهای سفارشی</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab('stickers');
            setNotice(null);
          }}
          className={`py-2 px-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
            tab === 'stickers'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'text-slate-300 hover:text-white hover:bg-white/5'
          }`}
        >
          <Smile className="w-3.5 h-3.5 shrink-0" />
          <span>استیکرهای چت</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab('currency');
            setNotice(null);
          }}
          className={`py-2 px-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
            tab === 'currency'
              ? 'bg-violet-600 text-white shadow-sm'
              : 'text-slate-300 hover:text-white hover:bg-white/5'
          }`}
        >
          <Coins className="w-3.5 h-3.5 shrink-0" />
          <span>تبدیل الماس</span>
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold ${
            notice.ok
              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
              : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* TAB 1: CUSTOM AVATARS */}
      {tab === 'avatars' && (
        <div className="space-y-3.5">
          {/* Currently Equipped Preview Strip */}
          <div className="rounded-2xl bg-[#181330] border border-violet-400/35 p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <UserAvatar avatarId={equippedMeta.id} size={54} />
              <div>
                <div className="text-[11px] text-slate-400">آواتار فعال فعلی شما</div>
                <div className="text-sm font-extrabold text-white">{equippedMeta.title}</div>
                <div className="text-xs text-slate-300 mt-0.5">
                  {ownedAvatars.length.toLocaleString('fa-IR')} از{' '}
                  {CUSTOM_AVATARS.length.toLocaleString('fa-IR')} آواتار باز شده
                </div>
              </div>
            </div>
            <span className="text-xs font-bold text-emerald-300 whitespace-nowrap">
              قابل نمایش در تمام بازی‌ها ✓
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {CUSTOM_AVATARS.map((item) => {
              const owned = ownedAvatars.includes(item.id);
              const equipped = player.equippedAvatar === item.id;
              const canAfford =
                item.currency === 'coins'
                  ? player.coins >= item.price
                  : player.gems >= item.price;

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl p-3 border flex items-center justify-between gap-3 transition-colors ${
                    equipped
                      ? 'bg-violet-600/20 border-violet-400/70'
                      : 'bg-[#0e0b1d] border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar avatarId={item.id} size={50} />
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-white truncate">{item.title}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5">
                        <span className={RARITY_COLOR[item.rarity] || 'text-slate-300'}>
                          {item.rarity}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{item.subtitle}</span>
                      </div>
                    </div>
                  </div>

                  {equipped ? (
                    <span className="px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      <span>تجهیز شده</span>
                    </span>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => handleAvatarAction(item.id)}
                      className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-violet-600 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    >
                      انتخاب آواتار
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAvatarAction(item.id)}
                      aria-label={`خرید آواتار ${item.title}`}
                      className={`px-3 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1 tabular-nums transition-colors ${
                        canAfford
                          ? item.currency === 'gems'
                            ? 'bg-fuchsia-600 hover:bg-fuchsia-500 text-white'
                            : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                          : 'bg-white/5 border border-white/10 text-slate-400 hover:bg-white/10'
                      }`}
                    >
                      {!canAfford && <Lock className="w-3 h-3" />}
                      <span>
                        {item.price.toLocaleString('en-US')}{' '}
                        {item.currency === 'coins' ? 'سکه' : 'الماس'}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: CHAT STICKER PACKS */}
      {tab === 'stickers' && (
        <div className="space-y-3">
          <div className="text-xs text-slate-300">
            استیکرها پس از باز شدن در تمام لابی‌ها و چت آنلاین بازی‌ها قابل ارسال هستند (
            {ownedPacks.length.toLocaleString('fa-IR')} از{' '}
            {STICKER_PACKS.length.toLocaleString('fa-IR')} پک باز شده).
          </div>

          <div className="space-y-3">
            {STICKER_PACKS.map((pack) => {
              const owned = ownedPacks.includes(pack.id);
              const canAfford =
                pack.currency === 'coins'
                  ? player.coins >= pack.price
                  : player.gems >= pack.price;

              return (
                <div
                  key={pack.id}
                  className={`rounded-2xl border p-3.5 space-y-3 ${
                    owned
                      ? 'bg-[#17122b] border-emerald-400/35'
                      : 'bg-[#0e0b1d] border-white/10'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-extrabold text-white flex items-center gap-2">
                        <span>{pack.title}</span>
                        <span className={`text-[11px] font-bold ${RARITY_COLOR[pack.rarity] || ''}`}>
                          · {pack.rarity}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">{pack.subtitle}</div>
                    </div>

                    {owned ? (
                      <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold whitespace-nowrap inline-flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" />
                        <span>باز شده ✓</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handlePackBuy(pack.id)}
                        aria-label={`خرید ${pack.title}`}
                        className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 tabular-nums transition-colors ${
                          canAfford
                            ? pack.currency === 'gems'
                              ? 'bg-fuchsia-600 hover:bg-fuchsia-500 text-white'
                              : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-white/5 border border-white/10 text-slate-400 hover:bg-white/10'
                        }`}
                      >
                        {!canAfford && <Lock className="w-3 h-3" />}
                        <span>
                          خرید پک ({pack.price.toLocaleString('en-US')}{' '}
                          {pack.currency === 'coins' ? 'سکه' : 'الماس'})
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Live 4-Sticker Preview Row */}
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    {pack.stickers.map((stk) => (
                      <div
                        key={stk.id}
                        className="rounded-xl bg-[#090713] border border-white/10 py-2 px-1 flex flex-col items-center justify-center"
                      >
                        <ChatStickerArt stickerId={stk.id} size={48} showLabel />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: GEM -> COIN PACKS */}
      {tab === 'currency' && (
        <div className="space-y-2.5">
          <p className="text-xs text-slate-300 mb-2">
            الماس‌های خود را به سکه بازی تبدیل کنید تا آواتارها و پک‌های بیشتری بخرید.
          </p>
          {[
            { gems: 25, coins: 600, label: 'بسته برنزی' },
            { gems: 50, coins: 1400, label: 'بسته نقره‌ای' },
            { gems: 100, coins: 3200, label: 'بسته طلایی' },
          ].map((pack) => (
            <div
              key={pack.gems}
              className="flex items-center justify-between px-4 py-3 rounded-2xl bg-[#0e0b1d] border border-white/10"
            >
              <div>
                <div className="text-sm font-bold text-white">{pack.label}</div>
                <div className="text-xs text-amber-300 font-semibold tabular-nums">
                  +{pack.coins.toLocaleString('en-US')} سکه
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (player.gems < pack.gems) {
                    setNotice({ ok: false, text: 'الماس کافی ندارید!' });
                  } else {
                    onExchangeGems(pack.gems, pack.coins);
                    setNotice({
                      ok: true,
                      text: `${pack.coins.toLocaleString('en-US')} سکه اضافه شد!`,
                    });
                  }
                }}
                className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold tabular-nums cursor-pointer whitespace-nowrap"
              >
                {pack.gems} الماس
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
