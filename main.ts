import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { applyMove, isSolved, moveName, solvedCube } from "./cubie.ts";
import { parseFacelets } from "./cubie-parse.ts";
import { mapMoveBack, rotateCube } from "./cubie-rot.ts";
import { simplifyMoves, solveTwoPhase } from "./search.ts";

// All budgets are node counts, never time, so they are easy to tune here.
const VIEW_BUDGET = 1_000_000;
const FOCUS_BUDGET = 20_000_000;
const FOCUS_FAST = 10_000_000;

const MAX_LENGTH = 22;
const EARLY_EXIT_LENGTH = 15;
const DESCENT_FLOOR = 16;

function solveOne(faceletString: string): number[] {
  const cube = parseFacelets(faceletString);
  if (cube === null) {
    return [];
  }

  // Replay a candidate on the parsed cube to make sure it really solves it.
  const solves = (moves: number[]): boolean => {
    let state = cube;
    for (const move of moves) {
      state = applyMove(state, move);
    }
    return isSolved(state);
  };

  // Stage A: try every orientation and keep the shortest result.
  let best: number[] | null = null;
  let bestLength = Infinity;
  let bestRot = -1;
  let secondLength = Infinity;
  let secondRot = -1;

  for (let rot = 0; rot < 24; rot += 1) {
    const result = solveTwoPhase(rotateCube(cube, rot), {
      maxLength: MAX_LENGTH,
      nodeBudget: VIEW_BUDGET,
      first: false,
      fallback: false,
    });
    if (result.moves !== null) {
      const candidate = simplifyMoves(
        result.moves.map((move) => mapMoveBack(move, rot)),
      );
      const length = candidate.length;
      if (length < bestLength) {
        secondLength = bestLength;
        secondRot = bestRot;
        best = candidate;
        bestLength = length;
        bestRot = rot;
      } else if (length > bestLength && length < secondLength) {
        secondLength = length;
        secondRot = rot;
      }
    }
    // A 15-move solution is already the best possible score.
    if (bestLength <= EARLY_EXIT_LENGTH) {
      break;
    }
  }

  // Stage B: one descending probe towards a shorter solution.
  const focus = (rot: number): { improved: boolean; nodes: number } => {
    const result = solveTwoPhase(rotateCube(cube, rot), {
      maxLength: bestLength - 1,
      nodeBudget: FOCUS_BUDGET,
      first: false,
      fallback: false,
    });
    if (result.moves === null) {
      return { improved: false, nodes: result.nodes };
    }
    const candidate = simplifyMoves(
      result.moves.map((move) => mapMoveBack(move, rot)),
    );
    if (candidate.length < bestLength) {
      best = candidate;
      bestLength = candidate.length;
      bestRot = rot;
      return { improved: true, nodes: result.nodes };
    }
    return { improved: false, nodes: result.nodes };
  };

  if (bestLength > DESCENT_FLOOR && bestRot >= 0) {
    const first = focus(bestRot);
    if (first.improved) {
      if (first.nodes < FOCUS_FAST) {
        focus(bestRot);
      }
    } else if (secondRot !== -1 && secondRot !== bestRot) {
      focus(secondRot);
    }
  }

  // Verify the winner, falling back to a plain first-solution search.
  let finalMoves = best;
  if (finalMoves !== null && !solves(finalMoves)) {
    finalMoves = null;
  }
  if (finalMoves === null) {
    const fallback = solveTwoPhase(cube, {
      maxLength: MAX_LENGTH,
      nodeBudget: Infinity,
      first: true,
    });
    if (fallback.moves !== null) {
      const candidate = simplifyMoves(fallback.moves);
      finalMoves = solves(candidate) ? candidate : null;
    }
  }

  return finalMoves ?? [];
}

function main(): void {
  const inputDir = process.env.MAKEFUN_INPUT_DIR ?? "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

  let names: string[];
  try {
    names = readdirSync(inputDir);
  } catch {
    return; // A missing or unreadable input directory is not fatal.
  }
  names.sort();

  for (const name of names) {
    const instanceDir = join(inputDir, name);
    try {
      if (!statSync(instanceDir).isDirectory()) {
        continue;
      }
      const cubeFile = join(instanceDir, "cube.txt");
      if (!existsSync(cubeFile)) {
        continue;
      }
      const facelets = readFileSync(cubeFile, "utf8").trim();
      const moves = solveOne(facelets);
      const outDir = join(outputDir, name);
      mkdirSync(outDir, { recursive: true });
      const line = moves.map(moveName).join(" ");
      writeFileSync(join(outDir, "solution.txt"), line + "\n");
    } catch {
      // A broken instance still gets an empty solution file.
      try {
        const outDir = join(outputDir, name);
        mkdirSync(outDir, { recursive: true });
        writeFileSync(join(outDir, "solution.txt"), "\n");
      } catch {
        // Nothing more can be done for this instance.
      }
    }
  }
}

main();
