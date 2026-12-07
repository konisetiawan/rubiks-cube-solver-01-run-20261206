# Rubik's Cube Solver — run 20261206

[![make.fun · rubiks-cube-solver-01-run-20261206](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/konisetiawan/rubiks-cube-solver-01-run-20261206/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/konisetiawan/rubiks-cube-solver-01-run-20261206/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)

## Approach

This entry is a from-scratch Kociemba two-phase solver built around coordinate move tables plus pruning tables for the flip/twist and corner/edge coordinates. The search runs in all 24 whole-cube orientations (multi-view) and keeps the shortest solution found, then makes descending maximum-length attempts on the best orientation (and once on the second-best orientation) to find shorter solutions. Every solution is verified by replaying its moves on the cube before it is written; a first-solution fallback guarantees a valid solution file for every instance.

## Determinism

The search is budgeted by node count only, never by the clock. There is no `Date`, no randomness, and no network access, so two runs on the same input set produce byte-identical outputs.

## Run it

```sh
MAKEFUN_INPUT_DIR=<input> MAKEFUN_OUTPUT_DIR=<output> node main.ts
```

Requires Node 22. The solver uses the standard library only and has no dependencies. Each instance is a subdirectory of the input directory containing `cube.txt`; the matching output subdirectory receives `solution.txt` with the move sequence.
