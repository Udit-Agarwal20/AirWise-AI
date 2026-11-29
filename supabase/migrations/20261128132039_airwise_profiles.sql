-- Access matrix: authenticated owns profiles/routines; anon has no app data grants.
-- Only public functions are exposed to PostgREST. Never add airwise to exposed schemas.
create schema airwise;
revoke all on schema airwise from public, anon, authenticated;
grant usage on schema airwise to authenticated;

create function airwise.distinct_values(items text[]) returns boolean
language sql immutable strict security invoker set search_path = ''
as $$ select cardinality(items) = (select count(distinct value) from unnest(items) as value) $$;

create function airwise.valid_zone(zone text) returns boolean
language sql stable strict security invoker set search_path = ''
as $$
  select (zone = 'UTC' or zone ~ '^[A-Za-z_]+(/[A-Za-z_][A-Za-z0-9_+-]*)+$')
    and length(zone) <= 80
    and exists (select 1 from pg_catalog.pg_timezone_names where lower(name) = lower(zone))
$$;

create table airwise.cities (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  name text not null,
  region text not null,
  country text not null check (country = 'India'),
  latitude numeric(4,2) not null check (latitude between -90 and 90),
  longitude numeric(5,2) not null check (longitude between -180 and 180),
  time_zone text not null check (airwise.valid_zone(time_zone)),
  geonames_id integer not null unique check (geonames_id > 0)
);

create table airwise.profiles (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  revision uuid not null,
  city_id text not null references airwise.cities(id),
  time_zone text not null check (airwise.valid_zone(time_zone)),
  lifestyle_role text check (lifestyle_role in ('student','professional','remote','outdoor','caregiver','retired','other','private')),
  activity_interests text[] not null default '{}' check (
    activity_interests <@ array['school','work','commute','exercise','walking','shopping','cooking','errands','recreation','other']
    and airwise.distinct_values(activity_interests)
  ),
  commute_mode text check (commute_mode in ('walk','cycle','public','car','motorcycle','shared','remote','mixed','other','none')),
  commute_distance_km numeric check (commute_distance_km between 0 and 500 and commute_distance_km = round(commute_distance_km, 2)),
  commute_days smallint check (commute_days between 0 and 7),
  commute_alternatives text check (commute_alternatives in ('yes','no','unknown','na')),
  commute_flexibility text check (commute_flexibility in ('fixed','some','flexible','unknown','na')),
  household jsonb not null default '{}'::jsonb check (
    jsonb_typeof(household) = 'object'
    and household - array['housing','cooking','purifier','ventilation','effort','activityFlexibility'] = '{}'::jsonb
    and jsonb_strip_nulls(household) = household
    and (household->>'housing' in ('flat','house','shared','other','unknown','na') or not household ? 'housing')
    and (household->>'cooking' in ('gas','electric','solid','mixed','other','unknown','na') or not household ? 'cooking')
    and (household->>'purifier' in ('yes','no','unknown','na') or not household ? 'purifier')
    and (household->>'ventilation' in ('windows','exhaust','mixed','limited','unknown','na') or not household ? 'ventilation')
    and (household->>'effort' in ('minimal','moderate','flexible','unknown','na') or not household ? 'effort')
    and (household->>'activityFlexibility' in ('fixed','some','flexible','unknown','na') or not household ? 'activityFlexibility')
  ),
  budget text check (budget in ('free','low','moderate','flexible','unknown','na')),
  onboarding_completed boolean not null default true check (onboarding_completed),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    coalesce(commute_mode not in ('remote','none'), false)
    or (commute_distance_km is null and commute_days is null and commute_alternatives is null and commute_flexibility is null)
  )
);

create index profiles_city_id_idx on airwise.profiles(city_id);

