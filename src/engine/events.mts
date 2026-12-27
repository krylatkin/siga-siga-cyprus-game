// Plain templates double as the readable v1 fallback for headless clients.
// No i18next, browser APIs or language preferences in the game engine.
export const eventTemplates = {
  welcome: 'Добро пожаловать на Кипр! Каждый игрок получил {{amount}}.',
  income: '{{player}} получает {{amount}} · {{reason}}',
  expense: '{{player}} платит {{amount}} · {{reason}}',
  transfer: '{{player}} платит {{amount}} · {{reason}} → {{recipient}}',
  turn: 'Ход {{player}}',
  botTurn: 'Ход {{player}} · компьютер',
  office: '{{player}} отправлен в миграционный офис. Сига-сига!',
  moved: '{{player}} → {{property}}',
  cardDrawn: '{{player}} тянет карту: {{title}}',
  rolled: '{{player}} бросает {{first}} + {{second}}',
  doublesRelease: 'Документы готовы — выпал дубль!',
  purchased: '{{player}} покупает {{property}} за {{amount}}',
  bid: '{{player}} предлагает {{amount}}',
  passed: '{{player}} пасует',
  sold: '{{player}} выигрывает аукцион: {{property}} за {{amount}}',
  unsold: 'Объект остался у банка.',
  bankrupt: '{{player}} объявляет банкротство.',
  villa: '{{player}} строит виллу · {{property}}',
  resort: '{{player}} строит резорт · {{property}}',
  exchange: '{{player}} и {{partner}} обмениваются участками: {{property}} ↔ {{otherProperty}}',
  releaseCard: '{{player}} использует карточку освобождения',
  trade: '{{player}} и {{partner}} заключают сделку.',
  debugBalance: 'ТЕСТ · баланс {{player}}: {{amount}}',
  debugMove: 'ТЕСТ · {{player}} → {{property}}',
  debugScenario: 'ТЕСТ · сценарий {{scenario}}',
  start: 'Бросьте кубики и начните путешествие.',
  buy: '{{property}} свободен. Купить за {{amount}} или провести аукцион?',
  themedBuy: '{{property}} · Купить за {{amount}} или провести аукцион?',
  auction: 'Аукцион: {{property}}',
  card: '{{description}}',
  won: '{{player}} — король недвижимости Кипра!',
  waiting: 'Ожидание документов. Выберите способ выхода.',
  roll: 'Ваш ход! Бросьте кубики.',
  bonus: 'Дубль! Бросьте ещё раз.',
  end: 'Можно управлять собственностью или передать ход.',
  debt: '{{player}} не хватает {{missing}} для платежа {{amount}}.',
  released: 'Документы готовы. Бросьте кубики.',
  rent: 'Аренда {{amount}} оплачена. {{next}}',
  attempt: 'Документы ещё не готовы. Попытка {{attempt}} из 3.',
  ready: 'Документы готовы.',
  debug: 'Тест: выберите действие.',
  debugManage: 'Тест: откройте управление собственностью.',
  debugWaiting: 'Тест: ожидание документов.',
} as const;

export type GameEvent = Readonly<{
  code: keyof typeof eventTemplates;
  params: Readonly<Record<string, string | number>>;
  themeId: string;
}>;

export function eventValues(event: GameEvent, money: (n: number) => string) {
  const values = { ...event.params };
  for (const key of ['amount', 'missing']) {
    if (typeof values[key] === 'number') values[key] = money(values[key]);
  }
  return values;
}

export function fallbackText(event: GameEvent, money: (n: number) => string) {
  const values = eventValues(event, money);
  return eventTemplates[event.code].replace(/{{(\w+)}}/g, (_, key) => String(values[key]));
}

// These Classic cards use a different icon and sound from a generic draw.
// Keep the original categories independent of the language and player name.
export function cardLogKind(deck: string, index: number, theme: string) {
  if (deck === 'chance' && index === 1) return 'expense';
  if ((deck === 'chance' && index === 8) || (deck === 'daily' && index === 11)) return 'income';
  if (deck === 'daily' && index === 13 && (theme === 'classic' || theme === 'coffee')) return 'property';
  return 'event';
}

export const reasonTemplates = {
  start: 'прошёл Старт',
  rent: 'аренда {{property}}',
  tax: '{{property}}',
  release: 'оформление документов',
  sell: 'продажа постройки · {{property}}',
  liquidate: 'продажа построек · {{property}}',
  redeem: 'выкуп · {{property}}',
  mortgage: 'залог · {{property}}',
} as const;

export function fallbackReason(code: keyof typeof reasonTemplates, property?: string) {
  return reasonTemplates[code].replace('{{property}}', () => property ?? '');
}

export type LogEntry = string | Readonly<{ text: string; kind: string; event?: GameEvent }>;
export type MotionEvent = Readonly<{
  type: 'motion';
  player: number;
  from: number;
  to: number;
  distance: number | null;
}>;
export type EngineEffect = MotionEvent | Readonly<{ type: 'sound'; kind: string }>;

export function describeEvent(themeId: string, code: GameEvent['code'], params: GameEvent['params'] = {}): GameEvent {
  return { code, params, themeId };
}
