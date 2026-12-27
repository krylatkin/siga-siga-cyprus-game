'use strict';
const $=s=>document.querySelector(s), money=formatMoney, esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const soundEffects = createSoundEffects();
const sfx = soundEffects.play;
let busy = false;
let actionEffects = null;
const engine = createGameEngine({
  themeConfig: SIGA_THEMES,
  onEvent(event) {
    if (event.type === 'sound') {
      if (actionEffects) actionEffects.sounds.push(event.kind);
      else sfx(event.kind);
    }
    if (event.type === 'motion' && actionEffects && event.from !== event.to) actionEffects.motions.push(event);
  },
});
const {board,groups,themes,cardData,P,living,own,groupIds,complete,color,mortgage,redeem,rent,logKind,log,advance,settle,processQueue,sendJail,move,land,drawCard,applyCard,roll,buy,startAuction,auctionStep,bankrupt,stocks,buildOK,sellOK,mortgageOK,manager,manageAllowed,tradeable,actingIndex,actingBot,aiValue,reserve,botAction}=engine;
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
let devSession=null;
const session=createLocalSession({
  getStorage:()=>localStorage,
  getState:()=>engine.state,
  isTest:()=>!!devSession,
  canPlayBot:()=>!busy&&!!engine.state&&engine.state.phase!=='won'&&actingBot()&&!dialog.open,
  playBot:()=>perform(botAction,engine.state.phase==='roll'&&!(P().jail&&(P().free>0||P().wait>=1&&P().cash>reserve(engine.state.cur)+50))),
  render:()=>render()
});
const gameText = (key, values) => translate('game:' + key, values);
const eventContent = {
  cellName,
  cardText: (deck, index, theme, field, original) => cardText(engine, deck, index, theme, field, original),
};
const formatEvent = (text, event) => eventText(text, event, translate, money, eventContent);
const tileName = index => cellName(index, engine.skin);
function fresh(names){session.cancelBot();engine.fresh(names);session.changed()}
function applyTheme(key){engine.applyTheme(key)}
function themeOptions(){return Object.keys(themes).map(k=>'<option value="'+k+'" '+(k===engine.skin?'selected':'')+'>'+esc(themeText(k, 'label'))+'</option>').join('')}
function switchTheme(next){if(busy||!engine.switchTheme(next))return false;if(!devSession)try{localStorage.setItem('siga-skin',engine.skin)}catch{}session.changed();return true}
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
        applyTheme(theme);
        fresh(players);
      } catch (error) {
        console.error('New game failed:', error);
        engine.state = previous;
        applyTheme(initialTheme);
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
  const result = engine.manageAction(kind, index);
  if (!result) return;
  if (result === 'resolved') closeDialog();
  session.changed();
  if (result === 'updated') openManage();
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
      const error = engine.executeTrade(partner, offer, receive, giveCash, takeCash, code => code);
      if (!error) {
        closeDialog();
        session.changed();
      }
      return error;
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
        bidKey: [!!devSession, state.turn, j, turn, bid, active.length].join(':'),
        property: tileName(j),
        bidder: bidder.name,
        balance: bidder.cash,
        leadingBid: leader === null ? null : { amount: bid, name: state.players[leader].name },
        minimum: bid ? bid + 5 : 10,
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
    onConfirm: () => { closeDialog(); perform(bankrupt); },
  }, opener);
}

const turnActions = {
  begin: setup,
  roll: () => perform(roll, true),
  release: () => perform(engine.release),
  free: () => perform(engine.useFree),
  buy: () => perform(buy),
  auction: () => perform(startAuction),
  next: () => perform(advance),
  card: () => perform(applyCard),
  pass: () => perform(() => auctionStep(0)),
  debtManage: opener => { sfx('click'); openManage(opener); },
  bankrupt: confirmBankruptcy,
  restart: setup,
  devBotStep: () => perform(botAction),
};

function onTurnAction(action, opener) {
  if (busy || dialog.open) return;
  turnActions[action](opener);
}

function onBid(amount) {
  if (busy || dialog.open) return;
  perform(() => {
    const { bid, turn } = engine.state.auction;
    if (!Number.isInteger(amount) || amount < (bid ? bid + 5 : 10) || amount > engine.state.players[turn].cash) {
      alert(gameText('invalidBid'));
      return false;
    }
    auctionStep(amount);
  });
}

function paintTurnPanel(dice = engine.state?.dice ?? [0, 0], rolling = false) {
  renderTurnPanel({ turn: turnView, dice, rolling, busy, formatMoney: money, onAction: onTurnAction, onBid });
}

function render(){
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
  message: formatEvent(state.message, state.messageEvent),
  phase: describeTurnPhase(state, player),
  bot: state.phase !== 'won' && actingBot() ? { name: state.players[actingIndex()].name, manual: !!devSession } : null,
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
    if (!devSession) {
      try { localStorage.setItem('siga-sound', soundEffects.enabled ? 'on' : 'off'); } catch {}
    }
    paintSound();
    if (soundEffects.enabled) {
      soundEffects.unlock();
      sfx('click');
    }
  };
}

async function perform(fn, isRoll = false) {
  if (busy) return;
  busy = true;
  session.cancelBot();
  document.body.classList.add('game-busy');
  const effects = { sounds: [], motions: [] };
  let animation;

  try {
    try {
      sfx(isRoll ? 'dice' : 'click');
      animation = createAnimationRun();
      if (isRoll && !animation.skipped()) await animateDice(animation, dice => paintTurnPanel(dice, true));
      else paintTurnPanel();
    } catch (error) {
      console.error('Could not present the action:', error);
      animation?.skip();
    }

    actionEffects = effects;
    try {
      if (fn() !== false) session.save();
    } catch (error) {
      console.error(error);
      if (engine.state) {
        engine.state.message = gameText('actionError');
        delete engine.state.messageEvent;
        session.save();
      }
      return;
    } finally {
      actionEffects = null;
    }

    try {
      for (const kind of effects.sounds) sfx(kind);
      // Keep the current action visible until movement ends, with the confirmed dice.
      paintTurnPanel();
      if (animation && !animation.skipped()) {
        for (const motion of effects.motions) {
          const player = engine.state.players[motion.player];
          if (player) {
            await animateClassicMotion(animation, boardElement, motion, boardToken(player.token),
              index => window.SigaMobile?.follow(index), () => sfx('step'));
          }
        }
      }
    } catch (error) {
      console.error('Could not present the result:', error);
    }
  } finally {
    try {
      animation?.dispose();
    } finally {
      busy = false;
      document.body.classList.remove('game-busy');
      session.refresh();
    }
  }
}
