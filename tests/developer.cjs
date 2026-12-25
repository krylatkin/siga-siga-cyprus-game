const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=['dist/themes.js','dist/engine.js'].map(x=>fs.readFileSync(x,'utf8')).join('\n')+'\n'+fs.readFileSync('dist/game.js','utf8').split("$('#newBtn').onclick=setup;")[0]+'\n'+fs.readFileSync('dist/developer.js','utf8');
const elements=new Map(),storage=new Map();
function make(){return {textContent:'',innerHTML:'',value:'',open:false,disabled:false,children:[],style:{},dataset:{},classList:{add(){},remove(){},toggle(){}},querySelectorAll(){return []},append(e){this.children.push(e)},setAttribute(){},showModal(){this.open=true},close(){this.open=false},remove(){}}}
function get(s){if(!elements.has(s))elements.set(s,make());return elements.get(s)}
const context={console,Math,clearTimeout,setTimeout,window:{},document:{body:make(),querySelector:get,querySelectorAll:()=>[],createElement:make,addEventListener(){}},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}};
vm.createContext(context);
vm.runInContext(code+"\nglobalThis.test={fresh,engine,render,switchTheme};",context);
const t=context.test,dev=context.window.SigaDeveloper;
t.fresh(['Alice','Bob']);t.engine.debugBalance(0,1234);t.render();
const normal=storage.get('siga-siga-game-v1');assert(normal);
dev.enter();assert(dev.isActive());t.engine.debugBalance(0,5);t.engine.debugScenario('auction');t.switchTheme('food');t.render();assert.equal(storage.get('siga-siga-game-v1'),normal);assert.equal(storage.get('siga-skin'),undefined);assert.equal(t.engine.skin,'food');
dev.exit();assert(!dev.isActive());assert.equal(t.engine.state.players[0].cash,1234);assert.equal(t.engine.state.phase,'roll');assert.equal(t.engine.skin,'classic');assert.equal(storage.get('siga-siga-game-v1'),normal);
console.log('PASS: dev mode is isolated; changes to balances, auction and theme do not touch the ordinary save; exit restores state.');
