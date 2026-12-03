const UNIT_MS: Record<string, number> = {
  ms: 1,
  s: 1000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
};

export function parseDurationToMs(value: string): number {
  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) return Number(trimmed) * 1000;

  const match = /^(\d+)(ms|s|m|h|d)$/.exec(trimmed);
  if (!match) throw new Error(`Invalid duration: "${value}"`);
  return Number(match[1]) * UNIT_MS[match[2]];
}
