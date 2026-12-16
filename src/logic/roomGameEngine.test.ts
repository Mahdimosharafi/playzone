import test from 'node:test';
import assert from 'node:assert/strict';
import { ESM_FAMIL_DICTIONARY } from './esmFamilEngine.ts';
import {
  applyRoomGameAction,
  createInitialRoomMatch,
  stepHokmBotIfNeeded,
  stepSnakesLaddersBotIfNeeded,
  stepShelemBotIfNeeded,
  stepDominoBotIfNeeded,
  stepUnoBotIfNeeded,
} from './roomGameEngine.ts';

test('authoritative room chess validates turn ownership and legal moves', () => {
  const initial = createInitialRoomMatch('chess', ['آرمان', 'سارا']);
  assert.equal(initial.kind, 'chess');

  // Out-of-turn player rejected
  const badTurn = applyRoomGameAction(initial, 'سارا', {
    from: { r: 1, c: 4 },
    to: { r: 3, c: 4 },
  });
  assert.ok(badTurn.error);

  // Valid e2 -> e4 move by white player
  const goodMove = applyRoomGameAction(initial, 'آرمان', {
    from: { r: 6, c: 4 },
    to: { r: 4, c: 4 },
  });
  assert.equal(goodMove.error, undefined);
  assert.equal(goodMove.nextState.kind, 'chess');
  if (goodMove.nextState.kind === 'chess') {
    assert.equal(goodMove.nextState.turn, 'b');
    assert.deepEqual(goodMove.nextState.history, ['e4']);
  }
});

test('authoritative room hokm fills empty seats with bots and steps bot trump/play', () => {
  const match = createInitialRoomMatch('hokm', ['مهدی', 'سارا']);
  assert.equal(match.kind, 'hokm');
  if (match.kind === 'hokm') {
    assert.deepEqual(match.botSeats, [false, false, true, true]);
    const picked = applyRoomGameAction(match, 'مهدی', { type: 'pickTrump', suit: 'spades' });
    assert.equal(picked.error, undefined);
    if (picked.nextState.kind === 'hokm') {
      assert.equal(picked.nextState.hands[0].length, 13);
      // Human plays card 0 -> turn passes to human seat 1 -> then bot seat 2
      const p0 = applyRoomGameAction(picked.nextState, 'مهدی', {
        type: 'playCard',
        cardId: picked.nextState.hands[0][0].id,
      });
      assert.equal(p0.error, undefined);
    }
  }

  // Also test bot Hakem step
  const botMatch = createInitialRoomMatch('hokm', ['مهدی']);
  if (botMatch.kind === 'hokm') {
    botMatch.hakem = 1;
    botMatch.turn = 1;
    const stepped = stepHokmBotIfNeeded(botMatch);
    assert.equal(stepped.changed, true);
    if (stepped.nextState.kind === 'hokm') {
      assert.ok(stepped.nextState.trumpSuit !== null);
    }
  }
});

import { sanitizeRoomMatchForPlayer } from './roomGameEngine.ts';

test('authoritative room mafia hides enemy roles in sanitized state', () => {
  const mafiaMatch = createInitialRoomMatch('mafia', ['مهدی', 'سارا', 'کیان', 'آرمان']);
  assert.equal(mafiaMatch.kind, 'mafia');
  if (mafiaMatch.kind === 'mafia') {
    const view = sanitizeRoomMatchForPlayer(mafiaMatch, 'مهدی');
    assert.ok(view && view.kind === 'mafia');
    if (view && view.kind === 'mafia') {
      const mahdiRaw = mafiaMatch.players.find((p) => p.name === 'مهدی')!;
      const mahdiView = view.players.find((p) => p.name === 'مهدی')!;
      assert.equal(mahdiView.role, mahdiRaw.role);
      // At least non-mafia alive peers must not leak special roles like کارآگاه or دکتر to a non-detective viewer
      const hiddenCitizen = view.players.find((p) => p.name !== 'مهدی' && !p.isMafia);
      assert.ok(hiddenCitizen);
      assert.equal(hiddenCitizen?.role, 'شهروند');
    }
  }
});

