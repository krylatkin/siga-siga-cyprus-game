export const playerTokens = [
  { name: 'Кот', color: '#288a91' },
  { name: 'Ослик', color: '#b55330' },
  { name: 'Халлуми', color: '#a77a17' },
  { name: 'Фреддо', color: '#3974aa' },
  { name: 'Фламинго', color: '#d35779' },
  { name: 'Оливка', color: '#657d33' },
] as const;

export function tokenAppearance(index: number) {
  const token = playerTokens[index];
  return {
    title: token?.name,
    style: {
      backgroundPosition: `${(index % 3) * 50}% ${index >= 3 ? 100 : 0}%`,
      borderColor: token?.color,
    },
  };
}

export function PlayerToken({ index, size }: Readonly<{ index: number; size?: 'big' }>) {
  return <span className={size ? `token ${size}` : 'token'} data-token={index} {...tokenAppearance(index)} />;
}
