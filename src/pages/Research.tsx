// 研究ノート：論文を毎日自動で集め、週1回 日本語の要点をつける（院内の勉強・参考用）
import React, { useMemo, useState } from 'react';
import { BookMarked, ExternalLink, EyeOff, Loader2, Plus, RefreshCw, Search, Star } from 'lucide-react';
import type { NutrientKey, Paper, PaperMeta, PaperTopic } from '../types';
import { uid, useStore } from '../store/store';
import { useNav } from '../components/nav';
import { Badge, Button, Card, EmptyState, Field, Modal, Notice, PageHeader, Select, Tabs, TextArea, TextInput, cx, useToast } from '../components/ui';
import { DEFAULT_TOPICS, JSTAGE_NOTE, JSTAGE_URL, RESEARCH_NOTE, SOURCE_NOTE, STUDY_TYPES } from '../data/papers';
import { NUTRIENT_MAP } from '../data/nutrients';
import { IS_WEB } from '../config';

type Tab = 'list' | 'starred' | 'topics';

/** テーマから、関係する栄養素・目的を引く */
export function useTopicIndex() {
  const { paperTopics } = useStore();
  return useMemo(() => {
    const m = new Map<string, { label: string; nutrients: NutrientKey[]; purposes: string[] }>();
    for (const t of paperTopics) {
      const d = DEFAULT_TOPICS.find((x) => x.id === t.id);
      m.set(t.id, { label: t.label, nutrients: (t.nutrients ?? d?.nutrients ?? []) as NutrientKey[], purposes: (t.purposes ?? d?.purposes ?? []) as string[] });
    }
    return m;
  }, [paperTopics]);
}

/** 論文の並び：★→日本語のまとめあり→研究の信頼度→新しさ */
export function scorePaper(p: Paper) {
  return (p.starred ? 100 : 0) + (p.status === 'summarized' ? 20 : p.status === 'titled' ? 5 : 0) + (p.rank ?? 1) * 3 + (p.featured ? 10 : 0);
}

export function StudyBadge({ p }: { p: Paper }) {
  const st = STUDY_TYPES[p.study_type] ?? STUDY_TYPES.other;
  return <Badge tone={st.tone} icon={false}>{st.short}</Badge>;
}

const isJ = (p: Paper) => p.source === 'J-STAGE';
const openLabel = (p: Paper) => (isJ(p) ? 'J-STAGEで開く（要旨あり）' : 'PubMedで開く');

/** J-STAGE の利用条件どおりの表示（Powered by J-STAGE とリンク） */
export function PoweredByJstage({ className = '' }: { className?: string }) {
  return <a href={JSTAGE_URL} target="_blank" rel="noopener noreferrer" className={cx('inline-flex items-center gap-1 text-[11px] text-muted underline', className)}>Powered by J-STAGE<ExternalLink size={11} /></a>;
}

