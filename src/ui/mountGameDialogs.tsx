import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { GameDialogs, type GameDialog } from './GameDialogs.tsx';

export function mountGameDialogs(container: HTMLElement, onClose: () => void, formatMoney: (amount: number) => string) {
  const root = createRoot(container);
  return (view: GameDialog | null) => {
    flushSync(() => root.render(view && <GameDialogs view={view} onClose={onClose} formatMoney={formatMoney} />));
  };
}
