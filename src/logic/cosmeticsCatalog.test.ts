import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialPlayerState } from './playerProgress';
import {
  ALL_CHAT_STICKERS,
  CUSTOM_AVATARS,
  STICKER_PACKS,
  equipAvatar,
  getUnlockedStickersForPlayer,
  isValidAvatarId,
  isValidStickerId,
  purchaseAvatar,
  purchaseStickerPack,
} from './cosmeticsCatalog';

test('cosmetics catalog ships 10 custom avatars and 4 sticker packs (16 stickers)', () => {
  assert.equal(CUSTOM_AVATARS.length, 10);
  assert.equal(STICKER_PACKS.length, 4);
  assert.equal(ALL_CHAT_STICKERS.length, 16);
  assert.equal(isValidAvatarId('hokm-king'), true);
  assert.equal(isValidAvatarId('nonexistent'), false);
  assert.equal(isValidStickerId('stk-hokm-ace'), true);
  assert.equal(isValidStickerId('stk-fake'), false);
});

test('purchaseAvatar deducts coins or gems, unlocks avatar, equips it, and prevents double-charge', () => {
  const initial = createInitialPlayerState();
  const resCoins = purchaseAvatar(initial, 'hokm-king'); // 900 coins
  assert.equal(resCoins.error, undefined);
  assert.equal(resCoins.nextState.coins, initial.coins - 900);
  assert.equal(resCoins.nextState.equippedAvatar, 'hokm-king');
  assert.equal(resCoins.nextState.ownedAvatars.includes('hokm-king'), true);

  // Buying a gem avatar deducts gems and switches equippedAvatar
  const resGems = purchaseAvatar(resCoins.nextState, 'cyber-samurai'); // 35 gems
  assert.equal(resGems.error, undefined);
  assert.equal(resGems.nextState.gems, initial.gems - 35);
  assert.equal(resGems.nextState.equippedAvatar, 'cyber-samurai');

  // Re-equipping an already-owned avatar via equipAvatar does not spend currency
  const eq = equipAvatar(resGems.nextState, 'hokm-king');
  assert.equal(eq.error, undefined);
  assert.equal(eq.nextState.equippedAvatar, 'hokm-king');
  assert.equal(eq.nextState.coins, resGems.nextState.coins);
  assert.equal(eq.nextState.gems, resGems.nextState.gems);

  // Equipping locked avatar fails cleanly
  const lockedEq = equipAvatar(initial, 'legend-dragon');
  assert.ok(lockedEq.error);
  assert.equal(lockedEq.nextState.equippedAvatar, 'classic-neon');
});

test('purchaseAvatar and purchaseStickerPack reject insufficient balance cleanly', () => {
  const broke = { ...createInitialPlayerState(), coins: 100, gems: 5 };
  const avRes = purchaseAvatar(broke, 'hokm-king');
  assert.ok(avRes.error);
  assert.equal(avRes.nextState.coins, 100);
  assert.equal(avRes.nextState.ownedAvatars.includes('hokm-king'), false);

  const stRes = purchaseStickerPack(broke, 'pack-mafia-party');
  assert.ok(stRes.error);
  assert.equal(stRes.nextState.gems, 5);
  assert.equal(stRes.nextState.ownedStickerPacks.includes('pack-mafia-party'), false);
});

test('purchaseStickerPack unlocks all 4 stickers of the pack in getUnlockedStickersForPlayer', () => {
  const initial = createInitialPlayerState();
  const starterStickers = getUnlockedStickersForPlayer(initial.ownedStickerPacks);
  assert.equal(starterStickers.length, 4);

  const bought = purchaseStickerPack(initial, 'pack-cards'); // 1100 coins
  assert.equal(bought.error, undefined);
  assert.equal(bought.nextState.coins, initial.coins - 1100);
  assert.equal(bought.nextState.ownedStickerPacks.includes('pack-cards'), true);

  const unlockedAfter = getUnlockedStickersForPlayer(bought.nextState.ownedStickerPacks);
  assert.equal(unlockedAfter.length, 8);
  assert.equal(unlockedAfter.some((s) => s.id === 'stk-hokm-ace'), true);
});
