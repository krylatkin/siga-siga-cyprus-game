import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';
import { i18n } from '../i18n/index.mts';
import { EventLog, type EventLogProps } from './EventLog.tsx';

export function mountEventLog(container: HTMLElement) {
  const root = createRoot(container);
  return (props: EventLogProps) => {
    // Classic updates its panels synchronously within one render().
    flushSync(() => root.render(<I18nextProvider i18n={i18n}><EventLog {...props} /></I18nextProvider>));
  };
}
