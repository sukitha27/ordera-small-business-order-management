-- Only merchant preferences and self reported progress. A saved step never authorizes a booking.
begin;

create table public.courier_preferences (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  default_courier text check (default_courier in (
    'Pronto', 'Domex', 'Koombiyo', 'Trans Express', 'Fardar', 'SiteVisit', 'Aramex', 'DHL', 'Other'
  ))
);

create table public.courier_setups (
  business_id uuid not null references public.businesses(id) on delete cascade,
  provider text not null check (provider in ('koombiyo')),
  stage text not null check (stage in ('not_started', 'awaiting_approval', 'approved', 'key_saved')),
  primary key (business_id, provider)
);

alter table public.courier_preferences enable row level security;
alter table public.courier_setups enable row level security;
revoke all on public.courier_preferences, public.courier_setups from public, anon, authenticated;
grant select, insert, update on public.courier_preferences, public.courier_setups to authenticated;

-- A publicly visible storefront does not grant access to its settings.
create policy courier_preferences_owner on public.courier_preferences
  for all to authenticated
  using (business_id in (
    select id from public.businesses
    where user_id = (select auth.uid()) and not is_suspended and deletion_scheduled_at is null
  ))
  with check (business_id in (
    select id from public.businesses
    where user_id = (select auth.uid()) and not is_suspended and deletion_scheduled_at is null
  ));

create policy courier_setups_owner on public.courier_setups
  for all to authenticated
  using (business_id in (
    select id from public.businesses
    where user_id = (select auth.uid()) and not is_suspended and deletion_scheduled_at is null
  ))
  with check (business_id in (
    select id from public.businesses
    where user_id = (select auth.uid()) and not is_suspended and deletion_scheduled_at is null
  ));

commit;
