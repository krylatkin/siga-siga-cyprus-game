'use strict';
const $=s=>document.querySelector(s), money=formatMoney, esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const soundEffects = createSoundEffects();
const sfx = soundEffects.play;
const choices = {
  quality: ['autoQuality','eco','medium','high','ultra'],
  graphics: ['classic', '2d', '2.5d', '3d'],
  weather: ['clearSky', 'drizzle', 'shower'],
  daylight: ['cycle', 'morning', 'daytime', 'sunset', 'nightfall'],
  diceColor: ['ivory', 'lagoon', 'coral', 'onyx'],
  animation: ['normal', 'fast', 'off'],
  speed: ['regular', 'quick', 'turbo'],
  ambience: ['silentIsland', 'adaptive', 'surf', 'rain', 'crickets'],
  sound: ['classic', 'soft', 'wood'],
};
const preferences = { quality: 'autoQuality', ambience: 'silentIsland', ambienceVolume: 35, weather: 'clearSky', daylight: 'cycle', diceColor: 'ivory', volume: 100, follow: true, cinematic: true, ambient: true, effects: true, graphics: 'classic', animation: 'normal', speed: 'regular', sound: 'classic' };
try {
  const saved = JSON.parse(localStorage.getItem('siga-controls'));
  for (const key of ['volume', 'ambienceVolume']) {
    if (Number.isInteger(saved?.[key]) && saved[key] >= 0 && saved[key] <= 100) preferences[key] = saved[key];
  }
  for (const key of ['follow', 'ambient', 'effects', 'cinematic']) if (typeof saved?.[key] === 'boolean') preferences[key] = saved[key];
  for (const [key, values] of Object.entries(choices)) {
    if (values.includes(saved?.[key])) preferences[key] = saved[key];
  }
} catch {}
soundEffects.volume = preferences.volume;
soundEffects.ambienceVolume = preferences.ambienceVolume;
document.body.dataset.ambient = String(preferences.ambient);
document.body.dataset.diceColor = preferences.diceColor;
document.body.dataset.weather = preferences.weather;
soundEffects.profile = preferences.sound;
let automatic = null;
let busy = false;
let currentAnimation;
const gameEffects = createGameEffects(document, money);
let pendingEvents;

function dispatchWithEffects(command) {
  const scale = currentAnimation
    ? (currentAnimation.skipped() ? 0 : currentAnimation.scale)
    : { normal: 1, fast: .4, off: 0 }[preferences.animation];
  const before = preferences.effects && scale && engine.state && snapshotEvents(engine.state);
  const result = session.dispatch(command);
  if (result.ok && before) pendingEvents = { before, scale };
  return result;
}

function presentEvents() {
  const events = pendingEvents;
  pendingEvents = null;
  if (events && engine.state) gameEffects.show(events.before, engine.state, events.scale, preferences.cinematic);
}

function clearEvents() {
  pendingEvents = null;
  gameEffects.clear();
}

let actionFailed = false;
const { perform, onEvent } = createActionRunner({
  setBusy(value) {
    busy = value;
    if (value) {
      gameEffects.stopCamera();
      actionFailed = false;
      session.cancelBot();
      document.body.classList.add('game-busy');
    } else document.body.classList.remove('game-busy');
  },
  sound: sfx,
  start: () => currentAnimation = createAnimationRun(Math.min(
    {normal: 1, fast: .4, off: 0}[preferences.animation],
    automatedCommand() ? {regular: 1, quick: .35, turbo: 0}[preferences.speed] : 1,
  )),
  afterRoll(run) {
    return sea?.roll(run, engine.state.dice);
  },
  roll(run) {
    if (sea) return Promise.resolve();
    document.body.style.setProperty("--roll-duration", (375 * run.scale) + "ms");
    return animateDice(run, dice => paintTurnPanel(dice, true));
  },
  paint: () => paintTurnPanel(),
  move(run, motion) {
    const player = engine.state.players[motion.player];
    if (player && sea) return sea.move(run, motion, player.token,
      index => window.SigaMobile?.follow(index), () => sfx('step'));
    if (player) return animateClassicMotion(run, boardElement, motion, boardToken(player.token),
      index => window.SigaMobile?.follow(index), () => sfx('step'));
  },
  failed(error) { console.error(error); automatic = null; actionFailed = true; },
  finish() {
    currentAnimation = null;
    session.refresh();
    presentEvents();
    if (dialog.open && dialogKind === 'menu') openMenu();
  },
});
const engine = createGameEngine({ themeConfig: SIGA_THEMES, onEvent });
const {board, groups, themes, tradeable, logKind, cardData, P, living, own, color, mortgage, redeem, stocks, buildOK, sellOK, mortgageOK, manager, manageAllowed, actingIndex, actingBot} = engine;
const renderEventLog=mountEventLog($('#log'));
const renderPlayersPanel=mountPlayersPanel($('#playersPanel'));
const renderTurnPanel=mountTurnPanel($('#turnPanel'));
const boardElement = $('#board');
const paintBoard = mountBoard(boardElement, inspect);
const dialog = $('#dialog');
const developerDialogBody = $('#developerDialogBody');
const renderGameDialog = mountGameDialogs($('#dialogBody'), closeDialog, money);
let dialogKind = null;
let returnToMenu = false;

