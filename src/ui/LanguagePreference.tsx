import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { languageOptions, localization } from '../i18n/index.mts';

export function LanguagePreference() {
  const { t } = useTranslation('common');
  const [preference, setPreference] = useState(localization.preference);

  return <>
    <label htmlFor="languageSelect">{t('language')}</label>
    <select id="languageSelect" value={preference} onChange={event => {
      localization.setLanguagePreference(event.currentTarget.value);
      setPreference(localization.preference());
    }}>
      <option value="auto">{t('automatic')}</option>
      {languageOptions.map(({ id, name }) => <option key={id} lang={id} value={id}>{name}</option>)}
    </select>
  </>;
}
