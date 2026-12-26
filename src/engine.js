/* Game engine: no DOM, storage, timers, audio or rendering. Each instance has its own state, board and random source. */
'use strict';
function createGameEngine({random=Math.random, onEvent=()=>{}, themeConfig=typeof SIGA_THEMES==='undefined'?{classic:{label:'Кипр · классика'}}:SIGA_THEMES}={}){
  let S=null;
  const money=n=>'€'+Number(n).toLocaleString('ru-RU');
  const emit=e=>onEvent(e);
const groups=[['Деревушки','#9b5b39',10,50],['Ларнака','#469fc4',15,60],['Западный Кипр','#df8d26',20,80],['Пафос','#d25148',25,100],['Никосия','#cb6290',30,120],['Курорты','#c2a026',35,150],['Лимасол','#438b4f',40,180],['Элитный Лимасол','#31588e',50,220]];
const prop=(n,p,g)=>({n,p,g,type:'property'}), transport=n=>({n,p:200,type:'transport'}), utility=n=>({n,p:150,type:'utility'}), special=(n,type,amount)=>({n,type,amount});
const board=[special('Старт','start'),prop('Лефкара',60,0),prop('Омодос',80,0),special('Сига-Сига','chance'),prop('Ларнака',100,1),prop('Финикудес',120,1),transport('Аэропорт Ларнаки'),prop('Маккензи',140,1),utility('EAC'),special('Кипрские будни','daily'),special('Бесплатный пляж','beach'),prop('Полис',160,2),prop('Латчи',160,2),special('Мезе на всю компанию','tax',50),prop('Пейя',180,2),prop('Пафос',180,3),transport('Порт Лимасола'),prop('Корал-Бей',200,3),prop('Писсури',200,3),special('Сига-Сига','chance'),special('Миграционный офис','migration'),prop('Строволос',220,4),prop('Энгоми',220,4),special('Кипрские будни','daily'),prop('Ледра',240,4),prop('Айя-Напа',240,5),transport('Аэропорт Пафоса'),prop('Нисси-Бич',260,5),prop('Протарас',280,5),utility('Водоканал'),special('Проверка документов','inspect'),prop('Гермасойя',300,6),prop('Аматус',320,6),special('Сига-Сига','chance'),prop('Агиос Тихонас',350,6),transport('Порт Ларнаки'),prop('Limassol Marina',400,7),prop('Limassol Del Mar',450,7),special('Кипрские будни','daily'),special('Налог на роскошную жизнь','tax',150)];
const cards={
 chance:[['IT-компания','Стартап в Лимасоле взлетел. Получи €150.','cash',150],['Не хватает бумажки','Отправляйся в миграционный офис.','jail'],['Знакомый знакомого','Сохрани карточку освобождения.','free'],['Кофейный перерыв','Передвинься на 3 клетки вперёд.','move',3],['Неправильный поворот','Вернись на 3 клетки назад.','move',-3],['Срочный перелёт','Перейди к ближайшему аэропорту.','airport'],['Купил яхту','Перейди на Limassol Marina.','goto',36],['Сегодня не работаем','Перейди на Бесплатный пляж.','goto',10],['День зарплаты','Перейди на Старт и получи €200.','goto',0],['Камера на перекрёстке','Заплати штраф €50.','cash',-50],['Мастер наконец приехал','Заплати €25 за виллу и €100 за резорт.','repair',25,100],['Урожай коммандарии','Получи €100.','cash',100],['Солнечные панели','Получи €80.','cash',80],['Инвесторы приехали','Получи по €25 от каждого игрока.','each',25],['Подорожал бензин','Заплати €40.','cash',-40],['Экскурсия по деревням','Перейди на Омодос.','goto',2]],
 daily:[['Кондиционер работал всё лето','Заплати €150.','cash',-150],['Кот усыновил тебя','Заплати ветеринару €30.','cash',-30],['Сувлаки на всю компанию','Заплати €40.','cash',-40],['Кипрская свадьба','Положи €100 в конверт.','cash',-100],['Ты случайно сказал, что айтишник','Аренда выросла. Заплати €100.','cash',-100],['Pink Slip одобрен','Получи €50.','cash',50],['Сосед подарил лимоны','Получи €10.','cash',10],['Возврат налогов','Получи €100.','cash',100],['День рождения','Каждый игрок подарит тебе €20.','each',20],['Нашёл бесплатную парковку','Получи €20.','cash',20],['Наполнил бассейн','Заплати €60.','cash',-60],['Тринадцатая зарплата','Получи €120.','cash',120],['Ремонт по-кипрски','Заплати €20 за виллу и €80 за резорт.','repair',20,80],['Продажа халлуми','Получи €75.','cash',75],['Сезон туристов','Получи €20 за виллу и €80 за резорт.','reward',20,80],['Скидка за наличные','Получи €50.','cash',50]]
};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const diceRoll=()=>1+Math.floor(random()*6);
const themes=themeConfig;
const baseNames=board.map(b=>b.n);
let skin='classic';
function applyTheme(key){
  if(!Object.hasOwn(themes,key))key='classic';
  skin=key;let t=themes[key],n=0;
  board.forEach((b,j)=>{b.n=b.type==='property'?(t.names?.[n++]||baseNames[j]):baseNames[j]});
}
function cardData(deck,idx){
  let base=cards[deck][idx], override=themes[skin][deck]?.[idx];
  if(skin==='classic')return base;
  let c=[...base];if(override){c[0]=override[0];if(override[1])c[1]=override[1]}
  if(c[2]==='goto'&&board[c[3]].type==='property'){c[0]=override?.[0]||'Новый адрес';c[1]='Перейди на '+board[c[3]].n+'.'}
  return c;
}
function switchTheme(next){
  if(!Object.hasOwn(themes,next))return false;
  applyTheme(next);
  if(S){S.skin=skin;
    if(S.phase==='buy'){let b=board[P().pos];S.message=b.n+' · Купить за '+money(b.p)+' или провести аукцион?'}
    if(S.phase==='auction')S.message='Аукцион: '+board[S.auction.j].n;
    if(S.phase==='card'&&S.draw)S.message=cardData(S.draw.deck,S.draw.idx)[1];
  }
  return true;
}
function fresh(names){S={version:1,skin,players:names.map((entry,i)=>({name:typeof entry==="string"?entry:entry.name,token:typeof entry==="string"?i:entry.token,bot:typeof entry==="string"?false:entry.bot,cash:1600,pos:0,jail:false,wait:0,free:0,dead:false})),assets:board.map(()=>({owner:null,level:0,mortgage:false})),cur:0,phase:'roll',dice:[0,0],double:0,round:1,turn:1,log:[{text:'Добро пожаловать на Кипр! Каждый игрок получил €1 600.',kind:'income'}],decks:{chance:shuffle(cards.chance.map((_,i)=>i)),daily:shuffle(cards.daily.map((_,i)=>i))},message:'Бросьте кубики и начните путешествие.',queue:[],after:null,bonus:false,auction:null,draw:null};return S}
const P=()=>S.players[S.cur], living=()=>S.players.map((p,i)=>!p.dead?i:null).filter(i=>i!==null), own=(i)=>S.assets.map((a,j)=>a.owner===i?j:null).filter(x=>x!==null), groupIds=g=>board.map((b,i)=>b.type==='property'&&b.g===g?i:null).filter(i=>i!==null), complete=(g,i)=>groupIds(g).every(j=>S.assets[j].owner===i&&!S.assets[j].mortgage);
const color=j=>board[j].type==='property'?groups[board[j].g][1]:board[j].type==='transport'?'#477778':'#c1975a';
const mortgage=j=>Math.floor(board[j].p/2), redeem=j=>mortgage(j)+Math.ceil(mortgage(j)*.1/5)*5;
function rent(j){let b=board[j],a=S.assets[j];if(a.owner===null||a.mortgage)return 0;if(b.type==='property')return groups[b.g][2]*[complete(b.g,a.owner)?2:1,3,7,12,18,30][a.level];let count=own(a.owner).filter(x=>board[x].type===b.type&&!S.assets[x].mortgage).length;if(b.type==='transport')return [0,25,50,100,150][count];return (S.dice[0]+S.dice[1])*(count===2?9:4)}
function logKind(t){if(/банкрот|миграцион|штраф|не хватает|Документы ещё|платит/i.test(t))return 'expense';if(/получает|получил|зарплат|выигрывает аукцион/i.test(t))return 'income';if(/покупает|выкуп|залог|продажа/i.test(t))return 'property';if(/строит|построек|резорт/i.test(t))return 'build';if(/аукцион|предлагает|пасует|сделк/i.test(t))return 'auction';if(/тянет карту|карточк/i.test(t))return 'event';return 'move'}
function log(t,kind){kind=kind||logKind(t);S.log.unshift({text:t,kind});S.log=S.log.slice(0,150);if(kind!=='move')emit({type:'sound',kind})}
function cash(i,a,why){S.players[i].cash+=a;log(S.players[i].name+' '+(a>=0?'получает ':'платит ')+money(Math.abs(a))+' · '+why,a>=0?'income':'expense')}
function endCheck(){if(living().length===1){S.phase='won';S.message=S.players[living()[0]].name+' — король недвижимости Кипра!';emit({type:'sound',kind:'win'});return true}return false}
function advance(){if(endCheck())return;let n=S.cur;do{n=(n+1)%S.players.length;if(n===0)S.round++}while(S.players[n].dead);S.cur=n;S.turn++;S.double=0;S.bonus=false;S.dice=[0,0];S.phase='roll';S.draw=null;S.message=P().jail?'Ожидание документов. Выберите способ выхода.':'Ваш ход! Бросьте кубики.';log('Ход '+P().name+(P().bot?' · компьютер':''),'turn')}
function finishMove(){if(endCheck())return;if(P().dead){advance();return}if(S.bonus&&!P().jail){S.phase='roll';S.message='Дубль! Бросьте ещё раз.';S.bonus=false}else{S.phase='end';S.message='Можно управлять собственностью или передать ход.'}}
function settle(list,after='finish'){S.queue=list.filter(x=>x.amount>0);S.after=after;processQueue()}
function processQueue(){while(S.queue.length){let d=S.queue[0],p=S.players[d.from];if(p.dead){S.queue.shift();continue}if(p.cash<d.amount){S.phase='debt';S.message=p.name+' не хватает '+money(d.amount-p.cash)+' для платежа '+money(d.amount)+'.';return}p.cash-=d.amount;if(d.to!==null&&!S.players[d.to].dead)S.players[d.to].cash+=d.amount;log(p.name+' платит '+money(d.amount)+' · '+d.why+(d.to!==null?' → '+S.players[d.to].name:''));S.queue.shift()}let a=S.after;S.after=null;if(P().dead){advance();return}if(a==='release'){P().jail=false;P().wait=0;S.phase='roll';S.message='Документы готовы. Бросьте кубики.'}else if(a==='forcedMove'){P().jail=false;P().wait=0;S.bonus=false;move(S.dice[0]+S.dice[1])}else finishMove()}
function sendJail(){emit({type:"motion",player:S.cur,from:P().pos,to:20,distance:null});P().pos=20;P().jail=true;P().wait=0;S.bonus=false;S.double=0;log(P().name+' отправлен в миграционный офис. Сига-сига!');finishMove()}
function move(distance){let p=P(),old=p.pos,total=old+distance;if(distance>0&&total>=40)cash(S.cur,200,'прошёл Старт');p.pos=((total%40)+40)%40;emit({type:"motion",player:S.cur,from:old,to:p.pos,distance});log(p.name+' → '+board[p.pos].n);land()}
function goto(j){let distance=(j-P().pos+40)%40;move(distance||40)}
function land(){const j=P().pos,b=board[j],a=S.assets[j];if(b.p){if(a.owner===null){S.phase='buy';S.message=b.n+' свободен. Купить за '+money(b.p)+' или провести аукцион?'}else if(a.owner!==S.cur&&!a.mortgage){let fee=rent(j);settle([{from:S.cur,to:a.owner,amount:fee,why:'аренда '+b.n}]);if(S.phase!=='debt')S.message='Аренда '+money(fee)+' оплачена. '+S.message}else finishMove()}else if(b.type==='inspect')sendJail();else if(b.type==='tax')settle([{from:S.cur,to:null,amount:b.amount,why:b.n}]);else if(b.type==='chance'||b.type==='daily')drawCard(b.type);else finishMove()}
function drawCard(deck){if(!S.decks[deck].length)S.decks[deck]=shuffle(cards[deck].map((_,i)=>i).filter(i=>!(deck==='chance'&&i===2&&S.players.some(p=>p.free))));let idx=S.decks[deck].shift();S.draw={deck,idx};S.phase='card';S.message=cardData(deck,idx)[1];log(P().name+' тянет карту: '+cardData(deck,idx)[0])}
function applyCard(){let {deck,idx}=S.draw, [title,desc,kind,a,b]=cardData(deck,idx);S.draw=null;if(kind!=='free')S.decks[deck].push(idx);if(kind==='cash'){if(a>=0){cash(S.cur,a,title);finishMove()}else settle([{from:S.cur,to:null,amount:-a,why:title}])}else if(kind==='jail')sendJail();else if(kind==='free'){P().free++;finishMove()}else if(kind==='move')move(a);else if(kind==='goto')goto(a);else if(kind==='airport'){let d1=(6-P().pos+40)%40||40,d2=(26-P().pos+40)%40||40;move(Math.min(d1,d2))}else if(kind==='each'){settle(living().filter(i=>i!==S.cur).map(i=>({from:i,to:S.cur,amount:a,why:title})))}else if(kind==='repair'||kind==='reward'){let sum=own(S.cur).reduce((s,j)=>s+(S.assets[j].level===5?b:S.assets[j].level*a),0);if(kind==='reward'){cash(S.cur,sum,title);finishMove()}else settle([{from:S.cur,to:null,amount:sum,why:title}])}}
function roll(forced){if(S.phase!=='roll')return false;if(forced!==undefined&&(!Array.isArray(forced)||forced.length!==2||forced.some(x=>!Number.isInteger(x)||x<1||x>6)))return false;let p=P(),ds=forced?[...forced]:[diceRoll(),diceRoll()];S.dice=ds;let d=ds[0]===ds[1],sum=ds[0]+ds[1];log(p.name+' бросает '+ds.join(' + '));if(p.jail){if(d){p.jail=false;p.wait=0;S.bonus=false;log('Документы готовы — выпал дубль!');move(sum)}else if(++p.wait>=3){settle([{from:S.cur,to:null,amount:50,why:'оформление документов'}],'forcedMove')}else{S.phase='end';S.message='Документы ещё не готовы. Попытка '+p.wait+' из 3.'}return}S.double=d?S.double+1:0;S.bonus=d;if(S.double===3){sendJail();return}move(sum)}
function buy(){let j=P().pos,b=board[j];if(S.phase!=='buy'||P().cash<b.p)return;P().cash-=b.p;S.assets[j].owner=S.cur;log(P().name+' покупает '+b.n+' за '+money(b.p));finishMove()}
function startAuction(){let j=P().pos;S.auction={j,active:living(),bid:0,leader:null,turn:S.cur};S.phase='auction';S.message='Аукцион: '+board[j].n}
function auctionStep(bid){let a=S.auction,i=a.turn;if(bid){let min=a.bid?a.bid+5:10;if(bid<min||bid>S.players[i].cash)return;a.bid=bid;a.leader=i;log(S.players[i].name+' предлагает '+money(bid))}else{a.active=a.active.filter(x=>x!==i);log(S.players[i].name+' пасует')};if(!a.active.length||a.active.length===1&&a.leader===a.active[0]){if(a.leader!==null&&a.active.includes(a.leader)){S.players[a.leader].cash-=a.bid;S.assets[a.j].owner=a.leader;log(S.players[a.leader].name+' выигрывает аукцион: '+board[a.j].n+' за '+money(a.bid))}else log('Объект остался у банка.');S.auction=null;finishMove();return}let n=i;do{n=(n+1)%S.players.length}while(!a.active.includes(n)||n===a.leader);a.turn=n}
function bankrupt(){let d=S.queue[0];if(!d)return;let i=d.from,p=S.players[i],creditor=d.to;for(let j of own(i)){let a=S.assets[j];if(a.level){p.cash+=Math.floor(a.level*groups[board[j].g][3]/2);a.level=0}a.owner=creditor;a.mortgage=creditor!==null&&a.mortgage}if(creditor!==null){S.players[creditor].cash+=p.cash;S.players[creditor].free+=p.free}else if(p.free)S.decks.chance.push(2);p.cash=0;p.free=0;p.dead=true;S.queue.shift();log(p.name+' объявляет банкротство.');if(!endCheck())processQueue()}
function stocks(){return {v:48-S.assets.reduce((n,a)=>n+(a.level===5?0:a.level),0),r:12-S.assets.filter(a=>a.level===5).length}}
function buildOK(j,i){let b=board[j],a=S.assets[j];if(b.type!=='property'||a.owner!==i||a.level>=5||!complete(b.g,i)||S.players[i].cash<groups[b.g][3])return false;let levels=groupIds(b.g).map(x=>S.assets[x].level);return a.level===Math.min(...levels)&&(a.level===4?stocks().r>0&&Math.min(...levels)>=4:stocks().v>0)}
function sellOK(j){let b=board[j],a=S.assets[j];return b.type==='property'&&a.level>0&&a.level===Math.max(...groupIds(b.g).map(x=>S.assets[x].level))&&(a.level!==5||stocks().v>=4)}
function mortgageOK(j){let a=S.assets[j],b=board[j];return !a.mortgage&&(b.type!=='property'||groupIds(b.g).every(x=>!S.assets[x].level))}
function manager(){return S.phase==='debt'?S.queue[0].from:S.cur}
function manageAllowed(){return ['roll','end','debt','buy'].includes(S.phase)}
function manageAction(kind,j){let i=manager(),a=S.assets[j],b=board[j],p=S.players[i];if(!manageAllowed()||a.owner!==i)return;if(kind==='build'&&S.phase!=='debt'&&buildOK(j,i)){a.level++;p.cash-=groups[b.g][3];log(p.name+' строит '+(a.level===5?'резорт':'виллу')+' · '+b.n)}else if(kind==='sell'&&sellOK(j)){a.level--;cash(i,Math.floor(groups[b.g][3]/2),'продажа постройки · '+b.n)}else if(kind==='liquidate'&&b.type==='property'){for(let x of groupIds(b.g)){let aa=S.assets[x];if(aa.owner===i&&aa.level){cash(i,Math.floor(aa.level*groups[b.g][3]/2),'продажа построек · '+board[x].n);aa.level=0}}}else if(kind==='mortgage'&&mortgageOK(j)){a.mortgage=true;cash(i,mortgage(j),'залог · '+b.n)}else if(kind==='redeem'&&a.mortgage&&p.cash>=redeem(j)){a.mortgage=false;cash(i,-redeem(j),'выкуп · '+b.n)}if(S.phase==='debt'&&S.players[S.queue[0].from].cash>=S.queue[0].amount){processQueue();return 'resolved'}return 'updated'}
function tradeable(j){let b=board[j];return b.type!=='property'||groupIds(b.g).every(x=>!S.assets[x].level)}
function actingIndex(){if(!S)return null;if(S.phase==='auction'&&S.auction)return S.auction.turn;if(S.phase==='debt'&&S.queue[0])return S.queue[0].from;return S.cur}
function actingBot(){const i=actingIndex();return i!==null&&!!S.players[i]?.bot}
function aiValue(j,i){let b=board[j],a=S.assets[j];if(!b.p)return 0;let v=b.p*(a.mortgage?.5:1);if(b.type==='property'){let ids=groupIds(b.g),held=ids.filter(x=>x!==j&&S.assets[x].owner===i).length;if(held===ids.length-1)v*=1.5;else if(held)v*=1.15}return Math.round(v)}
function reserve(i){let p=S.players[i];return Math.min(350,Math.max(100,Math.floor(p.cash*.16)))}
function botTrade(i){for(let k of living()){if(k===i||!S.players[k].bot)continue;let available=own(k).filter(j=>tradeable(j)&&board[j].type==='property'&&!S.assets[j].mortgage);let outgoing=own(i).filter(j=>tradeable(j)&&board[j].type==='property'&&!S.assets[j].mortgage);for(let j of available){let g=board[j].g;if(!groupIds(g).every(x=>x===j||S.assets[x].owner===i))continue;for(let x of outgoing){let h=board[x].g;if(g===h||!groupIds(h).every(q=>q===x||S.assets[q].owner===k))continue;let valueDiff=board[j].p-board[x].p,pay=Math.round(valueDiff/5)*5;if(pay>0&&S.players[i].cash-pay<reserve(i)||pay<0&&S.players[k].cash+pay<reserve(k))continue;S.assets[j].owner=i;S.assets[x].owner=k;S.players[i].cash-=pay;S.players[k].cash+=pay;log(S.players[i].name+' и '+S.players[k].name+' обмениваются участками: '+board[x].n+' ↔ '+board[j].n,'auction');return}}}}
function botInvest(i){if(S.botInvestedTurn===S.turn)return;S.botInvestedTurn=S.turn;let p=S.players[i];botTrade(i);let redeems=own(i).filter(j=>S.assets[j].mortgage&&p.cash-redeem(j)>reserve(i)+200);if(redeems.length){let j=redeems[0];S.assets[j].mortgage=false;cash(i,-redeem(j),'выкуп · '+board[j].n)}
  for(let n=0;n<2;n++){let choices=own(i).filter(j=>buildOK(j,i)&&p.cash-groups[board[j].g][3]>=reserve(i)+180).sort((a,b)=>groups[board[b].g][2]-groups[board[a].g][2]);if(!choices.length)break;let j=choices[0],a=S.assets[j];a.level++;p.cash-=groups[board[j].g][3];log(p.name+' строит '+(a.level===5?'резорт':'виллу')+' · '+board[j].n,'build')}}
function botResolveDebt(){let d=S.queue[0],i=d.from,p=S.players[i];while(p.cash<d.amount){let sell=own(i).find(j=>sellOK(j));if(sell!==undefined){S.assets[sell].level--;cash(i,Math.floor(groups[board[sell].g][3]/2),'продажа постройки · '+board[sell].n);continue}let developed=own(i).find(j=>S.assets[j].level>0);if(developed!==undefined){let g=board[developed].g;for(let j of groupIds(g)){if(S.assets[j].owner===i&&S.assets[j].level){cash(i,Math.floor(S.assets[j].level*groups[g][3]/2),'продажа построек · '+board[j].n);S.assets[j].level=0}}continue}
  let j=own(i).filter(mortgageOK).sort((a,b)=>board[a].p-board[b].p)[0];if(j!==undefined){S.assets[j].mortgage=true;cash(i,mortgage(j),'залог · '+board[j].n);continue}break}
  if(p.cash>=d.amount)processQueue();else bankrupt()
}
function botAction(){let i=actingIndex(),p=S.players[i];if(!p?.bot)return;switch(S.phase){
  case 'roll':if(p.jail&&p.free){p.free--;S.decks.chance.push(2);p.jail=false;p.wait=0;S.message='Документы готовы.';log(p.name+' использует карточку освобождения','event');return}if(p.jail&&p.wait>=1&&p.cash>reserve(i)+50){settle([{from:i,to:null,amount:50,why:'оформление документов'}],'release');return}botInvest(i);roll();break;
  case 'buy':{let j=p.pos,b=board[j];if(p.cash>=b.p&&(p.cash-b.p>=reserve(i)||aiValue(j,i)>b.p*1.3))buy();else startAuction();break}
  case 'auction':{let a=S.auction,min=a.bid?a.bid+5:10,max=Math.min(p.cash-reserve(i),Math.round(aiValue(a.j,i)*1.15));auctionStep(min<=max?min:0);break}
  case 'card':applyCard();break;
  case 'end':botInvest(i);advance();break;
  case 'debt':botResolveDebt();break;
}}


function restore(state,themeKey='classic'){
  if(state!==null&&(!state||state.version!==1||!Array.isArray(state.players)||state.players.length<2||!Array.isArray(state.assets)||state.assets.length!==40))return false;
  S=state;
  applyTheme(S?.skin||themeKey);
  return true;
}
function release(){if(S.phase==='roll'&&P().jail)settle([{from:S.cur,to:null,amount:50,why:'оформление документов'}],'release')}
function useFree(){if(S.phase!=='roll'||!P().jail||!P().free)return false;let p=P();p.free--;S.decks.chance.push(2);p.jail=false;p.wait=0;S.message='Документы готовы. Бросьте кубики.';log(p.name+' использует карточку освобождения','event');return true}
function executeTrade(k,j,x,g,t){
  const i=manager(),p=S.players[i],q=S.players[k];
  if(!manageAllowed()||!q||q.dead||i===k||!Number.isInteger(g)||!Number.isInteger(t)||g<0||t<0||g>p.cash||t>q.cash||!Number.isInteger(j)||!Number.isInteger(x)||j< -1||x< -1||(j>=0&&(!S.assets[j]||S.assets[j].owner!==i||!tradeable(j)))||(x>=0&&(!S.assets[x]||S.assets[x].owner!==k||!tradeable(x))))return 'Проверьте суммы и объекты: недостаточно средств или неверный ввод.';
  if(q.bot){const incoming=g+(j>=0?aiValue(j,k):0),outgoing=t+(x>=0?aiValue(x,k):0);if(incoming<outgoing*1.05||q.cash+g-t<reserve(k)&&t>g)return 'Компьютер не согласен на эту сделку. Предложите более выгодный обмен.'}
  if(j>=0)S.assets[j].owner=k;if(x>=0)S.assets[x].owner=i;p.cash+=t-g;q.cash+=g-t;log(p.name+' и '+q.name+' заключают сделку.');
  if(S.phase==='debt'&&p.cash>=S.queue[0].amount)processQueue();
  return '';
}
// Test tools use the same rules; reset pending choices when explicitly jumping to a new scenario.
function debugReady(i=S?.cur){
  if(!S||!Number.isInteger(i)||!S.players[i]||S.players[i].dead)return false;
  if(S.draw){const {deck,idx}=S.draw;if(!S.decks[deck].includes(idx))S.decks[deck].push(idx)}
  S.cur=i;S.phase='roll';S.queue=[];S.after=null;S.auction=null;S.draw=null;S.bonus=false;S.double=0;S.dice=[0,0];P().jail=false;P().wait=0;S.message='Тест: выберите действие.';return true;
}
function debugBalance(i,amount){if(!S||!S.players[i]||S.players[i].dead||!Number.isSafeInteger(amount)||amount<0||amount>1000000)return false;S.players[i].cash=amount;log('ТЕСТ · баланс '+S.players[i].name+': '+money(amount),'event');if(S.phase==='debt'&&S.queue[0]?.from===i&&amount>=S.queue[0].amount)processQueue();return true}
function debugTeleport(i,j){if(!Number.isInteger(j)||j<0||j>=board.length||!debugReady(i))return false;const from=P().pos;P().pos=j;S.dice=[1,1];emit({type:'motion',player:i,from,to:j,distance:null});log('ТЕСТ · '+P().name+' → '+board[j].n,'event');land();return true}
function debugScenario(name){
  if(!S||!['fresh','buy','auction','rent','debt','build','jail','card'].includes(name))return false;
  const human=living().find(i=>!S.players[i].bot)??living()[0], other=living().find(i=>i!==human);
  if(name==='fresh'){fresh([{name:'Тестовый игрок',token:0,bot:false},{name:'Тестовый соперник',token:1,bot:false}]);return true}
  if(other===undefined||!debugReady(human))return false;
  if(name==='buy'||name==='auction'){let j=1;for(const x of groupIds(board[j].g)){Object.assign(S.assets[x],{owner:null,level:0,mortgage:false})}P().cash=1600;P().pos=j;land();if(name==='auction')startAuction()}
  else if(name==='rent'||name==='debt'){let j=1;for(const x of groupIds(board[j].g)){Object.assign(S.assets[x],{owner:other,level:1,mortgage:false})}P().cash=name==='debt'?0:1600;P().pos=j;land()}
  else if(name==='build'){for(const x of groupIds(0))Object.assign(S.assets[x],{owner:human,level:0,mortgage:false});P().cash=1600;P().pos=1;S.phase='end';S.message='Тест: откройте управление собственностью.'}
  else if(name==='jail'){P().pos=20;P().jail=true;P().wait=0;S.message='Тест: ожидание документов.'}
  else if(name==='card'){P().pos=3;drawCard('chance')}
  else return false;
  log('ТЕСТ · сценарий '+name,'event');return true;
}
return {get state(){return S},set state(v){restore(v,skin)},get skin(){return skin},board,groups,cards,themes,restore,fresh,applyTheme,switchTheme,cardData,P,living,own,groupIds,complete,color,mortgage,redeem,rent,logKind,log,cash,endCheck,advance,finishMove,settle,processQueue,sendJail,move,goto,land,drawCard,applyCard,roll,buy,startAuction,auctionStep,bankrupt,stocks,buildOK,sellOK,mortgageOK,manager,manageAllowed,manageAction,tradeable,executeTrade,release,useFree,actingIndex,actingBot,aiValue,reserve,botAction,debugReady,debugBalance,debugTeleport,debugScenario};
}
if(typeof module!=='undefined'&&module.exports)module.exports=createGameEngine;
