import { createGameEngine } from './engine.mjs';
import { createLocalSession } from './session/local-session.mts';

// The deferred Classic adapter consumes these factories as globals.
globalThis.createGameEngine = createGameEngine;
globalThis.createLocalSession = createLocalSession;
