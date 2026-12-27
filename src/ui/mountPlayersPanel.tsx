import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';
import { i18n } from '../i18n/index.mts';
import { PlayersPanel, type PlayersPanelProps } from './PlayersPanel.tsx';

export function mountPlayersPanel(container: HTMLElement) {
  const root = createRoot(container);
  return (props: PlayersPanelProps) => {
    flushSync(() => root.render(<I18nextProvider i18n={i18n}><PlayersPanel {...props} /></I18nextProvider>));
  };
}