export function PaperCard({ p, compact = false }: { p: Paper; compact?: boolean }) {
  const { save } = useStore();
  const topics = useTopicIndex();
  const [open, setOpen] = useState(false);
  const set = (x: Partial<Paper>) => save('papers', { ...p, ...x });
  const st = STUDY_TYPES[p.study_type] ?? STUDY_TYPES.other;
  return (
    <article className={cx('rounded-xl border bg-white px-4 py-3', p.starred ? 'border-amber-300' : 'border-line', p.read && !compact && 'opacity-80')}>
      <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-muted">
        <StudyBadge p={p} />
        <span className={cx('rounded-full px-2 py-0.5 text-[11px]', isJ(p) ? 'bg-rose-50 text-rose-800' : 'bg-slate-100 text-slate-700')}>{isJ(p) ? '日本の論文' : '海外の論文'}</span>
        {p.topics.map((t) => <span key={t} className="rounded-full bg-sage-100 px-2 py-0.5 text-[11px] text-brand">{topics.get(t)?.label ?? t}</span>)}
        {p.open_access && !isJ(p) && <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] text-sky-800">全文無料</span>}
        <span className="num">{p.pub_date}</span>
        <span className="truncate">{p.journal}</span>
      </div>
      <h3 className="mt-1.5 text-[15px] font-bold leading-snug text-ink">
        {p.title_ja || p.title}
        {!p.summary_ja?.length && !compact && <span className="ml-2 align-middle text-[11px] font-normal text-muted">（{isJ(p) || p.title_ja ? '要点' : '日本語のまとめ'}は週1回つきます）</span>}
      </h3>
      {p.title_ja && p.title_ja !== p.title && <p className="mt-0.5 text-[12px] leading-snug text-muted">{p.title}</p>}
      {isJ(p) && p.title_en && !compact && <p className="mt-0.5 text-[12px] leading-snug text-muted">{p.title_en}</p>}
      {!!p.summary_ja?.length && (
        <ul className="mt-2 list-disc space-y-0.5 pl-5 text-[14px] text-ink">{p.summary_ja.map((x, i) => <li key={i}>{x}</li>)}</ul>
      )}
      {p.clinical_ja && <p className="mt-2 rounded-lg bg-brand-50 px-3 py-2 text-[13px] text-ink"><b className="text-brand">現場での使い方：</b>{p.clinical_ja}</p>}
      {p.caution_ja && <p className="mt-1.5 text-[12px] text-amber-800"><b>注意：</b>{p.caution_ja}</p>}
      {!compact && (
        <>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Button size="sm" variant={p.starred ? 'primary' : 'secondary'} icon={<Star size={15} className={p.starred ? 'fill-current' : ''} />} onClick={() => set({ starred: !p.starred, read: true })}>{p.starred ? '指導に使える（登録済み）' : '指導に使える'}</Button>
            <Button size="sm" variant="ghost" onClick={() => set({ read: !p.read })}>{p.read ? '未読に戻す' : '既読にする'}</Button>
            <Button size="sm" variant="ghost" icon={<EyeOff size={15} />} onClick={() => set({ hidden: !p.hidden })}>{p.hidden ? '表示に戻す' : '関係ないので隠す'}</Button>
            <a href={p.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-2 text-[13px] text-brand underline">{openLabel(p)}<ExternalLink size={13} /></a>
            {p.doi && !isJ(p) && <a href={`https://doi.org/${p.doi}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-2 text-[13px] text-brand underline">論文のページ<ExternalLink size={13} /></a>}
          </div>
          {p.abstract && (
            <details className="mt-2 text-[13px]" open={open} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
              <summary className="cursor-pointer text-muted">原文の要旨（英語）・研究の種類について</summary>
              <p className="mt-1 text-[12px] text-muted">{st.label}：{st.note}</p>
              <p className="mt-1 whitespace-pre-wrap leading-relaxed text-ink">{p.abstract}</p>
              {p.authors && <p className="mt-1 text-[12px] text-muted">{p.authors}</p>}
            </details>
          )}
          {isJ(p) && (
            <p className="mt-2 flex flex-wrap items-center gap-x-3 text-[12px] text-muted">
              <span>{st.label}：{st.note}</span>{p.authors && <span>{p.authors} ほか</span>}<PoweredByJstage />
            </p>
          )}
        </>
      )}
      {compact && (
        <p className="mt-1 flex flex-wrap items-center gap-x-3">
          <a href={p.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[12px] text-brand underline">{openLabel(p)}<ExternalLink size={12} /></a>
          {isJ(p) && <PoweredByJstage />}
        </p>
      )}
    </article>
  );
}

/** 栄養素・目的・テーマに関係する論文（辞典や指導の画面に出す小さな一覧） */
export function RelatedPapers({ nutrient, purposes, topicIds, limit = 3, title = '関係する最新の研究' }: { nutrient?: NutrientKey; purposes?: string[]; topicIds?: string[]; limit?: number; title?: string }) {
  const { papers } = useStore();
  const topics = useTopicIndex();
  const { go } = useNav();
  const list = papers.filter((p) => !p.hidden && p.status !== 'new' && p.topics.some((t) => {
    const ti = topics.get(t);
    if (topicIds?.includes(t)) return true;
    if (nutrient && ti?.nutrients.includes(nutrient)) return true;
    if (purposes?.length && ti?.purposes.some((x) => purposes.includes(x))) return true;
    return false;
  })).sort((a, b) => scorePaper(b) - scorePaper(a) || (b.pub_date || '').localeCompare(a.pub_date || '')).slice(0, limit);
  if (!list.length) return null;
  return (
    <section className="rounded-xl border border-line bg-beige-50 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-[15px] font-bold text-brand"><BookMarked size={17} />{title}</h3>
        <Button size="sm" variant="ghost" onClick={() => go('research', { sub: nutrient ? `n:${nutrient}` : undefined })}>研究ノートへ</Button>
      </div>
      <div className="space-y-2">{list.map((p) => <PaperCard key={p.id} p={p} compact />)}</div>
      <p className="mt-2 text-[11px] text-muted">院内の参考用です。患者さんへの説明に使うときは内容を確認してから。</p>
    </section>
  );
}

function TopicEditor({ t, onClose }: { t: PaperTopic | null; onClose: () => void }) {
  const { save } = useStore();
  const toast = useToast();
  const [v, setV] = useState<PaperTopic>(t ?? { id: uid('tp'), created_at: '', updated_at: '', label: '', query: '', ja: [], enabled: true, evidence: 'high' });
  const [ja, setJa] = useState((t?.ja ?? []).join('\n'));
  const jaList = ja.split('\n').map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const [touched, setTouched] = useState(false);
  const errs: string[] = [];
  if (!v.label.trim()) errs.push('テーマ名を入力してください');
  if (!v.query.trim()) errs.push('検索する言葉（英語）を入力してください');
  if (v.query.length > 600) errs.push('検索式は600文字以内');
  if (jaList.length > 6) errs.push('日本語の検索語は6行まで');
  if (jaList.some((x) => x.length > 40)) errs.push('日本語の検索語は1行40文字まで');
  return (
    <Modal open onClose={onClose} title={t ? 'テーマを編集' : 'テーマを追加'} footer={<><Button onClick={onClose}>キャンセル</Button><Button variant="primary" onClick={async () => { setTouched(true); if (errs.length) return; await save('paper_topics', { ...v, ja: jaList }, '研究ノートのテーマを保存'); toast('保存しました。次の自動収集から反映されます'); onClose(); }}>保存する</Button></>}>
      <div className="space-y-3">
        <Field label="テーマ名" required><TextInput value={v.label} onChange={(e) => setV({ ...v, label: e.target.value })} placeholder="例：膝の痛みと食事" /></Field>
        <Field label="検索する言葉（英語・PubMedの書き方）" required hint={'例：("knee osteoarthritis") AND (diet OR nutrition OR "vitamin D")。分からなければ日本語で書いて、Claudeに英語の検索式に直してもらってください。'}>
          <TextArea value={v.query} onChange={(e) => setV({ ...v, query: e.target.value })} rows={3} />
        </Field>
        <Field label="日本語の検索語（J-STAGE・日本の論文用）" hint="1行に1つ。スペースで区切ると「両方を含む」になります（例：膝関節症 栄養）。空欄なら日本の論文は集めません。">
          <TextArea value={ja} onChange={(e) => setJa(e.target.value)} rows={3} placeholder={'膝関節症 栄養\n変形性膝関節症 食事'} />
        </Field>
        <Field label="集める研究（PubMed）"><Select value={v.evidence ?? 'high'} onChange={(e) => setV({ ...v, evidence: e.target.value as PaperTopic['evidence'] })}>
          <option value="high">信頼度の高い研究を中心に（メタ分析・RCT・コホート・総説など）</option>
          <option value="all">すべて（件数が多くなります）</option>
        </Select></Field>
        {touched && errs.length > 0 && <Notice tone="alert">{errs.join('／')}</Notice>}
      </div>
    </Modal>
  );
}

function TopicsTab() {
  const { paperTopics, papers, save, remove } = useStore();
  const [edit, setEdit] = useState<PaperTopic | null | 'new'>(null);
  return (
    <div className="space-y-4">
      <Notice tone="info">毎日 朝4時10分ごろに海外の論文（PubMed）、4時25分ごろに日本の論文（J-STAGE）を、ここにあるテーマで自動で集めます。テーマの変更は次の収集から反映されます。</Notice>
      <Button variant="primary" icon={<Plus size={17} />} onClick={() => setEdit('new')}>テーマを追加</Button>
      <ul className="space-y-2">
        {paperTopics.map((t) => (
          <li key={t.id} className="rounded-xl border border-line bg-white px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-ink">{t.label}<span className="ml-2 text-[12px] font-normal text-muted">{papers.filter((p) => p.topics.includes(t.id)).length}件</span></span>
              <span className="flex flex-wrap gap-1.5">
                <Button size="sm" variant={t.enabled === false ? 'secondary' : 'ghost'} onClick={() => save('paper_topics', { ...t, enabled: t.enabled === false })}>{t.enabled === false ? '再開する' : '止める'}</Button>
                <Button size="sm" variant="ghost" onClick={() => setEdit(t)}>編集</Button>
                <Button size="sm" variant="ghost" onClick={() => remove('paper_topics', t.id, 'テーマを削除')}>削除</Button>
              </span>
            </div>
            <p className="mt-1 break-all font-mono text-[11px] text-muted">{t.query}</p>
            <p className="mt-1 text-[12px] text-muted">日本語：{t.ja?.length ? t.ja.join('／') : <span className="text-amber-800">なし（日本の論文は集めません）</span>}</p>
            {t.enabled === false && <Badge tone="muted">停止中</Badge>}
          </li>
        ))}
      </ul>
      {edit && <TopicEditor t={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

function LastRun({ label, m, at }: { label: string; m: PaperMeta | null; at: string }) {
  return (
    <p className="text-[13px] leading-snug"><span className="mr-1 text-[11px] text-muted">{label}</span>
      {m?.last_run ? <><b>{new Date(m.last_run).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</b><span className="ml-1 text-[11px] text-muted">{m.added ?? 0}件</span></> : <span className="text-[11px] text-muted">毎日 {at}ごろ</span>}
    </p>
  );
}

export default function ResearchPage() {
  const { papers, paperTopics, paperMeta, paperMetaJstage } = useStore();
  const { sub, setSub } = useNav();
  const toast = useToast();
  const tab: Tab = sub === 'starred' ? 'starred' : sub === 'topics' ? 'topics' : 'list';
  const nutrientFilter = sub?.startsWith('n:') ? (sub.slice(2) as NutrientKey) : null;
  const topics = useTopicIndex();
  const [topic, setTopic] = useState('');
  const [type, setType] = useState('');
  const [src, setSrc] = useState<'' | 'PubMed' | 'J-STAGE'>('');
  const [only, setOnly] = useState<'all' | 'ja' | 'unread'>('all');
  const [q, setQ] = useState('');
  const [showHidden, setShowHidden] = useState(false);
  const [limit, setLimit] = useState(30);
  const [busy, setBusy] = useState(false);

  const list = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return papers.filter((p) => {
      if (tab === 'starred' && !p.starred) return false;
      if (!showHidden && p.hidden) return false;
      if (topic && !p.topics.includes(topic)) return false;
      if (nutrientFilter && !p.topics.some((t) => topics.get(t)?.nutrients.includes(nutrientFilter))) return false;
      if (type && p.study_type !== type) return false;
      if (src && (p.source ?? 'PubMed') !== src) return false;
      if (only === 'ja' && p.status === 'new') return false;
      if (only === 'unread' && p.read) return false;
      if (kw && ![p.title, p.title_ja, p.title_en, ...(p.summary_ja ?? []), p.clinical_ja, p.journal].join(' ').toLowerCase().includes(kw)) return false;
      return true;
    });
  }, [papers, tab, showHidden, topic, nutrientFilter, topics, type, src, only, q]);

  const week = papers.filter((p) => (p.created_at || '') >= new Date(Date.now() - 7 * 86400000).toISOString()).length;
  const fetchNow = async () => {
    setBusy(true);
    try {
      const { supabase } = await import('../store/supabase');
      const run = (body: Record<string, unknown>) => supabase().functions.invoke('nutri-papers', { body }).then(({ data, error }) => { if (error) throw error; return (data as { added?: number })?.added ?? 0; });
      const [pm, js] = await Promise.allSettled([run({ days: 14 }), run({ source: 'jstage', days: 30 })]);
      if (pm.status === 'rejected' && js.status === 'rejected') throw pm.reason;
      const part = (r: PromiseSettledResult<number>, name: string) => `${name} ${r.status === 'fulfilled' ? `${r.value}件` : '失敗'}`;
      toast(`新しい論文を集めました（${part(pm, '海外')}・${part(js, '日本')}）`);
    } catch { toast('集められませんでした。時間をおいてお試しください', 'alert'); }
    setBusy(false);
  };

  return (
    <div>
      <PageHeader title="研究ノート" icon={<BookMarked size={26} />} subtitle="栄養・運動器・女性の健康などの新しい論文を毎日自動で集め、週1回 日本語の要点をつけます（院内の勉強・参考用）"
        actions={IS_WEB ? <Button icon={busy ? <Loader2 size={17} className="animate-spin" /> : <RefreshCw size={17} />} disabled={busy} onClick={fetchNow}>今すぐ集める</Button> : undefined} />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-line bg-white px-4 py-3"><p className="text-[12px] text-muted">集めた論文</p><p className="num text-[22px] font-bold">{papers.length}<span className="text-[13px] font-normal text-muted">件</span></p></div>
        <div className="rounded-xl border border-line bg-white px-4 py-3"><p className="text-[12px] text-muted">この1週間で追加</p><p className="num text-[22px] font-bold">{week}<span className="text-[13px] font-normal text-muted">件</span></p></div>
        <div className="rounded-xl border border-line bg-white px-4 py-3"><p className="text-[12px] text-muted">日本語のまとめあり</p><p className="num text-[22px] font-bold">{papers.filter((p) => p.status === 'summarized').length}<span className="text-[13px] font-normal text-muted">件（題名のみ {papers.filter((p) => p.status === 'titled').length}件）</span></p></div>
        <div className="rounded-xl border border-line bg-white px-4 py-3"><p className="text-[12px] text-muted">最後の自動収集</p><LastRun label="海外" m={paperMeta} at="4:10" /><LastRun label="日本" m={paperMetaJstage} at="4:25" /></div>
      </div>
      <Tabs<Tab> tabs={[{ key: 'list', label: '論文の一覧', count: papers.filter((p) => !p.hidden).length }, { key: 'starred', label: '★ 指導に使える', count: papers.filter((p) => p.starred).length }, { key: 'topics', label: '集めるテーマ', count: paperTopics.filter((t) => t.enabled !== false).length }]} value={tab} onChange={(t) => setSub(t === 'list' ? null : t)} />
      <div className="mt-4">
        {tab === 'topics' ? <TopicsTab /> : (
          <div className="space-y-4">
            <Card>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1fr_180px_180px_150px_150px]">
                <label className="relative block"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="言葉で探す（日本語・英語）" className="pl-9" aria-label="論文を探す" /></label>
                <Select value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="テーマ"><option value="">すべてのテーマ</option>{paperTopics.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</Select>
                <Select value={type} onChange={(e) => setType(e.target.value)} aria-label="研究の種類"><option value="">すべての種類</option>{Object.entries(STUDY_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select>
                <Select value={src} onChange={(e) => setSrc(e.target.value as typeof src)} aria-label="論文の出どころ"><option value="">海外と日本</option><option value="PubMed">海外の論文（PubMed）</option><option value="J-STAGE">日本の論文（J-STAGE）</option></Select>
                <Select value={only} onChange={(e) => setOnly(e.target.value as typeof only)} aria-label="表示"><option value="all">すべて</option><option value="ja">日本語のまとめあり</option><option value="unread">未読だけ</option></Select>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-[13px]">
                {nutrientFilter && <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-brand">栄養素：{NUTRIENT_MAP[nutrientFilter]?.name}<button type="button" className="ml-1 underline" onClick={() => setSub(null)}>解除</button></span>}
                <label className="inline-flex items-center gap-1.5 text-muted"><input type="checkbox" checked={showHidden} onChange={(e) => setShowHidden(e.target.checked)} />隠した論文も表示</label>
                <span className="text-muted">{list.length}件</span>
              </div>
            </Card>
            {list.length === 0 ? (
              <EmptyState icon={<BookMarked size={32} />} title={papers.length ? '条件に合う論文はありません' : 'まだ論文がありません'}>
                {papers.length ? '条件を変えてみてください。' : IS_WEB ? '毎日朝4時10分ごろに自動で集まります。「今すぐ集める」でもすぐに集められます。' : 'この画面は見本版のため、論文は院のスマホで使うWeb版で集まります。'}
              </EmptyState>
            ) : (
              <div className="space-y-3">
                {list.slice(0, limit).map((p) => <PaperCard key={p.id} p={p} />)}
                {list.length > limit && <Button onClick={() => setLimit(limit + 30)}>もっと見る（残り{list.length - limit}件）</Button>}
              </div>
            )}
            <Notice tone="muted">{RESEARCH_NOTE}</Notice>
            <p className="text-[12px] text-muted">{SOURCE_NOTE}{JSTAGE_NOTE}</p>
            <PoweredByJstage className="text-[12px]" />
          </div>
        )}
      </div>
    </div>
  );
}
