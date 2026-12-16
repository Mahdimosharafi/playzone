import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applySnakesLaddersRoll,
  buildSnakesLaddersGrid,
  buildSnakesLaddersMoveFrames,
  createInitialSnakesLaddersState,
  SNAKES_LADDERS_LINKS,
  tileToBoardCoord,
} from './snakesLaddersEngine';

test('10x10 zig-zag grid maps tile 1 to bottom-left, tile 10 to bottom-right, and tile 100 to top-left', () => {
  const grid = buildSnakesLaddersGrid();
  assert.equal(grid.length, 10);
  assert.equal(grid[9][0], 1);
  assert.equal(grid[9][9], 10);
  assert.equal(grid[0][0], 100);

  assert.deepEqual(tileToBoardCoord(1), { rowFromTop: 9, colFromLeft: 0 });
  assert.deepEqual(tileToBoardCoord(11), { rowFromTop: 8, colFromLeft: 9 });
  assert.deepEqual(tileToBoardCoord(100), { rowFromTop: 0, colFromLeft: 0 });
});

test('snakes and ladders links have valid non-overlapping bounds', () => {
  const starts = new Set<number>();
  for (const link of SNAKES_LADDERS_LINKS) {
    assert.ok(!starts.has(link.from));
    starts.add(link.from);
    if (link.kind === 'ladder') {
      assert.ok(link.to > link.from);
    } else {
      assert.ok(link.to < link.from);
    }
  }
});

test('rolling onto ladder climbs up, rolling 6 grants bonus turn, and exact 100 wins', () => {
  let state = createInitialSnakesLaddersState([
    { name: 'مهدی', isBot: false },
    { name: 'سارا', isBot: false },
  ]);
  // Tile 1 + 3 = 4 -> Ladder 4 -> 25
  state = applySnakesLaddersRoll(state, 3);
  assert.equal(state.seats[0].position, 25);
  assert.equal(state.turn, 1);

  // Player 2 rolls 6 -> bonus turn retained
  state = applySnakesLaddersRoll(state, 6);
  assert.equal(state.seats[1].position, 7);
  assert.equal(state.turn, 1);

  // Test overshoot bounce near 100
  state.seats[1].position = 97;
  state = applySnakesLaddersRoll(state, 5);
  assert.equal(state.seats[1].position, 97);
  assert.equal(state.lastEvent?.bounced, true);

  // Test exact 100 win
  state.turn = 1;
  state.seats[1].position = 97;
  state = applySnakesLaddersRoll(state, 3);
  assert.equal(state.seats[1].position, 100);
  assert.equal(state.winnerSeat, 1);
});

test('buildSnakesLaddersMoveFrames produces tile-by-tile hops plus jump pause and glide', () => {
  const normal = buildSnakesLaddersMoveFrames({
    from: 8,
    landed: 12,
    finalPos: 12,
    bounced: false,
  });
  assert.deepEqual(
    normal.map((f) => [f.tile, f.phase]),
    [
      [9, 'step'],
      [10, 'step'],
      [11, 'step'],
      [12, 'step'],
    ]
  );

  const ladder = buildSnakesLaddersMoveFrames({
    from: 1,
    landed: 4,
    finalPos: 25,
    jump: { from: 4, to: 25, kind: 'ladder', label: 'نردبان زرین', color: '#10b981' },
    bounced: false,
  });
  assert.deepEqual(
    ladder.map((f) => [f.tile, f.phase]),
    [
      [2, 'step'],
      [3, 'step'],
      [4, 'step'],
      [4, 'jump-pause'],
      [25, 'jump'],
    ]
  );

  const bounced = buildSnakesLaddersMoveFrames({
    from: 98,
    landed: 98,
    finalPos: 98,
    bounced: true,
  });
  assert.equal(bounced.length, 0);
});
