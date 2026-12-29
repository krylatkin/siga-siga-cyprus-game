import { useTranslation } from 'react-i18next';
import { cellName } from '../i18n/presentation.mts';
import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { DialogHeader } from './DialogHeader.tsx';

type CloseAndMoney = Readonly<{ onClose: () => void; formatMoney: (amount: number) => string }>;

type Viewer = (canvas:HTMLCanvasElement, fallback:()=>void) =>
  ReturnType<typeof import('../renderers/mediterranean/landmark-view.mts').viewLandmark>;

function ModelView({mount,event=false}: {mount: Viewer; event?: boolean}) {
  const {t}=useTranslation('dialogs');
  const view=useRef<ReturnType<Viewer> | null>(null);
  const [open,setOpen]=useState(event);
  const [failed,setFailed]=useState(false);
  const attach=useRef((canvas:HTMLCanvasElement | null)=>{
    if(!canvas) return;
    try {
      const current=mount(canvas,()=>setFailed(true));
      view.current=current;
      return ()=>{current.dispose(); view.current=null;};
    } catch { setFailed(true); }
  });
  if(failed) return <small role="status">{t('fort.failed')}</small>;
  return <div className="fort-view">
    {!event && <button className="secondary" aria-expanded={open} onClick={()=>setOpen(!open)}>
      {t(open?'fort.photo':'fort.open')}
    </button>}
    {open && <>
      <canvas ref={attach.current} aria-label={t('fort.open')}/>
      <div className="fort-tools">
        {Object.entries({left:'↶',right:'↷',out:'−',in:'+',reset:'⟲'}).map(([key,icon])=>
          <button key={key} aria-label={t('fort.'+key)} title={t('fort.'+key)}
            onClick={()=>view.current?.change(key)}>{icon}</button>)}
      </div>
    </>}
  </div>;
}

type InspectCell = Readonly<
  | { kind: 'property' | 'transport' | 'utility'; price: number; owner: string | null; mortgage: number;
    mortgaged: boolean; ownerColor?: string;
    landmark?: {current:number | null; status: string; label: string; next: number | null; redeem: number};
    managed: ManagedProperty | null; onAction: ManageDialogProps['onAction'];
    purchase: { auctions: boolean; affordable: boolean; choose(type: 'buy' | 'auction'): void } | null;
    property: Readonly<{ group: number; rents: number[]; buildPrice: number; current: number | null; owned: number; total: number }> | null }
  | { kind: 'tax' | 'start'; amount: number }
  | { kind: 'beach' | 'migration' | 'inspect' | 'chance' | 'daily' }
>;

export type InspectDialogProps = Readonly<{ index: number; theme: string; color: string; cell: InspectCell; viewer?: Viewer }>;



function Stat({ label, value }: Readonly<{ label: string; value: string }>) {
  return <div className="stat"><span>{label}</span><b>{value}</b></div>;
}

