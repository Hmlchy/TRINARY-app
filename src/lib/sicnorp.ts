/**
 * The sicnorp engine. Picks a random outcome from a table and never returns the
 * same outcome twice in a row for a given table. What sicnorp does is never explained.
 */
const lastPick = new Map<string, number>();

export function pickOutcome<T>(table: string, outcomes: readonly T[]): T {
  const n = outcomes.length;
  if (n === 0) throw new Error(`Empty outcome table: ${table}`);
  const last = lastPick.get(table);
  let i = Math.floor(Math.random() * n);
  if (n > 1 && i === last) i = (i + 1 + Math.floor(Math.random() * (n - 1))) % n;
  lastPick.set(table, i);
  return outcomes[i];
}

/** For tests and debugging. */
export const resetOutcomeMemory = () => lastPick.clear();
