type RandomSource = () => number;

export function createRandomActions(random: RandomSource) {
  function shuffle<T>(values: readonly T[]): T[] {
    const shuffled = [...values];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  function diceRoll(): number {
    return 1 + Math.floor(random() * 6);
  }

  return { shuffle, diceRoll };
}
