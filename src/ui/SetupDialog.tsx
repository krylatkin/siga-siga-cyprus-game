import { classicRules, type MatchRules } from '../engine/rules.mts';
import { MatchSettings } from './MatchSettings.tsx';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatMoney } from '../i18n/format.mts';
import { themeText } from '../i18n/presentation.mts';
import { LanguagePreference } from './LanguagePreference.tsx';
import { DialogHeader } from './DialogHeader.tsx';
import { PlayerToken, playerTokens } from './PlayerToken.tsx';

type SetupMode = 'cpu' | 'local' | 'custom';
type SetupPlayer = Readonly<{ name: string; token: number; bot: boolean }>;

export type SetupDialogProps = Readonly<{
  restarting: boolean;
  themes: readonly string[];
  initialTheme: string;
  onPickToken: () => void;
  onStart: (players: readonly SetupPlayer[], theme: string, rules: MatchRules) => boolean;
}>;

const playerCounts = [2, 3, 4, 5, 6];

export function SetupDialog({ restarting, themes, initialTheme, onPickToken, onStart, onClose }:
  SetupDialogProps & { onClose: () => void }) {
  const { t } = useTranslation(['dialogs', 'common', 'themes']);
  const [players, setPlayers] = useState<(Omit<SetupPlayer, 'name'> & { name: string | null })[]>(() => playerTokens.map((_, index) => ({
    name: null,
    token: index,
    bot: index !== 0,
  })));
  const [count, setCount] = useState(2);
  const [mode, setMode] = useState<SetupMode>('cpu');
  const [rules, setRules] = useState(classicRules);
  const [theme, setTheme] = useState(initialTheme);
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);

  function changeMode(value: string) {
    if (value !== 'cpu' && value !== 'local' && value !== 'custom') return;
    setMode(value);
    if (value !== 'custom') {
      setPlayers(current => current.map((player, index) => ({ ...player, bot: value === 'cpu' && index !== 0 })));
    }
  }

  function changeName(index: number, name: string) {
    setPlayers(current => current.map((player, i) => i === index ? { ...player, name } : player));
  }

  function changeType(index: number, bot: boolean) {
    setMode('custom');
    setPlayers(current => current.map((player, i) => i === index ? { ...player, bot } : player));
  }

  function pickToken(index: number, token: number) {
    setPlayers(current => {
      const previousToken = current[index].token;
      return current.map((player, i) => {
        if (i === index) return { ...player, token };
        if (player.token === token) return { ...player, token: previousToken };
        return player;
      });
    });
    onPickToken();
  }

  function defaultName(player: { bot: boolean }, index: number, blank = false) {
    return t(player.bot ? 'setup.bot' : 'setup.player', { number: index + (blank || !player.bot ? 1 : 0) });
  }

  function start() {
    const roster = players.slice(0, count).map((player, index) => ({
      ...player,
      name: player.name === null ? defaultName(player, index) : player.name.trim() || defaultName(player, index, true),
    }));
    if (roster.length < 2 || roster.length > 6 || roster.every(player => player.bot)) {
      setError('setup.invalidRoster');
      return;
    }
    setError('');
    setStarting(true);
    if (!onStart(roster, theme, rules)) {
      setStarting(false);
      setError('setup.startFailed');
    }
  }

  return <>
    <DialogHeader eyebrow={t('setup.newParty')} title={t('setup.title')} onClose={onClose} />
    <LanguagePreference />
    <p>{t('setup.intro')}</p>
    <div className="setupcontrols">
      <div>
        <label htmlFor="mode">{t('setup.mode')}</label>
        <select id="mode" value={mode} onChange={event => changeMode(event.currentTarget.value)}>
          <option value="cpu">{t('setup.cpu')}</option>
          <option value="local">{t('setup.local')}</option>
          <option value="custom">{t('setup.custom')}</option>
        </select>
      </div>
      <div>
        <label htmlFor="count">{t('setup.count')}</label>
        <select id="count" value={count} onChange={event => setCount(Number(event.currentTarget.value))}>
          {playerCounts.map(number => <option key={number}>{number}</option>)}
        </select>
      </div>
    </div>
    <label htmlFor="setupTheme">{t('common:theme')}</label>
    <select id="setupTheme" value={theme} onChange={event => setTheme(event.currentTarget.value)}>
      {themes.map(key => <option key={key} value={key}>{themeText(key, 'label')}</option>)}
    </select>
    <MatchSettings rules={rules} change={setRules} />
    <div id="names">
      {players.slice(0, count).map((player, index) => <div key={index} className="setup-player">
        <div className="setuprow">
          <PlayerToken index={player.token} size="big" />
          <div className="setup-name">
            <label htmlFor={'setupName' + index}>{t('setup.player', { number: index + 1 })}</label>
            <input id={'setupName' + index} maxLength={24} data-name={index} aria-label={t('setup.name', { number: index + 1 })}
              value={player.name ?? defaultName(player, index)} onChange={event => changeName(index, event.currentTarget.value)} />
          </div>
          <div className="setup-type">
            <label htmlFor={'setupType' + index}>{t('setup.type')}</label>
            <select id={'setupType' + index} data-type={index} value={player.bot ? 'bot' : 'human'}
              onChange={event => changeType(index, event.currentTarget.value === 'bot')}>
              <option value="human">{t('setup.human')}</option>
              <option value="bot">{t('setup.computer')}</option>
            </select>
          </div>
        </div>
        <div className="token-picker" role="group" aria-label={t('setup.figure', { number: index + 1 })}>
          {playerTokens.map(({ key }, token) => {
            const name = t('common:tokens.' + key);
            return <button key={token} type="button"
            className={player.token === token ? 'pick selected' : 'pick'}
            data-player={index} data-figure={token} title={name} aria-label={name}
            aria-pressed={player.token === token} onClick={() => pickToken(index, token)}>
            <PlayerToken index={token} /><span>{name}</span>
            </button>;
          })}
        </div>
      </div>)}
    </div>
    <p className="subtle">{t('setup.chooseFigure')}</p>
    <div id="setupError" role="alert" aria-live="polite">{error && t(error)}</div>
    {restarting && <p className="notice restart-note">{t('setup.restartWarning')}</p>}
    <button type="button" id="startGame" className="wide" disabled={starting} onClick={start}>
      {starting ? t('setup.starting') : t('setup.start', { amount: formatMoney(rules.cash) })}
    </button>
  </>;
}
