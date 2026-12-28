const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const elements=new Map(), listeners={};
const mock=(id)=>({id,dataset:{},style:{setProperty(k,v){this[k]=v}},attributes:{},classList:{add(){},remove(){},toggle(){}},clientWidth:320,clientHeight:320,scrollLeft:0,scrollTop:0,disabled:false,
  setAttribute(k,v){this.attributes[k]=v},
  getAttribute(k){return this.attributes[k]},
  querySelector(){return {getBoundingClientRect:()=>({bottom:405})}},
  scrollIntoView(){this.revealed=true},
  getBoundingClientRect(){const width=id==='board'?320*(parseFloat(this.style['--board-width'])||100)/100:320;return {width,height:id==='turnDock'?175:width,left:0,top:id==='turnDock'?388:100}},
  addEventListener(name,fn){listeners[id+':'+name]=fn}});
const get=id=>{if(!elements.has(id))elements.set(id,mock(id));return elements.get(id)};
const tabs=['players','owned','log','board'].map(key=>{const el=mock(key);el.dataset.mobileTab=key;el.setAttribute('aria-controls',key+'Panel');return el});
const mq={matches:true,addEventListener(name,fn){listeners.media=fn}};
const gameText = require('../src/i18n/locales/ru/game.json');
const sandbox={console,Math,Date,onLanguageChange(){},translate:key=>gameText[key.split(':')[1]],matchMedia:()=>mq,tileCenter:j=>j===10?[92,92]:[8,92],engine:{state:{}},P:()=>({pos:0}),document:{getElementById:get,querySelector:()=>({offsetHeight:20}),querySelectorAll:()=>tabs,documentElement:get('root'),body:get('body'),addEventListener(){},fullscreenEnabled:false},window:{scrollTo(x,y){this.scrollY=y},innerHeight:568,scrollY:0,getComputedStyle:()=>({position:'fixed'}),addEventListener(){}}};
vm.createContext(sandbox);vm.runInContext(fs.readFileSync('src/mobile.js','utf8'),sandbox);
const v=get('boardViewport'),b=get('board'), root=get('root');
assert.equal(b.style['--board-width'],'100%');assert.equal(v.dataset.zoom,'1');assert.equal(root.style['--dock-height'],'175px');assert.equal(root.style['--fit-board'],'256px');
get('zoomIn').onclick();assert.equal(b.style['--board-width'],'150%');
sandbox.window.SigaMobile.onRender(10);get('focusPlayer').onclick();assert.equal(b.style['--board-width'],'200%');assert(v.scrollLeft>0&&v.scrollTop>0);
get('zoomReset').onclick();assert.equal(b.style['--board-width'],'100%');assert.equal(v.scrollLeft,0);assert.equal(v.scrollTop,0);
tabs[2].onclick();assert.equal(get('gameSidebar').dataset.tab,'log');assert.equal(tabs[2].attributes['aria-pressed'],'true');assert.equal(get('logPanel').revealed,true);
sandbox.window.scrollY=150;
tabs[3].onclick();
assert.equal(get('gameSidebar').dataset.tab,'board');
assert.equal(sandbox.window.scrollY,0);
let prevented=false;
const start={touches:[{clientX:100,clientY:100},{clientX:200,clientY:100}],cancelable:true,preventDefault(){prevented=true}};
listeners['boardViewport:touchstart'](start);
listeners['boardViewport:touchmove']({...start,touches:[{clientX:50,clientY:100},{clientX:250,clientY:100}]});
assert(prevented);assert.equal(b.style['--board-width'],'200%');
listeners['boardViewport:touchend']({touches:[]});
mq.matches=false;listeners.media();assert.equal(b.style['--board-width'],'100%');
assert.equal(get('fullScreen').attributes['aria-label'],'Компактный вид');
console.log('PASS: responsive overview, zoom, player focus, pinch, mobile tabs, desktop reset.');
get('zoomIn').onclick();
assert.equal(b.style['--board-width'],'150%');
get('fullScreen').onclick();
assert.equal(get('fullScreen').attributes['aria-pressed'],'true');
get('fullScreen').onclick();
assert.equal(get('fullScreen').attributes['aria-pressed'],'false');
