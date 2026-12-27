'use strict';
const $=s=>document.querySelector(s), money=formatMoney, esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const soundEffects = createSoundEffects();
const sfx = soundEffects.play;
const choices = {
  animation: ['normal', 'fast', 'off'],
  speed: ['regular', 'quick', 'turbo'],
  sound: ['classic', 'soft', 'wood'],
};
const preferences = { animation: 'normal', speed: 'regular', sound: 'classic' };
try {
  const saved = JSON.parse(localStorage.getItem('siga-controls'));
  for (const [key, values] of Object.entries(choices)) {
    if (values.includes(saved?.[key])) preferences[key] = saved[key];
  }
} catch {}
soundEffects.profile = preferences.sound;
let automatic = null;
let busy = false;
let actionFailed = false;
const { perform, onEvent } = createActionRunner({
  setBusy(value) {
    busy = value;
    if (value) {
      actionFailed = false;
      session.cancelBot();
      document.body.classList.add('game-busy');
    } else document.body.classList.remove('game-busy');
  },
  sound: sfx,
  start: () => createAnimationRun(Math.min(
    {normal: 1, fast: .4, off: 0}[preferences.animation],
    automatedCommand() ? {regular: 1, quick: .35, turbo: 0}[preferences.speed] : 1,
  )),
  roll: run => animateDice(run, dice => paintTurnPanel(dice, true)),
  paint: () => paintTurnPanel(),
  move(run, motion) {
    const player = engine.state.players[motion.player];
    if (player) return animateClassicMotion(run, boardElement, motion, boardToken(player.token),
      index => window.SigaMobile?.follow(index), () => sfx('step'));
  },
  failed(error) { console.error(error); automatic = null; actionFailed = true; },
  finish: () => session.refresh(),
});
const engine = createGameEngine({ themeConfig: SIGA_THEMES, onEvent });
const {board, groups, themes, tradeable, logKind, cardData, P, living, own, color, mortgage, redeem, stocks, buildOK, sellOK, mortgageOK, manager, manageAllowed, actingIndex, actingBot} = engine;
const renderEventLog=mountEventLog($('#log'));
const renderPlayersPanel=mountPlayersPanel($('#playersPanel'));
const renderTurnPanel=mountTurnPanel($('#turnPanel'));
const boardElement = $('#board');
const paintBoard = mountClassicBoard(boardElement, inspect);
const dialog = $('#dialog');
const developerDialogBody = $('#developerDialogBody');
const renderGameDialog = mountGameDialogs($('#dialogBody'), closeDialog, money);
let dialogKind = null;
let dialogOpener = null;
let turnView=null;
const session=createLocalSession({
  getStorage:()=>localStorage,
  engine,
  canPlayBot: () => !busy && !dialog.open && !!automatedCommand(),
  botDelay: () => ({ regular: 650, quick: 240, turbo: 90 })[preferences.speed],
  playBot: () => {
    const command = automatedCommand();
    if (command) playCommand(command, command.type === 'roll' || engine.botWillRoll(command.player));
  },
  render:()=>render()
});
const gameText = (key, values) => translate('game:' + key, values);
const eventContent = {
  cellName,
  cardText: (deck, index, theme, field, original) => cardText(engine, deck, index, theme, field, original),
};
const formatEvent = (text, event) => eventText(text, event, translate, money, eventContent);
const tileName = index => cellName(index, engine.skin);
function fresh(players, theme = engine.skin) {
  if (!session.dispatch({ type: 'new', players, theme }).ok) return false;
  actionFailed = false;
  automatic = null;
  session.refresh();
  return true;
}
function themeOptions(){return Object.keys(themes).map(k=>'<option value="'+k+'" '+(k===engine.skin?'selected':'')+'>'+esc(themeText(k, 'label'))+'</option>').join('')}
function switchTheme(next){if(busy||!session.dispatch({ type: 'theme', theme: next }).ok)return false;if(!session.isTest())try{localStorage.setItem('siga-skin',engine.skin)}catch{}session.refresh();return true}
function clearDialogContent() {
  if (dialogKind === 'settings') $('#settingsBody').replaceChildren();
  else if (dialogKind === 'developer') developerDialogBody.replaceChildren();
  else if (dialogKind !== null) renderGameDialog(null);
  dialogKind = null;
}

