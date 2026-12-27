import assert from 'node:assert/strict';
import { createLocalization, languageKey, resolveLanguage, translate } from '../src/i18n/index.mts';
import { formatMoney } from '../src/i18n/format.mts';
import { eventText, reasonText } from '../src/i18n/eventText.mts';
import { resources } from '../src/i18n/resources.mts';

assert.equal(resolveLanguage('ru', ['en-GB'], ['ru', 'en']), 'ru');
assert.equal(resolveLanguage('el', ['el-CY', 'en-GB', 'ru'], ['ru', 'en']), 'en');
assert.equal(resolveLanguage(null, ['ru-RU', 'en-US'], ['ru', 'en']), 'ru');
assert.equal(resolveLanguage(null, ['el-GR'], ['ru']), 'ru');

const store = new Map([[languageKey, 'ru']]);
const locale = createLocalization({
  dictionaries: { ...resources, en: { common: { rules: 'Rules' } } },
  getStorage: () => ({
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
    removeItem: key => store.delete(key),
  }),
  getBrowserLanguages: () => ['el-CY', 'en-GB'],
});
assert.equal(locale.i18n.language, 'ru');
assert.equal(locale.translate('common:rules'), 'Правила');
locale.setLanguagePreference('auto');
assert.equal(store.has(languageKey), false);
assert.equal(locale.i18n.language, 'en');
assert.equal(locale.translate('common:rules'), 'Rules');
assert.equal(locale.translate('common:newGame'), 'Новая игра');
locale.setLanguagePreference('ru');
assert.equal(store.get(languageKey), 'ru');
assert.equal(locale.i18n.language, 'ru');

const blocked = createLocalization({ getStorage: () => { throw new Error('Storage blocked'); } });
assert.equal(blocked.i18n.language, 'ru');
blocked.setLanguagePreference('ru');
assert.equal(blocked.preference(), 'ru');
blocked.setLanguagePreference('auto');
assert.equal(blocked.preference(), 'auto');

assert.equal(formatMoney(1600, 'ru'), '€1\u00a0600');
assert.equal(formatMoney(-1600.5, 'ru'), '€-1\u00a0600,5');
assert.equal(formatMoney(1600, 'en'), '€1,600');
for (const [count, expected] of [[1, '1 игрок'], [2, '2 игрока'], [5, '5 игроков'], [11, '11 игроков'], [21, '21 игрок']]) {
  assert.equal(translate('game:players', { count }, count), expected);
}
const name = '$t(common:language) {{amount}} <b>&</b>';
assert.equal(eventText('Резерв', {
  code: 'purchased',
  params: {
    player: name, property: 'Лефкара', amount: 1600,
    lng: 'en', ns: 'common', replace: 'ignored', returnDetails: true, postProcess: 'ignored',
  },
  themeId: 'classic',
}, translate, formatMoney), name + ' покупает Лефкара за €1\u00a0600');
assert.equal(reasonText('Изначальное основание', { reasonCode: 'rent' }, 'classic', translate), 'Изначальное основание');
console.log('PASS: locale priority, synchronous fallback, unavailable storage, EUR, Russian plurals and literal interpolation.');
