import { useRef, type ReactNode } from 'react';
import { PlayerToken } from './PlayerToken.tsx';

export type TurnAction = 'begin' | 'roll' | 'release' | 'free' | 'buy' | 'auction' | 'next'
  | 'card' | 'pass' | 'debtManage' | 'bankrupt' | 'restart' | 'devBotStep';

type TurnPhase =
  | { kind: 'roll'; inOffice: boolean; hasReleaseCard: boolean }
  | { kind: 'buy'; price: number; canBuy: boolean }
  | { kind: 'end' }
  | { kind: 'card'; daily: boolean; title: string; description: string }
  | {
    kind: 'auction';
    bidKey: string;
    property: string;
    bidder: string;
    balance: number;
    leadingBid: Readonly<{ amount: number; name: string }> | null;
    minimum: number;
  }
  | { kind: 'debt'; debtor: string; amount: number; reason: string }
  | { kind: 'won'; winner: string };

export type TurnPanelProps = Readonly<{
  turn: Readonly<{
    player: Readonly<{ name: string; token: number; bot: boolean; cash: number; location: string }>;
    message: string;
    phase: Readonly<TurnPhase> | null;
    bot: Readonly<{ name: string; manual: boolean }> | null;
  }> | null;
  dice: readonly number[];
  rolling: boolean;
  busy: boolean;
  formatMoney: (amount: number) => string;
  onAction: (action: TurnAction, opener: HTMLButtonElement) => void;
  onBid: (amount: number) => void;
}>;

const diceFaces = ['–', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

export function TurnPanel({ turn, dice, rolling, busy, formatMoney, onAction, onBid }: TurnPanelProps) {
  const bidInput = useRef<HTMLInputElement>(null);
  const player = turn?.player;

  function action(id: TurnAction, label: string, className = '', disabled = false) {
    return <button id={id} type="button" className={className} disabled={busy || disabled}
      onClick={event => onAction(id, event.currentTarget)}>{label}</button>;
  }

  let notice: ReactNode;
  let actions: ReactNode;
  const phase = turn?.phase;
  switch (phase?.kind) {
    case 'roll':
      actions = <>
        {action('roll', phase.inOffice ? 'Ждать дубль' : 'Бросить кубики')}
        {phase.inOffice && action('release', 'Оплатить €50', 'secondary')}
        {phase.inOffice && phase.hasReleaseCard && action('free', 'Использовать карточку', 'secondary')}
      </>;
      break;
    case 'buy':
      actions = <>
        {action('buy', 'Купить ' + formatMoney(phase.price), '', !phase.canBuy)}
        {action('auction', 'Аукцион', 'secondary')}
      </>;
      break;
    case 'end':
      actions = action('next', 'Передать ход');
      break;
    case 'card':
      notice = <div className="notice">
        <div className={phase.daily ? 'deckimg daily' : 'deckimg'} />
        <div className="eyebrow">{phase.daily ? 'КИПРСКИЕ БУДНИ' : 'СИГА-СИГА'}</div>
        <h3>{phase.title}</h3>
        <p>{phase.description}</p>
        <div style={{ clear: 'both' }} />
      </div>;
      actions = action('card', 'Выполнить карточку');
      break;
    case 'auction':
      notice = <div className="notice">
        <b>{phase.property}</b>
        <div>Сейчас ставка: {phase.bidder} · {formatMoney(phase.balance)}</div>
        <div>Лучшая ставка: {phase.leadingBid ? formatMoney(phase.leadingBid.amount) + ' · ' + phase.leadingBid.name : '—'}</div>
        {!turn?.bot && <>
          <label htmlFor="bidVal">Ваша ставка</label>
          <input key={phase.bidKey} ref={bidInput} id="bidVal" type="number" min={phase.minimum}
            step={5} max={phase.balance} defaultValue={phase.minimum} />
        </>}
      </div>;
      actions = <>
        <button id="bid" type="button" disabled={busy || phase.balance < phase.minimum}
          onClick={() => onBid(bidInput.current?.valueAsNumber ?? NaN)}>Сделать ставку</button>
        {action('pass', 'Пас', 'secondary')}
      </>;
      break;
    case 'debt':
      notice = <div className="notice">{phase.debtor}: долг {formatMoney(phase.amount)} · {phase.reason}</div>;
      actions = <>
        {action('debtManage', 'Найти деньги')}
        {action('bankrupt', 'Банкротство', 'danger')}
      </>;
      break;
    case 'won':
      notice = <p className="winner">🏆 {phase.winner}</p>;
      actions = action('restart', 'Новая партия');
      break;
  }

  if (turn?.bot) {
    actions = turn.bot.manual ? action('devBotStep', 'Шаг компьютера') :
      <div className="thinking"><span /><span /><span /> {turn.bot.name} думает…</div>;
  }

  return <>
    <div className="eyebrow">СЕЙЧАС ИГРАЕТ</div>
    <div id="current">
      {player ? <div className="person">
        <PlayerToken index={player.token} size="big" />
        <div>
          <h2>{player.name}{player.bot && <> <span className="bot-tag">КОМП</span></>}</h2>
          <p>{formatMoney(player.cash)} · {player.location}</p>
        </div>
      </div> : <div className="person"><h2>Добро пожаловать!</h2></div>}
    </div>
    <div className={rolling ? 'dice rolling' : 'dice'} id="dice">
      {dice.map((face, index) => <span key={index} aria-label={turn && !rolling ? 'Кубик ' + face : undefined}>
        {diceFaces[face] ?? '–'}
      </span>)}
    </div>
    <div id="action">
      {turn ? <>
        <div className="actiontext">{turn.message}</div>
        {notice}
        <div className="actions">{actions}</div>
      </> : action('begin', 'Начать игру', 'wide')}
    </div>
  </>;
}
