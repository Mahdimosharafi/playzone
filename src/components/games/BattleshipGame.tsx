import React, { useEffect, useMemo, useState } from 'react';
import { Anchor, Crosshair, RotateCcw, Shuffle, Trophy } from 'lucide-react';
import type { GameMeta } from '../../data/gamesCatalog';
import {
  BATTLESHIP_FLEET_SPECS,
  BATTLESHIP_SIZE,
  buildPlacedShip,
  canPlaceBattleship,
  chooseSmartBattleshipShot,
  createEmptyShotGrid,
  fireBattleshipShot,
  generateRandomBattleshipFleet,
  isShipSunk,
  type BattleshipShotCell,
  type PlacedShip,
} from '../../logic/battleshipEngine';
import { soundFx } from '../../utils/soundFx';
import { GameArenaShell, type GameOutcome } from './GameArenaShell';

export const BattleshipGame: React.FC<{
  game: GameMeta;
  onBack: () => void;
  onComplete: (outcome: GameOutcome) => void;
}> = ({ game, onBack, onComplete }) => {
  const [phase, setPhase] = useState<'setup' | 'battle' | 'finished'>('setup');
  const [horizontal, setHorizontal] = useState(true);
  const [myFleet, setMyFleet] = useState<PlacedShip[]>(() => generateRandomBattleshipFleet());
  const [enemyFleet, setEnemyFleet] = useState<PlacedShip[]>(() => generateRandomBattleshipFleet());
  const [myShots, setMyShots] = useState<BattleshipShotCell[][]>(() => createEmptyShotGrid());
  const [enemyShots, setEnemyShots] = useState<BattleshipShotCell[][]>(() => createEmptyShotGrid());
  const [turn, setTurn] = useState<'human' | 'bot'>('human');
  const [winner, setWinner] = useState<'human' | 'bot' | null>(null);
  const [statusText, setStatusText] = useState('ناوگان خود را بچینید یا تصادفی مرتب کنید و نبرد را آغاز نمایید.');
  const [placingIdx, setPlacingIdx] = useState<number>(BATTLESHIP_FLEET_SPECS.length); // 5 means all placed

  const myShipCellSet = useMemo(() => {
    const map = new Map<string, string>();
    for (const ship of myFleet) {
      for (const [r, c] of ship.cells) {
        map.set(`${r},${c}`, ship.name);
      }
    }
    return map;
  }, [myFleet]);

  const enemySunkCount = useMemo(
    () => enemyFleet.filter((s) => isShipSunk(s, myShots)).length,
    [enemyFleet, myShots]
  );
  const mySunkCount = useMemo(
    () => myFleet.filter((s) => isShipSunk(s, enemyShots)).length,
    [myFleet, enemyShots]
  );

  // Bot firing turn
  useEffect(() => {
    if (phase !== 'battle' || turn !== 'bot' || winner !== null) return;
    const timer = setTimeout(() => {
      const [r, c] = chooseSmartBattleshipShot(enemyShots);
      const res = fireBattleshipShot(myFleet, enemyShots, r, c);
      setEnemyShots(res.nextShots);

      if (res.allSunk) {
        setWinner('bot');
        setPhase('finished');
        setStatusText('ناوگان شما غرق شد و فرمانده ربات پیروز نبرد شد.');
        onComplete({
          won: false,
          score: enemySunkCount * 110 + 120,
          coinsEarned: 45,
          xpEarned: 30,
        });
        return;
      }

      if (res.outcome === 'sunk') {
        soundFx.hitImpact();
        setStatusText(`هشدار! دشمن «${res.sunkShip?.name}» شما را غرق کرد و دوباره شلیک می‌کند.`);
      } else if (res.outcome === 'hit') {
        soundFx.hitImpact();
        setStatusText('دشمن به کشتی شما اصابت کرد و نوبت جایزه گرفت!');
      } else {
        soundFx.click();
        setTurn('human');
        setStatusText('شلیک دشمن به آب خورد؛ نوبت آتش شماست!');
      }
    }, 680);
    return () => clearTimeout(timer);
  }, [phase, turn, winner, enemyShots, myFleet, enemySunkCount, onComplete]);

  const handleRandomize = () => {
    if (phase !== 'setup') return;
    soundFx.click();
    setMyFleet(generateRandomBattleshipFleet());
    setPlacingIdx(BATTLESHIP_FLEET_SPECS.length);
  };

  const handleClearForManual = () => {
    if (phase !== 'setup') return;
    soundFx.click();
    setMyFleet([]);
    setPlacingIdx(0);
    setStatusText(`روی شبکه خودتان کلیک کنید تا «${BATTLESHIP_FLEET_SPECS[0].name}» (${BATTLESHIP_FLEET_SPECS[0].length} خانه) چیده شود.`);
  };

  const handlePlaceCell = (r: number, c: number) => {
    if (phase !== 'setup' || placingIdx >= BATTLESHIP_FLEET_SPECS.length) return;
    const spec = BATTLESHIP_FLEET_SPECS[placingIdx];
    if (!canPlaceBattleship(myFleet, r, c, spec.length, horizontal)) {
      soundFx.error();
      setStatusText('این کشتی در اینجا جا نمی‌شود یا با کشتی دیگر تداخل دارد.');
      return;
    }
    soundFx.click();
    const nextFleet = [...myFleet, buildPlacedShip(spec, r, c, horizontal)];
    const nextIdx = placingIdx + 1;
    setMyFleet(nextFleet);
    setPlacingIdx(nextIdx);
    if (nextIdx < BATTLESHIP_FLEET_SPECS.length) {
      const nextSpec = BATTLESHIP_FLEET_SPECS[nextIdx];
      setStatusText(`حالا «${nextSpec.name}» (${nextSpec.length} خانه) را بچینید.`);
    } else {
      setStatusText('همه کشتی‌ها مستقر شدند! دکمه «شروع نبرد» را بزنید.');
    }
  };

  const handleFire = (r: number, c: number) => {
    if (phase !== 'battle' || turn !== 'human' || winner !== null) return;
    const res = fireBattleshipShot(enemyFleet, myShots, r, c);
    if (res.outcome === 'already') return;
    setMyShots(res.nextShots);

    if (res.allSunk) {
      setWinner('human');
      setPhase('finished');
      setStatusText('پیروزی کامل! تمام ناوگان دشمن را به اعماق دریا فرستادید.');
      onComplete({
        won: true,
        score: 920 - enemyShots.flat().filter((x) => x === 'hit' || x === 'sunk').length * 15,
        coinsEarned: game.rewardCoins,
        xpEarned: game.rewardXp,
      });
      return;
    }

    if (res.outcome === 'sunk') {
      soundFx.hitImpact();
      setStatusText(`💥 عالی! «${res.sunkShip?.name}» دشمن غرق شد! شلیک بعدی هم برای شماست.`);
    } else if (res.outcome === 'hit') {
      soundFx.hitImpact();
      setStatusText('🎯 اصابت مستقیم! یک شلیک جایزه دیگر دارید.');
    } else {
      soundFx.click();
      setTurn('bot');
      setStatusText('به آب خورد! منتظر شلیک فرمانده ربات...');
    }
  };

  const handleRestart = () => {
    soundFx.click();
    setPhase('setup');
    setMyFleet(generateRandomBattleshipFleet());
    setEnemyFleet(generateRandomBattleshipFleet());
    setMyShots(createEmptyShotGrid());
    setEnemyShots(createEmptyShotGrid());
    setTurn('human');
    setWinner(null);
    setPlacingIdx(BATTLESHIP_FLEET_SPECS.length);
    setStatusText('ناوگان خود را بچینید یا تصادفی مرتب کنید و نبرد را آغاز نمایید.');
  };

  return (
    <GameArenaShell
      game={game}
      statusBadge={`کشتی‌های غرق‌شده دشمن: ${enemySunkCount}/5 · ناوگان شما: ${5 - mySunkCount}/5`}
      onBack={onBack}
      onRestart={handleRestart}
    >
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="rounded-2xl bg-slate-900/90 border border-sky-400/25 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs sm:text-sm font-bold text-sky-100">{statusText}</p>
          {phase === 'setup' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setHorizontal((h) => !h)}
                className="px-3 py-2 rounded-xl bg-slate-800 border border-white/15 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
              >
                جهت: {horizontal ? 'افقی ↔' : 'عمودی ↕'}
              </button>
              <button
                type="button"
                onClick={handleClearForManual}
                className="px-3 py-2 rounded-xl bg-slate-800 border border-white/15 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
              >
                چیدمان دستی
              </button>
              <button
                type="button"
                onClick={handleRandomize}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600/30 border border-sky-400/40 text-xs font-bold text-sky-200 cursor-pointer whitespace-nowrap"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>چیدمان تصادفی</span>
              </button>
              <button
                type="button"
                disabled={myFleet.length < BATTLESHIP_FLEET_SPECS.length}
                onClick={() => {
                  soundFx.success();
                  setPhase('battle');
                  setStatusText('نبرد آغاز شد! روی رادار دشمن کلیک کنید تا شلیک کنید.');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 disabled:opacity-45 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap"
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span>شروع نبرد</span>
              </button>
            </div>
          )}
        </div>

        {winner && (
          <div className="rounded-2xl bg-slate-900 border border-amber-400/45 p-5 text-center space-y-3">
            <Trophy className="w-8 h-8 text-amber-400 mx-auto" />
            <div className="text-lg font-black text-white">
              {winner === 'human' ? 'پیروزی دریایی درخشان!' : 'ناوگان شما شکست خورد!'}
            </div>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 text-slate-950 text-xs font-black cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>نبرد جدید</span>
            </button>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-5">
          {/* Enemy Radar Grid */}
          <div className="rounded-3xl bg-[#071a2f] border border-sky-400/25 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span className="text-rose-300 inline-flex items-center gap-1.5">
                <Crosshair className="w-4 h-4" />
                <span>رادار هدف‌گیری دشمن</span>
              </span>
              <span className="text-slate-300 tabular-nums">غرق‌شده: {enemySunkCount} / 5</span>
            </div>
            <div dir="ltr" className="grid grid-cols-8 gap-1.5">
              {Array.from({ length: BATTLESHIP_SIZE }).flatMap((_, r) =>
                Array.from({ length: BATTLESHIP_SIZE }).map((__, c) => {
                  const cell = myShots[r][c];
                  const isRevealShip =
                    winner !== null && enemyFleet.some((s) => s.cells.some(([sr, sc]) => sr === r && sc === c));
                  const canShoot = phase === 'battle' && turn === 'human' && cell === 'unknown';
                  return (
                    <button
                      key={`e-${r}-${c}`}
                      type="button"
                      disabled={!canShoot}
                      onClick={() => handleFire(r, c)}
                      aria-label={`مختصات دشمن ردیف ${r + 1} ستون ${c + 1}`}
                      className={`aspect-square rounded-lg border text-sm font-black flex items-center justify-center transition-colors ${
                        cell === 'sunk'
                          ? 'bg-rose-700 border-rose-300 text-white'
                          : cell === 'hit'
                          ? 'bg-orange-500 border-amber-200 text-slate-950'
                          : cell === 'miss'
                          ? 'bg-slate-800/80 border-slate-700 text-sky-400'
                          : isRevealShip
                          ? 'bg-slate-600 border-slate-300 text-white'
                          : canShoot
                          ? 'bg-[#0c2947] border-sky-500/35 hover:bg-sky-700/50 cursor-crosshair'
                          : 'bg-[#0a223b] border-sky-500/20 opacity-75'
                      }`}
                    >
                      {cell === 'sunk' ? '✕' : cell === 'hit' ? '●' : cell === 'miss' ? '•' : ''}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Player Fleet Grid */}
          <div className="rounded-3xl bg-[#081526] border border-white/15 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span className="text-emerald-300 inline-flex items-center gap-1.5">
                <Anchor className="w-4 h-4" />
                <span>ناوگان شما</span>
              </span>
              <span className="text-slate-300 tabular-nums">سالم: {5 - mySunkCount} / 5</span>
            </div>
            <div dir="ltr" className="grid grid-cols-8 gap-1.5">
              {Array.from({ length: BATTLESHIP_SIZE }).flatMap((_, r) =>
                Array.from({ length: BATTLESHIP_SIZE }).map((__, c) => {
                  const shipName = myShipCellSet.get(`${r},${c}`);
                  const shot = enemyShots[r][c];
                  const canPlace = phase === 'setup' && placingIdx < BATTLESHIP_FLEET_SPECS.length;
                  return (
                    <button
                      key={`m-${r}-${c}`}
                      type="button"
                      disabled={!canPlace}
                      onClick={() => handlePlaceCell(r, c)}
                      title={shipName || undefined}
                      className={`aspect-square rounded-lg border text-xs font-black flex items-center justify-center ${
                        shot === 'sunk'
                          ? 'bg-rose-800 border-rose-300 text-white'
                          : shot === 'hit'
                          ? 'bg-orange-500 border-amber-200 text-slate-950'
                          : shipName
                          ? 'bg-sky-500/80 border-sky-200 text-slate-950'
                          : shot === 'miss'
                          ? 'bg-slate-800 border-slate-700 text-slate-400'
                          : canPlace
                          ? 'bg-slate-900 border-white/15 hover:bg-sky-900/50 cursor-pointer'
                          : 'bg-slate-900/80 border-white/10'
                      }`}
                    >
                      {shot === 'sunk' || shot === 'hit' ? '💥' : shot === 'miss' ? '•' : shipName ? '■' : ''}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </GameArenaShell>
  );
};
