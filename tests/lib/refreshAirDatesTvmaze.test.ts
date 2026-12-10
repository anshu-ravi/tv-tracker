import { describe, expect, it } from "vitest";
import {
  localReleaseDate,
  matchTvmazeDates,
  type TvmazeEpisode,
} from "../../supabase/functions/refresh-air-dates/tvmaze";

const ep = (over: Partial<TvmazeEpisode>): TvmazeEpisode => ({
  season: 1,
  number: 1,
  airdate: null,
  airtime: "",
  airstamp: null,
  ...over,
});

describe("localReleaseDate", () => {
  it("uses the airdate as-is for streaming episodes with no airtime", () => {
    // Stick S2E7: TVmaze lists Wednesday with a placeholder 12:00 UTC stamp.
    expect(
      localReleaseDate(ep({ airdate: "2026-12-09", airstamp: "2026-12-09T12:00:00+00:00" }), "Europe/Madrid"),
    ).toBe("2026-12-09");
  });

  it("converts broadcast episodes with an airtime to the household timezone", () => {
    // Georgie & Mandy: Thursday 20:00 New York = Friday 02:00 Madrid.
    expect(
      localReleaseDate(
        ep({ airdate: "2026-12-10", airtime: "20:00", airstamp: "2026-12-11T01:00:00+00:00" }),
        "Europe/Madrid",
      ),
    ).toBe("2026-12-11");
  });

  it("keeps the same day when the converted time is still that day", () => {
    // Apothecary Diaries: 22:30 Tokyo = 14:30 Madrid, same Friday.
    expect(
      localReleaseDate(
        ep({ airdate: "2026-12-11", airtime: "22:30", airstamp: "2026-12-11T13:30:00+00:00" }),
        "Europe/Madrid",
      ),
    ).toBe("2026-12-11");
  });

  it("returns null when TVmaze has no date at all", () => {
    expect(localReleaseDate(ep({}), "Europe/Madrid")).toBeNull();
  });
});

describe("matchTvmazeDates", () => {
  it("matches on season and episode number", () => {
    const result = matchTvmazeDates(
      [{ season_number: 2, episode_number: 7, tmdb_air_date: "2026-12-08" }],
      [ep({ season: 2, number: 7, airdate: "2026-12-09" })],
    );
    expect(result.get("2:7")).toBe("2026-12-09");
  });

  it("rejects a TVmaze date more than two days from TMDB's", () => {
    const result = matchTvmazeDates(
      [{ season_number: 1, episode_number: 3, tmdb_air_date: "2026-12-01" }],
      [ep({ season: 1, number: 3, airdate: "2026-12-08" })],
    );
    expect(result.get("1:3")).toBeNull();
  });

  it("returns null for TMDB episodes TVmaze doesn't list, or that TMDB has no date for", () => {
    const result = matchTvmazeDates(
      [
        { season_number: 1, episode_number: 1, tmdb_air_date: "2026-12-01" },
        { season_number: 1, episode_number: 2, tmdb_air_date: null },
      ],
      [ep({ season: 1, number: 2, airdate: "2026-12-08" })],
    );
    expect(result.get("1:1")).toBeNull();
    expect(result.get("1:2")).toBeNull();
  });

  it("ignores TVmaze specials with no episode number", () => {
    const result = matchTvmazeDates(
      [{ season_number: 1, episode_number: 1, tmdb_air_date: "2026-12-01" }],
      [ep({ season: 1, number: null, airdate: "2026-12-02" })],
    );
    expect(result.get("1:1")).toBeNull();
  });
});
