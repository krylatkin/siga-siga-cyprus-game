import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';
import { i18n } from '../i18n/index.mts';
import { TurnPanel, type TurnPanelProps } from './TurnPanel.tsx';

export function mountTurnPanel(container: HTMLElement) {
  const root = createRoot(container);
  return (props: TurnPanelProps) => {
    flushSync(() => root.render(<I18nextProvider i18n={i18n}><TurnPanel {...props} /></I18nextProvider>));
  };
}
