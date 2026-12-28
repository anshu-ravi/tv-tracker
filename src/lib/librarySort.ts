import type { WatchStatus } from "@/lib/types";

// Sort orders for the Library's status buckets.

export type LibrarySort = "added" | "name";

export const DEFAULT_LIBRARY_SORT: Record<WatchStatus, LibrarySort> = {
  watching: "added",
  watchlist: "added",
  completed: "name",
  dnf: "added",
};

export function isLibrarySort(value: unknown): value is LibrarySort {
  return value === "added" || value === "name";
}

// Fixed locale so the server and the browser agree on the order while hydrating.
const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });

// Returns a sorted copy; titles added at the same moment fall back to name order.
export function sortLibraryTitles<T extends { title: string; addedAt: string }>(
  titles: T[],
  sort: LibrarySort,
): T[] {
  return [...titles].sort((a, b) => {
    if (sort === "added" && a.addedAt !== b.addedAt) return a.addedAt < b.addedAt ? 1 : -1;
    return collator.compare(a.title, b.title);
  });
}
