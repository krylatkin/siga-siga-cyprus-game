export type ClassicToken = Readonly<{
  index: number;
  title?: string;
  borderColor?: string;
  backgroundPosition: string;
}>;

export function createClassicToken(document: Document, token: ClassicToken, size: 'tiny' | 'big') {
  const marker = document.createElement('span');
  marker.className = `token ${size}`;
  marker.dataset.token = String(token.index);
  marker.style.backgroundPosition = token.backgroundPosition;
  if (token.borderColor) marker.style.borderColor = token.borderColor;
  if (token.title) marker.title = token.title;
  return marker;
}
