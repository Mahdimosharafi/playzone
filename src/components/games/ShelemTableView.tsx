import React, { useEffect, useState } from 'react';
import {
  getPlayableShelemCards,
  SHELEM_SUITS,
  SHELEM_SUIT_META,
  shelemCardPoints,
  shelemRankLabel,
  type ShelemCard,
  type ShelemState,
  type ShelemSuit,
} from '../../logic/shelemEngine';

interface ShelemTableViewProps {
  state: ShelemState;
  viewerSeat: number;
  seatNames: string[];
  onBid: (amount: number) => void;
  onPassBid: () => void;
  onConfirmKitty: (discardIds: string[], trumpSuit: ShelemSuit) => void;
  onPlayCard: (cardId: string) => void;
}

const ShelemCardChip: React.FC<{
  card: ShelemCard;
  playable?: boolean;
  selected?: boolean;
  disabled?: boolean;
  compact?: boolean;
  onClick?: () => void;
}> = ({
  card,
  playable = false,
  selected = false,
  disabled = false,
  compact = false,
  onClick,
}) => {
  const meta = SHELEM_SUIT_META[card.suit];
  const pts = shelemCardPoints(card);
  const rankStr = shelemRankLabel(card.rank);

  const classes = `relative flex flex-col items-center justify-between rounded-xl border bg-white text-slate-950 font-black shadow-md transition-all select-none ${
    compact ? 'w-12 h-16 p-1 text-xs' : 'w-14 h-20 sm:w-16 sm:h-24 p-1.5 text-sm'
  } ${
    selected
      ? 'border-amber-400 ring-2 ring-amber-400 -translate-y-2 bg-amber-50'
      : playable
      ? 'border-emerald-400 ring-2 ring-emerald-400/50 hover:-translate-y-1.5 cursor-pointer'
      : disabled
      ? 'opacity-45 border-slate-300 cursor-not-allowed'
      : 'border-slate-300'
  }`;

  const content = (
    <>
      <div className={`w-full flex items-center justify-between leading-none ${meta.isRed ? 'text-rose-600' : 'text-slate-900'}`}>
        <span>{rankStr}</span>
        <span className="text-xs">{meta.symbol}</span>
      </div>
      <div className={`text-xl sm:text-2xl leading-none ${meta.isRed ? 'text-rose-600' : 'text-slate-900'}`}>
        {meta.symbol}
      </div>
      <div className="w-full flex items-center justify-between text-[9px] font-bold">
        {pts > 0 ? (
          <span className="text-amber-700 font-black">+{pts.toLocaleString('fa-IR')}</span>
        ) : (
          <span />
        )}
        <span className={meta.isRed ? 'text-rose-600' : 'text-slate-700'}>{rankStr}</span>
      </div>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        aria-label={`کارت ${rankStr} ${meta.faName}${pts > 0 ? ` (${pts.toLocaleString('fa-IR')} امتیاز)` : ''}`}
        className={classes}
      >
        {content}
      </button>
    );
  }
  return <div className={classes}>{content}</div>;
};

