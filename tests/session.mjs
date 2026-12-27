import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadAdapter } from './helpers/browser.cjs';

const key = 'siga-siga-game-v1';
const fixture = fs.readFileSync('tests/fixtures/v1/auction.json', 'utf8');

async function loadTracked(state, options) {
  const original = JSON.stringify(state, null, 2);
  const storage = new Map([[key, original], ['siga-skin', 'night']]);
  const writes = [];
  storage.set = (key, value) => {
    writes.push(key);
    return Map.prototype.set.call(storage, key, value);
  };
  const game = await loadAdapter({ ...options, storage });
  return { ...game, writes, original };
}

function loadBotAuction() {
  const state = JSON.parse(fixture);
  state.players[1].bot = true;
  return loadTracked(state);
}

function pendingBot({ timers }) {
  assert.equal(timers.size, 1, 'Expected one active bot timer');
  const [timer] = timers;
  assert.equal(timer.delay, 650);
  return timer;
}

{
  const game = await loadBotAuction();
  const { engine, get, render, storage, timers, timerStarts, writes, original } = game;
  const first = pendingBot(game);
  assert.deepEqual(writes, [], 'Restoring a party must not write it back');
  for (let i = 0; i < 3; i++) render();
  assert.equal(pendingBot(game), first, 'Repaint must keep the original bot deadline');
  assert.equal(timerStarts.length, 1);
  assert.deepEqual(writes, []);
  assert.equal(storage.get(key), original);

  get('#rulesBtn').click();
  assert.equal(timers.size, 0);
  render();
  assert.equal(timers.size, 0);
  get('#closeDialog').click();
  const resumed = pendingBot(game);
  assert.equal(timerStarts.length, 2, 'Closing a dialog schedules the bot once');
  first.callback();
  assert.equal(pendingBot(game), resumed);
  assert.equal(engine.state.auction.bid, 10, 'A cancelled callback stays inert after resuming');
  assert.deepEqual(JSON.parse(JSON.stringify(engine.state)), JSON.parse(original));
  assert.deepEqual(writes, []);

  timers.delete(resumed);
  resumed.callback();
  resumed.callback();
  assert.equal(timers.size, 0);
  assert.deepEqual(writes, [key], 'One bot bid must cause one write');
  assert.equal(engine.state.auction.bid, 15);
  assert.equal(engine.state.auction.turn, 0);
  assert.equal(engine.state.log.filter(entry => entry.text === 'Борис предлагает €15').length, 1);
  get('#pass').click();
  assert.deepEqual(writes, [key, key], 'One auction settlement must cause one write');
  const reopened = await loadAdapter({ storage });
  assert.equal(reopened.engine.state.players[1].cash, 1585);
  assert.equal(reopened.engine.state.assets[4].owner, 1);
  assert.equal(reopened.engine.state.auction, null);
  assert.deepEqual(writes, [key, key]);
}

{
  const game = await loadBotAuction();
  const { engine, storage, writes, fresh } = game;
  const stale = pendingBot(game);
  fresh([{ name: 'Бот', token: 0, bot: true }, { name: 'Игрок', token: 1, bot: false }]);
  const current = pendingBot(game);
  assert.notEqual(current, stale);
  const before = JSON.stringify(engine.state);
  stale.callback();
  assert.equal(pendingBot(game), current);
  assert.equal(JSON.stringify(engine.state), before);
  assert.equal(storage.get(key), before);
  assert.deepEqual(writes, [key]);
}

{
  const state = JSON.parse(fs.readFileSync('tests/fixtures/v1/legacy.json', 'utf8'));
  state.players[1].bot = true;
  const math = Object.assign(Object.create(Math), { random: () => 0.2 });
  const game = await loadTracked(state, { math });
  const { engine, render, storage, timers, timerStarts, writes } = game;

  function runTimer(timer) {
    timers.delete(timer);
    timer.callback();
  }

  runTimer(pendingBot(game));
  for (let i = 0; i < 5; i++) {
    assert.equal(timers.size, 1);
    const [frame] = timers;
    assert.equal(frame.delay, 75);
    runTimer(frame);
    await Promise.resolve();
  }
  await Promise.resolve();
  assert.deepEqual(writes, [key], 'Save the rent payment before moving the token');
  assert.equal(JSON.parse(storage.get(key)).players[1].cash, 1585);
  assert.equal(engine.state.players[0].cash, 1515);
  assert.equal(engine.state.phase, 'roll', 'The double grants another roll');
  render();
  assert.equal(timerStarts.filter(timer => timer.delay === 650).length, 1, 'No bot timer during movement');

  for (const delay of [24, 105, 105, 105, 105]) {
    assert.equal(timers.size, 1);
    const [frame] = timers;
    assert.equal(frame.delay, delay);
    runTimer(frame);
    await Promise.resolve();
  }
  await Promise.resolve();
  pendingBot(game);
  assert.deepEqual(writes, [key]);
}

{
  const game = await loadBotAuction();
  const { dev, engine, get, render, storage, timers, writes, original } = game;
  const stale = pendingBot(game);
  dev.enter();
  assert.equal(timers.size, 0);
  get('#devStep').onclick();
  assert.equal(engine.state.auction.bid, 15);
  assert.equal(timers.size, 0);
  game.switchTheme('coffee');
  get('#soundBtn').onclick();
  render();
  assert.deepEqual(writes, []);
  assert.equal(storage.get(key), original);
  assert.equal(storage.get('siga-skin'), 'night');
  const reopened = await loadAdapter({ storage });
  assert.equal(reopened.engine.state.auction.bid, 10);
  assert.equal(reopened.engine.skin, 'food');
  assert.equal(reopened.get('#soundBtn').getAttribute('aria-pressed'), 'true');

  dev.exit();
  const resumed = pendingBot(game);
  stale.callback();
  assert.equal(pendingBot(game), resumed);
  assert.equal(engine.state.auction.bid, 10);
  assert.equal(engine.skin, 'food');
  assert.equal(get('#soundBtn').getAttribute('aria-pressed'), 'true');
  assert.deepEqual(writes, []);
  assert.equal(storage.get(key), original);
}

console.log('PASS: draw-only rendering, one write per action, bot timer identity, stale callbacks and isolated test session.');
