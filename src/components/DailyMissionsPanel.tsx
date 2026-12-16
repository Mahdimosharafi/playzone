import React from 'react';
import {
  Brain,
  Check,
  Coins,
  Crown,
  Flame,
  Gamepad2,
  Gem,
  Gift,
  MessageSquare,
  Smile,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import {
  DAILY_BONUS_CHEST,
  ensureCurrentDayMissions,
  getClaimableMissionsCount,
  getMissionStatusList,
  type MissionActionTarget,
  type MissionTier,
} from '../logic/dailyMissions';
import type { PlayerState } from '../logic/playerProgress';

interface DailyMissionsPanelProps {
  player: PlayerState;
  onClaimMission: (missionId: string) => void;
  onClaimBonusChest: () => void;
  onNavigateAction: (action: MissionActionTarget) => void;
}

const TIER_TEXT_COLOR: Record<MissionTier, string> = {
  روزانه: 'text-cyan-300',
  اجتماعی: 'text-emerald-300',
  چالشی: 'text-amber-300',
  ویژه: 'text-fuchsia-300',
};

function renderMissionIcon(missionId: string) {
  switch (missionId) {
    case 'win_hokm_2':
      return <Crown className="w-5 h-5 text-amber-300" />;
    case 'send_stickers_5':
      return <Smile className="w-5 h-5 text-emerald-300" />;
    case 'win_any_3':
      return <Trophy className="w-5 h-5 text-fuchsia-300" />;
    case 'play_variety_3':
      return <Gamepad2 className="w-5 h-5 text-cyan-300" />;
    case 'win_word_or_esm':
      return <Sparkles className="w-5 h-5 text-violet-300" />;
    case 'lobby_chat_3':
      return <MessageSquare className="w-5 h-5 text-sky-300" />;
    case 'win_mind_strategy':
      return <Brain className="w-5 h-5 text-amber-300" />;
    default:
      return <Target className="w-5 h-5 text-violet-300" />;
  }
}

export const DailyMissionsPanel: React.FC<DailyMissionsPanelProps> = ({
  player,
  onClaimMission,
  onClaimBonusChest,
  onNavigateAction,
}) => {
  const missionsState = ensureCurrentDayMissions(player.missions);
  const items = getMissionStatusList(missionsState);
  const completedCount = items.filter((m) => m.completed).length;
  const claimedCount = missionsState.claimedIds.length;
  const claimableCount = getClaimableMissionsCount(missionsState);
  const chestReady =
    !missionsState.bonusChestClaimed && claimedCount >= DAILY_BONUS_CHEST.requiredClaims;
  const chestProgress = Math.min(DAILY_BONUS_CHEST.requiredClaims, claimedCount);

  return (
    <div className="space-y-4">
      {/* Header & Live Balance */}
      <div className="flex flex-wrap items-center justify-between gap-3 pl-9">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white">
              ماموریت‌ها و چالش‌های روزانه
            </h2>
            <p className="text-xs text-slate-400 tabular-nums">
              {completedCount.toLocaleString('fa-IR')} از {items.length.toLocaleString('fa-IR')} ماموریت تکمیل‌شده
              {claimableCount > 0 && (
                <>
                  {' '}
                  <span className="text-slate-600" aria-hidden="true">·</span>{' '}
                  <span className="text-emerald-300 font-bold">
                    {claimableCount.toLocaleString('fa-IR')} جایزه آماده دریافت
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
          <span className="inline-flex items-center gap-1.5 text-amber-300">
            <Coins className="w-4 h-4" />
            <span>{player.coins.toLocaleString('en-US')} سکه</span>
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5 text-fuchsia-300">
            <Gem className="w-4 h-4" />
            <span>{player.gems.toLocaleString('en-US')} الماس</span>
          </span>
        </div>
      </div>

      {/* Daily Bonus Milestone Chest */}
      <div
        className={`rounded-2xl border p-4 space-y-3 transition-colors ${
          chestReady
            ? 'bg-gradient-to-l from-amber-500/20 via-[#1a1433] to-fuchsia-600/20 border-amber-400/60'
            : missionsState.bonusChestClaimed
            ? 'bg-emerald-500/10 border-emerald-500/35'
            : 'bg-white/5 border-white/10'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <Gift className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold text-white">
                <span>{DAILY_BONUS_CHEST.title}</span>
                <span className="text-xs font-bold text-amber-300 tabular-nums">
                  +{DAILY_BONUS_CHEST.rewardCoins.toLocaleString('en-US')} سکه · +{DAILY_BONUS_CHEST.rewardGems} الماس
                </span>
              </div>
              <div className="text-xs text-slate-300 mt-0.5">
                {DAILY_BONUS_CHEST.description}
              </div>
            </div>
          </div>

          {missionsState.bonusChestClaimed ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-xs font-bold text-emerald-300 whitespace-nowrap">
              <Check className="w-4 h-4" />
              <span>صندوق باز شد</span>
            </span>
          ) : (
            <button
              type="button"
              disabled={!chestReady}
              onClick={onClaimBonusChest}
              aria-label={`باز کردن ${DAILY_BONUS_CHEST.title}`}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black whitespace-nowrap min-h-[40px] transition-all ${
                chestReady
                  ? 'bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 cursor-pointer shadow-[0_0_20px_rgba(245,158,11,0.35)]'
                  : 'bg-white/10 text-slate-400 cursor-not-allowed tabular-nums'
              }`}
            >
              <Flame className="w-4 h-4" />
              <span>
                {chestReady
                  ? 'باز کردن صندوق ویژه'
                  : `${chestProgress.toLocaleString('fa-IR')} از ${DAILY_BONUS_CHEST.requiredClaims.toLocaleString('fa-IR')} ماموریت`}
              </span>
            </button>
          )}
        </div>

        {/* Milestone Progress Steps */}
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map((step) => {
            const reached = chestProgress >= step;
            return (
              <div
                key={step}
                className={`h-2 rounded-full transition-colors ${
                  reached
                    ? 'bg-gradient-to-r from-amber-400 to-fuchsia-400'
                    : 'bg-white/10'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Daily Missions List */}
      <div className="space-y-2.5">
        {items.map((mission) => {
          const canClaim = mission.completed && !mission.claimed;
          return (
            <div
              key={mission.id}
              className={`rounded-2xl border p-3.5 sm:p-4 transition-colors ${
                canClaim
                  ? 'bg-emerald-500/10 border-emerald-400/50'
                  : mission.claimed
                  ? 'bg-white/[0.03] border-white/10 opacity-75'
                  : 'bg-[#17122b] border-white/10'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
                    {renderMissionIcon(mission.id)}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm font-extrabold text-white">
                          {mission.title}
                        </span>
                        <span className={`text-[11px] font-bold ${TIER_TEXT_COLOR[mission.tier]}`}>
                          {mission.tier}
                        </span>
                      </div>
                      <span className="text-[11px] font-bold text-amber-300 tabular-nums whitespace-nowrap">
                        +{mission.rewardCoins.toLocaleString('en-US')} سکه · +{mission.rewardGems} الماس
                      </span>
                    </div>

                    <p className="text-xs text-slate-300">{mission.description}</p>

                    <div className="flex items-center gap-2.5 pt-0.5">
                      <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            mission.completed
                              ? 'bg-gradient-to-r from-emerald-400 to-teal-400'
                              : 'bg-gradient-to-r from-violet-500 to-fuchsia-400'
                          }`}
                          style={{ width: `${mission.percent}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-bold text-slate-300 tabular-nums shrink-0">
                        {mission.current.toLocaleString('fa-IR')} از {mission.target.toLocaleString('fa-IR')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-end shrink-0">
                  {canClaim ? (
                    <button
                      type="button"
                      onClick={() => onClaimMission(mission.id)}
                      aria-label={`دریافت جایزه ${mission.title}`}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 text-xs font-black whitespace-nowrap min-h-[40px] cursor-pointer shadow-[0_0_16px_rgba(16,185,129,0.35)]"
                    >
                      <Gift className="w-4 h-4" />
                      <span>دریافت جایزه</span>
                    </button>
                  ) : mission.claimed ? (
                    <span className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-xs font-bold text-emerald-300 whitespace-nowrap">
                      <Check className="w-3.5 h-3.5" />
                      <span>دریافت شد</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigateAction(mission.action)}
                      className="inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-violet-600 text-white text-xs font-bold whitespace-nowrap min-h-[40px] transition-colors cursor-pointer"
                    >
                      <span>{mission.action.label}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
