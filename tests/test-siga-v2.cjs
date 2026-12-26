const assert = require('node:assert/strict');
const { loadAdapter } = require('./helpers/browser.cjs');
let seed=20261225; const seededMath=Object.create(Math); seededMath.random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
const { engine: t, fresh, formatLog } = loadAdapter({ start: false, math: seededMath });
fresh([{name:'Human',bot:false,token:5},{name:'AI',bot:true,token:2}]);let s=t.state;assert.equal(s.players[0].token,5);assert.equal(s.players[1].token,2);
assert.equal(t.actingBot(),false);t.advance();assert.equal(t.actingBot(),true);
s.players[1].pos=1;t.land();assert.equal(s.phase,'buy');t.botAction();assert.equal(s.assets[1].owner,1);
assert.ok(formatLog({text:'AI получает €200',kind:'income'}).includes('log-income'));
assert.ok(formatLog('Игрок платит €50').includes('log-expense'));
let games=0,steps=0,finished=0;
for(let g=0;g<12;g++){
fresh(Array.from({length:3},(_,i)=>({name:'AI'+i,bot:true,token:i})));
s=t.state;
for(let i=0;i<20000&&s.phase!=='won';i++){assert.ok(t.actingBot());t.botAction();steps++;assert.ok(s.players.every(p=>Number.isFinite(p.cash)&&p.cash>=0));assert.ok(s.assets.every(a=>a.owner===null||!s.players[a.owner].dead));}
if(s.phase==='won')finished++;games++;
}
assert.ok(finished>=11,'At least 11 of 12 seeded simulations must finish within the action limit');
console.log('PASS: token selection, acting bot, game actions, colored legacy/current logs; simulated',games,'full games,',finished,'finished,',steps,'AI actions');
