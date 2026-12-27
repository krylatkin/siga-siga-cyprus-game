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
