import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadAdapter } from './helpers/browser.cjs';

const key = 'siga-siga-game-v1';
const storage = new Map();
const { get, changeControl } = await loadAdapter({ storage, menu: true });
assert.ok(get('#menuNew'));
assert.equal(get('#resumeGame'), null);
get('#menuSettings').click();
for (const section of ['graphics', 'motionTab', 'soundTab']) {
  get('[aria-controls="group-' + section + '"]').click();
  await new Promise(setImmediate);
  assert.equal(get('#group-' + section).hidden, false);
}
await changeControl('#pref-volume', 35);
get('#pref-ambient').click();
get('#applyControls').click();
assert.equal(storage.has(key), false);
assert.equal(JSON.parse(storage.get('siga-controls')).volume, 35);
assert.equal(JSON.parse(storage.get('siga-controls')).ambient, false);
get('#menuRules').click();
get('#closeDialog').click();
get('#menuNew').click();
get('#startGame').click();
assert.equal(get('#dialog').open, false);
get('#menuBtn').click();
assert.ok(get('#resumeGame'));
get('#resumeGame').click();
assert.equal(get('#dialog').open, false);

const auction = JSON.parse(readFileSync('tests/fixtures/v1/auction.json', 'utf8'));
auction.players[1].bot = true;
storage.set(key, JSON.stringify(auction));
const game = await loadAdapter({ storage, menu: true });
assert.equal(game.timers.size, 0);
game.get('#menuSettings').click();
assert.equal(game.get('#pref-volume').value, '35');
game.get('#applyControls').click();
game.get('#menuNew').click();
game.get('#closeDialog').click();
assert.equal(game.timers.size, 0);
assert.equal(storage.get(key), JSON.stringify(auction));
game.get('#resumeGame').click();
assert.equal(game.timers.size, 1);
console.log('PASS: main menu, settings, back navigation, saved game and bot pause.');
