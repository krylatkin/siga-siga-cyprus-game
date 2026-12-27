import type { AnimationRun } from './timing.mts';

// Intermediate faces are decoration. Only the engine draws the final dice.
const frames = [[6, 2], [2, 5], [4, 1], [1, 6], [3, 4]] as const;

export async function animateDice(run: AnimationRun, paint: (dice: readonly [number, number]) => void) {
  for (const faces of frames) {
    if (run.skipped()) return;
    paint(faces);
    await run.wait(75);
  }
}
