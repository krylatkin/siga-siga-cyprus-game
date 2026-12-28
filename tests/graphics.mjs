import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadAdapter } from './helpers/browser.cjs';

const key = 'siga-siga-game-v1';
const fixture = name => readFileSync(new URL('./fixtures/v1/' + name + '.json', import.meta.url), 'utf8');
const storage = new Map([[key, fixture('auction')]]);
const { get, engine, changeControl } = await loadAdapter({ storage });
const snapshot = JSON.stringify(engine.state);
const bid = get('#bidVal');
bid.value = '25';
get('[data-mode="2d"]').click();
assert.equal(get('#board').dataset.graphics, '2d');
assert.equal(get('#board').querySelectorAll('.lot').length, 40);
assert.equal(get('[data-cell="4"] strong').textContent, 'WAGMI Coffee');
assert.ok(get('.harbour svg'));
assert.equal(get(".acting-token").dataset.token, String(engine.state.players[engine.state.auction.turn].token));
assert.equal(get('#bidVal'), bid);
assert.equal(bid.value, '25');
assert.equal(JSON.stringify(engine.state), snapshot);
assert.equal(storage.get(key), fixture('auction'));
get('[data-mode="2.5d"]').click();
assert.equal(get('#board').dataset.graphics, '2.5d');
assert.equal(get('#board').querySelectorAll('.lot').length, 40);
assert.ok(get('.harbour #lagoon'));
assert.equal(get('.harbour #bay'), null);
assert.equal(get('#bidVal'), bid);
assert.equal(bid.value, '25');
assert.equal(JSON.stringify(engine.state), snapshot);
assert.equal(storage.get(key), fixture('auction'));
const terrace = await loadAdapter({ storage });
assert.equal(terrace.get('#board').dataset.graphics, '2.5d');
terrace.get('[data-mode="2d"]').click();
assert.ok(terrace.get('.harbour #bay'));
assert.equal(terrace.get('.harbour #lagoon'), null);
get('#settingsBtn').click();
await changeControl('#pref-graphics', 'classic');
get('#applyControls').click();
assert.equal(get('.harbour'), null);
assert.equal(get('#bidVal').value, '25');
assert.equal(get('#board').dataset.skin, 'food');
get('[data-mode="2d"]').click();
storage.set(key, fixture('card'));
const card = await loadAdapter({ storage });
assert.equal(card.get('#board').dataset.graphics, '2d');
const draw = card.engine.state.draw;
card.get('[data-mode="classic"]').click();
assert.equal(card.engine.state.draw, draw);
assert.equal(storage.get(key), fixture('card'));
card.get('#card').click();
assert.equal(card.engine.state.players[0].cash, 1650);

for (const during of ['dice', 'movement', 'terrace']) {
  const graphics = during === 'terrace' ? '2.5d' : '2d';
  const saved = new Map([[key, fixture('legacy')], ['siga-controls', JSON.stringify({ graphics })]]);
  let writes = 0;
  saved.set = (k, v) => {
    if (k === key) writes++;
    return Map.prototype.set.call(saved, k, v);
  };
  const game = await loadAdapter({ storage: saved });
  const action = game.perform(() => game.engine.roll([1, 3]), during === 'dice');
  assert.equal(game.timers.size, 1);
  game.get('[data-mode="classic"]').click();
  await action;
  assert.equal(writes, 1);
  assert.equal(game.engine.P().cash, 1585);
  assert.equal(game.get('.moving-token, .harbour, .trail, .landing'), null);
  assert.equal(game.timers.size, 0);
}

{
  const state = JSON.parse(fixture('legacy'));
  state.players[state.cur].pos = 38;
  const game = await loadAdapter({ storage: new Map([[key, JSON.stringify(state)]]) });
  const action = game.perform(() => game.engine.move(2));
  game.get('[data-mode="2d"]').click();
  await action;
  assert.equal(game.engine.P().cash, state.players[state.cur].cash + 200);
  assert.equal(game.get('#board').querySelectorAll('[data-cell="0"] [data-token="1"]').length, 1);
}