function openMenu(opener) {
  if (session.isTest()) return;
  clearEvents();
  currentAnimation?.skip();
  returnToMenu = false;
  const state = engine.state;
  const actor = state && state.players[actingIndex() ?? state.cur];
  showGameDialog({
    kind: 'menu',
    game: actor ? { round: state.round, turn: state.turn, name: actor.name, token: actor.token } : null,
    onNew: () => setup(),
    onSettings: () => openControls(),
    onRules: () => showGameDialog({ kind: 'rules', rules: engine.state?.rules }),
  }, opener);
}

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
  cardText: (deck, index, theme, field, original) => {
    const rule = engine.cards[deck]?.[index];
    if (engine.state?.rules && field === 'description' && rule?.[2] === 'goto' && rule[3] === 0)
      return gameText('payday', { amount: money(engine.state.rules.salary) });
    return cardText(engine, deck, index, theme, field, original);
  },
};
const formatEvent = (text, event) => eventText(text, event, translate, money, eventContent);
const tileName = index => cellName(index, engine.skin);
function fresh(players, theme = engine.skin, rules) {
  if (!session.dispatch({ type: 'new', players, theme, rules }).ok) return false;
  ownerFilter.value = '';
  actionFailed = false;
  automatic = null;
  session.refresh();
  return true;
}
function themeOptions(){return Object.keys(themes).map(k=>'<option value="'+k+'" '+(k===engine.skin?'selected':'')+'>'+esc(themeText(k, 'label'))+'</option>').join('')}
function switchTheme(next){if(busy||!session.dispatch({ type: 'theme', theme: next }).ok)return false;if(!session.isTest())try{localStorage.setItem('siga-skin',engine.skin)}catch{}session.refresh();return true}
function clearDialogContent() {
  if (dialogKind === 'developer') developerDialogBody.replaceChildren();
  else if (dialogKind !== null) renderGameDialog(null);
  dialogKind = null;
}

