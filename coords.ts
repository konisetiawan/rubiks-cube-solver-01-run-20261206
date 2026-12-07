import { type CubieCube, solvedCube, applyMove, moveFace, movePower } from "./cubie.ts";

function factorial(m: number): number {
  let value = 1;
  for (let i = 1; i <= m; i++) {
    value *= i;
  }
  return value;
}

export function binom(n: number, k: number): number {
  if (k < 0 || k > n) {
    return 0;
  }
  if (k === 0) {
    return 1;
  }

  let value = 1;
  for (let i = 0; i < k; i++) {
    value = (value * (n - i)) / (i + 1);
  }
  return Math.round(value);
}

export function rankPermutation(arr: number[]): number {
  const n = arr.length;
  let rank = 0;

  for (let i = 0; i < n; i++) {
    let smallerAfter = 0;
    for (let j = i + 1; j < n; j++) {
      if (arr[j] < arr[i]) {
        smallerAfter++;
      }
    }
    rank += smallerAfter * factorial(n - 1 - i);
  }

  return rank;
}

export function unrankPermutation(rank: number, n: number): number[] {
  const available = Array.from({ length: n }, (_, i) => i);
  const permutation: number[] = [];

  for (let i = 0; i < n; i++) {
    const block = factorial(n - 1 - i);
    const index = Math.floor(rank / block);
    rank %= block;
    permutation.push(available.splice(index, 1)[0]!);
  }

  return permutation;
}

export function unrankCombination(rank: number, n: number, k: number): number[] {
  const combination: number[] = [];
  let remainder = rank;

  for (let slot = k - 1; slot >= 0; slot--) {
    let x = n - 1;
    while (x > 0 && binom(x, slot + 1) > remainder) {
      x--;
    }

    combination.push(x);
    remainder -= binom(x, slot + 1);
  }

  return combination.reverse();
}

export function twist(c: CubieCube): number {
  let value = 0;
  for (let i = 0; i < 7; i++) {
    value = value * 3 + c.co[i];
  }
  return value;
}

export function flip(c: CubieCube): number {
  let value = 0;
  for (let i = 0; i < 11; i++) {
    value = value * 2 + c.eo[i];
  }
  return value;
}

function isSlicePiece(piece: number): boolean {
  return piece === 8 || piece === 9 || piece === 10 || piece === 11;
}

export function sliceCombo(c: CubieCube): number {
  const positions: number[] = [];

  for (let position = 0; position < 12; position++) {
    if (isSlicePiece(c.ep[position])) {
      positions.push(position);
    }
  }

  const [c0, c1, c2, c3] = positions as [number, number, number, number];
  const rank = binom(c0, 1) + binom(c1, 2) + binom(c2, 3) + binom(c3, 4);
  return 494 - rank;
}

export function slicePerm(c: CubieCube): number {
  const order: number[] = [];

  for (let position = 0; position < 12; position++) {
    const piece = c.ep[position];
    if (isSlicePiece(piece)) {
      order.push(piece - 8);
    }
  }

  return rankPermutation(order);
}

export function sliceCoord(c: CubieCube): number {
  return sliceCombo(c) * 24 + slicePerm(c);
}

export function cornerPerm(c: CubieCube): number {
  return rankPermutation(c.cp);
}

export function udEdgePerm(c: CubieCube): number {
  const edges: number[] = [];

  for (let position = 0; position < 12; position++) {
    const piece = c.ep[position];
    if (!isSlicePiece(piece)) {
      edges.push(piece);
    }
  }

  return rankPermutation(edges);
}

export function parity(c: CubieCube): number {
  let inversions = 0;
  for (let i = 0; i < c.cp.length; i++) {
    for (let j = i + 1; j < c.cp.length; j++) {
      if (c.cp[i] > c.cp[j]) {
        inversions++;
      }
    }
  }
  return inversions % 2;
}

export const PHASE2_MOVES: number[] = [0, 1, 2, 9, 10, 11, 4, 7, 13, 16];

export function phase2Index(m: number): number {
  return PHASE2_MOVES.indexOf(m);
}
