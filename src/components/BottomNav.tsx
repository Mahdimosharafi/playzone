import React from 'react';
import { BarChart3, Gamepad2, Home, Trophy, User, Users } from 'lucide-react';

export type NavTab = 'home' | 'games' | 'tournaments' | 'stats' | 'friends' | 'profile';

interface BottomNavProps {
  activeTab: NavTab;
  onChangeTab: (tab: NavTab) => void;
}

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  mobileLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'خانه', icon: Home },
  { id: 'games', label: 'بازی‌ها', icon: Gamepad2 },
  { id: 'tournaments', label: 'تورنمنت', icon: Trophy },
  { id: 'stats', label: 'آمار و رکورد', mobileLabel: 'آمار', icon: BarChart3 },
  { id: 'friends', label: 'دوستان', icon: Users },
  { id: 'profile', label: 'پروفایل', icon: User },
];

export const DesktopNavStrip: React.FC<BottomNavProps> = ({ activeTab, onChangeTab }) => {
  return (
    <nav
      aria-label="ناوبری دسکتاپ"
      dir="ltr"
      className="hidden lg:grid grid-cols-6 items-center max-w-3xl mx-auto p-1 rounded-2xl bg-[#110d22]/90 border border-violet-500/25 shadow-lg"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChangeTab(item.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              isActive
                ? 'bg-violet-600 text-white shadow-[0_0_16px_rgba(124,58,237,0.45)]'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onChangeTab }) => {
  return (
    <nav
      aria-label="ناوبری اصلی"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40"
    >
      <div
        dir="ltr"
        className="relative grid grid-cols-6 items-center h-[68px] bg-[#0e0b1c]/95 backdrop-blur-xl border-t border-violet-500/25 px-1.5"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className="relative flex flex-col items-center justify-center h-full min-h-[44px] gap-1 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 rounded-xl"
            >
              {isActive && (
                <>
                  <span
                    aria-hidden="true"
                    className="absolute -top-2 w-14 h-12 rounded-full bg-violet-600/35 blur-md pointer-events-none"
                  />
                  <span
                    aria-hidden="true"
                    className="w-9 h-1 rounded-full bg-gradient-to-r from-violet-400 via-fuchsia-400 to-violet-400 shadow-[0_0_12px_#8b5cf6] absolute bottom-0.5"
                  />
                </>
              )}
              <div
                className={`relative z-10 flex items-center justify-center w-8 h-7 rounded-xl transition-transform duration-150 ${
                  isActive
                    ? 'text-white scale-110 drop-shadow-[0_0_10px_rgba(167,139,250,0.9)]'
                    : 'text-slate-400 group-hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span
                className={`relative z-10 text-[10px] sm:text-[11px] font-semibold whitespace-nowrap ${
                  isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                }`}
              >
                {item.mobileLabel || item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