create table airwise.routine_slots (
  owner_id uuid not null references airwise.profiles(owner_id) on delete cascade,
  id uuid not null,
  position smallint not null check (position between 1 and 50),
  label text not null check (char_length(label) between 1 and 60 and btrim(label) = label),
  category text not null check (category in ('school','work','commute','exercise','walking','shopping','cooking','errands','recreation','other')),
  start_time time not null check (start_time < time '24:00:00' and extract(second from start_time) = 0),
  duration_minutes smallint not null check (duration_minutes between 1 and 1440),
  days text[] not null check (
    cardinality(days) between 1 and 7 and days <@ array['mon','tue','wed','thu','fri','sat','sun']
    and airwise.distinct_values(days)
  ),
  setting text not null check (setting in ('indoor','outdoor')),
  schedule text not null check (schedule in ('fixed','flexible')),
  constraint_text text check (char_length(constraint_text) <= 160 and btrim(constraint_text) = constraint_text),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (owner_id, id),
  unique (owner_id, position) deferrable initially deferred
);

alter table airwise.cities enable row level security;
alter table airwise.profiles enable row level security;
alter table airwise.routine_slots enable row level security;

revoke all on all tables in schema airwise from public, anon, authenticated;
grant select on airwise.cities to authenticated;
grant select, insert, delete on airwise.profiles, airwise.routine_slots to authenticated;
grant update (revision, city_id, time_zone, lifestyle_role, activity_interests, commute_mode, commute_distance_km,
  commute_days, commute_alternatives, commute_flexibility, household, budget, updated_at) on airwise.profiles to authenticated;
grant update (position, label, category, start_time, duration_minutes, days, setting, schedule, constraint_text, updated_at)
  on airwise.routine_slots to authenticated;

create policy cities_authenticated_read on airwise.cities for select to authenticated using (true);
create policy profiles_owner on airwise.profiles for all to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy routines_owner on airwise.routine_slots for all to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create function public.airwise_get_profile() returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select jsonb_build_object(
    'revision', p.revision,
    'profile', jsonb_strip_nulls(jsonb_build_object(
      'cityId', p.city_id, 'timeZone', p.time_zone, 'budget', p.budget,
      'lifestyle', jsonb_build_object('role', p.lifestyle_role, 'interests', p.activity_interests),
      'transport', jsonb_build_object('mode', p.commute_mode, 'distanceKm', p.commute_distance_km,
        'daysPerWeek', p.commute_days, 'alternatives', p.commute_alternatives, 'flexibility', p.commute_flexibility),
      'household', p.household,
      'routine', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', r.id, 'label', r.label, 'category', r.category, 'start', to_char(r.start_time::interval, 'HH24:MI'),
          'duration', r.duration_minutes, 'days', r.days, 'setting', r.setting, 'schedule', r.schedule,
          'constraint', r.constraint_text
        ) order by r.position)
        from airwise.routine_slots r where r.owner_id = p.owner_id
      ), '[]'::jsonb)
    ))
  )
  from airwise.profiles p where p.owner_id = (select auth.uid())
$$;

create function public.airwise_save_profile(p_expected_revision uuid, p_operation_id uuid, p_profile jsonb)
returns jsonb language plpgsql volatile security invoker set search_path = ''
as $$
declare
  owner uuid := auth.uid();
  current_revision uuid;
  current_record jsonb;
  slot jsonb;
  commute jsonb := p_profile->'transport';
