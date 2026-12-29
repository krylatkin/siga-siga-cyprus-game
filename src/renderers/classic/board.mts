import { tileRect } from './geometry.mts';
import { createClassicToken, type ClassicToken } from './token.mts';

type Owner = Readonly<{ id?: number; name: string; color?: string; mortgaged: boolean; level: number }>;
type Cell = Readonly<{
  kind: string;
  group?: number;
  preview?: string;
  landmark?: {status: string; label: string; full: boolean; level: number};
  name: string;
  price: string;
  amount: string;
  icon: string;
  lotColor: string;
  active: boolean;
  tokens: readonly ClassicToken[] | null;
  owner: Owner | null;
}>;

export type ClassicBoardSnapshot = Readonly<{
  themeKey: string;
  tint: string;
  center: Readonly<{ brand: string; title: string; atlas: string }> | null;
  cells: readonly Cell[];
}>;

export function mountClassicBoard(board: HTMLElement, onSelect: (index: number, button: HTMLButtonElement) => void) {
  const document = board.ownerDocument;
  const center = board.querySelector<HTMLElement>('#themeCenter');

  return function renderClassicBoard(snapshot: ClassicBoardSnapshot) {
    board.dataset.skin = snapshot.themeKey;
    if (center) {
      center.hidden = !snapshot.center;
      center.style.backgroundPosition = snapshot.center?.atlas ?? '';
      center.replaceChildren();
      if (snapshot.center) {
        const title = document.createElement('div');
        title.className = 'theme-title';
        const brand = document.createElement('strong');
        brand.textContent = snapshot.center.brand;
        const theme = document.createElement('span');
        theme.textContent = snapshot.center.title;
        title.append(brand, theme);
        center.append(title);
      }
    }

    const tiles = document.createDocumentFragment();
    snapshot.cells.forEach((cell, index) => {
      const [left, top, width, height] = tileRect(index);
      const button = document.createElement('button');
      button.className = 'tile';
      if (snapshot.center) {
        const orientation = index % 10 === 0 ? 'corner' : Math.floor(index / 10) % 2 === 0 ? 'vertical' : 'horizontal';
        button.classList.add('skin-tile', orientation);
        const label = document.createElement('span');
        label.className = 'skin-label';
        const icon = document.createElement('span');
        icon.className = 'skin-icon';
        icon.textContent = cell.icon;
        const name = document.createElement('strong');
        name.textContent = cell.name;
        const cost = document.createElement('small');
        cost.textContent = cell.price || cell.amount;
        label.append(icon, name, cost);
        button.append(label);
      }
      if (cell.active) button.classList.add('active');
      button.style.left = `${left}%`;
      button.style.top = `${top}%`;
      button.style.width = `${width}%`;
      button.style.height = `${height}%`;
      button.style.setProperty('--lot', cell.lotColor);
      button.style.setProperty('--theme', snapshot.tint);
      button.title = cell.price ? `${cell.name} · ${cell.price}` : cell.name;
      button.setAttribute('aria-label', button.title);
      button.dataset.cell = String(index);
      button.onclick = () => onSelect(index, button);

      if (cell.tokens) {
        const markers = document.createElement('span');
        markers.className = 'markers';
        for (const token of cell.tokens) markers.append(createClassicToken(document, token, 'tiny'));
        button.append(markers);
      }
      if (cell.owner) {
        const { name, color, mortgaged, level } = cell.owner;
        const owner = document.createElement('span');
        owner.className = 'owner';
        if (color) owner.style.background = color;
        const prefix = mortgaged ? '🔒 ' : level === 5 ? '★ ' : level ? `⌂${level} ` : '';
        owner.textContent = prefix + name;
        button.append(owner);
      }
      tiles.append(button);
    });
    board.querySelectorAll('.tile').forEach(tile => tile.remove());
    board.append(tiles);
  };
}
