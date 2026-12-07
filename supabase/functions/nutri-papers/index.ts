// HOSAKA Nutrition：研究ノートの論文を集める（Europe PMC 経由で PubMed の新着論文を取得）
// 呼び出し：毎日 pg_cron（x-cron-key）／院内スタッフの「今すぐ集める」（ログイン中のJWT）
import { createClient } from 'npm:@supabase/supabase-js@2';
import { XMLParser } from 'npm:fast-xml-parser@4';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-key',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

interface Topic { id: string; label: string; query: string; ja?: string[]; enabled?: boolean; evidence?: 'high' | 'all'; nutrients?: string[]; purposes?: string[]; _deleted?: boolean }

// アプリ側 src/data/papers.ts の DEFAULT_TOPICS と同じ内容
const DEFAULT_TOPICS: Topic[] = [
  { id: 'sports', label: 'スポーツ栄養', ja: ['スポーツ 栄養', 'アスリート 食事', '競技者 栄養'], query: '"sports nutrition" OR ((athlete* OR "exercise performance") AND (protein OR carbohydrate* OR "energy availability" OR creatine OR hydration))' },
  { id: 'frailty', label: 'サルコペニア・フレイル', ja: ['サルコペニア 栄養', 'フレイル 栄養', '高齢者 たんぱく質'], query: '(sarcopenia OR frailty OR "muscle mass") AND (protein OR nutrition OR "vitamin D" OR "leucine" OR diet)' },
  { id: 'bone', label: '骨の健康・骨粗しょう症', ja: ['骨粗鬆症 栄養', '骨密度 カルシウム', 'ビタミンD 骨'], query: '(osteoporosis OR "bone mineral density" OR "bone health") AND (calcium OR "vitamin D" OR "vitamin K" OR protein OR nutrition OR diet)' },
  { id: 'recovery', label: 'けが・骨折の回復と栄養', ja: ['骨折 栄養', 'リハビリテーション 栄養', '外傷 栄養'], query: '("fracture healing" OR fracture* OR "muscle injury" OR tendinopathy OR "wound healing" OR "sports injury" OR arthroplasty OR immobili*) AND (nutrition* OR dietary OR protein OR collagen OR "vitamin C" OR "vitamin D" OR creatine)' },
  { id: 'pain', label: '痛み・関節と食事', ja: ['腰痛 食事', '膝関節症 栄養', '慢性疼痛 栄養'], query: '("low back pain" OR "chronic pain" OR osteoarthritis OR "neck pain" OR fibromyalgia) AND (diet* OR nutrition* OR "omega-3" OR "vitamin D" OR supplement* OR curcumin OR "body weight")' },
  { id: 'weight', label: '体重管理', ja: ['減量 食事', '肥満 食事', '体重管理 栄養指導'], query: '("weight loss" OR obesity OR overweight OR "weight management") AND (diet* OR "meal timing" OR protein OR "energy restriction" OR "time-restricted eating")' },
  { id: 'sleep', label: '睡眠と食事', ja: ['睡眠 食事', '睡眠 栄養'], query: '(sleep OR insomnia) AND (diet* OR nutrition* OR caffeine OR "meal timing" OR magnesium OR "pre-sleep" OR supplement*)' },
  { id: 'skin', label: '肌と栄養', ja: ['皮膚 栄養', '肌 食事', '皮膚 サプリメント'], query: '("skin aging" OR "skin hydration" OR "skin health" OR wrinkle* OR acne OR "skin elasticity") AND (nutrition* OR diet* OR supplement* OR collagen OR "vitamin C" OR probiotic*)' },
  { id: 'gut', label: '腸・便通', ja: ['便秘 食物繊維', '腸内細菌 食事', '排便 食事'], query: '(constipation OR "bowel habit*" OR "stool frequency" OR "gut microbiota") AND ("dietary fiber" OR "dietary fibre" OR probiotic* OR prebiotic* OR "fermented food*" OR yogurt OR "water intake")' },
  { id: 'hydration', label: '水分補給', ja: ['水分摂取', '脱水 高齢者', '熱中症 水分'], query: '(hydration OR "water intake" OR dehydration OR "fluid intake") AND (athlete* OR "older adults" OR elderly OR cognition OR "kidney stone*" OR exercise)' },
  { id: 'women', label: '女性の健康・妊活', ja: ['月経 栄養', '葉酸 妊娠', '女性アスリート 栄養', '月経前症候群'], query: '(fertility OR infertil* OR preconception OR "menstrual cycle" OR premenstrual OR dysmenorrhea OR "polycystic ovary") AND (nutrition* OR diet* OR "folic acid" OR folate OR iron OR "vitamin D" OR supplement* OR inositol)' },
  { id: 'iron', label: '鉄・貧血', ja: ['鉄欠乏 女性', '貧血 食事', '鉄欠乏 アスリート'], query: '("iron deficiency" OR anemia OR anaemia OR ferritin) AND (women OR athlete* OR adolescent* OR diet* OR "iron supplement*" OR "dietary iron")' },
];

