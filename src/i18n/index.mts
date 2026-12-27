import { createInstance, type Resource } from 'i18next';
import { resources } from './resources.mts';

export const languageKey = 'siga-language';
export const languageOptions = [
  { id: 'ru', name: 'Русский' },
  { id: 'en', name: 'English' },
  { id: 'el', name: 'Ελληνικά' },
] as const;
const fallbackLanguage = 'ru';

type Values = Readonly<Record<string, string | number>>;
type PreferenceStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function resolveLanguage(
  manual: string | null,
  browserLanguages: readonly string[],
  available: readonly string[],
) {
  if (manual && available.includes(manual)) return manual;
  for (const tag of browserLanguages) {
    const language = tag.split('-')[0].toLowerCase();
    if (available.includes(language)) return language;
  }
  return fallbackLanguage;
}

export function createLocalization({
  dictionaries = resources as Resource,
  getStorage = () => globalThis.localStorage,
  getBrowserLanguages = () => globalThis.navigator?.languages ?? [],
}: {
  dictionaries?: Resource;
  getStorage?: () => PreferenceStore;
  getBrowserLanguages?: () => readonly string[];
} = {}) {
  const available = Object.keys(dictionaries);
  let preference: string | null = null;
  try {
    const saved = getStorage().getItem(languageKey);
    if (saved && available.includes(saved)) preference = saved;
  } catch {}

  const i18n = createInstance();
  const detect = () => resolveLanguage(preference, getBrowserLanguages(), available);
  void i18n.init({
    resources: dictionaries,
    lng: detect(),
    fallbackLng: fallbackLanguage,
    supportedLngs: available,
    defaultNS: 'common',
    ns: Object.keys(dictionaries[fallbackLanguage]),
    initAsync: false,
    interpolation: { escapeValue: false, skipOnVariables: true },
    react: { useSuspense: false },
  });

  function refreshLanguage() {
    const language = detect();
    if (language !== i18n.language) void i18n.changeLanguage(language);
  }

  function setLanguagePreference(value: string) {
    if (value !== 'auto' && !available.includes(value)) return;
    preference = value === 'auto' ? null : value;
    try {
      const storage = getStorage();
      if (preference) storage.setItem(languageKey, preference);
      else storage.removeItem(languageKey);
    } catch {}
    refreshLanguage();
  }

  function translate(key: string, values: Values = {}, count?: number) {
    // The replace object carries data only. Disable nesting even if a name includes $t(...).
    return i18n.t(key, { replace: values, count, nest: false });
  }

  return { i18n, translate, refreshLanguage, setLanguagePreference, preference: () => preference ?? 'auto' };
}

export const localization = createLocalization();
export const { i18n, translate } = localization;
