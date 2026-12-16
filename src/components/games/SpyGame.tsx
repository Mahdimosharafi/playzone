import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Eye,
  EyeOff,
  MapPin,
  MessageCircleQuestion,
  Search,
  ShieldAlert,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import type { GameMeta } from '../../data/gamesCatalog';
import {
  accuseSoloSpySuspect,
  askSoloSpySuspect,
  createPartySpyRound,
  createSoloSpyMatch,
  SPY_LOCATIONS,
  SPY_QUESTIONS,
  toggleEliminateSuspect,
  type PartySpySeat,
  type SoloSpyMatchState,
  type SpyLocation,
  type SpyQuestionId,
} from '../../logic/spyEngine';
import { soundFx } from '../../utils/soundFx';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';

interface SpyGameProps {
  game: GameMeta;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}

export const SpyGame: React.FC<SpyGameProps> = ({ game, onBack, onComplete }) => {
  const [mode, setMode] = useState<'solo' | 'party'>('solo');

  // Solo Detective State
  const [solo, setSolo] = useState<SoloSpyMatchState>(() => createSoloSpyMatch());
  const reportedRef = useRef(false);

  // Party Pass-and-Play State
  const [playerCount, setPlayerCount] = useState(5);
  const [spyCount, setSpyCount] = useState(1);
  const [partyStage, setPartyStage] = useState<'setup' | 'reveal' | 'playing' | 'ended'>('setup');
  const [partyLocation, setPartyLocation] = useState<SpyLocation | null>(null);
  const [partySeats, setPartySeats] = useState<PartySpySeat[]>([]);
  const [revealIndex, setRevealIndex] = useState(0);
  const [cardVisible, setCardVisible] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [timerPaused, setTimerPaused] = useState(false);
  const [partyOutcomeText, setPartyOutcomeText] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== 'party' || partyStage !== 'playing' || timerPaused) return;
    if (secondsLeft <= 0) {
      soundFx.nightBell();
      setPartyOutcomeText('زمان تمام شد! حالا همه با هم به مشکوک‌ترین نفر رأی بدهید.');
      return;
    }
    const id = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [mode, partyStage, timerPaused, secondsLeft]);

  const handleRestartAll = () => {
    soundFx.click();
    reportedRef.current = false;
    if (mode === 'solo') {
      setSolo(createSoloSpyMatch());
    } else {
      setPartyStage('setup');
      setPartyOutcomeText(null);
      setCardVisible(false);
    }
  };

  const handleSelectMode = (nextMode: 'solo' | 'party') => {
    soundFx.click();
    reportedRef.current = false;
    setMode(nextMode);
    if (nextMode === 'solo') {
      setSolo(createSoloSpyMatch());
    } else {
      setPartyStage('setup');
      setPartyOutcomeText(null);
    }
  };

  const handleAskQuestion = (qId: SpyQuestionId) => {
    const res = askSoloSpySuspect(solo, solo.selectedSuspectId, qId);
    if (res.error) {
      soundFx.error();
      return;
    }
    soundFx.cardFlip();
    setSolo(res.nextState);
  };

  const handleAccuse = (suspectId: string) => {
    if (solo.phase !== 'investigating') return;
    const res = accuseSoloSpySuspect(solo, suspectId);
    setSolo(res.nextState);
    if (!reportedRef.current) {
      reportedRef.current = true;
      onComplete({
        won: res.won,
        score: res.won ? 450 + solo.questionsLeft * 75 : 140,
        coinsEarned: res.won ? game.rewardCoins : 40,
        xpEarned: res.won ? game.rewardXp : 30,
      });
    }
  };

  const startPartyDeal = () => {
    soundFx.click();
    const names = Array.from({ length: playerCount }, (_, idx) => `بازیکن ${idx + 1}`);
    const round = createPartySpyRound(names, spyCount);
    setPartyLocation(round.location);
    setPartySeats(round.seats);
    setRevealIndex(0);
    setCardVisible(false);
    setSecondsLeft(300);
    setTimerPaused(false);
    setPartyOutcomeText(null);
    setPartyStage('reveal');
  };

  const handleNextRevealSeat = () => {
    soundFx.click();
    setCardVisible(false);
    if (revealIndex + 1 >= partySeats.length) {
      setPartyStage('playing');
    } else {
      setRevealIndex((i) => i + 1);
    }
  };

  const finishPartyRound = (citizensWon: boolean, message: string) => {
    setPartyOutcomeText(message);
    setPartyStage('ended');
    if (!reportedRef.current) {
      reportedRef.current = true;
      onComplete({
        won: citizensWon,
        score: citizensWon ? 520 : 280,
        coinsEarned: game.rewardCoins,
        xpEarned: game.rewardXp,
      });
    }
  };

  const activeSuspect =
    solo.suspects.find((s) => s.id === solo.selectedSuspectId) || solo.suspects[0];

  const statusBadge =
    mode === 'solo'
      ? `مکان: ${solo.location.name} · ${solo.questionsLeft.toLocaleString('fa-IR')} سوال باقی‌مانده`
      : partyStage === 'playing'
      ? `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')} · گفتگوی جمعی`
      : 'حالت دورهمی نوبتی';

  return (
    <GameArenaShell
      game={game}
      statusBadge={statusBadge}
      onBack={onBack}
      onRestart={handleRestartAll}
    >
      <div className="max-w-3xl mx-auto w-full space-y-4">
        {/* Mode Selector */}
        <div className="rounded-2xl bg-[#120e24] border border-white/10 p-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSelectMode('solo')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold min-h-[40px] cursor-pointer ${
                mode === 'solo'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              <Search className="w-4 h-4" />
              <span>کارآگاه تک‌نفره (۴ مظنون)</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectMode('party')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold min-h-[40px] cursor-pointer ${
                mode === 'party'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>دورهمی دوستان (۳ تا ۱۰ نفر)</span>
            </button>
          </div>
          <span className="text-[11px] text-slate-400">
            {mode === 'solo'
              ? 'جواب‌های مبهم یا متناقض را شکار کن!'
              : 'گوشی را دست‌به‌دست بچرخانید'}
          </span>
        </div>

        {/* SOLO DETECTIVE MODE */}
        {mode === 'solo' && (
          <div className="space-y-4">
            {/* Case Briefing Banner */}
            <div className="rounded-2xl bg-gradient-to-l from-emerald-500/15 via-[#14102b] to-amber-500/15 border border-emerald-400/35 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-emerald-300 font-bold">
                    مکان پرونده ({solo.location.category})
                  </div>
                  <div className="text-base font-black text-white">{solo.location.name}</div>
                </div>
              </div>

              <div className="text-left">
                <div className="text-[11px] text-slate-400">سهمیه بازجویی باقی‌مانده</div>
                <div className="text-lg font-black text-amber-300 tabular-nums">
                  {solo.questionsLeft.toLocaleString('fa-IR')} از{' '}
                  {solo.maxQuestions.toLocaleString('fa-IR')} سوال
                </div>
              </div>
            </div>

            {/* 4 Suspects Grid */}
            <div className="grid sm:grid-cols-2 gap-3">
              {solo.suspects.map((suspect) => {
                const selected = solo.selectedSuspectId === suspect.id;
                const isSpyRevealed = solo.phase !== 'investigating' && suspect.isSpy;

                return (
                  <div
                    key={suspect.id}
                    className={`rounded-2xl border p-3.5 space-y-2.5 transition-colors ${
                      isSpyRevealed
                        ? 'bg-rose-500/20 border-rose-400'
                        : suspect.eliminated
                        ? 'bg-white/[0.03] border-white/10 opacity-60'
                        : selected
                        ? 'bg-violet-600/20 border-violet-400'
                        : 'bg-[#14102b] border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.click();
                          setSolo((prev) => ({ ...prev, selectedSuspectId: suspect.id }));
                        }}
                        className="text-right flex-1 cursor-pointer"
                      >
                        <div className="text-sm font-black text-white flex items-center gap-2">
                          <span>{suspect.name}</span>
                          {isSpyRevealed && (
                            <span className="text-[11px] font-bold text-rose-300">· جاسوس واقعی!</span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400">{suspect.trait}</div>
                      </button>

                      {solo.phase === 'investigating' && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              soundFx.click();
                              setSolo((prev) => toggleEliminateSuspect(prev, suspect.id));
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-bold text-slate-200 cursor-pointer"
                          >
                            {suspect.eliminated ? 'برگردان' : 'بی‌گناه'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAccuse(suspect.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-500/85 hover:bg-rose-400 text-[11px] font-black text-white cursor-pointer"
                          >
                            متهم کن
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl bg-black/25 border border-white/10 p-2.5 text-xs text-slate-200 min-h-[52px]">
                      {suspect.lastAnswer
                        ? `«${suspect.lastAnswer}»`
                        : 'هنوز از این مظنون سوالی پرسیده نشده است.'}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Interrogation Questions */}
            {solo.phase === 'investigating' ? (
              <div className="rounded-2xl bg-[#120e24] border border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
                    <MessageCircleQuestion className="w-4 h-4 text-emerald-300" />
                    <span>سوال از «{activeSuspect.name}» بپرسید:</span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    سوال‌های باقی‌مانده: {solo.questionsLeft.toLocaleString('fa-IR')}
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-2">
                  {SPY_QUESTIONS.map((q) => {
                    const alreadyAsked = activeSuspect.askedQuestionIds.includes(q.id);
                    const disabled = solo.questionsLeft <= 0 || activeSuspect.eliminated;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleAskQuestion(q.id)}
                        className={`text-right rounded-xl border p-2.5 transition-colors cursor-pointer ${
                          disabled
                            ? 'bg-white/5 border-white/10 text-slate-500 cursor-not-allowed'
                            : alreadyAsked
                            ? 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
                            : 'bg-emerald-500/10 border-emerald-400/35 text-white hover:bg-emerald-500/20'
                        }`}
                      >
                        <div className="text-xs font-bold">{q.shortLabel}</div>
                        <div className="text-[11px] text-slate-300 mt-0.5">{q.prompt}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div
                className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                  solo.phase === 'won'
                    ? 'bg-emerald-500/15 border-emerald-400/50'
                    : 'bg-rose-500/15 border-rose-400/50'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Trophy
                    className={`w-6 h-6 shrink-0 ${
                      solo.phase === 'won' ? 'text-amber-300' : 'text-rose-300'
                    }`}
                  />
                  <div>
                    <div className="text-sm font-black text-white">{solo.resultText}</div>
                    <div className="text-xs text-slate-300">
                      مکان پرونده: {solo.location.name}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRestartAll}
                  className="px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black min-h-[40px] cursor-pointer"
                >
                  پرونده جدید
                </button>
              </div>
            )}

            {/* Investigation Log */}
            {solo.log.length > 0 && (
              <div className="rounded-2xl bg-[#120e24] border border-white/10 p-3.5 space-y-2">
                <div className="text-xs font-extrabold text-slate-300">دفترچه بازجویی</div>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {solo.log.map((entry) => (
                    <div key={entry.id} className="rounded-xl bg-white/5 p-2.5 text-xs space-y-1">
                      <div className="font-bold text-amber-300">
                        از {entry.suspectName}: {entry.question}
                      </div>
                      <div className="text-slate-200">پاسخ: «{entry.answer}»</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* PARTY PASS-AND-PLAY MODE */}
        {mode === 'party' && (
          <div className="space-y-4">
            {partyStage === 'setup' && (
              <div className="rounded-2xl bg-[#14102b] border border-white/10 p-5 space-y-4">
                <div className="space-y-1">
                  <h2 className="text-base font-black text-white">تنظیمات دورهمی کی جاسوسه؟</h2>
                  <p className="text-xs text-slate-400">
                    هر بازیکن گوشی را می‌گیرد، نقش مخفی خود را می‌بیند و سپس با سوال پرسیدن از هم باید جاسوس را لو بدهید!
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-slate-200">
                      تعداد بازیکنان: {playerCount.toLocaleString('fa-IR')} نفر
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => {
                            soundFx.click();
                            setPlayerCount(num);
                            if (num < 6 && spyCount > 1) setSpyCount(1);
                          }}
                          className={`w-9 h-9 rounded-lg text-xs font-black cursor-pointer ${
                            playerCount === num
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-white/10 text-slate-200 hover:bg-white/15'
                          }`}
                        >
                          {num.toLocaleString('fa-IR')}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-bold text-slate-200">تعداد جاسوس‌ها</div>
                    <div className="flex gap-2">
                      {[1, 2].map((sc) => {
                        const disabled = sc === 2 && playerCount < 6;
                        return (
                          <button
                            key={sc}
                            type="button"
                            disabled={disabled}
                            onClick={() => {
                              soundFx.click();
                              setSpyCount(sc);
                            }}
                            className={`px-4 py-2 rounded-xl text-xs font-black min-h-[40px] ${
                              disabled
                                ? 'bg-white/5 text-slate-500 cursor-not-allowed'
                                : spyCount === sc
                                ? 'bg-rose-500 text-white cursor-pointer'
                                : 'bg-white/10 text-slate-200 hover:bg-white/15 cursor-pointer'
                            }`}
                          >
                            {sc.toLocaleString('fa-IR')} جاسوس {disabled ? '(حداقل ۶ نفر)' : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={startPartyDeal}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 text-sm font-black cursor-pointer"
                >
                  پخش مخفی کارت‌ها و شروع بازی
                </button>
              </div>
            )}

            {partyStage === 'reveal' && partySeats[revealIndex] && (
              <div className="rounded-2xl bg-[#14102b] border border-violet-400/40 p-6 text-center space-y-4">
                <div className="text-xs font-bold text-violet-300">
                  نفر {(revealIndex + 1).toLocaleString('fa-IR')} از{' '}
                  {partySeats.length.toLocaleString('fa-IR')}
                </div>
                <h3 className="text-xl font-black text-white">
                  گوشی را به «{partySeats[revealIndex].name}» بدهید
                </h3>

                {cardVisible ? (
                  <div
                    className={`rounded-2xl border p-5 space-y-2 ${
                      partySeats[revealIndex].isSpy
                        ? 'bg-rose-500/20 border-rose-400'
                        : 'bg-emerald-500/15 border-emerald-400/50'
                    }`}
                  >
                    {partySeats[revealIndex].isSpy ? (
                      <>
                        <ShieldAlert className="w-8 h-8 text-rose-300 mx-auto" />
                        <div className="text-lg font-black text-rose-200">
                          شما جاسوس هستید!
                        </div>
                        <p className="text-xs text-slate-200">
                          مکان را نمی‌دانید؛ با دقت به سوال و جواب‌ها گوش دهید و وانمود کنید شهروندید!
                        </p>
                      </>
                    ) : (
                      <>
                        <UserCheck className="w-8 h-8 text-emerald-300 mx-auto" />
                        <div className="text-xs text-emerald-300 font-bold">مکان مخفی شما:</div>
                        <div className="text-xl font-black text-white">
                          {partyLocation?.name}
                        </div>
                        <div className="text-xs text-amber-300 font-bold">
                          نقش شما: {partySeats[revealIndex].secretRole}
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-white/5 border border-white/10 p-6 text-xs text-slate-300">
                    مطمئن شوید کسی صفحه را نمی‌بیند، سپس دکمه زیر را بزنید.
                  </div>
                )}

                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.cardFlip();
                      setCardVisible((v) => !v);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white min-h-[42px] cursor-pointer"
                  >
                    {cardVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    <span>{cardVisible ? 'مخفی کردن کارت' : 'نمایش کارت من'}</span>
                  </button>

                  {cardVisible && (
                    <button
                      type="button"
                      onClick={handleNextRevealSeat}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-black text-slate-950 min-h-[42px] cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>
                        {revealIndex + 1 >= partySeats.length ? 'شروع تایمر گفتگو' : 'نفر بعدی'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {(partyStage === 'playing' || partyStage === 'ended') && partyLocation && (
              <div className="space-y-4">
                <div className="rounded-2xl bg-[#14102b] border border-white/10 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Clock className="w-5 h-5 text-amber-300" />
                    <span className="text-2xl font-black text-white tabular-nums">
                      {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    {partyStage === 'playing' && (
                      <button
                        type="button"
                        onClick={() => setTimerPaused((p) => !p)}
                        className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white cursor-pointer"
                      >
                        {timerPaused ? 'ادامه زمان' : 'توقف زمان'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setPartyStage('setup')}
                      className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer"
                    >
                      دور جدید
                    </button>
                  </div>
                </div>

                {partyOutcomeText && (
                  <div className="rounded-2xl bg-amber-500/15 border border-amber-400/45 p-4 text-sm font-black text-white">
                    {partyOutcomeText}
                  </div>
                )}

                {partyStage === 'playing' && (
                  <div className="grid md:grid-cols-2 gap-3">
                    {/* Citizens Vote */}
                    <div className="rounded-2xl bg-[#120e24] border border-white/10 p-4 space-y-2.5">
                      <div className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4" />
                        <span>رأی‌گیری نهایی شهروندها (اگر به اجماع رسیدید):</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {partySeats.map((s) => (
                          <button
                            key={s.seatIndex}
                            type="button"
                            onClick={() =>
                              finishPartyRound(
                                s.isSpy,
                                s.isSpy
                                  ? `دمتون گرم! «${s.name}» واقعاً جاسوس بود و شهروندها بردند! (مکان: ${partyLocation.name})`
                                  : `اشتباه شد! «${s.name}» شهروند بود؛ جاسوس‌ها (${partySeats
                                      .filter((x) => x.isSpy)
                                      .map((x) => x.name)
                                      .join('، ')}) بردند!`
                              )
                            }
                            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-rose-500/80 text-xs font-bold text-white cursor-pointer"
                          >
                            {s.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Spy Location Guess */}
                    <div className="rounded-2xl bg-[#120e24] border border-white/10 p-4 space-y-2.5">
                      <div className="text-xs font-extrabold text-rose-300 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4" />
                        <span>حدس اضطراری جاسوس (اگر مکان را فهمیدید):</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                        {SPY_LOCATIONS.map((loc) => (
                          <button
                            key={loc.id}
                            type="button"
                            onClick={() =>
                              finishPartyRound(
                                loc.id !== partyLocation.id,
                                loc.id === partyLocation.id
                                  ? `جاسوس مکان «${partyLocation.name}» را درست حدس زد و برنده شد!`
                                  : `جاسوس مکان «${loc.name}» را اشتباه حدس زد! مکان واقعی «${partyLocation.name}» بود و شهروندها بردند!`
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-amber-500/80 hover:text-slate-950 text-[11px] font-bold text-slate-200 cursor-pointer"
                          >
                            {loc.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </GameArenaShell>
  );
};
