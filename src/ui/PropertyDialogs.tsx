import { useState, type ReactNode } from 'react';
import { DialogHeader } from './DialogHeader.tsx';

type CloseAndMoney = Readonly<{ onClose: () => void; formatMoney: (amount: number) => string }>;

type InspectCell = Readonly<
  | { kind: 'property' | 'transport' | 'utility'; price: number; owner: string | null; mortgage: number;
    mortgaged: boolean; property: Readonly<{ rent: number; buildPrice: number }> | null }
  | { kind: 'tax'; amount: number }
  | { kind: 'start' | 'beach' | 'migration' | 'inspect' | 'chance' | 'daily' }
>;

export type InspectDialogProps = Readonly<{ index: number; name: string; color: string; cell: InspectCell }>;

const specialCellText = {
  start: 'Получите €200 за каждый проход или остановку.',
  beach: 'Отдохните, ничего не платите.',
  migration: 'Обычное посещение бесплатно. При задержании: дубль, €50 или карточка освобождения.',
  inspect: 'Немедленно отправляйтесь в миграционный офис.',
  chance: 'Возьмите карточку неожиданных событий.',
  daily: 'Возьмите карточку кипрских будней.',
};

const improvedRent = [3, 7, 12, 18, 30];

function Stat({ label, value }: Readonly<{ label: string; value: string }>) {
  return <div className="stat"><span>{label}</span><b>{value}</b></div>;
}

export function InspectDialog({ index, name, color, cell, onClose, formatMoney }: InspectDialogProps & CloseAndMoney) {
  let details: ReactNode;
  if ('price' in cell) {
    const { property } = cell;
    details = <>
      <Stat label="Цена покупки" value={formatMoney(cell.price)} />
      <Stat label="Владелец" value={cell.owner ?? 'Банк'} />
      <Stat label="Залог" value={formatMoney(cell.mortgage)} />
      {property && <>
        <Stat label="Обычная аренда" value={formatMoney(property.rent)} />
        <Stat label="Полная группа" value={formatMoney(property.rent * 2)} />
        {improvedRent.map((factor, level) => <Stat key={factor}
          label={level === 4 ? 'Резорт' : (level + 1) + ' вилл.'}
          value={formatMoney(property.rent * factor)} />)}
        <Stat label="Улучшение" value={formatMoney(property.buildPrice)} />
      </>}
      {cell.kind === 'transport' && <p>Аренда: €25 / €50 / €100 / €150 за 1–4 транспортных объекта.</p>}
      {cell.kind === 'utility' && <p>Аренда: сумма кубиков × 4 или × 9 за оба предприятия.</p>}
      {cell.mortgaged && <p className="notice">Объект в залоге — аренда не начисляется.</p>}
    </>;
  } else {
    details = <p>{cell.kind === 'tax' ? 'Заплатите банку ' + formatMoney(cell.amount) + '.' : specialCellText[cell.kind]}</p>;
  }

  return <>
    <DialogHeader eyebrow={'КЛЕТКА ' + (index + 1)} title={name} cellColor={color} onClose={onClose} />
    {details}
  </>;
}

type ManageAction = 'build' | 'sell' | 'liquidate' | 'mortgage' | 'redeem';

type ManagedProperty = Readonly<{
  index: number;
  name: string;
  color: string;
  price: number;
  level: number;
  mortgage: Readonly<{ amount: number; active: boolean; available: boolean }>;
  buildings: Readonly<{ price: number; canBuild: boolean; canSell: boolean }> | null;
}>;

export type ManageDialogProps = Readonly<{
  owner: string;
  balance: number;
  villas: number;
  resorts: number;
  properties: readonly ManagedProperty[];
  onAction: (action: ManageAction, index: number) => void;
  onTrade: () => void;
}>;