function prepareDialog(kind, opener) {
  session.cancelBot();
  const opening = !dialog.open;
  if (opening) dialogOpener = opener ?? document.activeElement;
  // A native close event may still be pending when a new dialog opens.
  const switching = opening || dialogKind !== kind;
  if (switching) clearDialogContent();
  dialogKind = kind;
  dialog.classList.toggle('setup-dialog', kind === 'setup');
  return switching;
}

function showDialog(switching) {
  if (switching) dialog.scrollTop = 0;
  if (!dialog.open) dialog.showModal();
  else if (switching || !dialog.contains(document.activeElement) || document.activeElement.matches(':disabled')) {
    dialog.querySelector('#closeDialog, #mode')?.focus({ preventScroll: true });
  }
}

function showGameDialog(view, opener) {
  const switching = prepareDialog(view.kind, opener);
  renderGameDialog(view);
  showDialog(switching);
}

function showDeveloperDialog(markup, opener) {
  const switching = prepareDialog('developer', opener);
  developerDialogBody.innerHTML = markup;
  $('#closeDialog').onclick = closeDialog;
  showDialog(switching);
}

function closeDialog() {
  if (dialog.open) dialog.close();
}

function restoreDialogFocus() {
  let target = dialogOpener;
  dialogOpener = null;
  if (target && !target.isConnected) {
    if (target.id) target = document.getElementById(target.id);
    else if (target.dataset.cell !== undefined) target = $('#board [data-cell="' + target.dataset.cell + '"]');
    else if (target.dataset.inspect !== undefined) target = $('#owned [data-inspect="' + target.dataset.inspect + '"]');
  }
  if (target && target !== document.body && !target.matches(':disabled')) {
    target.focus({ preventScroll: true });
    if (document.activeElement === target) return;
  }
  ($('#action button:not(:disabled)') ?? $('#newBtn')).focus({ preventScroll: true });
}

function setup(opener) {
  if (busy) return;
  const previous = engine.state;
  const initialTheme = engine.skin;
  showGameDialog({
    kind: 'setup',
    restarting: !!previous,
    themes: Object.keys(themes),
    initialTheme,
    onPickToken: () => sfx('click'),
    onStart: (players, theme) => {
      try {
        if (!fresh(players, theme)) return false;
      } catch (error) {
        console.error('New game failed:', error);
        engine.restore(previous, initialTheme);
        return false;
      }
      closeDialog();
      sfx('click');
      return true;
    },
  }, opener);
}
function boardToken(index) {
  const { title, style } = tokenAppearance(index);
  return { index, title, ...style };
}

const tileIcons = {
  start: '☀️', transport: '✈️', utility: '⚡', chance: '❔', daily: '✉️',
  beach: '🏖️', tax: '💶', migration: '📋', inspect: '🛂',
};

function renderBoard(state, player) {
  const themeKey = engine.skin;
  const theme = themes[themeKey];
  const select = $('#themeSelect');
  select.value = themeKey;
  select.disabled = busy;
  paintBoard({
    themeKey,
    tint: theme.tint || '#ae835a',
    center: themeKey === 'classic' ? null : {
      brand: translate('common:brand'),
      title: themeText(themeKey, 'title'),
      atlas: theme.atlas || '',
    },
    cells: board.map((tile, index) => {
      const asset = state?.assets[index];
      const owner = asset?.owner != null ? state.players[asset.owner] : null;
      return {
        name: tileName(index),
        price: tile.p ? money(tile.p) : '',
        amount: tile.amount ? money(tile.amount) : '',
        icon: tile.type === 'property' ? theme.icon : tileIcons[tile.type] || '',
        lotColor: color(index),
        active: player?.pos === index,
        tokens: state ? state.players.filter(p => !p.dead && p.pos === index).map(p => boardToken(p.token)) : null,
        owner: owner ? {
          name: owner.name,
          color: playerTokens[owner.token]?.color,
          mortgaged: asset.mortgage,
          level: asset.level,
        } : null,
      };
    }),
  });
}
function inspect(index, opener) {
  if (busy) return;
  const tile = board[index];
  const asset = engine.state?.assets[index];
  const kind = tile.type;
  const group = kind === 'property' ? groups[tile.g] : null;
  const cell = tile.p ? {
    kind,
    price: tile.p,
    owner: asset?.owner != null ? engine.state.players[asset.owner].name : null,
    mortgage: mortgage(index),
    mortgaged: !!asset?.mortgage,
    property: group ? { rent: group[2], buildPrice: group[3] } : null,
  } : { kind, amount: tile.amount };
  showGameDialog({ kind: 'inspect', index, theme: engine.skin, color: color(index), cell }, opener);
}

