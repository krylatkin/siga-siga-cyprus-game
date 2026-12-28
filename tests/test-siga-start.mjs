import assert from 'node:assert/strict';
import { loadAdapter } from './helpers/browser.cjs';

for (const preference of ['off', 'on']) {
  const storage = new Map([['siga-sound', preference]]);
  const button = (await loadAdapter({ storage })).get('#soundBtn');
  assert.equal(button.getAttribute('aria-pressed'), String(preference === 'on'));
  assert.ok(button.textContent.includes(preference === 'on' ? '🔊' : '🔇'));
  assert.equal(storage.get('siga-sound'), preference);
}

const { engine, get, storage, changeControl } = await loadAdapter();
assert(get('#dialog').open);get('#startGame').click();
assert.equal(engine.state.players.length,2);assert.equal(engine.state.players[0].cash,1600);assert.equal(engine.state.players[1].cash,1600);assert.equal(engine.state.phase,'roll');assert(!get('#dialog').open);assert(JSON.parse(storage.get('siga-siga-game-v1')).players[0].cash===1600);
engine.state.players[0].cash=123;engine.state.assets[1].owner=0;
get('#newBtn').click();assert(get('#dialog').open);assert(get('#dialogBody').innerHTML.includes('заменит текущую'));
await changeControl('#count', '4');get('#startGame').click();
const s=engine.state;assert.equal(s.players.length,4);assert(s.players.every(p=>p.cash===1600&&p.pos===0));assert(s.assets.every(a=>a.owner===null));assert.equal(s.phase,'roll');assert(!get('#dialog').open);assert.equal(JSON.parse(storage.get('siga-siga-game-v1')).players.length,4);
console.log('PASS: new game without previous save and restart from previous save in environment blocking native confirm; 2 and 4 players, €1600 each, assets reset, storage updated.');
get('#newBtn').click();
await changeControl('#rule-cash', 1000);
await changeControl('#rule-salary', 300);
await changeControl('#rule-rounds', 5);
await changeControl('#rule-scoring', 'cash');
get('#rule-auctions').click();
get('#rule-extraRoll').click();
get('#savePreset').click();
get('#startGame').click();
const custom = await loadAdapter({ storage });
assert.equal(custom.engine.P().cash, 1000);
assert.deepEqual(JSON.parse(JSON.stringify(custom.engine.state.rules)), {
  cash: 1000, salary: 300, rounds: 5, scoring: 'cash', auctions: false, extraRoll: false,
});
custom.engine.move(1);
custom.render();
assert.equal(custom.get('#auction').textContent, 'Отказаться');
custom.get('#auction').click();
assert.equal(custom.engine.state.phase, 'end');
custom.get('#newBtn').click();
custom.get('.rule-presets button:nth-child(2)').click();
await new Promise(setImmediate);
assert.equal(custom.get('#rule-salary').value, '300');
