import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { classicRules, ruleOptions, validRules, type MatchRules } from '../engine/rules.mts';
import { formatMoney } from '../i18n/format.mts';

const key = 'siga-match-presets';
function load(): MatchRules[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (Array.isArray(saved)) return saved.filter(validRules).slice(0, 3);
  } catch {}
  return [];
}

export function MatchSettings({ rules, change }: { rules: MatchRules; change: (rules: MatchRules) => void }) {
  const { t } = useTranslation('rules');
  const [sets, setSets] = useState(load);
  const [failed, setFailed] = useState(false);
  const same = (value: MatchRules) => (Object.keys(classicRules) as (keyof MatchRules)[]).every(k => rules[k] === value[k]);
  function save() {
    const next = [rules, ...sets.filter(item => !same(item))].slice(0, 3);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setSets(next);
      setFailed(false);
    } catch { setFailed(true); }
  }
  return <details className="match-options">
    <summary>{t('options')} · {rules.rounds ? t('limit', { rounds: rules.rounds }) : t('unlimited')}</summary>
    <div className="rule-fields">
      {(['cash', 'salary', 'rounds'] as const).map(field => <label key={field}>{t(field)}
        <select id={'rule-' + field} value={rules[field]} onChange={e => change({ ...rules, [field]: Number(e.target.value) })}>
          {ruleOptions[field].map(n => <option key={n} value={n}>{field === 'rounds' ? n || t('unlimited') : formatMoney(n)}</option>)}
        </select>
      </label>)}
      <label>{t('victory')}
        <select id="rule-scoring" disabled={!rules.rounds} value={rules.rounds ? rules.scoring : 'survival'}
          onChange={e => change({ ...rules, scoring: e.target.value as MatchRules['scoring'] })}>
          {!rules.rounds && <option value="survival">{t('survival')}</option>}
          <option value="capital">{t('capital')}</option><option value="cash">{t('balance')}</option>
        </select>
      </label>
      {(['auctions', 'extraRoll'] as const).map(field => <label key={field} className="rule-check">
        <input id={'rule-' + field} type="checkbox" checked={rules[field]} onChange={e => change({ ...rules, [field]: e.target.checked })} />
        {t(field)}
      </label>)}
    </div>
    {!!rules.rounds && <p className="subtle">{t('tie')}</p>}
    <div className="rule-presets">
      <button type="button" className="secondary" onClick={() => change(classicRules)}>Classic</button>
      {sets.map((item, index) => <button type="button" className="secondary" key={index}
        aria-pressed={same(item)} onClick={() => change(item)}>{t('preset')} {index + 1}</button>)}
      <button type="button" id="savePreset" disabled={sets.some(same)} onClick={save}>{t('saveSet')}</button>
    </div>
    <small>{failed ? t('saveError') : t('recent')}</small>
  </details>;
}