test('authoritative room backgammon plays to 5 points before declaring match winner', () => {
  const bg = createInitialRoomMatch('backgammon', ['مهدی', 'آرمان']);
  assert.equal(bg.kind, 'backgammon');
  if (bg.kind === 'backgammon') {
    assert.equal(bg.targetPts, 5);
    assert.equal(bg.whiteMatchPts, 0);
    // Simulate white about to bear off 15th checker while black already bore off 2 (1pt win)
    bg.board.points.fill(0);
    bg.board.points[23] = 1;
    bg.board.offWhite = 14;
    bg.board.offBlack = 2;
    bg.dice = [1];

    const res1 = applyRoomGameAction(bg, 'مهدی', { type: 'move', from: 23, to: 'off' });
    assert.equal(res1.error, undefined);
    assert.equal(res1.nextState.kind, 'backgammon');
    if (res1.nextState.kind === 'backgammon') {
      assert.equal(res1.nextState.whiteMatchPts, 1);
      assert.equal(res1.nextState.winner, null);
      assert.equal(res1.nextState.roundNumber, 2);
      assert.equal(res1.nextState.board.offWhite, 0);
    }

    // Simulate white at 4 points winning final point -> matchWinner 'w'
    bg.whiteMatchPts = 4;
    bg.board.points.fill(0);
    bg.board.points[23] = 1;
    bg.board.offWhite = 14;
    bg.board.offBlack = 3;
    bg.dice = [1];

    const resFinal = applyRoomGameAction(bg, 'مهدی', { type: 'move', from: 23, to: 'off' });
    assert.equal(resFinal.nextState.kind, 'backgammon');
    if (resFinal.nextState.kind === 'backgammon') {
      assert.equal(resFinal.nextState.whiteMatchPts, 5);
      assert.equal(resFinal.nextState.winner, 'w');
    }
  }
});

import { stepLudoBotIfNeeded } from './roomGameEngine.ts';

test('authoritative room ludo, pasoor, connect4, and esm-famil work cleanly', () => {
  // Ludo + bot stepper
  const ludo = createInitialRoomMatch('ludo', ['مهدی']);
  assert.equal(ludo.kind, 'ludo');
  if (ludo.kind === 'ludo') {
    assert.deepEqual(ludo.botSeats, [false, true, true, true]);
    ludo.turn = 1; // bot seat
    const stepped = stepLudoBotIfNeeded(ludo);
    assert.equal(stepped.changed, true);
  }

  // Pasoor sanitization masks opponent hand & initializes 63-point match
  const pasoor = createInitialRoomMatch('pasoor', ['مهدی', 'سارا']);
  assert.equal(pasoor.kind, 'pasoor');
  if (pasoor.kind === 'pasoor') {
    assert.equal(pasoor.state.targetScore, 63);
    assert.equal(pasoor.state.handNumber, 1);
  }
  const sanitized = sanitizeRoomMatchForPlayer(pasoor, 'مهدی');
  assert.ok(sanitized && sanitized.kind === 'pasoor');
  if (sanitized && sanitized.kind === 'pasoor') {
    assert.equal(sanitized.state.hands[1][0].id.startsWith('hidden-'), true);
    assert.equal(sanitized.state.hands[0][0].id.startsWith('hidden-'), false);
  }

  // Connect 4 turn enforcement + move
  const c4 = createInitialRoomMatch('connect4', ['مهدی', 'سارا']);
  assert.equal(c4.kind, 'connect4');
  const badC4 = applyRoomGameAction(c4, 'سارا', { type: 'drop', col: 3 });
  assert.ok(badC4.error);
  const okC4 = applyRoomGameAction(c4, 'مهدی', { type: 'drop', col: 3 });
  assert.equal(okC4.error, undefined);
  if (okC4.nextState.kind === 'connect4') {
    assert.equal(okC4.nextState.turn, 2);
  }

  // Esm-Famil dual submission scoring with real dictionary words & gibberish rejection
  const ef = createInitialRoomMatch('esm-famil', ['مهدی', 'سارا']);
  assert.equal(ef.kind, 'esm-famil');
  if (ef.kind === 'esm-famil') {
    const ch = ef.letter;
    const dict = ESM_FAMIL_DICTIONARY[ch];
    const validName = dict.name[0];
    const validFamily = dict.family[0];
    const gibberish = `${ch}خشثض`;
    const s1 = applyRoomGameAction(ef, 'مهدی', {
      type: 'submit',
      entry: { name: validName, family: gibberish, city: '', fruit: '', animal: '', object: '' },
    });
    const s2 = applyRoomGameAction(s1.nextState, 'سارا', {
      type: 'submit',
      entry: { name: validName, family: validFamily, city: '', fruit: '', animal: '', object: '' },
    });
    if (s2.nextState.kind === 'esm-famil') {
      assert.ok(s2.nextState.lastRoundResult);
      assert.equal(s2.nextState.totals['مهدی'], 5); // duplicate name=5, gibberish=0
      assert.equal(s2.nextState.totals['سارا'], 15); // duplicate name=5, valid family=10
    }
  }
});

