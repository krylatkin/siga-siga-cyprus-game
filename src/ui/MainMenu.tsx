import { useTranslation } from 'react-i18next';
import { version } from '../../package.json' with { type: 'json' };
import { LanguagePreference } from './LanguagePreference.tsx';
import { PlayerToken } from './PlayerToken.tsx';

export type MenuProps = {
  game: { round: number; turn: number; name: string; token: number } | null;
  onNew: () => void;
  onSettings: () => void;
  onRules: () => void;
};

export function MainMenu({ game, onNew, onSettings, onRules, onClose }: MenuProps & { onClose: () => void }) {
  const { t } = useTranslation(['common', 'game']);
  return <div className="menu-page">
    <div className="menu-art">
      <h2 id="dialogTitle">{t('brand')}</h2>
      <p>{t('tagline')}</p>
    </div>
    <div className="menu-options">
      <div className="menu-top"><span className="eyebrow">{t('menu')}</span><small>v{version}</small></div>
      {game && <button id="resumeGame" className="menu-resume" onClick={onClose}>
        <PlayerToken index={game.token} size="big" />
        <span><strong>{t('resume')}</strong><small>{game.name} · {t('game:round', { round: game.round, turn: game.turn })}</small></span>
        <span aria-hidden="true">→</span>
      </button>}
      <button id="menuNew" className={game ? 'ghost' : ''} onClick={onNew}>
        <span aria-hidden="true">＋</span> {t('newGame')}
      </button>
      <button id="menuSettings" className="ghost" onClick={onSettings}>{t('game:controls.open')}</button>
      <button id="menuRules" className="ghost" onClick={onRules}>
        <span aria-hidden="true">ⓘ</span> {t('rules')}
      </button>
      <div className="menu-language"><LanguagePreference /></div>
    </div>
  </div>;
}