for (const options of [{}, { animation: 'fast' }, { effects: false }, { animation: 'off' }, { reducedMotion: true }]) {
  const storage = new Map([[key, fixture('card')], ['siga-controls', JSON.stringify(options)]]);
  const game = await loadAdapter({ storage, reducedMotion: options.reducedMotion });
  const animations = [];
  game.get('body').ownerDocument.defaultView.Element.prototype.animate = function (frames, duration) {
    const animation = { element: this, duration, cancel() { this.oncancel(); } };
    animations.push(animation);
    return animation;
  };
  game.get('#card').click();
  assert.equal(game.engine.P().cash, 1650);
  if (!Object.keys(options).length || options.animation === 'fast') {
    const receipt = game.get('.cash-fx');
    assert.equal(animations.find(item => item.element === receipt).duration, 4500);
    assert.equal(receipt.querySelector('bdi').textContent, game.engine.P().name);
    assert.equal(receipt.querySelector('.gain > span').textContent, '+€50');
    assert.match(game.get('.cash-fx strong').textContent, /1.600\n€1.650/);
    game.get('#next').click();
    assert.equal(game.get('.cash-fx'), receipt);
    const count = animations.length;
    for (const animation of animations) animation.onfinish();
    game.render();
    assert.equal(animations.length, count);
    const restored = await loadAdapter({ storage });
    assert.equal(restored.engine.state.players[0].cash, 1650);
    assert.equal(restored.get('.cash-fx'), null);
  }
  assert.equal(game.get('.cash-fx'), null);
}
{
  const state = JSON.parse(fixture('legacy'));
  state.assets[1].owner = 0;
  state.assets[2].owner = 0;
  const game = await loadAdapter({ storage: new Map([[key, JSON.stringify(state)]]) });
  game.get('[data-mode="2d"]').click();
  const drawings = new Set();
  for (let level = 0; level <= 5; level++) {
    game.engine.state.assets[1].level = level;
    game.render();
    drawings.add(game.get('[data-cell="1"] .district svg').innerHTML);
  }
  assert.equal(drawings.size, 6);
  game.engine.state.assets[1].level = 0;
  game.engine.state.assets[1].mortgage = true;
  game.render();
  assert.ok(game.get('[data-cell="1"].pledged'));
  assert.ok(game.get('[data-cell="1"]').style.getPropertyValue('--holder'));
  const tile = game.get('[data-cell="1"]');
  tile.onpointerenter({ pointerType: "mouse", buttons: 0 });
  assert.ok(game.get('[data-cell="2"].group-highlight'));
  assert.match(game.get(".lot-preview").textContent, /Лефкара.*залоге/s);
  tile.onpointerleave();
  assert.equal(game.get(".lot-preview"), null);
  await game.changeControl("#ownerFilter", "0");
  assert.ok(tile.classList.contains("owner-highlight"));
  game.get('[data-mode="classic"]').click();
  assert.ok(game.get("#ownerFilter").hidden);
}
{
  const state = JSON.parse(fixture('legacy'));
  state.players = Array.from({ length: 6 }, (_, token) => ({
    ...state.players[0], name: 'P' + token, token, pos: 0, bot: false,
  }));
  const game = await loadAdapter({ storage: new Map([[key, JSON.stringify(state)]]) });
  game.get('[data-mode="2d"]').click();
  const group = game.get('[data-cell="0"] .markers');
  assert.equal(group.dataset.count, '6');
  assert.equal(group.querySelectorAll('.acting-token').length, 1);
  game.get('[data-mode="classic"]').click();
  assert.equal(game.get('.acting-token'), null);
}
{
  const storage = new Map([[key, fixture('auction')], ['siga-controls', '{"graphics":"2d"}']]);
  const game = await loadAdapter({ storage });
  for (const [round, time] of [[1,'morning'], [3,'morning'], [4,'daytime'], [7,'sunset'], [10,'nightfall'], [13,'morning']]) {
    game.engine.state.round = round;
    game.render();
    assert.equal(game.get('#board').dataset.time, time);
  }
  assert.equal(storage.get(key), fixture('auction'));
  assert.ok(game.get('.harbour .beacon'));
  for (const die of game.get('#dice').children) {
    assert.equal(die.querySelectorAll('.die-cube b').length, 6);
    assert.equal(die.querySelectorAll('.die-cube circle').length, 21);
  }
}
{
  const storage = new Map([[key, fixture('auction')]]);
  const game = await loadAdapter({ storage });
  const window = game.get('body').ownerDocument.defaultView;
  window.CSS = { supports: () => false };
  window.alert = () => {};
  window.console = { ...window.console, error() {} };
  game.get('[data-mode="2.5d"]').click();
  assert.equal(game.get('#board').dataset.graphics, 'classic');
  assert.equal(JSON.parse(storage.get('siga-controls')).graphics, 'classic');
  assert.equal(storage.get(key), fixture('auction'));
}
console.log('PASS: Classic, 2D and 2.5D, auction draft, fallback, movement, payment, districts and lighting.');

