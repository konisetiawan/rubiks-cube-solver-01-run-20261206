import type { CubieCube } from './cubie.ts';

// Sticker indices for each corner slot: URF, UFL, ULB, UBR, DFR, DLF, DBL, DRB.
const CORNER_FACELETS: readonly (readonly number[])[] = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
];

// Sticker indices for each edge slot: UR, UF, UL, UB, DR, DF, DL, DB, FR, FL, BL, BR.
const EDGE_FACELETS: readonly (readonly number[])[] = [
  [5, 10], [7, 19], [3, 37], [1, 46],
  [32, 16], [28, 25], [30, 43], [34, 52],
  [23, 12], [21, 41], [50, 39], [48, 14],
];

const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];
const FACE_LETTERS = 'URFDLB';

// Render a cubie-level cube as the standard 54-sticker facelet string.
export function faceletsOf(c: CubieCube): string {
  const out: string[] = new Array<string>(54).fill('');

  // Face centres are fixed: U, R, F, D, L, B.
  for (let face = 0; face < 6; face++) {
    out[9 * face + 4] = FACE_LETTERS[face];
  }

  // Each corner contributes three stickers, rotated by its twist.
  for (let i = 0; i < 8; i++) {
    const piece = c.cp[i];
    const twist = c.co[i];
    for (let n = 0; n < 3; n++) {
      out[CORNER_FACELETS[i][(n + twist) % 3]] = CORNER_COLOR[piece][n];
    }
  }

  // Each edge contributes two stickers, swapped when flipped.
  for (let i = 0; i < 12; i++) {
    const piece = c.ep[i];
    const flip = c.eo[i];
    for (let n = 0; n < 2; n++) {
      out[EDGE_FACELETS[i][(n + flip) % 2]] = EDGE_COLOR[piece][n];
    }
  }

  return out.join('');
}