const HIGH_EVIDENCE = '(PUB_TYPE:"Meta-Analysis" OR PUB_TYPE:"Systematic Review" OR PUB_TYPE:"Randomized Controlled Trial" OR PUB_TYPE:"Clinical Trial" OR PUB_TYPE:"Review" OR PUB_TYPE:"Observational Study" OR TITLE:"meta-analysis" OR TITLE:"systematic review" OR TITLE:randomized OR TITLE:randomised OR TITLE:trial OR TITLE:cohort OR TITLE:"umbrella review")';
const NOT_ANIMAL = 'NOT TITLE:(mice OR mouse OR rat OR rats OR murine OR "in vitro" OR zebrafish OR porcine OR bovine OR canine OR dog OR dogs OR cats OR feline OR calves OR cattle OR cows OR poultry OR broiler* OR piglet* OR fish OR protocol OR "network pharmacology" OR cancer OR carcinoma OR tumor OR tumour OR "critically ill" OR "intensive care" OR sickle OR malaria OR HIV)';

function studyType(pubTypes: string[], title: string): { key: string; rank: number } {
  const t = title.toLowerCase();
  const has = (x: string) => pubTypes.some((p) => p.toLowerCase() === x);
  if (has('meta-analysis') || t.includes('meta-analys') || t.includes('umbrella review')) return { key: 'meta', rank: 5 };
  if (has('systematic review') || t.includes('systematic review')) return { key: 'sr', rank: 5 };
  if (has('randomized controlled trial') || /randomi[sz]ed/.test(t)) return { key: 'rct', rank: 4 };
  if (has('clinical trial') || /\btrial\b/.test(t)) return { key: 'trial', rank: 3 };
  if (/cohort|prospective|longitudinal/.test(t) || has('observational study')) return { key: 'cohort', rank: 3 };
  if (/cross-sectional/.test(t)) return { key: 'cross', rank: 2 };
  if (has('review') || has('review-article') || /\breview\b/.test(t)) return { key: 'review', rank: 2 };
  if (has('case reports') || /case report/.test(t)) return { key: 'case', rank: 1 };
  return { key: 'other', rank: 1 };
}

