export function createAnimationRun(scale = 1) {
  const preference = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const controller = new AbortController();
  const { signal } = controller;
  const skip = () => controller.abort();
  const onPreferenceChange = (event: MediaQueryListEvent) => { if (event.matches) skip(); };
  preference?.addEventListener?.('change', onPreferenceChange);

  const skipped = () => scale === 0 || signal.aborted || !!preference?.matches;

  function wait(milliseconds: number): Promise<void> {
    if (skipped()) return Promise.resolve();
    return new Promise(resolve => {
      const timer = setTimeout(finish, milliseconds * scale);
      function finish() {
        signal.removeEventListener('abort', cancel);
        resolve();
      }
      function cancel() {
        clearTimeout(timer);
        finish();
      }
      signal.addEventListener('abort', cancel, { once: true });
    });
  }

  function dispose() {
    skip();
    preference?.removeEventListener?.('change', onPreferenceChange);
  }

  return { skipped, skip, wait, dispose, scale };
}

export type AnimationRun = ReturnType<typeof createAnimationRun>;
