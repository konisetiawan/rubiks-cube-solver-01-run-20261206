import { type CubieCube, applyMove, moveFace } from "./cubie.ts";
import {
  PHASE2_MOVES,
  cornerPerm,
  flip,
  parity,
  sliceCombo,
  slicePerm,
  twist,
  udEdgePerm,
} from "./coords.ts";
import { coordTables } from "./coordtables.ts";
import { distPhase1, distPhase2, pruneTables } from "./prune.ts";

export interface SolveOptions {
  maxLength?: number;
  nodeBudget?: number;
  first?: boolean;
  fallback?: boolean;
}

export interface SolveResult {
  moves: number[] | null;
  nodes: number;
}

const ALL_MOVES = 18;
const PHASE2_COLUMNS = PHASE2_MOVES.length;
const NO_FACE = 6;

function faceOf(move: number): number {
  return (move / 3) | 0;
}

function isPhase2Move(move: number): boolean {
  return PHASE2_MOVES.includes(move);
}

// Faces are numbered U, R, F, D, L, B, so opposite faces differ by three.
// Opposite faces commute; keep only the order where the lower face comes first.
function moveAllowed(move: number, lastFace: number): boolean {
  if (lastFace === NO_FACE) {
    return true;
  }
  const face = faceOf(move);
  if (face === lastFace) {
    return false;
  }
  if (face === (lastFace + 3) % 6 && face < lastFace) {
    return false;
  }
  return true;
}

function quarterTurns(move: number): number {
  const power = move % 3;
  return power === 0 ? 1 : power === 1 ? 2 : 3;
}

function moveFromTurns(face: number, turns: number): number {
  const power = turns === 1 ? 0 : turns === 2 ? 1 : 2;
  return face * 3 + power;
}

export function solveTwoPhase(
  cube: CubieCube,
  options: SolveOptions = {},
): SolveResult {
  const maxLength = options.maxLength ?? 22;
  const useFallback = options.fallback ?? true;

  const tables = coordTables();
  pruneTables();

  const flip0 = flip(cube);
  const twist0 = twist(cube);
  const sliceCombo0 = sliceCombo(cube);

  let budget = options.nodeBudget ?? Infinity;
  let firstSolutionOnly = options.first ?? false;
  let nodes = 0;
  let stop = false;
  let best: number[] | null = null;
  let bestLength = maxLength + 1;
  const path: number[] = new Array<number>(maxLength);

  // Phase 2: only moves that keep the slice edges home, searched over the
  // permutation coordinates plus parity.
  const phase2 = (
    depth: number,
    togo: number,
    udEdge: number,
    corner: number,
    slicePermCoord: number,
    par: number,
    lastFace: number,
  ): boolean => {
    nodes++;
    if (nodes > budget) {
      stop = true;
      return false;
    }
    if (togo === 0) {
      return distPhase2(udEdge, corner, slicePermCoord, par) === 0;
    }
    if (distPhase2(udEdge, corner, slicePermCoord, par) > togo) {
      return false;
    }

    for (let j = 0; j < PHASE2_COLUMNS; j++) {
      const move = PHASE2_MOVES[j];
      if (!moveAllowed(move, lastFace)) {
        continue;
      }
      path[depth] = move;
      const nextUdEdge = tables.udEdgeMove[udEdge * PHASE2_COLUMNS + j];
      const nextCorner = tables.cornerMove[corner * ALL_MOVES + move];
      const nextSlicePerm =
        tables.slicePermMove[slicePermCoord * PHASE2_COLUMNS + j];
      const nextParity = move % 3 === 1 ? par : par ^ 1;
      if (
        phase2(
          depth + 1,
          togo - 1,
          nextUdEdge,
          nextCorner,
          nextSlicePerm,
          nextParity,
          faceOf(move),
        )
      ) {
        return true;
      }
      if (stop) {
        return false;
      }
    }
    return false;
  };

  // Replay the phase-1 path on the original cube, then read the phase-2
  // coordinates from the resulting cube. Those coordinates are only meaningful
  // once the slice edges are home, which is exactly the phase-1 end state.
  const startPhase2 = (d1: number): void => {
    let endCube = cube;
    for (let i = 0; i < d1; i++) {
      endCube = applyMove(endCube, path[i]);
    }
    const corner = cornerPerm(endCube);
    const udEdge = udEdgePerm(endCube);
    const slicePermCoord = slicePerm(endCube);
    const par = parity(endCube);
    const lastFace = d1 === 0 ? NO_FACE : faceOf(path[d1 - 1]);

    for (
      let d2 = distPhase2(udEdge, corner, slicePermCoord, par);
      d1 + d2 < bestLength;
      d2++
    ) {
      if (phase2(d1, d2, udEdge, corner, slicePermCoord, par, lastFace)) {
        best = path.slice(0, d1 + d2);
        bestLength = d1 + d2;
        if (firstSolutionOnly) {
          stop = true;
        }
        return;
      }
      if (stop) {
        return;
      }
    }
  };

  // Phase 1: bring the cube into the phase-2 subgroup using flip, twist and
  // slice combination.
  const phase1 = (
    depth: number,
    togo: number,
    flipCoord: number,
    twistCoord: number,
    sliceCoord: number,
    lastFace: number,
  ): void => {
    nodes++;
    if (nodes > budget) {
      stop = true;
      return;
    }
    if (togo === 0) {
      if (
        distPhase1(flipCoord, twistCoord, sliceCoord) === 0 &&
        (depth === 0 || !isPhase2Move(path[depth - 1]))
      ) {
        startPhase2(depth);
      }
      return;
    }
    if (distPhase1(flipCoord, twistCoord, sliceCoord) > togo) {
      return;
    }

    for (let move = 0; move < ALL_MOVES; move++) {
      if (!moveAllowed(move, lastFace)) {
        continue;
      }
      path[depth] = move;
      phase1(
        depth + 1,
        togo - 1,
        tables.flipMove[flipCoord * ALL_MOVES + move],
        tables.twistMove[twistCoord * ALL_MOVES + move],
        tables.sliceMove[sliceCoord * ALL_MOVES + move],
        faceOf(move),
      );
      if (stop) {
        return;
      }
    }
  };

  const runMainLoop = (): void => {
    for (let d1 = 0; d1 < bestLength && !stop; d1++) {
      phase1(0, d1, flip0, twist0, sliceCombo0, NO_FACE);
    }
  };

  runMainLoop();

  // If the budget cut the search short before any solution, retry without a
  // budget and stop at the first solution instead.
  if (stop && best === null && useFallback) {
    nodes = 0;
    stop = false;
    budget = Infinity;
    firstSolutionOnly = true;
    best = null;
    bestLength = maxLength + 1;
    runMainLoop();
  }

  return { moves: best, nodes };
}

export function simplifyMoves(moves: number[]): number[] {
  const stack: number[] = [];
  for (const move of moves) {
    const face = faceOf(move);
    const turns = quarterTurns(move);
    const top = stack.length > 0 ? stack[stack.length - 1] : -1;
    if (top >= 0 && faceOf(top) === face) {
      const merged = (quarterTurns(top) + turns) % 4;
      stack.pop();
      if (merged !== 0) {
        stack.push(moveFromTurns(face, merged));
      }
    } else {
      stack.push(move);
    }
  }
  return stack;
}
