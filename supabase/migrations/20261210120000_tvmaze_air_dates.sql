-- Split episode and next-episode air dates into TMDB and TVmaze sources;
-- air_date / next_episode_air_date become generated (TVmaze first, TMDB fallback).
-- Rationale: docs/build-logs/decisions.md, "Release dates".

alter table public.episodes rename column air_date to tmdb_air_date;
alter table public.episodes add column tvmaze_air_date date;
alter table public.episodes
  add column air_date date generated always as (coalesce(tvmaze_air_date, tmdb_air_date)) stored;

drop index if exists public.episodes_air_date_idx;
create index episodes_air_date_idx on public.episodes (title_id, air_date);

alter table public.titles rename column next_episode_air_date to tmdb_next_episode_air_date;
alter table public.titles add column tvmaze_next_episode_air_date date;
alter table public.titles
  add column next_episode_air_date date
  generated always as (coalesce(tvmaze_next_episode_air_date, tmdb_next_episode_air_date)) stored;

alter table public.titles add column tvmaze_id integer;
alter table public.titles add column tvmaze_checked_at timestamptz;

create or replace function public.upsert_movie_episode(
  p_title_id uuid, p_name text, p_overview text, p_air_date date, p_still_url text, p_runtime integer
)
returns uuid
language plpgsql
set search_path to ''
as $function$
declare
  v_episode_id uuid;
begin
  if p_title_id is null then
    raise exception 'upsert_movie_episode: p_title_id is required';
  end if;

  insert into public.episodes
    (title_id, season_number, episode_number, absolute_number,
     name, overview, tmdb_air_date, still_url, runtime)
  values
    (p_title_id, null, null, null,
     p_name, p_overview, p_air_date, p_still_url, p_runtime)
  on conflict (title_id) where season_number is null
  do update set
    name = excluded.name,
    overview = excluded.overview,
    tmdb_air_date = excluded.tmdb_air_date,
    still_url = excluded.still_url,
    runtime = excluded.runtime
  returning id into v_episode_id;

  return v_episode_id;
end;
$function$;

-- The anime-migration script that called this is gone; the function is
-- kept, so point its writes at the TMDB columns rather than leave it broken.
create or replace function public.migrate_anime_title_to_tmdb(
  p_title_id uuid, p_tmdb_id text, p_tmdb_name text, p_poster_url text, p_backdrop_url text,
  p_overview text, p_first_air_date date, p_release_status text, p_is_running boolean,
  p_total_episodes integer, p_next_episode_air_date date, p_next_episode_label text,
  p_episode_mappings jsonb
)
returns table(episodes_updated integer, absolute_number_backfilled integer)
language plpgsql
set search_path to ''
as $function$
declare
  v_ep jsonb;
  v_count integer := 0;
  v_backfilled integer := 0;
  v_total_rows integer := 0;
  v_negative_rows integer := 0;
begin
  if p_title_id is null then
    raise exception 'migrate_anime_title_to_tmdb: p_title_id is required';
  end if;

  if jsonb_array_length(p_episode_mappings) = 0 then
    raise exception 'migrate_anime_title_to_tmdb: p_episode_mappings is empty for title %; refusing (would leave every episode row stranded at a negative temp season)', p_title_id;
  end if;

  update public.episodes
  set absolute_number = episode_number
  where title_id = p_title_id
    and absolute_number is null;
  get diagnostics v_backfilled = row_count;

  update public.episodes
  set season_number = -absolute_number
  where title_id = p_title_id;

  for v_ep in select * from jsonb_array_elements(p_episode_mappings)
  loop
    update public.episodes
    set season_number = (v_ep->>'season_number')::integer,
        episode_number = (v_ep->>'episode_number')::integer,
        name = coalesce(name, v_ep->>'name'),
        overview = coalesce(overview, v_ep->>'overview'),
        still_url = coalesce(still_url, v_ep->>'still_url'),
        runtime = coalesce(runtime, nullif(v_ep->>'runtime', '')::integer),
        tmdb_air_date = coalesce(tmdb_air_date, nullif(v_ep->>'air_date', '')::date)
    where id = (v_ep->>'episode_id')::uuid
      and title_id = p_title_id;

    if found then
      v_count := v_count + 1;
    end if;
  end loop;

  select count(*) into v_total_rows from public.episodes where title_id = p_title_id;
  if v_count <> v_total_rows then
    raise exception 'migrate_anime_title_to_tmdb: mapping coverage mismatch for title % -- % of % episode row(s) were updated in step 2; % row(s) would be left stranded at a negative temp season. Rolling back.',
      p_title_id, v_count, v_total_rows, v_total_rows - v_count;
  end if;

  select count(*) into v_negative_rows from public.episodes where title_id = p_title_id and season_number < 0;
  if v_negative_rows > 0 then
    raise exception 'migrate_anime_title_to_tmdb: % episode row(s) still have season_number < 0 for title % after step 2. Rolling back.',
      v_negative_rows, p_title_id;
  end if;

  update public.titles
  set source = 'tmdb',
      source_id = p_tmdb_id,
      title = coalesce(p_tmdb_name, title),
      poster_url = coalesce(p_poster_url, poster_url),
      backdrop_url = coalesce(p_backdrop_url, backdrop_url),
      overview = coalesce(p_overview, overview),
      first_air_date = coalesce(p_first_air_date, first_air_date),
      release_status = coalesce(p_release_status, release_status),
      is_running = coalesce(p_is_running, is_running),
      total_episodes = coalesce(p_total_episodes, total_episodes),
      tmdb_next_episode_air_date = p_next_episode_air_date,
      next_episode_label = p_next_episode_label
  where id = p_title_id;

  if not found then
    raise exception 'migrate_anime_title_to_tmdb: no titles row for id %', p_title_id;
  end if;

  return query select v_count, v_backfilled;
end;
$function$;
