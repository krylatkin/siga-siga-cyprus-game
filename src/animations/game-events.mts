import type { GameState } from '../engine/state.mts';

export function snapshotEvents(state: GameState) {
  return {
    cash: state.players.map(player => player.cash),
    levels: state.assets.map(asset => asset.level),
    phase: state.phase,
  };
}

// A receipt belongs to one accepted command. Never reconstruct it from saved history.
export function createGameEffects(doc: Document, money: (amount: number) => string) {
  const active = new Set<Animation>();
  function clear() {
    active.forEach(animation => animation.cancel());
    active.clear();
    doc.querySelectorAll('.game-fx').forEach(element => element.remove());
  }

  function show(before: ReturnType<typeof snapshotEvents>, state: GameState, scale: number) {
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
      for (const { index, name, balance, delta } of payments) {
        const label = doc.createElement('span');
        label.className = delta > 0 ? 'gain' : 'loss';
        label.textContent = name + ' ' + (delta > 0 ? '+' : '−') + money(Math.abs(delta));
        const viewport = doc.createElement('small');
        const strip = doc.createElement('strong');
        const amounts = [before.cash[index], balance];
        if (delta < 0) amounts.reverse();
        strip.textContent = amounts.map(value => money(value)).join('\n');
        viewport.append(strip);
        label.append(viewport);
        receipt.append(label);
        const frames = [{ transform: 'translateY(0)' }, { transform: 'translateY(-50%)' }];
        if (delta < 0) frames.reverse();
        strip.style.transform = frames[1].transform;
        play(strip, [frames[0], { ...frames[0], offset: .36 }, frames[1]], 780);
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
    state.assets.forEach((asset, index) => {
      if (asset.level <= before.levels[index]) return;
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

  return { show, clear };
}