test('authoritative room uno and battleship enforce sanitization, turns, and bot stepper', () => {
  const uno = createInitialRoomMatch('uno', ['مهدی', 'سارا']);
  assert.equal(uno.kind, 'uno');
  if (uno.kind === 'uno') {
    assert.deepEqual(uno.state.botSeats, [false, false, true, true]);
    const sanUno = sanitizeRoomMatchForPlayer(uno, 'مهدی');
    assert.ok(sanUno && sanUno.kind === 'uno');
    if (sanUno && sanUno.kind === 'uno') {
      assert.equal(sanUno.state.hands[0][0].id.startsWith('hidden-'), false);
      assert.equal(sanUno.state.hands[1][0].id.startsWith('hidden-'), true);
      assert.equal(sanUno.state.deck.length, 0);
    }
    uno.state.turn = 2; // bot seat
    const stepped = stepUnoBotIfNeeded(uno);
    assert.equal(stepped.changed, true);
  }

  const bs = createInitialRoomMatch('battleship', ['مهدی', 'سارا']);
  assert.equal(bs.kind, 'battleship');
  if (bs.kind === 'battleship') {
    const sanBs = sanitizeRoomMatchForPlayer(bs, 'مهدی');
    assert.ok(sanBs && sanBs.kind === 'battleship');
    if (sanBs && sanBs.kind === 'battleship') {
      assert.equal(sanBs.fleets[0].length, 5);
      assert.equal(sanBs.fleets[1].length, 0); // enemy ships masked until sunk
    }
    const r0 = applyRoomGameAction(bs, 'مهدی', { type: 'ready' });
    const r1 = applyRoomGameAction(r0.nextState, 'سارا', { type: 'ready' });
    const [targetR, targetC] = bs.fleets[1][0].cells[0];
    const shot = applyRoomGameAction(r1.nextState, 'مهدی', { type: 'fire', row: targetR, col: targetC });
    assert.equal(shot.error, undefined);
    if (shot.nextState.kind === 'battleship') {
      assert.equal(shot.nextState.shots[0][targetR][targetC], 'hit');
    }
  }
});

test('authoritative room othello and snakes-ladders enforce turns and bot stepping', () => {
  const oth = createInitialRoomMatch('othello', ['مهدی', 'سارا']);
  assert.equal(oth.kind, 'othello');
  if (oth.kind === 'othello') {
    const outOfTurn = applyRoomGameAction(oth, 'سارا', { type: 'move', row: 2, col: 3 });
    assert.ok(outOfTurn.error);
    const okMove = applyRoomGameAction(oth, 'مهدی', { type: 'move', row: 2, col: 3 });
    assert.equal(okMove.error, undefined);
    if (okMove.nextState.kind === 'othello') {
      assert.equal(okMove.nextState.state.turn, 'W');
    }
  }

  const sl = createInitialRoomMatch('snakes-ladders', ['مهدی']);
  assert.equal(sl.kind, 'snakes-ladders');
  if (sl.kind === 'snakes-ladders') {
    assert.equal(sl.state.seats[0].isBot, false);
    assert.equal(sl.state.seats[1].isBot, true);
    const rolled = applyRoomGameAction(sl, 'مهدی', { type: 'roll', forcedDie: 3 });
    assert.equal(rolled.error, undefined);
    if (rolled.nextState.kind === 'snakes-ladders') {
      assert.equal(rolled.nextState.state.seats[0].position, 25); // Ladder 4 -> 25
      assert.equal(rolled.nextState.state.turn, 1);
      const stepped = stepSnakesLaddersBotIfNeeded(rolled.nextState);
      assert.equal(stepped.changed, true);
    }
  }
});

