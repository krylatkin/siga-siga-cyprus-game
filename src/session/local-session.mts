import { createBotScheduler } from './bot-scheduler.mts';
import { createGameStorage } from './storage.mts';

type Options = {
  getStorage: Parameters<typeof createGameStorage>[0];
  getState: () => object | null;
  isTest: () => boolean;
  canPlayBot: () => boolean;
  playBot: () => void;
  render: () => void;
};

export function createLocalSession({ getStorage, getState, isTest, canPlayBot, playBot, render }: Options) {
  const storage = createGameStorage(getStorage);
  const bot = createBotScheduler(() => !isTest() && canPlayBot(), playBot);
  let saveStatus: 'empty' | 'saved' | 'failed' = 'empty';

  function restore(restoreSnapshot: (snapshot: unknown, theme: string) => boolean) {
    const saved = storage.load();
    if (saved && restoreSnapshot(saved.snapshot, saved.theme) && saved.snapshot !== null) saveStatus = 'saved';
  }

  function save() {
    const snapshot = getState();
    if (snapshot && !isTest()) saveStatus = storage.save(snapshot) ? 'saved' : 'failed';
  }

  function refresh() {
    bot.sync();
    render();
  }

  function changed() {
    save();
    refresh();
  }

  return {
    restore, save, refresh, changed, cancelBot: bot.cancel, syncBot: bot.sync,
    get saveStatus() { return isTest() ? 'test' : saveStatus; },
  };
}
