import type { GameState } from '../engine/state.mts';
import { executeCommand, type Command } from '../engine/commands.mts';
import { createBotScheduler } from './bot-scheduler.mts';
import { createGameStorage } from './storage.mts';

type Options = {
  getStorage: Parameters<typeof createGameStorage>[0];
  engine: Parameters<typeof executeCommand>[0] & {
    skin: string;
    restore(snapshot: unknown, theme: string): boolean;
  };
  canPlayBot: () => boolean;
  botDelay?: () => number;
  playBot: () => void;
  render: () => void;
};

export function createLocalSession({ getStorage, engine, canPlayBot, playBot, botDelay, render }: Options) {
  const storage = createGameStorage(getStorage);
  const bot = createBotScheduler(() => !isTest() && canPlayBot(), playBot, botDelay);
  let saveStatus: 'empty' | 'saved' | 'failed' = 'empty';

  let original: { state: GameState; skin: string } | null = null;
  const isTest = () => original !== null;

  function enterTest() {
    if (original || !engine.state) return false;
    const { state, skin } = engine;
    if (!engine.restore(JSON.parse(JSON.stringify(state)), skin)) return false;
    original = { state, skin };
    bot.cancel();
    return true;
  }

  function exitTest() {
    if (!original || !engine.restore(original.state, original.skin)) return false;
    original = null;
    return true;
  }

  function restore() {
    if (isTest()) return;
    const saved = storage.load();
    if (saved && engine.restore(saved.snapshot, saved.theme) && saved.snapshot !== null) saveStatus = 'saved';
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
    enterTest, exitTest, isTest, restore, save, refresh, dispatch, cancelBot: bot.cancel, syncBot: bot.sync,
    get saveStatus() { return isTest() ? 'test' : saveStatus; },
  };
}
