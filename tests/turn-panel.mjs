import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadAdapter } from './helpers/browser.cjs';

const key = 'siga-siga-game-v1';
const fixture = name => JSON.parse(readFileSync(new URL(`./fixtures/v1/${name}.json`, import.meta.url), 'utf8'));

function load(state, options) {
  return loadAdapter({ storage: new Map([[key, JSON.stringify(state)]]), reducedMotion: true, ...options });
}

{
  const { get } = await loadAdapter();
  assert.equal(get('#current h2').textContent, 'Добро пожаловать!');
  assert.deepEqual([...get('#dice').children].map(die => die.textContent), ['–', '–']);
  get('#dialog').close();
  get('#begin').click();
  assert.ok(get('#dialog').open);
  assert.ok(get('#startGame'));
}

{
  const state = fixture('legacy');
  state.players[1].name = 'Борис <b>&</b>';
  const rolls = [0, .4];
  let samples = 0;
  let trackRoll = false;
  const math = Object.assign(Object.create(Math), { random: () => trackRoll ? rolls[samples++] ?? .9 : .9 });
  const { engine, get, storage, timers } = await load(state, { math, reducedMotion: false });
  const token = get('#current .token.big');
  assert.equal(token.title, 'Ослик');
  assert.equal(token.dataset.token, '1');
  assert.equal(get('#current h2').textContent, state.players[1].name);
  assert.equal(get('#current h2 b'), null);
  assert.equal(get('#current p').textContent, '€1\u00a0600 · ' + engine.board[0].n);

  const roll = get('#roll');
  trackRoll = true;
  roll.click();
  roll.click();
  assert.equal(roll.disabled, true);
  assert.equal(get('#dice').classList.contains('rolling'), true);
  assert.equal(get('#dice span').textContent, '⚅');
  assert.equal(storage.get(key), JSON.stringify(state));

  async function frame(expectedDelay) {
    assert.equal(timers.size, 1);
    const [timer] = timers;
    assert.equal(timer.delay, expectedDelay);
    timers.delete(timer);
    timer.callback();
    await Promise.resolve();
  }
  const faces = () => [...get('#dice').children].map(die => die.textContent).join('');
  const frames = new Set([faces()]);
  for (let count = 0; count < 4; count++) {
    await frame(75);
    assert.equal(get('#dice').classList.contains('rolling'), true);
    frames.add(faces());
  }
  assert.equal(frames.size, 5);
  assert.equal(samples, 0);
  await frame(75);
  assert.equal(samples, 2);
  assert.equal(get('#dice').classList.contains('rolling'), false);
  assert.deepEqual([...get('#dice').children].map(die => die.getAttribute('aria-label')), ['Кубик 1', 'Кубик 3']);
  assert.equal(JSON.parse(storage.get(key)).players[1].cash, 1585);
  assert.equal(get('#next'), null);
  for (const delay of [24, 105, 105, 105, 105]) await frame(delay);
  assert.equal(engine.state.log.filter(entry => entry.text === state.players[1].name + ' бросает 1 + 3').length, 1);
  assert.equal(get('#current p').textContent, '€1\u00a0585 · ' + engine.board[4].n);
  get('#next').click();
  assert.equal(get('#current h2').textContent, 'Анна');
  assert.equal(JSON.parse(storage.get(key)).turn, state.turn + 1);
}

{
  const { engine, get, render, storage } = await load(fixture('card'));
  assert.ok(get('#action .deckimg.daily'));
  assert.equal(get('#action h3').textContent, 'Pink Slip одобрен');
  get('#card').click();
  assert.equal(engine.P().cash, 1650);
  assert.ok(get('#next'));

  engine.debugScenario('buy');
  engine.debugBalance(0, 0);
  render();
  assert.equal(get('#buy').disabled, true);
  get('#buy').click();
  assert.equal(engine.state.phase, 'buy');
  engine.debugBalance(0, 1600);
  render();
  const property = engine.P().pos;
  const price = engine.board[property].p;
  get('#buy').click();
  assert.equal(engine.P().cash, 1600 - price);
  assert.equal(JSON.parse(storage.get(key)).assets[property].owner, 0);

  engine.debugScenario('buy');
  render();
  get('#auction').click();
  assert.equal(engine.state.phase, 'auction');
  assert.equal(get('#bidVal').value, '10');
}

{
  const initial = fixture('auction');
  const { get, engine, render, storage } = await load(initial);
  assert.match(get('#action .notice').textContent, /Сейчас ставка: Борис.*Лучшая ставка: €10 · Анна/s);
  assert.equal(get('label[for="bidVal"]').control, get('#bidVal'));
  const input = get('#bidVal');
  get(".bid-editor button:nth-of-type(2)").click();
  await new Promise(setImmediate);
  assert.equal(input.value, "25");
  assert.match(get("#bid-result").textContent, /1.575/);
  assert.equal(get(".bidders [aria-current=true]").textContent, "Борис");
  assert.equal(storage.get(key), JSON.stringify(initial));
  const messages = [];
  input.ownerDocument.defaultView.alert = message => messages.push(message);
  input.value = '14';
  get('#bid').click();
  assert.deepEqual(messages, ['Введите допустимую ставку.']);
  assert.equal(storage.get(key), JSON.stringify(initial));
  input.value = '25';
  render();
  assert.equal(get('#bidVal'), input);
  assert.equal(input.value, '25');
  get('#bid').click();
  assert.equal(engine.state.auction.bid, 25);
  assert.equal(get('#bidVal').value, '30', 'A new bidder starts at the new minimum');
  get('#pass').click();
  const saved = JSON.parse(storage.get(key));
  assert.equal(saved.assets[4].owner, 1);
  assert.equal(saved.players[1].cash, 1575);
}

{
  const { get, engine, render, storage } = await load(fixture('card'));
  engine.debugScenario('jail');
  engine.P().free = 1;
  render();
  assert.equal(get('#roll').textContent, 'Ждать дубль');
  get('#free').click();
  assert.equal(engine.P().jail, false);
  assert.equal(engine.P().free, 0);
  assert.equal(get('#free'), null);
  engine.debugScenario('jail');
  render();
  get('#release').click();
  assert.equal(get('#release'), null);
  assert.equal(engine.P().cash, 1550);

  engine.debugScenario('debt');
  render();
  assert.match(get('#action .notice').textContent, /Анна: долг €/);
  get('#bankrupt').click();
  assert.ok(get('#dialog').open);
  assert.equal(engine.P().dead, false);
  get('#confirmBankrupt').click();
  assert.equal(engine.state.phase, 'won');
  assert.equal(get('.winner').textContent, '🏆 Борис');
  assert.equal(JSON.parse(storage.get(key)).players[0].dead, true);
  get('#restart').click();
  assert.ok(get('#dialog').open);
  assert.ok(get('#startGame'));
}

{
  const initial = fixture('auction');
  initial.players[1].bot = true;
  const { dev, engine, get, storage, timers } = await load(initial);
  assert.match(get('.thinking').textContent, /Борис думает/);
  assert.equal(get('#bidVal'), null);
  dev.enter();
  get('#closeDialog').click();
  assert.equal(timers.size, 0);
  get('#devBotStep').click();
  assert.equal(engine.state.auction.bid, 15);
  assert.equal(get('#bidVal').value, '20');
  assert.equal(storage.get(key), JSON.stringify(initial));
  dev.exit();
  assert.equal(engine.state.auction.bid, 10);
  assert.equal(timers.size, 1);
}

console.log('PASS: React turn panel, dice and repeated clicks, purchase, cards, bids and draft, migration, bankruptcy, and test bot.');
