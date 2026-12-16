import React, { useEffect, useRef, useState } from 'react';
import { Clock, Flame, HeartHandshake, RotateCw, Sparkles, Trophy, Zap } from 'lucide-react';
import type { GameMeta } from '../../data/gamesCatalog';
import { fetchAiTruthOrDare } from '../../services/liveApi';
import { soundFx } from '../../utils/soundFx';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';

type Vibe = 'چالشی جدی' | 'داغ و صمیمی' | 'بمب خنده';

const DECKS: Record<Vibe, { truths: string[]; dares: string[] }> = {
  'چالشی جدی': {
    truths: [
      'اگر مجبور باشی همین الان صادقانه بگی کدوم یک از افراد این جمع از بقیه زرنگ‌تره و کی زودتر لو میره، کیا رو انتخاب می‌کنی؟',
      'بدترین دروغ مصلحتی که تو یک سال گذشته گفتی چی بوده و اگه طرف بفهمه چه اتفاقی میفته؟',
      'آخرین جستجوی عجیب یا خجالت‌آور توی گوشی یا مرورگرت چی بوده؟',
      'کدوم پیام آخرت رو فرستادی و بلافاصله پشیمون شدی که کاش می‌شد پاکش کنی؟',
      'اگه فقط یک راز بزرگ از گذشته‌ت رو مجبور باشی تو این جمع اعتراف کنی، اون چیه؟',
      'چندین بار شده الکی بگی «تو راهم» در حالی که هنوز حتی از خونه بیرون نیومده بودی؟',
      'چه چیزی درباره خودت هست که بقیه فک میکنن نقطه‌قوتته ولی خودت می‌دونی نقطه ضعف واقعیته؟',
      'اگه گوشی همین الان بیفته دست نفر سمت راستت، نگران کدوم چت یا عکست می‌شی؟',
    ],
    dares: [
      'با چشم بسته گوشی رو باز کن و آخرین استیکر یا ایموجی‌ات رو برای یکی از مخاطبین رندوم (یا نفر روبرو) بفرست!',
      '۲۰ ثانیه مستقیم توی چشم نفر روبرو زل بزن و با لحن کاملاً جدی بگو چرا بهش مشکوکی—اگه بخندی دوبل حساب میشه!',
      'گالری گوشیت رو باز کن و پنجمین عکس از بالا (بدون سانسور!) رو توضیح بده و به جمع نشون بده!',
      '۲۵ ثانیه بدون مکث درباره اینکه چرا «تو باهوش‌ترین بازیکن این جمعی» سخنرانی پرشور بکن!',
      'شماره یکی از دوستات رو بگیر و خیلی جدی ازش بپرس «ببخشید پیتزای پپرونی من چی شد؟» و ۵ ثانیه منتظر جواب بمون!',
      'با صدای فوق‌العاده دراماتیک و سینمایی، اعتراف کن آخرین بار سر چی حرص خوردی!',
      '۱۵ ثانیه روی یک پا تعادل بگیر و همزمان اسم ۶ تا شهر ایران رو برعکس یا با لهجه تند بگو!',
      'جمله «من قول میدم امشب هر کاری جمع گفت بی‌چون‌وچرا انجام بدم» رو با صدای رباتی و بلند تکرار کن!',
    ],
  },
  'داغ و صمیمی': {
    truths: [
      'اولین برداشتی که از نفر سمت چپت در اولین دیدار داشتی چی بود؟ آیا الان تغییر کرده؟',
      'اگه قرار باشه با یکی از همین جمع یه سفر ۱۰ روزه بدون اینترنت بری، کی رو انتخاب می‌کنی و چرا؟',
      'تا حالا شده وسط یه جمع مهم اسم طرف مقابل رو فراموش کنی و یه اسم دیگه صداش بزنی؟',
      'کدوم عادت عجیب یا بامزه‌ت رو فقط نزدیک‌ترین دوستات می‌دونن؟',
      'اگه بتونی یک ویژگی شخصیتی رو از یکی از اعضای جمع قرض بگیری، چی و از کی می‌گیری؟',
      'خاطره بهترین یا عجیب‌ترین قرار/دورهمی که تا حالا داشتی چیه؟',
      'بیشترین پولی که برای یه چیز الکی و احساسی خرج کردی چقدر بوده؟',
      'اگه بدونی فردا هیچ‌کس چیزی یادش نمیمونه، همین الان به کی چه حرفی می‌زدی؟',
    ],
    dares: [
      'یک ویس یا پیام ۵ ثانیه‌ای خیلی محترمانه ولی غیرمنتظره برای یکی از اعضای خانواده بنویس: «یه خبر عجیب دارم!»',
      'در ۲۵ ثانیه با پانتومیم نشون بده وقتی خوابت میاد ولی مجبوری بیدار بمونی چه شکلی می‌شی!',
      'به هر کدوم از اعضای جمع یک لقب فیلم‌فارسی یا سینمایی بامزه بده!',
      'دست‌به‌سینه بشین و ۲۰ ثانیه مثل یک روانشناس کاربلد شخصیت نفر روبرو رو تحلیل کن!',
      'یک بیت شعر رپ بداهه با کلمات «قهوه»، «مافیا» و اسم نفر سمت راستت بخون!',
      'تا نوبت بعدی باید هر جمله‌ات رو با کلمه «قربان» یا «عالیجناب» شروع کنی!',
      '۲۰ ثانیه مثل گزارشگر فوتبال لحظه گل زدن، آب خوردن یکی از بچه‌ها رو گزارش کن!',
      'حالت چهره ۳ تا ایموجی مختلف رو پشت هم بدون حرف زدن اجرا کن تا جمع حدس بزنه!',
    ],
  },
  'بمب خنده': {
    truths: [
      'بدترین سوتی که جلوی یه فرد مهم یا غریبه دادی و هنوز یادش میفتی سرخ میشی چیه؟',
      'توی مدرسه یا دانشگاه عجیب‌ترین بهونه‌ای که برای غیبت یا تاخیر آوردی چی بوده؟',
      'اگه قرار باشه اسم خودت رو برای یک هفته تغییر بدی به یک اسم کاملاً خنده‌دار، چی می‌ذاری؟',
      'عجیب‌ترین ترکیب غذایی که عاشقشی ولی بقیه با دیدنش فرار می‌کنن چیه؟',
      'آخرین باری که وسط یه جای کاملاً جدی خنده‌ت گرفت و نتونستی خودت رو نگه داری کجا بود؟',
      'اگه یه دوربین مخفی تو خونه تو بذارن، خنده‌دارترین کاری که تو تنهایی می‌کنی چیه؟',
      'کدوم فیلم یا آهنگ رو الکی جلوی بقیه گفتی دوسش داری ولی در واقع اصلاً خوشت نمیومد؟',
      'تاحالا شده با صدای بلند تو خواب حرف بزنی یا پیام الکی تو نیمه‌شب بفرستی؟',
    ],
    dares: [
      'با صدای گوینده تیزرهای تبلیغاتی هیجانی، در ۲۰ ثانیه بطری آب یا لیوان روی میز رو طوری تبلیغ کن که انگار سفینه فضاییه!',
      'بدون اینکه دندون‌هات معلوم بشه، یک جمله چالشی بگو و تا ۱۰ ثانیه لبخند نزن!',
      '۲۰ ثانیه با لهجه مجری برنامه کودک برای جمع قصه شب بگو!',
      'یک تبلیغ شامپو یا چیپس رو با حرکت آهسته (Slow Motion) در ۱۵ ثانیه بازی کن!',
      '۱۵ ثانیه صدای موتور ماشین یا آژیر قدیمی رو طوری دربیار که بقیه به خنده بیفتن!',
      'به جای دست زدن، تا ۲ دور بعدی هر وقت کسی کار خوبی کرد مثل پنگوئن تعظیم کن!',
      'یه اسم فیلم ترسناک رو طوری تعریف کن که انگار کمدی‌ترین کارتون دنیاست!',
      'توی ۲۰ ثانیه با چشم بسته و دست‌های باز، اسم ۵ تا حیوون رو با صداشون تقلید کن!',
    ],
  },
};