function manageAction(kind, index) {
  if (busy) return;
  const result = session.dispatch({ type: 'manage', action: kind, index });
  if (!result.ok) return;
  if (result.resolved) closeDialog();
  session.refresh();
  if (!result.resolved) openManage();
}

function openManage(opener) {
  if (busy || !engine.state || !manageAllowed()) return;
  const index = manager();
  const player = engine.state.players[index];
  const { v, r } = stocks();
  showGameDialog({
    kind: 'manage',
    owner: player.name,
    balance: player.cash,
    theme: engine.skin,
    villas: v,
    resorts: r,
    properties: own(index).map(j => {
      const tile = board[j];
      const asset = engine.state.assets[j];
      const amount = asset.mortgage ? redeem(j) : mortgage(j);
      return {
        index: j,
        color: color(j),
        price: tile.p,
        level: asset.level,
        mortgage: {
          amount,
          active: asset.mortgage,
          available: asset.mortgage ? player.cash >= amount : mortgageOK(j),
        },
        buildings: tile.type === 'property' ? {
          price: groups[tile.g][3],
          canBuild: engine.state.phase !== 'debt' && buildOK(j, index),
          canSell: sellOK(j),
        } : null,
      };
    }),
    onAction: manageAction,
    onTrade: trade,
  }, opener);
}

function trade() {
  const index = manager();
  const player = engine.state.players[index];
  const others = living().filter(i => i !== index);
  if (!others.length) return;
  const properties = i => own(i).filter(tradeable).map(j => ({
    index: j,
    mortgaged: engine.state.assets[j].mortgage,
  }));
  showGameDialog({
    kind: 'trade',
    owner: player.name,
    theme: engine.skin,
    properties: properties(index),
    partners: others.map(i => ({ index: i, name: engine.state.players[i].name, properties: properties(i) })),
    onTrade: ({ partner, offer, receive, giveCash, takeCash }) => {
      const result = session.dispatch({ type: 'trade', partner, offer, receive, giveCash, takeCash });
      if (result.ok) {
        closeDialog();
        session.refresh();
      }
      return result.ok ? '' : result.error;
    },
  });
}

function describeTurnPhase(state, player) {
  switch (state.phase) {
    case 'roll':
      return { kind: 'roll', inOffice: player.jail, hasReleaseCard: player.free > 0 };
    case 'buy': {
      const price = board[player.pos].p;
      return { kind: 'buy', price, canBuy: player.cash >= price };
    }
    case 'card': {
      const { deck, idx } = state.draw;
      const [title, description] = cardData(deck, idx);
      return {
        kind: 'card', daily: deck === 'daily',
        title: eventContent.cardText(deck, idx, engine.skin, 'title', title),
        description: eventContent.cardText(deck, idx, engine.skin, 'description', description),
      };
    }
    case 'auction': {
      const { j, turn, bid, leader, active } = state.auction;
      const bidder = state.players[turn];
      return {
        kind: 'auction',
        bidKey: [session.isTest(), state.turn, j, turn, bid, active.length].join(':'),
        property: tileName(j),
        bidder: bidder.name,
        balance: bidder.cash,
        leadingBid: leader === null ? null : { amount: bid, name: state.players[leader].name },
        minimum: engine.minimumBid(bid),
      };
    }
    case 'debt': {
      const { from, amount, why, details } = state.queue[0];
      return {
        kind: 'debt', debtor: state.players[from].name, amount,
        reason: reasonText(why, details, engine.skin, translate, eventContent),
      };
    }
    case 'won':
      return { kind: 'won', winner: state.players[living()[0]].name };
    case 'end':
      return { kind: 'end' };
    default:
      return null;
  }
}

function confirmBankruptcy(opener) {
  sfx('click');
  showGameDialog({
    kind: 'bankruptcy',
    onConfirm: () => { closeDialog(); playCommand({ type: 'bankrupt' }); },
  }, opener);
}

const turnActions = {
  begin: setup,
  debtManage: opener => { sfx('click'); openManage(opener); },
  bankrupt: confirmBankruptcy,
  restart: setup,
  devBotStep: () => playCommand({ type: 'bot' }),
};

