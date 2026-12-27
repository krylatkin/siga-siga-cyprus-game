import type { GameState } from '../engine/state.mts';

type Market = {
  board: readonly { p?: number; g?: number }[];
  groups: readonly (readonly [string, string, number, number])[];
  groupIds(group: number): number[];
  redeem(cell: number): number;
};

// A display-only estimate at list prices, independent of the bot's valuation.
export function portfolios(state: GameState, market: Market) {
  const groups = market.groups.map(([, color], index) => ({ color, ids: market.groupIds(index) }));
  const rows = state.players.map((player, index) => {
    const debt = state.queue.reduce((sum, item) => sum + (item.from === index ? item.amount : 0), 0);
    let capital = player.cash - debt;
    let villas = 0, resorts = 0, ownedCount = 0;
    state.assets.forEach((asset, id) => {
      if (asset.owner !== index) return;
      ownedCount++;
      const { p = 0, g } = market.board[id];
      capital += p - (asset.mortgage ? market.redeem(id) : 0);
      if (g == null) return;
      capital += asset.level * market.groups[g][3];
      if (asset.level === 5) resorts++;
      else villas += asset.level;
    });
    const sets = groups.map(({ color, ids }) => ({
      color,
      size: ids.length,
      owned: ids.filter(id => state.assets[id].owner === index).length,
    }));
    return { ...player, ownedCount, capital, villas, resorts, sets };
  });
  return rows.map(row => ({
    ...row,
    rank: row.dead ? null : 1 + rows.filter(other => !other.dead && other.capital > row.capital).length,
  }));
}
