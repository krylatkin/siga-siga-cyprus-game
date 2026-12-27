import { executeCommand, type Command } from '../engine/commands.mts';
import { createBotScheduler } from './bot-scheduler.mts';
import { createGameStorage } from './storage.mts';

type Options = {
  getStorage: Parameters<typeof createGameStorage>[0];
  engine: Parameters<typeof executeCommand>[0];
  isTest: () => boolean;
  canPlayBot: () => boolean;
  playBot: () => void;
  render: () => void;
};

export function createLocalSession({ getStorage, engine, isTest, canPlayBot, playBot, render }: Options) {
  const storage = createGameStorage(getStorage);
  const bot = createBotScheduler(() => !isTest() && canPlayBot(), playBot);
  let saveStatus: 'empty' | 'saved' | 'failed' = 'empty';

  function restore(restoreSnapshot: (snapshot: unknown, theme: string) => boolean) {
    const saved = storage.load();
    if (saved && restoreSnapshot(saved.snapshot, saved.theme) && saved.snapshot !== null) saveStatus = 'saved';
  }

  function save() {
    const snapshot = engine.state;
    if (snapshot && !isTest()) saveStatus = storage.save(snapshot) ? 'saved' : 'failed';
  }

  function refresh() {
    bot.sync();
    render();
  }

  function dispatch(command: Command) {
    const result = executeCommand(engine, command, isTest());
    if (result.ok) {
      if (command.type === 'new') bot.cancel();
      save();
    }
    return result;
  }

  return {
    restore, save, refresh, dispatch, cancelBot: bot.cancel, syncBot: bot.sync,
    get saveStatus() { return isTest() ? 'test' : saveStatus; },
  };
}