function studyTypeJa(title: string): { key: string; rank: number } {
  if (/メタ(分析|アナリシス|解析)/.test(title)) return { key: 'meta', rank: 5 };
  if (/(系統的|システマティック)\s*レビュー/.test(title)) return { key: 'sr', rank: 5 };
  if (/(症例|一例|1例|２例|2例|⼀例)/.test(title)) return { key: 'case', rank: 1 };
  if (/(ランダム化|無作為化|無作為割付)/.test(title)) return { key: 'rct', rank: 4 };
  if (/(介入研究|介入試験|介入効果|臨床試験|クロスオーバー)/.test(title)) return { key: 'trial', rank: 3 };
  if (/(コホート|縦断|前向き)/.test(title)) return { key: 'cohort', rank: 3 };
  if (/横断/.test(title)) return { key: 'cross', rank: 2 };
  if (/(総説|レビュー|展望|解説)/.test(title)) return { key: 'review', rank: 2 };
  return { key: 'original', rank: 2 };
}
// 学会の発表要旨・動物・人と関係ない分野の雑誌は除く
const NOT_JSTAGE_MATERIAL = /(Supplement|supplement|大会|学術集会|年会|抄録|要旨|講演|プログラム|セミナー|Proceedings|予稿|学会$|ペット|獣医|畜産|家畜|動物|水産|農芸|地理|金融|経済|経営|毒性|薬理)/;
const NOT_JSTAGE_TITLE = /(マウス|ラット|ブタ|ウシ|イヌ|ネコ|鶏|培養細胞|in vitro|がん|癌|腫瘍|演題|血友病|カドミウム|シンポジウム|大会)/;
const NOT_JSTAGE_DOI = /(supplement|suppl|annual|\.0_[A-Z])/i;
// 題名に、そのテーマの日本語の検索語（どれか1語）が入っているものだけ残す
const TITLE_EXTRA: Record<string, string[]> = {
  sports: ['選手', 'ランナー', '運動', 'トレーニング', '競技'], frailty: ['筋', '運動器', 'ビタミン', '低栄養'], bone: ['ビタミン', '骨'],
  recovery: ['骨', 'リハビリ', '運動器', 'けが', '損傷'], pain: ['疼痛', '痛み', '関節', '腰'], weight: ['体重', '肥満', '体組成'],
  sleep: ['睡眠', '夕食', '朝食'], skin: ['皮膚', '肌', '褥瘡', '創傷'], gut: ['腸', '便', '発酵'], hydration: ['水分', '脱水', '暑熱', '飲水'],
  women: ['女性', '女子', '妊娠', '妊活', '不妊', 'プレコンセプション', '産後', '月経', '更年期'], iron: ['鉄', '貧血', 'フェリチン'],
};
const titleHits = (title: string, ja: string[], id: string) =>
  [...ja.flatMap((k) => k.split(/[\s　]+/)), ...(TITLE_EXTRA[id] ?? [])].some((w) => w && title.includes(w));
const decode = (s: string) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
const xml = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_', textNodeName: '#text' });
const txt = (v: unknown): string => {
  if (v == null) return '';
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  if (Array.isArray(v)) return txt(v[0]);
  const o = v as Record<string, unknown>;
  return txt(o.ja ?? o['#text'] ?? o.en ?? o.name ?? o['@_href'] ?? '');
};
const txtEn = (v: unknown): string => (v && typeof v === 'object' && !Array.isArray(v) ? txt((v as Record<string, unknown>).en) : '');

