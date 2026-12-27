import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { version } from '../../package.json' with { type: 'json' };
import { DialogHeader } from './DialogHeader.tsx';
import { LanguagePreference } from './LanguagePreference.tsx';

type Setting = 'graphics' | 'animation' | 'speed' | 'sound';
type Mode = 'manual' | 'simple' | 'full';
export type ControlsProps = {
  choices: Record<Setting, readonly string[]>;
  initial: Record<Setting, string>;
  humans: { id: number; name: string }[];
  player?: number;
  mode: Mode;
  onPreference: (key: Setting, value: string) => void;
  onApply: (mode: Mode, player?: number) => void;
};

export function ControlsDialog(props: ControlsProps & { onClose: () => void }) {
  const { t } = useTranslation('game', { keyPrefix: 'controls' });
  const [mode, setMode] = useState(props.mode);
  const [player, setPlayer] = useState(props.player);
  return <>
    <DialogHeader eyebrow={'v' + version} title={t('title')} onClose={props.onClose} />
    <div className="play-settings">
      <div><LanguagePreference /></div>
      {(['graphics', 'animation', 'speed', 'sound'] as const).map(key =>
        <label key={key}>{t(key)}
          <select id={'pref-' + key} defaultValue={props.initial[key]}
            onChange={event => props.onPreference(key, event.currentTarget.value)}>
            {props.choices[key].map(value => <option key={value} value={value}>{key === 'graphics' ? (value === '2d' ? '2D' : 'Classic') : t(value)}</option>)}
          </select>
        </label>)}
      {props.humans.length > 0 && <div className="auto-options">
        <label>{t('auto')}
          <select id="pref-auto" value={mode} onChange={event => setMode(event.currentTarget.value as Mode)}>
            {['manual', 'simple', 'full'].map(value => <option key={value} value={value}>{t(value)}</option>)}
          </select>
        </label>
        <label id="autoPlayer" hidden={mode === 'manual'}>{t('player')}
          <select id="pref-player" value={player} onChange={event => setPlayer(Number(event.currentTarget.value))}>
            {props.humans.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <p id="autoHelp" aria-live="polite">{t(mode + 'Help')}</p>
      </div>}
      <p className="muted">{t('help')}</p>
      <button id="applyControls" className="wide" onClick={() => props.onApply(mode, player)}>{t('done')}</button>
    </div>
  </>;
}
