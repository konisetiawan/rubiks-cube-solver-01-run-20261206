import type { CubieCube } from './cubie.ts';
import { parseFacelets } from './cubie-parse.ts';
import { faceletsOf } from './cubie-facelets.ts';

const FACES = 'URFDLB';
const STICKERS_PER_FACE = 9;
const STICKER_COUNT = 54;

type Vec3 = readonly [number, number, number];
type Sticker = { pos: Vec3; normal: Vec3 };
type VecMap = (v: Vec3) => Vec3;

const stickerGeometry = (face: number, row: number, col: number): Sticker => {
  switch (face) {
    case 0: return { pos: [col - 1, 1, row - 1], normal: [0, 1, 0] };
    case 1: return { pos: [1, 1 - row, 1 - col], normal: [1, 0, 0] };
    case 2: return { pos: [col - 1, 1 - row, 1], normal: [0, 0, 1] };
    case 3: return { pos: [col - 1, -1, 1 - row], normal: [0, -1, 0] };
    case 4: return { pos: [-1, 1 - row, col - 1], normal: [-1, 0, 0] };
    default: return { pos: [1 - col, 1 - row, -1], normal: [0, 0, -1] };
  }
};

const stickers: Sticker[] = [];
const stickerIndex = new Map<string, number>();
const keyOf = (pos: Vec3, normal: Vec3): string =>
  `${pos[0]},${pos[1]},${pos[2]},${normal[0]},${normal[1]},${normal[2]}`;

for (let face = 0; face < 6; face++) {
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const index = STICKERS_PER_FACE * face + 3 * row + col;
      const sticker = stickerGeometry(face, row, col);
      stickers[index] = sticker;
      stickerIndex.set(keyOf(sticker.pos, sticker.normal), index);
    }
  }
}

const SPIN_Y: VecMap = ([x, y, z]) => [z, y, -x];
const SPIN_Z: VecMap = ([x, y, z]) => [-y, x, z];

const makeGenerator = (spin: VecMap): number[] => {
  const permutation = new Array<number>(STICKER_COUNT);
  for (let i = 0; i < STICKER_COUNT; i++) {
    const { pos, normal } = stickers[i];
    const moved = stickerIndex.get(keyOf(spin(pos), spin(normal)));
    if (moved === undefined) throw new Error('Invalid cube rotation');
    permutation[i] = moved;
  }
  return permutation;
};

const GENERATORS = [makeGenerator(SPIN_Y), makeGenerator(SPIN_Z)];

const buildRotations = (): number[][] => {
  const rotations: number[][] = [];
  const seen = new Set<string>();
  const fingerprint = (perm: number[]): string => perm.join(',');
  const identity = Array.from({ length: STICKER_COUNT }, (_, i) => i);
  rotations.push(identity);
  seen.add(fingerprint(identity));

  for (let head = 0; head < rotations.length && rotations.length < 24; head++) {
    const current = rotations[head];
    for (const generator of GENERATORS) {
      const next = new Array<number>(STICKER_COUNT);
      for (let i = 0; i < STICKER_COUNT; i++) next[i] = generator[current[i]];
      const key = fingerprint(next);
      if (seen.has(key)) continue;
      seen.add(key);
      rotations.push(next);
      if (rotations.length === 24) break;
    }
  }
  return rotations;
};

const ROTATIONS = buildRotations();
const rotationAt = (rot: number): number[] => ROTATIONS[rot] ?? ROTATIONS[0]!;

export const rotateCube = (cube: CubieCube, rot: number): CubieCube => {
  const perm = rotationAt(rot);
  const source = faceletsOf(cube);
  const moved = new Array<string>(STICKER_COUNT);
  for (let i = 0; i < STICKER_COUNT; i++) moved[perm[i]] = source[i];

  const letterMap: Record<string, string> = {};
  for (let oldFace = 0; oldFace < 6; oldFace++) {
    const oldCenter = STICKERS_PER_FACE * oldFace + 4;
    const destFace = (perm[oldCenter] - 4) / STICKERS_PER_FACE;
    letterMap[FACES.charAt(oldFace)] = FACES.charAt(destFace);
  }

  const relabeled = moved.map((letter) => letterMap[letter] ?? letter);
  return parseFacelets(relabeled.join('')) ?? cube;
};

export const inverseRotation = (rot: number): number => {
  const perm = ROTATIONS[rot];
  if (!perm) return 0;
  for (let candidate = 0; candidate < ROTATIONS.length; candidate++) {
    const possibleInverse = ROTATIONS[candidate]!;
    let isInverse = true;
    for (let i = 0; i < STICKER_COUNT; i++) {
      if (possibleInverse[perm[i]] !== i) {
        isInverse = false;
        break;
      }
    }
    if (isInverse) return candidate;
  }
  return 0;
};

export const mapMoveBack = (move: number, rot: number): number => {
  const face = Math.floor(move / 3);
  const power = move % 3;
  const perm = rotationAt(rot);
  const targetCenter = STICKERS_PER_FACE * face + 4;
  for (let sourceFace = 0; sourceFace < 6; sourceFace++) {
    if (perm[STICKERS_PER_FACE * sourceFace + 4] === targetCenter) {
      return sourceFace * 3 + power;
    }
  }
  return move;
};
