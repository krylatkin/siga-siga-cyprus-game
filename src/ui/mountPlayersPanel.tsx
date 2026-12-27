import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { PlayersPanel, type PlayersPanelProps } from './PlayersPanel.tsx';

export function mountPlayersPanel(container: HTMLElement) {
  const root = createRoot(container);
  return (props: PlayersPanelProps) => {
    flushSync(() => root.render(<PlayersPanel {...props} />));
  };
}
