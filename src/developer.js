/* Developer sandbox. The ordinary save is deliberately never written while active. */
(() => {
  'use strict';
  const btn=$('#devBtn'), badge=$('#devBadge'), badgeBtn=$('#devBadgeBtn');
  let selectedPlayer=null;
  function paint(){
    btn.textContent=devSession?'Тест ✓':'Тест';
    btn.setAttribute('aria-pressed',String(!!devSession));
    badge.hidden=!devSession;
    document.body.classList.toggle('dev-active',!!devSession);
  }
  function enter(){
    if(busy||!engine.state||devSession)return;
    session.cancelBot();
    devSession={state:engine.state,skin:engine.skin,soundOn};
    engine.restore(JSON.parse(JSON.stringify(engine.state)),engine.skin);
    selectedPlayer=engine.state.cur;paint();session.refresh();open();
  }
  function exit(){
    if(busy||!devSession)return;
    const saved=devSession;devSession=null;
    engine.restore(saved.state,saved.skin);selectedPlayer=null;
    soundOn=saved.soundOn;
    closeDialog();paint();paintSound();session.refresh();
  }
  const closeBtn = '<button type="button" class="close" id="closeDialog" aria-label="Закрыть">×</button>';
  function open(opener){
    if(busy||!engine.state)return;
    if(!devSession){
      showDeveloperDialog('<div class="head"><h2 id="dialogTitle">Режим разработчика</h2>'+closeBtn+'</div><p>Откройте временную тестовую копию текущей партии. Можно менять баланс, броски и позиции, не затрагивая обычное сохранение.</p><p class="notice">После выхода из теста исходная партия восстановится. Перезагрузка страницы также возвращает обычную игру.</p><button id="devEnter" class="wide">Начать тестирование</button>', opener);
      $('#devEnter').onclick=enter;return;
    }
    const s=engine.state,players=living();
    if(!players.includes(selectedPlayer))selectedPlayer=s.cur;
    const playerOptions=players.map(i=>'<option value="'+i+'" '+(i===selectedPlayer?'selected':'')+'>'+esc(s.players[i].name)+(s.players[i].bot?' · ИИ':'')+'</option>').join('');
    const cellOptions=board.map((b,j)=>'<option value="'+j+'" '+(j===s.players[selectedPlayer].pos?'selected':'')+'>'+(j+1)+' · '+esc(b.n)+'</option>').join('');
    const diceOptions=[1,2,3,4,5,6].map(n=>'<option value="'+n+'">'+n+'</option>').join('');
    const scenarios=[['buy','Покупка'],['auction','Аукцион'],['rent','Оплата аренды'],['debt','Долг / банкротство'],['build','Строительство'],['jail','Миграция'],['card','Карточка события'],['fresh','Чистая тестовая партия']];
    showDeveloperDialog('<div class="head"><div><div class="eyebrow">ТЕСТОВАЯ КОПИЯ</div><h2 id="dialogTitle">Панель разработчика</h2></div>'+closeBtn+'</div><p class="subtle">Раунд '+s.round+' · фаза '+esc(s.phase)+' · изменения не сохраняются в обычную партию. ИИ на паузе, шаг запускается вручную.</p><div id="devError" role="status" aria-live="polite"></div><label for="devPlayer">Игрок</label><select id="devPlayer">'+playerOptions+'</select><div class="dev-box"><h3>Баланс</h3><div class="dev-inline"><input id="devCash" type="number" min="0" max="1000000" step="1" value="'+s.players[selectedPlayer].cash+'" aria-label="Баланс в евро"><button id="devBalance">Установить</button></div></div><div class="dev-box"><h3>Положение</h3><label for="devCell">Клетка (выполнить её действие)</label><select id="devCell">'+cellOptions+'</select><button id="devTeleport" class="wide secondary">Переместить</button></div><div class="dev-box"><h3>Фиксированный бросок</h3><div class="dev-inline"><select id="devDie1" aria-label="Первый кубик">'+diceOptions+'</select><select id="devDie2" aria-label="Второй кубик">'+diceOptions+'</select><button id="devRoll" '+(s.phase==='roll'?'':'disabled')+'>Бросить</button></div><p class="subtle">Доступно в фазе броска текущего игрока. Срабатывают обычные правила, включая дубли.</p></div><div class="dev-box"><h3>Готовые сценарии</h3><div class="dev-scenarios">'+scenarios.map(([key,label])=>'<button class="secondary" data-scenario="'+key+'">'+label+'</button>').join('')+'</div></div><div class="dev-inline"><button id="devStep" class="secondary" '+(actingBot()&&s.phase!=='won'?'':'disabled')+'>Шаг ИИ</button><button id="devExit" class="danger">Вернуться к партии</button></div>', opener);
    function fail(msg){$('#devError').textContent=msg;}
    $('#devPlayer').onchange=()=>{selectedPlayer=+$('#devPlayer').value;open()};
    $('#devBalance').onclick=()=>{const v=$('#devCash').value;if(v===''||!engine.debugBalance(selectedPlayer,Number(v))){fail('Введите целое число от 0 до 1 000 000.');return}session.changed();fail('Баланс обновлён.');};
    $('#devTeleport').onclick=()=>{const cell=+$('#devCell').value;closeDialog();perform(()=>engine.debugTeleport(selectedPlayer,cell))};
    $('#devRoll').onclick=()=>{const ds=[+$('#devDie1').value,+$('#devDie2').value];closeDialog();perform(()=>engine.roll(ds),true)};
    document.querySelectorAll('[data-scenario]').forEach(b=>b.onclick=()=>{if(!engine.debugScenario(b.dataset.scenario)){fail('Нужны два активных игрока. Начните чистую тестовую партию.');return}closeDialog();session.changed()});
    $('#devStep').onclick=()=>{closeDialog();perform(botAction,s.phase==='roll')};
    $('#devExit').onclick=exit;
  }
  btn.onclick=()=>open(btn);badgeBtn.onclick=()=>open(badgeBtn);
  document.addEventListener('keydown',e=>{if(e.altKey&&e.shiftKey&&e.code==='KeyD'){e.preventDefault();open()}});
  paint();
  // Small entry point for automated integration tests.
  window.SigaDeveloper={open,enter,exit,isActive:()=>!!devSession};
})();
