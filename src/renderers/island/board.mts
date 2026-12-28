/// <reference types="vite/client" />
import { mountPreview } from './preview.mts';
import { archipelago, terraceLot } from './terrace.mts';
import { traffic } from './traffic.mts';
import { district } from './district.mts';
import harbour from './harbour.svg?raw';
import { mountClassicBoard, type ClassicBoardSnapshot } from '../classic/board.mts';

type Snapshot = ClassicBoardSnapshot & { brand: string; subtitle: string; activeToken: number | null };
const icons: Record<string, string> = {
  start: '➜', transport: '✈︎', utility: 'ϟ', chance: '?', daily: '✉︎',
  beach: '☀︎', tax: '€', migration: '⚑', inspect: '☷',
};

export function mountBoard(board: HTMLElement, onSelect: Parameters<typeof mountClassicBoard>[1]) {
  const paint = mountClassicBoard(board, onSelect);
  const doc = board.ownerDocument;
  const preview = mountPreview(board);
  const previous = new Map<number,string>();
  let scene: HTMLElement | undefined;

  function island(snapshot: Snapshot, tilted: boolean, webgl: boolean) {
    if (scene && (webgl || board.dataset.graphics !== (tilted ? '2.5d' : '2d'))) {
      scene.remove();
      scene = undefined;
    }
    if (!scene && !webgl) {
      scene = doc.createElement('div');
      scene.className = 'harbour';
      scene.setAttribute('aria-hidden', 'true');
      // Only bundled artwork goes through the HTML parser.
      scene.innerHTML = tilted ? archipelago : harbour;
      scene.querySelector('.twilight')!.insertAdjacentHTML('beforebegin', traffic(tilted));
      const weather = doc.createElement('div');
      weather.className = 'rain';
      // Water locations in each illustration. Decorative effects never draw game randomness.
      const water = tilted
        ? [[10,43],[85,70],[36,82],[68,74],[51,91],[90,32],[17,32],[27,71],[59,80],[77,91]]
        : [[24,72],[46,68],[74,71],[54,59],[36,78],[65,75],[50,84],[71,64],[20,79],[43,86]];
      water.forEach(([x, y], i) => {
        const ring = doc.createElement('i');
        ring.style.left = x + '%';
        ring.style.top = y + '%';
        ring.style.animationDelay = -(i * .37) + 's';
        weather.append(ring);
      });
      scene.append(weather);
      scene.append(doc.createElement('strong'), doc.createElement('small'));
      board.append(scene);
    }
    if (scene) {
      scene.querySelector('strong')!.textContent = snapshot.brand;
      scene.querySelector('small')!.textContent = snapshot.subtitle;
    }
    board.querySelectorAll<HTMLButtonElement>('.tile').forEach((tile, index) => {
      const cell = snapshot.cells[index];
      tile.classList.add('lot', index % 10 === 0 ? 'corner' : Math.floor(index / 10) % 2 ? 'side' : 'end');
      tile.dataset.kind = cell.kind;
      const label = doc.createElement('span');
      label.className = 'lot-label';
      const badge = doc.createElement('b');
      if (cell.group != null) {
        const level = cell.owner?.level ?? 0;
        tile.dataset.group = String(cell.group);
        tile.dataset.level = String(level);
        badge.className = 'district';
        badge.innerHTML = tilted ? terraceLot(level, !!cell.owner) : district(cell.group, level, !!cell.owner);
      } else {
        badge.textContent = index === 16 || index === 35 ? '⚓︎' : index === 29 ? '≈' : icons[cell.kind] ?? '';
      }
      const name = doc.createElement('strong');
      if (cell.name.split(/[ -]/).some(word => word.length >= 9)) name.className = 'long-name';
      name.textContent = cell.name;
      const price = doc.createElement('small');
      price.textContent = cell.price || cell.amount;
      label.append(badge, name, price);
      tile.prepend(label);
      if (cell.owner) {
        tile.dataset.owner = String(cell.owner.id);
        tile.style.setProperty('--holder', cell.owner.color ?? '#245e60');
        tile.classList.toggle('pledged', cell.owner.mortgaged);
        tile.title += ' · ' + tile.querySelector('.owner')!.textContent;
        tile.setAttribute('aria-label', tile.title);
      }
      if (cell.tokens?.length) {
        const markers = tile.querySelector<HTMLElement>('.markers')!;
        markers.dataset.count = String(cell.tokens.length);
        const actor = markers.querySelector<HTMLElement>(`[data-token="${snapshot.activeToken}"]`);
        actor?.classList.add('acting-token');
        const names = cell.tokens.map(token => token.title).filter(Boolean);
        tile.setAttribute('aria-label', [tile.title, ...names].join(' · '));
      }
      if (webgl && cell.landmark) {
        const {status, label, full, level} = cell.landmark;
        const key = status + ':' + cell.owner?.id;
        tile.dataset.landmark = status;
        if(index===15) tile.dataset.paphos = status;
        if(index===39) price.textContent='−'+cell.amount;
        tile.classList.toggle('paphos-change', previous.has(index) && key !== previous.get(index));
        previous.set(index,key);
        badge.replaceChildren();
        badge.className = 'fort';
        badge.setAttribute('aria-hidden', 'true');
        if (cell.owner) {
          tile.querySelector<HTMLElement>('.owner')!.textContent = cell.owner.name;
          const flag = doc.createElement('i');
          flag.className = 'paphos-flag';
          flag.textContent = Array.from(cell.owner.name)[0] ?? '';
          badge.append(flag);
          const buildings = doc.createElement('i');
          buildings.className = 'paphos-buildings';
          if (level && level < 5) {
            for (let n=0; n<level; n++) buildings.append(doc.createElement('i'));
          } else buildings.textContent = level === 5 ? '' : full ? '♛' : cell.owner.mortgaged ? '🔒' : '';
          badge.append(buildings);
          price.textContent = cell.owner.mortgaged ? '🔒' : level === 5 ? '★' : level ? '⌂ ×' + level : full ? '♛ ×2' : '';
          if (label) {
            tile.title += ' · ' + label;
            tile.setAttribute('aria-label', tile.getAttribute('aria-label') + ' · ' + label);
          }
        }
      }
      if (cell.preview) preview.bind(tile, cell.preview);
    });
  }

  return (snapshot: Snapshot, mode: 'classic' | '2d' | '2.5d' | '3d') => {
    preview.hide();
    if (mode !== '3d' || snapshot.themeKey !== 'classic') previous.clear();
    if (mode !== 'classic') {
      paint({ ...snapshot, center: null });
      island(snapshot, mode === '2.5d', mode === '3d');
    } else {
      board.querySelectorAll('.landing').forEach(ring => ring.remove());
      scene?.remove();
      scene = undefined;
      paint(snapshot);
    }
    board.dataset.graphics = mode;
  };
}
