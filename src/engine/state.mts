import { validRules, classicRules, type MatchRules } from './rules.mts';
import { describeEvent, fallbackText, type GameEvent, type LogEntry } from './events.mts';

export type Participant = string | { name: string; token: number; bot: boolean };
export type Player = Exclude<Participant, string> & {
  cash: number;
  pos: number;
  jail: boolean;
  wait: number;
  free: number;
  dead: boolean;
};
type Asset = { owner: number | null; level: number; mortgage: boolean };
type Deck = 'chance' | 'daily';
type Payment = {
  from: number;
  to: number | null;
  amount: number;
  why: string;
  details?: GameEvent['params'];
};
type Auction = { j: number; active: number[]; bid: number; leader: number | null; turn: number };
export type GameState = {
  version: 1;
  skin?: string;
  rules?: MatchRules;
  winner?: number;
  players: Player[];
  assets: Asset[];
  cur: number;
  phase: 'roll' | 'buy' | 'auction' | 'card' | 'end' | 'debt' | 'won';
  dice: [number, number];
  double: number;
  round: number;
  turn: number;
  botInvestedTurn?: number;
  log: LogEntry[];
  decks: Record<Deck, number[]>;
  queue: Payment[];
  after: 'finish' | 'release' | 'forcedMove' | null;
  bonus: boolean;
  auction: Auction | null;
  draw: { deck: Deck; idx: number } | null;
  message: string;
  messageEvent?: GameEvent;
};

export function createInitialState(
  names: readonly Participant[],
  skin: string,
  board: readonly unknown[],
  decks: GameState['decks'],
  money: (amount: number) => string,
  rules: MatchRules = classicRules,
): GameState {
  if (!validRules(rules)) throw new RangeError('Invalid match rules');
  const { cash } = rules;
  const custom = (Object.keys(classicRules) as (keyof MatchRules)[]).some(key => rules[key] !== classicRules[key]);
  const welcome = describeEvent(skin, 'welcome', { amount: cash });
  const start = describeEvent(skin, 'start');
  return {
    version: 1,
    ...(custom ? { rules: { ...rules } } : {}),
    skin,
    players: names.map((entry, token) => ({
      name: typeof entry === 'string' ? entry : entry.name,
      token: typeof entry === 'string' ? token : entry.token,
      bot: typeof entry === 'string' ? false : entry.bot,
      cash,
      pos: 0,
      jail: false,
      wait: 0,
      free: 0,
      dead: false,
    })),
    assets: board.map(() => ({ owner: null, level: 0, mortgage: false })),
    cur: 0,
    phase: 'roll',
    dice: [0, 0],
    double: 0,
    round: 1,
    turn: 1,
    log: [
      {
        text: fallbackText(welcome, (n) => money(n).replaceAll('\u00a0', ' ')),
        kind: 'income',
        event: welcome,
      },
    ],
    decks,
    queue: [],
    after: null,
    bonus: false,
    auction: null,
    draw: null,
    messageEvent: start,
    message: fallbackText(start, money),
  };
}

// Validate references needed to resume the current action. Keep legacy text entries intact.
export function canResume(
  state: Partial<GameState> | null,
  cards: Record<Deck, readonly unknown[]>,
): boolean {
  if (!state || state.version !== 1) return false;
  const { players, assets, cur, auction, queue, draw, decks } = state;
  if (!Array.isArray(players) || players.length < 2 || !Array.isArray(assets) || assets.length !== 40)
    return false;
  const participant = (id: number | undefined) => id !== undefined && Number.isInteger(id) && !!players[id];
  const cell = (id: number) => Number.isInteger(id) && !!assets[id];
  if (
    !participant(cur) ||
    !players.every((p) => p && cell(p.pos) && Number.isFinite(p.cash)) ||
    !assets.every((a) => a && (a.owner === null || participant(a.owner)))
  )
    return false;
  if (
    !Array.isArray(state.log) ||
    !Array.isArray(state.dice) ||
    state.dice.length !== 2 ||
    !Array.isArray(decks?.chance) ||
    !Array.isArray(decks?.daily) ||
    !Array.isArray(queue) ||
    !queue.every(
      (d) => d && participant(d.from) && (d.to === null || participant(d.to)) && Number.isFinite(d.amount),
    )
  )
    return false;
  if (state.rules !== undefined && !validRules(state.rules)) return false;
  if (state.winner !== undefined && (state.phase !== 'won' || !participant(state.winner) || players[state.winner].dead)) return false;
  if (state.phase === 'won' && players.filter(p => !p.dead).length > 1 && state.winner === undefined) return false;
  switch (state.phase) {
    case 'auction':
      return (
        !!auction &&
        cell(auction.j) &&
        participant(auction.turn) &&
        (auction.leader === null || participant(auction.leader)) &&
        Number.isFinite(auction.bid) &&
        Array.isArray(auction.active) &&
        auction.active.includes(auction.turn) &&
        auction.active.every(participant)
      );
    case 'card':
      return (
        !!draw &&
        (draw.deck === 'chance' || draw.deck === 'daily') &&
        Number.isInteger(draw.idx) &&
        draw.idx >= 0 &&
        draw.idx < cards[draw.deck].length
      );
    case 'debt':
      return queue.length > 0;
    case 'roll':
    case 'buy':
    case 'end':
    case 'won':
      return true;
    default:
      return false;
  }
}
