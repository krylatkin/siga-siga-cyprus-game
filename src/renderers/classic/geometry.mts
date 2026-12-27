const corner = 15.4;
const edge = 100 - corner;
const step = (100 - 2 * corner) / 9;
export const classicCellCount = 40;

export function tileRect(index: number): readonly [left: number, top: number, width: number, height: number] {
  if (index === 0) return [0, edge, corner, corner];
  if (index === 10) return [edge, edge, corner, corner];
  if (index === 20) return [edge, 0, corner, corner];
  if (index === 30) return [0, 0, corner, corner];

  const side = Math.floor(index / 10);
  const offset = index % 10 - 1;
  if (side === 0) return [corner + offset * step, edge, step, corner];
  if (side === 1) return [edge, edge - (offset + 1) * step, corner, step];
  if (side === 2) return [edge - (offset + 1) * step, 0, step, corner];
  return [0, corner + offset * step, corner, step];
}

export function tileCenter(index: number): readonly [x: number, y: number] {
  const [left, top, width, height] = tileRect(index);
  return [left + width / 2, top + height / 2];
}