begin
  if owner is null then raise insufficient_privilege; end if;
  if p_operation_id is null
    or jsonb_typeof(p_profile) is distinct from 'object'
    or not p_profile ?& array['cityId','timeZone','lifestyle','routine','transport','household']
    or p_profile - array['cityId','timeZone','lifestyle','routine','transport','household','budget'] <> '{}'::jsonb
    or jsonb_typeof(p_profile->'lifestyle') is distinct from 'object'
    or (p_profile->'lifestyle') - array['role','interests'] <> '{}'::jsonb
    or jsonb_typeof(p_profile->'lifestyle'->'interests') is distinct from 'array'
    or jsonb_typeof(commute) is distinct from 'object'
    or commute - array['mode','distanceKm','daysPerWeek','alternatives','flexibility'] <> '{}'::jsonb
    or jsonb_typeof(p_profile->'routine') is distinct from 'array'
  then raise exception 'Invalid profile document' using errcode = '22023'; end if;
  if jsonb_array_length(p_profile->'routine') > 50 then
    raise exception 'Too many routine activities' using errcode = '22023';
  end if;

  -- Serialize mutations even when the profile has not yet been created.
  perform pg_advisory_xact_lock(hashtextextended(owner::text, 0));
  select revision into current_revision from airwise.profiles where owner_id = owner;
  if current_revision = p_operation_id then
    current_record := public.airwise_get_profile();
    if current_record->'profile' = p_profile then return current_record; end if;
    raise exception 'Operation does not match the saved record' using errcode = 'PT409';
  end if;
  if current_revision is distinct from p_expected_revision then
    raise exception 'Profile revision changed' using errcode = 'PT409';
  end if;

  insert into airwise.profiles (
    owner_id, revision, city_id, time_zone, lifestyle_role, activity_interests, commute_mode,
    commute_distance_km, commute_days, commute_alternatives, commute_flexibility, household, budget
  ) values (
    owner, p_operation_id, p_profile->>'cityId', p_profile->>'timeZone', p_profile->'lifestyle'->>'role',
    array(select jsonb_array_elements_text(p_profile->'lifestyle'->'interests')),
    commute->>'mode', (commute->>'distanceKm')::numeric, (commute->>'daysPerWeek')::smallint,
    commute->>'alternatives', commute->>'flexibility', p_profile->'household', p_profile->>'budget'
  )
  on conflict (owner_id) do update set
    revision = excluded.revision, city_id = excluded.city_id, time_zone = excluded.time_zone,
    lifestyle_role = excluded.lifestyle_role, activity_interests = excluded.activity_interests,
    commute_mode = excluded.commute_mode, commute_distance_km = excluded.commute_distance_km,
    commute_days = excluded.commute_days, commute_alternatives = excluded.commute_alternatives,
    commute_flexibility = excluded.commute_flexibility, household = excluded.household,
    budget = excluded.budget, updated_at = now();

  for slot in select value from jsonb_array_elements(p_profile->'routine') as value loop
    if jsonb_typeof(slot) is distinct from 'object'
      or slot - array['id','label','category','start','duration','days','setting','schedule','constraint'] <> '{}'::jsonb
      or jsonb_typeof(slot->'days') is distinct from 'array'
      or (slot->>'start') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
    then raise exception 'Invalid routine document' using errcode = '22023'; end if;
  end loop;

  delete from airwise.routine_slots r where r.owner_id = owner
    and not exists (select 1 from jsonb_array_elements(p_profile->'routine') s where (s->>'id')::uuid = r.id);

  insert into airwise.routine_slots (
    owner_id, id, position, label, category, start_time, duration_minutes, days, setting, schedule, constraint_text
  )
  select owner, (s.value->>'id')::uuid, s.position::smallint, s.value->>'label', s.value->>'category',
    (s.value->>'start')::time, (s.value->>'duration')::smallint,
    array(select jsonb_array_elements_text(s.value->'days')), s.value->>'setting', s.value->>'schedule', s.value->>'constraint'
  from jsonb_array_elements(p_profile->'routine') with ordinality as s(value, position)
  on conflict (owner_id, id) do update set
    position = excluded.position, label = excluded.label, category = excluded.category, start_time = excluded.start_time,
    duration_minutes = excluded.duration_minutes, days = excluded.days, setting = excluded.setting,
    schedule = excluded.schedule, constraint_text = excluded.constraint_text, updated_at = now();

  return public.airwise_get_profile();
end
$$;

create function public.airwise_delete_profile(p_expected_revision uuid)
returns boolean language plpgsql volatile security invoker set search_path = ''
as $$
declare
  owner uuid := auth.uid();
begin
  if owner is null then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtextextended(owner::text, 0));
  delete from airwise.profiles where owner_id = owner and revision = p_expected_revision;
  if not found then raise exception 'Profile revision changed' using errcode = 'PT409'; end if;
  return true;
end
$$;

revoke execute on all functions in schema airwise from public, anon, authenticated;
grant execute on function airwise.distinct_values(text[]), airwise.valid_zone(text) to authenticated;
revoke execute on function public.airwise_get_profile(), public.airwise_save_profile(uuid, uuid, jsonb),
  public.airwise_delete_profile(uuid) from public, anon, authenticated;
grant execute on function public.airwise_get_profile(), public.airwise_save_profile(uuid, uuid, jsonb),
  public.airwise_delete_profile(uuid) to authenticated;
