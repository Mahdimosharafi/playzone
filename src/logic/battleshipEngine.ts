export const BATTLESHIP_SIZE = 8;

export interface BattleshipSpec {
  id: string;
  name: string;
  length: number;
}

export const BATTLESHIP_FLEET_SPECS: BattleshipSpec[] = [
  { id: 'carrier', name: 'ناو هواپیمابر', length: 4 },
  { id: 'cruiser', name: 'رزم‌ناو', length: 3 },
  { id: 'submarine', name: 'زیردریایی', length: 3 },
  { id: 'destroyer', name: 'ناوشکن', length: 2 },
  { id: 'patrol', name: 'قایق گشتی', length: 2 },
];

export interface PlacedShip {
  id: string;
  name: string;
  length: number;
  cells: Array<[number, number]>;
}

export type BattleshipShotCell = 'unknown' | 'miss' | 'hit' | 'sunk';

export function createEmptyShotGrid(): BattleshipShotCell[][] {
  return Array.from({ length: BATTLESHIP_SIZE }, () =>
    Array.from({ length: BATTLESHIP_SIZE }, () => 'unknown' as BattleshipShotCell)
  );
}

export function canPlaceBattleship(
  existingShips: PlacedShip[],
  row: number,
  col: number,
  length: number,
  horizontal: boolean
): boolean {
  const occupied = new Set<string>();
  for (const ship of existingShips) {
    for (const [r, c] of ship.cells) {
      occupied.add(`${r},${c}`);
    }
  }

  for (let i = 0; i < length; i++) {
    const r = horizontal ? row : row + i;
    const c = horizontal ? col + i : col;
    if (r < 0 || r >= BATTLESHIP_SIZE || c < 0 || c >= BATTLESHIP_SIZE) return false;
    if (occupied.has(`${r},${c}`)) return false;
  }
  return true;
}

export function buildPlacedShip(
  spec: BattleshipSpec,
  row: number,
  col: number,
  horizontal: boolean
): PlacedShip {
  const cells: Array<[number, number]> = [];
  for (let i = 0; i < spec.length; i++) {
    cells.push([horizontal ? row : row + i, horizontal ? col + i : col]);
  }
  return { id: spec.id, name: spec.name, length: spec.length, cells };
}

export function generateRandomBattleshipFleet(rng: () => number = Math.random): PlacedShip[] {
  const ships: PlacedShip[] = [];
  for (const spec of BATTLESHIP_FLEET_SPECS) {
    let placed = false;
    for (let attempt = 0; attempt < 250; attempt++) {
      const horizontal = rng() < 0.5;
      const maxR = horizontal ? BATTLESHIP_SIZE : BATTLESHIP_SIZE - spec.length + 1;
      const maxC = horizontal ? BATTLESHIP_SIZE - spec.length + 1 : BATTLESHIP_SIZE;
      const r = Math.floor(rng() * maxR);
      const c = Math.floor(rng() * maxC);
      if (canPlaceBattleship(ships, r, c, spec.length, horizontal)) {
        ships.push(buildPlacedShip(spec, r, c, horizontal));
        placed = true;
        break;
      }
    }
    if (!placed) {
      // Deterministic scan fallback
      outer: for (let r = 0; r < BATTLESHIP_SIZE; r++) {
        for (let c = 0; c < BATTLESHIP_SIZE; c++) {
          for (const horizontal of [true, false]) {
            if (canPlaceBattleship(ships, r, c, spec.length, horizontal)) {
              ships.push(buildPlacedShip(spec, r, c, horizontal));
              break outer;
            }
          }
        }
      }
    }
  }
  return ships;
}

export function isShipSunk(ship: PlacedShip, shotsGrid: BattleshipShotCell[][]): boolean {
  return ship.cells.every(([r, c]) => shotsGrid[r]?.[c] === 'hit' || shotsGrid[r]?.[c] === 'sunk');
}

