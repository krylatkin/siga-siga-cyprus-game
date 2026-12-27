import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation(['game', 'common']);
  return (
    <>
      <div className="panelhead">
        <h2>{t('common:players')}</h2>
        <span id="playersCount">{roster && t('roster', { active: roster.activeCount, total: roster.players.length })}</span>
      </div>
      <div id="players">
        {roster === null ? <p className="muted">{t('rosterEmpty')}</p> : roster.players.map((player, index) => {
          const status = player.dead ? t('bankrupt') : player.jail ? t('migration') : t('owned', { count: player.ownedCount });
          const rowClass = `player${index === roster.currentIndex ? ' on' : ''}${player.dead ? ' dead' : ''}`;
          return (
            <div className={rowClass} key={index}>
              <PlayerToken index={player.token} />
              <div>
                <strong>{player.name}{player.bot && <> <span className="bot-tag">{t('botTag')}</span></>}</strong>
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
