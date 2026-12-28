import { portfolios } from './engine/portfolio.mts';
import { minimumBid } from './engine/commands.mts';
/* Game engine: no DOM, storage, timers, audio or rendering. Each instance has its own state, board and random source. */
import { classicContent, tradeErrors } from './engine/content.mts';
import { createInitialState, canResume } from './engine/state.mts';
import { describeEvent, cardLogKind, fallbackReason, fallbackText } from './engine/events.mts';
import { createRandomActions } from './engine/random.mts';

export function createGameEngine({
  content = classicContent,
  random = Math.random,
  onEvent = () => {},
  themeConfig = { classic: classicContent.theme },
} = {}) {
  let S = null;
  const money = (n) => '€' + Number(n).toLocaleString('ru-RU');
  const emit = (e) => onEvent(e);
  const groups = [
    ['#9b5b39', 10, 50],
    ['#469fc4', 15, 60],
    ['#df8d26', 20, 80],
    ['#d25148', 25, 100],
    ['#cb6290', 30, 120],
    ['#c2a026', 35, 150],
    ['#438b4f', 40, 180],
    ['#31588e', 50, 220],
  ].map((values, i) => [content.groups[i], ...values]);
  const board = [
    { type: 'start' },
    { p: 60, g: 0, type: 'property' },
    { p: 80, g: 0, type: 'property' },
    { type: 'chance' },
    { p: 100, g: 1, type: 'property' },
    { p: 120, g: 1, type: 'property' },
    { p: 200, type: 'transport' },
    { p: 140, g: 1, type: 'property' },
    { p: 150, type: 'utility' },
    { type: 'daily' },
    { type: 'beach' },
    { p: 160, g: 2, type: 'property' },
    { p: 160, g: 2, type: 'property' },
    { type: 'tax', amount: 50 },
    { p: 180, g: 2, type: 'property' },
    { p: 180, g: 3, type: 'property' },
    { p: 200, type: 'transport' },
    { p: 200, g: 3, type: 'property' },
    { p: 200, g: 3, type: 'property' },
    { type: 'chance' },
    { type: 'migration' },
    { p: 220, g: 4, type: 'property' },
    { p: 220, g: 4, type: 'property' },
    { type: 'daily' },
    { p: 240, g: 4, type: 'property' },
    { p: 240, g: 5, type: 'property' },
    { p: 200, type: 'transport' },
    { p: 260, g: 5, type: 'property' },
    { p: 280, g: 5, type: 'property' },
    { p: 150, type: 'utility' },
    { type: 'inspect' },
    { p: 300, g: 6, type: 'property' },
    { p: 320, g: 6, type: 'property' },
    { type: 'chance' },
    { p: 350, g: 6, type: 'property' },
    { p: 200, type: 'transport' },
    { p: 400, g: 7, type: 'property' },
    { p: 450, g: 7, type: 'property' },
    { type: 'daily' },
    { type: 'tax', amount: 150 },
  ].map((cell, i) => ({ ...cell, n: content.board[i] }));
  function deckWithText(deck, effects) {
    return effects.map((effect, i) => {
      const { title, description } = content[deck][i];
      return [title, description, ...effect];
    });
  }
  const cards = {
    chance: deckWithText('chance', [
      ['cash', 150],
      ['jail'],
      ['free'],
      ['move', 3],
      ['move', -3],
      ['airport'],
      ['goto', 36],
      ['goto', 10],
      ['goto', 0],
      ['cash', -50],
      ['repair', 25, 100],
      ['cash', 100],
      ['cash', 80],
      ['each', 25],
      ['cash', -40],
      ['goto', 2],
    ]),
    daily: deckWithText('daily', [
      ['cash', -150],
      ['cash', -30],
      ['cash', -40],
      ['cash', -100],
      ['cash', -100],
      ['cash', 50],
      ['cash', 10],
      ['cash', 100],
      ['each', 20],
      ['cash', 20],
      ['cash', -60],
      ['cash', 120],
      ['repair', 20, 80],
      ['cash', 75],
      ['reward', 20, 80],
      ['cash', 50],
    ]),
  };
  const { shuffle, diceRoll } = createRandomActions(random);
  const themes = themeConfig;
  const baseNames = board.map((b) => b.n);
  let skin = 'classic';
  function applyTheme(key) {
    if (!Object.hasOwn(themes, key)) key = 'classic';
    skin = key;
    let t = themes[key],
      n = 0;
    board.forEach((b, j) => {
      b.n = b.type === 'property' ? t.names?.[n++] || baseNames[j] : baseNames[j];
    });
  }
  function cardData(deck, idx) {
    let base = cards[deck][idx],
      override = themes[skin][deck]?.[idx];
    if (base[2] === 'goto' && base[3] === 0 && S?.rules) {
      return [override?.[0] ?? base[0], base[1].replace('€200', money(S.rules.salary)), ...base.slice(2)];
    }
    if (skin === 'classic') return base;
    let c = [...base];
    if (override) {
      c[0] = override[0];
      if (override[1]) c[1] = override[1];
    }
    if (c[2] === 'goto' && board[c[3]].type === 'property') {
      c[0] = override?.[0] || content.newAddress;
      c[1] = content.goTo.replace('{{property}}', () => board[c[3]].n);
    }
    return c;
  }
  function switchTheme(next) {
    if (!Object.hasOwn(themes, next)) return false;
    applyTheme(next);
    if (S) {
      S.skin = skin;
      if (S.phase === 'buy') {
        let b = board[P().pos];
        promptTurn('themedBuy', { ...place(P().pos), amount: b.p });
      }
      if (S.phase === 'auction') promptTurn('auction', place(S.auction.j));
      if (S.phase === 'card' && S.draw)
        promptTurn('card', { ...S.draw, description: cardData(S.draw.deck, S.draw.idx)[1] });
    }
    return true;
  }
  function fresh(names, rules) {
    S = createInitialState(names, skin, board, {
      chance: shuffle(cards.chance.map((_, i) => i)),
      daily: shuffle(cards.daily.map((_, i) => i)),
    }, money, rules);
    return S;
  }
  const P = () => S.players[S.cur],
    living = () => S.players.map((p, i) => (!p.dead ? i : null)).filter((i) => i !== null),
    own = (i) => S.assets.map((a, j) => (a.owner === i ? j : null)).filter((x) => x !== null),
    groupIds = (g) =>
      board.map((b, i) => (b.type === 'property' && b.g === g ? i : null)).filter((i) => i !== null),
    complete = (g, i) => groupIds(g).every((j) => S.assets[j].owner === i && !S.assets[j].mortgage);
  const color = (j) =>
    board[j].type === 'property'
      ? groups[board[j].g][1]
      : board[j].type === 'transport'
        ? '#477778'
        : '#c1975a';
  const mortgage = (j) => Math.floor(board[j].p / 2),
    redeem = (j) => mortgage(j) + Math.ceil((mortgage(j) * 0.1) / 5) * 5;
  const rentSchedule = j => [1, 2, 3, 7, 12, 18, 30].map(factor => groups[board[j].g][2] * factor);
  function rent(j) {
    let b = board[j],
      a = S.assets[j];
    if (a.owner === null || a.mortgage) return 0;
    if (b.type === 'property')
      return rentSchedule(j)[a.level ? a.level + 1 : Number(complete(b.g, a.owner))];
    let count = own(a.owner).filter((x) => board[x].type === b.type && !S.assets[x].mortgage).length;
    if (b.type === 'transport') return [0, 25, 50, 100, 150][count];
    return (S.dice[0] + S.dice[1]) * (count === 2 ? 9 : 4);
  }
  function logKind(t) {
    if (/банкрот|миграцион|штраф|не хватает|Документы ещё|платит/i.test(t)) return 'expense';
    if (/получает|получил|зарплат|выигрывает аукцион/i.test(t)) return 'income';
    if (/покупает|выкуп|залог|продажа/i.test(t)) return 'property';
    if (/строит|построек|резорт/i.test(t)) return 'build';
    if (/аукцион|предлагает|пасует|сделк/i.test(t)) return 'auction';
    if (/тянет карту|карточк/i.test(t)) return 'event';
    return 'move';
  }
  function describe(code, params = {}) {
    return describeEvent(skin, code, params);
  }
  function actor(playerId = S.cur) {
    return { playerId, player: S.players[playerId].name };
  }
  function place(propertyId) {
    return { propertyId, property: board[propertyId].n };
  }
  function paymentReason(reasonCode, propertyId) {
    const details = propertyId === undefined ? { reasonCode } : { reasonCode, ...place(propertyId) };
    return { why: fallbackReason(reasonCode, details.property), details };
  }
  function promptTurn(code, params) {
    S.messageEvent = describe(code, params);
    S.message = fallbackText(S.messageEvent, money);
  }
  function report(code, kind, params) {
    const event = describe(code, params);
    log(fallbackText(event, money), kind, event);
  }
  function log(t, kind, event) {
    kind = kind || logKind(t);
    S.log.unshift(event ? { text: t, kind, event } : { text: t, kind });
    S.log = S.log.slice(0, 150);
    if (kind !== 'move') emit({ type: 'sound', kind });
  }
  function cash(i, a, why, details = {}) {
    S.players[i].cash += a;
    const kind = a >= 0 ? 'income' : 'expense';
    report(kind, kind, { ...actor(i), amount: Math.abs(a), reason: why, ...details });
  }
  function propertyCash(i, amount, code, propertyId) {
    const { why, details } = paymentReason(code, propertyId);
    cash(i, amount, why, details);
  }
  function endCheck() {
    if (living().length === 1) {
      S.phase = 'won';
      promptTurn('won', actor(living()[0]));
      emit({ type: 'sound', kind: 'win' });
      return true;
    }
    return false;
  }
  function advance() {
    if (endCheck()) return;
    let n = S.cur;
    do {
      n = (n + 1) % S.players.length;
      if (n === 0) {
        if (S.rules?.rounds && S.round >= S.rules.rounds) {
          const rows = portfolios(S, { board, groups, groupIds, redeem });
          const score = S.rules.scoring;
          const winner = living().sort((a, b) => rows[b][score] - rows[a][score] ||
            rows[b].cash - rows[a].cash || a - b)[0];
          S.winner = winner;
          S.phase = 'won';
          promptTurn('won', actor(winner));
          emit({ type: 'sound', kind: 'win' });
          return;
        }
        S.round++;
      }
    } while (S.players[n].dead);
    S.cur = n;
    S.turn++;
    S.double = 0;
    S.bonus = false;
    S.dice = [0, 0];
    S.phase = 'roll';
    S.draw = null;
    promptTurn(P().jail ? 'waiting' : 'roll');
    report(P().bot ? 'botTurn' : 'turn', 'turn', actor());
  }
  function finishMove() {
    if (endCheck()) return;
    if (P().dead) {
      advance();
      return;
    }
    if (S.bonus && !P().jail) {
      S.phase = 'roll';
      promptTurn('bonus');
      S.bonus = false;
    } else {
      S.phase = 'end';
      promptTurn('end');
    }
  }
  function settle(list, after = 'finish') {
    S.queue = list.filter((x) => x.amount > 0);
    S.after = after;
    processQueue();
  }
  function processQueue() {
    while (S.queue.length) {
      let d = S.queue[0],
        p = S.players[d.from];
      if (p.dead) {
        S.queue.shift();
        continue;
      }
      if (p.cash < d.amount) {
        S.phase = 'debt';
        promptTurn('debt', { ...actor(d.from), missing: d.amount - p.cash, amount: d.amount });
        return;
      }
      p.cash -= d.amount;
      if (d.to !== null && !S.players[d.to].dead) S.players[d.to].cash += d.amount;
      report(d.to === null ? 'expense' : 'transfer', 'expense', {
        ...actor(d.from),
        amount: d.amount,
        reason: d.why,
        ...d.details,
        ...(d.to === null ? {} : { recipientId: d.to, recipient: S.players[d.to].name }),
      });
      S.queue.shift();
    }
    let a = S.after;
    S.after = null;
    if (P().dead) {
      advance();
      return;
    }
    if (a === 'release') {
      P().jail = false;
      P().wait = 0;
      S.phase = 'roll';
      promptTurn('released');
    } else if (a === 'forcedMove') {
      P().jail = false;
      P().wait = 0;
      S.bonus = false;
      move(S.dice[0] + S.dice[1]);
    } else finishMove();
  }
  function sendJail() {
    emit({ type: 'motion', player: S.cur, from: P().pos, to: 20, distance: null });
    P().pos = 20;
    P().jail = true;
    P().wait = 0;
    S.bonus = false;
    S.double = 0;
    report('office', 'expense', actor());
    finishMove();
  }
  function move(distance) {
    let p = P(),
      old = p.pos,
      total = old + distance;
    if (distance > 0 && total >= 40) {
      const { why, details } = paymentReason('start');
      const salary = S.rules?.salary ?? 200;
      if (salary) cash(S.cur, salary, why, details);
    }
    p.pos = ((total % 40) + 40) % 40;
    emit({ type: 'motion', player: S.cur, from: old, to: p.pos, distance });
    report('moved', board[p.pos].type === 'migration' ? 'expense' : 'move', { ...actor(), ...place(p.pos) });
    land();
  }
  function goto(j) {
    let distance = (j - P().pos + 40) % 40;
    move(distance || 40);
  }
  function land() {
    const j = P().pos,
      b = board[j],
      a = S.assets[j];
    if (b.p) {
      if (a.owner === null) {
        S.phase = 'buy';
        promptTurn('buy', { ...place(j), amount: b.p });
      } else if (a.owner !== S.cur && !a.mortgage) {
        let fee = rent(j);
        settle([
          {
            from: S.cur,
            to: a.owner,
            amount: fee,
            ...paymentReason('rent', j),
          },
        ]);
        if (S.phase !== 'debt')
          promptTurn('rent', { amount: fee, next: S.message, nextCode: S.messageEvent.code });
      } else finishMove();
    } else if (b.type === 'inspect') sendJail();
    else if (b.type === 'tax')
      settle([
        { from: S.cur, to: null, amount: b.amount, ...paymentReason('tax', j) },
      ]);
    else if (b.type === 'chance' || b.type === 'daily') drawCard(b.type);
    else finishMove();
  }
  function drawCard(deck) {
    if (!S.decks[deck].length)
      S.decks[deck] = shuffle(
        cards[deck]
          .map((_, i) => i)
          .filter((i) => !(deck === 'chance' && i === 2 && S.players.some((p) => p.free))),
      );
    let idx = S.decks[deck].shift();
    S.draw = { deck, idx };
    S.phase = 'card';
    promptTurn('card', { deck, idx, description: cardData(deck, idx)[1] });
    report('cardDrawn', cardLogKind(deck, idx, skin), {
      ...actor(),
      deck,
      idx,
      title: cardData(deck, idx)[0],
    });
  }
  function applyCard() {
    let { deck, idx } = S.draw,
      [title, desc, kind, a, b] = cardData(deck, idx),
      details = { reasonCode: 'card', deck, idx, cardTheme: skin };
    S.draw = null;
    if (kind !== 'free') S.decks[deck].push(idx);
    if (kind === 'cash') {
      if (a >= 0) {
        cash(S.cur, a, title, details);
        finishMove();
      } else settle([{ from: S.cur, to: null, amount: -a, why: title, details }]);
    } else if (kind === 'jail') sendJail();
    else if (kind === 'free') {
      P().free++;
      finishMove();
    } else if (kind === 'move') move(a);
    else if (kind === 'goto') goto(a);
    else if (kind === 'airport') {
      let d1 = (6 - P().pos + 40) % 40 || 40,
        d2 = (26 - P().pos + 40) % 40 || 40;
      move(Math.min(d1, d2));
    } else if (kind === 'each') {
      settle(
        living()
          .filter((i) => i !== S.cur)
          .map((i) => ({ from: i, to: S.cur, amount: a, why: title, details })),
      );
    } else if (kind === 'repair' || kind === 'reward') {
      let sum = own(S.cur).reduce((s, j) => s + (S.assets[j].level === 5 ? b : S.assets[j].level * a), 0);
      if (kind === 'reward') {
        cash(S.cur, sum, title, details);
        finishMove();
      } else settle([{ from: S.cur, to: null, amount: sum, why: title, details }]);
    }
  }
  function roll(forced) {
    if (S.phase !== 'roll') return false;
    if (
      forced !== undefined &&
      (!Array.isArray(forced) ||
        forced.length !== 2 ||
        forced.some((x) => !Number.isInteger(x) || x < 1 || x > 6))
    )
      return false;
    let p = P(),
      ds = forced ? [...forced] : [diceRoll(), diceRoll()];
    S.dice = ds;
    let d = ds[0] === ds[1],
      sum = ds[0] + ds[1];
    report('rolled', 'move', { ...actor(), first: ds[0], second: ds[1] });
    if (p.jail) {
      if (d) {
        p.jail = false;
        p.wait = 0;
        S.bonus = false;
        report('doublesRelease', 'move');
        move(sum);
      } else if (++p.wait >= 3) {
        settle(
          [
            {
              from: S.cur,
              to: null,
              amount: 50,
              ...paymentReason('release'),
            },
          ],
          'forcedMove',
        );
      } else {
        S.phase = 'end';
        promptTurn('attempt', { attempt: p.wait });
      }
      return;
    }
    S.double = d ? S.double + 1 : 0;
    S.bonus = d && S.rules?.extraRoll !== false;
    if (S.double === 3) {
      sendJail();
      return;
    }
    move(sum);
  }
  function buy() {
    let j = P().pos,
      b = board[j];
    if (S.phase !== 'buy' || P().cash < b.p) return;
    P().cash -= b.p;
    S.assets[j].owner = S.cur;
    report('purchased', 'property', { ...actor(), ...place(j), amount: b.p });
    finishMove();
  }
  function startAuction() {
    if (S.rules?.auctions === false) return finishMove();
    let j = P().pos;
    S.auction = { j, active: living(), bid: 0, leader: null, turn: S.cur };
    S.phase = 'auction';
    promptTurn('auction', place(j));
  }
  function auctionStep(bid) {
    let a = S.auction,
      i = a.turn;
    if (bid) {
      let min = minimumBid(a.bid);
      if (bid < min || bid > S.players[i].cash) return;
      a.bid = bid;
      a.leader = i;
      report('bid', 'auction', { ...actor(i), amount: bid });
    } else {
      a.active = a.active.filter((x) => x !== i);
      report('passed', 'auction', actor(i));
    }
    if (!a.active.length || (a.active.length === 1 && a.leader === a.active[0])) {
      if (a.leader !== null && a.active.includes(a.leader)) {
        S.players[a.leader].cash -= a.bid;
        S.assets[a.j].owner = a.leader;
        report('sold', 'income', { ...actor(a.leader), ...place(a.j), amount: a.bid });
      } else report('unsold', 'move');
      S.auction = null;
      finishMove();
      return;
    }
    let n = i;
    do {
      n = (n + 1) % S.players.length;
    } while (!a.active.includes(n) || n === a.leader);
    a.turn = n;
  }
  function bankrupt() {
    let d = S.queue[0];
    if (!d) return;
    let i = d.from,
      p = S.players[i],
      creditor = d.to;
    for (let j of own(i)) {
      let a = S.assets[j];
      if (a.level) {
        p.cash += Math.floor((a.level * groups[board[j].g][3]) / 2);
        a.level = 0;
      }
      a.owner = creditor;
      a.mortgage = creditor !== null && a.mortgage;
    }
    if (creditor !== null) {
      S.players[creditor].cash += p.cash;
      S.players[creditor].free += p.free;
    } else if (p.free) S.decks.chance.push(2);
    p.cash = 0;
    p.free = 0;
    p.dead = true;
    S.queue.shift();
    report('bankrupt', 'expense', actor(i));
    if (!endCheck()) processQueue();
  }
  function stocks() {
    return {
      v: 48 - S.assets.reduce((n, a) => n + (a.level === 5 ? 0 : a.level), 0),
      r: 12 - S.assets.filter((a) => a.level === 5).length,
    };
  }
  function buildOK(j, i) {
    let b = board[j],
      a = S.assets[j];
    if (
      b.type !== 'property' ||
      a.owner !== i ||
      a.level >= 5 ||
      !complete(b.g, i) ||
      S.players[i].cash < groups[b.g][3]
    )
      return false;
    let levels = groupIds(b.g).map((x) => S.assets[x].level);
    return (
      a.level === Math.min(...levels) &&
      (a.level === 4 ? stocks().r > 0 && Math.min(...levels) >= 4 : stocks().v > 0)
    );
  }
  function sellOK(j) {
    let b = board[j],
      a = S.assets[j];
    return (
      b.type === 'property' &&
      a.level > 0 &&
      a.level === Math.max(...groupIds(b.g).map((x) => S.assets[x].level)) &&
      (a.level !== 5 || stocks().v >= 4)
    );
  }
  function mortgageOK(j) {
    let a = S.assets[j],
      b = board[j];
    return !a.mortgage && (b.type !== 'property' || groupIds(b.g).every((x) => !S.assets[x].level));
  }
  function manager() {
    return S.phase === 'debt' ? S.queue[0].from : S.cur;
  }
  function manageAllowed() {
    return ['roll', 'end', 'debt', 'buy'].includes(S.phase);
  }
  function manageAction(kind, j) {
    let i = manager(),
      a = S.assets[j],
      b = board[j],
      p = S.players[i];
    if (!Number.isInteger(j) || !a || !manageAllowed() || a.owner !== i) return;
    if (kind === 'build' && S.phase !== 'debt' && buildOK(j, i)) {
      a.level++;
      p.cash -= groups[b.g][3];
      report(a.level === 5 ? 'resort' : 'villa', 'build', { ...actor(i), ...place(j) });
    } else if (kind === 'sell' && sellOK(j)) {
      a.level--;
      propertyCash(i, Math.floor(groups[b.g][3] / 2), 'sell', j);
    } else if (kind === 'liquidate' && b.type === 'property' && a.level > 0) {
      for (let x of groupIds(b.g)) {
        let aa = S.assets[x];
        if (aa.owner === i && aa.level) {
          propertyCash(i, Math.floor((aa.level * groups[b.g][3]) / 2), 'liquidate', x);
          aa.level = 0;
        }
      }
    } else if (kind === 'mortgage' && mortgageOK(j)) {
      a.mortgage = true;
      propertyCash(i, mortgage(j), 'mortgage', j);
    } else if (kind === 'redeem' && a.mortgage && p.cash >= redeem(j)) {
      a.mortgage = false;
      propertyCash(i, -redeem(j), 'redeem', j);
    } else return;
    if (S.phase === 'debt' && S.players[S.queue[0].from].cash >= S.queue[0].amount) {
      processQueue();
      return 'resolved';
    }
    return 'updated';
  }
  function tradeable(j) {
    let b = board[j];
    return b.type !== 'property' || groupIds(b.g).every((x) => !S.assets[x].level);
  }
  function actingIndex() {
    if (!S) return null;
    if (S.phase === 'auction' && S.auction) return S.auction.turn;
    if (S.phase === 'debt' && S.queue[0]) return S.queue[0].from;
    return S.cur;
  }
  function actingBot() {
    const i = actingIndex();
    return i !== null && !!S.players[i]?.bot;
  }
  function aiValue(j, i) {
    let b = board[j],
      a = S.assets[j];
    if (!b.p) return 0;
    let v = b.p * (a.mortgage ? 0.5 : 1);
    if (b.type === 'property') {
      let ids = groupIds(b.g),
        held = ids.filter((x) => x !== j && S.assets[x].owner === i).length;
      if (held === ids.length - 1) v *= 1.5;
      else if (held) v *= 1.15;
    }
    return Math.round(v);
  }
  function reserve(i) {
    let p = S.players[i];
    return Math.min(350, Math.max(100, Math.floor(p.cash * 0.16)));
  }
  function botTrade(i) {
    for (let k of living()) {
      if (k === i || !S.players[k].bot) continue;
      let available = own(k).filter(
        (j) => tradeable(j) && board[j].type === 'property' && !S.assets[j].mortgage,
      );
      let outgoing = own(i).filter(
        (j) => tradeable(j) && board[j].type === 'property' && !S.assets[j].mortgage,
      );
      for (let j of available) {
        let g = board[j].g;
        if (!groupIds(g).every((x) => x === j || S.assets[x].owner === i)) continue;
        for (let x of outgoing) {
          let h = board[x].g;
          if (g === h || !groupIds(h).every((q) => q === x || S.assets[q].owner === k)) continue;
          let valueDiff = board[j].p - board[x].p,
            pay = Math.round(valueDiff / 5) * 5;
          if (
            (pay > 0 && S.players[i].cash - pay < reserve(i)) ||
            (pay < 0 && S.players[k].cash + pay < reserve(k))
          )
            continue;
          S.assets[j].owner = i;
          S.assets[x].owner = k;
          S.players[i].cash -= pay;
          S.players[k].cash += pay;
          report('exchange', 'auction', {
            ...actor(i),
            partnerId: k,
            partner: S.players[k].name,
            ...place(x),
            otherPropertyId: j,
            otherProperty: board[j].n,
          });
          return;
        }
      }
    }
  }
  function botInvest(i) {
    if (S.botInvestedTurn === S.turn) return;
    S.botInvestedTurn = S.turn;
    let p = S.players[i];
    botTrade(i);
    let redeems = own(i).filter((j) => S.assets[j].mortgage && p.cash - redeem(j) > reserve(i) + 200);
    if (redeems.length) {
      let j = redeems[0];
      S.assets[j].mortgage = false;
      propertyCash(i, -redeem(j), 'redeem', j);
    }
    for (let n = 0; n < 2; n++) {
      let choices = own(i)
        .filter((j) => buildOK(j, i) && p.cash - groups[board[j].g][3] >= reserve(i) + 180)
        .sort((a, b) => groups[board[b].g][2] - groups[board[a].g][2]);
      if (!choices.length) break;
      let j = choices[0],
        a = S.assets[j];
      a.level++;
      p.cash -= groups[board[j].g][3];
      report(a.level === 5 ? 'resort' : 'villa', 'build', { ...actor(i), ...place(j) });
    }
  }
  function botResolveDebt() {
    let d = S.queue[0],
      i = d.from,
      p = S.players[i];
    while (p.cash < d.amount) {
      let sell = own(i).find((j) => sellOK(j));
      if (sell !== undefined) {
        S.assets[sell].level--;
        propertyCash(i, Math.floor(groups[board[sell].g][3] / 2), 'sell', sell);
        continue;
      }
      let developed = own(i).find((j) => S.assets[j].level > 0);
      if (developed !== undefined) {
        let g = board[developed].g;
        for (let j of groupIds(g)) {
          if (S.assets[j].owner === i && S.assets[j].level) {
            propertyCash(i, Math.floor((S.assets[j].level * groups[g][3]) / 2), 'liquidate', j);
            S.assets[j].level = 0;
          }
        }
        continue;
      }
      let j = own(i)
        .filter(mortgageOK)
        .sort((a, b) => board[a].p - board[b].p)[0];
      if (j !== undefined) {
        S.assets[j].mortgage = true;
        propertyCash(i, mortgage(j), 'mortgage', j);
        continue;
      }
      break;
    }
    if (p.cash >= d.amount) processQueue();
    else bankrupt();
  }
  function botWillRoll(delegate = null) {
    if (S?.phase !== 'roll' || (!actingBot() && delegate !== actingIndex())) return false;
    const p = P();
    return !p.jail || (!p.free && !(p.wait >= 1 && p.cash > reserve(S.cur) + 50));
  }
  function botAction(delegate = null) {
    let i = actingIndex(),
      p = S.players[i];
    if (!p || (!p.bot && i !== delegate)) return;
    switch (S.phase) {
      case 'roll':
        if (p.jail && p.free) {
          p.free--;
          S.decks.chance.push(2);
          p.jail = false;
          p.wait = 0;
          promptTurn('ready');
          report('releaseCard', 'event', actor());
          return;
        }
        if (p.jail && p.wait >= 1 && p.cash > reserve(i) + 50) {
          settle(
            [
              {
                from: i,
                to: null,
                amount: 50,
                ...paymentReason('release'),
              },
            ],
            'release',
          );
          return;
        }
        botInvest(i);
        roll();
        break;
      case 'buy': {
        let j = p.pos,
          b = board[j];
        if (p.cash >= b.p && (p.cash - b.p >= reserve(i) || aiValue(j, i) > b.p * 1.3)) buy();
        else startAuction();
        break;
      }
      case 'auction': {
        let a = S.auction,
          min = minimumBid(a.bid),
          max = Math.min(p.cash - reserve(i), Math.round(aiValue(a.j, i) * 1.15));
        auctionStep(min <= max ? min : 0);
        break;
      }
      case 'card':
        applyCard();
        break;
      case 'end':
        botInvest(i);
        advance();
        break;
      case 'debt':
        botResolveDebt();
        break;
    }
  }

  function restore(state, themeKey = 'classic') {
    if (state !== null && !canResume(state, cards)) return false;
    S = state;
    applyTheme(S?.skin || themeKey);
    return true;
  }
  function release() {
    if (S.phase === 'roll' && P().jail)
      settle(
        [
          {
            from: S.cur,
            to: null,
            amount: 50,
            ...paymentReason('release'),
          },
        ],
        'release',
      );
  }
  function useFree() {
    if (S.phase !== 'roll' || !P().jail || !P().free) return false;
    let p = P();
    p.free--;
    S.decks.chance.push(2);
    p.jail = false;
    p.wait = 0;
    promptTurn('released');
    report('releaseCard', 'event', actor());
    return true;
  }
  function executeTrade(k, j, x, g, t, formatError = code => tradeErrors[code]) {
    const i = manager(),
      p = S.players[i],
      q = S.players[k];
    if (
      !manageAllowed() ||
      !q ||
      q.dead ||
      i === k ||
      !Number.isInteger(g) ||
      !Number.isInteger(t) ||
      g < 0 ||
      t < 0 ||
      g > p.cash ||
      t > q.cash ||
      !Number.isInteger(j) ||
      !Number.isInteger(x) ||
      j < -1 ||
      x < -1 ||
      (j >= 0 && (!S.assets[j] || S.assets[j].owner !== i || !tradeable(j))) ||
      (x >= 0 && (!S.assets[x] || S.assets[x].owner !== k || !tradeable(x)))
    )
      return formatError('invalid');
    if (q.bot) {
      const incoming = g + (j >= 0 ? aiValue(j, k) : 0),
        outgoing = t + (x >= 0 ? aiValue(x, k) : 0);
      if (incoming < outgoing * 1.05 || (q.cash + g - t < reserve(k) && t > g))
        return formatError('declined');
    }
    if (j >= 0) S.assets[j].owner = k;
    if (x >= 0) S.assets[x].owner = i;
    p.cash += t - g;
    q.cash += g - t;
    report('trade', 'auction', { ...actor(i), partnerId: k, partner: q.name });
    if (S.phase === 'debt' && p.cash >= S.queue[0].amount) processQueue();
    return '';
  }
  // Test tools use the same rules; reset pending choices when explicitly jumping to a new scenario.
  function debugReady(i = S?.cur) {
    if (!S || !Number.isInteger(i) || !S.players[i] || S.players[i].dead) return false;
    if (S.draw) {
      const { deck, idx } = S.draw;
      if (!S.decks[deck].includes(idx)) S.decks[deck].push(idx);
    }
    S.cur = i;
    delete S.winner;
    S.phase = 'roll';
    S.queue = [];
    S.after = null;
    S.auction = null;
    S.draw = null;
    S.bonus = false;
    S.double = 0;
    S.dice = [0, 0];
    P().jail = false;
    P().wait = 0;
    promptTurn('debug');
    return true;
  }
  function debugBalance(i, amount) {
    if (
      !S ||
      !S.players[i] ||
      S.players[i].dead ||
      !Number.isSafeInteger(amount) ||
      amount < 0 ||
      amount > 1000000
    )
      return false;
    S.players[i].cash = amount;
    report('debugBalance', 'event', { ...actor(i), amount });
    if (S.phase === 'debt' && S.queue[0]?.from === i && amount >= S.queue[0].amount) processQueue();
    return true;
  }
  function debugTeleport(i, j) {
    if (!Number.isInteger(j) || j < 0 || j >= board.length || !debugReady(i)) return false;
    const from = P().pos;
    P().pos = j;
    S.dice = [1, 1];
    emit({ type: 'motion', player: i, from, to: j, distance: null });
    report('debugMove', 'event', { ...actor(), ...place(j) });
    land();
    return true;
  }
  function debugScenario(name, debugNames = classicContent.debugNames) {
    if (!S || !['fresh', 'buy', 'auction', 'rent', 'debt', 'build', 'jail', 'card'].includes(name))
      return false;
    const human = living().find((i) => !S.players[i].bot) ?? living()[0],
      other = living().find((i) => i !== human);
    if (name === 'fresh') {
      fresh([
        { name: debugNames[0], token: 0, bot: false },
        { name: debugNames[1], token: 1, bot: false },
      ]);
      return true;
    }
    if (other === undefined || !debugReady(human)) return false;
    if (name === 'buy' || name === 'auction') {
      let j = 1;
      for (const x of groupIds(board[j].g)) {
        Object.assign(S.assets[x], { owner: null, level: 0, mortgage: false });
      }
      P().cash = 1600;
      P().pos = j;
      land();
      if (name === 'auction') startAuction();
    } else if (name === 'rent' || name === 'debt') {
      let j = 1;
      for (const x of groupIds(board[j].g)) {
        Object.assign(S.assets[x], { owner: other, level: 1, mortgage: false });
      }
      P().cash = name === 'debt' ? 0 : 1600;
      P().pos = j;
      land();
    } else if (name === 'build') {
      for (const x of groupIds(0)) Object.assign(S.assets[x], { owner: human, level: 0, mortgage: false });
      P().cash = 1600;
      P().pos = 1;
      S.phase = 'end';
      promptTurn('debugManage');
    } else if (name === 'jail') {
      P().pos = 20;
      P().jail = true;
      P().wait = 0;
      promptTurn('debugWaiting');
    } else if (name === 'card') {
      P().pos = 3;
      drawCard('chance');
    } else return false;
    report('debugScenario', 'event', { scenario: name });
    return true;
  }
  return {
    get state() {
      return S;
    },
    set state(v) {
      restore(v, skin);
    },
    get skin() {
      return skin;
    },
    board,
    groups,
    cards,
    themes,
    restore,
    fresh,
    applyTheme,
    switchTheme,
    cardData,
    P,
    living,
    own,
    groupIds,
    complete,
    color,
    mortgage,
    redeem,
    rent,
    rentSchedule,
    logKind,
    log,
    cash,
    endCheck,
    advance,
    finishMove,
    settle,
    processQueue,
    sendJail,
    move,
    goto,
    land,
    drawCard,
    applyCard,
    roll,
    buy,
    startAuction,
    auctionStep,
    bankrupt,
    stocks,
    buildOK,
    sellOK,
    mortgageOK,
    manager,
    manageAllowed,
    manageAction,
    tradeable,
    executeTrade,
    release,
    useFree,
    actingIndex,
    actingBot,
    aiValue,
    reserve,
    botAction,
    botWillRoll,
    minimumBid,
    debugReady,
    debugBalance,
    debugTeleport,
    debugScenario,
  };
}
