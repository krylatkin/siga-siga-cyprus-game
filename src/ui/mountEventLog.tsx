import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { EventLog, type EventLogProps } from './EventLog.tsx';

export function mountEventLog(container: HTMLElement) {
  const root = createRoot(container);
  return (props: EventLogProps) => {
    // Classic updates its panels synchronously within one render().
    flushSync(() => root.render(<EventLog {...props} />));
  };
}
