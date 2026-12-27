import { PlayerToken } from './PlayerToken.tsx';

type PlayerRow = Readonly<{
  name: string;
  token: number;
  cash: number;
  ownedCount: number;
  bot: boolean;
  dead: boolean;
  jail: boolean;
  free: number;
}>;

export type PlayersPanelProps = Readonly<{
  roster: Readonly<{
    players: readonly PlayerRow[];
    currentIndex: number;
    activeCount: number;
  }> | null;
  formatMoney: (amount: number) => string;
}>;

export function PlayersPanel({ roster, formatMoney }: PlayersPanelProps) {
  return (
    <>
      <div className="panelhead">
        <h2>Игроки</h2>
        <span id="playersCount">{roster && `${roster.activeCount} из ${roster.players.length}`}</span>
      </div>
      <div id="players">
        {roster === null ? <p className="muted">Добавьте 2–6 игроков.</p> : roster.players.map((player, index) => {
          const status = player.dead ? 'Банкрот' : player.jail ? 'Миграция' : `${player.ownedCount} объектов`;
          const rowClass = `player${index === roster.currentIndex ? ' on' : ''}${player.dead ? ' dead' : ''}`;
          return (
            <div className={rowClass} key={index}>
              <PlayerToken index={player.token} />
              <div>
                <strong>{player.name}{player.bot && <> <span className="bot-tag">КОМП</span></>}</strong>
                <small>{status}{player.free ? ' · 🎫' : ''}</small>
              </div>
              <span className="money">{formatMoney(player.cash)}</span>
            </div>
          );
        })}
      </div>
    </>
  );
}
