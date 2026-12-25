const fs=require('fs'),vm=require('vm'),assert=require('assert');
const code=fs.readFileSync('dist/themes.js','utf8')+'\n'+fs.readFileSync('dist/engine.js','utf8')+'\n'+fs.readFileSync('dist/game.js','utf8').split("$('#newBtn').onclick=setup;")[0];
const elements=new Map(),storage=new Map();
function make(){return {textContent:'',innerHTML:'',value:'',open:false,disabled:false,children:[],style:{},dataset:{},classList:{add(){},remove(){}},querySelectorAll(){return []},append(e){this.children.push(e)},setAttribute(){},showModal(){this.open=true},close(){this.open=false},remove(){}}}
function get(s){if(!elements.has(s))elements.set(s,make());return elements.get(s)}
const context={console,Math,clearTimeout,setTimeout,document:{querySelector:get,querySelectorAll:()=>[],createElement:make},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},confirm:()=>{throw new Error('Native confirm unavailable in embedded browser')},alert:()=>{throw new Error('Native alert unavailable')}};
vm.createContext(context);
vm.runInContext(code+"\nglobalThis.test={setup,fresh,get:()=>engine.state};",context);
context.test.setup();assert(get('#dialog').open);get('#startGame').onclick();
assert.equal(context.test.get().players.length,2);assert.equal(context.test.get().players[0].cash,1600);assert.equal(context.test.get().players[1].cash,1600);assert.equal(context.test.get().phase,'roll');assert(!get('#dialog').open);assert(JSON.parse(storage.get('siga-siga-game-v1')).players[0].cash===1600);
context.test.get().players[0].cash=123;context.test.get().assets[1].owner=0;
context.test.setup();assert(get('#dialog').open);assert(get('#dialogBody').innerHTML.includes('заменит текущую'));
get('#count').value='4';get('#count').onchange();get('#startGame').onclick();
const s=context.test.get();assert.equal(s.players.length,4);assert(s.players.every(p=>p.cash===1600&&p.pos===0));assert(s.assets.every(a=>a.owner===null));assert.equal(s.phase,'roll');assert(!get('#dialog').open);assert.equal(JSON.parse(storage.get('siga-siga-game-v1')).players.length,4);
console.log('PASS: new game without previous save and restart from previous save in environment blocking native confirm; 2 and 4 players, €1600 each, assets reset, storage updated.');
