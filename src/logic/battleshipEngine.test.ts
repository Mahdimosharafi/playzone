import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BATTLESHIP_FLEET_SPECS,
  BATTLESHIP_SIZE,
  canPlaceBattleship,
  chooseSmartBattleshipShot,
  createEmptyShotGrid,
  fireBattleshipShot,
  generateRandomBattleshipFleet,
} from './battleshipEngine';

test('generateRandomBattleshipFleet places all 5 ships without overlap within 8x8 grid', () => {
  const fleet = generateRandomBattleshipFleet(() => 0.37);
  assert.equal(fleet.length, BATTLESHIP_FLEET_SPECS.length);

  const seen = new Set<string>();
  let totalCells = 0;
  for (const ship of fleet) {
    assert.equal(ship.cells.length, ship.length);
    for (const [r, c] of ship.cells) {
      assert.ok(r >= 0 && r < BATTLESHIP_SIZE && c >= 0 && c < BATTLESHIP_SIZE);
      const key = `${r},${c}`;
      assert.equal(seen.has(key), false, 'Ships must not overlap');
      seen.add(key);
      totalCells += 1;
    }
  }
  assert.equal(totalCells, 14);
});

test('canPlaceBattleship rejects out-of-bounds and overlapping ship placements', () => {
  const existing = [{ id: 'destroyer', name: 'ناوشکن', length: 2, cells: [[2, 2], [2, 3]] as Array<[number, number]> }];
  assert.equal(canPlaceBattleship(existing, 2, 2, 3, true), false);
  assert.equal(canPlaceBattleship(existing, 0, 6, 4, true), false);
  assert.equal(canPlaceBattleship(existing, 4, 1, 3, true), true);
});

test('fireBattleshipShot resolves hits, sinks whole ship, detects fleet victory, and smart AI hunts adjacent hits', () => {
  const fleet = [
    { id: 'patrol', name: 'قایق گشتی', length: 2, cells: [[1, 1], [1, 2]] as Array<[number, number]> },
  ];
  let grid = createEmptyShotGrid();

  const miss = fireBattleshipShot(fleet, grid, 5, 5);
  assert.equal(miss.outcome, 'miss');
  grid = miss.nextShots;

  const hit1 = fireBattleshipShot(fleet, grid, 1, 1);
  assert.equal(hit1.outcome, 'hit');
  assert.equal(hit1.allSunk, false);
  grid = hit1.nextShots;

  // Smart AI with an active unsunk hit at [1,1] should pick an orthogonal neighbor of [1,1]
  const [aiR, aiC] = chooseSmartBattleshipShot(grid, () => 0.1);
  assert.equal(Math.abs(aiR - 1) + Math.abs(aiC - 1), 1);

  const sunk = fireBattleshipShot(fleet, grid, 1, 2);
  assert.equal(sunk.outcome, 'sunk');
  assert.equal(sunk.allSunk, true);
  assert.equal(sunk.nextShots[1][1], 'sunk');
  assert.equal(sunk.nextShots[1][2], 'sunk');
});