export function fireBattleshipShot(
  targetFleet: PlacedShip[],
  shotsGrid: BattleshipShotCell[][],
  row: number,
  col: number
): {
  nextShots: BattleshipShotCell[][];
  outcome: 'miss' | 'hit' | 'sunk' | 'already';
  sunkShip: PlacedShip | null;
  allSunk: boolean;
} {
  if (
    row < 0 ||
    row >= BATTLESHIP_SIZE ||
    col < 0 ||
    col >= BATTLESHIP_SIZE ||
    shotsGrid[row][col] !== 'unknown'
  ) {
    return { nextShots: shotsGrid, outcome: 'already', sunkShip: null, allSunk: false };
  }

  const nextShots = shotsGrid.map((r) => [...r]);
  const hitShip = targetFleet.find((s) => s.cells.some(([sr, sc]) => sr === row && sc === col));
  if (!hitShip) {
    nextShots[row][col] = 'miss';
    return { nextShots, outcome: 'miss', sunkShip: null, allSunk: false };
  }

  nextShots[row][col] = 'hit';
  const sunk = isShipSunk(hitShip, nextShots);
  if (sunk) {
    for (const [sr, sc] of hitShip.cells) {
      nextShots[sr][sc] = 'sunk';
    }
  }

  const allSunk = targetFleet.every((s) => isShipSunk(s, nextShots));
  return {
    nextShots,
    outcome: sunk ? 'sunk' : 'hit',
    sunkShip: sunk ? hitShip : null,
    allSunk,
  };
}

export function chooseSmartBattleshipShot(
  shotsGrid: BattleshipShotCell[][],
  rng: () => number = Math.random
): [number, number] {
  const activeHits: Array<[number, number]> = [];
  const unknowns: Array<[number, number]> = [];

  for (let r = 0; r < BATTLESHIP_SIZE; r++) {
    for (let c = 0; c < BATTLESHIP_SIZE; c++) {
      if (shotsGrid[r][c] === 'hit') activeHits.push([r, c]);
      if (shotsGrid[r][c] === 'unknown') unknowns.push([r, c]);
    }
  }

  if (unknowns.length === 0) return [0, 0];

  // 1. Target mode: if two or more unsunk hits align horizontally/vertically, continue along that axis
  if (activeHits.length >= 2) {
    const hitSet = new Set(activeHits.map(([r, c]) => `${r},${c}`));
    const lineCandidates: Array<[number, number]> = [];
    for (const [r, c] of activeHits) {
      const horizAligned = hitSet.has(`${r},${c - 1}`) || hitSet.has(`${r},${c + 1}`);
      const vertAligned = hitSet.has(`${r - 1},${c}`) || hitSet.has(`${r + 1},${c}`);
      if (horizAligned) {
        if (c - 1 >= 0 && shotsGrid[r][c - 1] === 'unknown') lineCandidates.push([r, c - 1]);
        if (c + 1 < BATTLESHIP_SIZE && shotsGrid[r][c + 1] === 'unknown') lineCandidates.push([r, c + 1]);
      }
      if (vertAligned) {
        if (r - 1 >= 0 && shotsGrid[r - 1][c] === 'unknown') lineCandidates.push([r - 1, c]);
        if (r + 1 < BATTLESHIP_SIZE && shotsGrid[r + 1][c] === 'unknown') lineCandidates.push([r + 1, c]);
      }
    }
    if (lineCandidates.length > 0) {
      return lineCandidates[Math.floor(rng() * lineCandidates.length)];
    }
  }

  // 2. Target adjacent cells around any unsunk hit
  if (activeHits.length > 0) {
    const adjCandidates: Array<[number, number]> = [];
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (const [r, c] of activeHits) {
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (
          nr >= 0 &&
          nr < BATTLESHIP_SIZE &&
          nc >= 0 &&
          nc < BATTLESHIP_SIZE &&
          shotsGrid[nr][nc] === 'unknown'
        ) {
          adjCandidates.push([nr, nc]);
        }
      }
    }
    if (adjCandidates.length > 0) {
      return adjCandidates[Math.floor(rng() * adjCandidates.length)];
    }
  }

  // 3. Hunt mode: checkerboard parity cells cover every >=2-length ship efficiently
  const parity = unknowns.filter(([r, c]) => (r + c) % 2 === 0);
  const pool = parity.length > 0 ? parity : unknowns;
  return pool[Math.floor(rng() * pool.length)];
}