function prepareDialog(kind, opener) {
  session.cancelBot();
  const opening = !dialog.open;
  if (opening) dialogOpener = opener ?? document.activeElement;
  // A native close event may still be pending when a new dialog opens.
  returnToMenu = !opening && dialogKind === 'menu' && kind !== 'menu';
  dialog.classList.toggle('menu-dialog', kind === 'menu');
  dialog.classList.toggle('settings-dialog', kind === 'settings');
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
    dialog.querySelector('#resumeGame, #menuNew, #closeDialog, #mode')?.focus({ preventScroll: true });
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
  if (returnToMenu) return openMenu();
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
    onStart: (players, theme, rules) => {
      try {
        if (!fresh(players, theme, rules)) return false;
      } catch (error) {
        console.error('New game failed:', error);
        engine.restore(previous, initialTheme);
        return false;
      }
      returnToMenu = false;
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

const ownerFilter = $('#ownerFilter');
function highlightOwner() {
  const id = ownerFilter.value;
  boardElement.querySelectorAll('.lot').forEach(tile => {
    tile.classList.toggle('owner-highlight', !!id && tile.dataset.owner === id);
    tile.classList.toggle('other-owner', !!id && tile.dataset.owner !== id);
  });
}
ownerFilter.onchange = highlightOwner;

function lotPreview(tile, index, asset, owner) {
  if (!tile.p || preferences.graphics === 'classic') return '';
  const label = key => translate('dialogs:inspect.' + key);
  const lines = [
    label('price') + ' · ' + money(tile.p),
    label('owner') + ' · ' + (owner?.name ?? label('bank')),
  ];
  if (tile.type === 'property') {
    lines.unshift(translate('board:groups.' + tile.g));
    if (!asset?.mortgage) lines.push((owner ? translate('dialogs:rentTable') : label('regularRent')) +
      ' · ' + money(owner ? engine.rent(index) : engine.rentSchedule(index)[0]));
  }
  if (asset?.mortgage) lines.push(label('mortgaged'));
  return lines.join('\n');
}

function updateIslandSound() {
  const scene = preferences.ambience;
  const adaptive = preferences.weather !== 'clearSky' ? 'rain' :
    boardElement.dataset.time === 'nightfall' ? 'crickets' : 'surf';
  soundEffects.ambience = scene === 'silentIsland' ? 'off' : scene === 'adaptive' ? adaptive : scene;
}

function paintDaylight() {
  const round = engine.state?.round ?? 1;
  boardElement.dataset.time = preferences.daylight === 'cycle'
    ? choices.daylight[1 + Math.floor((round - 1) / 3) % 4]
    : preferences.daylight;
  updateIslandSound();
}

let sea, loadingSea;
function seaFailed() {
  changeGraphics('classic');
  alert(controlsText('graphicsError'));
}

function paintSea(snapshot) {
  if (preferences.graphics !== '3d') {
    loadingSea = undefined;
    sea?.dispose();
    sea = undefined;
    return;
  }
  if (sea) {
    sea.configure(preferences);
    return sea.paint(snapshot);
  }
  if (loadingSea) return;
  const request = loadingSea = loadSea();
  request.then(({ mountSea }) => {
    if (request !== loadingSea) return;
    sea = mountSea(boardElement, seaFailed);
    renderBoard(engine.state, engine.state ? P() : null);
  }).catch(() => {
    if (request === loadingSea) seaFailed();
  });
}

// Landmark identities follow the original Cyprus theme.
function landmarkView(index, asset) {
  if ((index !== 15 && index < 30) || preferences.graphics !== '3d' || engine.skin !== 'classic') return;
  const owned = asset?.owner != null;
  const level = asset?.level ?? 0;
  const full = owned && board[index].type === 'property' && engine.complete(board[index].g, asset.owner);
  if(!board[index].p) return {status:'event',level:0,full:false,label:''};
  const status = !owned ? 'free' : asset.mortgage ? 'mortgage' : level === 5 ? 'resort'
    : level ? 'villa' + level : full ? 'group' : 'owned';
  const label = !owned ? translate('dialogs:paphos.free')
    : asset.mortgage ? translate('dialogs:manage.mortgaged')
    : level === 5 ? translate('dialogs:manage.resort')
    : level ? translate('dialogs:manage.villas', {count: level}, level)
    : full ? translate('dialogs:inspect.fullGroup') + ' ×2' : '';
  return { status, label, full, level, current: owned ? engine.rent(index) : null, redeem: redeem(index),
    next: full && level < 5 ? engine.rentSchedule(index)[level + 2] : null };
}

function renderBoard(state, player) {
  paintDaylight();
  const themeKey = engine.skin;
  const theme = themes[themeKey];
  const select = $('#themeSelect');
  select.value = themeKey;
  select.disabled = busy;
  const snapshot = {
    dice: state?.dice ?? [0,0],
    activeToken: state && state.phase !== 'won' ? state.players[actingIndex()]?.token : null,
    brand: translate('common:brand'),
    subtitle: themeText(themeKey, 'title'),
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
        kind: tile.type,
        landmark: landmarkView(index, asset),
        preview: lotPreview(tile, index, asset, owner),
        group: tile.type === 'property' ? tile.g : undefined,
        name: tileName(index),
        price: tile.p ? money(tile.p) : '',
        amount: tile.amount ? money(tile.amount) : '',
        icon: tile.type === 'property' ? theme.icon : tileIcons[tile.type] || '',
        lotColor: color(index),
        active: player?.pos === index,
        tokens: state ? state.players.filter(p => !p.dead && p.pos === index).map(p => boardToken(p.token)) : null,
        owner: owner ? {
          id: asset.owner,
          name: owner.name,
          color: playerTokens[owner.token]?.color,
          mortgaged: asset.mortgage,
          level: asset.level,
        } : null,
      };
    }),
  };
  try {
    if (preferences.graphics === '2.5d' && window.CSS && !CSS.supports('transform', 'perspective(1px) rotateX(1deg)')) {
      throw new Error('CSS perspective unavailable');
    }
    paintBoard(snapshot, preferences.graphics === '3d' && !sea ? '2d' : preferences.graphics);
    paintSea(snapshot);
  } catch (error) {
    if (preferences.graphics === 'classic') throw error;
    console.error(error);
    preferences.graphics = 'classic';
    paintSea(snapshot);
    paintBoard(snapshot, 'classic');
    alert(controlsText('graphicsError'));
  }
  ownerFilter.hidden = preferences.graphics === 'classic' || !state;
  const selected = ownerFilter.value;
  ownerFilter.replaceChildren(new Option(gameText('allOwners'), ''));
  if (!ownerFilter.hidden) {
    state.players.forEach((p, index) => {
      if (!p.dead && own(index).length) ownerFilter.add(new Option(p.name, String(index)));
    });
    ownerFilter.value = selected;
    if (ownerFilter.selectedIndex < 0) ownerFilter.selectedIndex = 0;
    ownerFilter.disabled = ownerFilter.options.length === 1;
    highlightOwner();
  }
  document.body.dataset.graphics = preferences.graphics;
  document.body.dataset.animation = preferences.animation;
  document.querySelectorAll('.graphics button').forEach(button =>
    button.setAttribute('aria-pressed', String(preferences.graphics === button.dataset.mode)));
}

