import { classicRules, type MatchRules } from '../engine/rules.mts';
import { useTranslation } from 'react-i18next';
import { formatMoney as money } from '../i18n/format.mts';
import { MainMenu, type MenuProps } from './MainMenu.tsx';
import { ControlsDialog, type ControlsProps } from './ControlsDialog.tsx';
import { LanguagePreference } from './LanguagePreference.tsx';
import { DialogHeader } from './DialogHeader.tsx';
import { SetupDialog, type SetupDialogProps } from './SetupDialog.tsx';
import {
  InspectDialog, ManageDialog, TradeDialog,
  type InspectDialogProps, type ManageDialogProps, type TradeDialogProps,
} from './PropertyDialogs.tsx';

export type GameDialog = Readonly<
  | ({ kind: 'menu' } & MenuProps)
  | ({ kind: 'setup' } & SetupDialogProps)
  | ({ kind: 'settings' } & ControlsProps)
  | { kind: 'rules'; rules?: MatchRules }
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

function RulesDialog({ rules = classicRules, onClose }: Readonly<{ rules?: MatchRules; onClose: () => void }>) {
  const { t } = useTranslation('rules');
  return <>
    <DialogHeader title={t('title')} onClose={onClose} />
    <p>{t('intro')}</p>
    <p className="notice">{t('cash')} · {money(rules.cash)}<br />
      {rules.rounds ? t('limit', { rounds: rules.rounds }) : t('unlimited')}</p>
    <h3>{t('turn')}</h3>
    <p>{t(rules.extraRoll ? 'turnBody' : 'singleRoll', { amount: money(rules.salary) })}</p>
    <h3>{t('property')}</h3>
    <p>{t(rules.auctions ? 'propertyBody' : 'noAuction')}</p>
    <h3>{t('build')}</h3>
    <p>{t('buildBody')}</p>
    <h3>{t('migration')}</h3>
    <p>{t('migrationBody', { amount: money(50) })}</p>
    <h3>{t('victory')}</h3>
    <p>{t('victoryBody')}</p>
    {!!rules.rounds && <p>{t('limit', { rounds: rules.rounds })} · {t(rules.scoring === 'capital' ? 'capital' : 'balance')}. {t('tie')}</p>}
    <p className="subtle">{t('setup')}</p>
    <LanguagePreference />
  </>;
}

export function GameDialogs({ view, onClose, formatMoney }: GameDialogsProps) {
  const { t } = useTranslation('dialogs');
  switch (view.kind) {
    case 'menu': return <MainMenu {...view} onClose={onClose} />;
    case 'setup': return <SetupDialog {...view} onClose={onClose} />;
    case 'settings': return <ControlsDialog {...view} onClose={onClose} />;
    case 'rules': return <RulesDialog rules={view.rules} onClose={onClose} />;
    case 'inspect': return <InspectDialog {...view} onClose={onClose} formatMoney={formatMoney} />;
    case 'manage': return <ManageDialog {...view} onClose={onClose} formatMoney={formatMoney} />;
    case 'trade': return <TradeDialog {...view} onClose={onClose} formatMoney={formatMoney} />;
    case 'bankruptcy': return <>
      <DialogHeader title={t('bankruptcy.title')} onClose={onClose} />
      <p>{t('bankruptcy.warning')}</p>
      <button type="button" id="confirmBankrupt" className="wide danger" onClick={view.onConfirm}>{t('bankruptcy.confirm')}</button>
    </>;
  }
}
