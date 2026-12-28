import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { version } from '../../package.json' with { type: 'json' };
import { DialogHeader } from './DialogHeader.tsx';
import { LanguagePreference } from './LanguagePreference.tsx';

type Setting = 'quality' | 'ambience' | 'weather' | 'daylight' | 'diceColor' | 'graphics' | 'animation' | 'speed' | 'sound';
type Mode = 'manual' | 'simple' | 'full';
type Preferences = Record<Setting, string> & { volume: number; ambienceVolume: number; follow: boolean; ambient: boolean; effects: boolean; cinematic: boolean };
const sections = ['gameTab', 'graphics', 'soundTab', 'motionTab'] as const;
export type ControlsProps = {
  choices: Record<Setting, readonly string[]>;
  initial: Preferences;
  humans: { id: number; name: string }[];
  player?: number;
  mode: Mode;
  onPreference: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
  onPreview: () => void;
  onApply: (mode: Mode, player?: number) => void;
};

export function ControlsDialog(props: ControlsProps & { onClose: () => void }) {
  const { t } = useTranslation('game', { keyPrefix: 'controls' });
  const [section, setSection] = useState<typeof sections[number]>('gameTab');
  const [mode, setMode] = useState(props.mode);
  const [player, setPlayer] = useState(props.player);
  const [volume, setVolume] = useState(props.initial.volume);
  const [islandVolume, setIslandVolume] = useState(props.initial.ambienceVolume);
  const [muted, setMuted] = useState(props.initial.sound === 'mute');

  function select(key: Setting) {
    return <label>{t(key)}
      <select id={'pref-' + key} defaultValue={props.initial[key]} onChange={event => {
        if (key === 'sound') setMuted(event.target.value === 'mute');
        props.onPreference(key, event.target.value);
      }}>
        {props.choices[key].map(value => <option key={value} value={value}>
          {key === 'graphics' ? (value === 'classic' ? 'Classic' : value.toUpperCase()) : t(value)}
        </option>)}
      </select>
    </label>;
  }
  function toggle(key: 'follow' | 'ambient' | 'effects' | 'cinematic') {
    return <label className="pref-switch">{t(key)}
      <input type="checkbox" id={'pref-' + key} defaultChecked={props.initial[key]}
        onChange={event => props.onPreference(key, event.target.checked)} />
    </label>;
  }
  return <>
    <DialogHeader eyebrow={'v' + version} title={t('settings')} onClose={props.onClose} />
    <div className="pref-tabs" role="group" aria-label={t('settings')}>
      {sections.map(item => <button key={item} type="button" aria-pressed={section === item}
        aria-controls={'group-' + item} onClick={() => setSection(item)}>{t(item)}</button>)}
    </div>
    <div className="play-settings">
      <section id="group-gameTab" hidden={section !== 'gameTab'}>
        <div className="menu-language"><LanguagePreference /></div>
        {select('speed')}
        {props.humans.length > 0 ? <div className="auto-options">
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
        </div> : <p>{t('autoLater')}</p>}
        <p className="muted">{t('help')}</p>
      </section>
      <section id="group-graphics" hidden={section !== 'graphics'}>
        {select('graphics')}
        {select('quality')}
        {select('daylight')}
        {select('weather')}
        {select('diceColor')}
        {toggle('follow')}
      </section>
      <section id="group-soundTab" hidden={section !== 'soundTab'}>
        {select('sound')}
        <label className="volume-label">{t('volume')} <output>{volume}%</output>
          <input id="pref-volume" type="range" min="0" max="100" step="5" value={volume} disabled={muted}
            onChange={event => {
              const next = Number(event.target.value);
              setVolume(next);
              props.onPreference('volume', next);
            }} />
        </label>
        <button id="previewSound" type="button" className="ghost" disabled={muted || !volume}
          onClick={props.onPreview}>▷ {t('preview')}</button>
        {select('ambience')}
        <label className="volume-label">{t('ambienceVolume')} <output>{islandVolume}%</output>
          <input id="pref-ambienceVolume" type="range" min="0" max="100" step="5" value={islandVolume} disabled={muted}
            onChange={event => {
              const next = Number(event.currentTarget.value);
              setIslandVolume(next);
              props.onPreference('ambienceVolume', next);
            }} />
        </label>
      </section>
      <section id="group-motionTab" hidden={section !== 'motionTab'}>
        {select('animation')}
        {toggle('ambient')}
        {toggle('effects')}
        {toggle('cinematic')}
      </section>
      <button id="applyControls" className="wide" onClick={() => props.onApply(mode, player)}>{t('done')}</button>
    </div>
  </>;
}
