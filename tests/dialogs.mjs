import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setImmediate } from 'node:timers/promises';
import { loadAdapter } from './helpers/browser.cjs';

const key = 'siga-siga-game-v1';
const legacy = fs.readFileSync('tests/fixtures/v1/legacy.json', 'utf8');

{
  const { engine, get, changeControl, storage } = await loadAdapter();
  const dialog = get('#dialog');
  assert.equal(dialog.getAttribute('aria-labelledby'), 'dialogTitle');
  assert.ok(get('#closeDialog'));
  const cancel = new dialog.ownerDocument.defaultView.Event('cancel', { cancelable: true });
  assert.equal(dialog.dispatchEvent(cancel), false);
  assert.ok(get('#menuNew'));
  get('#menuNew').click();
  assert.equal(storage.has(key), false);

  await changeControl('[data-type="0"]', 'bot');
  get('#startGame').click();
  await setImmediate();
  assert.match(get('#setupError').textContent, /хотя бы один из которых — человек/);
  assert.equal(engine.state, null);
  assert.equal(storage.has(key), false);

  await changeControl('#mode', 'local');
  await changeControl('#count', 3);
  await changeControl('[data-name="0"]', '  <Анна>  ');
  await changeControl('[data-type="2"]', 'bot');
  assert.equal(get('#mode').value, 'custom');
  const pick = get('[data-player="0"][data-figure="2"]');
  pick.focus();
  pick.click();
  await setImmediate();
  assert.equal(pick.getAttribute('aria-pressed'), 'true');
  assert.equal(get('[data-player="2"][data-figure="0"]').getAttribute('aria-pressed'), 'true');
  assert.equal(dialog.ownerDocument.activeElement, pick);
  await changeControl('#setupTheme', 'night');
  get('#startGame').click();
  const saved = storage.get(key);
  const state = JSON.parse(saved);
  assert.equal(state.skin, 'night');
  assert.deepEqual(state.players.map(({ name, token, bot }) => [name, token, bot]),
    [['<Анна>', 2, false], ['Игрок 2', 1, false], ['Компьютер 2', 0, true]]);
  assert.equal(dialog.open, false);

  get('#newBtn').click();
  await changeControl('#setupTheme', 'coffee');
  await changeControl('[data-name="0"]', 'Черновик');
  assert.ok(get('.restart-note'));
  get('#closeDialog').click();
  assert.equal(dialog.open, false);
  assert.equal(dialog.ownerDocument.activeElement, get('#newBtn'));
  assert.equal(storage.get(key), saved);
  assert.equal(engine.skin, 'night');
  get('#newBtn').click();
  assert.equal(get('[data-name="0"]').value, 'Игрок 1');
  assert.equal(get('#setupTheme').value, 'night');
}

{
  const state = JSON.parse(legacy);
  state.cur = 0;
  state.players.push({ ...state.players[1], name: 'Вера', token: 2 });
  state.players[1].bot = true;
  state.assets[1].owner = 0;
  state.assets[2].owner = 1;
  state.assets[6].owner = 2;
  const original = JSON.stringify(state);
  const storage = new Map([[key, original]]);
  const writes = [];
  storage.set = (key, value) => {
    writes.push(key);
    return Map.prototype.set.call(storage, key, value);
  };
  const { engine, get, changeControl, render } = await loadAdapter({ storage });
  const dialog = get('#dialog');
  const manage = get('#manageBtn');
  manage.click();
  assert.match(get('#dialogTitle').textContent, /Анна · €1\s500/);
  get('[data-m="mortgage"][data-j="1"]').click();
  assert.equal(dialog.open, true);
  assert.equal(engine.state.assets[1].mortgage, true);
  assert.match(get('[data-m="redeem"][data-j="1"]').textContent, /Выкуп €35/);
  assert.deepEqual(writes, [key]);

  get('#tradeBtn').click();
  assert.ok(get("#confirmTrade").disabled);
  assert.equal(dialog.open, true);
  assert.match(get('#offer option[value="1"]').textContent, /Лефкара \(залог\)/);
  assert.ok(get('#receive option[value="2"]'));
  await changeControl('#offer', 1);
  await changeControl('#receive', 2);
  await changeControl('#takeCash', 900);
  const before = storage.get(key);
  get('#confirmTrade').click();
  await setImmediate();
  assert.match(get('#tradeError').textContent, /Компьютер не согласен/);
  assert.equal(dialog.open, true);
  assert.equal(storage.get(key), before);
  assert.equal(engine.state.assets[1].owner, 0);
  assert.deepEqual(writes, [key]);

  await changeControl('#partner', 2);
  assert.equal(get('#receive').value, '-1');
  assert.equal(get('#receive option[value="2"]'), null);
  assert.ok(get('#receive option[value="6"]'));
  assert.equal(get('#offer').value, '1');
  assert.equal(get('#takeCash').value, '900');
  await changeControl('#takeCash', -1);
  get('#confirmTrade').click();
  await setImmediate();
  assert.match(get('#tradeError').textContent, /Проверьте суммы/);
  assert.equal(storage.get(key), before);
  assert.deepEqual(writes, [key]);

  await changeControl('#receive', 6);
  await changeControl('#giveCash', 25);
  await changeControl('#takeCash', 10);
  assert.deepEqual(Array.from(dialog.querySelectorAll('.trade-total output'), node => node.textContent.replace(/[^0-9]/g, '')), ['1515', '1615']);
  assert.equal(storage.get(key), before);
  get('#confirmTrade').click();
  assert.equal(dialog.open, false);
  assert.equal(dialog.ownerDocument.activeElement, manage);
  assert.deepEqual(writes, [key, key]);
  const restored = await loadAdapter({ storage });
  assert.deepEqual(Array.from(restored.engine.state.players, player => player.cash), [1515, 1600, 1615]);
  assert.equal(restored.engine.state.assets[1].owner, 2);
  assert.equal(restored.engine.state.assets[1].mortgage, true);
  assert.equal(restored.engine.state.assets[6].owner, 0);

  get('#board [data-cell="1"]').click();
  assert.match(get('#dialogBody').textContent, /ВладелецВера/);
  assert.match(get('.notice').textContent, /Объект в залоге/);
  render(); // The board has replaced the button that opened the dialog.
  get('#closeDialog').click();
  assert.equal(dialog.ownerDocument.activeElement, get('#board [data-cell="1"]'));
  assert.deepEqual(writes, [key, key]);
}

