"use client";

import SortToggle from "@/components/SortToggle";
import WatchlistCarousel from "@/components/WatchlistCarousel";
import type { PosterCardTitle } from "@/components/PosterCard";
import { sortLibraryTitles } from "@/lib/librarySort";
import type { MediaType } from "@/lib/types";
import { useLibrarySort } from "@/lib/useLibrarySort";

const SECTIONS: { mediaType: MediaType; heading: string }[] = [
  { mediaType: "tv", heading: "TV" },
  { mediaType: "anime", heading: "Anime" },
  { mediaType: "movie", heading: "Movies" },
];

// The Watchlist screen's heading, sort switch and one carousel per media type.
export default function WatchlistCarousels({
  titles,
}: {
  titles: (PosterCardTitle & { addedAt: string })[];
}) {
  const [sort, setSort] = useLibrarySort("watchlist");
  const sorted = sortLibraryTitles(titles, sort);
  const sections = SECTIONS.map((section) => ({
    ...section,
    titles: sorted.filter((t) => t.mediaType === section.mediaType),
  })).filter((section) => section.titles.length > 0);

  return (
    <>
      <div className="mb-2 flex items-center gap-2 px-4 pt-4">
        <h1 className="display text-2xl">Watchlist</h1>
        {titles.length > 1 && <SortToggle label="Watchlist" sort={sort} onChange={setSort} />}
      </div>
      {titles.length === 0 && (
        <p className="card-bold mx-4 px-4 py-8 text-center text-sm text-ink-soft">
          Nothing saved yet. Add shows from Search.
        </p>
      )}
      {sections.map((section, i) => (
        <WatchlistCarousel
          // Remounts on a sort change so the carousel starts from its first card again.
          key={`${section.mediaType}-${sort}`}
          heading={section.heading}
          titles={section.titles}
          isFirstSection={i === 0}
        />
      ))}
    </>
  );
}
