import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGameEngine } from '../src/engine.mjs';
import { createLocalSession } from '../src/session/local-session.mts';

const fixture = name => JSON.parse(readFileSync('tests/fixtures/v1/' + name + '.json'));

function setup() {
  const engine = createGameEngine();
  const writes = [];
  const session = createLocalSession({
    engine,
    getStorage: () => ({ getItem: () => null, setItem: (_, value) => writes.push(JSON.parse(value)) }),
    canPlayBot: () => false, playBot() {}, render() {},
  });
  const send = session.dispatch;
  function reject(command) {
    const count = writes.length;
    const previous = structuredClone(engine.state);
    assert.equal(send(command).ok, false);
    assert.equal(writes.length, count);
    assert.deepEqual(engine.state, previous);
  }
  return { engine, session, send, writes, reject };
}

test('auction accepts identical human and bot bids exactly once', () => {
  const { engine, session, send, writes, reject } = setup();
  reject({type:'roll'});
  engine.restore(fixture('auction'));
  for (const type of ['next','roll','buy','auction','bot','card','bankrupt','debugScenario']) reject({type});
  for (const amount of [0,14,15.5,1601,NaN]) reject({type:'bid',amount});
  assert.ok(send({type:'bid',amount:15}).ok);
  const human = writes[0];
  const auction = fixture('auction');
  auction.players[1].bot = true;
  engine.restore(auction);
  reject({type:'pass'});
  assert.ok(send({type:'bot'}).ok);
  human.players[1].bot = true;
  assert.deepEqual(writes[1],human);
  assert.ok(send({type:'pass'}).ok);
  reject({type:'pass'});
  assert.equal(writes.length,3);
  assert.equal(writes[2].players[1].cash,1585);
});

test('mortgage resolves a single queued debt', () => {
  const { engine, session, send, writes, reject } = setup();
  engine.restore(fixture('debt'));
  reject({type:'manage',action:'build',index:1});
  reject({type:'manage',action:'mortgage',index:99});
  assert.equal(send({type:'manage',action:'mortgage',index:1}).resolved,true);
  reject({type:'manage',action:'mortgage',index:1});
  assert.equal(writes.at(-1).queue[0].from,3);
});

test('invalid v1 snapshots leave the current game untouched', () => {
  const { engine, session, send, writes, reject } = setup();
  engine.restore(fixture('legacy'));
  for (const [name, corrupt] of [
    ['auction', s => { s.auction.turn = 999; }],
    ['card', s => { s.draw = null; }],
    ['debt', s => { s.queue = []; }],
    ['legacy', s => { s.players[0].pos = -1; }],
  ]) {
    const previous = engine.state;
    const snapshot = fixture(name);
    corrupt(snapshot);
    assert.equal(engine.restore(snapshot), false);
    assert.equal(engine.state, previous);
  }
});

test('test mode isolates changes and restricts debug commands', () => {
  const { engine, session, send, writes, reject } = setup();
  engine.restore(fixture('debt'));
  const original = engine.state;
  const count = writes.length;
  assert.ok(session.enterTest());
  assert.equal(session.enterTest(), false);
  assert.notEqual(engine.state, original);
  assert.ok(send({type:'debugBalance', player:0, amount:100}).ok);
  assert.equal(engine.state.players[0].cash,100);
  assert.equal(writes.length,count);
  assert.ok(session.exitTest());
  assert.equal(engine.state,original);
  assert.equal(session.exitTest(),false);
  reject({type:'debugBalance',player:0,amount:200});
});

test('reject invalid rules before replacing a match and persist a limited match winner', () => {
  const { engine, send, writes, reject } = setup();
  engine.restore(fixture('legacy'));
  const rules = { cash: 1000, salary: 0, rounds: 5, scoring: 'cash', auctions: false, extraRoll: false };
  const start = { type: 'new', theme: 'classic', players: ['A', 'B'], rules };
  reject({ ...start, rules: { ...rules, rounds: -1 } });
  assert.ok(send(start).ok);
  engine.state.round = 5;
  engine.state.cur = 1;
  engine.state.phase = 'end';
  assert.ok(send({ type: 'next' }).ok);
  assert.equal(writes.at(-1).winner, 0);
  assert.equal(writes.at(-1).phase, 'won');
  reject({ type: 'next' });
});
