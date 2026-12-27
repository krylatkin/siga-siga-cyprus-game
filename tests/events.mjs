import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGameEngine } from '../src/engine.mjs';
import { eventText } from '../src/i18n/eventText.mts';

const game = createGameEngine({
  themeConfig: {
    classic: {},
    food: { names: ['Кафе'], daily: { 13: ['Халлуми собственного производства'] } },
  },
});
const old = JSON.parse(readFileSync(new URL('./fixtures/v1/legacy.json', import.meta.url), 'utf8'));
const legacy = structuredClone(old.log);
game.restore(old);
game.roll([1, 3]);
assert.deepEqual(game.state.log.slice(3), legacy);
const payment = game.state.log[0];
assert.equal(payment.event.code, 'transfer');
assert.equal(payment.event.params.amount, 15);
assert.equal(payment.event.params.reasonCode, 'rent');
assert.equal(payment.event.params.propertyId, game.P().pos);

game.debugScenario('buy');
game.switchTheme('food');
game.buy();
const purchase = game.state.log[0];
assert.equal(purchase.event.code, 'purchased');
assert.equal(purchase.event.params.amount, 60);
assert.equal(purchase.event.params.propertyId, 1);
assert.equal(purchase.event.themeId, 'food');
game.switchTheme('classic');
const snapshot = JSON.parse(JSON.stringify(game.state));
const before = JSON.stringify(snapshot);
game.restore(snapshot);
assert.equal(game.board[1].n, 'Лефкара');
assert.equal(purchase.event.params.property, 'Кафе');
const translate = (key, values) => key + ' ' + values.property + ' ' + values.amount;
const money = (n) => n + ' EUR';
assert.equal(eventText(purchase.text, purchase.event, translate, money), 'events:purchased Кафе 60 EUR');
for (const event of [
  undefined,
  { code: 'unknown' },
  { code: 'constructor' },
  { code: 'purchased', params: {} },
]) {
  assert.equal(eventText('оригинал', event, translate, money), 'оригинал');
}
assert.deepEqual(snapshot.log.slice(-legacy.length), legacy);
assert.equal(JSON.stringify(game.state), before);

for (const [deck, idx, theme, kind] of [
  ['chance', 1, 'classic', 'expense'],
  ['chance', 8, 'food', 'income'],
  ['daily', 13, 'classic', 'property'],
  ['daily', 13, 'food', 'event'],
]) {
  game.switchTheme(theme);
  game.state.decks[deck] = [idx];
  game.drawCard(deck);
  const entry = game.state.log[0];
  assert.equal(entry.kind, kind);
  assert.equal(entry.event.code, 'cardDrawn');
  assert.equal(entry.event.params.idx, idx);
  assert.equal(entry.event.themeId, theme);
  assert.equal(game.state.messageEvent.params.idx, idx);
}
console.log('PASS: headless structured events, mixed v1 history and original property names.');
