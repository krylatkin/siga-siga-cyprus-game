/* Developer sandbox. The ordinary save is deliberately never written while active. */
(() => {
  'use strict';
  const devText = (key, values) => translate('developer:' + key, values);
  const btn=$('#devBtn'), badge=$('#devBadge'), badgeBtn=$('#devBadgeBtn');
  let selectedPlayer=null;
  function paint(){
    btn.textContent=devSession?devText('active'):devText('open');
    btn.setAttribute('aria-pressed',String(!!devSession));
    badge.hidden=!devSession;
    document.body.classList.toggle('dev-active',!!devSession);
  }
  function enter(){
    if(busy||!engine.state||devSession)return;
    session.cancelBot();
    devSession={state:engine.state,skin:engine.skin,soundOn:soundEffects.enabled};
    engine.restore(JSON.parse(JSON.stringify(engine.state)),engine.skin);
    selectedPlayer=engine.state.cur;paint();session.refresh();open();
  }
  function exit(){
    if(busy||!devSession)return;
    const saved=devSession;devSession=null;
    engine.restore(saved.state,saved.skin);selectedPlayer=null;
    soundEffects.enabled=saved.soundOn;
    closeDialog();paint();paintSound();session.refresh();
  }
  const closeBtn = '<button type="button" class="close" id="closeDialog" aria-label="'+esc(devText('close'))+'">×</button>';
  function open(opener){
    if(busy||!engine.state)return;
    if(!devSession){
      showDeveloperDialog('<div class="head"><h2 id="dialogTitle">'+esc(devText('title'))+'</h2>'+closeBtn+'</div><p>'+esc(devText('intro'))+'</p><p class="notice">'+esc(devText('isolation'))+'</p><button id="devEnter" class="wide">'+esc(devText('enter'))+'</button>', opener);
      $('#devEnter').onclick=enter;return;
    }
    const s=engine.state,players=living();
    if(!players.includes(selectedPlayer))selectedPlayer=s.cur;
    const playerOptions=players.map(i=>'<option value="'+i+'" '+(i===selectedPlayer?'selected':'')+'>'+esc(s.players[i].name)+(s.players[i].bot?esc(devText('ai')):'')+'</option>').join('');
    const cellOptions=board.map((b,j)=>'<option value="'+j+'" '+(j===s.players[selectedPlayer].pos?'selected':'')+'>'+(j+1)+' · '+esc(tileName(j))+'</option>').join('');
    const diceOptions=[1,2,3,4,5,6].map(n=>'<option value="'+n+'">'+n+'</option>').join('');
    const scenarios=[['buy',esc(devText('buy'))],['auction',esc(devText('auction'))],['rent',esc(devText('rent'))],['debt',esc(devText('debt'))],['build',esc(devText('build'))],['jail',esc(devText('jail'))],['card',esc(devText('card'))],['fresh',esc(devText('fresh'))]];
    showDeveloperDialog('<div class="head"><div><div class="eyebrow">'+esc(devText('copy'))+'</div><h2 id="dialogTitle">'+esc(devText('tools'))+'</h2></div>'+closeBtn+'</div><p class="subtle">'+esc(devText('summary', {round:s.round, phase:devText('phase.' + s.phase)}))+'</p><div id="devError" role="status" aria-live="polite"></div><label for="devPlayer">'+esc(devText('player'))+'</label><select id="devPlayer">'+playerOptions+'</select><div class="dev-box"><h3>'+esc(devText('balance'))+'</h3><div class="dev-inline"><input id="devCash" type="number" min="0" max="1000000" step="1" value="'+s.players[selectedPlayer].cash+'" aria-label="'+esc(devText('euros'))+'"><button id="devBalance">'+esc(devText('set'))+'</button></div></div><div class="dev-box"><h3>'+esc(devText('position'))+'</h3><label for="devCell">'+esc(devText('chooseTile'))+'</label><select id="devCell">'+cellOptions+'</select><button id="devTeleport" class="wide secondary">'+esc(devText('move'))+'</button></div><div class="dev-box"><h3>'+esc(devText('fixedRoll'))+'</h3><div class="dev-inline"><select id="devDie1" aria-label="'+esc(devText('first'))+'">'+diceOptions+'</select><select id="devDie2" aria-label="'+esc(devText('second'))+'">'+diceOptions+'</select><button id="devRoll" '+(s.phase==='roll'?'':'disabled')+'>'+esc(devText('roll'))+'</button></div><p class="subtle">'+esc(devText('hint'))+'</p></div><div class="dev-box"><h3>'+esc(devText('scenarios'))+'</h3><div class="dev-scenarios">'+scenarios.map(([key,label])=>'<button class="secondary" data-scenario="'+key+'">'+label+'</button>').join('')+'</div></div><div class="dev-inline"><button id="devStep" class="secondary" '+(actingBot()&&s.phase!=='won'?'':'disabled')+'>'+esc(devText('step'))+'</button><button id="devExit" class="danger">'+esc(devText('exit'))+'</button></div>', opener);
    function fail(msg){$('#devError').textContent=msg;}
    $('#devPlayer').onchange=()=>{selectedPlayer=+$('#devPlayer').value;open()};
    $('#devBalance').onclick=()=>{const v=$('#devCash').value;if(v===''||!session.dispatch({type:'debugBalance',player:selectedPlayer,amount:Number(v)}).ok){fail(devText('invalidBalance'));return}session.refresh();fail(devText('updated'));};
    $('#devTeleport').onclick=()=>{const cell=+$('#devCell').value;closeDialog();playCommand({type:'debugTeleport',player:selectedPlayer,index:cell})};
    $('#devRoll').onclick=()=>{const ds=[+$('#devDie1').value,+$('#devDie2').value];closeDialog();playCommand({type:'debugRoll',dice:ds},true)};
    document.querySelectorAll('[data-scenario]').forEach(b=>b.onclick=()=>{if(!session.dispatch({type:'debugScenario',name:b.dataset.scenario,names:[devText('debugNames.0'), devText('debugNames.1')]}).ok){fail(devText('insufficientPlayers'));return}closeDialog();session.refresh()});
    $('#devStep').onclick=()=>{closeDialog();playCommand({type:'bot'},engine.botWillRoll())};
    $('#devExit').onclick=exit;
  }
  btn.onclick=()=>open(btn);badgeBtn.onclick=()=>open(badgeBtn);
  document.addEventListener('keydown',e=>{if(e.altKey&&e.shiftKey&&e.code==='KeyD'){e.preventDefault();open()}});
  paint();
  // Small entry point for automated integration tests.
  window.SigaDeveloper={open,enter,exit,isActive:()=>!!devSession};
})();
