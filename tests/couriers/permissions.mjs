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
await db.exec("reset role; delete from businesses where id='" + id(1) + "'");
await check("select default_courier from courier_preferences", [{ default_courier: "Domex" }]);
await check("select stage from courier_setups", [{ stage: "approved" }]);
console.log("Deletion cascade isolated to one shop");
await db.close();
