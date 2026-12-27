import { createGameEngine } from './engine.mjs';
import { createLocalSession } from './session/local-session.mts';
import { mountEventLog } from './ui/mountEventLog.tsx';
import { mountPlayersPanel } from './ui/mountPlayersPanel.tsx';
import { mountTurnPanel } from './ui/mountTurnPanel.tsx';
import { mountGameDialogs } from './ui/mountGameDialogs.tsx';
import { playerTokens, tokenAppearance } from './ui/PlayerToken.tsx';

// The deferred Classic adapter consumes these exports as globals.
globalThis.createGameEngine = createGameEngine;
globalThis.createLocalSession = createLocalSession;
globalThis.mountEventLog = mountEventLog;
globalThis.mountPlayersPanel = mountPlayersPanel;
globalThis.mountTurnPanel = mountTurnPanel;
globalThis.mountGameDialogs = mountGameDialogs;
globalThis.playerTokens = playerTokens;
globalThis.tokenAppearance = tokenAppearance;
