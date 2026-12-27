import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';
import { i18n } from '../i18n/index.mts';
import { GameDialogs, type GameDialog } from './GameDialogs.tsx';

export function mountGameDialogs(container: HTMLElement, onClose: () => void, formatMoney: (amount: number) => string) {
  const root = createRoot(container);
  return (view: GameDialog | null) => {
    flushSync(() => root.render(<I18nextProvider i18n={i18n}>{view && <GameDialogs view={view} onClose={onClose} formatMoney={formatMoney} />}</I18nextProvider>));
  };
}
