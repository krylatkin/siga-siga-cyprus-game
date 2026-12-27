import { useTranslation } from 'react-i18next';
import { cellName } from '../i18n/presentation.mts';
import { useState, type ReactNode } from 'react';
import { DialogHeader } from './DialogHeader.tsx';

type CloseAndMoney = Readonly<{ onClose: () => void; formatMoney: (amount: number) => string }>;

type InspectCell = Readonly<
  | { kind: 'property' | 'transport' | 'utility'; price: number; owner: string | null; mortgage: number;
    mortgaged: boolean; property: Readonly<{ rent: number; buildPrice: number }> | null }
  | { kind: 'tax'; amount: number }
  | { kind: 'start' | 'beach' | 'migration' | 'inspect' | 'chance' | 'daily' }
>;

export type InspectDialogProps = Readonly<{ index: number; theme: string; color: string; cell: InspectCell }>;

const improvedRent = [3, 7, 12, 18, 30];

function Stat({ label, value }: Readonly<{ label: string; value: string }>) {
  return <div className="stat"><span>{label}</span><b>{value}</b></div>;
}

export function InspectDialog({ index, theme, color, cell, onClose, formatMoney }: InspectDialogProps & CloseAndMoney) {
  const { t } = useTranslation(['dialogs', 'themes', 'board']);
  let details: ReactNode;
  if ('price' in cell) {
    const { property } = cell;
    details = <>
      <Stat label={t('inspect.price')} value={formatMoney(cell.price)} />
      <Stat label={t('inspect.owner')} value={cell.owner ?? t('inspect.bank')} />
      <Stat label={t('manage.mortgage')} value={formatMoney(cell.mortgage)} />
      {property && <>
        <Stat label={t('inspect.regularRent')} value={formatMoney(property.rent)} />
        <Stat label={t('inspect.fullGroup')} value={formatMoney(property.rent * 2)} />
        {improvedRent.map((factor, level) => <Stat key={factor}
          label={level === 4 ? t('manage.resort') : t('manage.villas', { count: level + 1 })}
          value={formatMoney(property.rent * factor)} />)}
        <Stat label={t('inspect.improve')} value={formatMoney(property.buildPrice)} />
      </>}
      {cell.kind === 'transport' && <p>{t('inspect.transport', {
        first: formatMoney(25), second: formatMoney(50), third: formatMoney(100), fourth: formatMoney(150),
      })}</p>}
      {cell.kind === 'utility' && <p>{t('inspect.utility')}</p>}
      {cell.mortgaged && <p className="notice">{t('inspect.mortgaged')}</p>}
    </>;
  } else {
    const amount = cell.kind === 'tax' ? cell.amount : cell.kind === 'start' ? 200 : 50;
    details = <p>{t('inspect.' + cell.kind, { amount: formatMoney(amount) })}</p>;
  }

  return <>
    <DialogHeader eyebrow={t('inspect.cell', { number: index + 1 })} title={cellName(index, theme)} cellColor={color} onClose={onClose} />
    {details}
  </>;
}

type ManageAction = 'build' | 'sell' | 'liquidate' | 'mortgage' | 'redeem';

type ManagedProperty = Readonly<{
  index: number;
  color: string;
  price: number;
  level: number;
  mortgage: Readonly<{ amount: number; active: boolean; available: boolean }>;
  buildings: Readonly<{ price: number; canBuild: boolean; canSell: boolean }> | null;
}>;

export type ManageDialogProps = Readonly<{
  owner: string;
  balance: number;
  theme: string;
  villas: number;
  resorts: number;
  properties: readonly ManagedProperty[];
  onAction: (action: ManageAction, index: number) => void;
  onTrade: () => void;
}>;

