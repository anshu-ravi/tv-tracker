import { describe, expect, it } from "vitest";
import { DEFAULT_LIBRARY_SORT, isLibrarySort, sortLibraryTitles } from "@/lib/librarySort";

const item = (title: string, addedAt: string) => ({ title, addedAt });
const names = (items: { title: string }[]) => items.map((i) => i.title);

describe("sortLibraryTitles", () => {
  it("orders by name, ignoring case and reading numbers as numbers", () => {
    const input = [item("Rocky 10", "3"), item("andor", "1"), item("Rocky 2", "2"), item("Barry", "4")];

    expect(names(sortLibraryTitles(input, "name"))).toEqual(["andor", "Barry", "Rocky 2", "Rocky 10"]);
    expect(names(input)).toEqual(["Rocky 10", "andor", "Rocky 2", "Barry"]);
  });

  it("puts the latest added first and breaks ties by name", () => {
    const input = [
      item("Silo", "2026-08-01T10:00:00+00:00"),
      item("Andor", "2026-08-01T10:00:00+00:00"),
      item("Reacher", "2026-12-01T10:00:00.12+00:00"),
      item("Dark", "2026-12-01T10:00:00.123+00:00"),
    ];

    expect(names(sortLibraryTitles(input, "added"))).toEqual(["Dark", "Reacher", "Andor", "Silo"]);
  });
});

describe("library sort settings", () => {
  it("defaults Watchlist to latest added and Completed to name", () => {
    expect(DEFAULT_LIBRARY_SORT.watchlist).toBe("added");
    expect(DEFAULT_LIBRARY_SORT.completed).toBe("name");
  });

  it("rejects unknown stored values", () => {
    expect(isLibrarySort("name")).toBe(true);
    expect(isLibrarySort("rating")).toBe(false);
    expect(isLibrarySort(null)).toBe(false);
  });
});
