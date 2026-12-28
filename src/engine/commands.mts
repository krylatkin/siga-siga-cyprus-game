import { validRules, type MatchRules } from './rules.mts';
import type { GameState, Participant } from './state.mts';
export type Management = 'build' | 'sell' | 'liquidate' | 'mortgage' | 'redeem';
export type Trade = { partner: number; offer: number; receive: number; giveCash: number; takeCash: number };
export type Command =
  | { type: 'new'; players: readonly Participant[]; theme: string; rules?: MatchRules }
  | { type: 'theme'; theme: string }
  | { type: 'roll' | 'buy' | 'auction' | 'pass' | 'next' | 'card' | 'bankrupt' | 'release' | 'free' | 'bot' }
  | { type: 'delegate'; player: number }
  | { type: 'bid'; amount: number }
  | { type: 'manage'; action: Management; index: number }
  | ({ type: 'trade' } & Trade)
  | { type: 'debugBalance'; player: number; amount: number }
  | { type: 'debugTeleport'; player: number; index: number }
  | { type: 'debugRoll'; dice: [number, number] }
  | { type: 'debugScenario'; name: string; names: [string, string] };

export type CommandResult =
  | { ok: true; resolved?: boolean }
  | { ok: false; error: 'invalid' | 'declined' | 'invalidBid' };

type Engine = {
  state: GameState | null;
  fresh(players: readonly Participant[], rules?: MatchRules): void;
  applyTheme(theme: string): void;
  switchTheme(theme: string): boolean;
  actingBot(): boolean;
  P(): { jail: boolean; cash: number; pos: number };
  board: { p?: number }[];
  roll(dice?: number[]): boolean | void;
  release(): void;
  useFree(): boolean;
  advance(): void;
  buy(): void;
  startAuction(): void;
  applyCard(): void;
  bankrupt(): void;
  auctionStep(amount: number): void;
  actingIndex(): number | null;
  botAction(delegate?: number): void;
  manageAction(action: Management, index: number): 'resolved' | 'updated' | undefined;
  executeTrade(k: number, j: number, x: number, g: number, t: number,
    error: (code: 'invalid' | 'declined') => string): string;
  debugBalance(player: number, amount: number): boolean;
  debugTeleport(player: number, index: number): boolean;
  debugScenario(name: string, names: string[]): boolean;
};

export const minimumBid = (bid: number) => bid ? bid + 5 : 10;

export function executeCommand(game: Engine, command: Command, sandbox = false): CommandResult {
  const invalid = { ok: false, error: 'invalid' } as const;
  const done = { ok: true } as const;
  const state = game.state;
  if (command.type === 'new') {
    if (command.players.length < 2 || command.players.length > 6) return invalid;
    if (command.rules !== undefined && !validRules(command.rules)) return invalid;
    game.applyTheme(command.theme);
    game.fresh(command.players, command.rules);
    return done;
  }
  if (command.type === 'theme') return game.switchTheme(command.theme) ? done : invalid;
  if (!state) return invalid;
  if (sandbox) {
    switch (command.type) {
      case 'debugBalance': return game.debugBalance(command.player, command.amount) ? done : invalid;
      case 'debugTeleport': return game.debugTeleport(command.player, command.index) ? done : invalid;
      case 'debugRoll': return game.roll(command.dice) === false ? invalid : done;
      case 'debugScenario': return game.debugScenario(command.name, command.names) ? done : invalid;
    }
  }
  if (state.phase === 'won') return invalid;
  if (command.type === 'bot') {
    if (!game.actingBot()) return invalid;
    game.botAction();
    return done;
  }
  if (game.actingBot()) return invalid;
  if (command.type === 'delegate') {
    if (sandbox || command.player !== game.actingIndex()) return invalid;
    game.botAction(command.player);
    return done;
  }
  switch (command.type) {
    case 'bid':
    case 'pass': {
      const a = state.auction;
      if (state.phase !== 'auction' || !a) return invalid;
      if (command.type === 'bid' && (!Number.isInteger(command.amount) ||
        command.amount < minimumBid(a.bid) || command.amount > state.players[a.turn].cash)) {
        return { ok: false, error: 'invalidBid' };
      }
      game.auctionStep(command.type === 'bid' ? command.amount : 0);
      break;
    }
    case 'roll': if (game.roll() === false) return invalid; break;
    case 'release':
      if (state.phase !== 'roll' || !game.P().jail) return invalid;
      game.release();
      break;
    case 'free': if (!game.useFree()) return invalid; break;
    case 'buy':
      if (state.phase !== 'buy' || game.P().cash < (game.board[game.P().pos].p ?? Infinity)) return invalid;
      game.buy();
      break;
    case 'auction':
      if (state.phase !== 'buy') return invalid;
      game.startAuction();
      break;
    case 'next':
      if (state.phase !== 'end') return invalid;
      game.advance();
      break;
    case 'card':
      if (state.phase !== 'card') return invalid;
      game.applyCard();
      break;
    case 'bankrupt':
      if (state.phase !== 'debt') return invalid;
      game.bankrupt();
      break;
    case 'manage': {
      const status = game.manageAction(command.action, command.index);
      return status ? { ok: true, resolved: status === 'resolved' } : invalid;
    }
    case 'trade': {
      const error = game.executeTrade(command.partner, command.offer, command.receive,
        command.giveCash, command.takeCash, code => code);
      if (error) return error === 'declined' ? { ok: false, error } : invalid;
      break;
    }
    default: return invalid;
  }
  return done;
}
