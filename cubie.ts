// Cubie-level cube state: each position stores the piece occupying it and the
// piece orientation at that position.

export type CubieCube = {
  cp: number[];
  co: number[];
  ep: number[];
  eo: number[];
};

const CORNER_COUNT = 8;
const EDGE_COUNT = 12;

export function solvedCube(): CubieCube {
  return {
    cp: Array.from({ length: CORNER_COUNT }, (_, i) => i),
    co: Array.from({ length: CORNER_COUNT }, () => 0),
    ep: Array.from({ length: EDGE_COUNT }, (_, i) => i),
    eo: Array.from({ length: EDGE_COUNT }, () => 0),
  };
}

const FACE_NAMES = ["U", "R", "F", "D", "L", "B"];
const POWER_SUFFIXES = ["", "2", String.fromCharCode(39)];

export function moveFace(m: number): number {
  return Math.floor(m / 3);
}

export function movePower(m: number): number {
  return m % 3;
}

export function moveName(m: number): string {
  return FACE_NAMES[moveFace(m)] + POWER_SUFFIXES[movePower(m)];
}

type TurnMap = {
  source: number[];
  delta: number[];
};

type Change = readonly [from: number, to: number, delta: number];

function makeTurn(size: number, changes: readonly Change[]): TurnMap {
  const source = Array.from({ length: size }, (_, i) => i);
  const delta = Array.from({ length: size }, () => 0);
  for (const [from, to, rotation] of changes) {
    source[to] = from;
    delta[to] = rotation;
  }
  return { source, delta };
}

const CORNER_TURNS: TurnMap[] = [
  makeTurn(CORNER_COUNT, [[0, 1, 0], [1, 2, 0], [2, 3, 0], [3, 0, 0]]), // U
  makeTurn(CORNER_COUNT, [[0, 3, 1], [3, 7, 2], [7, 4, 1], [4, 0, 2]]), // R
  makeTurn(CORNER_COUNT, [[0, 4, 2], [4, 5, 1], [5, 1, 2], [1, 0, 1]]), // F
  makeTurn(CORNER_COUNT, [[4, 7, 0], [7, 6, 0], [6, 5, 0], [5, 4, 0]]), // D
  makeTurn(CORNER_COUNT, [[1, 5, 2], [5, 6, 1], [6, 2, 2], [2, 1, 1]]), // L
  makeTurn(CORNER_COUNT, [[2, 6, 2], [6, 7, 1], [7, 3, 2], [3, 2, 1]]), // B
];

const EDGE_TURNS: TurnMap[] = [
  makeTurn(EDGE_COUNT, [[0, 1, 0], [1, 2, 0], [2, 3, 0], [3, 0, 0]]), // U
  makeTurn(EDGE_COUNT, [[0, 11, 0], [11, 4, 0], [4, 8, 0], [8, 0, 0]]), // R
  makeTurn(EDGE_COUNT, [[1, 8, 1], [8, 5, 1], [5, 9, 1], [9, 1, 1]]), // F
  makeTurn(EDGE_COUNT, [[4, 7, 0], [7, 6, 0], [6, 5, 0], [5, 4, 0]]), // D
  makeTurn(EDGE_COUNT, [[2, 9, 0], [9, 6, 0], [6, 10, 0], [10, 2, 0]]), // L
  makeTurn(EDGE_COUNT, [[3, 10, 1], [10, 7, 1], [7, 11, 1], [11, 3, 1]]), // B
];

function quarterTurn(c: CubieCube, face: number): CubieCube {
  const corner = CORNER_TURNS[face];
  const edge = EDGE_TURNS[face];
  return {
    cp: corner.source.map((from) => c.cp[from]),
    co: corner.source.map((from, at) => (c.co[from] + corner.delta[at]) % 3),
    ep: edge.source.map((from) => c.ep[from]),
    eo: edge.source.map((from, at) => (c.eo[from] + edge.delta[at]) % 2),
  };
}

export function applyMove(c: CubieCube, m: number): CubieCube {
  const face = moveFace(m);
  const turns = movePower(m) + 1;
  let result = c;
  for (let i = 0; i < turns; i += 1) {
    result = quarterTurn(result, face);
  }
  return result;
}

export function isSolved(c: CubieCube): boolean {
  return (
    c.cp.every((piece, at) => piece === at) &&
    c.co.every((twist) => twist === 0) &&
    c.ep.every((piece, at) => piece === at) &&
    c.eo.every((flip) => flip === 0)
  );
}