export function ManageDialog({ owner, balance, theme, villas, resorts, properties, onAction, onTrade, onClose, formatMoney }:
  ManageDialogProps & CloseAndMoney) {
  const { t } = useTranslation(['dialogs', 'themes', 'board']);
  return <>
    <DialogHeader eyebrow={t('manage.title')}
      title={t('manage.owner', { replace: { owner, balance: formatMoney(balance) }, nest: false })} onClose={onClose} />
    <p className="subtle">{t('manage.stock', {
      villas: t('manage.villas', { count: villas }), resorts: t('manage.resorts', { count: resorts }),
    })}</p>
    {properties.length ? properties.map(({ index, color, price, level, mortgage, buildings }) => {
      const description = mortgage.active ? t('manage.mortgaged') : level === 5 ? t('manage.resort') :
        level ? t('manage.villas', { count: level }) : t('manage.emptyLot');
      const mortgageAction = mortgage.active ? 'redeem' : 'mortgage';
      return <div key={index} className="mgrow" style={{ borderLeft: '4px solid ' + color, paddingLeft: 10 }}>
        <b>{cellName(index, theme)}</b>
        <span className="subtle">{t('manage.property', { description, price: formatMoney(price) })}</span>
        <div className="actions">
          {buildings && <>
            <button type="button" data-m="build" data-j={index} disabled={!buildings.canBuild}
              onClick={() => onAction('build', index)}>{t(level === 4 ? 'manage.buildResort' : 'manage.buildVilla', { price: formatMoney(buildings.price) })}</button>
            <button type="button" className="secondary" data-m="sell" data-j={index} disabled={!buildings.canSell}
              onClick={() => onAction('sell', index)}>{t('manage.sell')}</button>
            {level > 0 && <button type="button" className="secondary" data-m="liquidate" data-j={index}
              onClick={() => onAction('liquidate', index)}>{t('manage.liquidate')}</button>}
          </>}
          <button type="button" className={mortgage.active ? undefined : 'secondary'} data-m={mortgageAction}
            data-j={index} disabled={!mortgage.available} onClick={() => onAction(mortgageAction, index)}>
            {t(mortgage.active ? 'manage.redeemFor' : 'manage.mortgageFor', { amount: formatMoney(mortgage.amount) })}
          </button>
        </div>
      </div>;
    }) : <p>{t('manage.emptyPortfolio')}</p>}
    <button type="button" className="wide secondary" id="tradeBtn" onClick={onTrade}>{t('manage.trade')}</button>
  </>;
}

type TradeProperty = Readonly<{ index: number; mortgaged: boolean }>;
type TradeOffer = Readonly<{ partner: number; offer: number; receive: number; giveCash: number; takeCash: number }>;

export type TradeDialogProps = Readonly<{
  owner: string;
  properties: readonly TradeProperty[];
  partners: readonly Readonly<{ index: number; name: string; properties: readonly TradeProperty[] }>[];
  theme: string;
  onTrade: (offer: TradeOffer) => '' | 'invalid' | 'declined';
}>;

function PropertyOptions({ properties, theme }: Readonly<{ properties: readonly TradeProperty[]; theme: string }>) {
  const { t } = useTranslation(['dialogs', 'themes', 'board']);
  return <>
    <option value={-1}>{t('trade.noProperty')}</option>
    {properties.map(({ index, mortgaged }) => {
      const name = cellName(index, theme);
      return <option key={index} value={index}>{mortgaged ? t('trade.mortgaged', { name }) : name}</option>;
    })}
  </>;
}

export function TradeDialog({ owner, properties, partners, theme, onTrade, onClose }: TradeDialogProps & { onClose: () => void }) {
  const { t } = useTranslation('dialogs');
  const [partner, setPartner] = useState(partners[0].index);
  const [offer, setOffer] = useState(-1);
  const [receive, setReceive] = useState(-1);
  const [giveCash, setGiveCash] = useState('0');
  const [takeCash, setTakeCash] = useState('0');
  const [error, setError] = useState<ReturnType<TradeDialogProps['onTrade']>>('');
  const other = partners.find(player => player.index === partner);

  return <>
    <DialogHeader title={t('trade.title')} onClose={onClose} />
    <p>{t('trade.intro')}</p>
    <label htmlFor="partner">{t('trade.partner')}</label>
    <select id="partner" value={partner} onChange={event => {
      setPartner(Number(event.currentTarget.value));
      setReceive(-1);
    }}>
      {partners.map(({ index, name }) => <option key={index} value={index}>{name}</option>)}
    </select>
    <label htmlFor="offer">{t('trade.offer', { replace: { owner }, nest: false })}</label>
    <select id="offer" value={offer} onChange={event => setOffer(Number(event.currentTarget.value))}>
      <PropertyOptions theme={theme} properties={properties} />
    </select>
    <label htmlFor="giveCash">{t('trade.cash')}</label>
    <input id="giveCash" type="number" min={0} value={giveCash} onChange={event => setGiveCash(event.currentTarget.value)} />
    <label htmlFor="receive">{t('trade.receive')}</label>
    <select id="receive" value={receive} onChange={event => setReceive(Number(event.currentTarget.value))}>
      <PropertyOptions theme={theme} properties={other?.properties ?? []} />
    </select>
    <label htmlFor="takeCash">{t('trade.cash')}</label>
    <input id="takeCash" type="number" min={0} value={takeCash} onChange={event => setTakeCash(event.currentTarget.value)} />
    <div id="tradeError" className="subtle" role="alert">{error && t('trade.' + error)}</div>
    <button type="button" className="wide" id="confirmTrade" onClick={() => {
      const result = onTrade({ partner, offer, receive, giveCash: Number(giveCash), takeCash: Number(takeCash) });
      if (result) setError(result);
    }}>{t('trade.confirm')}</button>
  </>;
}
