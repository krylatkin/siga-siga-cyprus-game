import type { EngineEffect, MotionEvent } from '../engine/events.mts';

type Animation = { skipped(): boolean; skip(): void; dispose(): void };
type Presentation = {
  setBusy(value: boolean): void;
  sound(kind: string): void;
  start(): Animation;
  roll(animation: Animation): Promise<void>;
  afterRoll?(animation: Animation): Promise<void> | void;
  paint(): void;
  move(animation: Animation, motion: MotionEvent): Promise<void> | void;
  failed(error: unknown): void;
  finish(): void;
};

export function createActionRunner(view: Presentation) {
  let running = false;
  let pending: EngineEffect[] | null = null;

  function onEvent(event: EngineEffect) {
    if (pending) pending.push(event);
    else if (event.type === 'sound') view.sound(event.kind);
  }

  async function perform(action: () => void, isRoll = false) {
    if (running) return;
    running = true;
    const effects: EngineEffect[] = [];
    let animation: Animation | undefined;
    try {
      view.setBusy(true);
      try {
        view.sound(isRoll ? 'dice' : 'click');
        animation = view.start();
        if (isRoll && !animation.skipped()) await view.roll(animation);
        else view.paint();
      } catch (error) {
        console.error('Could not present the action:', error);
        animation?.skip();
      }

      // Collect only synchronous engine events. The session saves before any motion.
      pending = effects;
      try {
        action();
      } catch (error) {
        view.failed(error);
        return;
      } finally {
        pending = null;
      }

      try {
        if (isRoll && animation && !animation.skipped()) {
          const playback = view.afterRoll?.(animation);
          if (playback) await playback;
        }
        for (const effect of effects) if (effect.type === 'sound') view.sound(effect.kind);
        view.paint();
        if (animation && !animation.skipped()) {
          for (const effect of effects) {
            if (effect.type === 'motion' && effect.from !== effect.to) await view.move(animation, effect);
          }
        }
      } catch (error) {
        console.error('Could not present the result:', error);
      }
    } finally {
      try {
        animation?.dispose();
      } finally {
        running = false;
        view.setBusy(false);
        view.finish();
      }
    }
  }

  return { perform, onEvent };
}
