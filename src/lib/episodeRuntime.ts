// Typical episode length for the title and preview pages.

/** Median runtime in minutes, so a double-length finale doesn't skew it. Null when no runtime is known. */
export function typicalEpisodeMinutes(runtimes: (number | null | undefined)[]): number | null {
  const known = runtimes.filter((r): r is number => !!r && r > 0).sort((a, b) => a - b);
  if (known.length === 0) return null;
  return known[Math.floor((known.length - 1) / 2)];
}

/** Hero meta label, e.g. "45 min/ep". */
export function episodeRuntimeLabel(runtimes: (number | null | undefined)[]): string | null {
  const minutes = typicalEpisodeMinutes(runtimes);
  return minutes ? `${minutes} min/ep` : null;
}
