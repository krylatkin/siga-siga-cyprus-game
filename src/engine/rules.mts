export type MatchRules = Readonly<{
  cash: number;
  salary: number;
  rounds: number;
  scoring: 'capital' | 'cash';
  auctions: boolean;
  extraRoll: boolean;
}>;

export const classicRules: MatchRules = {
  cash: 1600, salary: 200, rounds: 0, scoring: 'capital', auctions: true, extraRoll: true,
};

export const ruleOptions = {
  cash: [800, 1000, 1200, 1600, 2000, 2500, 3000],
  salary: [0, 100, 150, 200, 250, 300, 400],
  rounds: [0, 5, 10, 15, 20, 30, 50, 100],
};

export function validRules(value: unknown): value is MatchRules {
  if (!value || typeof value !== 'object') return false;
  const r = value as MatchRules;
  return ruleOptions.cash.includes(r.cash) && ruleOptions.salary.includes(r.salary)
    && ruleOptions.rounds.includes(r.rounds) && (r.scoring === 'capital' || r.scoring === 'cash')
    && typeof r.auctions === 'boolean' && typeof r.extraRoll === 'boolean';
}
