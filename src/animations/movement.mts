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

  const island = board.dataset.graphics === '2d' || board.dataset.graphics === '2.5d';
  let last: HTMLElement | null = null;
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
      if (island) {
        last?.classList.remove('trail');
        last = board.querySelector<HTMLElement>(`[data-cell="${index}"]`);
        last?.classList.add('trail');
        marker.firstElementChild?.animate?.([
          { transform: 'translateY(0)', easing: 'ease-out' },
          { transform: 'translateY(-45%) scale(1.08)', offset: .45, easing: 'ease-in' },
          { transform: 'translateY(4%) scale(1.08,.91)', offset: .89 },
          { transform: 'translateY(0)' },
        ], { duration: speed * run.scale });
      }
      position(index);
      step();
      await run.wait(speed);
    }
    if (island && !run.skipped()) {
      const ring = document.createElement('div');
      ring.className = 'landing';
      ring.style.left = marker.style.left;
      ring.style.top = marker.style.top;
      ring.style.animationDuration = 450 * run.scale + 'ms';
      ring.addEventListener('animationend', () => ring.remove(), { once: true });
      ring.addEventListener('animationcancel', () => ring.remove(), { once: true });
      board.append(ring);
    }
  } finally {
    last?.classList.remove('trail');
    marker.remove();
    if (stationary) stationary.style.visibility = previousVisibility;
  }
}
