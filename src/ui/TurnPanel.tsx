import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation(['game', 'common']);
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
        {action('roll', phase.inOffice ? t('waitForDoubles') : t('rollDice'))}
        {phase.inOffice && action('release', t('payRelease', { amount: formatMoney(50) }), 'secondary')}
        {phase.inOffice && phase.hasReleaseCard && action('free', t('useReleaseCard'), 'secondary')}
      </>;
      break;
    case 'buy':
      actions = <>
        {action('buy', t('buy', { price: formatMoney(phase.price) }), '', !phase.canBuy)}
        {action('auction', t('auction'), 'secondary')}
      </>;
      break;
    case 'end':
      actions = action('next', t('nextTurn'));
      break;
    case 'card':
      notice = <div className="notice">
        <div className={phase.daily ? 'deckimg daily' : 'deckimg'} />
        <div className="eyebrow">{phase.daily ? t('dailyDeck') : t('chanceDeck')}</div>
        <h3>{phase.title}</h3>
        <p>{phase.description}</p>
        <div style={{ clear: 'both' }} />
      </div>;
      actions = action('card', t('applyCard'));
      break;
    case 'auction':
      notice = <div className="notice">
        <b>{phase.property}</b>
        <div>{t('bidder', { replace: { player: phase.bidder, balance: formatMoney(phase.balance) }, nest: false })}</div>
        <div>{phase.leadingBid ? t('leadingBid', {
          replace: { amount: formatMoney(phase.leadingBid.amount), player: phase.leadingBid.name }, nest: false,
        }) : t('noLeadingBid')}</div>
        {!turn?.bot && <>
          <label htmlFor="bidVal">{t('yourBid')}</label>
          <input key={phase.bidKey} ref={bidInput} id="bidVal" type="number" min={phase.minimum}
            step={5} max={phase.balance} defaultValue={phase.minimum} />
        </>}
      </div>;
      actions = <>
        <button id="bid" type="button" disabled={busy || phase.balance < phase.minimum}
          onClick={() => onBid(bidInput.current?.valueAsNumber ?? NaN)}>{t('bid')}</button>
        {action('pass', t('pass'), 'secondary')}
      </>;
      break;
    case 'debt':
      notice = <div className="notice">{t('debt', { replace: { player: phase.debtor, amount: formatMoney(phase.amount), reason: phase.reason }, nest: false })}</div>;
      actions = <>
        {action('debtManage', t('raiseMoney'))}
        {action('bankrupt', t('bankruptcy'), 'danger')}
      </>;
      break;
    case 'won':
      notice = <p className="winner">🏆 {phase.winner}</p>;
      actions = action('restart', t('common:newParty'));
      break;
  }

  if (turn?.bot) {
    actions = turn.bot.manual ? action('devBotStep', t('botStep')) :
      <div className="thinking"><span /><span /><span /> {t('thinking', { replace: { player: turn.bot.name }, nest: false })}</div>;
  }

  return <>
    <div className="eyebrow">{t('currentPlayer')}</div>
    <div id="current">
      {player ? <div className="person">
        <PlayerToken index={player.token} size="big" />
        <div>
          <h2>{player.name}{player.bot && <> <span className="bot-tag">{t('botTag')}</span></>}</h2>
          <p>{formatMoney(player.cash)} · {player.location}</p>
        </div>
      </div> : <div className="person"><h2>{t('welcome')}</h2></div>}
    </div>
    <div className={rolling ? 'dice rolling' : 'dice'} id="dice">
      {dice.map((face, index) => <span key={index} aria-label={turn && !rolling ? t('die', { face }) : undefined}>
        {diceFaces[face] ?? '–'}
      </span>)}
    </div>
    <div id="action">
      {turn ? <>
        <div className="actiontext">{turn.message}</div>
        {notice}
        <div className="actions">{actions}</div>
      </> : action('begin', t('begin'), 'wide')}
    </div>
  </>;
}
