import { createClient } from "@/lib/supabase/server";
import { getFavoriteTitleIds } from "@/lib/favorites";
import { type PosterCardTitle } from "@/components/PosterCard";
import WatchlistCarousels from "@/components/WatchlistCarousels";
import type { DataSource, MediaType } from "@/lib/types";

interface TitleRow {
  id: string;
  title: string;
  poster_url: string | null;
  media_type: MediaType;
  source: DataSource;
  source_id: string;
}

interface UserTitleRow {
  added_at: string;
  titles: TitleRow | null;
}

// The `watchlist` bucket across all three media types (TV, anime, movie) —
// split into three horizontally-swipeable carousels (one per media_type)
// rather than the single combined grid the TV/Anime/Movies tabs use for
// their buckets.
export default async function WatchlistPage() {
  const supabase = await createClient();

  const [{ data, error }, favoriteIds] = await Promise.all([
    supabase
      .from("user_titles")
      .select("added_at, titles(id, title, poster_url, media_type, source, source_id)")
      .eq("status", "watchlist"),
    getFavoriteTitleIds(supabase),
  ]);

  if (error) throw error;

  const rows = (data ?? []) as unknown as UserTitleRow[];

  const titles: (PosterCardTitle & { addedAt: string })[] = rows
    .filter((r): r is UserTitleRow & { titles: TitleRow } => r.titles !== null)
    .map((r) => ({
      id: r.titles.id,
      title: r.titles.title,
      posterUrl: r.titles.poster_url,
      mediaType: r.titles.media_type,
      source: r.titles.source,
      sourceId: r.titles.source_id,
      favorited: favoriteIds.has(r.titles.id),
      addedAt: r.added_at,
    }));

  return (
    <div className="pb-6">
      <WatchlistCarousels titles={titles} />
    </div>
  );
}
