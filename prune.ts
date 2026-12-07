import { coordTables } from "./coordtables.ts";
import { PHASE2_MOVES } from "./coords.ts";

const SLICE_COMBOS = 495;
const FLIP_STATES = 2048;
const TWIST_STATES = 2187;
const PERM_STATES = 40320;
const SLICE_PERMS = 24;
const PARITIES = 2;
const ALL_MOVES = 18;
const UNREACHABLE = 99;

export interface PruneTables {
  flipSlice: Int8Array;
  twistSlice: Int8Array;
  cornerPrune: Int8Array;
  edgePrune: Int8Array;
}

let cachedTables: PruneTables | undefined;

// Breadth-first search over a phase-1 coordinate paired with the slice-edge
// combination. Both move tables use 18 columns, one per face turn.
function buildPhase1Table(
  coordStates: number,
  coordMove: ArrayLike<number>,
  sliceMove: ArrayLike<number>,
): Int8Array {
  const size = coordStates * SLICE_COMBOS;
  const distance = new Int8Array(size).fill(-1);
  const queue: number[] = [];
  let head = 0;

  distance[0] = 0;
  queue.push(0);

  while (head < queue.length) {
    const state = queue[head++];
    const nextDistance = distance[state] + 1;
    const coord = (state / SLICE_COMBOS) | 0;
    const slice = state - coord * SLICE_COMBOS;
    const coordBase = coord * ALL_MOVES;
    const sliceBase = slice * ALL_MOVES;

    for (let move = 0; move < ALL_MOVES; move++) {
      const next =
        coordMove[coordBase + move] * SLICE_COMBOS +
        sliceMove[sliceBase + move];
      if (distance[next] === -1) {
        distance[next] = nextDistance;
        queue.push(next);
      }
    }
  }

  return distance;
}

// Breadth-first search restricted to phase-2 moves. The first coordinate's
// table is either indexed by move number (18 columns) or by the position of
// the move inside PHASE2_MOVES (10 columns); the slice permutation table is
// always indexed by that position.
function buildPhase2Table(
  firstMove: ArrayLike<number>,
  firstColumns: number,
  firstIndexedByPosition: boolean,
  slicePermMove: ArrayLike<number>,
): Int8Array {
  const phase2Count = PHASE2_MOVES.length;
  const size = PERM_STATES * SLICE_PERMS * PARITIES;
  const distance = new Int8Array(size).fill(-1);
  const queue: number[] = [];
  let head = 0;

  distance[0] = 0;
  queue.push(0);

  while (head < queue.length) {
    const state = queue[head++];
    const nextDistance = distance[state] + 1;
    const parity = state & 1;
    const rest = state >> 1;
    const slice = rest % SLICE_PERMS;
    const first = (rest - slice) / SLICE_PERMS;
    const firstBase = first * firstColumns;
    const sliceBase = slice * phase2Count;

    for (let position = 0; position < phase2Count; position++) {
      const move = PHASE2_MOVES[position];
      const firstIndex = firstIndexedByPosition ? position : move;
      const nextParity = move % 3 === 1 ? parity : parity ^ 1;
      const next =
        (firstMove[firstBase + firstIndex] * SLICE_PERMS +
          slicePermMove[sliceBase + position]) * PARITIES +
        nextParity;
      if (distance[next] === -1) {
        distance[next] = nextDistance;
        queue.push(next);
      }
    }
  }

  return distance;
}

export function buildPruneTables(): PruneTables {
  if (cachedTables !== undefined) {
    return cachedTables;
  }

  const moves = coordTables();
  cachedTables = {
    flipSlice: buildPhase1Table(FLIP_STATES, moves.flipMove, moves.sliceMove),
    twistSlice: buildPhase1Table(TWIST_STATES, moves.twistMove, moves.sliceMove),
    cornerPrune: buildPhase2Table(
      moves.cornerMove,
      ALL_MOVES,
      false,
      moves.slicePermMove,
    ),
    edgePrune: buildPhase2Table(
      moves.udEdgeMove,
      PHASE2_MOVES.length,
      true,
      moves.slicePermMove,
    ),
  };
  return cachedTables;
}

export function pruneTables(): PruneTables {
  return buildPruneTables();
}

function usableDistance(value: number): number {
  return value === -1 ? UNREACHABLE : value;
}

export function distPhase1(
  flip: number,
  twist: number,
  sliceCombo: number,
): number {
  const tables = pruneTables();
  return Math.max(
    usableDistance(tables.flipSlice[flip * SLICE_COMBOS + sliceCombo]),
    usableDistance(tables.twistSlice[twist * SLICE_COMBOS + sliceCombo]),
  );
}

export function distPhase2(
  udEdgePerm: number,
  cornerPerm: number,
  slicePerm: number,
  parity: number,
): number {
  const tables = pruneTables();
  const edgeIndex = (udEdgePerm * SLICE_PERMS + slicePerm) * PARITIES + parity;
  const cornerIndex =
    (cornerPerm * SLICE_PERMS + slicePerm) * PARITIES + parity;
  return Math.max(
    usableDistance(tables.edgePrune[edgeIndex]),
    usableDistance(tables.cornerPrune[cornerIndex]),
  );
}
