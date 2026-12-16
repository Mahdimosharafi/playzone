import React from 'react';
import { Gift, Settings, Trophy, Users } from 'lucide-react';

export type QuickActionType = 'leaderboard' | 'friends-play' | 'daily-reward' | 'settings';

interface QuickActionsBarProps {
  dailyRewardAvailable: boolean;
  onAction: (action: QuickActionType) => void;
}

export const QuickActionsBar: React.FC<QuickActionsBarProps> = ({
  dailyRewardAvailable,
  onAction,
}) => {
  return (
    <section aria-label="دسترسی سریع" dir="ltr" className="grid grid-cols-4 gap-2 sm:gap-3.5">
      {/* 1. Leaderboard (Visual Left in screenshot) */}
      <button
        type="button"
        onClick={() => onAction('leaderboard')}
        className="group relative flex flex-col items-center justify-center gap-1.5 min-h-[76px] sm:min-h-[88px] px-1.5 py-2.5 rounded-2xl bg-[#110e1f]/95 border border-white/10 hover:border-amber-400/45 hover:bg-[#191430] transition-all cursor-pointer"
      >
        <div className="w-9 h-9 rounded-xl bg-amber-500/10 flex items-center justify-center group-hover:scale-105 transition-transform">
          <Trophy className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400 fill-amber-400/25" />
        </div>
        <span className="text-[11px] sm:text-xs font-semibold text-slate-200 whitespace-nowrap">
          جدول رتبه‌بندی
        </span>
      </button>

      {/* 2. Play with Friends */}
      <button
        type="button"
        onClick={() => onAction('friends-play')}
        className="group relative flex flex-col items-center justify-center gap-1.5 min-h-[76px] sm:min-h-[88px] px-1.5 py-2.5 rounded-2xl bg-[#110e1f]/95 border border-white/10 hover:border-violet-400/45 hover:bg-[#191430] transition-all cursor-pointer"
      >
        <div className="w-9 h-9 rounded-xl bg-violet-500/10 flex items-center justify-center group-hover:scale-105 transition-transform">
          <Users className="w-5 h-5 sm:w-6 sm:h-6 text-violet-300" />
        </div>
        <span className="text-[11px] sm:text-xs font-semibold text-slate-200 whitespace-nowrap">
          بازی با دوستان
        </span>
      </button>

      {/* 3. Daily Rewards */}
      <button
        type="button"
        onClick={() => onAction('daily-reward')}
        className="group relative flex flex-col items-center justify-center gap-1.5 min-h-[76px] sm:min-h-[88px] px-1.5 py-2.5 rounded-2xl bg-[#110e1f]/95 border border-white/10 hover:border-amber-400/45 hover:bg-[#191430] transition-all cursor-pointer"
      >
        {dailyRewardAvailable && (
          <span
            aria-label="جایزه آماده دریافت"
            className="absolute top-2.5 right-3 sm:right-5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-[#110e1f]"
          />
        )}
        <div className="w-9 h-9 rounded-xl bg-amber-400/10 flex items-center justify-center group-hover:scale-105 transition-transform">
          <Gift className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400" />
        </div>
        <span className="text-[11px] sm:text-xs font-semibold text-slate-200 whitespace-nowrap">
          جوایز روزانه
        </span>
      </button>

      {/* 4. Settings */}
      <button
        type="button"
        onClick={() => onAction('settings')}
        className="group relative flex flex-col items-center justify-center gap-1.5 min-h-[76px] sm:min-h-[88px] px-1.5 py-2.5 rounded-2xl bg-[#110e1f]/95 border border-white/10 hover:border-slate-400/45 hover:bg-[#191430] transition-all cursor-pointer"
      >
        <div className="w-9 h-9 rounded-xl bg-slate-400/10 flex items-center justify-center group-hover:rotate-45 transition-transform duration-300">
          <Settings className="w-5 h-5 sm:w-6 sm:h-6 text-slate-300" />
        </div>
        <span className="text-[11px] sm:text-xs font-semibold text-slate-200 whitespace-nowrap">
          تنظیمات
        </span>
      </button>
    </section>
  );
};
