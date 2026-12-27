import type { ReactNode } from 'react';

type LogEntry = string | Readonly<{ text: string; kind: string }>;

export type EventLogProps = Readonly<{
  entries: readonly LogEntry[] | null;
  classifyLegacyEntry: (text: string) => string;
}>;

const logLabels = {
  income: ['+', 'Доход'],
  expense: ['−', 'Расход'],
  property: ['⌂', 'Собственность'],
  build: ['▧', 'Строительство'],
  auction: ['€', 'Аукцион / сделка'],
  event: ['✦', 'Событие'],
  move: ['🎲', 'Движение'],
  turn: ['↻', 'Ход'],
};

function isLogKind(kind: string): kind is keyof typeof logLabels {
  return Object.hasOwn(logLabels, kind);
}

function highlightAmounts(text: string): ReactNode {
  const parts: ReactNode[] = [];
  let end = 0;
  for (const match of text.matchAll(/€[\d\s]+/g)) {
    const amount = match[0].trimEnd();
    parts.push(text.slice(end, match.index), <strong key={match.index}>{amount}</strong>);
    end = match.index + amount.length;
  }
  parts.push(text.slice(end));
  return parts;
}

export function EventLog({ entries, classifyLegacyEntry }: EventLogProps) {
  if (entries === null) return <p className="muted">Партия ещё не началась.</p>;

  // Keep existing live-region nodes when distinct events arrive.
  const occurrences = new Map<string, number>();
  return entries.slice(0, 30).map(entry => {
    const text = typeof entry === 'string' ? entry : entry.text;
    const category = typeof entry === 'string' ? classifyLegacyEntry(entry) : entry.kind;
    const kind = isLogKind(category) ? category : 'move';
    const [symbol, label] = logLabels[kind];
    const identity = `${kind}:${text}`;
    const occurrence = (occurrences.get(identity) ?? 0) + 1;
    occurrences.set(identity, occurrence);

    return (
      <div className={`logitem log-${kind}`} key={`${identity}:${occurrence}`}>
        <span className="log-symbol" aria-label={label} title={label}>{symbol}</span>
        <span className="log-copy">{highlightAmounts(text)}</span>
      </div>
    );
  });
}
