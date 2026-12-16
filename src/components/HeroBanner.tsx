import React, { useEffect, useState } from 'react';
import { Crown, Play } from 'lucide-react';
import { HeroArtwork } from './artwork/HeroArtwork';
import type { GameId } from '../data/gamesCatalog';

interface HeroSlide {
  id: string;
  brandLeft: string;
  brandRight: string;
  taglineEn: string;
  headlineFa: string;
  ctaLabel: string;
  targetGame: GameId;
  variant: number;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'playzone',
    brandLeft: 'PLAY',
    brandRight: 'ZONE',
    taglineEn: 'Game • Connect • Enjoy',
    headlineFa: 'دنیای بازی‌ها، در دستان شماست!',
    ctaLabel: 'شروع ماجراجویی',
    targetGame: 'trivia',
    variant: 0,
  },
  {
    id: 'hokm-cup',
    brandLeft: 'HOKM',
    brandRight: 'CUP',
    taglineEn: 'Cards • Strategy • Friends',
    headlineFa: 'تورنمنت هفتگی حکم با جایزه بزرگ!',
    ctaLabel: 'شروع بازی حکم',
    targetGame: 'hokm',
    variant: 1,
  },
  {
    id: 'mafia-night',
    brandLeft: 'MAFIA',
    brandRight: 'NIGHT',
    taglineEn: 'Mystery • Bluff • Deduction',
    headlineFa: 'شب مافیا؛ نقش خودت رو مخفی کن!',
    ctaLabel: 'ورود به مافیا',
    targetGame: 'mafia',
    variant: 2,
  },
  {
    id: 'word-arena',
    brandLeft: 'WORD',
    brandRight: 'ARENA',
    taglineEn: 'Brain • Words • Speed',
    headlineFa: 'چالش کلمات فارسی؛ رکورد بزن!',
    ctaLabel: 'بازی حدس کلمه',
    targetGame: 'word-guess',
    variant: 0,
  },
];

interface HeroBannerProps {
  onStartGame: (gameId: GameId) => void;
  onOpenTournaments?: () => void;
  animationsEnabled: boolean;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  onStartGame,
  onOpenTournaments,
  animationsEnabled,
}) => {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    if (!animationsEnabled) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [animationsEnabled]);

  const slide = HERO_SLIDES[activeSlide];

  return (
    <section aria-label="معرفی بازی‌ها" className="relative">
      <div
        dir="ltr"
        className="relative overflow-hidden rounded-[26px] border border-violet-500/35 bg-gradient-to-br from-[#16102d] via-[#0c0918] to-[#1d1038] shadow-[0_12px_40px_-10px_rgba(124,58,237,0.45)] min-h-[210px] sm:min-h-[245px] lg:min-h-[268px] flex items-center"
      >
        {/* Subtle ambient radial glow */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_72%_45%,rgba(139,92,246,0.22),transparent_58%)] pointer-events-none"
        />

        {/* Left: Brand Lockup & Persian CTA */}
        <div className="relative z-10 w-[58%] sm:w-[54%] lg:w-[50%] py-5 pl-4 sm:pl-8 lg:pl-10 pr-1 flex flex-col items-center sm:items-start text-center sm:text-left">
          {/* Crown above brand */}
          <div className="flex justify-center sm:pl-14 mb-0.5">
            <Crown className="w-6 h-6 sm:w-7 sm:h-7 text-amber-400 fill-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.6)]" />
          </div>

          <h1 className="font-display italic font-black tracking-tight text-3xl sm:text-4xl lg:text-5xl leading-none select-none">
            <span className="text-white">{slide.brandLeft}</span>
            <span className="text-[#9d6eff] drop-shadow-[0_0_14px_rgba(157,110,255,0.5)]">
              {slide.brandRight}
            </span>
          </h1>

          <p className="mt-1.5 text-[11px] sm:text-sm text-slate-300 font-medium tracking-wide">
            {slide.taglineEn}
          </p>

          <p
            dir="rtl"
            className="mt-3 text-xs sm:text-base lg:text-lg font-bold text-white leading-snug"
          >
            {slide.headlineFa}
          </p>

          <button
            type="button"
            data-start="true"
            onClick={() => {
              if (slide.id === 'hokm-cup' && onOpenTournaments) {
                onOpenTournaments();
              } else {
                onStartGame(slide.targetGame);
              }
            }}
            dir="rtl"
            className="mt-4 inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 rounded-full bg-gradient-to-r from-[#7c3aed] via-[#8b5cf6] to-[#6d28d9] hover:from-[#8b5cf6] hover:to-[#7c3aed] text-white text-xs sm:text-sm font-bold shadow-[0_0_24px_rgba(139,92,246,0.65)] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap min-h-[42px]"
          >
            <span>{slide.id === 'hokm-cup' && onOpenTournaments ? 'ورود به تورنمنت هفتگی' : slide.ctaLabel}</span>
            <Play className="w-3.5 h-3.5 fill-white" />
          </button>
        </div>

        {/* Right: Hero 3D-styled Illustration */}
        <div className="relative z-10 w-[44%] sm:w-[46%] lg:w-[50%] h-[200px] sm:h-[245px] lg:h-[268px] flex items-center justify-center overflow-visible">
          <div className="w-full h-full scale-[1.18] sm:scale-105 -translate-x-1">
            <HeroArtwork variant={slide.variant} />
          </div>
        </div>
      </div>

      {/* 4 Carousel Pagination Dots */}
      <div
        dir="ltr"
        className="flex items-center justify-center gap-2 mt-2.5"
        role="tablist"
        aria-label="اسلایدهای بنر"
      >
        {HERO_SLIDES.map((s, idx) => {
          const isActive = idx === activeSlide;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={`اسلاید ${idx + 1}: ${s.headlineFa}`}
              onClick={() => setActiveSlide(idx)}
              className={`h-2 rounded-full transition-all duration-200 cursor-pointer ${
                isActive
                  ? 'w-6 bg-violet-500 shadow-[0_0_8px_rgba(139,92,246,0.8)]'
                  : 'w-2 bg-white/20 hover:bg-white/40'
              }`}
            />
          );
        })}
      </div>
    </section>
  );
};
