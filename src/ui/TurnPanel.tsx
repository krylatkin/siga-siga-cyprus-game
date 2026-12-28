import { useTranslation } from 'react-i18next';
import { useRef, useState, type RefObject, type ReactNode } from 'react';
import { PlayerToken } from './PlayerToken.tsx';

export type TurnAction = 'begin' | 'roll' | 'release' | 'free' | 'buy' | 'auction' | 'next'
  | 'card' | 'pass' | 'debtManage' | 'bankrupt' | 'restart' | 'devBotStep';

type TurnPhase =
  | { kind: 'roll'; inOffice: boolean; hasReleaseCard: boolean }
  | { kind: 'buy'; auctions: boolean; price: number; canBuy: boolean }
  | { kind: 'end' }
  | { kind: 'card'; daily: boolean; title: string; description: string }
  | {
    kind: 'auction';
    bidKey: string;
    property: string;
    bidder: string;
    price: number;
    color: string;
    bidders: readonly { name: string; current: boolean; leading: boolean }[];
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

// Opposite faces add up to seven. The engine selects the front face.
const pipLayouts = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const cube = <i className="die-cube" aria-hidden="true">
  {pipLayouts.map((pips, side) => <b key={side}>
    <svg viewBox="0 0 30 30">
      {pips.map(pip => <circle key={pip} cx={7 + 8 * (pip % 3)} cy={7 + 8 * Math.floor(pip / 3)} r="2.65" />)}
    </svg>
  </b>)}
</i>;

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
        {action('auction', t(phase.auctions ? 'auction' : 'skipBuy'), 'secondary')}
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
      notice = <div className="notice auction-lot" style={{ borderTopColor: phase.color }}>
        <div className="lot-title"><b>{phase.property}</b><span>{formatMoney(phase.price)}</span></div>
        <div className="bidders" aria-label={t('bidders')}>
          {phase.bidders.map((player, index) => <span key={index} aria-current={player.current}>
            {player.leading && '★ '}{player.name}
          </span>)}
        </div>
        <strong>{t('bidder', { replace: { player: phase.bidder, balance: formatMoney(phase.balance) }, nest: false })}</strong>
        <div>{phase.leadingBid ? t('leadingBid', {
          replace: { amount: formatMoney(phase.leadingBid.amount), player: phase.leadingBid.name }, nest: false,
        }) : t('noLeadingBid')}</div>
        {!turn?.bot && <BidEditor key={phase.bidKey} input={bidInput} minimum={phase.minimum}
          balance={phase.balance} busy={busy} money={formatMoney} />}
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
      {dice.map((face, index) => <span key={index} data-face={face} aria-label={turn && !rolling ? t('die', { face }) : undefined}>
        {diceFaces[face] ?? '–'}{face > 0 && cube}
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

function BidEditor({ input, minimum, balance, busy, money }: {
  input: RefObject<HTMLInputElement | null>;
  minimum: number;
  balance: number;
  busy: boolean;
  money: TurnPanelProps['formatMoney'];
}) {
  const { t } = useTranslation('game');
  const [amount, setAmount] = useState(minimum);
  const valid = Number.isInteger(amount) && amount >= minimum && amount <= balance;
  const base = valid ? amount : minimum;
  function choose(value: number) {
    if (input.current) input.current.valueAsNumber = value;
    setAmount(value);
  }
  return <>
    <label htmlFor="bidVal">{t('yourBid')} · {t('minBid')} {money(minimum)}</label>
    <div className="bid-editor">
      <input ref={input} id="bidVal" type="number" inputMode="numeric" min={minimum} step={1} max={balance}
        defaultValue={minimum} disabled={busy || balance < minimum} aria-invalid={!valid}
        aria-describedby="bid-result" onInput={event => setAmount(event.currentTarget.valueAsNumber)} />
      {[0, 10, 50].map(raise => <button key={raise} className="secondary" type="button"
        disabled={busy || (raise ? base + raise : minimum) > balance}
        onClick={() => choose(raise ? base + raise : minimum)}>{raise ? '+' + raise : t('minBid')}</button>)}
    </div>
    <small id="bid-result" role="status">{valid ? t('ifWon') + ' ' + money(balance - amount)
      : balance < minimum ? t('cannotBid') : t('bidRange', { min: money(minimum), max: money(balance) })}</small>
    <small>{t('passExit')}</small>
  </>;
}
