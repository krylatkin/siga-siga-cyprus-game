import { i18n } from './index.mts';

const euros = new Map<string, Intl.NumberFormat>();

export function formatMoney(amount: number, language = i18n.language): string {
  let formatter = euros.get(language);
  if (!formatter) {
    formatter = new Intl.NumberFormat(language, {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 3,
    });
    euros.set(language, formatter);
  }
  if (language === 'ru') {
    // The Classic field puts € before the amount and uses Russian digit grouping.
    const parts = formatter.formatToParts(amount);
    const number = parts.filter(part => part.type !== 'currency' && part.type !== 'literal').map(part => part.value).join('');
    return parts.find(part => part.type === 'currency')!.value + number;
  }
  return formatter.format(amount);
}
