const assert = require('node:assert/strict');
const { loadAdapter } = require('./helpers/browser.cjs');
const { engine: t, fresh, switchTheme } = loadAdapter({ start: false });
fresh(['Alice','Bob']);
const s=t.state;s.players[0].cash=741;s.players[0].pos=1;s.assets[1].owner=0;s.assets[1].level=2;s.assets[2].mortgage=true;s.assets[2].owner=1;s.dice=[4,5];s.phase='auction';s.auction={j:36,bid:200,leader:0,turn:1,active:[0,1]};
const numeric=JSON.stringify(t.board.map(({n,...b})=>b)), original=t.board.map(b=>b.n).join('|'), unchanged=JSON.stringify([s.players,s.assets,s.dice,s.decks,s.auction]), baseRent=t.rent(1);
for(const [key,theme] of Object.entries(t.themes)){
 if(key!=='classic') assert.equal(theme.names.length,22);
 assert.equal(switchTheme(key),true);
 assert.equal(t.skin,key);
 assert.equal(JSON.stringify(t.board.map(({n,...b})=>b)),numeric);
 assert.equal(JSON.stringify([s.players,s.assets,s.dice,s.decks,s.auction]),unchanged);
 assert.equal(t.rent(1),baseRent);
 if(key!=='classic')assert.equal(t.board[1].n,theme.names[0]);
 assert.equal(s.skin,key);
 assert.ok(s.message.includes(t.board[36].n));
}
switchTheme('classic');assert.equal(t.board.map(b=>b.n).join('|'),original);
s.phase='card';s.draw={deck:'chance',idx:6};
switchTheme('coffee');assert.ok(s.message.includes(t.board[36].n));assert.deepEqual(Array.from(t.cardData('chance',6).slice(2)),['goto',36]);
switchTheme('night');assert.deepEqual(Array.from(t.cardData('daily',2).slice(2)),['cash',-40]);
assert.equal(switchTheme('not-a-theme'),false);
console.log('PASS: all themes, unchanged prices/rents, ownership, cash, positions, auction, decks and card effect; classic restored.');