function changeGraphics(mode) {
  if (!choices.graphics.includes(mode) || preferences.graphics === mode) return;
  clearEvents();
  currentAnimation?.skip();
  preferences.graphics = mode;
  renderBoard(engine.state, engine.state ? P() : null);
  if (!session.isTest()) {
    try { localStorage.setItem('siga-controls', JSON.stringify(preferences)); } catch {}
  }
}

function managedProperty(j, index) {
  const player = engine.state.players[index];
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
}

function inspect(index, opener) {
  if (busy) return;
  const tile = board[index];
  const asset = engine.state?.assets[index];
  const kind = tile.type;
  const group = kind === 'property' ? groups[tile.g] : null;
  const owner = asset?.owner;
  const ids = group ? engine.groupIds(tile.g) : [];
  const canAct = !!engine.state && !actingBot() && !automatedCommand();
  const canBuy = canAct && engine.state.phase === 'buy' && P().pos === index;
  const landmark = landmarkView(index, asset);
  const cell = tile.p ? {
    kind,
    price: tile.p,
    landmark,
    owner: asset?.owner != null ? engine.state.players[asset.owner].name : null,
    mortgage: mortgage(index),
    mortgaged: !!asset?.mortgage,
    ownerColor: owner != null ? playerTokens[engine.state.players[owner].token]?.color : undefined,
    property: group ? {
      group: tile.g, rents: engine.rentSchedule(index), buildPrice: group[3],
      current: owner != null && !asset.mortgage ? engine.rent(index) : null,
      total: ids.length,
      owned: ids.filter(j => engine.state?.assets[j].owner === (owner ?? engine.state?.cur)).length,
    } : null,
    managed: canAct && manageAllowed() && owner === manager() ? managedProperty(index, owner) : null,
    onAction: manageAction,
    purchase: canBuy ? {
      auctions: engine.state.rules?.auctions !== false,
      affordable: P().cash >= tile.p,
      choose(type) { closeDialog(); playCommand({ type }); },
    } : null,
  } : { kind, amount: kind === 'start' ? (engine.state?.rules?.salary ?? 200) : tile.amount };
  const viewer = landmark ? sea?.viewer?.(index) : undefined;
  showGameDialog({ kind: 'inspect', index, theme: engine.skin, color: color(index), cell, viewer }, opener);
}