export function InspectDialog({ index, theme, color, cell, viewer, onClose, formatMoney }: InspectDialogProps & CloseAndMoney) {
  const { t } = useTranslation(['dialogs', 'themes', 'board']);
  let details: ReactNode;
  if ('price' in cell) {
    const { property, purchase, landmark } = cell;
    details = <div className="deed" style={{ '--lot': color, '--owner': cell.ownerColor } as CSSProperties}>
      {landmark ? <section className="paphos-card" data-place={index} data-state={landmark.status}>
        <div className="paphos-photo">
          <strong>{cell.mortgaged && '🔒 '}{[cell.owner, landmark.label].filter(Boolean).join(' · ')}</strong>
        </div>
        {viewer && <ModelView key={index} mount={viewer}/>}
        <div className="paphos-summary">
          <span>{t(cell.owner ? 'paphos.rent' : 'inspect.regularRent')} <b>{formatMoney(landmark.current ?? property?.rents[0] ?? 25)}</b></span>
          {landmark.next !== null && <span>{t('paphos.next')} <b>{formatMoney(landmark.next)}</b></span>}
          {cell.mortgaged && <span>{t('manage.redeemFor', {amount:formatMoney(landmark.redeem)})}</span>}
          {!cell.owner && property && <span>{t('inspect.fullGroup')} <b>{formatMoney(property.rents[1])}</b></span>}
        </div>
      </section> : <div className={'deed-art ' + cell.kind} aria-hidden="true">
        {cell.kind === 'property' ? <svg viewBox="0 0 180 100">
          <path fill="#fff4d8" d="M17 96V48h46V27h67v28h34v41z"/>
          <path fill="#e1af77" d="M105 27h25v28h-25zm27 28h32v41h-32zM17 48h30v48H17z"/>
          <path fill="var(--lot)" d="M51 30 73 9h43l24 21zM7 50l19-16h38v16zm87 8 15-15h45l18 15z"/>
          <path fill="#165666" d="M73 40h10v13H73zm17 0h10v13H90zM26 61h11v18H26zm25 0h10v18H51zm21 35V76a11 11 0 0 1 22 0v20zm40-28h10v13h-10zm29 0h10v13h-10z"/>
          <path stroke="#fff4d8" strokeWidth="5" d="M7 96h166"/>
        </svg> : <span>{cell.kind === 'transport' ? ([16,35].includes(index) ? '⚓' : '✈') : index === 29 ? '💧' : '⚡'}</span>}
      </div>}
      <div className="deed-facts">
        <Stat label={t('inspect.price')} value={formatMoney(cell.price)} />
        <Stat label={t('inspect.owner')} value={cell.owner ?? t('inspect.bank')} />
        <Stat label={t('manage.mortgage')} value={formatMoney(cell.mortgage)} />
        {property && <Stat label={t('inspect.improve')} value={formatMoney(property.buildPrice)} />}
      </div>
      {property && <>
        <div className="set-progress">{t('board:groups.' + property.group)} · {t('groupProgress', { owned: property.owned, total: property.total })}
          {Array.from({ length: property.total }, (_, i) => <i key={i} className={i < property.owned ? 'filled' : ''} />)}
        </div>
        <table className="rents"><caption>{t('rentTable')}</caption><tbody>
          {property.rents.map((amount, row) => <tr key={row} className={amount === property.current ? 'current' : ''}>
            <th scope="row">{row === 0 ? t('inspect.regularRent') : row === 1 ? t('inspect.fullGroup') :
              row === 6 ? t('manage.resort') : t('manage.villas', { count: row - 1 })}</th>
            <td>{amount === property.current && <small>{t('currentRent')}</small>}{formatMoney(amount)}</td>
          </tr>)}
        </tbody></table>
      </>}
      {cell.kind === 'transport' && <p>{t('inspect.transport', {
        first: formatMoney(25), second: formatMoney(50), third: formatMoney(100), fourth: formatMoney(150),
      })}</p>}
      {cell.kind === 'utility' && <p>{t('inspect.utility')}</p>}
      {cell.mortgaged && <p className="notice">{t('inspect.mortgaged')}</p>}
      {cell.managed && <PropertyActions item={cell.managed} onAction={cell.onAction} formatMoney={formatMoney} />}
      {purchase && <div className="actions">
        <button disabled={!purchase.affordable} onClick={() => purchase.choose('buy')}>{t('game:buy', { price: formatMoney(cell.price) })}</button>
        <button className="secondary" onClick={() => purchase.choose('auction')}>{t(purchase.auctions ? 'game:auction' : 'game:skipBuy')}</button>
      </div>}
      {landmark && <p className="paphos-fact" data-place={index}>
        {t(index===15?'paphos.fact':'coast.'+index)}
      </p>}
    </div>;
  } else {
    const amount = cell.kind === 'tax' || cell.kind === 'start' ? cell.amount : 50;
    details = <>
      {viewer && <ModelView key={index} mount={viewer} event/>}
      <p>{t('inspect.' + cell.kind, { amount: formatMoney(amount) })}</p>
    </>;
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

function PropertyActions({ item, onAction, formatMoney }: {
  item: ManagedProperty; onAction: ManageDialogProps['onAction']; formatMoney: CloseAndMoney['formatMoney'];
}) {
  const { t } = useTranslation('dialogs');
  const { index, level, mortgage, buildings } = item;
  const mortgageAction = mortgage.active ? 'redeem' : 'mortgage';
  return <div className="actions">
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
        </div>;
}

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
      return <div key={index} className="mgrow" style={{ borderLeft: '4px solid ' + color, paddingLeft: 10 }}>
        <b>{cellName(index, theme)}</b>
        <span className="subtle">{t('manage.property', { description, price: formatMoney(price) })}</span>
        <PropertyActions item={{ index, color, price, level, mortgage, buildings }} onAction={onAction} formatMoney={formatMoney} />
      </div>;
    }) : <p>{t('manage.emptyPortfolio')}</p>}
    <button type="button" className="wide secondary" id="tradeBtn" onClick={onTrade}>{t('manage.trade')}</button>
  </>;
}

