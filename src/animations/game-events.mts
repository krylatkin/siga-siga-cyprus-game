import type { GameState } from '../engine/state.mts';

export function snapshotEvents(state: GameState) {
  return {
    cash: state.players.map(player => player.cash),
    levels: state.assets.map(asset => asset.level),
    phase: state.phase,
    lot: state.phase === 'buy' ? state.players[state.cur].pos : state.auction?.j,
  };
}

// A receipt belongs to one accepted command. Never reconstruct it from saved history.
export function createGameEffects(doc: Document, money: (amount: number) => string) {
  const active = new Set<Animation>();
  let shot: Animation | undefined;
  function stopCamera() {
    shot?.cancel();
    shot = undefined;
  }
  doc.addEventListener('click', stopCamera, true);
  doc.addEventListener('wheel', stopCamera, { passive: true });
  doc.addEventListener('touchmove', stopCamera, { passive: true });
  doc.addEventListener('keydown', stopCamera);
  doc.defaultView?.addEventListener('resize', stopCamera);

  function focus(index: number, scale: number) {
    const board = doc.getElementById('board');
    if (!board || board.dataset.graphics === 'classic') return;
    const cell = board.querySelector<HTMLElement>('[data-cell="' + index + '"]');
    const stage = board.dataset.graphics === '2.5d' ? board.parentElement : board;
    const dialog = doc.querySelector('dialog[open]');
    // Keep an open property dialog in place. Focus its illustration or property row.
    const surface = dialog ? dialog.querySelector<HTMLElement>('.deed-art svg') ??
      dialog.querySelector<HTMLElement>('[data-j="' + index + '"]')?.closest<HTMLElement>('.mgrow') : stage;
    if (!surface || !cell || (!dialog && doc.getElementById('boardViewport')?.dataset.zoom !== '1')) return;
    const bounds = surface.getBoundingClientRect();
    const target = dialog ? bounds : cell.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const origin = (target.left - bounds.left + target.width / 2) + 'px ' +
      (target.top - bounds.top + target.height / 2) + 'px';
    const base = { transformOrigin: origin, transform: 'scale(1)' };
    const close = { transformOrigin: origin, transform: dialog ? 'scale(1.05)' : 'scale(1.48)' };
    shot = surface.animate([
      { ...base, easing: 'ease-in-out' }, { ...close, offset: .36 },
      { ...close, offset: .62, easing: 'ease-in-out' }, base,
    ], 1550 * scale);
  }

  function clear() {
    stopCamera();
    active.forEach(animation => animation.cancel());
    active.clear();
    doc.querySelectorAll('.game-fx').forEach(element => element.remove());
  }

  function show(before: ReturnType<typeof snapshotEvents>, state: GameState, scale: number, cinematic = false) {
    stopCamera();
    if (!scale || !doc.body.animate || doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const host = doc.querySelector('dialog[open]') ?? doc.body;
    function play(element: Element | null, frames: Keyframe[], duration: number, speed = scale) {
      if (!element) return;
      const animation = element.animate(frames, duration * speed);
      active.add(animation);
      animation.onfinish = animation.oncancel = () => {
        active.delete(animation);
        if (element.classList.contains('game-fx')) element.remove();
      };
    }
    function layer(style: string) {
      const element = doc.createElement('div');
      element.className = 'game-fx ' + style;
      element.setAttribute('aria-hidden', 'true');
      host.append(element);
      return element;
    }

    const payments = state.players.map((player, index) => ({
      index, name: player.name, balance: player.cash, delta: player.cash - before.cash[index],
    })).filter(item => item.delta).sort((a, b) => a.delta - b.delta);
    if (payments.length) {
      // Only a new payment supersedes the last receipt. Passing the turn does not.
      clear();
      const receipt = layer('cash-fx');
      const groups = payments.length <= 2 ? payments.map(item => [item]) :
        [payments.filter(item => item.delta < 0), payments.filter(item => item.delta > 0)].filter(group => group.length);
      receipt.classList.toggle('paired', groups.length === 2);
      for (const group of groups) {
        const { index, name, balance } = group[0];
        const delta = group.reduce((sum, item) => sum + item.delta, 0);
        const label = doc.createElement('span');
        label.className = delta > 0 ? 'gain' : 'loss';
        const participant = doc.createElement('bdi');
        participant.textContent = group.length === 1 ? name : '👥 ×' + group.length;
        const amount = doc.createElement('span');
        amount.textContent = (delta > 0 ? '+' : '−') + money(Math.abs(delta));
        label.append(participant, amount);
        receipt.append(label);
        if (group.length > 1) continue;
        const viewport = doc.createElement('small');
        const strip = doc.createElement('strong');
        const amounts = [before.cash[index], balance];
        if (delta < 0) amounts.reverse();
        strip.textContent = amounts.map(value => money(value)).join('\n');
        viewport.append(strip);
        label.append(viewport);
        const frames = [{ transform: 'translateY(0)' }, { transform: 'translateY(-50%)' }];
        if (delta < 0) frames.reverse();
        strip.style.transform = frames[1].transform;
        play(strip, [frames[0], { ...frames[0], offset: .36 }, frames[1]], 780);
      }
      for (const { index, delta } of payments) {
        play(doc.querySelector('[data-player-id="' + index + '"] .money'), [
          { transform: 'scale(1)' },
          { transform: 'scale(1.12)', color: delta > 0 ? '#00834f' : '#bd4520' },
          { transform: 'scale(1)' },
        ], 820);
      }
      if (payments.length === 2 && payments[0].delta === -payments[1].delta) {
        const coin = doc.createElement('b');
        coin.textContent = '€';
        receipt.append(coin);
        play(coin, [
          { left: '22%', opacity: 0 }, { left: '50%', opacity: 1, transform: 'translateY(-21px)' },
          { left: '76%', opacity: 0 },
        ], 920);
      }
      play(receipt, [
        { opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'translateY(0)', offset: .05 },
        { opacity: 1, transform: 'translateY(0)', offset: .92 }, { opacity: 0, transform: 'translateY(-22px)' },
      ], 4500, 1);
    }
    if (cinematic && before.lot != null) {
      const buyer = state.assets[before.lot].owner;
      if (buyer !== null && before.cash[buyer] - state.players[buyer].cash >= 300) focus(before.lot, scale);
    }
    state.assets.forEach((asset, index) => {
      if (asset.level <= before.levels[index]) return;
      if (cinematic && asset.level === 5) { focus(index, scale); return; }
      const target = doc.querySelector('.deed-art svg') ?? doc.querySelector('[data-cell="' + index + '"] .owner');
      play(target, [{ transform: 'translateY(16px) scale(.5)' }, { transform: 'scale(1.13)' }, { transform: 'scale(1)' }], 520);
    });
    if (state.phase === before.phase) return;
    if (state.phase === 'card') {
      play(doc.querySelector('.deckimg'), [
        { transform: 'perspective(500px) rotateY(-100deg)', opacity: 0 },
        { transform: 'perspective(500px) rotateY(0)', opacity: 1 },
      ], 480);
    }
    if (state.phase === 'won') {
      for (let i = 0; i < 36; i++) {
        const piece = layer('victory-fx');
        piece.style.left = (i * 37 % 100) + '%';
        piece.style.background = ['#ffc351', '#16baab', '#e86a51', '#619cfc'][i % 4];
        play(piece, [
          { transform: 'translateY(-20px)' },
          { transform: 'translate(' + 65 * Math.sin(i) + 'px, 94vh) rotate(650deg)', opacity: 0 },
        ], 1300 + i % 7 * 190);
      }
    }
  }

  return { show, clear, stopCamera };
}
