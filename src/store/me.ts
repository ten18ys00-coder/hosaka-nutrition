// 患者さん本人のスマホ用：記録リンク（トークン）で、自分の周期記録だけを読み書きする
import type { CycleLog, CycleProfile } from '../types';
import { supabase } from './supabase';

const TOKEN_KEY = 'hosaka-me-token';
const TOKEN_RE = /^[A-Za-z0-9_-]{24,64}$/;

export interface MeData {
  label: string;
  logs: CycleLog[];
  profile: CycleProfile | null;
  clinic: string;
  today: string;
  age: number | null;
}

export interface MeApi {
  mode: 'patient' | 'staff';
  load(): Promise<MeData | null>;
  save(date: string, data: Partial<CycleLog>): Promise<void>;
  clear(date: string): Promise<void>;
  saveProfile(p: Partial<CycleProfile>): Promise<void>;
}

/** URLの #me=トークン を読む。ホーム画面から開いたとき用に端末にも覚えておく */
export function readMeToken(): string | null {
  try {
    const m = window.location.hash.match(/^#me=([A-Za-z0-9_-]+)/);
    if (m && TOKEN_RE.test(m[1])) {
      localStorage.setItem(TOKEN_KEY, m[1]);
      return m[1];
    }
    const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
    if (standalone && !window.location.hash) {
      const t = localStorage.getItem(TOKEN_KEY);
      if (t && TOKEN_RE.test(t)) return t;
    }
  } catch { /* noop */ }
  return null;
}

export function forgetMeToken() {
  try { localStorage.removeItem(TOKEN_KEY); } catch { /* noop */ }
}

/** 新しい記録リンク用のトークンと、そのSHA-256（DBに保存するのはハッシュだけ） */
export async function newLinkToken(): Promise<{ token: string; hash: string }> {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  const token = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return { token, hash: await sha256Hex(token) };
}

export async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function meLinkUrl(token: string) {
  const u = new URL(window.location.href);
  u.hash = 'me=' + token;
  u.search = '';
  return u.toString();
}

function friendly(e: unknown): Error {
  const msg = (e as { message?: string })?.message ?? String(e);
  if (msg.includes('not_found')) return new Error('このリンクは使えなくなっています。お手数ですが院にお問い合わせください。');
  if (msg.includes('bad_bbt')) return new Error('基礎体温は34〜42℃の範囲で入力してください。');
  if (msg.includes('bad_day')) return new Error('この日付は記録できません（今日から120日前までです）。');
  if (/fetch|network|Failed/i.test(msg)) return new Error('通信できませんでした。電波のよいところでもう一度お試しください。');
  return new Error('保存できませんでした。時間をおいてもう一度お試しください。');
}

export function remoteMeApi(token: string): MeApi {
  const sb = supabase();
  return {
    mode: 'patient',
    async load() {
      const { data, error } = await sb.rpc('nutri_me_view', { p_token: token });
      if (error) throw friendly(error);
      if (!data) return null;
      const d = data as { label: string; logs: CycleLog[]; profile: CycleProfile; clinic: string; today: string; age: number | null };
      return { ...d, profile: d.profile && Object.keys(d.profile).length ? d.profile : null };
    },
    async save(date, data) {
      const { error } = await sb.rpc('nutri_me_save', { p_token: token, p_day: date, p_data: data });
      if (error) throw friendly(error);
    },
    async clear(date) {
      const { error } = await sb.rpc('nutri_me_clear', { p_token: token, p_day: date });
      if (error) throw friendly(error);
    },
    async saveProfile(p) {
      const { error } = await sb.rpc('nutri_me_profile', { p_token: token, p_data: p });
      if (error) throw friendly(error);
    },
  };
}

/** タイミングの記録：このスマホの中だけに保存し、院には送らない */
export function timingKey(scope: string) { return `hosaka-me-timing:${scope}`; }
export function loadTiming(scope: string): string[] {
  try { const v = JSON.parse(localStorage.getItem(timingKey(scope)) ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; }
}
export function saveTiming(scope: string, days: string[]) {
  try { localStorage.setItem(timingKey(scope), JSON.stringify([...new Set(days)].sort().slice(-400))); } catch { /* noop */ }
}
