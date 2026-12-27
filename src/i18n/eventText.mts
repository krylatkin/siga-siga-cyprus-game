import { eventTemplates, eventValues, reasonTemplates, type GameEvent } from '../engine/events.mts';

type Translate = (key: string, values: Record<string, string | number>) => string;

// Never parse historical prose. Only known codes can select a translation key.
// Use the original names stored with the action, not the current board theme.
export function eventText(
  text: string,
  event: GameEvent | undefined,
  translate: Translate,
  money: (n: number) => string,
) {
  if (!event || !Object.hasOwn(eventTemplates, event.code) || !event.params) return text;
  const values = eventValues(event, money);
  const template = eventTemplates[event.code];
  for (const [, key] of template.matchAll(/{{(\w+)}}/g)) {
    if (typeof values[key] !== 'string' && typeof values[key] !== 'number') return text;
  }
  if (event.code === 'rent' && (values.nextCode === 'bonus' || values.nextCode === 'end')) {
    values.next = translate('events:' + values.nextCode, {});
  }
  if (typeof values.reasonCode === 'string' && Object.hasOwn(reasonTemplates, values.reasonCode)) {
    values.reason = translate('events:reasons.' + values.reasonCode, { property: values.property });
  }
  return translate('events:' + event.code, values);
}
