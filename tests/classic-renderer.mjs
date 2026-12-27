import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadAdapter } from './helpers/browser.cjs';

const key = 'siga-siga-game-v1';
const legacy = readFileSync(new URL('./fixtures/v1/legacy.json', import.meta.url), 'utf8');
const windowOf = game => game.get('#board').ownerDocument.defaultView;

async function load({ state = JSON.parse(legacy), sound = false, ...options } = {}) {
  const writes = [];
  const storage = new Map([[key, JSON.stringify(state)], ['siga-sound', sound ? 'on' : 'off']]);
  storage.set = (key, value) => {
    writes.push(key);
    return Map.prototype.set.call(storage, key, value);
  };
  return { ...await loadAdapter({ storage, ...options }), writes };
}

async function tick(game, expectedDelay) {
  assert.equal(game.timers.size, 1);
  const [timer] = game.timers;
  if (expectedDelay !== undefined) assert.equal(timer.delay, expectedDelay);
  game.timers.delete(timer);
  timer.callback();
  await new Promise(setImmediate);
}

function audioDevice(window) {
  let noiseBuffers = 0;
  let started = 0;
  const param = { setValueAtTime() {}, exponentialRampToValueAtTime() {} };
  const node = () => ({ connect() {}, start() { started++; }, stop() {} });
  window.AudioContext = class {
    state = 'running';
    sampleRate = 44100;
    currentTime = 0;
    createOscillator() { return { ...node(), frequency: param }; }
    createGain() { return { ...node(), gain: param }; }
    createBiquadFilter() { return { ...node(), frequency: {}, Q: {} }; }
    createBufferSource = node;
    createBuffer(_, length) {
      noiseBuffers++;
      return { getChannelData: () => new Float32Array(length) };
    }
  };
  window.document.dispatchEvent(new window.Event('pointerdown'));
  return () => ({ noiseBuffers, started });
}

{
  const state = JSON.parse(legacy);
  state.skin = 'food';
  state.players[0].name = 'Анна <b>&</b>';
  state.assets[4].mortgage = true;
  const game = await load({ state });
  const before = JSON.stringify(game.engine.state);
  game.render();
  game.render();
  const owner = game.get('[data-cell="4"] .owner');
  assert.equal(owner.textContent, `🔒 ${state.players[0].name}`);
  assert.equal(owner.querySelector('b'), null);
  assert.equal(game.get('[data-cell="4"] .skin-icon').textContent, '🍽️');
  assert.equal(game.get('#board').querySelectorAll('.tile').length, 40);
  assert.deepEqual(game.writes, []);
  assert.equal(game.timers.size, 0);
  assert.equal(JSON.stringify(game.engine.state), before);
}

let baseline;
for (const sound of [false, true]) {
  for (const reducedMotion of [false, true]) {
    const rolls = [0, .4];
    let samples = 0;
    let trackRoll = false;
    const math = Object.assign(Object.create(Math), { random: () => trackRoll ? rolls[samples++] ?? .9 : .9 });
    const game = await load({ math, sound, reducedMotion });
    const audio = audioDevice(windowOf(game));
    trackRoll = true;
    game.get('#roll').click();
    for (const delay of reducedMotion ? [] : [75, 75, 75, 75, 75, 24, 105, 105, 105, 105]) await tick(game, delay);
    assert.equal(game.timers.size, 0);
    assert.deepEqual(game.writes, [key]);
    assert.equal(samples, 2);
    assert.equal(audio().noiseBuffers, sound ? 6 : 0);
    if (sound) assert.ok(audio().started >= 7);
    assert.equal(game.get('.moving-token'), null);
    assert.ok(game.get('[data-cell="4"] .markers [data-token="1"]'));
    const result = game.storage.get(key);
    assert.equal(JSON.parse(result).players[1].cash, 1585);
    baseline ??= result;
    assert.equal(result, baseline);
  }
}

for (const { from, distance, destination, route, speed, cash } of [
  { from: 39, distance: 2, destination: 1, route: [39, 0, 1], speed: 105, cash: 1800 },
  { from: 1, distance: -2, destination: 39, route: [1, 0, 39], speed: 105, cash: 1450 },
  { from: 0, distance: null, destination: 15, route: [0, 15], speed: 360, cash: 1600 },
]) {
  const state = JSON.parse(legacy);
  state.players[1].pos = from;
  const game = await load({ state });
  const followed = [];
  const window = windowOf(game);
  window.SigaMobile.follow = index => followed.push(index);
  if (distance === null) {
    game.dev.enter();
    game.get('#dialog').close();
  }
  const stationary = game.get(`[data-cell="${from}"] [data-token="1"]`);
  const action = game.perform(() => distance === null ? game.engine.debugTeleport(1, destination) : game.engine.move(distance));
  assert.equal(stationary.style.visibility, 'hidden');
  assert.ok(game.get('.moving-token'));
  await tick(game, 24);
  for (const index of route.slice(1)) {
    const [left, top] = window.tileCenter(index);
    assert.equal(game.get('.moving-token').style.left, `${left}%`);
    assert.equal(game.get('.moving-token').style.top, `${top}%`);
    await tick(game, speed);
  }
  await action;
  assert.deepEqual(followed, route);
  assert.equal(stationary.style.visibility, '');
  assert.equal(game.get('.moving-token'), null);
  assert.ok(game.get(`[data-cell="${destination}"] [data-token="1"]`));
  assert.equal(game.engine.state.players[1].cash, cash);
  assert.deepEqual(game.writes, distance === null ? [] : [key]);
}

for (const interruption of ['dice', 'camera', 'preference']) {
  const game = await load({ sound: true });
  const window = windowOf(game);
  const errors = [];
  window.console.error = error => errors.push(error);
  const preference = new window.EventTarget();
  preference.matches = false;
  window.matchMedia = () => preference;
  const audio = audioDevice(window);
  window.AudioContext.prototype.createGain = () => { throw new Error('Audio unavailable'); };
  const fail = () => { throw new Error('Visual effect unavailable'); };
  if (interruption === 'dice') window.animateDice = fail;
  if (interruption === 'camera') window.SigaMobile.follow = fail;
  const stationary = game.get('[data-cell="0"] .markers [data-token="1"]');
  let commands = 0;
  const action = game.perform(() => { commands++; return game.engine.roll([1, 3]); }, true);
  if (interruption !== 'dice') for (let frame = 0; frame < 5; frame++) await tick(game, 75);
  if (interruption === 'preference') {
    assert.ok(game.get('.moving-token'));
    preference.matches = true;
    preference.dispatchEvent(Object.assign(new window.Event('change'), { matches: true }));
  }
  await action;
  assert.equal(errors.length, interruption === 'preference' ? 0 : 1);
  assert.equal(audio().started, 0);
  assert.equal(commands, 1);
  assert.equal(game.timers.size, 0);
  assert.equal(stationary.style.visibility, '');
  assert.equal(game.get('.moving-token'), null);
  assert.equal(game.get('#dice').classList.contains('rolling'), false);
  assert.ok(game.get('[data-cell="4"] .markers [data-token="1"]'));
  assert.deepEqual(game.writes, [key]);
  assert.equal(game.storage.get(key), baseline);
}

console.log('PASS: identical rolls, movement routes, preference changes, effect failures and marker cleanup.');
