import React from 'react';
import { Bell, ChevronRight, Crown, Plus } from 'lucide-react';
import { UserAvatar } from './artwork/UserAvatar';

interface TopHeaderProps {
  playerName: string;
  level: number;
  coins: number;
  gems: number;
  equippedAvatar?: string;
  unreadNotifications: number;
  onOpenProfile: () => void;
  onOpenShop: () => void;
  onOpenNotifications: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  playerName,
  level,
  coins,
  gems,
  equippedAvatar,
  unreadNotifications,
  onOpenProfile,
  onOpenShop,
  onOpenNotifications,
}) => {
  return (
    <header
      dir="ltr"
      className="flex items-center justify-between gap-1.5 sm:gap-4 pt-3 pb-2"
    >
      {/* Left: Profile Avatar + Name + Level */}
      <button
        type="button"
        onClick={onOpenProfile}
        aria-label={`پروفایل ${playerName}`}
        className="flex items-center gap-2 sm:gap-3 text-left group min-h-[44px] rounded-2xl pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 shrink-0"
      >
        <UserAvatar
          avatarId={equippedAvatar}
          size={42}
          className="sm:w-[50px] sm:h-[50px] transition-transform duration-200 group-hover:scale-105"
        />
        <div className="flex flex-col items-start">
          <div className="flex items-center gap-0.5 text-white font-bold text-sm sm:text-base tracking-tight whitespace-nowrap">
            <span className="truncate max-w-[82px] sm:max-w-[150px]">{playerName}</span>
            <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </div>
          <div className="mt-0.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#161329]/90 border border-violet-500/30 shadow-inner whitespace-nowrap">
            <Crown className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-amber-400 fill-amber-400 shrink-0" />
            <span className="text-[10px] sm:text-xs font-semibold text-violet-100 tabular-nums whitespace-nowrap">
              Level {level}
            </span>
          </div>
        </div>
      </button>

      {/* Right: Coins, Gems, Notification Bell */}
      <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
        {/* Coins Pill */}
        <button
          type="button"
          onClick={onOpenShop}
          aria-label={`سکه ها: ${coins.toLocaleString()} - باز کردن فروشگاه`}
          className="flex items-center gap-1 sm:gap-2 h-8 sm:h-10 pl-1 pr-1 sm:pl-2 sm:pr-1.5 rounded-full bg-[#151226]/95 border border-amber-400/25 hover:border-amber-400/55 transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-amber-600 flex items-center justify-center shadow-[0_0_8px_rgba(245,158,11,0.5)] shrink-0">
            <span className="text-[10px] sm:text-[11px] font-black text-amber-950">★</span>
          </span>
          <span className="text-[11px] sm:text-sm font-bold text-white tabular-nums">
            {coins.toLocaleString('en-US')}
          </span>
          <span className="w-4 h-4 sm:w-6 sm:h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200 shrink-0">
            <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          </span>
        </button>

        {/* Gems Pill */}
        <button
          type="button"
          onClick={onOpenShop}
          aria-label={`الماس ها: ${gems.toLocaleString()} - باز کردن فروشگاه`}
          className="flex items-center gap-1 sm:gap-2 h-8 sm:h-10 pl-1 pr-1 sm:pl-2 sm:pr-1.5 rounded-full bg-[#151226]/95 border border-violet-400/25 hover:border-violet-400/55 transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-gradient-to-br from-fuchsia-400 via-violet-500 to-indigo-600 flex items-center justify-center shadow-[0_0_8px_rgba(168,85,247,0.5)] shrink-0">
            <svg viewBox="0 0 16 16" className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-white" aria-hidden="true">
              <polygon points="4,2 12,2 15,6 8,14 1,6" />
            </svg>
          </span>
          <span className="text-[11px] sm:text-sm font-bold text-white tabular-nums">
            {gems.toLocaleString('en-US')}
          </span>
          <span className="w-4 h-4 sm:w-6 sm:h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200 shrink-0">
            <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          </span>
        </button>

        {/* Notification Bell */}
        <button
          type="button"
          onClick={onOpenNotifications}
          aria-label="اعلان‌ها"
          className="relative w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#151226]/95 border border-white/12 hover:border-violet-400/50 flex items-center justify-center text-slate-200 transition-colors shrink-0 cursor-pointer"
        >
          <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
          {unreadNotifications > 0 && (
            <span className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5 w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-rose-500 ring-2 ring-[#151226]" />
          )}
        </button>
      </div>
    </header>
  );
};
