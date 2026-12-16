import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES_CATALOG } from '../data/gamesCatalog';
import { filterGameGuides, GAMES_GUIDE } from '../data/gamesGuide';

test('every game in GAMES_CATALOG has a complete guide entry', () => {
  for (const game of GAMES_CATALOG) {
    const guide = GAMES_GUIDE[game.id];
    assert.ok(guide, `Missing guide for ${game.id}`);
    assert.ok(guide.goal.trim().length > 15, `Goal too short for ${game.id}`);
    assert.ok(guide.setup.trim().length > 10, `Setup too short for ${game.id}`);
    assert.ok(guide.howToPlay.length >= 2, `Need >= 2 howToPlay steps for ${game.id}`);
    assert.ok(guide.winCondition.trim().length > 10, `Win condition missing for ${game.id}`);
    assert.ok(guide.proTips.length >= 1, `Need >= 1 proTip for ${game.id}`);
  }
});

test('Hokm guide explicitly documents Hakem retention rule', () => {
  const hokmGuide = GAMES_GUIDE.hokm;
  const combined = hokmGuide.howToPlay.join(' ');
  assert.ok(combined.includes('حاکم'));
  assert.ok(combined.includes('نفر بعدی'));
});

test('filterGameGuides filters accurately by category and Persian query', () => {
  const all = filterGameGuides('', 'all');
  assert.equal(all.length, GAMES_CATALOG.length);

  const cards = filterGameGuides('', 'cards');
  assert.ok(cards.every((g) => g.category === 'cards'));
  assert.ok(cards.some((g) => g.id === 'hokm'));
  assert.ok(cards.some((g) => g.id === 'shelem'));

  const searched = filterGameGuides('شلم', 'all');
  assert.equal(searched.length, 1);
  assert.equal(searched[0].id, 'shelem');
});