type TradeProperty = Readonly<{ index: number; color: string; price: number; mortgaged: boolean }>;
type TradeOffer = Readonly<{ partner: number; offer: number; receive: number; giveCash: number; takeCash: number }>;

export type TradeDialogProps = Readonly<{
  cash: number;
  debt: boolean;
  owner: string;
  properties: readonly TradeProperty[];
  partners: readonly Readonly<{ index: number; name: string; cash: number; properties: readonly TradeProperty[] }>[];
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

export function TradeDialog({ owner, cash, debt, properties, partners, theme, onTrade, onClose, formatMoney }: TradeDialogProps & CloseAndMoney) {
  const { t } = useTranslation('dialogs');
  const [partner, setPartner] = useState(partners[0].index);
  const [offer, setOffer] = useState(-1);
  const [receive, setReceive] = useState(-1);
  const [giveCash, setGiveCash] = useState('0');
  const [takeCash, setTakeCash] = useState('0');
  const [error, setError] = useState<ReturnType<TradeDialogProps['onTrade']>>('');
  const other = partners.find(player => player.index === partner)!;
  const valid = (value: string, limit: number) =>
    Number.isInteger(Number(value)) && Number(value) >= 0 && Number(value) <= limit;
  const amountsValid = valid(giveCash, cash) && valid(takeCash, other.cash);
  const empty = offer < 0 && receive < 0 && !Number(giveCash) && !Number(takeCash);
  const net = Number(takeCash) - Number(giveCash);

  function side(giving: boolean) {
    const name = giving ? owner : other.name;
    const available = giving ? cash : other.cash;
    const items = giving ? properties : other.properties;
    const selected = giving ? offer : receive;
    const item = items.find(row => row.index === selected);
    const sum = giving ? giveCash : takeCash;
    const assetId = giving ? 'offer' : 'receive';
    const cashId = giving ? 'giveCash' : 'takeCash';
    const allowed = valid(sum, available);
    return <section className="trade-side" style={{ borderTopColor: item?.color }}>
      <div className="trade-party"><strong>{name}</strong> <span>{formatMoney(available)}</span></div>
      <label htmlFor={assetId}>{giving ? t('trade.offer', { replace: { owner }, nest: false }) : t('trade.receive')}</label>
      <select id={assetId} value={selected} onChange={event => {
        setError('');
        (giving ? setOffer : setReceive)(Number(event.currentTarget.value));
      }}>
        <PropertyOptions theme={theme} properties={items} />
      </select>
      <small>{item && <>{t('trade.price')} · {formatMoney(item.price)} {item.mortgaged && '🔒'}</>}</small>
      <label htmlFor={cashId}>{t('trade.cash')}</label>
      <input id={cashId} type="number" inputMode="numeric" min={0} max={available} value={sum}
        aria-invalid={!allowed} onChange={event => {
          setError('');
          (giving ? setGiveCash : setTakeCash)(event.currentTarget.value);
        }} />
      {!allowed && <small className="limit">{t('trade.cashLimit', { amount: formatMoney(available) })}</small>}
      <div className="trade-total">{t(debt ? 'trade.beforeDebt' : 'trade.afterTrade')}
        <output>{amountsValid ? formatMoney(available + (giving ? net : -net)) : '—'}</output>
      </div>
    </section>;
  }

  return <>
    <DialogHeader title={t('trade.title')} onClose={onClose} />
    <p>{t('trade.intro')}</p>
    <label htmlFor="partner">{t('trade.partner')}</label>
    <select id="partner" value={partner} onChange={event => {
      setPartner(Number(event.currentTarget.value));
      setReceive(-1);
      setError('');
    }}>
      {partners.map(({ index, name }) => <option key={index} value={index}>{name}</option>)}
    </select>
    <div className="trade-grid">{side(true)}{side(false)}</div>
    <div id="tradeError" className="subtle" role="alert">{error ? t('trade.' + error) : !amountsValid ? t('trade.invalid') : empty && t('trade.emptyOffer')}</div>
    <button type="button" className="wide" id="confirmTrade" disabled={empty || !amountsValid} onClick={() => {
      const result = onTrade({ partner, offer, receive, giveCash: Number(giveCash), takeCash: Number(takeCash) });
      if (result) setError(result);
    }}>{t('trade.confirm')}</button>
  </>;
}
