import { i18n, translate } from './index.mts';
import { resources } from './resources.mts';

type Deck = 'chance' | 'daily';
type CardField = 'title' | 'description';
type CardRules = Readonly<{
  cards: Record<Deck, readonly (readonly unknown[])[]>;
  board: readonly { type: string }[];
}>;

export function themeText(theme: string, field: 'label' | 'title') {
  return translate('themes:' + theme + '.' + field);
}

export function cellName(index: number, theme: string, original?: string) {
  if (original !== undefined && (i18n.language === 'ru' || !Object.hasOwn(resources.ru.themes, theme))) return original;
  const themed = 'themes:' + theme + '.names.' + index;
  const classic = 'board:cells.' + index;
  if (i18n.exists(themed)) return translate(themed);
  return i18n.exists(classic) ? translate(classic) : original ?? '';
}

function isDeck(deck: unknown): deck is Deck {
  return deck === 'chance' || deck === 'daily';
}

export function cardText(
  game: CardRules, deck: unknown, index: unknown, theme: string, field: CardField, original: string,
) {
  if (!isDeck(deck) || typeof index !== 'number' || !Number.isInteger(index)) return original;
  if (!Object.hasOwn(resources.ru.themes, theme)) return original;
  const rule = game.cards[deck][index];
  if (!rule) return original;
  const override = 'themes:' + theme + '.' + deck + '.' + index + '.' + field;
  if (i18n.exists(override)) return translate(override);
  const target = rule[3];
  if (theme !== 'classic' && rule[2] === 'goto' && typeof target === 'number' && game.board[target]?.type === 'property') {
    return field === 'title' ? translate('cards:newAddress') : translate('cards:goTo', { property: cellName(target, theme) });
  }
  return translate('cards:' + deck + '.' + index + '.' + field);
}