function onTurnAction(action, opener) {
  if (busy || dialog.open) return;
  if (Object.hasOwn(turnActions, action)) turnActions[action](opener);
  else playCommand({ type: action }, action === 'roll');
}

function onBid(amount) {
  if (busy || dialog.open) return;
  playCommand({ type: 'bid', amount });
}

function playCommand(command, isRoll = false) {
  return perform(() => {
    const result = session.dispatch(command);
    if (!result.ok && result.error === 'invalidBid') alert(gameText('invalidBid'));
  }, isRoll);
}

function paintTurnPanel(dice = engine.state?.dice ?? [0, 0], rolling = false) {
  renderTurnPanel({ turn: turnView, dice, rolling, busy, formatMoney: money, onAction: onTurnAction, onBid });
}

function render(){
paintControls();
$('#saveStatus').textContent=gameText('save.' + session.saveStatus);
renderEventLog({entries:engine.state?.log??null,classifyLegacyEntry:logKind,formatEntry:formatEvent});
const state=engine.state;
renderPlayersPanel({
  roster:state?{
    players:state.players.map(({name,token,cash,bot,dead,jail,free},i)=>({name,token,cash,bot,dead,jail,free,ownedCount:own(i).length})),
    currentIndex:state.cur,
    activeCount:living().length
  }:null,
  formatMoney:money
});
const player = state ? P() : null;
renderBoard(state, player);
window.SigaMobile?.onRender(player?.pos ?? null);
turnView = player ? {
  player: { name: player.name, token: player.token, bot: player.bot, cash: player.cash, location: tileName(player.pos) },
  message: actionFailed ? gameText('actionError') : formatEvent(state.message, state.messageEvent),
  phase: describeTurnPhase(state, player),
  bot: automatedCommand() ? { name: state.players[actingIndex()].name, manual: session.isTest() } : null,
} : null;
paintTurnPanel();

if (!state) {
  $('#round').textContent = translate('common:newParty');
  $('#owned').innerHTML = '<p class="muted">' + esc(gameText('ownedBeforeStart')) + '</p>';
  $('#manageBtn').disabled = true;
  return;
}
$('#round').textContent = gameText('round', { round: state.round, turn: state.turn });
let m=manager();$('#owned').innerHTML=own(m).length?'<div class="ownedlist">'+own(m).map(j=>'<button class="chip" data-inspect="'+j+'" style="--c:'+color(j)+'">'+esc(tileName(j))+(engine.state.assets[j].mortgage?' 🔒':engine.state.assets[j].level?' · '+engine.state.assets[j].level:'')+'</button>').join('')+'</div>':'<p class="muted">' + esc(gameText('ownedEmpty')) + '</p>';document.querySelectorAll('[data-inspect]').forEach(b=>b.onclick=()=>inspect(+b.dataset.inspect,b));$('#manageBtn').disabled=!manageAllowed()||actingBot()||busy;}
function paintSound() {
  const button = $('#soundBtn');
  button.textContent = translate(soundEffects.enabled ? 'common:soundOn' : 'common:soundOff');
  button.setAttribute('aria-pressed', String(soundEffects.enabled));
}

function initSound() {
  paintSound();
  document.addEventListener('pointerdown', soundEffects.unlock, { passive: true });
  document.addEventListener('keydown', soundEffects.unlock);
  $('#soundBtn').onclick = () => {
    soundEffects.enabled = !soundEffects.enabled;
    if (!session.isTest()) {
      try { localStorage.setItem('siga-sound', soundEffects.enabled ? 'on' : 'off'); } catch {}
    }
    paintSound();
    if (soundEffects.enabled) {
      soundEffects.unlock();
      sfx('click');
    }
  };
}

function defaultAction() {
  const state = engine.state;
  if (!state || actingBot()) return null;
  if (state.phase === 'roll' && !P().jail) return 'roll';
  return state.phase === 'end' ? 'next' : null;
}

function automatedCommand() {
  if (!engine.state || engine.state.phase === 'won') return null;
  if (actingBot()) return { type: 'bot' };
  if (!automatic || session.isTest() || automatic.player !== actingIndex()) return null;
  if (automatic.mode === 'full') return { type: 'delegate', player: automatic.player };
  const type = defaultAction();
  return type ? { type } : null;
}

