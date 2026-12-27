import { eventTemplates, reasonTemplates, type GameEvent } from '../engine/events.mts';

type Value = string | number;
type Values = Readonly<Record<string, Value>>;
type Translate = (key: string, values: Values) => string;
type EventContent = {
  cellName: (index: number, theme: string, original: string) => string;
  cardText: (deck: unknown, index: unknown, theme: string, field: 'title' | 'description', original: string) => string;
};

export function reasonText(
  original: string, details: Values | undefined, theme: string, translate: Translate, content?: EventContent,
) {
  if (!details) return original;
  const { reasonCode, property, propertyId, deck, idx, cardTheme } = details;
  if (reasonCode === 'card' && content && typeof cardTheme === 'string') {
    return content.cardText(deck, idx, cardTheme, 'title', original);
  }
  if (typeof reasonCode !== 'string' || !Object.hasOwn(reasonTemplates, reasonCode)) return original;
  const template = reasonTemplates[reasonCode as keyof typeof reasonTemplates];
  if (!template.includes('{{property}}')) return translate('events:reasons.' + reasonCode, {});
  if (typeof property !== 'string') return original;
  return translate('events:reasons.' + reasonCode, {
    property: content && typeof propertyId === 'number' ? content.cellName(propertyId, theme, property) : property,
  });
}

// Never parse historical prose. Only known codes can select a translation key.
export function eventText(
  text: string, event: GameEvent | undefined, translate: Translate,
  money: (n: number) => string, content?: EventContent,
) {
  if (!event || !Object.hasOwn(eventTemplates, event.code) || !event.params) return text;
  const { code, params, themeId } = event;
  const values: Record<string, Value> = Object.create(null);
  for (const [, key] of eventTemplates[code].matchAll(/{{(\w+)}}/g)) {
    if (!Object.hasOwn(params, key)) return text;
    const value = params[key];
    if (typeof value !== 'string' && typeof value !== 'number') return text;
    values[key] = typeof value === 'number' && (key === 'amount' || key === 'missing') ? money(value) : value;
  }
  if (code === 'rent' && (params.nextCode === 'bonus' || params.nextCode === 'end')) {
    values.next = translate('events:' + params.nextCode, {});
  }
  if (typeof values.reason === 'string') {
    values.reason = reasonText(values.reason, params, themeId, translate, content);
  }
  if (content && typeof themeId === 'string') {
    if (typeof values.property === 'string' && typeof params.propertyId === 'number') {
      values.property = content.cellName(params.propertyId, themeId, values.property);
    }
    if (typeof values.otherProperty === 'string' && typeof params.otherPropertyId === 'number') {
      values.otherProperty = content.cellName(params.otherPropertyId, themeId, values.otherProperty);
    }
    if (code === 'cardDrawn' || code === 'card') {
      const field = code === 'cardDrawn' ? 'title' : 'description';
      values[field] = content.cardText(params.deck, params.idx, themeId, field, String(values[field]));
    }
  }
  if (code === 'debugScenario' && typeof values.scenario === 'string' &&
    ['buy', 'auction', 'rent', 'debt', 'build', 'jail', 'card', 'fresh'].includes(values.scenario)) {
    values.scenario = translate('developer:' + values.scenario, {});
  }
  return translate('events:' + code, values);
}
