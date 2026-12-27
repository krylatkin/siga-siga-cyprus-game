import enCommon from './locales/en/common.json' with { type: 'json' };
import enGame from './locales/en/game.json' with { type: 'json' };
import enDialogs from './locales/en/dialogs.json' with { type: 'json' };
import enDeveloper from './locales/en/developer.json' with { type: 'json' };
import enRules from './locales/en/rules.json' with { type: 'json' };
import enBoard from './locales/en/board.json' with { type: 'json' };
import enCards from './locales/en/cards.json' with { type: 'json' };
import enThemes from './locales/en/themes.json' with { type: 'json' };
import enEvents from './locales/en/events.json' with { type: 'json' };
import elCommon from './locales/el/common.json' with { type: 'json' };
import elGame from './locales/el/game.json' with { type: 'json' };
import elDialogs from './locales/el/dialogs.json' with { type: 'json' };
import elDeveloper from './locales/el/developer.json' with { type: 'json' };
import elRules from './locales/el/rules.json' with { type: 'json' };
import elBoard from './locales/el/board.json' with { type: 'json' };
import elCards from './locales/el/cards.json' with { type: 'json' };
import elThemes from './locales/el/themes.json' with { type: 'json' };
import elEvents from './locales/el/events.json' with { type: 'json' };
import common from './locales/ru/common.json' with { type: 'json' };
import game from './locales/ru/game.json' with { type: 'json' };
import dialogs from './locales/ru/dialogs.json' with { type: 'json' };
import developer from './locales/ru/developer.json' with { type: 'json' };
import themes from './locales/ru/themes.json' with { type: 'json' };
import rules from './locales/ru/rules.json' with { type: 'json' };
import { classicContent, tradeErrors } from '../engine/content.mts';
import { eventTemplates, reasonTemplates } from '../engine/events.mts';

export const resources = {
  ru: {
    common: { ...common, tagline: classicContent.theme.title },
    game,
    dialogs: { ...dialogs, trade: { ...dialogs.trade, ...tradeErrors } },
    developer: { ...developer, debugNames: classicContent.debugNames },
    rules,
    board: { cells: classicContent.board, groups: classicContent.groups },
    cards: {
      chance: classicContent.chance,
      daily: classicContent.daily,
      newAddress: classicContent.newAddress,
      goTo: classicContent.goTo,
    },
    themes: { classic: classicContent.theme, ...themes },
    events: { ...eventTemplates, reasons: reasonTemplates },
  },
  en: {
    common: enCommon,
    game: enGame,
    dialogs: enDialogs,
    developer: enDeveloper,
    rules: enRules,
    board: enBoard,
    cards: enCards,
    themes: enThemes,
    events: enEvents,
  },
  el: {
    common: elCommon,
    game: elGame,
    dialogs: elDialogs,
    developer: elDeveloper,
    rules: elRules,
    board: elBoard,
    cards: elCards,
    themes: elThemes,
    events: elEvents,
  },
};

type CardOverrides = Record<string, { title: string; description?: string }>;

function cardOverrides(cards: CardOverrides = {}) {
  return Object.fromEntries(Object.entries(cards).map(([index, { title, description }]) => [index, [title, description]]));
}

// The engine keeps canonical Russian fallback text in v1 snapshots.
export const russianThemes = {
  classic: classicContent.theme,
  ...Object.fromEntries(Object.entries(themes).map(([id, theme]) => {
    const { names, chance, daily, ...text } = theme as {
      label: string;
      title: string;
      names: Record<string, string>;
      chance: CardOverrides;
      daily: CardOverrides;
    };
    return [id, { ...text, names: Object.values(names), chance: cardOverrides(chance), daily: cardOverrides(daily) }];
  })),
} as Record<keyof typeof resources.ru.themes, { label: string; title: string; names?: string[] }>;
