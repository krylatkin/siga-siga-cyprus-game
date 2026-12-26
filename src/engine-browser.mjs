import { createGameEngine } from './engine.mjs';

// The deferred Classic adapter still consumes the factory as a global.
globalThis.createGameEngine = createGameEngine;
