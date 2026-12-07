-- 研究ノート：J-STAGE（日本の論文）も集める
-- ・未処理一覧（週1回のまとめ用）に source・url を含める（J-STAGE は要旨が無いので、まとめる側が url の論文ページで抄録を読む）
-- ・毎日 4:25（日本時間）に J-STAGE から自動収集（PubMed は 4:10 のまま）
-- J-STAGE WebAPI の利用条件：アプリに「Powered by J-STAGE」とリンクを表示（研究ノートの画面・論文カードに表示済み）。
-- 営利目的での利用は JST への利用申請が必要とされているため、申請を推奨（院長判断で先に利用開始・2026-12-07）。

create or replace function private.nutri_papers_pending_admin(p_limit int default 80)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by (x->>'rank')::int desc nulls last, x->>'pub_date' desc), '[]'::jsonb)
  from (
    select jsonb_build_object('id', id, 'source', coalesce(data->>'source', 'PubMed'), 'url', data->>'url', 'title', data->>'title',
             'journal', data->>'journal', 'pub_date', data->>'pub_date', 'study_type', data->>'study_type', 'rank', data->'rank',
             'topics', data->'topics', 'abstract', left(coalesce(data->>'abstract', ''), 3000)) as x
      from public.nutri_docs
     where collection = 'papers' and coalesce(data->>'status', 'new') = 'new'
       and coalesce((data->>'_deleted')::boolean, false) = false
     order by (data->>'rank')::int desc nulls last, data->>'pub_date' desc
     limit greatest(1, least(coalesce(p_limit, 80), 200))
  ) s
$$;
revoke all on function private.nutri_papers_pending_admin(int) from public, anon, authenticated;

create or replace function public.nutri_papers_pending(p_key text, p_limit int default 60)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not private.nutri_ingest_ok(p_key) then raise exception 'forbidden'; end if;
  return private.nutri_papers_pending_admin(p_limit);
end $$;
revoke all on function public.nutri_papers_pending(text, int) from public;
grant execute on function public.nutri_papers_pending(text, int) to anon, authenticated;

select cron.unschedule('nutri-papers-jstage-daily') where exists (select 1 from cron.job where jobname = 'nutri-papers-jstage-daily');
select cron.schedule('nutri-papers-jstage-daily', '25 19 * * *', $cron$
  select net.http_post(
    url := 'https://gyvthlwsicjhrmszkvdc.supabase.co/functions/v1/nutri-papers',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-key', (select decrypted_secret from vault.decrypted_secrets where name = 'nutri_cron_key')),
    body := '{"source":"jstage","days":30}'::jsonb,
    timeout_milliseconds := 150000
  );
$cron$);
