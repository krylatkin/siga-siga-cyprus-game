import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadAdapter } from './helpers/browser.cjs';

const emptyGame = await loadAdapter();
assert.equal(emptyGame.get('#log .muted').textContent, 'Партия ещё не началась.');

const save = JSON.parse(readFileSync(new URL('./fixtures/v1/legacy.json', import.meta.url), 'utf8'));
const special = `Игрок <img src=x onerror='alert(1)'> & "друг" получает €1\u202f600 и €2\u00a0500 .`;
const legacy = 'Игрок платит €50.';
save.log = [
  legacy,
  { text: special, kind: 'property' },
  { text: 'Неизвестный тип', kind: 'constructor' },
  legacy,
  ...Array.from({ length: 28 }, (_, index) => `Запись ${index + 1}`)
];
const storage = new Map([['siga-siga-game-v1', JSON.stringify(save)]]);
const game = await loadAdapter({ storage });
const log = game.get('#log');
const rows = () => [...log.querySelectorAll('.logitem')];
const rowText = row => row.querySelector('.log-copy').textContent;

assert.equal(log.getAttribute('aria-live'), 'polite');
assert.equal(rows().length, 30);
assert.deepEqual(rows().map(rowText), save.log.slice(0, 30).map(entry => typeof entry === 'string' ? entry : entry.text));

const [expense, property, fallback, duplicate] = rows();
assert.ok(expense.classList.contains('log-expense'));
assert.ok(duplicate.classList.contains('log-expense'));
assert.ok(property.classList.contains('log-property'));
assert.ok(fallback.classList.contains('log-move'));
const symbol = property.querySelector('.log-symbol');
assert.equal(symbol.textContent, '⌂');
assert.equal(symbol.getAttribute('aria-label'), 'Собственность');
assert.equal(symbol.title, 'Собственность');
assert.deepEqual([...property.querySelectorAll('strong')].map(node => node.textContent), ['€1\u202f600', '€2\u00a0500']);
assert.equal(log.querySelector('img'), null);

game.engine.log('Анна получает €20.', 'income');
game.render();
assert.equal(game.get('#log'), log);
assert.equal(rows().length, 30);
assert.equal(rows()[1], expense);
assert.equal(rows()[4], duplicate);
assert.ok(rows()[0].classList.contains('log-income'));
assert.equal(rowText(rows()[0]), 'Анна получает €20.');
assert.equal(rows()[0].querySelector('strong').textContent, '€20');
assert.equal(rowText(rows().at(-1)), 'Запись 25');

const name = '$t(common:language) {{amount}} <b>&</b>';
game.engine.state.log.unshift({
  text: 'Резервная запись',
  kind: 'property',
  event: {
    code: 'purchased',
    params: { player: name, property: 'Историческое название', propertyId: 1, amount: 1600 },
    themeId: 'old-theme',
  },
});
game.engine.state.log.unshift({ text: 'Неизвестный код', kind: 'event', event: { code: 'missing' } });
game.engine.state.messageEvent = { code: 'debt', params: { player: name, missing: 1600, amount: 1700 }, themeId: 'classic' };
game.render();
assert.equal(rowText(rows()[0]), 'Неизвестный код');
assert.equal(rowText(rows()[1]), name + ' покупает Историческое название за €1\u00a0600');
assert.equal(rows()[1].querySelector('b'), null);
assert.equal(rows()[1].querySelector('strong').textContent, '€1\u00a0600');
assert.equal(game.get('.actiontext').textContent, name + ' не хватает €1\u00a0600 для платежа €1\u00a0700.');
assert.equal(rows()[3], expense);

console.log('PASS: React log renders v1 and current events, safe text, amounts, labels and ordered updates.');
