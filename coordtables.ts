import { type CubieCube, applyMove, solvedCube } from "./cubie.ts";
import {
  PHASE2_MOVES,
  cornerPerm,
  flip,
  sliceCombo,
  slicePerm,
  twist,
  udEdgePerm,
  unrankCombination,
  unrankPermutation,
} from "./coords.ts";

const FULL_MOVES: number[] = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17,
];

// Start from the solved cube and make the orientation state explicit.
const emptyOrientations = (): CubieCube => {
  const cube = solvedCube();
  cube.co.fill(0);
  cube.eo.fill(0);
  return cube;
};

const twistRepresentative = (code: number): CubieCube => {
  const cube = emptyOrientations();
  let rest = code;
  let total = 0;
  for (let corner = 6; corner >= 0; corner--) {
    const digit = rest % 3;
    cube.co[corner] = digit;
    total += digit;
    rest = Math.floor(rest / 3);
  }
  cube.co[7] = (3 - (total % 3)) % 3;
  return cube;
};

const flipRepresentative = (code: number): CubieCube => {
  const cube = emptyOrientations();
  let rest = code;
  let total = 0;
  for (let edge = 10; edge >= 0; edge--) {
    const bit = rest % 2;
    cube.eo[edge] = bit;
    total += bit;
    rest = Math.floor(rest / 2);
  }
  cube.eo[11] = total % 2;
  return cube;
};

const sliceComboRepresentative = (code: number): CubieCube => {
  const cube = emptyOrientations();
  const positions = unrankCombination(494 - code, 12, 4);
  let slicePiece = 0;
  let ordinaryPiece = 0;
  for (let position = 0; position < 12; position++) {
    if (slicePiece < 4 && positions[slicePiece] === position) {
      cube.ep[position] = 8 + slicePiece;
      slicePiece++;
    } else {
      cube.ep[position] = ordinaryPiece;
      ordinaryPiece++;
    }
  }
  return cube;
};

const slicePermRepresentative = (code: number): CubieCube => {
  const cube = emptyOrientations();
  const order = unrankPermutation(code, 4);
  for (let i = 0; i < 4; i++) {
    cube.ep[8 + i] = 8 + order[i];
  }
  return cube;
};

const cornerPermRepresentative = (code: number): CubieCube => {
  const cube = emptyOrientations();
  const order = unrankPermutation(code, 8);
  for (let i = 0; i < 8; i++) {
    cube.cp[i] = order[i];
  }
  return cube;
};

const udEdgePermRepresentative = (code: number): CubieCube => {
  const cube = emptyOrientations();
  const order = unrankPermutation(code, 8);
  for (let i = 0; i < 8; i++) {
    cube.ep[i] = order[i];
  }
  return cube;
};

export function buildCoordTables() {
  const twistMove = new Array<number>(2187 * 18);
  const flipMove = new Array<number>(2048 * 18);
  const sliceMove = new Array<number>(495 * 18);
  const cornerMove = new Array<number>(40320 * 18);
  const udEdgeMove = new Array<number>(40320 * 10);
  const slicePermMove = new Array<number>(24 * 10);

  for (let code = 0; code < 2187; code++) {
    const cube = twistRepresentative(code);
    for (const move of FULL_MOVES) {
      twistMove[code * 18 + move] = twist(applyMove(cube, move));
    }
  }

  for (let code = 0; code < 2048; code++) {
    const cube = flipRepresentative(code);
    for (const move of FULL_MOVES) {
      flipMove[code * 18 + move] = flip(applyMove(cube, move));
    }
  }

  for (let code = 0; code < 495; code++) {
    const cube = sliceComboRepresentative(code);
    for (const move of FULL_MOVES) {
      sliceMove[code * 18 + move] = sliceCombo(applyMove(cube, move));
    }
  }

  for (let code = 0; code < 40320; code++) {
    const cube = cornerPermRepresentative(code);
    for (const move of FULL_MOVES) {
      cornerMove[code * 18 + move] = cornerPerm(applyMove(cube, move));
    }
  }

  for (let code = 0; code < 40320; code++) {
    const cube = udEdgePermRepresentative(code);
    for (let column = 0; column < PHASE2_MOVES.length; column++) {
      const move = PHASE2_MOVES[column];
      udEdgeMove[code * 10 + column] = udEdgePerm(applyMove(cube, move));
    }
  }

  for (let code = 0; code < 24; code++) {
    const cube = slicePermRepresentative(code);
    for (let column = 0; column < PHASE2_MOVES.length; column++) {
      const move = PHASE2_MOVES[column];
      slicePermMove[code * 10 + column] = slicePerm(applyMove(cube, move));
    }
  }

  return {
    twistMove,
    flipMove,
    sliceMove,
    cornerMove,
    udEdgeMove,
    slicePermMove,
  };
}

let cachedTables: ReturnType<typeof buildCoordTables> | undefined;

export function coordTables() {
  if (cachedTables === undefined) {
    cachedTables = buildCoordTables();
  }
  return cachedTables;
}