function manageAction(kind, index) {
  if (busy) return;
  const result = dispatchWithEffects({ type: 'manage', action: kind, index });
  if (!result.ok) return;
  if (result.resolved) closeDialog();
  session.refresh();
  if (!result.resolved) {
    if (dialogKind === 'inspect') inspect(index);
    else openManage();
  }
  presentEvents();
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
    properties: own(index).map(j => managedProperty(j, index)),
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
    price: board[j].p,
    color: color(j),
    mortgaged: engine.state.assets[j].mortgage,
  }));
  showGameDialog({
    kind: 'trade',
    cash: player.cash,
    debt: engine.state.phase === 'debt',
    owner: player.name,
    theme: engine.skin,
    properties: properties(index),
    partners: others.map(i => ({ index: i, name: engine.state.players[i].name, cash: engine.state.players[i].cash, properties: properties(i) })),
    onTrade: ({ partner, offer, receive, giveCash, takeCash }) => {
      const result = dispatchWithEffects({ type: 'trade', partner, offer, receive, giveCash, takeCash });
      if (result.ok) {
        closeDialog();
        session.refresh();
        presentEvents();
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
      return { kind: 'buy', auctions: state.rules?.auctions !== false, price, canBuy: player.cash >= price };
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
        price: board[j].p,
        color: color(j),
        bidders: active.map(id => ({
          name: state.players[id].name, current: id === turn, leading: id === leader,
        })),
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
      return { kind: 'won', winner: state.players[state.winner ?? living()[0]].name };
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
    const result = dispatchWithEffects(command);
    if (result.ok && isRoll && preferences.graphics !== 'classic' && preferences.effects &&
        currentAnimation && !currentAnimation.skipped() && engine.state.dice[0] === engine.state.dice[1]) {
      $('#dice').animate?.([
        { filter: 'none' },
        { filter: 'drop-shadow(0 0 9px #f4a91d)', transform: 'scale(1.09)' },
        { filter: 'none' },
      ], 680 * currentAnimation.scale);
    }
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
    players: portfolios(state, engine),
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
  message: actionFailed ? gameText('actionError') :
    state.phase === 'buy' && state.rules?.auctions === false
      ? gameText('directBuy', { amount: money(board[player.pos].p) })
      : formatEvent(state.message, state.messageEvent),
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
$('#round').textContent = gameText('round', { round: state.round, turn: state.turn }) + (state.rules?.rounds ? ' · ' + translate('rules:limit', { rounds: state.rules.rounds }) : '');
let m=manager();$('#owned').innerHTML=own(m).length?'<div class="ownedlist">'+own(m).map(j=>'<button class="chip" data-inspect="'+j+'" style="--c:'+color(j)+'">'+esc(tileName(j))+(engine.state.assets[j].mortgage?' 🔒':engine.state.assets[j].level?' · '+engine.state.assets[j].level:'')+'</button>').join('')+'</div>':'<p class="muted">' + esc(gameText('ownedEmpty')) + '</p>';document.querySelectorAll('[data-inspect]').forEach(b=>b.onclick=()=>inspect(+b.dataset.inspect,b));$('#manageBtn').disabled=!manageAllowed()||actingBot()||busy;}
function paintSound() {
  const button = $('#soundBtn');
  button.textContent = translate(soundEffects.enabled ? 'common:soundOn' : 'common:soundOff');
  button.setAttribute('aria-pressed', String(soundEffects.enabled));
}

function initSound() {
  const visibility = () => { soundEffects.islandVisible = document.visibilityState !== 'hidden'; };
  document.addEventListener('visibilitychange', visibility);
  visibility();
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
  if (automatic) stop.textContent = controlsText('stop', { player: state.players[automatic.player].name });
  $('#keyHint').hidden = !!automatic || !defaultAction();
  $('#menuBtn').disabled = session.isTest();
  $('#settingsBtn').disabled = session.isTest();
  document.querySelectorAll('.graphics button').forEach(button => { button.disabled = session.isTest(); });
}

function stopAutomatic() {
  if (!automatic) return;
  automatic = null;
  session.cancelBot();
  if (busy) paintControls();
  else session.refresh();
}

function openControls(opener) {
  if (session.isTest() || (dialog.open && dialogKind !== 'menu')) return;
  const humans = engine.state && engine.state.phase !== 'won' ? living().filter(i => !engine.state.players[i].bot) : [];
  showGameDialog({
    kind: 'settings',
    choices: { ...choices, sound: [...choices.sound, 'mute'] },
    initial: { ...preferences, sound: soundEffects.enabled ? preferences.sound : 'mute' },
    humans: humans.map(id => ({ id, name: engine.state.players[id].name })),
    player: automatic?.player ?? (humans.includes(actingIndex()) ? actingIndex() : humans[0]),
    mode: automatic?.mode ?? 'manual',
    onPreview() { soundEffects.unlock(); sfx('dice'); },
    onPreference(key, value) {
      if (key === 'volume' || key === 'ambienceVolume') soundEffects[key] = value;
      if ((key === 'effects' && !value) || (key === 'animation' && value === 'off')) clearEvents();
      if (key === 'diceColor' || key === 'weather') document.body.dataset[key] = value;
      if (key === 'ambient') document.body.dataset.ambient = String(value);
      if (key === 'graphics') return changeGraphics(value);
      if (key === 'animation') document.body.dataset.animation = value;
      if (value !== 'mute') preferences[key] = value;
      if (key === 'daylight') paintDaylight();
      if (['quality','daylight','ambient','animation','cinematic'].includes(key)) sea?.configure(preferences);
      if (key === 'weather' || key === 'ambience') updateIslandSound();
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
    },
    onApply(mode, player) {
      automatic = mode !== 'manual' && humans.includes(player) ? { mode, player } : null;
      const action = defaultAction();
      if (!returnToMenu && automatic) dialogOpener = $('#stopAuto');
      else if (!returnToMenu && action) dialogOpener = $('#' + action);
      closeDialog();
      if (!busy) render();
      else paintControls();
    },
  }, opener);
}

function initControls() {
  document.querySelectorAll('.graphics button').forEach(button => {
    button.onclick = () => { if (!session.isTest()) changeGraphics(button.dataset.mode); };
  });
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
