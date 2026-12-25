'use strict';
const $=s=>document.querySelector(s), money=n=>'€'+Number(n).toLocaleString('ru-RU'), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tokenNames=['Кот','Ослик','Халлуми','Фреддо','Фламинго','Оливка'], tokenColors=['#288a91','#b55330','#a77a17','#3974aa','#d35779','#657d33'];

const engine=createGameEngine({onEvent:e=>{if(e.type==='sound')sfx(e.kind);if(e.type==='motion')recordMotion(e.player,e.from,e.to,e.distance)}});
const {board,groups,themes,cardData,P,living,own,groupIds,complete,color,mortgage,redeem,rent,logKind,log,advance,settle,processQueue,sendJail,move,land,drawCard,applyCard,roll,buy,startAuction,auctionStep,bankrupt,stocks,buildOK,sellOK,mortgageOK,manager,manageAllowed,tradeable,actingIndex,actingBot,aiValue,reserve,botAction}=engine;
const key='siga-siga-game-v1';
let devSession=null;
try{engine.restore(JSON.parse(localStorage.getItem(key)),localStorage.getItem('siga-skin')||'classic')}catch{}
function fresh(names){engine.fresh(names);render()}
function applyTheme(key){engine.applyTheme(key)}
function themeOptions(){return Object.entries(themes).map(([k,t])=>'<option value="'+k+'" '+(k===engine.skin?'selected':'')+'>'+esc(t.label)+'</option>').join('')}
function switchTheme(next){if(busy||!engine.switchTheme(next))return false;if(!devSession)try{localStorage.setItem('siga-skin',engine.skin)}catch{}render();return true}
function manageAction(kind,j){const result=engine.manageAction(kind,j);if(result==='resolved'){closeDialog();render()}else if(result==='updated'){render();openManage()}}
function trade(){let i=manager(),p=engine.state.players[i];let others=living().filter(x=>x!==i);if(!others.length)return;modal('<div class="head"><h2>Сделка с игроком</h2>'+closeBtn+'</div><p>Передайте собственность и деньги по взаимной договорённости.</p><label>Другой игрок</label><select id="partner">'+others.map(x=>'<option value="'+x+'">'+esc(engine.state.players[x].name)+'</option>').join('')+'</select><label>'+esc(p.name)+' передаёт объект</label><select id="offer"></select><label>И деньги (€)</label><input id="giveCash" type="number" min="0" value="0"><label>Другой игрок передаёт объект</label><select id="receive"></select><label>И деньги (€)</label><input id="takeCash" type="number" min="0" value="0"><div id="tradeError" class="subtle"></div><button class="wide" id="confirmTrade">Оба игрока согласны — обменять</button>');let opts=k=>'<option value="-1">Без объекта</option>'+own(k).filter(tradeable).map(j=>'<option value="'+j+'">'+esc(board[j].n)+(engine.state.assets[j].mortgage?' (залог)':'')+'</option>').join('');$('#offer').innerHTML=opts(i);function other(){$('#receive').innerHTML=opts(+$('#partner').value)}other();$('#partner').onchange=other;$('#confirmTrade').onclick=()=>{let k=+$('#partner').value,j=+$('#offer').value,x=+$('#receive').value,g=Number($('#giveCash').value),t=Number($('#takeCash').value);let err=engine.executeTrade(k,j,x,g,t);if(err){$('#tradeError').textContent=err;return}closeDialog();render()}}
const closeBtn='<button class="close" id="closeDialog" aria-label="Закрыть">×</button>';
function modal(markup){clearTimeout(botTimer);$('#dialogBody').innerHTML=markup;let d=$('#dialog');if(!d.open)d.showModal();let b=$('#closeDialog');if(b)b.onclick=closeDialog}
function closeDialog(){if($('#dialog').open)$('#dialog').close();$('#dialog').classList.remove('setup-dialog');scheduleBot()}
function setup(){
  if(busy)return;clearTimeout(botTimer);let old=engine.state;
  let cfg=Array.from({length:6},(_,i)=>({name:i===0?'Игрок 1':'Компьютер '+i,token:i,bot:i!==0}));
  let count=2;
  modal('<div class="head"><div><div class="eyebrow">НОВАЯ ПАРТИЯ</div><h2>Кто будет владеть Кипром?</h2></div>'+(old?closeBtn:'')+'</div><p>Выберите соперников и фигурки. Можно играть одному, с друзьями или смешивать людей и компьютеров.</p><div class="setupcontrols"><div><label for="mode">Режим</label><select id="mode"><option value="cpu">Против компьютера</option><option value="local">Все за одним экраном</option><option value="custom">Смешанный</option></select></div><div><label for="count">Игроков</label><select id="count">'+[2,3,4,5,6].map(n=>'<option>'+n+'</option>').join('')+'</select></div></div><label for="setupTheme">Тема игрового поля</label><select id="setupTheme">'+themeOptions()+'</select><div id="names"></div><p class="subtle">Нажмите на фигурку, чтобы выбрать её. Занятые фигурки меняются местами.</p><div id="setupError" role="alert" aria-live="polite"></div>'+(old?'<p class="notice restart-note">Новая партия заменит текущую сохранённую игру. Чтобы продолжить старую партию, закройте это окно.</p>':'')+'<button type="button" id="startGame" class="wide">Начать игру · €1 600 каждому</button>');
  $('#dialog').classList.add('setup-dialog');
  function autoNames(i,bot){if(/^(Игрок|Компьютер) ?\d*$/.test(cfg[i].name))cfg[i].name=bot?'Компьютер '+i:'Игрок '+(i+1);cfg[i].bot=bot}
  function draw(){let root=$('#names');root.innerHTML=cfg.slice(0,count).map((p,i)=>'<div class="setup-player"><div class="setuprow">'+tokenHTML(p.token,'big')+'<div class="setup-name"><label>Игрок '+(i+1)+'</label><input maxlength="24" data-name="'+i+'" aria-label="Имя игрока '+(i+1)+'" value="'+esc(p.name)+'"></div><div class="setup-type"><label>Тип</label><select data-type="'+i+'"><option value="human" '+(!p.bot?'selected':'')+'>Человек</option><option value="bot" '+(p.bot?'selected':'')+'>Компьютер</option></select></div></div><div class="token-picker" role="group" aria-label="Фигурка игрока '+(i+1)+'">'+tokenNames.map((name,k)=>'<button type="button" class="pick '+(p.token===k?'selected':'')+'" data-player="'+i+'" data-figure="'+k+'" title="'+name+'" aria-label="'+name+'" aria-pressed="'+(p.token===k)+'">'+tokenHTML(k)+'<span>'+name+'</span></button>').join('')+'</div></div>').join('');
    root.querySelectorAll('[data-name]').forEach(e=>e.oninput=()=>cfg[+e.dataset.name].name=e.value);
    root.querySelectorAll('[data-type]').forEach(e=>e.onchange=()=>{autoNames(+e.dataset.type,e.value==='bot');$('#mode').value='custom';draw()});
    root.querySelectorAll('[data-figure]').forEach(e=>e.onclick=()=>{const i=+e.dataset.player,k=+e.dataset.figure,old=cfg[i].token,other=cfg.findIndex((x,n)=>x.token===k&&n!==i);if(other>=0)cfg[other].token=old;cfg[i].token=k;sfx('click');draw()});
  }
  $('#count').onchange=()=>{count=+$('#count').value;draw()};
  $('#mode').onchange=()=>{let m=$('#mode').value;if(m!=='custom')cfg.forEach((p,i)=>autoNames(i,m==='cpu'&&i!==0));draw()};
  $('#startGame').onclick=()=>{
    const error=$('#setupError'),button=$('#startGame');
    error.textContent='';
    const players=cfg.slice(0,count).map((p,i)=>({...p,name:p.name.trim()||(p.bot?'Компьютер ':'Игрок ')+(i+1)}));
    if(players.length<2||players.length>6||players.every(p=>p.bot)){error.textContent='Выберите 2–6 игроков, хотя бы один из которых — человек.';return}
    // The setup screen already explains that starting a new game replaces a save.
    // Avoid window.confirm(): embedded browsers can silently suppress native dialogs.
    button.disabled=true;button.textContent='Начинаем игру…';
    try{const selected=$('#setupTheme').value;applyTheme(selected||engine.skin);fresh(players);closeDialog();sfx('click')}catch(err){
      console.error('New game failed:',err);engine.state=old;
      button.disabled=false;button.textContent='Начать игру · €1 600 каждому';
      error.textContent='Не удалось начать игру. Попробуйте ещё раз.';
    }
  };draw()
}
function tokenHTML(i,size=''){return '<span class="token '+size+'" data-token="'+i+'" style="background-position:'+((i%3)*50)+'% '+(i>=3?100:0)+'%;border-color:'+tokenColors[i]+'" title="'+tokenNames[i]+'"></span>'}
function tileRect(j){let corner=15.4,step=(100-2*corner)/9;if(j===0)return [0,100-corner,corner,corner];if(j===10)return [100-corner,100-corner,corner,corner];if(j===20)return [100-corner,0,corner,corner];if(j===30)return [0,0,corner,corner];let side=Math.floor(j/10),n=j%10-1;if(side===0)return [corner+n*step,100-corner,step,corner];if(side===1)return [100-corner,100-corner-(n+1)*step,corner,step];if(side===2)return [100-corner-(n+1)*step,0,step,corner];return [0,corner+n*step,corner,step]}
function renderBoard(){
  let el=$('#board'),t=themes[engine.skin],custom=engine.skin!=='classic';
  el.dataset.skin=engine.skin;
  let select=$('#themeSelect');if(select){select.value=engine.skin;select.disabled=busy}
  let center=$('#themeCenter');if(center){center.hidden=!custom;center.style.backgroundPosition=t.atlas||'';center.innerHTML=custom?'<div class="theme-title"><strong>СИГА-СИГА</strong><span>'+esc(t.title)+'</span></div>':''}
  el.querySelectorAll('.tile').forEach(e=>e.remove());
  board.forEach((b,j)=>{
    let [x,y,w,h]=tileRect(j),a=engine.state?.assets[j],button=document.createElement('button');
    button.className='tile'+(custom?' skin-tile '+(j%10===0?'corner':Math.floor(j/10)%2===0?'vertical':'horizontal'):'')+(engine.state&&P().pos===j?' active':'');
    button.style.cssText='left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%;--lot:'+color(j)+';--theme:'+(t.tint||'#ae835a');
    button.title=b.n+(b.p?' · '+money(b.p):'');button.setAttribute('aria-label',button.title);
    button.onclick=()=>{if(!busy)inspect(j)};
    let html='';
    if(custom){
      let icon=b.type==='property'?t.icon:({start:'☀️',transport:'✈️',utility:'⚡',chance:'❔',daily:'✉️',beach:'🏖️',tax:'💶',migration:'📋',inspect:'🛂'}[b.type]||'');
      html='<span class="skin-label"><span class="skin-icon">'+icon+'</span><strong>'+esc(b.n)+'</strong><small>'+(b.p?money(b.p):b.amount?money(b.amount):'')+'</small></span>';
    }
    if(engine.state){let tokens=engine.state.players.filter(p=>!p.dead&&p.pos===j).map(p=>tokenHTML(p.token,'tiny')).join('');html+='<span class="markers">'+tokens+'</span>'+(a.owner!==null?'<span class="owner" style="background:'+tokenColors[engine.state.players[a.owner].token]+'">'+(a.mortgage?'🔒 ':a.level===5?'★ ':a.level?'⌂'+a.level+' ':'')+esc(engine.state.players[a.owner].name)+'</span>':'')}
    button.innerHTML=html;el.append(button)
  })
}
function inspect(j){let b=board[j],a=engine.state?.assets[j];let extra='';if(b.p){extra='<div class="stat"><span>Цена покупки</span><b>'+money(b.p)+'</b></div><div class="stat"><span>Владелец</span><b>'+(!a||a.owner===null?'Банк':esc(engine.state.players[a.owner].name))+'</b></div><div class="stat"><span>Залог</span><b>'+money(mortgage(j))+'</b></div>';if(b.type==='property'){let g=groups[b.g];extra+='<div class="stat"><span>Обычная аренда</span><b>'+money(g[2])+'</b></div><div class="stat"><span>Полная группа</span><b>'+money(g[2]*2)+'</b></div>'+[3,7,12,18,30].map((m,i)=>'<div class="stat"><span>'+(i===4?'Резорт':(i+1)+' вилл.')+'</span><b>'+money(g[2]*m)+'</b></div>').join('')+'<div class="stat"><span>Улучшение</span><b>'+money(g[3])+'</b></div>'}else if(b.type==='transport')extra+='<p>Аренда: €25 / €50 / €100 / €150 за 1–4 транспортных объекта.</p>';else extra+='<p>Аренда: сумма кубиков × 4 или × 9 за оба предприятия.</p>';if(a&&a.mortgage)extra+='<p class="notice">Объект в залоге — аренда не начисляется.</p>'}else{extra='<p>'+({start:'Получите €200 за каждый проход или остановку.',beach:'Отдохните, ничего не платите.',migration:'Обычное посещение бесплатно. При задержании: дубль, €50 или карточка освобождения.',inspect:'Немедленно отправляйтесь в миграционный офис.',chance:'Возьмите карточку неожиданных событий.',daily:'Возьмите карточку кипрских будней.',tax:'Заплатите банку '+money(b.amount)+'.'}[b.type])+'</p>'}modal('<div class="head prophead" style="--c:'+color(j)+'"><div><div class="eyebrow">КЛЕТКА '+(j+1)+'</div><h2>'+esc(b.n)+'</h2></div>'+closeBtn+'</div>'+extra)}
function openManage(){if(!engine.state||!manageAllowed())return;let i=manager(),p=engine.state.players[i],ids=own(i);modal('<div class="head"><div><div class="eyebrow">УПРАВЛЕНИЕ СОБСТВЕННОСТЬЮ</div><h2>'+esc(p.name)+' · '+money(p.cash)+'</h2></div>'+closeBtn+'</div><p class="subtle">В банке: '+stocks().v+' вилл, '+stocks().r+' резортов. Стройте равномерно, собрав полную группу.</p>'+(ids.length?ids.map(j=>{let b=board[j],a=engine.state.assets[j];let desc=a.mortgage?'В залоге':a.level===5?'Резорт':a.level?a.level+' вилл.':'Без построек';return '<div class="mgrow" style="border-left:4px solid '+color(j)+';padding-left:10px"><b>'+esc(b.n)+'</b><span class="subtle">'+desc+' · '+money(b.p)+'</span><div class="actions">'+(b.type==='property'?'<button data-m="build" data-j="'+j+'" '+(buildOK(j,i)&&engine.state.phase!=='debt'?'':'disabled')+'>'+(a.level===4?'Резорт':'Вилла')+' '+money(groups[b.g][3])+'</button><button class="secondary" data-m="sell" data-j="'+j+'" '+(sellOK(j)?'':'disabled')+'>Продать постройку</button>'+(a.level?'<button class="secondary" data-m="liquidate" data-j="'+j+'">Продать все постройки группы</button>':''):'')+(a.mortgage?'<button data-m="redeem" data-j="'+j+'" '+(p.cash>=redeem(j)?'':'disabled')+'>Выкуп '+money(redeem(j))+'</button>':'<button class="secondary" data-m="mortgage" data-j="'+j+'" '+(mortgageOK(j)?'':'disabled')+'>Залог '+money(mortgage(j))+'</button>')+'</div></div>'}).join(''):'<p>Пока нет собственности. Купите первый объект на поле.</p>')+'<button class="wide secondary" id="tradeBtn">Договориться об обмене</button>');document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>manageAction(b.dataset.m,+b.dataset.j));$('#tradeBtn').onclick=trade}
function btn(label,kind='primary',disabled=false,id=''){return '<button class="'+(kind==='primary'?'':kind)+'" '+(disabled?'disabled ':'')+(id?'id="'+id+'"':'')+'>'+label+'</button>'}
function render(){renderBoard();if(typeof window!=='undefined')window.SigaMobile?.onRender(engine.state?P().pos:null);if(!engine.state){$('#round').textContent='Новая партия';$('#current').innerHTML='<div class="person"><h2>Добро пожаловать!</h2></div>';$('#action').innerHTML='<button class="wide" id="begin">Начать игру</button>';$('#begin').onclick=setup;$('#players').innerHTML='<p class="muted">Добавьте 2–6 игроков.</p>';$('#owned').innerHTML='<p class="muted">Собственность появится в игре.</p>';$('#log').innerHTML='<p class="muted">Партия ещё не началась.</p>';$('#manageBtn').disabled=true;return}
let p=P();$('#round').textContent='Раунд '+engine.state.round+' · ход '+engine.state.turn;$('#current').innerHTML='<div class="person">'+tokenHTML(p.token,'big')+'<div><h2>'+esc(p.name)+(p.bot?' <span class="bot-tag">КОМП</span>':'')+'</h2><p>'+money(p.cash)+' · '+esc(board[p.pos].n)+'</p></div></div>';$('#dice').innerHTML=engine.state.dice.map(x=>'<span aria-label="Кубик '+x+'">'+(['–','⚀','⚁','⚂','⚃','⚄','⚅'][x]||'–')+'</span>').join('');
let act='',extra='';const action=(label,id,kind='primary',disabled=false)=>btn(label,kind,disabled,id);
switch(engine.state.phase){
case 'roll':act=action(p.jail?'Ждать дубль':'Бросить кубики','roll');if(p.jail)act+=action('Оплатить €50','release','secondary')+(p.free?action('Использовать карточку','free','secondary'):'');break;
case 'buy':act=action('Купить '+money(board[p.pos].p),'buy','primary',p.cash<board[p.pos].p)+action('Аукцион','auction','secondary');break;
case 'end':act=action('Передать ход','next');break;
case 'card':{let c=cardData(engine.state.draw.deck,engine.state.draw.idx);extra='<div class="notice"><div class="deckimg '+(engine.state.draw.deck==='daily'?'daily':'')+'"></div><div class="eyebrow">'+(engine.state.draw.deck==='daily'?'КИПРСКИЕ БУДНИ':'СИГА-СИГА')+'</div><h3>'+esc(c[0])+'</h3><p>'+esc(c[1])+'</p><div style="clear:both"></div></div>';act=action('Выполнить карточку','card');break}
case 'auction':{let a=engine.state.auction,b=engine.state.players[a.turn],min=a.bid?a.bid+5:10;extra='<div class="notice"><b>'+esc(board[a.j].n)+'</b><div>Сейчас ставка: '+esc(b.name)+' · '+money(b.cash)+'</div><div>Лучшая ставка: '+(a.leader===null?'—':money(a.bid)+' · '+esc(engine.state.players[a.leader].name))+'</div><label>Ваша ставка</label><input id="bidVal" type="number" min="'+min+'" step="5" max="'+b.cash+'" value="'+min+'"></div>';act=action('Сделать ставку','bid','primary',b.cash<min)+action('Пас','pass','secondary');break}
case 'debt':{let d=engine.state.queue[0];extra='<div class="notice">'+esc(engine.state.players[d.from].name)+': долг '+money(d.amount)+' · '+esc(d.why)+'</div>';act=action('Найти деньги','debtManage')+action('Банкротство','bankrupt','danger');break}
case 'won':extra='<p class="winner">🏆 '+esc(engine.state.players[living()[0]].name)+'</p>';act=action('Новая партия','restart');break}
const auto=actingBot();if(auto&&engine.state.phase==='auction')extra=extra.replace(/<label>Ваша ставка<\/label><input[^>]+>/,'');if(auto&&engine.state.phase!=='won'&&devSession){act=action('Шаг компьютера','devBotStep')}else if(auto&&engine.state.phase!=='won'){act='<div class="thinking"><span></span><span></span><span></span> '+esc(engine.state.players[actingIndex()].name)+' думает…</div>'}$('#action').innerHTML='<div class="actiontext">'+esc(engine.state.message)+'</div>'+extra+'<div class="actions">'+act+'</div>';let bind=(id,fn)=>{let e=$('#'+id);if(e)e.onclick=()=>{if(id==='restart')setup();else perform(fn,id==='roll')}};bind('roll',roll);bind('devBotStep',botAction);bind('release',engine.release);bind('free',engine.useFree);bind('buy',buy);bind('auction',startAuction);bind('next',advance);bind('card',applyCard);bind('bid',()=>{let v=Number($('#bidVal').value);if(!Number.isInteger(v)||v<(engine.state.auction.bid?engine.state.auction.bid+5:10)||v>engine.state.players[engine.state.auction.turn].cash){alert('Введите допустимую ставку.');return}auctionStep(v)});bind('pass',()=>auctionStep(0));bind('debtManage',openManage);bind('bankrupt',()=>{modal('<div class="head"><h2>Объявить банкротство?</h2>'+closeBtn+'</div><p>Игрок выйдет из партии. Это действие нельзя отменить.</p><button id="confirmBankrupt" class="wide danger">Объявить банкротство</button>');$('#confirmBankrupt').onclick=()=>{closeDialog();perform(bankrupt)}});bind('restart',setup);
$('#playersCount').textContent=living().length+' из '+engine.state.players.length;$('#players').innerHTML=engine.state.players.map((q,i)=>'<div class="player '+(i===engine.state.cur?'on ':'')+(q.dead?'dead':'')+'">'+tokenHTML(q.token)+'<div><strong>'+esc(q.name)+(q.bot?' <span class="bot-tag">КОМП</span>':'')+'</strong><small>'+(q.dead?'Банкрот':q.jail?'Миграция':own(i).length+' объектов')+(q.free?' · 🎫':'')+'</small></div><span class="money">'+money(q.cash)+'</span></div>').join('');let m=manager();$('#owned').innerHTML=own(m).length?'<div class="ownedlist">'+own(m).map(j=>'<button class="chip" data-inspect="'+j+'" style="--c:'+color(j)+'">'+esc(board[j].n)+(engine.state.assets[j].mortgage?' 🔒':engine.state.assets[j].level?' · '+engine.state.assets[j].level:'')+'</button>').join('')+'</div>':'<p class="muted">Пока нет купленных объектов.</p>';document.querySelectorAll('[data-inspect]').forEach(b=>b.onclick=()=>inspect(+b.dataset.inspect));$('#manageBtn').disabled=!manageAllowed()||actingBot()||busy;$('#log').innerHTML=engine.state.log.slice(0,30).map(formatLog).join('');try{if(devSession){$('#saveStatus').textContent='⚙ Тестовая копия · не сохраняется'}else{localStorage.setItem(key,JSON.stringify(engine.state));$('#saveStatus').textContent='✓ Партия сохранена'}}catch{$('#saveStatus').textContent='Не удалось сохранить партию'}scheduleBot()}
function rules(){modal('<div class="head"><h2>Как играть</h2>'+closeBtn+'</div><p>Ваш остров, ваши правила… почти. Скупайте недвижимость, собирайте аренду и стройте виллы.</p><h3>Ход</h3><p>Бросьте 2 кубика, выполните действие клетки. Дубль — дополнительный бросок; три подряд отправляют в миграцию. Старт приносит €200.</p><h3>Собственность</h3><p>Свободную недвижимость купите или выставьте на аукцион. Чужая недвижимость приносит владельцу аренду. Соберите всю цветовую группу для двойной базовой аренды и строительства.</p><h3>Строительство и управление</h3><p>Стройте равномерно до 4 вилл, затем резорт. В управлении можно продать постройки за половину цены, заложить объект за 50% стоимости, выкупить его с комиссией 10% или обменять собственность.</p><h3>Миграция</h3><p>Заплатите €50, используйте карточку освобождения или выбросьте дубль. После третьей неудачной попытки оплата обязательна.</p><h3>Победа</h3><p>Если не можете заплатить, продайте постройки, заложите объекты или договоритесь о продаже. При невозможности погасить долг объявите банкротство. Последний оставшийся игрок побеждает.</p><p class="subtle">Партия сохраняется в этом браузере. Режим: 2–6 игроков за одним устройством, включая компьютерных соперников. Выбор фигурок — при создании партии.</p>')}
/* Sound effects, animated movement and computer opponents. */
let busy=false, botTimer=null, captureMotion=false, motions=[], audioCtx=null, soundOn=true, unlocked=false;
try{soundOn=localStorage.getItem('siga-sound')!=='off'}catch{}
function initSound(){
  const b=$('#soundBtn');function paint(){b.textContent=soundOn?'🔊 Звук':'🔇 Звук';b.setAttribute('aria-pressed',String(soundOn))}paint();
  document.addEventListener('pointerdown',unlockSound,{passive:true});document.addEventListener('keydown',unlockSound);
  b.onclick=()=>{soundOn=!soundOn;try{localStorage.setItem('siga-sound',soundOn?'on':'off')}catch{}paint();if(soundOn){unlockSound();sfx('click')}}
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
const logLabels={income:['+','Доход'],expense:['−','Расход'],property:['⌂','Собственность'],build:['▧','Строительство'],auction:['€','Аукцион / сделка'],event:['✦','Событие'],move:['🎲','Движение'],turn:['↻','Ход']};
function formatLog(item){let t=typeof item==='string'?item:item.text,k=typeof item==='string'?logKind(item):item.kind;if(!logLabels[k])k='move';let [symbol,label]=logLabels[k];return '<div class="logitem log-'+k+'"><span class="log-symbol" aria-label="'+label+'" title="'+label+'">'+symbol+'</span><span class="log-copy">'+esc(t).replace(/€[\d\s\u00a0\u202f]+/g,m=>'<strong>'+m.trimEnd()+'</strong>'+m.slice(m.trimEnd().length))+'</span></div>'}
function recordMotion(player,from,to,distance){if(captureMotion&&from!==to)motions.push({player,from,to,distance})}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
function reduced(){return typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches}
function updateDice(){if(!engine.state)return;$('#dice').innerHTML=engine.state.dice.map(x=>'<span aria-label="Кубик '+x+'">'+(['–','⚀','⚁','⚂','⚃','⚄','⚅'][x]||'–')+'</span>').join('')}
function tileCenter(j){let [x,y,w,h]=tileRect(j);return [x+w/2,y+h/2]}
async function animateMotion(m){if(reduced())return;let p=engine.state.players[m.player],boardEl=$('#board');if(!p||!boardEl)return;
  const old=boardEl.querySelector('[data-token="'+p.token+'"]');if(old)old.style.visibility='hidden';
  const marker=document.createElement('div');marker.className='moving-token';marker.innerHTML=tokenHTML(p.token,'big');let position=j=>{let [x,y]=tileCenter(j);marker.style.left=x+'%';marker.style.top=y+'%';if(typeof window!=='undefined')window.SigaMobile?.follow(j)};position(m.from);boardEl.append(marker);await delay(24);
  let route=[];if(m.distance===null)route=[m.to];else{let dir=Math.sign(m.distance);for(let k=1;k<=Math.abs(m.distance);k++)route.push((m.from+dir*k+80)%40)}
  let speed=route.length>14?65:105;if(m.distance===null)speed=360;marker.style.transitionDuration=speed+'ms';for(let j of route){position(j);sfx('step');await delay(speed)}marker.remove();if(old)old.style.visibility='';
}
async function perform(fn,isRoll=false){if(busy)return;busy=true;clearTimeout(botTimer);document.body.classList.add('game-busy');motions=[];captureMotion=true;
  try{
    if(isRoll){sfx('dice');let dice=$('#dice');dice.classList.add('rolling');for(let i=0;i<5;i++){if(!reduced()){dice.innerHTML=[1,2].map(()=>'<span>'+['⚀','⚁','⚂','⚃','⚄','⚅'][Math.floor(Math.random()*6)]+'</span>').join('');await delay(75)}}dice.classList.remove('rolling')}
    else sfx('click');
    fn();captureMotion=false;updateDice();
    for(let m of motions)await animateMotion(m);
  }catch(err){console.error(err);if(engine.state)engine.state.message='Не удалось выполнить действие. Попробуйте ещё раз.'}
  finally{captureMotion=false;busy=false;document.body.classList.remove('game-busy');render()}
}
function scheduleBot(){clearTimeout(botTimer);if(devSession||!engine.state||busy||engine.state.phase==='won'||!actingBot()||$('#dialog').open)return;botTimer=setTimeout(()=>{if(!busy&&engine.state&&actingBot()&&!$('#dialog').open)perform(botAction,engine.state.phase==='roll'&&!(P().jail&&(P().free>0||P().wait>=1&&P().cash>reserve(engine.state.cur)+50)))},650)}
$('#newBtn').onclick=setup;$('#themeSelect').innerHTML=themeOptions();$('#themeSelect').onchange=()=>{if(!switchTheme($('#themeSelect').value))$('#themeSelect').value=engine.skin};$('#rulesBtn').onclick=()=>{if(!busy)rules()};$('#manageBtn').onclick=()=>{if(!busy&&!actingBot())openManage()};$('#dialog').addEventListener('cancel',e=>{if(!engine.state)e.preventDefault()});$('#dialog').addEventListener('close',()=>{$('#dialog').classList.remove('setup-dialog');scheduleBot()});initSound();render();if(!engine.state)setup();
