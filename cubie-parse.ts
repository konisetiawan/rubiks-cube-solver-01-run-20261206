import type { CubieCube } from './cubie.ts';

const CORNER_FACELETS = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
] as const;

const EDGE_FACELETS = [
  [5, 10], [7, 19], [3, 37], [1, 46], [32, 16], [28, 25],
  [30, 43], [34, 52], [23, 12], [21, 41], [50, 39], [48, 14],
] as const;

const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];
const FACE_LETTERS = 'URFDLB';

const parity = (perm: readonly number[]): number => {
  let inversions = 0;
  for (let i = 0; i < perm.length; i++) {
    for (let j = i + 1; j < perm.length; j++) {
      if (perm[i] > perm[j]) inversions++;
    }
  }
  return inversions % 2;
};

export function parseFacelets(s: string): CubieCube | null {
  if (s.length !== 54 || !new RegExp(`^[${FACE_LETTERS}]+$`).test(s)) return null;
  for (let face = 0; face < 6; face++) {
    if (s[9 * face + 4] !== FACE_LETTERS[face]) return null;
  }

  const cp: number[] = [];
  const co: number[] = [];
  const cornerTaken: boolean[] = new Array<boolean>(8).fill(false);
  for (let i = 0; i < 8; i++) {
    const [a, b, c] = CORNER_FACELETS[i];
    const stickers = [s[a], s[b], s[c]];
    const ori = stickers.findIndex((ch) => ch === 'U' || ch === 'D');
    if (ori < 0) return null;
    const triple = stickers[ori] + stickers[(ori + 1) % 3] + stickers[(ori + 2) % 3];
    const piece = CORNER_COLOR.indexOf(triple);
    if (piece < 0 || cornerTaken[piece]) return null;
    cornerTaken[piece] = true;
    cp[i] = piece;
    co[i] = ori;
  }

  const ep: number[] = [];
  const eo: number[] = [];
  const edgeTaken: boolean[] = new Array<boolean>(12).fill(false);
  for (let i = 0; i < 12; i++) {
    const [a, b] = EDGE_FACELETS[i];
    let piece = EDGE_COLOR.indexOf(s[a] + s[b]);
    eo[i] = piece < 0 ? 1 : 0;
    if (piece < 0) piece = EDGE_COLOR.indexOf(s[b] + s[a]);
    if (piece < 0 || edgeTaken[piece]) return null;
    edgeTaken[piece] = true;
    ep[i] = piece;
  }

  if (co.reduce((sum, o) => sum + o, 0) % 3 !== 0) return null;
  if (eo.reduce((sum, o) => sum + o, 0) % 2 !== 0) return null;
  if (parity(cp) !== parity(ep)) return null;
  return { cp, co, ep, eo };
}
