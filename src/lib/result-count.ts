export const RESULT_COUNTS = [1, 2, 3, 4, 5] as const;

export type ResultCount = (typeof RESULT_COUNTS)[number];

export function normalizeResultCount(value: unknown): ResultCount {
  return RESULT_COUNTS.find((count) => count === value) ?? 5;
}
