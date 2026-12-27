/* Classic graphics metadata. Names and card text come from the Russian resources. */
const SIGA_THEMES = Object.freeze({
  classic: russianThemes.classic,
  food: { ...russianThemes.food, icon: '🍽️', atlas: '0% 0%', tint: '#944b30' },
  night: { ...russianThemes.night, icon: '🍸', atlas: '100% 0%', tint: '#514379' },
  coffee: { ...russianThemes.coffee, icon: '☕', atlas: '0% 100%', tint: '#79533b' },
  fast: { ...russianThemes.fast, icon: '🍔', atlas: '100% 100%', tint: '#bd6427' },
});
