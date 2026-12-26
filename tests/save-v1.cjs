const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const key = 'siga-siga-game-v1';
const scripts = ['themes', 'engine', 'game', 'developer'].map(name =>
  new vm.Script(fs.readFileSync(`dist/${name}.js`, 'utf8'), { filename: name + '.js' })
);

function element() {
  return {
    style: {}, dataset: {}, open: false,
    classList: { add() {}, remove() {}, toggle() {} },
    append() {}, remove() {}, setAttribute() {}, addEventListener() {},
    querySelectorAll: () => [],
    showModal() { this.open = true; },
    close() { this.open = false; }
  };
}

// A reload keeps only localStorage. Run the full startup code, including render().
function load(storage) {
  const elements = new Map();
  function get(selector) {
    if (!elements.has(selector)) elements.set(selector, element());
    return elements.get(selector);
  }
  const timers = new Set();
  const context = vm.createContext({
    console, window: {},
    setTimeout(callback) { timers.add(callback); return callback; },
    clearTimeout(callback) { timers.delete(callback); },
    document: {
      body: element(), querySelector: get, querySelectorAll: () => [],
      createElement: element, addEventListener() {}
    },
    localStorage: {
      getItem: k => storage.get(k) ?? null,
      setItem: (k, value) => storage.set(k, value)
    }
  });
  const expected = JSON.parse(storage.get(key));
  for (const script of scripts) script.runInContext(context);
  const { engine, render, switchTheme } = vm.runInContext('({engine, render, switchTheme})', context);
  const snapshot = () => JSON.parse(JSON.stringify(engine.state));
  function unchanged(before) {
    assert.deepEqual(snapshot(), before);
    assert.deepEqual(JSON.parse(storage.get(key)), before);
  }
  unchanged(expected);
  render();
  unchanged(expected);
  assert.equal(timers.size, engine.actingBot() ? 1 : 0);
  return {
    timers, engine, get, storage, snapshot, switchTheme, dev: context.window.SigaDeveloper,
    resume(action) {
      action(engine);
      const result = snapshot();
      render();
      unchanged(result);
      return load(storage);
    }
  };
}

function fixture(name, skin) {
  const storage = new Map([[key, fs.readFileSync(`tests/fixtures/v1/${name}.json`, 'utf8')]]);
  if (skin) storage.set('siga-skin', skin);
  return load(storage);
}

function check(game, phase, actor, balances) {
  const state = game.snapshot();
  assert.equal(state.phase, phase);
  assert.equal(game.engine.actingIndex(), actor);
  assert.deepEqual(state.players.map(p => p.cash), balances);
}

{
  assert.equal(fixture('legacy').engine.skin, 'classic');
  const game = fixture('legacy', 'food');
  const before = game.snapshot();
  assert.equal(Object.hasOwn(before, 'skin'), false);
  assert.equal(game.engine.skin, 'food');
  assert.equal(game.engine.board[4].n, 'WAGMI Coffee');
  assert.match(game.get('#log').innerHTML, /log-property.*Анна покупает Ларнака за <strong>€100<\/strong>/);
  check(game, 'roll', 1, [1500, 1600]);
  assert.equal(before.assets[4].owner, 0);
  assert.deepEqual(before.players.map(p => p.pos), [4, 0]);
  const paid = game.resume(e => e.roll([1, 3]));
  check(paid, 'end', 1, [1515, 1585]);
  assert.equal(paid.engine.P().pos, 4);
  assert.deepEqual(paid.snapshot().log.slice(3), before.log);
  const next = paid.resume(e => e.advance());
  check(next, 'roll', 0, [1515, 1585]);
  assert.equal(next.snapshot().turn, 3);
  assert.equal(next.snapshot().round, 2);
}

