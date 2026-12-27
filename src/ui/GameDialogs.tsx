import { DialogHeader } from './DialogHeader.tsx';
import { SetupDialog, type SetupDialogProps } from './SetupDialog.tsx';
import {
  InspectDialog, ManageDialog, TradeDialog,
  type InspectDialogProps, type ManageDialogProps, type TradeDialogProps,
} from './PropertyDialogs.tsx';

export type GameDialog = Readonly<
  | ({ kind: 'setup' } & SetupDialogProps)
  | { kind: 'rules' }
  | ({ kind: 'inspect' } & InspectDialogProps)
  | ({ kind: 'manage' } & ManageDialogProps)
  | ({ kind: 'trade' } & TradeDialogProps)
  | { kind: 'bankruptcy'; onConfirm: () => void }
>;

type GameDialogsProps = Readonly<{
  view: GameDialog;
  onClose: () => void;
  formatMoney: (amount: number) => string;
}>;

function RulesDialog({ onClose }: Readonly<{ onClose: () => void }>) {
  return <>
    <DialogHeader title="Как играть" onClose={onClose} />
    <p>Ваш остров, ваши правила… почти. Скупайте недвижимость, собирайте аренду и стройте виллы.</p>
    <h3>Ход</h3>
    <p>Бросьте 2 кубика, выполните действие клетки. Дубль — дополнительный бросок; три подряд отправляют в миграцию. Старт приносит €200.</p>
    <h3>Собственность</h3>
    <p>Свободную недвижимость купите или выставьте на аукцион. Чужая недвижимость приносит владельцу аренду. Соберите всю цветовую группу для двойной базовой аренды и строительства.</p>
    <h3>Строительство и управление</h3>
    <p>Стройте равномерно до 4 вилл, затем резорт. В управлении можно продать постройки за половину цены, заложить объект за 50% стоимости, выкупить его с комиссией 10% или обменять собственность.</p>
    <h3>Миграция</h3>
    <p>Заплатите €50, используйте карточку освобождения или выбросьте дубль. После третьей неудачной попытки оплата обязательна.</p>
    <h3>Победа</h3>
    <p>Если не можете заплатить, продайте постройки, заложите объекты или договоритесь о продаже. При невозможности погасить долг объявите банкротство. Последний оставшийся игрок побеждает.</p>
    <p className="subtle">Партия сохраняется в этом браузере. Режим: 2–6 игроков за одним устройством, включая компьютерных соперников. Выбор фигурок — при создании партии.</p>
  </>;
}

export function GameDialogs({ view, onClose, formatMoney }: GameDialogsProps) {
  switch (view.kind) {
    case 'setup': return <SetupDialog {...view} onClose={onClose} />;
    case 'rules': return <RulesDialog onClose={onClose} />;
    case 'inspect': return <InspectDialog {...view} onClose={onClose} formatMoney={formatMoney} />;
    case 'manage': return <ManageDialog {...view} onClose={onClose} formatMoney={formatMoney} />;
    case 'trade': return <TradeDialog {...view} onClose={onClose} />;
    case 'bankruptcy': return <>
      <DialogHeader title="Объявить банкротство?" onClose={onClose} />
      <p>Игрок выйдет из партии. Это действие нельзя отменить.</p>
      <button type="button" id="confirmBankrupt" className="wide danger" onClick={view.onConfirm}>Объявить банкротство</button>
    </>;
  }
}
