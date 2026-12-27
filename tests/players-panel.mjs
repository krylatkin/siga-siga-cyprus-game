import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadAdapter } from './helpers/browser.cjs';

const game = await loadAdapter();
const { engine, fresh, get, render } = game;
const panel = get('#playersPanel');
const rows = () => [...panel.querySelectorAll('#players .player')];

assert.equal(get('#players .muted').textContent, 'Добавьте 2–6 игроков.');
assert.equal(get('#playersCount').textContent, '');
assert.equal(rows().length, 0);

const specialName = `Анна <img src=x> & "друг"`;
const players = [
  { name: specialName, token: 5, bot: false },
  { name: 'Борис', token: 4, bot: true },
  { name: 'Вера', token: 3, bot: false },
  { name: 'Глеб', token: 2, bot: false },
  { name: 'Дина', token: 1, bot: false },
  { name: 'Егор', token: 0, bot: false },
];

for (let count = 2; count <= players.length; count++) {
  fresh(players.slice(0, count));
  assert.equal(get('#playersCount').textContent, `${count} из ${count}`);
  assert.equal(rows().length, count);
  assert.equal(get('#players .player.on'), rows()[0]);
}

const [anna, boris, vera] = rows();
assert.equal(get('#playersPanel'), panel);
assert.equal(anna.querySelector('strong').textContent, specialName);
assert.equal(anna.querySelector('img'), null);
assert.equal(anna.querySelector('.bot-tag'), null);
assert.equal(boris.querySelector('.bot-tag').textContent, 'КОМП');

const expectedTokens = [
  ['Оливка', '100% 100%', 'rgb(101, 125, 51)'],
  ['Фламинго', '50% 100%', 'rgb(211, 87, 121)'],
  ['Фреддо', '0% 100%', 'rgb(57, 116, 170)'],
  ['Халлуми', '100% 0%', 'rgb(167, 122, 23)'],
  ['Ослик', '50% 0%', 'rgb(181, 83, 48)'],
  ['Кот', '0% 0%', 'rgb(40, 138, 145)'],
];
for (const [index, row] of rows().entries()) {
  const token = row.querySelector('.token');
  const [title, position, color] = expectedTokens[index];
  assert.equal(token.dataset.token, String(players[index].token));
  assert.equal(token.title, title);
  assert.equal(token.style.backgroundPosition, position);
  assert.equal(token.style.borderColor, color);
}

engine.state.assets[4].owner = 0;
engine.state.assets[4].mortgage = true;
engine.state.assets[5].owner = 0;
Object.assign(engine.state.players[1], { jail: true, free: 2 });
Object.assign(engine.state.players[2], { jail: true, dead: true, cash: 0 });
render();

assert.equal(get('#playersCount').textContent, '5 из 6');
assert.equal(anna.querySelector('small').textContent, '2 объекта');
assert.equal(boris.querySelector('small').textContent, 'Миграция · 🎫');
assert.equal(vera.querySelector('small').textContent, 'Банкрот');
assert.ok(vera.classList.contains('dead'));
assert.equal(vera.querySelector('.money').textContent, '€0');

const save = readFileSync(new URL('./fixtures/v1/card.json', import.meta.url), 'utf8');
const storage = new Map([['siga-siga-game-v1', save]]);
const restored = await loadAdapter({ storage });
assert.equal(restored.get('#players .on strong').textContent, 'Анна');
assert.equal(restored.get('#players .on .money').textContent, '€1\u00a0600');
restored.get('#card').click();
assert.equal(restored.get('#players .on .money').textContent, '€1\u00a0650');
restored.get('#next').click();
assert.equal(restored.get('#players .on strong').textContent, 'Борис');

const reloaded = await loadAdapter({ storage });
assert.equal(reloaded.get('#playersCount').textContent, '2 из 2');
assert.equal(reloaded.get('#players .player:first-child .money').textContent, '€1\u00a0650');
assert.equal(reloaded.get('#players .on strong').textContent, 'Борис');

console.log('PASS: React players panel preserves the Classic roster and updates through actions and reload.');

const test = await loadAdapter();
test.fresh(players.slice(0, 3));
const state = test.engine.state;
const row = i => test.get('[data-player-id="' + i + '"]');
assert.equal(row(2).querySelector('.rank').dataset.rank, '1');
state.assets[1].owner = state.assets[2].owner = 1;
state.assets[1].level = 5;
state.assets[2].level = 4;
state.assets[4].owner = 0;
state.assets[4].mortgage = true;
state.queue.push({ from: 0, to: null, amount: 25 });
test.render();
assert.equal(row(1).querySelector('.rank').dataset.rank, '1');
assert.equal(row(0).querySelector('.rank').dataset.rank, '2');
assert.equal(row(2).querySelector('.rank').dataset.rank, '3');
assert.match(row(1).querySelector('.holdings').textContent, /2\s190.*⌂ 4 · ★ 1/);
assert.match(row(0).querySelector('.holdings').textContent, /1\s620/);
assert.match(row(1).querySelector('.portfolio-sets span').title, /2\/2/);
