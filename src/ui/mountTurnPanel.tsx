import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { TurnPanel, type TurnPanelProps } from './TurnPanel.tsx';

export function mountTurnPanel(container: HTMLElement) {
  const root = createRoot(container);
  return (props: TurnPanelProps) => {
    flushSync(() => root.render(<TurnPanel {...props} />));
  };
}
