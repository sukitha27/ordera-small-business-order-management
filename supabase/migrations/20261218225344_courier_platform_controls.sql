-- Preserve existing manual order operations and merchant data while allowing
-- platform admins to manage access to the integration hub.
begin;

create table public.courier_platform_controls (
  id boolean primary key default true check (id),
  enabled boolean not null default true,
  all_merchants boolean not null default true,
  koombiyo_setup boolean not null default true,
  koombiyo_test boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.courier_platform_controls (id) values (true);

create table public.courier_merchant_controls (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  access text not null default 'inherit' check (access in ('inherit', 'allow', 'block')),
  allow_setup boolean not null default true,
  allow_test boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.courier_platform_controls enable row level security;
alter table public.courier_merchant_controls enable row level security;
revoke all on public.courier_platform_controls, public.courier_merchant_controls from public, anon, authenticated;
grant select on public.courier_platform_controls, public.courier_merchant_controls to authenticated;
grant update (enabled, all_merchants, koombiyo_setup, koombiyo_test) on public.courier_platform_controls to authenticated;
grant insert (business_id, access, allow_setup, allow_test) on public.courier_merchant_controls to authenticated;
grant update (access, allow_setup, allow_test) on public.courier_merchant_controls to authenticated;

create policy courier_platform_read on public.courier_platform_controls
  for select to authenticated using (true);
create policy courier_platform_admin_update on public.courier_platform_controls
  for update to authenticated
  using ((select public.has_role(auth.uid(), 'admin')))
  with check ((select public.has_role(auth.uid(), 'admin')));

create policy courier_merchant_read on public.courier_merchant_controls
  for select to authenticated using (
    (select public.has_role(auth.uid(), 'admin'))
    or business_id in (select id from public.businesses where user_id = (select auth.uid()) and not is_suspended and deletion_scheduled_at is null)
  );
create policy courier_merchant_admin_insert on public.courier_merchant_controls
  for insert to authenticated with check ((select public.has_role(auth.uid(), 'admin')));
create policy courier_merchant_admin_update on public.courier_merchant_controls
  for update to authenticated
  using ((select public.has_role(auth.uid(), 'admin')))
  with check ((select public.has_role(auth.uid(), 'admin')));

-- Database-owned revisions support optimistic concurrency when two admins edit.
create function public.courier_control_revision() returns trigger
  language plpgsql security invoker set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end;
$$;
revoke all on function public.courier_control_revision() from public, anon, authenticated;
create trigger courier_platform_revision before update on public.courier_platform_controls
  for each row execute function public.courier_control_revision();
create trigger courier_merchant_revision before update on public.courier_merchant_controls
  for each row execute function public.courier_control_revision();

-- One effective decision per business. Master switches always win.
-- SECURITY INVOKER: table policies remain in force. Even a publicly visible
-- storefront cannot be used to look up another merchant's access.
create function public.courier_access_for(p_business_id uuid)
returns table (hub_enabled boolean, setup_enabled boolean, test_enabled boolean)
language sql stable security invoker set search_path = '' as $$
  select permitted, permitted and g.koombiyo_setup and coalesce(m.allow_setup, true),
    permitted and g.koombiyo_test and coalesce(m.allow_test, true)
  from public.businesses b
  cross join public.courier_platform_controls g
  left join public.courier_merchant_controls m on m.business_id = b.id
  cross join lateral (
    select g.enabled and case coalesce(m.access, 'inherit')
      when 'allow' then true when 'block' then false else g.all_merchants end as permitted
  ) gate
  where g.id and b.id = p_business_id and not b.is_suspended and b.deletion_scheduled_at is null
    and auth.uid() is not null
    and (b.user_id = (select auth.uid()) or (select public.has_role(auth.uid(), 'admin')));
$$;
revoke all on function public.courier_access_for(uuid) from public, anon, authenticated;
grant execute on function public.courier_access_for(uuid) to authenticated;

-- Existing preference reads stay available for manual order preselection.
-- New configuration writes and onboarding require the effective administrator gate.
create policy courier_preference_access_insert on public.courier_preferences
  as restrictive for insert to authenticated with check (
    exists (select 1 from public.courier_access_for(business_id) a where a.hub_enabled)
  );
create policy courier_preference_access_update on public.courier_preferences
  as restrictive for update to authenticated
  using (exists (select 1 from public.courier_access_for(business_id) a where a.hub_enabled))
  with check (exists (select 1 from public.courier_access_for(business_id) a where a.hub_enabled));
create policy courier_setup_access on public.courier_setups
  as restrictive for all to authenticated
  using (exists (select 1 from public.courier_access_for(business_id) a where a.setup_enabled))
  with check (exists (select 1 from public.courier_access_for(business_id) a where a.setup_enabled));

commit;
