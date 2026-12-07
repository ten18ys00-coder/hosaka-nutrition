-- HOSAKA Nutrition：舌チェック
-- ・nutri_docs に「舌チェックの記録（tongue_checks）」と「院長が書き換えた見立ての中身（tongue_content）」を追加
-- ・舌の写真は専用の非公開バケット nutri-photos に保存（ほさか整骨院のアカウントだけが読み書き可）
alter table public.nutri_docs drop constraint nutri_docs_collection_check;
alter table public.nutri_docs add constraint nutri_docs_collection_check check (collection in (
  'patients','questionnaires','plans','meal_days','foods','materials','distributions','guidance_docs','progress','products','settings','audit_logs',
  'body_logs','skin_checks','patient_links','cycle_logs','cycle_profiles','tongue_checks','tongue_content'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('nutri-photos', 'nutri-photos', false, 3145728, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do nothing;

create policy nutri_photos_select on storage.objects for select to authenticated
  using (bucket_id = 'nutri-photos' and (select private.nutri_allowed()));
create policy nutri_photos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'nutri-photos' and (select private.nutri_allowed()));
create policy nutri_photos_update on storage.objects for update to authenticated
  using (bucket_id = 'nutri-photos' and (select private.nutri_allowed()))
  with check (bucket_id = 'nutri-photos' and (select private.nutri_allowed()));
create policy nutri_photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'nutri-photos' and (select private.nutri_allowed()));

-- 学習（ネットから集めた提案）：tongue_learn を追加
alter table public.nutri_docs drop constraint nutri_docs_collection_check;
alter table public.nutri_docs add constraint nutri_docs_collection_check check (collection in (
  'patients','questionnaires','plans','meal_days','foods','materials','distributions','guidance_docs','progress','products','settings','audit_logs',
  'body_logs','skin_checks','patient_links','cycle_logs','cycle_profiles','tongue_checks','tongue_content','tongue_learn'));
