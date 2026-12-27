import { useState } from 'react';
import { DialogHeader } from './DialogHeader.tsx';
import { PlayerToken, playerTokens } from './PlayerToken.tsx';

type SetupMode = 'cpu' | 'local' | 'custom';
type SetupPlayer = Readonly<{ name: string; token: number; bot: boolean }>;

export type SetupDialogProps = Readonly<{
  restarting: boolean;
  themes: readonly Readonly<{ key: string; label: string }>[];
  initialTheme: string;
  onPickToken: () => void;
  onStart: (players: readonly SetupPlayer[], theme: string) => boolean;
}>;

const playerCounts = [2, 3, 4, 5, 6];

function setPlayerType(player: SetupPlayer, index: number, bot: boolean): SetupPlayer {
  const name = /^(Игрок|Компьютер) ?\d*$/.test(player.name)
    ? (bot ? 'Компьютер ' + index : 'Игрок ' + (index + 1))
    : player.name;
  return { ...player, name, bot };
}

export function SetupDialog({ restarting, themes, initialTheme, onPickToken, onStart, onClose }:
  SetupDialogProps & { onClose: () => void }) {
  const [players, setPlayers] = useState<SetupPlayer[]>(() => playerTokens.map((_, index) => ({
    name: index === 0 ? 'Игрок 1' : 'Компьютер ' + index,
    token: index,
    bot: index !== 0,
  })));
  const [count, setCount] = useState(2);
  const [mode, setMode] = useState<SetupMode>('cpu');
  const [theme, setTheme] = useState(initialTheme);
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);

  function changeMode(value: string) {
    if (value !== 'cpu' && value !== 'local' && value !== 'custom') return;
    setMode(value);
    if (value !== 'custom') {
      setPlayers(current => current.map((player, index) => setPlayerType(player, index, value === 'cpu' && index !== 0)));
    }
  }

  function changeName(index: number, name: string) {
    setPlayers(current => current.map((player, i) => i === index ? { ...player, name } : player));
  }

  function changeType(index: number, bot: boolean) {
    setMode('custom');
    setPlayers(current => current.map((player, i) => i === index ? setPlayerType(player, i, bot) : player));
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

  function start() {
    const roster = players.slice(0, count).map((player, index) => ({
      ...player,
      name: player.name.trim() || (player.bot ? 'Компьютер ' : 'Игрок ') + (index + 1),
    }));
    if (roster.length < 2 || roster.length > 6 || roster.every(player => player.bot)) {
      setError('Выберите 2–6 игроков, хотя бы один из которых — человек.');
      return;
    }
    setError('');
    setStarting(true);
    if (!onStart(roster, theme)) {
      setStarting(false);
      setError('Не удалось начать игру. Попробуйте ещё раз.');
    }
  }

  return <>
    <DialogHeader eyebrow="НОВАЯ ПАРТИЯ" title="Кто будет владеть Кипром?" onClose={restarting ? onClose : undefined} />
    <p>Выберите соперников и фигурки. Можно играть одному, с друзьями или смешивать людей и компьютеров.</p>
    <div className="setupcontrols">
      <div>
        <label htmlFor="mode">Режим</label>
        <select id="mode" value={mode} onChange={event => changeMode(event.currentTarget.value)}>
          <option value="cpu">Против компьютера</option>
          <option value="local">Все за одним экраном</option>
          <option value="custom">Смешанный</option>
        </select>
      </div>
      <div>
        <label htmlFor="count">Игроков</label>
        <select id="count" value={count} onChange={event => setCount(Number(event.currentTarget.value))}>
          {playerCounts.map(number => <option key={number}>{number}</option>)}
        </select>
      </div>
    </div>
    <label htmlFor="setupTheme">Тема игрового поля</label>
    <select id="setupTheme" value={theme} onChange={event => setTheme(event.currentTarget.value)}>
      {themes.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
    </select>
    <div id="names">
      {players.slice(0, count).map((player, index) => <div key={index} className="setup-player">
        <div className="setuprow">
          <PlayerToken index={player.token} size="big" />
          <div className="setup-name">
            <label htmlFor={'setupName' + index}>Игрок {index + 1}</label>
            <input id={'setupName' + index} maxLength={24} data-name={index} aria-label={'Имя игрока ' + (index + 1)}
              value={player.name} onChange={event => changeName(index, event.currentTarget.value)} />
          </div>
          <div className="setup-type">
            <label htmlFor={'setupType' + index}>Тип</label>
            <select id={'setupType' + index} data-type={index} value={player.bot ? 'bot' : 'human'}
              onChange={event => changeType(index, event.currentTarget.value === 'bot')}>
              <option value="human">Человек</option>
              <option value="bot">Компьютер</option>
            </select>
          </div>
        </div>
        <div className="token-picker" role="group" aria-label={'Фигурка игрока ' + (index + 1)}>
          {playerTokens.map(({ name }, token) => <button key={token} type="button"
            className={player.token === token ? 'pick selected' : 'pick'}
            data-player={index} data-figure={token} title={name} aria-label={name}
            aria-pressed={player.token === token} onClick={() => pickToken(index, token)}>
            <PlayerToken index={token} /><span>{name}</span>
          </button>)}
        </div>
      </div>)}
    </div>
    <p className="subtle">Нажмите на фигурку, чтобы выбрать её. Занятые фигурки меняются местами.</p>
    <div id="setupError" role="alert" aria-live="polite">{error}</div>
    {restarting && <p className="notice restart-note">Новая партия заменит текущую сохранённую игру. Чтобы продолжить старую партию, закройте это окно.</p>}
    <button type="button" id="startGame" className="wide" disabled={starting} onClick={start}>
      {starting ? 'Начинаем игру…' : 'Начать игру · €1 600 каждому'}
    </button>
  </>;
}
