-- Refresh a TV title (TMDB + TVmaze dates) as soon as it enters the catalog,
-- instead of waiting for the nightly run.

create or replace function public.refresh_new_tv_title()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  perform net.http_post(
    url := 'https://ermhfiofisjsrniccqlv.supabase.co/functions/v1/refresh-air-dates',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (
        select decrypted_secret from vault.decrypted_secrets
        where name = 'refresh_air_dates_service_role_key'
      )
    ),
    body := jsonb_build_object('titleId', new.id)
  );
  return null;
end;
$function$;

revoke execute on function public.refresh_new_tv_title() from public, anon, authenticated;

drop trigger if exists titles_refresh_new_tv on public.titles;
create trigger titles_refresh_new_tv
  after insert on public.titles
  for each row
  when (new.media_type = 'tv')
  execute function public.refresh_new_tv_title();

drop trigger if exists titles_refresh_relabelled_tv on public.titles;
create trigger titles_refresh_relabelled_tv
  after update of media_type on public.titles
  for each row
  when (new.media_type = 'tv' and old.media_type is distinct from 'tv')
  execute function public.refresh_new_tv_title();
