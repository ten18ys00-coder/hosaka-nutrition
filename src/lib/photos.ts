// 舌の写真の保存
// ・独立アプリ版：Supabase の非公開の保存場所（nutri-photos）。ほさか整骨院のアカウントだけが読み書きできる
// ・claude.ai 版・端末保存：写真（縮小版）を記録の中にそのまま入れる
import { IS_WEB } from '../config';
import { supabase } from '../store/supabase';

const BUCKET = 'nutri-photos';
const cache = new Map<string, string>();

/** 写真を縮小して JPEG の data URL にする（長辺 maxSide px） */
export async function fileToDataUrl(file: Blob, maxSide = 1280, quality = 0.86): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('画像を読み込めませんでした'));
      i.src = url;
    });
    const s = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * s));
    const h = Math.max(1, Math.round(img.naturalHeight * s));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) throw new Error('この端末では画像を処理できません');
    ctx.drawImage(img, 0, 0, w, h);
    return c.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function dataUrlToBlob(d: string): Blob {
  const [head, body] = d.split(',');
  const mime = /data:([^;]+)/.exec(head)?.[1] ?? 'image/jpeg';
  const bin = atob(body);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('読み込めませんでした'));
    r.readAsDataURL(b);
  });
}

export const isStoredRef = (ref: string | null | undefined) => !!ref && ref.startsWith('sb:');

/** 保存して、記録に入れる参照を返す。data URL 以外（保存済み）はそのまま返す */
export async function storePhoto(ref: string | null, path: string): Promise<string | null> {
  if (!ref || !ref.startsWith('data:')) return ref;
  if (!IS_WEB) {
    // claude.ai 版：記録が重くならないよう小さめにして記録の中へ
    return ref.length > 180_000 ? await fileToDataUrl(dataUrlToBlob(ref), 720, 0.8) : ref;
  }
  const blob = dataUrlToBlob(ref);
  const { error } = await supabase().storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', upsert: true, cacheControl: '3600' });
  if (error) throw new Error(`写真を保存できませんでした（${error.message}）`);
  const out = `sb:${path}`;
  cache.set(out, ref);
  return out;
}

/** 表示用の data URL（印刷・画像づくりでも期限切れにならないよう data URL で返す） */
export async function loadPhoto(ref: string | null | undefined): Promise<string | null> {
  if (!ref) return null;
  if (ref.startsWith('data:')) return ref;
  if (!ref.startsWith('sb:')) return null;
  const hit = cache.get(ref);
  if (hit) return hit;
  const { data, error } = await supabase().storage.from(BUCKET).download(ref.slice(3));
  if (error || !data) throw new Error('写真を読み込めませんでした');
  const d = await blobToDataUrl(data);
  cache.set(ref, d);
  return d;
}

export async function deletePhotos(refs: (string | null | undefined)[]) {
  const paths = refs.filter((r): r is string => isStoredRef(r)).map((r) => r.slice(3));
  refs.forEach((r) => r && cache.delete(r));
  if (!paths.length || !IS_WEB) return;
  await supabase().storage.from(BUCKET).remove(paths);
}

/** 患者さんの写真をまとめて削除（患者情報の削除時） */
export async function deletePatientPhotos(patientId: string) {
  if (!IS_WEB) return;
  const dir = `tongue/${patientId}`;
  const { data } = await supabase().storage.from(BUCKET).list(dir, { limit: 1000 });
  const paths = (data ?? []).map((o) => `${dir}/${o.name}`);
  if (paths.length) await supabase().storage.from(BUCKET).remove(paths);
}
