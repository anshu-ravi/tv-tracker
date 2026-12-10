// Pure TVmaze date helpers for refresh-air-dates; no Deno APIs, so Vitest can import it.

export const HOUSEHOLD_TIME_ZONE = "Europe/Madrid";
export const MAX_DRIFT_DAYS = 2;

export interface TvmazeEpisode {
  season: number;
  number: number | null;
  airdate: string | null;
  airtime: string | null;
  airstamp: string | null;
}

function isoDateIn(instant: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

// Streaming episodes carry no airtime and a placeholder airstamp, so only the
// date is trusted; broadcast episodes get their real instant converted.
export function localReleaseDate(ep: TvmazeEpisode, timeZone: string): string | null {
  if (!ep.airtime || !ep.airstamp) return ep.airdate || null;
  const instant = new Date(ep.airstamp);
  if (Number.isNaN(instant.getTime())) return ep.airdate || null;
  return isoDateIn(instant, timeZone);
}

export function daysApart(a: string, b: string): number {
  return Math.abs(Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86_400_000;
}

export function episodeKey(season: number, episode: number): string {
  return `${season}:${episode}`;
}

// TVmaze date per TMDB episode, or null when there's no match or it drifts
// too far from TMDB's (a numbering mismatch, not a timezone shift).
export function matchTvmazeDates(
  tmdbEpisodes: { season_number: number; episode_number: number; tmdb_air_date: string | null }[],
  tvmazeEpisodes: TvmazeEpisode[],
  timeZone: string = HOUSEHOLD_TIME_ZONE,
): Map<string, string | null> {
  const byKey = new Map<string, string | null>();
  for (const ep of tvmazeEpisodes) {
    if (ep.number == null) continue;
    byKey.set(episodeKey(ep.season, ep.number), localReleaseDate(ep, timeZone));
  }

  const result = new Map<string, string | null>();
  for (const ep of tmdbEpisodes) {
    const key = episodeKey(ep.season_number, ep.episode_number);
    const candidate = byKey.get(key) ?? null;
    const accepted =
      candidate && ep.tmdb_air_date && daysApart(candidate, ep.tmdb_air_date) <= MAX_DRIFT_DAYS
        ? candidate
        : null;
    result.set(key, accepted);
  }
  return result;
}