{
  const game = fixture('auction', 'night');
  check(game, 'auction', 1, [1600, 1600]);
  assert.equal(game.engine.skin, 'food');
  assert.equal(game.snapshot().cur, 0);
  assert.deepEqual(game.snapshot().auction, { j: 4, active: [0, 1], bid: 10, leader: 0, turn: 1 });
  assert.equal(game.snapshot().assets[4].owner, null);
  const sold = game.resume(e => e.auctionStep(0));
  check(sold, 'end', 0, [1590, 1600]);
  assert.equal(sold.snapshot().auction, null);
  assert.equal(sold.snapshot().assets[4].owner, 0);
  check(sold.resume(e => e.advance()), 'roll', 1, [1590, 1600]);
}

{
  // Boris has paid already. Each remaining debtor must raise cash separately.
  const game = fixture('debt');
  check(game, 'debt', 2, [1625, 1575, 5, 0]);
  const before = game.snapshot();
  assert.equal(before.after, 'finish');
  assert.deepEqual(before.queue.map(d => [d.from, d.to, d.amount]), [[2, 0, 25], [3, 0, 25]]);
  const second = game.resume(e => e.manageAction('mortgage', 1));
  check(second, 'debt', 3, [1650, 1575, 10, 0]);
  assert.deepEqual(second.snapshot().queue, before.queue.slice(1));
  assert.equal(second.snapshot().after, 'finish');
  const done = second.resume(e => e.manageAction('mortgage', 2));
  check(done, 'end', 0, [1675, 1575, 10, 15]);
  assert.deepEqual(done.snapshot().queue, []);
  assert.equal(done.snapshot().after, null);
  assert.deepEqual(done.snapshot().assets.slice(1, 3).map(a => a.mortgage), [true, true]);
  check(done.resume(e => e.advance()), 'roll', 1, [1675, 1575, 10, 15]);
}

{
  const game = fixture('card');
  check(game, 'card', 0, [1600, 1600]);
  const { draw, decks } = game.snapshot();
  assert.deepEqual(draw, { deck: 'daily', idx: 5 });
  assert.match(game.get('#action').innerHTML, /Pink Slip одобрен/);
  const done = game.resume(e => e.applyCard());
  check(done, 'end', 0, [1650, 1600]);
  assert.equal(done.snapshot().draw, null);
  assert.deepEqual(done.snapshot().decks, { chance: decks.chance, daily: [...decks.daily, 5] });
  check(done.resume(e => e.advance()), 'roll', 1, [1650, 1600]);
}

{
  const game = fixture('auction', 'night');
  const original = game.snapshot();
  const saved = game.storage.get(key);
  game.dev.enter();
  assert.ok(game.dev.isActive());
  game.engine.auctionStep(0);
  game.engine.debugBalance(0, 5);
  game.switchTheme('coffee');
  check(game, 'end', 0, [5, 1600]);
  assert.equal(game.engine.skin, 'coffee');
  assert.equal(game.storage.get(key), saved);
  assert.equal(game.storage.get('siga-skin'), 'night');
  game.dev.exit();
  assert.ok(!game.dev.isActive());
  assert.deepEqual(game.snapshot(), original);
  assert.equal(game.engine.skin, 'food');
  const restored = load(game.storage);
  assert.deepEqual(restored.snapshot(), original);
  check(restored.resume(e => e.auctionStep(0)), 'end', 0, [1590, 1600]);
}

{
  // A second render must replace the scheduled bid, even after a reload.
  const state = fixture('auction').snapshot();
  state.players[1].bot = true;
  const game = load(new Map([[key, JSON.stringify(state)]]));
  assert.equal(game.timers.size, 1);
  const [bid] = game.timers;
  game.timers.delete(bid);
  bid();
  assert.equal(game.timers.size, 0);
  const raised = load(game.storage);
  check(raised, 'auction', 0, [1600, 1600]);
  assert.equal(raised.snapshot().auction.bid, 15);
  assert.equal(raised.snapshot().auction.leader, 1);
  assert.equal(raised.snapshot().log.length, state.log.length + 1);
  check(raised.resume(e => e.auctionStep(0)), 'end', 0, [1600, 1585]);
}

console.log('PASS: fixed v1 saves, legacy log, rent, auction, queued debts, card and developer isolation across reloads.');