{
  const state = JSON.parse(legacy);
  state.cur = 0;
  state.assets[1].owner = 0;
  state.assets[2].owner = 0;
  const { engine, get } = await loadAdapter({ storage: new Map([[key, JSON.stringify(state)]]) });
  get('#manageBtn').click();
  get('[data-m="build"][data-j="1"]').click();
  assert.equal(get('[data-m="mortgage"][data-j="2"]').disabled, true, 'Improvements lock the entire group');
  assert.equal(get('[data-m="build"][data-j="1"]').disabled, true, 'Construction remains even');
  get('[data-m="build"][data-j="2"]').click();
  get('#tradeBtn').click();
  assert.ok(get("#confirmTrade").disabled);
  assert.equal(get('#offer option[value="1"]'), null, 'Improved groups cannot be traded');
  get('#closeDialog').click();

  get('#manageBtn').click();
  get('[data-m="sell"][data-j="2"]').click();
  assert.equal(engine.state.assets[2].level, 0);
  get('[data-m="liquidate"][data-j="1"]').click();
  assert.equal(engine.state.assets[1].level, 0);
  assert.equal(engine.state.players[0].cash, 1450);
  get('[data-m="mortgage"][data-j="1"]').click();
  get('[data-m="redeem"][data-j="1"]').click();
  assert.equal(engine.state.assets[1].mortgage, false);
  assert.equal(engine.state.players[0].cash, 1445);
}

{
  const storage = new Map([[key, legacy]]);
  const { dev, get } = await loadAdapter({ storage });
  get('#rulesBtn').click();
  assert.match(get('#dialogBody').textContent, /Как играть/);
  dev.open();
  assert.equal(get('#dialog').open, true);
  assert.equal(get('#dialogBody').textContent, '');
  assert.match(get('#developerDialogBody').textContent, /Режим разработчика/);
  get('#devEnter').click();
  assert.equal(dev.isActive(), true);
  assert.match(get('#developerDialogBody').textContent, /Панель разработчика/);
  get('#devExit').click();
  assert.equal(dev.isActive(), false);
  assert.equal(get('#dialog').open, false);
  assert.equal(get('#developerDialogBody').textContent, '');
  assert.equal(storage.get(key), legacy);
}

{
  const state = JSON.parse(legacy);
  state.cur = 0;
  state.assets[1].owner = state.assets[2].owner = 0;
  const { get, engine } = await loadAdapter({ storage: new Map([[key, JSON.stringify(state)]]) });
  get('[data-cell="1"]').click();
  assert.equal(get(".rents").rows.length, 7);
  assert.equal(get(".set-progress").querySelectorAll(".filled").length, 2);
  assert.match(get(".rents .current").textContent, /€20/);
  get('.deed [data-m="build"]').click();
  assert.equal(engine.rent(1), 30);
  assert.match(get(".rents .current").textContent, /€30/);
  assert.equal(get('.deed [data-m="mortgage"]').disabled, true);
}

console.log('PASS: React setup, focus and cancellation, construction, mortgage, rejected and completed trade, inspection, and developer dialog switch.');
