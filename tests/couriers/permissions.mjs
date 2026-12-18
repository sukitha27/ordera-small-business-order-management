import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
// Exercise the actual migration with simulated Supabase roles and a public storefront.
const migration = new URL(
  "../../supabase/migrations/20261218211010_merchant_courier_preferences.sql",
  import.meta.url,
);
const sql = readFileSync(migration, "utf8");
const db = new PGlite();
const id = (v) => "00000000-0000-4000-8000-00000000000" + v;
const run = async (q) => (await db.query(q)).rows;
async function check(q, expected) {
  assert.deepEqual(await run(q), expected);
}
async function fails(q, code) {
  await assert.rejects(run(q), (e) => e.code === code);
}
const auth = async (n) =>
  db.exec("reset role;set role authenticated; set request.jwt.claim.sub='" + id(n) + "';");
await db.exec(`
create role authenticated;
create role anon;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$select current_setting('request.jwt.claim.sub',true)::uuid$$;
grant usage on schema auth to authenticated,anon;
create table public.businesses (id uuid primary key, user_id uuid unique, is_suspended boolean default false, deletion_scheduled_at timestamptz);
alter table public.businesses enable row level security;
grant select on public.businesses to authenticated, anon;
create policy storefront_read on public.businesses for select using (true);
insert into public.businesses (id,user_id) values ('${id(1)}','${id(5)}'),('${id(2)}','${id(6)}'),('${id(3)}','${id(7)}'),('${id(4)}','${id(8)}');
update public.businesses set is_suspended=true where id='${id(3)}';
update public.businesses set deletion_scheduled_at=now() where id='${id(4)}';`);
await db.exec(sql);
await db.exec(`
create type public.app_role as enum ('admin', 'user');
create table public.user_roles (user_id uuid, role public.app_role);
insert into public.user_roles values ('${id(9)}','admin');
create function public.has_role(_user_id uuid, _role public.app_role) returns boolean
language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;
`);
const pref = (b, choice) =>
  `insert into courier_preferences values ('${id(b)}',${choice === null ? "null" : "'" + choice + "'"}) on conflict (business_id) do update set business_id=excluded.business_id,default_courier=excluded.default_courier returning default_courier`;
const stage = (b, key, provider = "koombiyo") =>
  `insert into courier_setups values ('${id(b)}','${provider}','${key}') on conflict (business_id, provider) do update set business_id=excluded.business_id,provider=excluded.provider,stage=excluded.stage returning stage`;
await db.exec("set role anon");
for (const table of ["courier_preferences", "courier_setups"])
  await fails("select * from " + table, "42501");
await fails(pref(1, "Domex"), "42501");
await fails(stage(1, "approved"), "42501");
console.log("Anonymous reads and writes denied");
await auth(5);
for (const choice of ["Koombiyo", "Trans Express", null, "Pronto"])
  await check(pref(1, choice), [{ default_courier: choice }]);
for (const key of ["awaiting_approval", "approved", "key_saved", "not_started"])
  await check(stage(1, key), [{ stage: key }]);
await fails(pref(1, "Unknown"), "23514");
await fails(stage(1, "connected"), "23514");
await fails(stage(1, "approved", "domex"), "23514");
console.log("Owner upsert, change, reset and allowed values pass");
await auth(6);
for (const table of ["courier_preferences", "courier_setups"]) {
  await check("select * from " + table, []);
  await check("update " + table + " set business_id='" + id(2) + "' returning *", []);
  await fails("delete from " + table, "42501");
}
await fails(pref(1, "DHL"), "42501");
await fails(stage(1, "key_saved"), "42501");
await run(pref(2, "Domex"));
await run(stage(2, "approved"));
await auth(5);
await check("select default_courier from courier_preferences", [{ default_courier: "Pronto" }]);
await check("select stage from courier_setups", [{ stage: "not_started" }]);
for (const table of ["courier_preferences", "courier_setups"])
  await fails("update " + table + " set business_id='" + id(3) + "'", "42501");
