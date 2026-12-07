-- HOSAKA Nutrition：研究ノート（論文の自動収集と、日本語のまとめ）
-- 1) 論文・テーマ・収集状況を nutri_docs に置けるようにする（舌診アプリの tongue_* はそのまま残す）
alter table public.nutri_docs drop constraint nutri_docs_collection_check;
alter table public.nutri_docs add constraint nutri_docs_collection_check check (collection in (
  'patients','questionnaires','plans','meal_days','foods','materials','distributions','guidance_docs','progress','products','settings','audit_logs',
  'body_logs','skin_checks','patient_links','cycle_logs','cycle_profiles','tongue_checks','tongue_content','tongue_learn',
  'papers','paper_topics','paper_meta'));

-- 2) 院内スタッフかどうか（Edge Function から「今すぐ集める」を受け付けるため）
create or replace function public.nutri_can_fetch()
returns boolean language sql stable security definer set search_path = public as $$
  select private.nutri_allowed()
$$;
revoke all on function public.nutri_can_fetch() from public, anon;
grant execute on function public.nutri_can_fetch() to authenticated;

-- 3) 毎日の自動収集用の合言葉（Vaultに保存。値はどこにも書かない）
select vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'nutri_cron_key', 'HOSAKA Nutrition 論文の自動収集')
where not exists (select 1 from vault.secrets where name = 'nutri_cron_key');

create or replace function public.nutri_cron_ok(k text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from vault.decrypted_secrets where name = 'nutri_cron_key' and decrypted_secret = k)
$$;
revoke all on function public.nutri_cron_ok(text) from public, anon, authenticated;
grant execute on function public.nutri_cron_ok(text) to service_role;

-- 4) 週1回の日本語まとめ（Claude の定期タスク）用の鍵。ハッシュだけを保存
create table if not exists private.nutri_keys (name text primary key, hash text not null, created_at timestamptz not null default now());
revoke all on private.nutri_keys from public, anon, authenticated;
insert into private.nutri_keys (name, hash) values ('papers_ingest', '560d0852ca43bd34b4af6973c9ab35816ab625157cf8d16e990149ac1aedc1d8')
on conflict (name) do update set hash = excluded.hash, created_at = now();

create or replace function private.nutri_ingest_ok(p_key text)
returns boolean language sql stable security definer set search_path = public as $$
  select p_key is not null and char_length(p_key) between 24 and 128
     and exists (select 1 from private.nutri_keys where name = 'papers_ingest' and hash = encode(sha256(convert_to(p_key, 'UTF8')), 'hex'))
$$;
revoke all on function private.nutri_ingest_ok(text) from public, anon, authenticated;

-- まだ日本語になっていない論文（新しい順・信頼度の高い順）
create or replace function public.nutri_papers_pending(p_key text, p_limit int default 60)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not private.nutri_ingest_ok(p_key) then raise exception 'forbidden'; end if;
  select coalesce(jsonb_agg(x order by (x->>'rank')::int desc nulls last, x->>'pub_date' desc), '[]'::jsonb) into r
  from (
    select jsonb_build_object('id', id, 'title', data->>'title', 'journal', data->>'journal', 'pub_date', data->>'pub_date',
             'study_type', data->>'study_type', 'rank', data->'rank', 'topics', data->'topics', 'abstract', left(data->>'abstract', 4000)) as x
      from public.nutri_docs
     where collection = 'papers' and coalesce(data->>'status', 'new') = 'new'
       and coalesce((data->>'_deleted')::boolean, false) = false
     order by (data->>'rank')::int desc nulls last, data->>'pub_date' desc
     limit greatest(1, least(coalesce(p_limit, 60), 200))
  ) s;
  return r;
end $$;

-- 日本語のタイトル・要点・現場での使い方を書き込む
create or replace function public.nutri_papers_put(p_key text, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare it jsonb; cur jsonb; n int := 0; d jsonb;
  ts text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
begin
  if not private.nutri_ingest_ok(p_key) then raise exception 'forbidden'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 200 or octet_length(p_items::text) > 400000 then raise exception 'bad_items'; end if;
  for it in select * from jsonb_array_elements(p_items) loop
    select data into cur from public.nutri_docs where collection = 'papers' and id = it->>'id';
    if cur is null then continue; end if;
    select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) into d from jsonb_each(it)
     where key in ('title_ja','summary_ja','clinical_ja','caution_ja','featured','level_note_ja','tags_ja');
    if octet_length(d::text) > 8000 then continue; end if;
    d := d || jsonb_build_object(
      'status', case when d ? 'summary_ja' then 'summarized' else 'titled' end,
      'summarized_at', ts, 'summarized_by', 'Claude', 'updated_at', ts, 'updated_by', 'Claude（週1回のまとめ）');
    update public.nutri_docs set data = cur || d, updated_by = 'Claude' where collection = 'papers' and id = it->>'id';
    n := n + 1;
  end loop;
  return jsonb_build_object('ok', true, 'updated', n);
end $$;

revoke all on function public.nutri_papers_pending(text, int) from public;
revoke all on function public.nutri_papers_put(text, jsonb) from public;
grant execute on function public.nutri_papers_pending(text, int) to anon, authenticated;
grant execute on function public.nutri_papers_put(text, jsonb) to anon, authenticated;

-- 5) 毎日 4:10（日本時間）に自動で集める
create extension if not exists pg_net with schema extensions;
select cron.unschedule('nutri-papers-daily') where exists (select 1 from cron.job where jobname = 'nutri-papers-daily');
select cron.schedule('nutri-papers-daily', '10 19 * * *', $cron$
  select net.http_post(
    url := 'https://gyvthlwsicjhrmszkvdc.supabase.co/functions/v1/nutri-papers',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-key', (select decrypted_secret from vault.decrypted_secrets where name = 'nutri_cron_key')),
    body := '{"days":14}'::jsonb,
    timeout_milliseconds := 120000
  );
$cron$);

-- 6) 追記（2026-12-07）：関係の薄い論文は off_topic として最初から隠す
--    （nutri_papers_put の許可キーに off_topic を追加。適用済み：nutrition_papers_put_hidden）

-- 7) 追記（2026-12-07）：週1回の日本語まとめは Claude の定期タスクが Supabase の接続から実行する
--    private.nutri_papers_pending_admin(p_limit) / private.nutri_papers_put_admin(p_items)
--    （anon・authenticated からは実行不可。適用済み：nutrition_papers_admin_functions）
