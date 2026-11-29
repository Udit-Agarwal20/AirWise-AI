begin;
create extension if not exists pgtap with schema extensions;
select extensions.plan(1);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1', 'phase3-a@example.test'),
  ('00000000-0000-4000-8000-0000000000b2', 'phase3-b@example.test');

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000b2', true);
do $$
begin
  perform public.airwise_save_profile(null, '00000000-0000-4000-8000-0000000000b3',
    '{"cityId":"pune","timeZone":"Asia/Kolkata","lifestyle":{"interests":[]},"transport":{},"household":{},"routine":[{"id":"00000000-0000-4000-8000-000000000002","label":"B routine","category":"work","start":"09:00","duration":60,"days":["mon"],"setting":"indoor","schedule":"fixed"}]}');
end
$$;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000a1', true);
do $$
declare
  me uuid := '00000000-0000-4000-8000-0000000000a1';
  other uuid := '00000000-0000-4000-8000-0000000000b2';
  first_op uuid := '00000000-0000-4000-8000-000000000011';
  next_op uuid := '00000000-0000-4000-8000-000000000012';
  later_op uuid := '00000000-0000-4000-8000-000000000013';
  base jsonb := '{"cityId":"delhi","timeZone":"Asia/Kolkata","lifestyle":{"role":"caregiver","interests":["walking"]},"transport":{"mode":"cycle","distanceKm":0,"daysPerWeek":4},"household":{"cooking":"gas"},"budget":"low","routine":[{"id":"00000000-0000-4000-8000-000000000001","label":"Late walk","category":"walking","start":"23:50","duration":40,"days":["sun"],"setting":"outdoor","schedule":"flexible"},{"id":"00000000-0000-4000-8000-000000000002","label":"Study","category":"school","start":"08:00","duration":50,"days":["mon"],"setting":"indoor","schedule":"fixed"}]}';
  reordered jsonb;
  record jsonb;
begin
  if public.airwise_get_profile() is not null then raise exception 'A saw B through the public RPC'; end if;
  if exists(select 1 from airwise.profiles) or exists(select 1 from airwise.routine_slots) then
    raise exception 'A saw B through the private tables';
  end if;
  if (select count(*) from airwise.cities) <> 17 then raise exception 'Reference catalogue size differs'; end if;
  if (select count(*) from airwise.cities where id='delhi' and latitude=28.65 and geonames_id=1273294) <> 1 then
    raise exception 'Reference coordinates differ';
  end if;

  update airwise.profiles set budget='flexible' where owner_id=other;
  if found then raise exception 'A updated B'; end if;
  delete from airwise.profiles where owner_id=other;
  if found then raise exception 'A deleted B'; end if;
  update airwise.routine_slots set label='Cross-owner update' where owner_id=other;
  if found then raise exception 'A changed B routines'; end if;
  delete from airwise.routine_slots where owner_id=other;
  if found then raise exception 'A deleted B routines'; end if;

  begin
    insert into airwise.profiles (owner_id, revision, city_id, time_zone) values (other, next_op, 'delhi', 'Asia/Kolkata');
    raise exception 'A inserted another owner';
  exception when insufficient_privilege then null; end;
  begin
    insert into airwise.routine_slots (owner_id,id,position,label,category,start_time,duration_minutes,days,setting,schedule)
      values (other, next_op, 3, 'Cross-owner slot', 'work', '08:00', 35, array['mon'], 'indoor', 'fixed');
    raise exception 'A attached a routine to B';
  exception when insufficient_privilege then null; end;
  begin
    insert into airwise.routine_slots (owner_id,id,position,label,category,start_time,duration_minutes,days,setting,schedule)
      values (me, next_op, 1, 'Orphan slot', 'work', '08:00', 35, array['mon'], 'indoor', 'fixed');
    raise exception 'An orphaned slot was accepted';
  exception when foreign_key_violation then null; end;
  begin
    update airwise.cities set name='Changed' where id='delhi';
    raise exception 'Normal user changed reference data';
  exception when insufficient_privilege then null; end;

  record := public.airwise_save_profile(null, first_op, base);
  if record->'profile' is distinct from base then raise exception 'First profile did not round-trip'; end if;
  if public.airwise_save_profile(null, first_op, base) is distinct from record then raise exception 'Replay altered the record'; end if;
  if (select count(*) from airwise.routine_slots) <> 2 then raise exception 'Replay duplicated routines'; end if;
  begin
    update airwise.profiles set owner_id=other where owner_id=me;
    raise exception 'A reassigned profile ownership';
  exception when insufficient_privilege then null; end;
  begin
    update airwise.routine_slots set owner_id=other where owner_id=me;
    raise exception 'A reassigned routine ownership';
  exception when insufficient_privilege then null; end;

  begin
    perform public.airwise_save_profile(null, later_op, base);
    raise exception 'A stale create replaced a newer record';
  exception when sqlstate 'PT409' then null; end;
  begin
    perform public.airwise_save_profile(first_op, later_op, jsonb_set(base, '{cityId}', '"missing"'));
    raise exception 'Unsupported city passed the foreign key';
  exception when foreign_key_violation then null; end;
  begin
    perform public.airwise_save_profile(first_op, later_op, jsonb_set(base, '{routine,0,duration}', '0'));
    raise exception 'Invalid routine duration passed the constraint';
  exception when check_violation then null; end;
  if public.airwise_get_profile() is distinct from record then raise exception 'Routine failure left a partial update'; end if;

  reordered := jsonb_set(base, '{routine}', jsonb_build_array(base->'routine'->1, base->'routine'->0));
  record := public.airwise_save_profile(first_op, next_op, reordered);
  if record->'profile' is distinct from reordered then raise exception 'Routine order was lost'; end if;
  begin
    perform public.airwise_save_profile(first_op, later_op, base);
    raise exception 'A stale update overwrote a newer revision';
  exception when sqlstate 'PT409' then null; end;
  begin
    perform public.airwise_save_profile(next_op, next_op, base);
    raise exception 'A changed replay bypassed the revision guard';
  exception when sqlstate 'PT409' then null; end;
  begin
    perform public.airwise_delete_profile(first_op);
    raise exception 'Stale delete succeeded';
  exception when sqlstate 'PT409' then null; end;
  if public.airwise_get_profile() is distinct from record then raise exception 'The newer profile was changed'; end if;
  if not public.airwise_delete_profile(next_op) then raise exception 'Owner deletion failed'; end if;
  if public.airwise_get_profile() is not null or exists(select 1 from airwise.routine_slots) then
    raise exception 'Owner deletion left private records';
  end if;
end
$$;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000b2', true);
do $$
begin
  if public.airwise_get_profile()->'profile'->>'cityId' is distinct from 'pune'
    or (select count(*) from airwise.routine_slots) <> 1 then raise exception 'B was changed by A'; end if;
end
$$;

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
do $$
begin
  begin
    perform public.airwise_get_profile();
    raise exception 'Anonymous read succeeded';
  exception when insufficient_privilege then null; end;
  begin
    perform public.airwise_save_profile(null, null, '{}');
    raise exception 'Anonymous write succeeded';
  exception when insufficient_privilege then null; end;
  begin
    perform public.airwise_delete_profile(null);
    raise exception 'Anonymous delete succeeded';
  exception when insufficient_privilege then null; end;
end
$$;
reset role;
select extensions.pass('Role isolation, reference grants, integrity, atomicity, replay, revision guards and cascade passed');
select * from extensions.finish();
rollback;
