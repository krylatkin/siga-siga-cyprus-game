import type { MotionEvent } from '../engine/events.mts';
import { classicCellCount, tileCenter } from '../renderers/classic/geometry.mts';
import { createClassicToken, type ClassicToken } from '../renderers/classic/token.mts';
import type { AnimationRun } from './timing.mts';

type Motion = Pick<MotionEvent, 'from' | 'to' | 'distance'>;

export function movementRoute({ from, to, distance }: Motion): readonly number[] {
  if (distance === null) return [to];
  return Array.from({ length: Math.abs(distance) }, (_, index) => {
    const next = from + Math.sign(distance) * (index + 1);
    return ((next % classicCellCount) + classicCellCount) % classicCellCount;
  });
}

export async function animateClassicMotion(
  run: AnimationRun,
  board: HTMLElement,
  motion: Motion,
  token: ClassicToken,
  follow: (index: number) => void,
  step: () => void,
) {
  if (run.skipped()) return;
  const stationary = board.querySelector<HTMLElement>(`.tile .markers [data-token="${token.index}"]`);
  const previousVisibility = stationary?.style.visibility ?? '';
  const document = board.ownerDocument;
  const marker = document.createElement('div');
  marker.className = 'moving-token';
  marker.append(createClassicToken(document, token, 'big'));

  function position(index: number) {
    const [left, top] = tileCenter(index);
    marker.style.left = `${left}%`;
    marker.style.top = `${top}%`;
    follow(index);
  }

  try {
    if (stationary) stationary.style.visibility = 'hidden';
    position(motion.from);
    board.append(marker);
    await run.wait(24);

    const route = movementRoute(motion);
    const speed = motion.distance === null ? 360 : route.length > 14 ? 65 : 105;
    marker.style.transitionDuration = `${speed * run.scale}ms`;
    for (const index of route) {
      if (run.skipped()) return;
      position(index);
      step();
      await run.wait(speed);
    }
  } finally {
    marker.remove();
    if (stationary) stationary.style.visibility = previousVisibility;
  }
}
