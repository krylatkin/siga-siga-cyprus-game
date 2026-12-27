'use strict';
const $=s=>document.querySelector(s), money=formatMoney, esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const engine=createGameEngine({themeConfig:SIGA_THEMES,onEvent:e=>{if(e.type==='sound')sfx(e.kind);if(e.type==='motion')recordMotion(e.player,e.from,e.to,e.distance)}});
const {board,groups,themes,cardData,P,living,own,groupIds,complete,color,mortgage,redeem,rent,logKind,log,advance,settle,processQueue,sendJail,move,land,drawCard,applyCard,roll,buy,startAuction,auctionStep,bankrupt,stocks,buildOK,sellOK,mortgageOK,manager,manageAllowed,tradeable,actingIndex,actingBot,aiValue,reserve,botAction}=engine;
const renderEventLog=mountEventLog($('#log'));
const renderPlayersPanel=mountPlayersPanel($('#playersPanel'));
const renderTurnPanel=mountTurnPanel($('#turnPanel'));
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
function tokenHTML(i,size=''){
  const {title,style:{backgroundPosition,borderColor}}=tokenAppearance(i);
  return '<span class="token '+size+'" data-token="'+i+'" style="background-position:'+backgroundPosition+';border-color:'+borderColor+'" title="'+esc(title)+'"></span>';
}
function tileRect(j){let corner=15.4,step=(100-2*corner)/9;if(j===0)return [0,100-corner,corner,corner];if(j===10)return [100-corner,100-corner,corner,corner];if(j===20)return [100-corner,0,corner,corner];if(j===30)return [0,0,corner,corner];let side=Math.floor(j/10),n=j%10-1;if(side===0)return [corner+n*step,100-corner,step,corner];if(side===1)return [100-corner,100-corner-(n+1)*step,corner,step];if(side===2)return [100-corner-(n+1)*step,0,step,corner];return [0,corner+n*step,corner,step]}
function renderBoard(){
  let el=$('#board'),t=themes[engine.skin],custom=engine.skin!=='classic';
  el.dataset.skin=engine.skin;
  let select=$('#themeSelect');if(select){select.value=engine.skin;select.disabled=busy}
  let center=$('#themeCenter');if(center){center.hidden=!custom;center.style.backgroundPosition=t.atlas||'';center.innerHTML=custom?'<div class="theme-title"><strong>'+esc(translate('common:brand'))+'</strong><span>'+esc(themeText(engine.skin, 'title'))+'</span></div>':''}
  el.querySelectorAll('.tile').forEach(e=>e.remove());
  board.forEach((b,j)=>{
    let [x,y,w,h]=tileRect(j),a=engine.state?.assets[j],button=document.createElement('button');
    button.className='tile'+(custom?' skin-tile '+(j%10===0?'corner':Math.floor(j/10)%2===0?'vertical':'horizontal'):'')+(engine.state&&P().pos===j?' active':'');
    button.style.cssText='left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%;--lot:'+color(j)+';--theme:'+(t.tint||'#ae835a');
    const name = tileName(j);
    button.title=name+(b.p?' · '+money(b.p):'');button.setAttribute('aria-label',button.title);
    button.dataset.cell = j;
    button.onclick = () => inspect(j, button);
    let html='';
    if(custom){
      let icon=b.type==='property'?t.icon:({start:'☀️',transport:'✈️',utility:'⚡',chance:'❔',daily:'✉️',beach:'🏖️',tax:'💶',migration:'📋',inspect:'🛂'}[b.type]||'');
      html='<span class="skin-label"><span class="skin-icon">'+icon+'</span><strong>'+esc(name)+'</strong><small>'+(b.p?money(b.p):b.amount?money(b.amount):'')+'</small></span>';
    }
    if(engine.state){let tokens=engine.state.players.filter(p=>!p.dead&&p.pos===j).map(p=>tokenHTML(p.token,'tiny')).join('');html+='<span class="markers">'+tokens+'</span>'+(a.owner!==null?'<span class="owner" style="background:'+playerTokens[engine.state.players[a.owner].token]?.color+'">'+(a.mortgage?'🔒 ':a.level===5?'★ ':a.level?'⌂'+a.level+' ':'')+esc(engine.state.players[a.owner].name)+'</span>':'')}
    button.innerHTML=html;el.append(button)
  })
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
renderBoard();
const player = state ? P() : null;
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
/* Sound effects, animated movement and computer opponents. */
let busy=false, captureMotion=false, motions=[], audioCtx=null, soundOn=true, unlocked=false;
function paintSound(){
  const b=$('#soundBtn');b.textContent=translate(soundOn ? 'common:soundOn' : 'common:soundOff');b.setAttribute('aria-pressed',String(soundOn));
}
function initSound(){
  paintSound();
  document.addEventListener('pointerdown',unlockSound,{passive:true});document.addEventListener('keydown',unlockSound);
  $('#soundBtn').onclick=()=>{soundOn=!soundOn;if(!devSession)try{localStorage.setItem('siga-sound',soundOn?'on':'off')}catch{}paintSound();if(soundOn){unlockSound();sfx('click')}}
}
function unlockSound(){if(!soundOn)return;try{if(!audioCtx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audioCtx=new AC()}if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});unlocked=true}catch{}}
function tone(freq,duration,delay=0,volume=.075,type='sine',endFreq=freq){
  if(!audioCtx||audioCtx.state!=='running'||!soundOn)return;
  try{const t=audioCtx.currentTime+delay,osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type=type;osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(Math.max(30,endFreq),t+duration);gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.008);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);osc.connect(gain);gain.connect(audioCtx.destination);osc.start(t);osc.stop(t+duration+.01)}catch{}
}
function noise(duration=.045,volume=.13,delay=0){if(!audioCtx||audioCtx.state!=='running'||!soundOn)return;try{let len=Math.floor(audioCtx.sampleRate*duration),buf=audioCtx.createBuffer(1,len,audioCtx.sampleRate),d=buf.getChannelData(0);for(let n=0;n<len;n++)d[n]=(Math.random()*2-1)*Math.pow(1-n/len,2);let src=audioCtx.createBufferSource(),g=audioCtx.createGain(),filter=audioCtx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=1100;filter.Q.value=.7;src.buffer=buf;g.gain.value=volume;src.connect(filter);filter.connect(g);g.connect(audioCtx.destination);src.start(audioCtx.currentTime+delay)}catch{}}
function sfx(kind){if(!soundOn||!unlocked)return;switch(kind){
  case 'dice':for(let i=0;i<6;i++)noise(.07,.14,i*.065);tone(175,.08,.28,.05,'triangle',92);break;
  case 'step':tone(450,.048,0,.026,'triangle',270);break;
  case 'income':case 'property':tone(810,.13,0,.07,'triangle',620);tone(1220,.18,.07,.045,'sine',890);break;
  case 'expense':tone(270,.18,0,.06,'triangle',110);break;
  case 'build':tone(260,.06,0,.05,'triangle',170);noise(.065,.08,.08);break;
  case 'auction':tone(550,.065,0,.04,'triangle',370);break;
  case 'event':noise(.12,.09);tone(560,.12,.02,.026,'sine',820);break;
  case 'win':tone(440,.3,0,.06,'triangle',880);tone(880,.38,.16,.045,'triangle',1150);break;
  case 'turn':tone(475,.075,0,.035,'sine',635);break;
  default:tone(520,.07,0,.03,'triangle',340);
}}
function recordMotion(player,from,to,distance){if(captureMotion&&from!==to)motions.push({player,from,to,distance})}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
function reduced(){return typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches}
function tileCenter(j){let [x,y,w,h]=tileRect(j);return [x+w/2,y+h/2]}
async function animateMotion(m){if(reduced())return;let p=engine.state.players[m.player],boardEl=$('#board');if(!p||!boardEl)return;
  const old=boardEl.querySelector('[data-token="'+p.token+'"]');if(old)old.style.visibility='hidden';
  const marker=document.createElement('div');marker.className='moving-token';marker.innerHTML=tokenHTML(p.token,'big');let position=j=>{let [x,y]=tileCenter(j);marker.style.left=x+'%';marker.style.top=y+'%';if(typeof window!=='undefined')window.SigaMobile?.follow(j)};position(m.from);boardEl.append(marker);await delay(24);
  let route=[];if(m.distance===null)route=[m.to];else{let dir=Math.sign(m.distance);for(let k=1;k<=Math.abs(m.distance);k++)route.push((m.from+dir*k+80)%40)}
  let speed=route.length>14?65:105;if(m.distance===null)speed=360;marker.style.transitionDuration=speed+'ms';for(let j of route){position(j);sfx('step');await delay(speed)}marker.remove();if(old)old.style.visibility='';
}
async function perform(fn,isRoll=false){
  if(busy)return;
  busy=true;
  session.cancelBot();
  document.body.classList.add('game-busy');motions=[];captureMotion=true;
  let committed=false;
  try{
    sfx(isRoll ? 'dice' : 'click');
    if (isRoll && !reduced()) {
      for (let frame = 0; frame < 5; frame++) {
        const dice = [1, 2].map(() => 1 + Math.floor(Math.random() * 6));
        paintTurnPanel(dice, true);
        await delay(75);
      }
    } else {
      paintTurnPanel();
    }
    const changed=fn()!==false;
    captureMotion=false;
    if(changed){session.save();committed=true}
    // Keep the current action visible until movement ends, with the confirmed dice.
    paintTurnPanel();
    for(let m of motions)await animateMotion(m);
  }catch(err){
    console.error(err);
    if(!committed&&engine.state){
      engine.state.message=gameText('actionError');
      delete engine.state.messageEvent;
      session.save();
    }
  }
  finally{captureMotion=false;busy=false;document.body.classList.remove('game-busy');session.refresh()}
}