const controlsText = (key, values) => gameText('controls.' + key, values);
function paintControls() {
  const state = engine.state;
  if (automatic && (session.isTest() || state?.phase === 'won' || !state?.players[automatic.player] ||
      state.players[automatic.player].dead)) automatic = null;
  const stop = $('#stopAuto');
  stop.hidden = !automatic;
  if (automatic) stop.textContent = controlsText('stop', { replace: { player: state.players[automatic.player].name }, nest: false });
  $('#keyHint').hidden = !!automatic || !defaultAction();
  $('#settingsBtn').disabled = session.isTest();
}

function stopAutomatic() {
  if (!automatic) return;
  automatic = null;
  session.cancelBot();
  if (busy) paintControls();
  else session.refresh();
}

function openControls(opener) {
  if (session.isTest() || dialog.open || !engine.state) return;
  const switching = prepareDialog('settings', opener);
  const humans = living().filter(i => !engine.state.players[i].bot);
  const player = automatic?.player ?? (humans.includes(actingIndex()) ? actingIndex() : humans[0]);
  const mode = automatic?.mode ?? 'manual';
  const option = (value, label, selected) =>
    '<option value="' + value + '"' + (value === selected ? ' selected' : '') + '>' + esc(label) + '</option>';
  function select(key, options, selected) {
    return '<label>' + esc(controlsText(key)) + '<select id="pref-' + key + '">' +
      options.map(value => option(value, controlsText(value), selected)).join('') + '</select></label>';
  }
  $('#settingsBody').innerHTML = '<div class="head"><h2 id="dialogTitle">' + esc(controlsText('title')) +
    '</h2><button class="close" id="closeDialog" aria-label="' + esc(translate('common:close')) + '">×</button></div>' +
    '<div class="play-settings">' +
    select('animation', choices.animation, preferences.animation) +
    select('speed', choices.speed, preferences.speed) +
    select('sound', [...choices.sound, 'mute'], soundEffects.enabled ? preferences.sound : 'mute') +
    (humans.length ? '<div class="auto-options">' +
      select('auto', ['manual','simple','full'], mode) +
      '<label id="autoPlayer">' + esc(controlsText('player')) + '<select id="pref-player">' +
      humans.map(i => option(i, engine.state.players[i].name, player)).join('') +
      '</select></label><p id="autoHelp" aria-live="polite"></p></div>' : '') +
    '<p class="muted">' + esc(controlsText('help')) + '</p><button id="applyControls" class="wide">' +
    esc(controlsText('done')) + '</button></div>';
  $('#closeDialog').onclick = closeDialog;
  const auto = $('#pref-auto');
  if (auto) {
    auto.onchange = () => {
      $('#autoPlayer').hidden = auto.value === 'manual';
      $('#autoHelp').textContent = controlsText(auto.value + 'Help');
    };
    auto.onchange();
  }
  for (const key of Object.keys(choices)) {
    $('#pref-' + key).onchange = event => {
      const value = event.target.value;
      if (value !== 'mute') preferences[key] = value;
      if (key === 'sound') {
        soundEffects.profile = preferences.sound;
        soundEffects.enabled = value !== 'mute';
        paintSound();
        soundEffects.unlock();
        sfx('dice');
      }
      try {
        localStorage.setItem('siga-controls', JSON.stringify(preferences));
        if (key === 'sound') localStorage.setItem('siga-sound', soundEffects.enabled ? 'on' : 'off');
      } catch {}
    };
  }
  $('#applyControls').onclick = () => {
    automatic = auto && auto.value !== 'manual' ? { mode: auto.value, player: +$('#pref-player').value } : null;
    const action = defaultAction();
    if (automatic) dialogOpener = $('#stopAuto');
    else if (action) dialogOpener = $('#' + action);
    closeDialog();
    if (!busy) render();
    else paintControls();
  };
  showDialog(switching);
}

function initControls() {
  $('#settingsBtn').onclick = event => openControls(event.currentTarget);
  $('#stopAuto').onclick = stopAutomatic;
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
        event.shiftKey || dialog.open) return;
    if (event.key === 'Escape') return stopAutomatic();
    if (event.key !== ' ' && event.key !== 'Enter') return;
    if (event.target.closest?.('input, textarea, select, [contenteditable], a[href]')) return;
    if (event.repeat || busy) {
      if (!event.target.closest?.('button') || event.repeat) event.preventDefault();
      return;
    }
    if (event.target.closest?.('button, [role="button"]') || automatedCommand()) return;
    const action = defaultAction();
    if (!action) return;
    event.preventDefault();
    onTurnAction(action);
  });
}
