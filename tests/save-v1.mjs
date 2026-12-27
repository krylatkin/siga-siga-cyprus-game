import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadAdapter } from './helpers/browser.cjs';

const key = 'siga-siga-game-v1';
const actionButtons = { roll: 'roll', auction: 'pass', debt: 'debtManage', card: 'card', end: 'next' };

async function load(storage) {
  const expected = JSON.parse(storage.get(key));
  const game = await loadAdapter({ storage, reducedMotion: true });
  const { engine, get, render, perform, timers } = game;
  const snapshot = () => JSON.parse(JSON.stringify(engine.state));
  function unchanged(before) {
    assert.deepEqual(snapshot(), before);
    assert.deepEqual(JSON.parse(storage.get(key)), before);
  }
  // Check startup before a manual render can repair a missing first frame or timer.
  unchanged(expected);
  const action = get('#action');
  assert.ok(action.innerHTML.includes(expected.message), 'Missing restored message on first render');
  if (engine.actingBot()) {
    assert.ok(action.innerHTML.includes(expected.players[engine.actingIndex()].name + ' думает'));
    assert.equal(get('#pass'), null);
  } else {
    const id = actionButtons[expected.phase];
    const button = action.querySelector('#' + id);
    assert.ok(button, 'Missing button on first render: ' + id);
    assert.equal(button.tagName, 'BUTTON');
    assert.equal(button.disabled, false);
  }
  const timerCount = engine.actingBot() ? 1 : 0;
  assert.equal(timers.size, timerCount, 'Unexpected timer count at startup');
  render();
  unchanged(expected);
  assert.equal(timers.size, timerCount, 'Unexpected timer count after another render');
  return {
    ...game, snapshot, unchanged,
    reload() {
      assert.deepEqual(JSON.parse(storage.get(key)), snapshot(), 'Action was not saved');
      return load(storage);
    },
    async resume(action) {
      await perform(() => action(engine));
      const result = snapshot();
      render();
      unchanged(result);
      return load(storage);
    }
  };
}

function clickPass(game) {
  const panel = game.get('#action');
  assert.match(panel.innerHTML, />\s*Пас\s*<\/button>/);
  const button = panel.querySelector('#pass');
  assert.ok(button, 'Missing Pass button');
  assert.equal(button.disabled, false);
  button.click();
  assert.equal(game.engine.state.phase, 'end');
}

function fixtureStorage(name, skin) {
  const storage = new Map([[key, fs.readFileSync(`tests/fixtures/v1/${name}.json`, 'utf8')]]);
  if (skin) storage.set('siga-skin', skin);
  return storage;
}

function fixture(name, skin) {
  return load(fixtureStorage(name, skin));
}

function check(game, phase, actor, balances) {
  const state = game.snapshot();
  assert.equal(state.phase, phase);
  assert.equal(game.engine.actingIndex(), actor);
  assert.deepEqual(state.players.map(p => p.cash), balances);
}

{
  const storage = fixtureStorage('auction');
  const { engine, get, timers } = await loadAdapter({ storage, start: false });
  assert.equal(engine.state, null);
  assert.equal(get('#newBtn').onclick, null);
  assert.equal(get('#turnPanel').innerHTML, '');
  assert.equal(timers.size, 0);
}

{
  assert.equal((await fixture('legacy')).engine.skin, 'classic');
  const game = await fixture('legacy', 'food');
  const before = game.snapshot();
  assert.equal(Object.hasOwn(before, 'skin'), false);
  assert.equal(game.engine.skin, 'food');
  assert.equal(game.engine.board[4].n, 'WAGMI Coffee');
  assert.match(game.get('#log').innerHTML, /log-property.*Анна покупает Ларнака за <strong>€100<\/strong>/);
  check(game, 'roll', 1, [1500, 1600]);
  assert.equal(before.assets[4].owner, 0);
  assert.deepEqual(before.players.map(p => p.pos), [4, 0]);
  const paid = await game.resume(e => e.roll([1, 3]));
  check(paid, 'end', 1, [1515, 1585]);
  assert.equal(paid.engine.P().pos, 4);
  assert.deepEqual(paid.snapshot().log.slice(3), before.log);
  const next = await paid.resume(e => e.advance());
  check(next, 'roll', 0, [1515, 1585]);
  assert.equal(next.snapshot().turn, 3);
  assert.equal(next.snapshot().round, 2);
}

{
  const game = await fixture('auction', 'night');
  check(game, 'auction', 1, [1600, 1600]);
  assert.equal(game.engine.skin, 'food');
  assert.equal(game.snapshot().cur, 0);
  assert.deepEqual(game.snapshot().auction, { j: 4, active: [0, 1], bid: 10, leader: 0, turn: 1 });
  assert.equal(game.snapshot().assets[4].owner, null);
  clickPass(game);
  // Reload without calling render(): only the handler can have saved the sale.
  const sold = await game.reload();
  check(sold, 'end', 0, [1590, 1600]);
  assert.equal(sold.snapshot().auction, null);
  assert.equal(sold.snapshot().assets[4].owner, 0);
  check(await sold.resume(e => e.advance()), 'roll', 1, [1590, 1600]);
}

