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