const strip = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const ymd = (d: Date) => d.toISOString().slice(0, 10);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

  // 呼び出し元の確認
  let by = '';
  const cronKey = req.headers.get('x-cron-key');
  if (cronKey) {
    const { data } = await admin.rpc('nutri_cron_ok', { k: cronKey });
    if (data === true) by = '自動';
  }
  if (!by) {
    const auth = req.headers.get('Authorization');
    if (auth && auth !== `Bearer ${ANON_KEY}`) {
      const user = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
      const { data } = await user.rpc('nutri_can_fetch');
      if (data === true) by = '院内';
    }
  }
  if (!by) return json({ error: 'forbidden' }, 403);

  const body = await req.json().catch(() => ({}));
  const days = Math.min(90, Math.max(1, Number(body?.days) || 14));
  const perTopic = Math.min(15, Math.max(1, Number(body?.perTopic) || 6));
  const maxNew = Math.min(150, Math.max(1, Number(body?.maxNew) || 40));
  const to = new Date();
  const from = new Date(to.getTime() - days * 86400000);

  // テーマ（院で編集したものを優先）
  const { data: topicRows } = await admin.from('nutri_docs').select('id,data').eq('collection', 'paper_topics');
  const map = new Map<string, Topic>(DEFAULT_TOPICS.map((t) => [t.id, t]));
  for (const r of topicRows ?? []) map.set(r.id, { ...(map.get(r.id) ?? {}), ...(r.data as Topic), id: r.id });
  const only: string[] | null = Array.isArray(body?.only) ? body.only.map(String) : null;
  const source: 'pubmed' | 'jstage' = body?.source === 'jstage' ? 'jstage' : 'pubmed';
  const topics = [...map.values()].filter((t) => !t._deleted && t.enabled !== false && t.query?.trim() && (!only || only.includes(t.id)));

  const results: { topic: string; found: number; added: number; error?: string }[] = [];
  let added = 0;
  const now = new Date().toISOString();

  const started = Date.now();
  const runTopic = async (t: Topic) => {
    if (added >= maxNew || Date.now() - started > 80000) { results.push({ topic: t.id, found: 0, added: 0, error: 'skipped' }); return; }
    const q = `TITLE_ABS:(${t.query}) AND SRC:MED AND HAS_ABSTRACT:y AND FIRST_PDATE:[${ymd(from)} TO ${ymd(to)}] ${t.evidence === 'all' ? '' : `AND ${HIGH_EVIDENCE}`} ${NOT_ANIMAL}`;
    const url = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(q)}&format=json&resultType=core&pageSize=20&sort=${encodeURIComponent('P_PDATE_D desc')}`;
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'HOSAKA-Nutrition/1.0 (clinic internal research notes)' }, signal: AbortSignal.timeout(60000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const js = await res.json();
      const items = (js?.resultList?.result ?? []) as Record<string, any>[];
      const cands = items.filter((x) => x.pmid).map((x) => {
        const title = strip(String(x.title ?? ''));
        const pubTypes: string[] = x.pubTypeList?.pubType ?? [];
        const st = studyType(pubTypes, title);
        return { x, title, pubTypes, st };
      }).sort((a, b) => b.st.rank - a.st.rank);
      const ids = cands.map((c) => `pmid:${c.x.pmid}`);
      const { data: existing } = ids.length ? await admin.from('nutri_docs').select('id,data').eq('collection', 'papers').in('id', ids) : { data: [] };
      const ex = new Map((existing ?? []).map((r: { id: string; data: Record<string, any> }) => [r.id, r.data]));
      let n = 0;
      for (const c of cands) {
        const id = `pmid:${c.x.pmid}`;
        const old = ex.get(id);
        if (old) {
          const tps: string[] = old.topics ?? [];
          if (!tps.includes(t.id)) await admin.from('nutri_docs').update({ data: { ...old, topics: [...tps, t.id] }, updated_by: by }).eq('collection', 'papers').eq('id', id);
          continue;
        }
        if (n >= perTopic || added >= maxNew) continue;
        const doc = {
          id, source: 'PubMed', pmid: String(c.x.pmid), pmcid: c.x.pmcid ?? null, doi: c.x.doi ?? null,
          title: c.title.slice(0, 600), journal: String(c.x.journalInfo?.journal?.title ?? c.x.journalTitle ?? '').slice(0, 200),
          pub_date: String(c.x.firstPublicationDate ?? c.x.journalInfo?.printPublicationDate ?? '').slice(0, 10), year: Number(c.x.pubYear) || null,
          authors: String(c.x.authorString ?? '').slice(0, 200), abstract: strip(String(c.x.abstractText ?? '')).slice(0, 6000),
          pub_types: c.pubTypes.slice(0, 10), study_type: c.st.key, rank: c.st.rank, open_access: c.x.isOpenAccess === 'Y',
          url: `https://pubmed.ncbi.nlm.nih.gov/${c.x.pmid}/`, topics: [t.id], status: 'new',
          fetched_at: now, fetched_by: by, created_at: now, updated_at: now, created_by: by, updated_by: by,
        };
        const { error } = await admin.from('nutri_docs').insert({ collection: 'papers', id, data: doc, updated_by: by });
        if (!error) { n++; added++; }
      }
      results.push({ topic: t.id, found: items.length, added: n });
    } catch (e) {
      results.push({ topic: t.id, found: 0, added: 0, error: String((e as Error).message ?? e).slice(0, 200) });
    }
  };
  // J-STAGE（日本の論文）：抄録で検索（スペース区切りはAND）。同時アクセスの制限があるため2本ずつ
  const runJstage = async (t: Topic) => {
    let n = 0; let found = 0;
    const errs: string[] = [];
    const yearFrom = new Date(to.getTime() - Math.max(days, 60) * 86400000).getUTCFullYear();
    for (const kw of t.ja ?? []) {
      if (added >= maxNew || n >= perTopic || Date.now() - started > 110000) break;
      const url = `https://api.jstage.jst.go.jp/searchapi/do?service=3&abst=${encodeURIComponent(kw)}&pubyearfrom=${yearFrom}&count=50`;
      try {
        // 混んでいるとき（5xx・同時アクセス超過 ERR_003）は3秒待って1回だけやり直す
        const get = () => fetch(url, { headers: { 'User-Agent': 'HOSAKA-Nutrition/1.0 (clinic internal research notes; Powered by J-STAGE)' }, signal: AbortSignal.timeout(20000) });
        let res = await get();
        let body = res.ok ? await res.text() : '';
        if (!res.ok && res.status >= 500 || body.includes('ERR_003')) { await new Promise((r) => setTimeout(r, 3000)); res = await get(); body = res.ok ? await res.text() : ''; }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const js = xml.parse(body);
        const raw = js?.feed?.entry ?? [];
        const entries = (Array.isArray(raw) ? raw : [raw]) as Record<string, unknown>[];
        found += entries.length;
        const cands = entries.map((e) => {
          const title = decode(strip(txt(e.article_title)));
          const material = txt(e.material_title);
          const doi = txt(e['prism:doi']);
          const link = txt(e.article_link) || txt(e.link);
          const key = doi || link;
          return { e, title, titleEn: strip(txtEn(e.article_title)), material, doi, link, key, updated: txt(e.updated), year: Number(txt(e.pubyear)) || null, st: studyTypeJa(title) };
        }).filter((c) => c.title && c.key && !NOT_JSTAGE_MATERIAL.test(c.material) && !NOT_JSTAGE_TITLE.test(c.title) && !NOT_JSTAGE_DOI.test(c.doi) && titleHits(c.title, t.ja ?? [], t.id))
          .sort((a, b) => b.updated.localeCompare(a.updated) || b.st.rank - a.st.rank);
        const ids = cands.map((c) => `jstage:${c.key}`);
        const { data: existing } = ids.length ? await admin.from('nutri_docs').select('id,data').eq('collection', 'papers').in('id', ids) : { data: [] };
        const ex = new Map((existing ?? []).map((r: { id: string; data: Record<string, any> }) => [r.id, r.data]));
        for (const c of cands) {
          const id = `jstage:${c.key}`;
          const old = ex.get(id);
          if (old) {
            const tps: string[] = old.topics ?? [];
            if (!tps.includes(t.id)) { const d = { ...old, topics: [...tps, t.id] }; ex.set(id, d); await admin.from('nutri_docs').update({ data: d, updated_by: by }).eq('collection', 'papers').eq('id', id); }
            continue;
          }
          if (n >= perTopic || added >= maxNew) break;
          const doc = {
            id, source: 'J-STAGE', pmid: null, doi: c.doi || null, title: c.title.slice(0, 600), title_en: c.titleEn.slice(0, 600) || null,
            journal: c.material.slice(0, 200), pub_date: (c.updated || String(c.year ?? '')).slice(0, 10), year: c.year,
            authors: txt((c.e.author as Record<string, unknown>)?.ja ?? c.e.author).slice(0, 200), abstract: '',
            pub_types: [], study_type: c.st.key, rank: c.st.rank, open_access: true, url: c.link || (c.doi ? `https://doi.org/${c.doi}` : ''),
            topics: [t.id], status: 'new', fetched_at: now, fetched_by: by, created_at: now, updated_at: now, created_by: by, updated_by: by,
          };
          const { error } = await admin.from('nutri_docs').insert({ collection: 'papers', id, data: doc, updated_by: by });
          if (!error) { n++; added++; ex.set(id, doc); }
        }
      } catch (e) {
        errs.push(`${kw}: ${String((e as Error).message ?? e).slice(0, 80)}`);
      }
    }
    results.push({ topic: t.id, found, added: n, ...(errs.length ? { error: errs.join(' / ').slice(0, 200) } : {}) });
  };

  if (source === 'jstage') {
    for (let i = 0; i < topics.length; i += 2) await Promise.all(topics.slice(i, i + 2).map(runJstage));
  } else {
    // 6本ずつ並行で取りに行く（時間切れを防ぐ）
    for (let i = 0; i < topics.length; i += 6) await Promise.all(topics.slice(i, i + 6).map(runTopic));
  }

  const statusId = source === 'jstage' ? 'status_jstage' : 'status';
  const status = { id: statusId, source, last_run: now, by, days, added, topics: results, updated_at: now, created_at: now };
  await admin.from('nutri_docs').upsert({ collection: 'paper_meta', id: statusId, data: status, updated_by: by }, { onConflict: 'collection,id' });
  return json({ ok: true, added, results });
});