export const ShelemTableView: React.FC<ShelemTableViewProps> = ({
  state,
  viewerSeat,
  seatNames,
  onBid,
  onPassBid,
  onConfirmKitty,
  onPlayCard,
}) => {
  const [discardIds, setDiscardIds] = useState<string[]>([]);
  const [selectedTrump, setSelectedTrump] = useState<ShelemSuit>('spades');

  useEffect(() => {
    setDiscardIds([]);
  }, [state.handNumber]);

  const viewerHand = state.hands[viewerSeat] || [];
  const isMyTurn = state.turn === viewerSeat;
  const myTeam = viewerSeat % 2;
  const oppTeam = 1 - myTeam;

  const minNextBid = Math.max(100, state.highestBid + 5);
  const quickBidOptions = [minNextBid, minNextBid + 5, minNextBid + 10].filter(
    (v) => v <= 160
  );

  const leadSuit = state.trick.length > 0 ? state.trick[0].card.suit : null;
  const legalCardIds = new Set(
    state.phase === 'playing' && isMyTurn
      ? getPlayableShelemCards(viewerHand, leadSuit).map((c) => c.id)
      : []
  );

  const toggleDiscardCard = (cardId: string) => {
    setDiscardIds((prev) => {
      if (prev.includes(cardId)) return prev.filter((id) => id !== cardId);
      if (prev.length >= 4) return prev;
      return [...prev, cardId];
    });
  };

  // Order opponents around table relative to viewerSeat
  const partnerSeat = (viewerSeat + 2) % 4;
  const leftSeat = (viewerSeat + 1) % 4;
  const rightSeat = (viewerSeat + 3) % 4;

  const playedBySeat = (s: number) => state.trick.find((p) => p.seat === s)?.card;

  return (
    <div className="space-y-4">
      {/* Match & Hand Telemetry */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="rounded-xl bg-[#120e24] border border-emerald-400/35 p-2.5">
          <div className="text-[11px] text-slate-400">تیم شما ({seatNames[viewerSeat]} و {seatNames[partnerSeat]})</div>
          <div className="text-base font-black text-emerald-300 tabular-nums">
            {state.matchScores[myTeam].toLocaleString('fa-IR')} / {state.targetScore.toLocaleString('fa-IR')}
          </div>
          <div className="text-[11px] text-slate-300 tabular-nums">
            امتیاز دست: {state.handScores[myTeam].toLocaleString('fa-IR')}
          </div>
        </div>

        <div className="rounded-xl bg-[#120e24] border border-rose-400/35 p-2.5">
          <div className="text-[11px] text-slate-400">تیم حریف ({seatNames[leftSeat]} و {seatNames[rightSeat]})</div>
          <div className="text-base font-black text-rose-300 tabular-nums">
            {state.matchScores[oppTeam].toLocaleString('fa-IR')} / {state.targetScore.toLocaleString('fa-IR')}
          </div>
          <div className="text-[11px] text-slate-300 tabular-nums">
            امتیاز دست: {state.handScores[oppTeam].toLocaleString('fa-IR')}
          </div>
        </div>

        <div className="rounded-xl bg-[#120e24] border border-amber-400/30 p-2.5">
          <div className="text-[11px] text-slate-400">کل (مزایده)</div>
          <div className="text-base font-black text-amber-300 tabular-nums">
            {state.highestBidder !== null ? state.highestBid.toLocaleString('fa-IR') : 'در حال مزایده'}
          </div>
          <div className="text-[11px] text-slate-300 truncate">
            {state.highestBidder !== null ? `حاکم: ${seatNames[state.highestBidder]}` : 'حداقل ۱۰۰'}
          </div>
        </div>

        <div className="rounded-xl bg-[#120e24] border border-violet-400/30 p-2.5">
          <div className="text-[11px] text-slate-400">خال حکم</div>
          <div className="text-base font-black text-white">
            {state.trumpSuit
              ? `${SHELEM_SUIT_META[state.trumpSuit].faName} ${SHELEM_SUIT_META[state.trumpSuit].symbol}`
              : 'نامشخص'}
          </div>
          <div className="text-[11px] text-slate-300 tabular-nums">
            دست {state.handNumber.toLocaleString('fa-IR')}
          </div>
        </div>
      </div>

      {/* Felt Card Table */}
      <div className="rounded-2xl bg-[#0e2d24] border border-emerald-400/25 p-4 shadow-[inset_0_2px_24px_rgba(0,0,0,0.45)] space-y-4">
        {/* Partner top */}
        <div className="flex flex-col items-center gap-1">
          <span
            className={`text-xs font-bold ${
              state.turn === partnerSeat ? 'text-amber-300' : 'text-slate-300'
            }`}
          >
            {seatNames[partnerSeat]} (یار) · {(state.hands[partnerSeat]?.length ?? 0).toLocaleString('fa-IR')} کارت
            {state.phase === 'bidding' && state.passed[partnerSeat] ? ' · پاس' : ''}
          </span>
        </div>

        <div className="grid grid-cols-[1fr_minmax(140px,220px)_1fr] items-center gap-2">
          {/* Right opponent */}
          <div className="flex flex-col items-center gap-1 text-center">
            <span
              className={`text-xs font-bold ${
                state.turn === rightSeat ? 'text-amber-300' : 'text-slate-300'
              }`}
            >
              {seatNames[rightSeat]}
            </span>
            <span className="text-[11px] text-slate-400 tabular-nums">
              {(state.hands[rightSeat]?.length ?? 0).toLocaleString('fa-IR')} کارت
              {state.phase === 'bidding' && state.passed[rightSeat] ? ' · پاس' : ''}
            </span>
          </div>

          {/* Center Trick Zone */}
          <div className="rounded-2xl bg-black/25 border border-white/10 p-3 min-h-[168px] flex flex-col items-center justify-between gap-2">
            <div className="h-16 flex items-center justify-center">
              {playedBySeat(partnerSeat) ? (
                <ShelemCardChip card={playedBySeat(partnerSeat)!} compact />
              ) : (
                <span className="text-[11px] text-white/30">یار</span>
              )}
            </div>
            <div className="w-full flex items-center justify-between gap-2">
              <div className="w-12 h-16 flex items-center justify-center">
                {playedBySeat(rightSeat) ? (
                  <ShelemCardChip card={playedBySeat(rightSeat)!} compact />
                ) : (
                  <span className="text-[11px] text-white/30">حریف</span>
                )}
              </div>
              <div className="w-12 h-16 flex items-center justify-center">
                {playedBySeat(leftSeat) ? (
                  <ShelemCardChip card={playedBySeat(leftSeat)!} compact />
                ) : (
                  <span className="text-[11px] text-white/30">حریف</span>
                )}
              </div>
            </div>
            <div className="h-16 flex items-center justify-center">
              {playedBySeat(viewerSeat) ? (
                <ShelemCardChip card={playedBySeat(viewerSeat)!} compact />
              ) : (
                <span className="text-[11px] text-white/30">شما</span>
              )}
            </div>
          </div>

          {/* Left opponent */}
          <div className="flex flex-col items-center gap-1 text-center">
            <span
              className={`text-xs font-bold ${
                state.turn === leftSeat ? 'text-amber-300' : 'text-slate-300'
              }`}
            >
              {seatNames[leftSeat]}
            </span>
            <span className="text-[11px] text-slate-400 tabular-nums">
              {(state.hands[leftSeat]?.length ?? 0).toLocaleString('fa-IR')} کارت
              {state.phase === 'bidding' && state.passed[leftSeat] ? ' · پاس' : ''}
            </span>
          </div>
        </div>

        {/* Last Trick & Message */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-100 bg-black/25 rounded-xl px-3 py-2">
          <span>{state.lastMessage}</span>
          {state.lastTrick && (
            <span className="text-amber-300 font-bold tabular-nums">
              دست قبل: {seatNames[state.lastTrick.winner]} (+{state.lastTrick.points.toLocaleString('fa-IR')})
            </span>
          )}
        </div>
      </div>

      {/* Interactive Phase Controls for Viewer */}
      {state.phase === 'bidding' && isMyTurn && (
        <div className="rounded-2xl bg-[#161130] border border-amber-400/40 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-extrabold text-amber-200">
            نوبت مزایده شماست! چند امتیاز می‌خوانید؟
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {quickBidOptions.map((amount) => (
              <button
                key={amount}
                type="button"
                onClick={() => onBid(amount)}
                className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black min-h-[40px] cursor-pointer tabular-nums"
              >
                کل {amount.toLocaleString('fa-IR')}
              </button>
            ))}
            <button
              type="button"
              onClick={onPassBid}
              className="px-4 py-2 rounded-xl bg-rose-500/85 hover:bg-rose-500 text-white text-xs font-black min-h-[40px] cursor-pointer"
            >
              پاس
            </button>
          </div>
        </div>
      )}

      {state.phase === 'kitty' && isMyTurn && (
        <div className="rounded-2xl bg-[#161130] border border-emerald-400/45 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-emerald-200">
              ۴ کارت اضافی زمین را انتخاب کنید تا کنار برود ({discardIds.length.toLocaleString('fa-IR')}/۴) و حکم را برگزینید:
            </span>
            <button
              type="button"
              disabled={discardIds.length !== 4}
              onClick={() => {
                if (discardIds.length !== 4) return;
                const chosen = [...discardIds];
                setDiscardIds([]);
                onConfirmKitty(chosen, selectedTrump);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-black min-h-[40px] ${
                discardIds.length === 4
                  ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 cursor-pointer'
                  : 'bg-white/10 text-slate-400 cursor-not-allowed'
              }`}
            >
              تایید زمین و شروع بازی
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {SHELEM_SUITS.map((s) => {
              const meta = SHELEM_SUIT_META[s];
              const active = selectedTrump === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSelectedTrump(s)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black min-h-[38px] cursor-pointer border ${
                    active
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-white/10 text-white border-white/15 hover:bg-white/15'
                  }`}
                >
                  {meta.symbol} {meta.faName}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Viewer Hand */}
      <div className="rounded-2xl bg-[#120e24] border border-white/10 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-xs text-slate-300">
          <span className="font-bold">
            کارت‌های دست شما ({viewerHand.length.toLocaleString('fa-IR')})
          </span>
          <span className="text-[11px] text-amber-300">
            ارزش امتیازها: ۵ = ۵ · ۱۰ = ۱۰ · تک (A) = ۱۰ · هر دست = ۵
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
          {viewerHand.map((card) => {
            if (state.phase === 'kitty' && isMyTurn) {
              const isPicked = discardIds.includes(card.id);
              return (
                <ShelemCardChip
                  key={card.id}
                  card={card}
                  selected={isPicked}
                  playable={!isPicked && discardIds.length < 4}
                  onClick={() => toggleDiscardCard(card.id)}
                />
              );
            }
            const canPlay = state.phase === 'playing' && isMyTurn && legalCardIds.has(card.id);
            return (
              <ShelemCardChip
                key={card.id}
                card={card}
                playable={canPlay}
                disabled={state.phase === 'playing' && isMyTurn && !canPlay}
                onClick={canPlay ? () => onPlayCard(card.id) : undefined}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
