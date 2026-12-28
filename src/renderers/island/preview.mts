export function mountPreview(board: HTMLElement) {
  const doc = board.ownerDocument;
  const card = doc.createElement('div');
  card.className = 'lot-preview';
  card.setAttribute('aria-hidden', 'true');
  let active: HTMLElement | null = null;
  function hide() {
    if (!active) return;
    active = null;
    card.remove();
    board.querySelectorAll('.group-highlight').forEach(tile => tile.classList.remove('group-highlight'));
  }
  function show(tile: HTMLElement) {
    if (active === tile || !tile.dataset.preview || board.closest<HTMLElement>('.boardscroll')?.dataset.dragging) return;
    hide();
    active = tile;
    if (tile.dataset.group) {
      board.querySelectorAll('[data-group="' + tile.dataset.group + '"]').forEach(item => item.classList.add('group-highlight'));
    }
    const heading = doc.createElement('strong');
    heading.textContent = tile.querySelector('.lot-label strong')!.textContent;
    card.style.borderTopColor = tile.style.getPropertyValue('--lot');
    card.replaceChildren(heading, doc.createTextNode(tile.dataset.preview));
    doc.body.append(card);
    position();
  }
  function position() {
    if (!active) return;
    const rect = active.getBoundingClientRect();
    const { clientWidth, clientHeight } = doc.documentElement;
    const left = rect.left + rect.width / 2 - card.offsetWidth / 2;
    const top = rect.top > card.offsetHeight + 12 ? rect.top - card.offsetHeight - 8 : rect.bottom + 8;
    card.style.left = Math.max(6, Math.min(left, clientWidth - card.offsetWidth - 6)) + 'px';
    card.style.top = Math.max(6, Math.min(top, clientHeight - card.offsetHeight - 6)) + 'px';
  }
  function bind(tile: HTMLButtonElement, details: string) {
    tile.dataset.preview = details;
    tile.removeAttribute('title');
    tile.onpointerenter = event => { if (event.pointerType !== 'touch' && !event.buttons) show(tile); };
    tile.onfocus = () => { if (tile.matches(':focus-visible')) show(tile); };
    tile.onpointerleave = tile.onblur = tile.onpointerdown = hide;
  }
  board.addEventListener('keydown', event => { if (event.key === 'Escape' || event.key === 'Enter') hide(); });
  board.addEventListener('click', hide, true);
  doc.addEventListener('scroll', position, true);
  doc.defaultView?.addEventListener('resize', hide);
  return { bind, hide };
}
