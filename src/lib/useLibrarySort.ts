"use client";

import { useCallback, useSyncExternalStore } from "react";
import { DEFAULT_LIBRARY_SORT, isLibrarySort, type LibrarySort } from "@/lib/librarySort";
import type { WatchStatus } from "@/lib/types";

const listeners = new Set<() => void>();
// Holds choices for this visit when localStorage is unavailable.
const chosen = new Map<WatchStatus, LibrarySort>();

const storageKey = (status: WatchStatus) => `library-sort:${status}`;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function readSort(status: WatchStatus): LibrarySort {
  const inMemory = chosen.get(status);
  if (inMemory) return inMemory;
  try {
    const stored = window.localStorage.getItem(storageKey(status));
    if (isLibrarySort(stored)) return stored;
  } catch {}
  return DEFAULT_LIBRARY_SORT[status];
}

// The sort chosen for a status bucket, remembered on this device and shared by every Library tab.
export function useLibrarySort(status: WatchStatus) {
  const sort = useSyncExternalStore(
    subscribe,
    () => readSort(status),
    () => DEFAULT_LIBRARY_SORT[status],
  );

  const setSort = useCallback(
    (next: LibrarySort) => {
      chosen.set(status, next);
      try {
        window.localStorage.setItem(storageKey(status), next);
      } catch {}
      listeners.forEach((listener) => listener());
    },
    [status],
  );

  return [sort, setSort] as const;
}