{
  const game = await loadAdapter({storage: new Map([[key, fixture('legacy')]])});
  const win = game.get('body').ownerDocument.defaultView;
  // Only the GPU surface is stubbed. Exercise the real DOM layer and property dialog.
  win.loadSea = async () => ({mountSea: () => ({configure(){}, paint(){}, dispose(){}})});
  game.get('[data-mode="3d"]').click();
  await new Promise(setImmediate);
  const assets = game.engine.state.assets;
  const states = ['free','owned','group','villa1','villa2','villa3','villa4','resort','mortgage'];
  const rents = [25,25,50,75,175,300,450,750,0];
  for (const [i,status] of states.entries()) {
    for (const j of game.engine.groupIds(3)) {
      assets[j].owner = i === 0 || (i === 1 && j !== 15) ? null : 0;
      assets[j].level = i >= 3 && i <= 7 ? Math.min(j === 15 ? 5 : 4,i-2) : 0;
      assets[j].mortgage = i === 8 && j === 15;
    }
    game.render();
    const tile = game.get('[data-paphos]');
    assert.equal(tile.dataset.paphos,status);
    assert.equal(tile.querySelectorAll('.paphos-buildings i').length,i >= 3 && i <= 6 ? i-2 : 0);
    tile.click();
    assert.equal(game.get('.paphos-summary b').textContent,'€'+rents[i]);
    if (i===4) assert.match(game.get(".paphos-photo").textContent,/2 виллы/);
    if (i===8) assert.match(game.get('.paphos-summary').textContent,/€100/);
    game.get('#closeDialog').click();
  }
  game.get('[data-mode="classic"]').click();
  assert.equal(game.get('[data-paphos]'),null);
  assert.equal(game.storage.get(key),fixture('legacy'));
  console.log('PASS: nine Paphos states and Classic fallback');
}

{
  const game = await loadAdapter({storage: new Map([[key, fixture('legacy')]])});
  const win = game.get('body').ownerDocument.defaultView;
  win.loadSea = async () => ({mountSea: () => ({configure(){}, paint(){}, dispose(){}})});
  game.get('[data-mode="3d"]').click();
  await new Promise(setImmediate);
  const {engine, get} = game;
  const assets = engine.state.assets;
  assert.equal(get('#board').querySelectorAll('[data-landmark]').length,11);
  function checkCard(index, status, rent) {
    game.render();
    const tile = get('[data-cell="'+index+'"]');
    assert.equal(tile.dataset.landmark, status);
    tile.click();
    if (status === 'event') {
      assert.equal(get('.paphos-summary'), null);
    } else {
      assert.equal(get('.paphos-card').dataset.state, status);
      assert.equal(get('.paphos-summary b').textContent.replace(/\s/g,''), '€'+rent);
      assert.ok(get('.paphos-fact').textContent.length > 10);
      assert.equal(!!get('.rents'), index !== 35);
    }
    get('#closeDialog').click();
  }
  for (const index of [30,33,38,39]) checkCard(index,'event');
  assert.match(get('[data-cell="39"]').textContent,/−€150/);
  for (const index of [31,32,34,36,37]) {
    const group = engine.groupIds(engine.board[index].g);
    const rents = engine.rentSchedule(index);
    for (const j of group) Object.assign(assets[j], {owner:null,level:0,mortgage:false});
    checkCard(index,'free',rents[0]);
    assets[index].owner = 0;
    checkCard(index,'owned',rents[0]);
    for (const j of group) assets[j].owner = 0;
    checkCard(index,'group',rents[1]);
    for (let level=1; level<=5; level++) {
      for (const j of group) assets[j].level = level;
      checkCard(index,level===5 ? 'resort' : 'villa'+level,rents[level+1]);
    }
    for (const j of group) assets[j].level = 0;
    assets[index].mortgage = true;
    checkCard(index,'mortgage',0);
  }
  checkCard(35,'free',25);
  assets[35].owner = 0;
  checkCard(35,'owned',25);
  assets[6].owner = 0;
  checkCard(35,'owned',50);
  assets[35].mortgage = true;
  checkCard(35,'mortgage',0);
  game.switchTheme('food');
  game.render();
  assert.equal(get('[data-landmark]'),null);
  game.switchTheme('classic');
  game.render();
  assert.equal(get('[data-cell="35"]').dataset.landmark,'mortgage');
  get('[data-mode="2d"]').click();
  assert.equal(get('[data-landmark]'),null);
  console.log('PASS: last ten cells, property levels, transport rent, events and theme change');
}
