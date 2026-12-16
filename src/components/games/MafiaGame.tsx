import React, { useEffect, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  Mic,
  MicOff,
  Moon,
  Radio,
  Search,
  Send,
  Shield,
  Skull,
  Sparkles,
  Sun,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { GameMeta } from '../../data/gamesCatalog';
import {
  buildMafiaSeatRoles,
  buildSoloMafiaSeats,
  evaluateMafiaWinner,
  generateTacticalMafiaDebate,
  resolveMafiaDayVote,
  resolveMafiaNight,
  type MafiaSeatPlayer,
} from '../../logic/mafiaEngine';
import { fetchAiMafiaDebate } from '../../services/liveApi';
import { mafiaVoice } from '../../utils/mafiaVoice';
import { soundFx } from '../../utils/soundFx';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';

interface DebateItem {
  id: number;
  speaker: string;
  text: string;
}

interface PartySeat {
  id: number;
  name: string;
  role: string;
  isMafia: boolean;
  alive: boolean;
}

const QUICK_STATEMENTS = [
  'من شهروندم، بیاین منطقی حرف بزنیم!',
  'دیشب مشکوک بود؛ به کی شک دارید؟',
  'من رأی میدم فرد مشکوک امشب بیرون بره!',
];

const SEAT_ANGLES_DEG = [90, 30, -30, -90, -150, 150]; // seat 0 (bottom) clockwise/around

export const MafiaGame: React.FC<{
  game: GameMeta;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}> = ({ game, onBack, onComplete }) => {
  const [tableView, setTableView] = useState<'voice-table' | 'party-cards'>('voice-table');

  // --- Voice Circular Mafia Table state ---
  const [seats, setSeats] = useState<MafiaSeatPlayer[]>(() => buildSoloMafiaSeats('شما'));
  const [phase, setPhase] = useState<'day' | 'night' | 'ended'>('day');
  const [dayCount, setDayCount] = useState(1);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [revealRole, setRevealRole] = useState(false);
  const [speakingSpeaker, setSpeakingSpeaker] = useState<string | null>(null);
  const [narratorBanner, setNarratorBanner] = useState(
    'روز اول آغاز شد! میکروفون رو بزن و با ویس درباره مشکوک‌ترین نفر نظر بده.'
  );
  const [debateFeed, setDebateFeed] = useState<DebateItem[]>([
    {
      id: 1,
      speaker: 'راوی',
      text: 'شهر بیدار شد! هر کسی دفاعیه یا ظنش رو با صدا بگه تا رأی‌گیری شروع بشه.',
    },
  ]);
  const [detectiveHint, setDetectiveHint] = useState<string | null>(null);
  const [winner, setWinner] = useState<'city' | 'mafia' | null>(null);
  const [playerInput, setPlayerInput] = useState('');
  const [debateAiLoading, setDebateAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // --- Microphone & Live Audio Meter state ---
  const [micActive, setMicActive] = useState(false);
  const [micLevels, setMicLevels] = useState<number[]>([18, 28, 22, 34, 24, 18]);
  const [micNotice, setMicNotice] = useState<string | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const meterTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const speechRecRef = useRef<{ stop: () => void } | null>(null);
  const nextLogIdRef = useRef(2);

  // --- Optional Local Party Card Reader ---
  const [partyCount, setPartyCount] = useState(6);
  const [partySeats, setPartySeats] = useState<PartySeat[]>(() =>
    buildMafiaSeatRoles(6).map((role, idx) => ({
      id: idx,
      name: `بازیکن ${idx + 1}`,
      role,
      isMafia: role.includes('مافیا'),
      alive: true,
    }))
  );
  const [revealedPartyIdx, setRevealedPartyIdx] = useState<number | null>(null);

  const humanSeat = seats[0];

  const speakLine = (speaker: string, text: string, alsoLog = false) => {
    if (alsoLog) {
      const id = nextLogIdRef.current++;
      setDebateFeed((prev) => [...prev, { id, speaker, text }].slice(-10));
    }
    if (!voiceEnabled) return;
    mafiaVoice.speak(
      speaker,
      text,
      () => setSpeakingSpeaker(speaker),
      () => setSpeakingSpeaker((curr) => (curr === speaker ? null : curr))
    );
  };

  useEffect(() => {
    mafiaVoice.setEnabled(voiceEnabled);
  }, [voiceEnabled]);

  useEffect(() => {
    speakLine('راوی', 'روز اول آغاز شد. میکروفون را بزنید و نظر خودتان را بگویید.', false);
    return () => {
      mafiaVoice.stopAll();
      stopMicrophone();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopMicrophone = () => {
    setMicActive(false);
    setMicLevels([18, 24, 20, 26, 22, 18]);
    if (meterTimerRef.current) {
      clearInterval(meterTimerRef.current);
      meterTimerRef.current = null;
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // Ignore stop error
      }
      speechRecRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  };

  const handleToggleMic = async () => {
    if (micActive) {
      soundFx.micTone(false);
      stopMicrophone();
      return;
    }
    setMicNotice(null);
    soundFx.micTone(true);
    setMicActive(true);

    // Try real microphone amplitude + SpeechRecognition
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 32;
          src.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);
          meterTimerRef.current = setInterval(() => {
            analyser.getByteFrequencyData(data);
            setMicLevels(
              Array.from({ length: 6 }, (_, i) => Math.max(16, Math.min(100, Math.round((data[i + 1] || 20) * 0.65))))
            );
          }, 90);
        }
      }
    } catch {
      setMicNotice('دسترسی میکروفون داده نشد؛ از دکمه‌های آماده یا تایپ هم می‌تونید استفاده کنید.');
      meterTimerRef.current = setInterval(() => {
        setMicLevels(Array.from({ length: 6 }, () => 24 + Math.floor(Math.random() * 55)));
      }, 130);
    }

    const SpeechRecCtor =
      (window as unknown as { SpeechRecognition?: new () => { lang: string; interimResults: boolean; onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; onerror: () => void; start: () => void; stop: () => void }; webkitSpeechRecognition?: new () => { lang: string; interimResults: boolean; onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; onerror: () => void; start: () => void; stop: () => void } }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => { lang: string; interimResults: boolean; onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; onerror: () => void; start: () => void; stop: () => void } }).webkitSpeechRecognition;

    if (SpeechRecCtor) {
      try {
        const rec = new SpeechRecCtor();
        rec.lang = 'fa-IR';
        rec.interimResults = false;
        rec.onresult = (ev) => {
          const transcript = ev.results?.[0]?.[0]?.transcript?.trim();
          if (transcript) {
            submitHumanVoiceText(transcript);
          }
        };
        rec.onend = () => stopMicrophone();
        rec.onerror = () => stopMicrophone();
        speechRecRef.current = rec;
        rec.start();
      } catch {
        // Fallback: user can press mic again to finish voice turn
      }
    }
  };

  const triggerBotVoiceDebate = (currentSeats: MafiaSeatPlayer[], accusedName?: string) => {
    const lines = generateTacticalMafiaDebate(currentSeats, accusedName);
    lines.forEach((line, idx) => {
      setTimeout(() => {
        speakLine(line.speaker, line.text, true);
      }, idx * 450);
    });
  };

  const submitHumanVoiceText = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !humanSeat.alive || phase !== 'day') return;
    soundFx.click();
    const id = nextLogIdRef.current++;
    setDebateFeed((prev) => [...prev, { id, speaker: 'شما', text: trimmed }].slice(-10));
    setSpeakingSpeaker('شما');
    setTimeout(() => {
      setSpeakingSpeaker((curr) => (curr === 'شما' ? null : curr));
      triggerBotVoiceDebate(seats);
    }, 650);
  };

  const handleRestart = () => {
    soundFx.click();
    mafiaVoice.stopAll();
    stopMicrophone();
    const fresh = buildSoloMafiaSeats('شما');
    setSeats(fresh);
    setPhase('day');
    setDayCount(1);
    setRevealRole(false);
    setDetectiveHint(null);
    setWinner(null);
    setAiError(null);
    setNarratorBanner('دور جدید آغاز شد! نقش مخفی شما آماده است.');
    setDebateFeed([
      { id: nextLogIdRef.current++, speaker: 'راوی', text: 'روز اول! میکروفون را بزن و بحث رو شروع کن.' },
    ]);
    speakLine('راوی', 'دور جدید مافیا شروع شد. روز اول، نوبت صحبت و حدس شماست.', false);
  };

  const finishIfMatchEnded = (nextSeats: MafiaSeatPlayer[]) => {
    const win = evaluateMafiaWinner(nextSeats);
    if (!win) return false;
    setWinner(win);
    setPhase('ended');
    const humanWon = win === 'city' ? !humanSeat.isMafia : humanSeat.isMafia;

    const endMsg =
      win === 'city'
        ? 'شهر پیروز شد! تمام اعضای مافیا از بازی خارج شدند.'
        : 'مافیا کنترل شهر را به دست گرفت!';
    setNarratorBanner(endMsg);
    speakLine('راوی', endMsg, true);
    onComplete({
      won: humanWon,
      score: humanWon ? 520 : 140,
      coinsEarned: humanWon ? game.rewardCoins : 45,
      xpEarned: game.rewardXp,
    });
    return true;
  };

  const handleSeatAction = (targetSeat: MafiaSeatPlayer) => {
    if (!targetSeat.alive || phase === 'ended') return;

    if (phase === 'day') {
      if (!humanSeat.alive || targetSeat.isHuman) return;
      soundFx.gavel();
      const { nextPlayers, eliminated } = resolveMafiaDayVote(seats, targetSeat.id);
      setSeats(nextPlayers);

      const summary = eliminated
        ? `با رأی میز، ${eliminated.name} از شهر خارج شد! شب آغاز می‌شود.`
        : 'آرا برابر شد و کسی حذف نشد! شب آغاز می‌شود.';
      setNarratorBanner(summary);
      speakLine('راوی', summary, true);

      if (!finishIfMatchEnded(nextPlayers)) {
        soundFx.nightBell();
        setPhase('night');
      }
      return;
    }

    if (phase === 'night') {
      if (humanSeat.alive && targetSeat.isHuman && humanSeat.role !== 'دکتر') return;
      runNightPhase(targetSeat.id);
    }
  };

  const runNightPhase = (targetId: number | null) => {
    soundFx.cardFlip();
    const res = resolveMafiaNight(seats, targetId);
    setSeats(res.nextPlayers);
    if (res.detectiveResult) {
      setDetectiveHint(
        `استعلام کارآگاه: ${res.detectiveResult.name} ${res.detectiveResult.isMafia ? 'مافیا است!' : 'شهروند است.'}`
      );
    }
    setNarratorBanner(res.report);
    speakLine('راوی', res.report, true);
    setDayCount((d) => d + 1);

    if (!finishIfMatchEnded(res.nextPlayers)) {
      setPhase('day');
      setTimeout(() => triggerBotVoiceDebate(res.nextPlayers), 900);
    }
  };

  const handleGeminiDebate = async () => {
    setDebateAiLoading(true);
    setAiError(null);
    try {
      const aliveNames = seats.filter((p) => p.alive).map((p) => p.name);
      const lastHumanMsg = [...debateFeed].reverse().find((d) => d.speaker === 'شما')?.text || '';
      const lines = await fetchAiMafiaDebate({
        aliveNames,
        nightSummary: narratorBanner,
        playerStatement: lastHumanMsg,
      });
      lines.forEach((l, i) => {
        setTimeout(() => speakLine(l.speaker, l.text, true), i * 500);
      });
      soundFx.click();
    } catch (err) {
      soundFx.error();
      setAiError(err instanceof Error ? err.message : 'مناظره زنده Gemini در دسترس نیست.');
    } finally {
      setDebateAiLoading(false);
    }
  };

  const needsHumanNightTarget =
    phase === 'night' &&
    humanSeat.alive &&
    (humanSeat.isMafia || humanSeat.role === 'دکتر' || humanSeat.role === 'کارآگاه');

  const isNight = phase === 'night';

  return (
    <GameArenaShell
      game={game}
      statusBadge={
        tableView === 'voice-table'
          ? `${isNight ? 'فاز شب' : phase === 'ended' ? 'پایان بازی' : `روز ${dayCount}`} · نقش: ${
              revealRole ? humanSeat.role : 'مخفی'
            }`
          : `پخش کارت حضوری (${partyCount} نفر)`
      }
      onBack={() => {
        mafiaVoice.stopAll();
        stopMicrophone();
        onBack();
      }}
      onRestart={handleRestart}
    >
      <div className="max-w-2xl mx-auto w-full space-y-3.5">
        {/* Clean Minimal Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-[#120e24] border border-white/10">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setTableView('voice-table');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                tableView === 'voice-table' ? 'bg-red-600 text-white' : 'text-slate-300'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>میز مافیای صوتی</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setTableView('party-cards');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                tableView === 'party-cards' ? 'bg-red-600 text-white' : 'text-slate-300'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>کارت‌خوان دورهمی</span>
            </button>
          </div>

          {tableView === 'voice-table' && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundFx.click();
                  setRevealRole((v) => !v);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-100 cursor-pointer"
              >
                {revealRole ? <EyeOff className="w-3.5 h-3.5 text-rose-300" /> : <Eye className="w-3.5 h-3.5 text-amber-300" />}
                <span>{revealRole ? humanSeat.role : 'نمایش نقش من'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFx.click();
                  setVoiceEnabled((v) => !v);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  voiceEnabled
                    ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200'
                    : 'bg-white/10 text-slate-400'
                }`}
              >
                {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{voiceEnabled ? 'ویس روشن' : 'بی‌صدا'}</span>
              </button>
            </div>
          )}
        </div>

        {tableView === 'voice-table' ? (
          <div className="space-y-3.5">
            {/* Circular Atmospheric Velvet Table */}
            <div
              className={`relative rounded-[28px] border-2 p-4 sm:p-5 overflow-hidden transition-colors duration-500 ${
                isNight
                  ? 'bg-[radial-gradient(circle_at_center,#141638_0%,#0a0b1d_70%,#060611_100%)] border-indigo-400/45 shadow-[0_18px_44px_rgba(30,27,75,0.65)]'
                  : 'bg-[radial-gradient(circle_at_center,#3c1121_0%,#1c0b18_68%,#0d0815_100%)] border-rose-500/40 shadow-[0_18px_44px_rgba(127,29,29,0.45)]'
              }`}
            >
              {/* Phase Stepper Pill */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/45 border border-white/15 text-xs font-extrabold text-white">
                  {isNight ? (
                    <Moon className="w-3.5 h-3.5 text-indigo-300" />
                  ) : (
                    <Sun className="w-3.5 h-3.5 text-amber-300" />
                  )}
                  <span>
                    {phase === 'ended'
                      ? 'پایان بازی'
                      : isNight
                      ? `شب ${dayCount} · عملیات نقش‌ها`
                      : `روز ${dayCount} · صحبت صوتی و رأی‌گیری`}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={debateAiLoading || phase !== 'day'}
                  onClick={handleGeminiDebate}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-fuchsia-600/80 hover:bg-fuchsia-500 disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{debateAiLoading ? '...' : 'بحث هوشمند'}</span>
                </button>
              </div>

              {/* Desktop Radial Table / Mobile Clean Ring Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 items-stretch">
                {seats.map((seat, idx) => {
                  const isSpeaking = speakingSpeaker === seat.name;
                  const canVoteDay = phase === 'day' && humanSeat.alive && seat.alive && !seat.isHuman;
                  const canActNight =
                    needsHumanNightTarget &&
                    seat.alive &&
                    (!seat.isHuman || humanSeat.role === 'دکتر');
                  const angleHint = SEAT_ANGLES_DEG[idx];

                  return (
                    <motion.div
                      key={seat.id}
                      animate={isSpeaking ? { scale: 1.02 } : { scale: 1 }}
                      data-seat-angle={angleHint}
                      className={`relative rounded-2xl p-3 border flex flex-col justify-between gap-2 transition-all ${
                        !seat.alive
                          ? 'bg-black/45 border-white/5 opacity-45'
                          : isSpeaking
                          ? 'bg-emerald-950/55 border-emerald-400 shadow-[0_0_22px_rgba(52,211,153,0.45)]'
                          : seat.isHuman
                          ? 'bg-violet-600/20 border-violet-400/55'
                          : 'bg-black/35 border-white/15'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className={`relative w-8 h-8 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                              !seat.alive
                                ? 'bg-slate-800 text-slate-400'
                                : seat.isHuman
                                ? 'bg-violet-500 text-white'
                                : 'bg-rose-500/25 text-rose-200 border border-rose-400/40'
                            }`}
                          >
                            {!seat.alive ? (
                              <Skull className="w-4 h-4" />
                            ) : (
                              seat.name.slice(0, 1)
                            )}
                            {isSpeaking && (
                              <span className="absolute -inset-1 rounded-full border-2 border-emerald-400 animate-ping opacity-60 pointer-events-none" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-white truncate">
                              {seat.name}
                            </div>
                            <div className="text-[10px] text-slate-300 truncate">
                              {!seat.alive
                                ? `حذف‌شده · ${seat.role}`
                                : seat.isHuman
                                ? revealRole
                                  ? seat.role
                                  : 'نقش مخفی (بزنید)'
                                : phase === 'ended'
                                ? seat.role
                                : isSpeaking
                                ? 'در حال صحبت...'
                                : 'زنده'}
                            </div>
                          </div>
                        </div>

                        {isSpeaking && (
                          <div className="flex items-end gap-0.5 h-3.5 shrink-0">
                            {[60, 100, 75].map((h, b) => (
                              <span
                                key={b}
                                style={{ height: `${h}%` }}
                                className="w-0.5 rounded-full bg-emerald-400 animate-pulse"
                              />
                            ))}
                          </div>
                        )}
                      </div>

                      {canVoteDay && (
                        <button
                          type="button"
                          onClick={() => handleSeatAction(seat)}
                          className="w-full py-1.5 rounded-xl bg-rose-600/85 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer"
                        >
                          رأی به خروج
                        </button>
                      )}

                      {canActNight && (
                        <button
                          type="button"
                          onClick={() => handleSeatAction(seat)}
                          className="w-full py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          {humanSeat.isMafia ? (
                            <Skull className="w-3 h-3" />
                          ) : humanSeat.role === 'دکتر' ? (
                            <Shield className="w-3 h-3" />
                          ) : (
                            <Search className="w-3 h-3" />
                          )}
                          <span>
                            {humanSeat.isMafia
                              ? 'شلیک شب'
                              : humanSeat.role === 'دکتر'
                              ? 'نجات دکتر'
                              : 'استعلام شب'}
                          </span>
                        </button>
                      )}
                    </motion.div>
                  );
                })}
              </div>

              {/* Center Narrator Audio Hub */}
              <div
                className={`mt-3.5 rounded-2xl border p-3.5 text-center space-y-2 ${
                  speakingSpeaker === 'راوی'
                    ? 'bg-amber-500/15 border-amber-300/60 shadow-[0_0_24px_rgba(245,158,11,0.3)]'
                    : 'bg-black/40 border-white/15'
                }`}
              >
                <div className="flex items-center justify-center gap-2 text-[11px] font-bold text-amber-300">
                  <Volume2 className={`w-3.5 h-3.5 ${speakingSpeaker === 'راوی' ? 'animate-bounce' : ''}`} />
                  <span>صدای راوی میز</span>
                </div>
                <p className="text-xs sm:text-sm font-bold text-white leading-relaxed">{narratorBanner}</p>

                {phase === 'night' && !needsHumanNightTarget && (
                  <button
                    type="button"
                    onClick={() => runNightPhase(null)}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold cursor-pointer"
                  >
                    <Moon className="w-3.5 h-3.5" />
                    <span>گذر از شب و شنیدن خبر صبح</span>
                  </button>
                )}

                {phase === 'ended' && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-black cursor-pointer"
                    >
                      {winner === 'city' ? 'پیروزی شهر! دست جدید' : 'پیروزی مافیا! دست جدید'}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {detectiveHint && (
              <div className="rounded-xl bg-sky-500/15 border border-sky-400/40 px-3.5 py-2 text-xs font-bold text-sky-200 text-center">
                {detectiveHint}
              </div>
            )}

            {aiError && (
              <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 px-3.5 py-2 text-xs text-amber-200 text-center">
                {aiError}
              </div>
            )}

            {/* Big Push-to-Talk Voice Bar */}
            {phase === 'day' && humanSeat.alive && (
              <div className="rounded-2xl bg-[#120e24] border border-white/10 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleToggleMic}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-extrabold cursor-pointer transition-all ${
                      micActive
                        ? 'bg-rose-600 text-white shadow-[0_0_24px_rgba(225,29,72,0.65)]'
                        : 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.45)]'
                    }`}
                  >
                    {micActive ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    <span>{micActive ? 'پایان ویس (در حال شنیدن...)' : 'صحبت با ویس 🎙️'}</span>
                  </button>

                  {/* Live Audio Waveform Bars */}
                  <div className="flex items-end gap-1 h-7 px-2">
                    {micLevels.map((lvl, idx) => (
                      <span
                        key={idx}
                        style={{ height: `${lvl}%` }}
                        className={`w-1.5 rounded-full transition-all duration-100 ${
                          micActive ? 'bg-emerald-400' : 'bg-white/20'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {micNotice && <div className="text-[11px] text-amber-300">{micNotice}</div>}

                {/* 1-tap Voice Quick Stances */}
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_STATEMENTS.map((stmt) => (
                    <button
                      key={stmt}
                      type="button"
                      onClick={() => submitHumanVoiceText(stmt)}
                      className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-[11px] text-slate-200 cursor-pointer"
                    >
                      {stmt}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!playerInput.trim()) return;
                    submitHumanVoiceText(playerInput);
                    setPlayerInput('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={playerInput}
                    onChange={(e) => setPlayerInput(e.target.value)}
                    placeholder="یا نظرت رو کوتاه بنویس تا بقیه با ویس جواب بدن..."
                    className="flex-1 h-9 px-3 rounded-xl bg-[#090713] border border-white/15 text-xs text-white focus:border-red-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-3.5 h-9 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>بگو</span>
                  </button>
                </form>
              </div>
            )}

            {/* Compact Live Transcript */}
            <AnimatePresence initial={false}>
              <div className="rounded-2xl bg-[#0a0815] border border-white/10 p-3 space-y-1.5 max-h-36 overflow-y-auto">
                {debateFeed.map((item) => (
                  <div key={item.id} className="text-xs leading-relaxed">
                    <span
                      className={`font-extrabold ${
                        item.speaker === 'شما'
                          ? 'text-emerald-300'
                          : item.speaker === 'راوی'
                          ? 'text-amber-300'
                          : 'text-rose-300'
                      }`}
                    >
                      {item.speaker}:{' '}
                    </span>
                    <span className="text-slate-200">{item.text}</span>
                  </div>
                ))}
              </div>
            </AnimatePresence>
          </div>
        ) : (
          /* Clean Offline Party Card Distributor */
          <div className="rounded-3xl bg-[#120e24] border border-white/10 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200">تعداد بازیکن دورهمی:</span>
              <div className="flex gap-1.5">
                {[4, 6, 8, 10].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => {
                      soundFx.click();
                      setPartyCount(cnt);
                      setRevealedPartyIdx(null);
                      setPartySeats(
                        buildMafiaSeatRoles(cnt).map((role, idx) => ({
                          id: idx,
                          name: `بازیکن ${idx + 1}`,
                          role,
                          isMafia: role.includes('مافیا'),
                          alive: true,
                        }))
                      );
                    }}
                    className={`w-9 h-9 rounded-xl text-xs font-bold tabular-nums cursor-pointer ${
                      partyCount === cnt ? 'bg-red-600 text-white' : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-xs text-slate-400 text-center">
              هر نفر گوشی رو بگیره، روی کارت خودش بزنه تا نقشش رو ببینه و دوباره ببنده.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {partySeats.map((p, idx) => {
                const open = revealedPartyIdx === idx;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      soundFx.cardFlip();
                      setRevealedPartyIdx(open ? null : idx);
                    }}
                    className={`min-h-[84px] rounded-2xl border p-3 flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all ${
                      open
                        ? 'bg-red-600/25 border-red-400 text-white'
                        : 'bg-[#090713] border-white/15 text-slate-200 hover:border-red-400/40'
                    }`}
                  >
                    {open ? (
                      <>
                        <EyeOff className="w-4 h-4 text-red-300" />
                        <span className="text-xs font-extrabold">{p.role}</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4 text-slate-400" />
                        <span className="text-xs font-bold">{p.name}</span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </GameArenaShell>
  );
};
