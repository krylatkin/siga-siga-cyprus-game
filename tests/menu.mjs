import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadAdapter } from './helpers/browser.cjs';

const key = 'siga-siga-game-v1';
const storage = new Map();
const { get, changeControl } = await loadAdapter({ storage, menu: true });
function backdrop(dialog, from = 10, to = 10) {
  const { PointerEvent } = dialog.ownerDocument.defaultView;
  dialog.getBoundingClientRect = () => ({ left: 50, top: 50, right: 250, bottom: 250 });
  for (const [type, x] of [['pointerdown', from], ['click', to]]) {
    dialog.dispatchEvent(new PointerEvent(type, { isPrimary: true, clientX: x, clientY: 100 }));
  }
}
backdrop(get('#dialog'));
assert.ok(get('#menuNew'));
assert.equal(get('#resumeGame'), null);
get('#menuSettings').click();
for (const section of ['graphics', 'motionTab', 'soundTab']) {
  get('[aria-controls="group-' + section + '"]').click();
  await new Promise(setImmediate);
  assert.equal(get('#group-' + section).hidden, false);
}
assert.equal(get('body').dataset.weather, 'clearSky');
await changeControl('#pref-weather', 'shower');
assert.equal(get('body').dataset.weather, 'shower');
await changeControl("#pref-daylight", "sunset");
await changeControl("#pref-quality", "eco");
await changeControl("#pref-diceColor", "lagoon");
await changeControl('#pref-volume', 35);
get('#pref-ambient').click();
get('#applyControls').click();
assert.equal(storage.has(key), false);
assert.equal(JSON.parse(storage.get('siga-controls')).volume, 35);
assert.equal(JSON.parse(storage.get('siga-controls')).ambient, false);
assert.equal(JSON.parse(storage.get("siga-controls")).daylight, "sunset");
assert.equal(JSON.parse(storage.get("siga-controls")).quality, "eco");
assert.equal(get("#board").dataset.time, "sunset");
assert.equal(get("body").dataset.diceColor, "lagoon");
get('#menuRules').click();
backdrop(get('#dialog'), 100, 100);
backdrop(get('#dialog'), 100, 10);
assert.ok(get('#closeDialog'));
backdrop(get('#dialog'));
assert.ok(get('#menuNew'));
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
assert.equal(game.get('#pref-weather').value, 'shower');
game.get('#applyControls').click();
game.get('#menuNew').click();
game.get('#closeDialog').click();
assert.equal(game.timers.size, 0);
assert.equal(storage.get(key), JSON.stringify(auction));
backdrop(game.get('#dialog'));
assert.equal(game.get('#dialog').open, false);
assert.equal(game.timers.size, 1);
console.log('PASS: main menu, settings, back navigation, saved game and bot pause.');
