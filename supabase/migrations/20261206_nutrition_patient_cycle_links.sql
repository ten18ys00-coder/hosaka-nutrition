-- HOSAKA Nutrition：患者さん本人のスマホから「自分の周期記録だけ」を読み書きする入口
-- ・患者さんごとの記録リンク（ランダムなトークン）。DBにはトークンのSHA-256だけを保存
-- ・anon が呼べるのは下の4つの関数だけ。nutri_docs そのものには anon は触れない（RLS）
alter table public.nutri_docs drop constraint nutri_docs_collection_check;
alter table public.nutri_docs add constraint nutri_docs_collection_check check (collection in (
  'patients','questionnaires','plans','meal_days','foods','materials','distributions','guidance_docs','progress','products','settings','audit_logs',
  'body_logs','skin_checks','patient_links','cycle_logs','cycle_profiles'));

create or replace function private.nutri_link_patient(p_token text)
returns text language plpgsql stable security definer set search_path = public as $$
declare pid text;
begin
  if p_token is null or char_length(p_token) < 24 or char_length(p_token) > 64 then return null; end if;
  select d.data->>'patient_id' into pid
    from public.nutri_docs d
   where d.collection = 'patient_links'
     and d.id = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
     and coalesce((d.data->>'revoked')::boolean, false) = false
     and coalesce((d.data->>'_deleted')::boolean, false) = false;
  return pid;
end $$;
revoke all on function private.nutri_link_patient(text) from public, anon, authenticated;

create or replace function public.nutri_me_view(p_token text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  pid text; lnk jsonb; lg jsonb; prof jsonb; clinic text; bd text; v_age int;
  today date := (now() at time zone 'Asia/Tokyo')::date;
begin
  pid := private.nutri_link_patient(p_token);
  if pid is null then return null; end if;
  select data into lnk from public.nutri_docs where collection = 'patient_links' and id = encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  select coalesce(jsonb_agg(d.data order by d.data->>'date'), '[]'::jsonb) into lg
    from public.nutri_docs d
   where d.collection = 'cycle_logs' and d.data->>'patient_id' = pid
     and coalesce((d.data->>'_deleted')::boolean, false) = false
     and d.data->>'date' >= (today - 400)::text;
  select data into prof from public.nutri_docs where collection = 'cycle_profiles' and id = pid;
  select coalesce(nullif(data->>'clinic_name', ''), 'ほさか整骨院') into clinic from public.nutri_docs where collection = 'settings' limit 1;
  select data->>'birth_date' into bd from public.nutri_docs where collection = 'patients' and id = pid;
  if coalesce(lnk->>'birth_date', bd) ~ '^\d{4}-\d{2}-\d{2}$' then
    v_age := extract(year from age(today, coalesce(lnk->>'birth_date', bd)::date))::int;
  end if;
  return jsonb_build_object('label', coalesce(lnk->>'label', ''), 'logs', lg, 'profile', coalesce(prof, '{}'::jsonb),
    'clinic', coalesce(clinic, 'ほさか整骨院'), 'today', today::text, 'age', v_age);
end $$;

create or replace function public.nutri_me_save(p_token text, p_day date, p_data jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  pid text; d jsonb; doc_id text;
  today date := (now() at time zone 'Asia/Tokyo')::date;
  ts text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
begin
  pid := private.nutri_link_patient(p_token);
  if pid is null then raise exception 'not_found'; end if;
  if p_day is null or p_day > today + 1 or p_day < today - 120 then raise exception 'bad_day'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 4000 then raise exception 'bad_data'; end if;
  select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) into d from jsonb_each(p_data)
   where key in ('flow','bbt','pain','symptoms','mucus','lh','mood','sleep_h','cold','stress','memo','supplement','pregnancy_test');
  if jsonb_typeof(d->'bbt') = 'number' and ((d->>'bbt')::numeric < 34 or (d->>'bbt')::numeric > 42) then raise exception 'bad_bbt'; end if;
  if jsonb_typeof(d->'memo') = 'string' then d := jsonb_set(d, '{memo}', to_jsonb(left(d->>'memo', 500))); end if;
  doc_id := pid || '_' || p_day::text;
  d := d || jsonb_build_object('id', doc_id, 'patient_id', pid, 'date', p_day::text, 'source', 'patient', 'updated_at', ts, 'updated_by', '本人');
  insert into public.nutri_docs (collection, id, data, updated_by)
  values ('cycle_logs', doc_id, d || jsonb_build_object('created_at', ts, 'created_by', '本人'), '本人')
  on conflict (collection, id) do update
    set data = excluded.data || jsonb_build_object(
          'created_at', coalesce(public.nutri_docs.data->'created_at', excluded.data->'created_at'),
          'created_by', coalesce(public.nutri_docs.data->'created_by', excluded.data->'created_by')),
        updated_by = '本人';
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.nutri_me_clear(p_token text, p_day date)
returns jsonb language plpgsql security definer set search_path = public as $$
declare pid text;
begin
  pid := private.nutri_link_patient(p_token);
  if pid is null then raise exception 'not_found'; end if;
  delete from public.nutri_docs where collection = 'cycle_logs' and id = pid || '_' || p_day::text;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.nutri_me_profile(p_token text, p_data jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  pid text; d jsonb; cur jsonb;
  ts text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
begin
  pid := private.nutri_link_patient(p_token);
  if pid is null then raise exception 'not_found'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 6000 then raise exception 'bad_data'; end if;
  select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) into d from jsonb_each(p_data)
   where key in ('goal','cycle_len_hint','period_len_hint','trying_since','checks','partner');
  select data into cur from public.nutri_docs where collection = 'cycle_profiles' and id = pid;
  d := coalesce(cur, jsonb_build_object('created_at', ts, 'created_by', '本人')) || d
       || jsonb_build_object('id', pid, 'patient_id', pid, 'updated_at', ts, 'updated_by', '本人');
  insert into public.nutri_docs (collection, id, data, updated_by) values ('cycle_profiles', pid, d, '本人')
  on conflict (collection, id) do update set data = excluded.data, updated_by = '本人';
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.nutri_me_view(text) from public;
revoke all on function public.nutri_me_save(text, date, jsonb) from public;
revoke all on function public.nutri_me_clear(text, date) from public;
revoke all on function public.nutri_me_profile(text, jsonb) from public;
grant execute on function public.nutri_me_view(text) to anon, authenticated;
grant execute on function public.nutri_me_save(text, date, jsonb) to anon, authenticated;
grant execute on function public.nutri_me_clear(text, date) to anon, authenticated;
grant execute on function public.nutri_me_profile(text, jsonb) to anon, authenticated;