export function ManageDialog({ owner, balance, villas, resorts, properties, onAction, onTrade, onClose, formatMoney }:
  ManageDialogProps & CloseAndMoney) {
  return <>
    <DialogHeader eyebrow="УПРАВЛЕНИЕ СОБСТВЕННОСТЬЮ" title={owner + ' · ' + formatMoney(balance)} onClose={onClose} />
    <p className="subtle">В банке: {villas} вилл, {resorts} резортов. Стройте равномерно, собрав полную группу.</p>
    {properties.length ? properties.map(({ index, name, color, price, level, mortgage, buildings }) => {
      const description = mortgage.active ? 'В залоге' : level === 5 ? 'Резорт' : level ? level + ' вилл.' : 'Без построек';
      const mortgageAction = mortgage.active ? 'redeem' : 'mortgage';
      return <div key={index} className="mgrow" style={{ borderLeft: '4px solid ' + color, paddingLeft: 10 }}>
        <b>{name}</b>
        <span className="subtle">{description} · {formatMoney(price)}</span>
        <div className="actions">
          {buildings && <>
            <button type="button" data-m="build" data-j={index} disabled={!buildings.canBuild}
              onClick={() => onAction('build', index)}>{level === 4 ? 'Резорт' : 'Вилла'} {formatMoney(buildings.price)}</button>
            <button type="button" className="secondary" data-m="sell" data-j={index} disabled={!buildings.canSell}
              onClick={() => onAction('sell', index)}>Продать постройку</button>
            {level > 0 && <button type="button" className="secondary" data-m="liquidate" data-j={index}
              onClick={() => onAction('liquidate', index)}>Продать все постройки группы</button>}
          </>}
          <button type="button" className={mortgage.active ? undefined : 'secondary'} data-m={mortgageAction}
            data-j={index} disabled={!mortgage.available} onClick={() => onAction(mortgageAction, index)}>
            {mortgage.active ? 'Выкуп' : 'Залог'} {formatMoney(mortgage.amount)}
          </button>
        </div>
      </div>;
    }) : <p>Пока нет собственности. Купите первый объект на поле.</p>}
    <button type="button" className="wide secondary" id="tradeBtn" onClick={onTrade}>Договориться об обмене</button>
  </>;
}

type TradeProperty = Readonly<{ index: number; name: string; mortgaged: boolean }>;
type TradeOffer = Readonly<{ partner: number; offer: number; receive: number; giveCash: number; takeCash: number }>;

export type TradeDialogProps = Readonly<{
  owner: string;
  properties: readonly TradeProperty[];
  partners: readonly Readonly<{ index: number; name: string; properties: readonly TradeProperty[] }>[];
  onTrade: (offer: TradeOffer) => string;
}>;

function PropertyOptions({ properties }: Readonly<{ properties: readonly TradeProperty[] }>) {
  return <>
    <option value={-1}>Без объекта</option>
    {properties.map(({ index, name, mortgaged }) =>
      <option key={index} value={index}>{name}{mortgaged ? ' (залог)' : ''}</option>)}
  </>;
}

export function TradeDialog({ owner, properties, partners, onTrade, onClose }: TradeDialogProps & { onClose: () => void }) {
  const [partner, setPartner] = useState(partners[0].index);
  const [offer, setOffer] = useState(-1);
  const [receive, setReceive] = useState(-1);
  const [giveCash, setGiveCash] = useState('0');
  const [takeCash, setTakeCash] = useState('0');
  const [error, setError] = useState('');
  const other = partners.find(player => player.index === partner);

  return <>
    <DialogHeader title="Сделка с игроком" onClose={onClose} />
    <p>Передайте собственность и деньги по взаимной договорённости.</p>
    <label htmlFor="partner">Другой игрок</label>
    <select id="partner" value={partner} onChange={event => {
      setPartner(Number(event.currentTarget.value));
      setReceive(-1);
    }}>
      {partners.map(({ index, name }) => <option key={index} value={index}>{name}</option>)}
    </select>
    <label htmlFor="offer">{owner} передаёт объект</label>
    <select id="offer" value={offer} onChange={event => setOffer(Number(event.currentTarget.value))}>
      <PropertyOptions properties={properties} />
    </select>
    <label htmlFor="giveCash">И деньги (€)</label>
    <input id="giveCash" type="number" min={0} value={giveCash} onChange={event => setGiveCash(event.currentTarget.value)} />
    <label htmlFor="receive">Другой игрок передаёт объект</label>
    <select id="receive" value={receive} onChange={event => setReceive(Number(event.currentTarget.value))}>
      <PropertyOptions properties={other?.properties ?? []} />
    </select>
    <label htmlFor="takeCash">И деньги (€)</label>
    <input id="takeCash" type="number" min={0} value={takeCash} onChange={event => setTakeCash(event.currentTarget.value)} />
    <div id="tradeError" className="subtle" role="alert">{error}</div>
    <button type="button" className="wide" id="confirmTrade" onClick={() => {
      const result = onTrade({ partner, offer, receive, giveCash: Number(giveCash), takeCash: Number(takeCash) });
      if (result) setError(result);
    }}>Оба игрока согласны — обменять</button>
  </>;
}
