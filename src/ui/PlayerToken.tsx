import { useTranslation } from 'react-i18next';
import { translate } from '../i18n/index.mts';

export const playerTokens = [
  { key: 'cat', color: '#288a91' },
  { key: 'donkey', color: '#b55330' },
  { key: 'halloumi', color: '#a77a17' },
  { key: 'freddo', color: '#3974aa' },
  { key: 'flamingo', color: '#d35779' },
  { key: 'olive', color: '#657d33' },
] as const;

export function tokenAppearance(index: number, t = translate) {
  const token = playerTokens[index];
  return {
    title: token && t('common:tokens.' + token.key),
    style: {
      backgroundPosition: `${(index % 3) * 50}% ${index >= 3 ? 100 : 0}%`,
      borderColor: token?.color,
    },
  };
}

export function PlayerToken({ index, size }: Readonly<{ index: number; size?: 'big' }>) {
  const { t } = useTranslation('common');
  return <span className={size ? `token ${size}` : 'token'} data-token={index} {...tokenAppearance(index, key => t(key))} />;
}