console.log(
  "Unrelated merchant cannot access data or transfer ownership, even with public storefronts",
);
for (const i of [3, 4]) {
  await auth(i + 4);
  await fails(pref(i, "Domex"), "42501");
  await fails(stage(i, "key_saved"), "42501");
}
console.log("Suspension and deletion restrictions pass");
await db.exec("reset role");
await db.exec(
  readFileSync(
    new URL(
      "../../supabase/migrations/20261218225344_courier_platform_controls.sql",
      import.meta.url,
    ),
    "utf8",
  ),
);
const access = (b) => "select * from courier_access_for('" + id(b) + "')";
const effective = (hub_enabled, setup_enabled, test_enabled) => [
  { hub_enabled, setup_enabled, test_enabled },
];
await db.exec("set role anon");
await fails("select * from courier_platform_controls", "42501");
await fails("select * from courier_merchant_controls", "42501");
await fails(access(1), "42501");
await auth(5);
await check(access(1), effective(true, true, true));
await check(access(2), []);
await check("update courier_platform_controls set enabled=false returning id", []);
await fails(
  "insert into courier_merchant_controls (business_id,access) values ('" + id(1) + "','allow')",
  "42501",
);
await auth(9);
await check("update courier_platform_controls set all_merchants=false returning all_merchants", [
  { all_merchants: false },
]);
await check(
  "insert into courier_merchant_controls (business_id,access) values ('" +
    id(1) +
    "','allow') returning access",
  [{ access: "allow" }],
);
await check(access(1), effective(true, true, true));
await check(access(2), effective(false, false, false));
await auth(6);
await check(access(2), effective(false, false, false));
await check("select * from courier_merchant_controls", []);
await check(access(1), []);
await fails(pref(2, "Pronto"), "42501");
await fails(stage(2, "approved"), "42501");
await check("select default_courier from courier_preferences", [{ default_courier: "Domex" }]);
await check("select * from courier_setups", []);
await auth(5);
await check("select access from courier_merchant_controls", [{ access: "allow" }]);
await check("update courier_merchant_controls set allow_test=false returning access", []);
await check(access(1), effective(true, true, true));
await check(pref(1, "Pronto"), [{ default_courier: "Pronto" }]);
await auth(9);
await run(
  "update courier_merchant_controls set allow_test=false where business_id='" + id(1) + "'",
);
await check(access(1), effective(true, true, false));
await run("update courier_platform_controls set koombiyo_setup=false");
await check(access(1), effective(true, false, false));
await auth(5);
await fails(stage(1, "approved"), "42501");
await check("select * from courier_setups", []);
await check(pref(1, "Pronto"), [{ default_courier: "Pronto" }]);
await auth(9);
await run(
  "update courier_platform_controls set enabled=false,koombiyo_setup=true,koombiyo_test=true",
);
await check(access(1), effective(false, false, false));
await auth(5);
await fails(pref(1, "Domex"), "42501");
await auth(9);
await run("update courier_platform_controls set enabled=true,all_merchants=true");
await run(
  "update courier_merchant_controls set access='block',allow_test=true where business_id='" +
    id(1) +
    "'",
);
await check(access(1), effective(false, false, false));
await check(access(2), effective(true, true, true));
await run(
  "update courier_merchant_controls set access='inherit' where business_id='" + id(1) + "'",
);
await check(access(1), effective(true, true, true));
for (const i of [3, 4]) await check(access(i), []);
await auth(5);
await check("select stage from courier_setups", [{ stage: "not_started" }]);
await check("select default_courier from courier_preferences", [{ default_courier: "Pronto" }]);
console.log(
  "PASS admin-only global and tenant writes, selected rollout, master precedence, per-feature gates, preservation and tenant isolation",
);
await db.exec("reset role; delete from businesses where id='" + id(1) + "'");
await check("select default_courier from courier_preferences", [{ default_courier: "Domex" }]);
await check("select stage from courier_setups", [{ stage: "approved" }]);
console.log("Deletion cascade isolated to one shop");
await db.close();
