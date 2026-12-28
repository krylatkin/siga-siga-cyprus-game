import { useTranslation } from 'react-i18next';
import { PlayerToken } from './PlayerToken.tsx';

import type { portfolios } from '../engine/portfolio.mts';

type PlayerRow = ReturnType<typeof portfolios>[number];

export type PlayersPanelProps = Readonly<{
  roster: Readonly<{
    players: readonly PlayerRow[];
    currentIndex: number;
    activeCount: number;
  }> | null;
  formatMoney: (amount: number) => string;
}>;

export function PlayersPanel({ roster, formatMoney }: PlayersPanelProps) {
  const { t } = useTranslation(['game', 'common', 'board', 'dialogs']);
  return (
    <>
      <div className="panelhead">
        <h2>{t('common:players')}</h2>
        <span id="playersCount">{roster && t('roster', { active: roster.activeCount, total: roster.players.length })}</span>
      </div>
      {roster && <details className="rating-info"><summary>{t('netWorth')}</summary>{t('valuation')}</details>}
      <div id="players">
        {roster === null ? <p className="muted">{t('rosterEmpty')}</p> : roster.players.map((player, index) => {
          const status = player.dead ? t('bankrupt') : player.jail ? t('migration') : t('owned', { count: player.ownedCount });
          const rowClass = `player${index === roster.currentIndex ? ' on' : ''}${player.dead ? ' dead' : ''}`;
          return (
            <div className={rowClass} key={index} data-player-id={index}>
              <PlayerToken index={player.token} />
              <div>
                <strong>{player.rank && <span className="rank" aria-label={t('rank', { rank: player.rank })} data-rank={player.rank} />}{player.name}{player.bot && <> <span className="bot-tag">{t('botTag')}</span></>}</strong>
                <small>{status}{player.free ? ' · 🎫' : ''}</small>
              </div>
              <span className="money" title={t('cashLabel')}>{formatMoney(player.cash)}</span>
              {!player.dead && <>
                <div className="holdings">
                  <span>{t('netWorth')} <b>{formatMoney(player.capital)}</b></span>
                  <span title={t('buildings')}>⌂ {player.villas} · ★ {player.resorts}</span>
                </div>
                <div className="portfolio-sets">
                  {player.sets.map(({ size, owned, color }, group) => {
                    const label = t('board:groups.' + group) + ' · ' + owned + '/' + size;
                    return <span key={group} role="img" aria-label={label} title={label}>
                      {Array.from({ length: size }, (_, i) =>
                        <i key={i} style={{ backgroundColor: i < owned ? color : undefined }} />)}
                    </span>;
                  })}
                </div>
              </>}
            </div>
          );
        })}
      </div>
    </>
  );
}