test('authoritative room shelem, domino, and dots-boxes enforce rules and bot stepping', () => {
  const sh = createInitialRoomMatch('shelem', ['مهدی']);
  assert.equal(sh.kind, 'shelem');
  if (sh.kind === 'shelem') {
    assert.equal(sh.botSeats[0], false);
    assert.equal(sh.botSeats[1], true);
    const bidRes = applyRoomGameAction(sh, 'مهدی', { type: 'bid', amount: 105 });
    assert.equal(bidRes.error, undefined);
    const botStep = stepShelemBotIfNeeded(bidRes.nextState);
    assert.equal(botStep.changed, true);
  }

  const dom = createInitialRoomMatch('domino', ['مهدی']);
  assert.equal(dom.kind, 'domino');
  if (dom.kind === 'domino') {
    const firstTile = dom.state.seats[0].hand[0];
    const played = applyRoomGameAction(dom, 'مهدی', {
      type: 'play',
      tileId: firstTile.id,
      side: 'right',
    });
    assert.equal(played.error, undefined);
    const botStep = stepDominoBotIfNeeded(played.nextState);
    assert.equal(botStep.changed, true);
  }

  const db = createInitialRoomMatch('dots-boxes', ['مهدی', 'سارا']);
  assert.equal(db.kind, 'dots-boxes');
  if (db.kind === 'dots-boxes') {
    const badTurn = applyRoomGameAction(db, 'سارا', {
      type: 'line',
      orientation: 'h',
      r: 0,
      c: 0,
    });
    assert.ok(badTurn.error);
    const goodTurn = applyRoomGameAction(db, 'مهدی', {
      type: 'line',
      orientation: 'h',
      r: 0,
      c: 0,
    });
    assert.equal(goodTurn.error, undefined);
    if (goodTurn.nextState.kind === 'dots-boxes') {
      assert.equal(goodTurn.nextState.state.turn, 1);
    }
  }
});

test('authoritative room hokm retains Hakem when Hakem team wins and rotates when Hakem loses', () => {
  const match = createInitialRoomMatch('hokm', ['مهدی', 'سارا', 'آرش', 'کیان']);
  assert.equal(match.kind, 'hokm');
  if (match.kind === 'hokm') {
    // Scenario 1: seat 1 (سارا, team1) is Hakem and wins trick 7 -> must stay Hakem (seat 1)
    match.hakem = 1;
    match.trumpSuit = 'spades';
    match.turn = 3;
    match.ourTricks = 3;
    match.theirTricks = 6;
    match.hands = [
      [{ id: 'hearts-2', suit: 'hearts', rank: 2, label: '2' }],
      [{ id: 'hearts-3', suit: 'hearts', rank: 3, label: '3' }],
      [{ id: 'hearts-4', suit: 'hearts', rank: 4, label: '4' }],
      [{ id: 'spades-14', suit: 'spades', rank: 14, label: 'A' }],
    ];
    match.currentTrick = [
      { player: 0, card: { id: 'hearts-10', suit: 'hearts', rank: 10, label: '10' } },
      { player: 1, card: { id: 'hearts-9', suit: 'hearts', rank: 9, label: '9' } },
      { player: 2, card: { id: 'hearts-8', suit: 'hearts', rank: 8, label: '8' } },
    ];
    const winRes = applyRoomGameAction(match, 'کیان', {
      type: 'playCard',
      cardId: 'spades-14',
    });
    assert.equal(winRes.error, undefined);
    if (winRes.nextState.kind === 'hokm') {
      assert.equal(winRes.nextState.theirSets, 1);
      assert.equal(winRes.nextState.hakem, 1);
      assert.equal(winRes.nextState.turn, 1);
    }

    // Scenario 2: seat 1 (team1) is Hakem and team0 wins trick 7 -> passes clockwise to seat 2
    match.hakem = 1;
    match.trumpSuit = 'spades';
    match.turn = 0;
    match.ourTricks = 6;
    match.theirTricks = 3;
    match.hands = [
      [{ id: 'spades-14', suit: 'spades', rank: 14, label: 'A' }],
      [{ id: 'hearts-3', suit: 'hearts', rank: 3, label: '3' }],
      [{ id: 'hearts-4', suit: 'hearts', rank: 4, label: '4' }],
      [{ id: 'hearts-5', suit: 'hearts', rank: 5, label: '5' }],
    ];
    match.currentTrick = [
      { player: 1, card: { id: 'hearts-9', suit: 'hearts', rank: 9, label: '9' } },
      { player: 2, card: { id: 'hearts-8', suit: 'hearts', rank: 8, label: '8' } },
      { player: 3, card: { id: 'hearts-7', suit: 'hearts', rank: 7, label: '7' } },
    ];
    const loseRes = applyRoomGameAction(match, 'مهدی', {
      type: 'playCard',
      cardId: 'spades-14',
    });
    assert.equal(loseRes.error, undefined);
    if (loseRes.nextState.kind === 'hokm') {
      assert.equal(loseRes.nextState.ourSets, 1);
      assert.equal(loseRes.nextState.hakem, 2);
      assert.equal(loseRes.nextState.turn, 2);
    }
  }
});



