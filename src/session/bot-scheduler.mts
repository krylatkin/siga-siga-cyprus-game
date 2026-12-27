export function createBotScheduler(canPlay: () => boolean, play: () => void, delay = () => 650) {
  let pending: { handle: ReturnType<typeof setTimeout> } | null = null;

  function cancel() {
    const timer = pending;
    pending = null;
    if (timer) clearTimeout(timer.handle);
  }

  function sync() {
    if (!canPlay()) {
      cancel();
      return;
    }
    if (pending) return;

    const timer = {
      handle: setTimeout(() => {
        if (pending !== timer) return;
        pending = null;
        if (canPlay()) play();
      }, delay()),
    };
    pending = timer;
  }

  return { cancel, sync };
}
