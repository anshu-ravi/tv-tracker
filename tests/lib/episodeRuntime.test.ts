import { describe, expect, it } from "vitest";
import { episodeRuntimeLabel, typicalEpisodeMinutes } from "@/lib/episodeRuntime";

describe("typicalEpisodeMinutes", () => {
  it("is not skewed by a long finale", () => {
    expect(typicalEpisodeMinutes([45, 143, 44, 46, 45])).toBe(45);
  });

  it("picks a real episode length when the count is even", () => {
    expect(typicalEpisodeMinutes([60, 24, 25, 23])).toBe(24);
  });

  it("ignores missing and zero runtimes", () => {
    expect(typicalEpisodeMinutes([null, 0, undefined, 24])).toBe(24);
  });

  it("is null when nothing is known", () => {
    expect(typicalEpisodeMinutes([])).toBeNull();
    expect(typicalEpisodeMinutes([null, 0])).toBeNull();
  });
});

describe("episodeRuntimeLabel", () => {
  it("labels the length as per episode", () => {
    expect(episodeRuntimeLabel([45])).toBe("45 min/ep");
  });

  it("is null rather than a placeholder when unknown", () => {
    expect(episodeRuntimeLabel([null])).toBeNull();
  });
});