export const TruthDareGame: React.FC<{
  game: GameMeta;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}> = ({ game, onBack, onComplete }) => {
  const [playersInput, setPlayersInput] = useState('مهدی، آرمان، سارا، کیان');
  const [vibe, setVibe] = useState<Vibe>('چالشی جدی');
  const [doubleStake, setDoubleStake] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [card, setCard] = useState<{ type: 'truth' | 'dare'; text: string } | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [completedRounds, setCompletedRounds] = useState(0);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  // 25s Challenge Timer
  const [timerActive, setTimerActive] = useState(false);
  const [timerLeft, setTimerLeft] = useState(25);
  const usedCardsRef = useRef<Set<string>>(new Set());

  const players = playersInput
    .split(/[،,]/)
    .map((p) => p.trim())
    .filter(Boolean)
    .slice(0, 8);

  const selectedPlayer = selectedIdx !== null ? players[selectedIdx] ?? null : null;

  useEffect(() => {
    if (!timerActive) return;
    if (timerLeft <= 0) {
      setTimerActive(false);
      soundFx.error();
      return;
    }
    const t = setTimeout(() => setTimerLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [timerActive, timerLeft]);

  const handleRestart = () => {
    soundFx.click();
    setSelectedIdx(null);
    setCard(null);
    setScores({});
    setCompletedRounds(0);
    setAiNotice(null);
    setTimerActive(false);
    setTimerLeft(25);
    usedCardsRef.current.clear();
  };

  const handleSpin = () => {
    if (players.length === 0) return;
    soundFx.diceRoll();
    const targetIdx = Math.floor(Math.random() * players.length);
    const targetSeatDeg = (targetIdx / players.length) * 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const delta = (targetSeatDeg - currentMod + 360) % 360;
    setRotation((r) => r + 720 + delta);
    setSelectedIdx(targetIdx);
    setCard(null);
    setTimerActive(false);
    setTimerLeft(25);
    setAiNotice(null);
  };

  const pickCard = (type: 'truth' | 'dare') => {
    soundFx.cardFlip();
    const pool = DECKS[vibe][type === 'truth' ? 'truths' : 'dares'];
    const fresh = pool.filter((item) => !usedCardsRef.current.has(item));
    const candidates = fresh.length > 0 ? fresh : pool;
    const text = candidates[Math.floor(Math.random() * candidates.length)];
    usedCardsRef.current.add(text);
    setCard({ type, text });
    setTimerActive(false);
    setTimerLeft(25);
    setAiNotice(null);
  };

  const handleAiCard = async (type: 'truth' | 'dare') => {
    setAiLoading(true);
    setAiNotice(null);
    try {
      const text = await fetchAiTruthOrDare(vibe, type);
      soundFx.cardFlip();
      setCard({ type, text });
      setTimerActive(false);
      setTimerLeft(25);
    } catch (err) {
      soundFx.error();
      setAiNotice(err instanceof Error ? err.message : 'ساخت کارت هوشمند در دسترس نیست.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleMarkDone = (skipped: boolean) => {
    if (!selectedPlayer || !card) return;
    const baseGain = card.type === 'dare' ? 25 : 15;
    const mult = doubleStake ? 2 : 1;
    const delta = skipped ? -10 : baseGain * mult;
    const nextRounds = completedRounds + (skipped ? 0 : 1);
    const triggersComplete = !skipped && nextRounds > 0 && nextRounds % 3 === 0;
    if (skipped) soundFx.error();
    else if (!triggersComplete) soundFx.success();

    setScores((prev) => ({
      ...prev,
      [selectedPlayer]: Math.max(0, (prev[selectedPlayer] || 0) + delta),
    }));

    setCompletedRounds(nextRounds);
    setCard(null);
    setTimerActive(false);
    if (triggersComplete) {
      onComplete({
        won: true,
        score: nextRounds * 60,
        coinsEarned: game.rewardCoins,
        xpEarned: game.rewardXp,
      });
    }
  };

  return (
    <GameArenaShell
      game={game}
      statusBadge={`چالش‌های موفق: ${completedRounds} · حالت: ${vibe}`}
      onBack={onBack}
      onRestart={handleRestart}
    >
      <div className="max-w-lg mx-auto w-full space-y-4">
        <div className="rounded-2xl bg-[#120e24] border border-white/10 p-3.5 space-y-3">
          <div>
            <label htmlFor="td-players" className="block text-xs font-bold text-slate-300 mb-1.5">
              اسامی بازیکنان (حداکثر ۸ نفر، با ویرگول جدا کنید):
            </label>
            <input
              id="td-players"
              type="text"
              value={playersInput}
              onChange={(e) => setPlayersInput(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#080612] border border-white/15 text-sm text-white focus:border-pink-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(['چالشی جدی', 'داغ و صمیمی', 'بمب خنده'] as Vibe[]).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    setVibe(v);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    vibe === v ? 'bg-pink-600 text-white' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setDoubleStake((s) => !s);
              }}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer ${
                doubleStake
                  ? 'bg-amber-500 text-slate-950 shadow-[0_0_16px_rgba(245,158,11,0.5)]'
                  : 'bg-white/10 text-amber-200'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>چالش دوبل (۲x)</span>
            </button>
          </div>
        </div>

        {/* Circular Bottle Ring */}
        <div className="rounded-3xl bg-gradient-to-br from-[#2b0b2d] to-[#110b1c] border border-pink-500/35 p-5 flex flex-col items-center gap-4">
          <div className="relative w-64 h-64 rounded-full border border-pink-400/20 bg-black/20 flex items-center justify-center">
            {players.map((p, idx) => {
              const angleRad = ((idx / players.length) * 360 - 90) * (Math.PI / 180);
              const x = 104 * Math.cos(angleRad);
              const y = 104 * Math.sin(angleRad);
              const active = selectedIdx === idx;
              return (
                <div
                  key={`${p}-${idx}`}
                  style={{ transform: `translate(${x}px, ${y}px)` }}
                  className={`absolute px-2.5 py-1 rounded-full text-xs font-extrabold border transition-all whitespace-nowrap ${
                    active
                      ? 'bg-pink-500 text-white border-pink-200 shadow-[0_0_16px_#ec4899] scale-110'
                      : 'bg-[#170c24] text-slate-200 border-white/20'
                  }`}
                >
                  {p}
                </div>
              );
            })}

            <div
              style={{ transform: `rotate(${rotation}deg)` }}
              className="w-24 h-24 rounded-full bg-pink-500/15 border-2 border-pink-400/50 flex items-center justify-center transition-transform duration-1000 ease-out"
            >
              <svg viewBox="0 0 64 64" className="w-12 h-12" aria-hidden="true">
                <path
                  d="M28 6 L36 6 L36 18 L43 26 L43 54 C43 56 41 58 39 58 L25 58 C23 58 21 56 21 54 L21 26 L28 18 Z"
                  fill="#f472b6"
                  stroke="#fdf2f8"
                  strokeWidth="2"
                />
              </svg>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSpin}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-pink-600 to-fuchsia-600 hover:from-pink-500 hover:to-fuchsia-500 text-white text-sm font-extrabold shadow-[0_0_24px_rgba(236,72,153,0.5)] cursor-pointer"
          >
            <RotateCw className="w-4 h-4" />
            <span>بچرخون!</span>
          </button>

          {selectedPlayer && (
            <div className="text-center space-y-2.5 w-full">
              <p className="text-base font-extrabold text-pink-200">
                بطری افتاد به اسم: <span className="text-white">{selectedPlayer}</span>
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => pickCard('truth')}
                  className="py-2.5 rounded-2xl bg-indigo-600/80 hover:bg-indigo-500 text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <HeartHandshake className="w-4 h-4" />
                  <span>حقیقت (+{doubleStake ? 30 : 15})</span>
                </button>
                <button
                  type="button"
                  onClick={() => pickCard('dare')}
                  className="py-2.5 rounded-2xl bg-rose-600/80 hover:bg-rose-500 text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Flame className="w-4 h-4" />
                  <span>جرئت (+{doubleStake ? 50 : 25})</span>
                </button>
              </div>
              <div className="flex justify-center gap-2">
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => handleAiCard('truth')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-[11px] font-bold text-indigo-200 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>حقیقت هوشمند</span>
                </button>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => handleAiCard('dare')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-[11px] font-bold text-rose-200 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>جرئت هوشمند</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {aiNotice && (
          <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 px-3 py-2 text-xs text-amber-200 text-center">
            {aiNotice}
          </div>
        )}

        {card && (
          <div className="rounded-3xl bg-[#160e26] border border-pink-400/50 p-5 text-center space-y-3.5 shadow-[0_12px_36px_rgba(236,72,153,0.2)]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold text-pink-300">
                {card.type === 'truth' ? 'کارت حقیقت چالشی' : 'کارت جرئت داغ'}
              </span>
              {doubleStake && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-black">
                  امتیاز ۲ برابری فعال
                </span>
              )}
            </div>
            <p className="text-base font-bold text-white leading-relaxed">{card.text}</p>

            {/* 25s Challenge Timer */}
            <div className="space-y-1.5">
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-rose-500 transition-all duration-500"
                  style={{ width: `${(timerLeft / 25) * 100}%` }}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFx.click();
                  if (!timerActive && timerLeft === 0) setTimerLeft(25);
                  setTimerActive((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/15 text-[11px] font-bold text-amber-200 cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {timerActive
                    ? `در حال شمارش: ${timerLeft} ثانیه`
                    : timerLeft < 25
                    ? `ادامه تایمر (${timerLeft}s)`
                    : 'شروع تایمر ۲۵ ثانیه‌ای'}
                </span>
              </button>
            </div>

            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={() => handleMarkDone(false)}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
              >
                انجام شد! (+امتیاز)
              </button>
              <button
                type="button"
                onClick={() => handleMarkDone(true)}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-bold cursor-pointer"
              >
                جا زدم (-۱۰)
              </button>
            </div>
          </div>
        )}

        {/* Live Scoreboard */}
        {Object.keys(scores).length > 0 && (
          <div className="rounded-2xl bg-[#120e24] border border-white/10 p-3.5">
            <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5 mb-2">
              <Trophy className="w-3.5 h-3.5" />
              <span>جدول امتیازات این دورهمی</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {players.map((p, idx) => (
                <div
                  key={`${p}-${idx}`}
                  className="rounded-xl bg-white/5 px-3 py-2 flex items-center justify-between text-xs"
                >
                  <span className="text-slate-200 font-bold truncate">{p}</span>
                  <span className="text-amber-300 font-black tabular-nums">{scores[p] || 0}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </GameArenaShell>
  );
};
