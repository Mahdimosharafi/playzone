import React, { useEffect, useRef, useState } from 'react';
import {
  Disc3,
  FastForward,
  Flame,
  Loader2,
  Music,
  Pause,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import type { GameMeta } from '../../data/gamesCatalog';
import { fetchLiveSongs, type LiveSongRound } from '../../services/liveApi';
import { soundFx } from '../../utils/soundFx';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';

type SongGenre = 'persian' | 'nostalgia' | 'pop';

const SYNTH_FALLBACK_TRACKS = [
  {
    options: ['تولدت مبارک', 'تولد بهار', 'عیدانه شاد', 'سمفونی شادی'],
    correctIdx: 0,
    notes: [
      { freq: 261.63, dur: 0.22 },
      { freq: 261.63, dur: 0.18 },
      { freq: 293.66, dur: 0.35 },
      { freq: 261.63, dur: 0.35 },
      { freq: 349.23, dur: 0.35 },
      { freq: 329.63, dur: 0.55 },
    ],
  },
  {
    options: ['تم اصلی سوپر ماریو', 'سوپر ماریو ۲', 'ماریو کارتی', 'دنیای پیکسلی'],
    correctIdx: 0,
    notes: [
      { freq: 659.25, dur: 0.16 },
      { freq: 659.25, dur: 0.24 },
      { freq: 659.25, dur: 0.24 },
      { freq: 523.25, dur: 0.16 },
      { freq: 659.25, dur: 0.28 },
      { freq: 783.99, dur: 0.42 },
      { freq: 392.0, dur: 0.42 },
    ],
  },
  {
    options: ['سمفونی پنجم بتهوون', 'سمفونی نهم بتهوون', 'سونات مهتاب بتهوون', 'فرالیز بتهوون'],
    correctIdx: 0,
    notes: [
      { freq: 392.0, dur: 0.18 },
      { freq: 392.0, dur: 0.18 },
      { freq: 392.0, dur: 0.18 },
      { freq: 311.13, dur: 0.6 },
      { freq: 349.23, dur: 0.18 },
      { freq: 349.23, dur: 0.18 },
      { freq: 349.23, dur: 0.18 },
      { freq: 293.66, dur: 0.6 },
    ],
  },
  {
    options: ['فرالیز بتهوون', 'والس بهاری شوپن', 'نوکتورن شبانه', 'سمفونی چهلم موتسارت'],
    correctIdx: 0,
    notes: [
      { freq: 659.25, dur: 0.18 },
      { freq: 622.25, dur: 0.18 },
      { freq: 659.25, dur: 0.18 },
      { freq: 622.25, dur: 0.18 },
      { freq: 659.25, dur: 0.18 },
      { freq: 493.88, dur: 0.18 },
      { freq: 587.33, dur: 0.18 },
      { freq: 523.25, dur: 0.18 },
      { freq: 440.0, dur: 0.45 },
    ],
  },
];

export const GuessSongGame: React.FC<{
  game: GameMeta;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}> = ({ game, onBack, onComplete }) => {
  const [genre, setGenre] = useState<SongGenre>('persian');
  const [mode, setMode] = useState<'live' | 'synth'>('live');
  const [rounds, setRounds] = useState<LiveSongRound[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [rivalEnabled, setRivalEnabled] = useState(true);
  const [rivalScore, setRivalScore] = useState(0);
  const [rivalStatus, setRivalStatus] = useState('کیان آماده گوش دادن به ووکاله!');
  const [streak, setStreak] = useState(0);
  const [playingAudio, setPlayingAudio] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioSec, setAudioSec] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pendingSeekRef = useRef<number | null>(null);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    pendingSeekRef.current = null;
    setPlayingAudio(false);
    setAudioProgress(0);
    setAudioSec(0);
  };

  useEffect(() => {
    return soundFx.subscribeMusicVolume((vol) => {
      if (audioRef.current) {
        audioRef.current.volume = vol;
      }
    });
  }, []);

  const loadLiveTracks = async (selectedGenre: SongGenre) => {
    stopAudio();
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchLiveSongs(selectedGenre);
      setRounds(data);
      setIdx(0);
      setScore(0);
      setRivalScore(0);
      setRivalStatus('کیان آماده گوش دادن به ووکاله!');
      setStreak(0);
      setSelected(null);
      setFinished(false);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'خطا در دریافت موسیقی آنلاین');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (mode === 'live') {
      loadLiveTracks(genre);
    }
    return () => stopAudio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [genre, mode]);

  const totalRounds = mode === 'live' ? rounds.length : SYNTH_FALLBACK_TRACKS.length;
  const currentLive = mode === 'live' ? rounds[idx] : null;
  const currentSynth = mode === 'synth' ? SYNTH_FALLBACK_TRACKS[idx] : null;

  useEffect(() => {
    if (!rivalEnabled || loading || loadError || finished || selected !== null || totalRounds === 0) return;
    setRivalStatus('کیان در حال تشخیص هم‌خوانی و ریتم...');
    const t = setTimeout(() => {
      const isRight = Math.random() < 0.65;
      if (isRight) {
        setRivalScore((s) => s + 210);
        setRivalStatus('کیان: از صدای خواننده زود شناختم!');
      } else {
        setRivalStatus('کیان: گزینه‌ها خیلی شبیه بودن، جا موندم!');
      }
    }, 4800 + Math.floor(Math.random() * 2600));
    return () => clearTimeout(t);
  }, [rivalEnabled, loading, loadError, finished, selected, idx, totalRounds]);

  const handleRestart = () => {
    soundFx.click();
    stopAudio();
    if (mode === 'live') {
      loadLiveTracks(genre);
    } else {
      setIdx(0);
      setScore(0);
      setRivalScore(0);
      setRivalStatus('کیان آماده گوش دادن به ووکاله!');
      setStreak(0);
      setSelected(null);
      setFinished(false);
    }
  };

  const applySafeSeek = (el: HTMLAudioElement, desiredSec: number) => {
    const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 30;
    const clamped = Math.max(0, Math.min(desiredSec, Math.max(0, dur - 8)));
    try {
      el.currentTime = clamped;
      setAudioSec(Math.round(clamped));
    } catch {
      // Ignore seek before metadata is ready; handled in onLoadedMetadata
    }
  };

  const handleTogglePlay = () => {
    if (mode === 'synth' && currentSynth) {
      if (playingAudio) return;
      setPlayingAudio(true);
      soundFx.playMelodySequence(currentSynth.notes, () => setPlayingAudio(false));
      return;
    }

    if (!currentLive || !audioRef.current) return;
    const el = audioRef.current;
    if (playingAudio) {
      el.pause();
      setPlayingAudio(false);
      return;
    }

    const targetVocalSec = currentLive.suggestedStartSec ?? 8;
    const needsLoad = el.src !== currentLive.previewUrl;
    if (needsLoad) {
      pendingSeekRef.current = targetVocalSec;
      el.src = currentLive.previewUrl;
    } else if (el.currentTime < 1 || el.ended) {
      applySafeSeek(el, targetVocalSec);
    }

    el.volume = soundFx.getEffectiveMusicVolume();
    el.play()
      .then(() => {
        if (!needsLoad && pendingSeekRef.current !== null) {
          applySafeSeek(el, pendingSeekRef.current);
          pendingSeekRef.current = null;
        }
        setPlayingAudio(true);
      })
      .catch(() => setLoadError('مرورگر اجازه پخش خودکار نداد؛ دوباره دکمه پخش را بزنید.'));
  };

  const handleJumpVocal = (offsetDelta: number) => {
    if (!audioRef.current || !currentLive) return;
    soundFx.click();
    const el = audioRef.current;
    if (el.src !== currentLive.previewUrl) {
      pendingSeekRef.current = Math.max(0, offsetDelta);
      el.src = currentLive.previewUrl;
      el.play().then(() => setPlayingAudio(true)).catch(() => {});
      return;
    }
    const nextSec = offsetDelta === 0 ? 0 : Math.min(24, (el.currentTime || 0) + offsetDelta);
    applySafeSeek(el, nextSec);
    if (!playingAudio) {
      el.play().then(() => setPlayingAudio(true)).catch(() => {});
    }
  };

  const handleAnswer = (optIdx: number) => {
    if (selected !== null) return;
    setSelected(optIdx);
    const correctIdx = mode === 'live' ? currentLive?.correctIdx : currentSynth?.correctIdx;
    if (optIdx === correctIdx) {
      soundFx.success();
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setScore((s) => s + 220 + nextStreak * 45);
    } else {
      soundFx.error();
      setStreak(0);
    }
  };

  const handleNext = () => {
    soundFx.click();
    stopAudio();
    if (idx + 1 >= totalRounds) {
      setFinished(true);
      const won = rivalEnabled ? score >= rivalScore && score >= 350 : score >= 450;
      onComplete({
        won,
        score,
        coinsEarned: won ? game.rewardCoins : 45,
        xpEarned: won ? game.rewardXp : 30,
      });
    } else {
      setIdx((i) => i + 1);
      setSelected(null);
    }
  };

  return (
    <GameArenaShell
      game={game}
      statusBadge={
        totalRounds > 0
          ? `آهنگ ${Math.min(idx + 1, totalRounds)} از ${totalRounds} · امتیاز: ${score}`
          : 'در حال بارگذاری لیست پخش...'
      }
      onBack={() => {
        stopAudio();
        onBack();
      }}
      onRestart={handleRestart}
    >
      <audio
        ref={audioRef}
        onLoadedMetadata={(e) => {
          if (pendingSeekRef.current !== null) {
            applySafeSeek(e.currentTarget, pendingSeekRef.current);
            pendingSeekRef.current = null;
          }
        }}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (el.duration) setAudioProgress((el.currentTime / el.duration) * 100);
          setAudioSec(Math.round(el.currentTime));
        }}
        onEnded={() => {
          setPlayingAudio(false);
          setAudioProgress(0);
        }}
      />

      <div className="max-w-lg mx-auto w-full space-y-4">
        {/* Source, Genre & Rival Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#120e24] border border-white/10">
            {[
              { id: 'persian' as const, label: 'ایرانی پرطرفدار' },
              { id: 'nostalgia' as const, label: 'نوستالژی ایرانی' },
              { id: 'pop' as const, label: 'پاپ جهانی' },
            ].map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  soundFx.click();
                  setMode('live');
                  setGenre(g.id);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                  mode === 'live' && genre === g.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setRivalEnabled((v) => !v);
              }}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer ${
                rivalEnabled
                  ? 'bg-emerald-500/20 border border-emerald-400/35 text-emerald-200'
                  : 'bg-white/5 text-slate-400'
              }`}
            >
              {rivalEnabled ? 'دوئل با کیان' : 'تک‌نفره'}
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                stopAudio();
                setMode((m) => (m === 'live' ? 'synth' : 'live'));
              }}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-[11px] font-bold text-indigo-200 cursor-pointer"
            >
              {mode === 'live' ? 'حالت ملودی بی‌کلام' : 'پخش با صدای خواننده'}
            </button>
          </div>
        </div>

        {rivalEnabled && !loading && !loadError && (
          <div className="rounded-2xl bg-gradient-to-l from-[#181331] to-[#110e22] border border-indigo-500/30 px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-3 tabular-nums">
              <span className="font-black text-emerald-300">شما: {score}</span>
              <span className="text-slate-500">vs</span>
              <span className="font-black text-amber-300">کیان: {rivalScore}</span>
            </div>
            <span className="text-[11px] text-slate-300 truncate max-w-[205px]">{rivalStatus}</span>
          </div>
        )}

        {loading && mode === 'live' ? (
          <div className="rounded-3xl bg-[#120e24] border border-indigo-500/35 p-10 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-indigo-400 animate-spin mx-auto" />
            <p className="text-sm font-bold text-slate-200">
              در حال انتخاب قطعات باکلام و گزینه‌های چالشی...
            </p>
          </div>
        ) : loadError && mode === 'live' ? (
          <div className="rounded-3xl bg-rose-950/30 border border-rose-500/40 p-6 text-center space-y-3">
            <p className="text-sm font-bold text-rose-200">{loadError}</p>
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={() => loadLiveTracks(genre)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>تلاش مجدد</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('synth')}
                className="px-4 py-2 rounded-xl bg-white/10 text-white text-xs font-bold cursor-pointer"
              >
                بازی با ملودی زنده
              </button>
            </div>
          </div>
        ) : finished ? (
          <div className="rounded-3xl bg-[#120e24] border border-indigo-500/40 p-6 text-center space-y-3">
            <Music className="w-12 h-12 text-indigo-400 mx-auto" />
            <h2 className="text-xl font-black text-white">
              {rivalEnabled
                ? score >= rivalScore
                  ? 'برنده دوئل موسیقی با کیان شدید!'
                  : 'کیان این دست جلو افتاد!'
                : 'پایان چالش موسیقی!'}
            </h2>
            <p className="text-lg font-extrabold text-indigo-300 tabular-nums">
              امتیاز شما: {score} {rivalEnabled ? `· کیان: ${rivalScore}` : ''}
            </p>
            <button
              type="button"
              onClick={handleRestart}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
            >
              پلی‌لیست جدید
            </button>
          </div>
        ) : (
          <>
            {/* Player Deck */}
            <div className="rounded-3xl bg-gradient-to-br from-indigo-950/75 via-[#130f29] to-[#0d0a1a] border border-indigo-500/40 p-5 text-center space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-indigo-200">
                <span className="inline-flex items-center gap-1 font-bold">
                  <Radio className="w-3.5 h-3.5 text-cyan-400" />
                  <span>
                    {mode === 'live'
                      ? `پخش مستقیم از بخش خواندن (ثانیه ${audioSec || currentLive?.suggestedStartSec || 8})`
                      : 'سینتی‌سایزر زنده'}
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  {currentLive?.isSameArtistHardMode && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-200 font-bold text-[10px]">
                      حالت سخت هم‌خواننده
                    </span>
                  )}
                  {streak > 1 && (
                    <span className="inline-flex items-center gap-1 text-amber-300 font-extrabold tabular-nums">
                      <Flame className="w-3.5 h-3.5" />
                      <span>کمبو x{streak}</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Cover Art Reveal (after answering) or Spinning Vinyl */}
              {selected !== null && currentLive?.artworkUrl ? (
                <div className="flex items-center justify-center gap-3 bg-black/30 rounded-2xl p-3 border border-white/10">
                  <img
                    src={currentLive.artworkUrl}
                    alt={currentLive.correctTitle}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-xl object-cover shadow-lg"
                  />
                  <div className="text-right">
                    <div className="text-sm font-black text-white">{currentLive.correctTitle}</div>
                    <div className="text-xs text-indigo-300">{currentLive.correctArtist}</div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-4 py-1">
                  <Disc3
                    className={`w-12 h-12 text-indigo-400 ${
                      playingAudio ? 'animate-spin' : ''
                    }`}
                  />
                  <div className="flex items-end gap-1.5 h-12">
                    {[35, 80, 52, 95, 64, 88, 42, 74].map((h, barIdx) => (
                      <span
                        key={barIdx}
                        style={{ height: playingAudio ? `${h}%` : '20%' }}
                        className={`w-1.5 rounded-full bg-gradient-to-t from-indigo-500 to-cyan-400 transition-all duration-200 ${
                          playingAudio ? 'animate-pulse' : 'opacity-45'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {mode === 'live' && (
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-indigo-500 transition-all duration-150"
                    style={{ width: `${audioProgress}%` }}
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-sm font-bold shadow-[0_0_24px_rgba(99,102,241,0.55)] cursor-pointer"
                >
                  {playingAudio ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{playingAudio ? 'توقف پخش' : 'پخش بخش ووکال'}</span>
                </button>
                {mode === 'live' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleJumpVocal(6)}
                      className="inline-flex items-center gap-1 px-3 py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-indigo-100 text-[11px] font-bold cursor-pointer"
                    >
                      <FastForward className="w-3.5 h-3.5" />
                      <span>پرش به خواندن (+۶ث)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleJumpVocal(0)}
                      aria-label="پخش از ابتدا"
                      className="inline-flex items-center gap-1 px-2.5 py-2.5 rounded-full bg-white/5 hover:bg-white/15 text-slate-300 text-[11px] font-bold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Answer Choices */}
            <div className="grid grid-cols-1 gap-2.5">
              {(mode === 'live' ? currentLive?.options : currentSynth?.options)?.map((opt, optIdx) => {
                const correctIdx = mode === 'live' ? currentLive?.correctIdx : currentSynth?.correctIdx;
                const isCorrect = optIdx === correctIdx;
                const isChosen = optIdx === selected;
                let cls = 'bg-[#120e24] border-white/15 hover:border-indigo-400/50 text-white';
                if (selected !== null) {
                  if (isCorrect) cls = 'bg-emerald-500/25 border-emerald-400 text-emerald-100';
                  else if (isChosen) cls = 'bg-rose-500/25 border-rose-400 text-rose-100';
                  else cls = 'bg-[#120e24] border-white/10 text-slate-500';
                }
                return (
                  <button
                    key={optIdx}
                    type="button"
                    disabled={selected !== null}
                    onClick={() => handleAnswer(optIdx)}
                    dir="auto"
                    className={`min-h-[50px] px-4 py-3 rounded-2xl border text-sm font-bold cursor-pointer transition-all ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {selected !== null && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
                >
                  {idx + 1 >= totalRounds ? 'مشاهده نتیجه' : 'آهنگ بعدی'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </GameArenaShell>
  );
};