{
  // Boris has paid already. Each remaining debtor must raise cash separately.
  const game = await fixture('debt');
  check(game, 'debt', 2, [1625, 1575, 5, 0]);
  const before = game.snapshot();
  assert.equal(before.after, 'finish');
  assert.deepEqual(before.queue.map(d => [d.from, d.to, d.amount]), [[2, 0, 25], [3, 0, 25]]);
  game.get('#debtManage').click();
  assert.ok(game.get('#dialog').open);
  assert.equal(game.get('[data-m="build"][data-j="1"]').disabled, true);
  game.get('[data-m="mortgage"][data-j="1"]').click();
  assert.equal(game.get('#dialog').open, false);
  const second = await game.reload();
  check(second, 'debt', 3, [1650, 1575, 10, 0]);
  assert.deepEqual(second.snapshot().queue, before.queue.slice(1));
  assert.equal(second.snapshot().after, 'finish');
  second.get('#debtManage').click();
  assert.ok(second.get('#dialog').open);
  second.get('[data-m="mortgage"][data-j="2"]').click();
  assert.equal(second.get('#dialog').open, false);
  const done = await second.reload();
  check(done, 'end', 0, [1675, 1575, 10, 15]);
  assert.deepEqual(done.snapshot().queue, []);
  assert.equal(done.snapshot().after, null);
  assert.deepEqual(done.snapshot().assets.slice(1, 3).map(a => a.mortgage), [true, true]);
  check(await done.resume(e => e.advance()), 'roll', 1, [1675, 1575, 10, 15]);
}

{
  const game = await fixture('card');
  check(game, 'card', 0, [1600, 1600]);
  const { draw, decks } = game.snapshot();
  assert.deepEqual(draw, { deck: 'daily', idx: 5 });
  assert.match(game.get('#action').innerHTML, /Pink Slip одобрен/);
  game.get('#card').click();
  const done = await game.reload();
  check(done, 'end', 0, [1650, 1600]);
  assert.equal(done.snapshot().draw, null);
  assert.deepEqual(done.snapshot().decks, { chance: decks.chance, daily: [...decks.daily, 5] });
  check(await done.resume(e => e.advance()), 'roll', 1, [1650, 1600]);
}

{
  const game = await fixture('auction', 'night');
  const original = game.snapshot();
  const saved = game.storage.get(key);
  game.dev.enter();
  assert.ok(game.dev.isActive());
  game.get('#closeDialog').click();
  clickPass(game);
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
  const restored = await load(game.storage);
  assert.deepEqual(restored.snapshot(), original);
  clickPass(restored);
  check(await restored.reload(), 'end', 0, [1590, 1600]);
}

for (const pause of [null, 'button', 'close']) {
  const storage = fixtureStorage('auction');
  const state = JSON.parse(storage.get(key));
  state.players[1].bot = true;
  storage.set(key, JSON.stringify(state));
  const game = await load(storage);
  assert.equal(game.timers.size, 1);

  if (pause) {
    const [pending] = game.timers;
    game.get('#rulesBtn').click();
    assert.ok(game.get('#dialog').open);
    assert.equal(game.timers.size, 0, 'Opening rules must cancel the pending bid');
    pending.callback(); // Even a callback already queued must respect the dialog.
    game.render();
    game.unchanged(state);
    assert.equal(game.timers.size, 0, 'No bot timer while rules are open');

    if (pause === 'button') game.get('#closeDialog').click();
    else game.get('#dialog').close(); // Escape fires close without a button click.
    assert.ok(!game.get('#dialog').open);
    assert.equal(game.timers.size, 1, 'Closing rules must resume the bot via ' + pause);
    game.unchanged(state);
    // Let the close event alone drive the bid before any manual render.
    if (pause === 'button') {
      game.render();
      game.unchanged(state);
      assert.equal(game.timers.size, 1, 'Rendering twice must not queue a second bid');
    }
  }

  const [bid] = game.timers;
  game.timers.delete(bid);
  bid.callback();
  assert.equal(game.timers.size, 0);
  const raised = await game.reload();
  check(raised, 'auction', 0, [1600, 1600]);
  const { auction, log } = raised.snapshot();
  assert.deepEqual(auction, { ...state.auction, bid: 15, leader: 1, turn: 0 });
  assert.deepEqual(log, [{
    text: 'Борис предлагает €15', kind: 'auction',
    event: { code: 'bid', params: { playerId: 1, player: 'Борис', amount: 15 }, themeId: state.skin },
  }, ...state.log]);
  clickPass(raised);
  const sold = await raised.reload();
  check(sold, 'end', 0, [1600, 1585]);
  assert.equal(sold.snapshot().assets[4].owner, 1);
}

console.log('PASS: v1 startup, legacy log, rent, Pass handler, bot pause and single bid, queued debts, card and developer isolation across reloads.');
