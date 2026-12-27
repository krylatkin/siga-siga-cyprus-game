import { createGameEngine } from './engine.mjs';
import { createLocalSession } from './session/local-session.mts';
import { mountEventLog } from './ui/mountEventLog.tsx';

// The deferred Classic adapter consumes these factories as globals.
globalThis.createGameEngine = createGameEngine;
globalThis.createLocalSession = createLocalSession;
globalThis.mountEventLog = mountEventLog;
