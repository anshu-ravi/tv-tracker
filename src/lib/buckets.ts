import type { WatchStatus } from "@/lib/types";

// The four status buckets, in display order.
export const BUCKET_ORDER: { status: WatchStatus; label: string }[] = [
  { status: "watching", label: "Watching" },
  { status: "watchlist", label: "Watchlist" },
  { status: "completed", label: "Completed" },
  { status: "dnf", label: "DNF" },
];
