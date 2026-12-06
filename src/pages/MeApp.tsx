// 患者さん本人のスマホで使う「周期ノート」（院内画面からは見本・代理入力としても開ける）
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, HeartHandshake, LineChart as LineIcon, Loader2, PenLine, Settings, ShieldCheck } from 'lucide-react';
import type { CycleLog, CycleProfile } from '../types';
import { NOT_TREATMENT, PARTNER_CHECKS, PRECONCEPTION_CHECKS, PRECONCEPTION_FOOD_TIPS, PREDICT_NOTE, FOLATE_SOURCE, type CheckItem } from '../data/cycle';
import { addDays } from '../data/condition';
import { cycleMessages, cycleStatus } from '../lib/cycle';
import { todayStr } from '../lib/calc';
import { forgetMeToken, loadTiming, saveTiming, type MeApi, type MeData } from '../store/me';
import { BbtChart, BbtLegend, CycleCalendar, CycleDayForm, CycleTable, StatusLine, dayFromLog, emptyDay, isEmptyDay, mdj, Pick, type DayValue } from '../components/cycle';
import { Button, Notice, cx } from '../components/ui';

type Tab = 'today' | 'calendar' | 'graph' | 'support' | 'settings';

function Box({ title, children, className }: { title?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cx('rounded-2xl border border-line bg-white p-4', className)}>
      {title && <h2 className="mb-3 text-[16px] font-bold text-ink">{title}</h2>}
      {children}
    </section>
  );
}

function Checklist({ items, value, onChange }: { items: CheckItem[]; value: Record<string, boolean>; onChange: (v: Record<string, boolean>) => void }) {
  const groups = [...new Set(items.map((i) => i.group))];
  return (
    <div className="space-y-3">
      {groups.map((g) => (
        <div key={g}>
          <p className="mb-1 text-[12px] font-bold text-muted">{g}</p>
          <ul className="space-y-1.5">
            {items.filter((i) => i.group === g).map((it) => (
              <li key={it.key}>
                <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-line px-3 py-2">
                  <input type="checkbox" className="mt-1 h-5 w-5 accent-[#214d3d]" checked={!!value[it.key]} onChange={(e) => onChange({ ...value, [it.key]: e.target.checked })} />
                  <span><span className="text-[14px] text-ink">{it.label}</span>{it.note && <span className="block text-[12px] text-muted">{it.note}</span>}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function MeApp({ api, title = '周期ノート', onClose }: { api: MeApi; title?: string; onClose?: () => void }) {
  const [data, setData] = useState<MeData | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'gone' | 'error'>('loading');
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('today');
  const [msg, setMsg] = useState<{ tone: 'good' | 'alert'; text: string } | null>(null);
  const today = data?.today ?? todayStr();
  const [date, setDate] = useState(today);
  const [draft, setDraft] = useState<DayValue>(emptyDay());
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const scope = data?.label ? `${api.mode}:${data.label}` : api.mode;
  const [timing, setTiming] = useState<string[]>([]);
  const patientMode = api.mode === 'patient';

  // 院内（代理入力）では保存のたびに api が新しくなるため、常に最新の api で読み直す
  const apiRef = useRef(api);
  apiRef.current = api;
  const reload = useCallback(async () => {
    try {
      const d = await apiRef.current.load();
      if (!d) { setState('gone'); return; }
      setData(d); setState('ready');
    } catch (e) { setError((e as Error).message); setState('error'); }
  }, []);
  useEffect(() => { reload(); }, [reload, api]);
  useEffect(() => { if (patientMode) setTiming(loadTiming(scope)); }, [scope, patientMode]);
  useEffect(() => { if (data) setDate((d) => (d > data.today ? data.today : d)); }, [data?.today]); // eslint-disable-line react-hooks/exhaustive-deps

  const logs = useMemo(() => data?.logs ?? [], [data]);
  const profile = data?.profile ?? null;
  const conceive = profile?.goal === 'conceive';
  const st = useMemo(() => cycleStatus(logs, profile, today), [logs, profile, today]);
  const messages = useMemo(() => cycleMessages(st, logs, profile, today, data?.age ?? null), [st, logs, profile, today, data?.age]);
  const logOf = (d: string) => logs.find((l) => l.date === d);
  const lastBbt = [...logs].filter((l) => l.bbt != null && l.date < date).sort((a, b) => b.date.localeCompare(a.date))[0]?.bbt ?? null;

  useEffect(() => { setDraft(dayFromLog(logOf(date))); setDirty(false); }, [date, data]); // eslint-disable-line react-hooks/exhaustive-deps

  const flash = (tone: 'good' | 'alert', text: string) => { setMsg({ tone, text }); window.setTimeout(() => setMsg(null), 3500); };

  const save = async () => {
    if (!data) return;
    setSaving(true);
    try {
      if (isEmptyDay(draft)) { if (logOf(date)) await api.clear(date); }
      else {
        const payload: Partial<CycleLog> = {};
        (Object.keys(draft) as (keyof DayValue)[]).forEach((k) => {
          const v = draft[k];
          if (v === '' || v == null || (Array.isArray(v) && !v.length)) return;
          (payload as Record<string, unknown>)[k] = v;
        });
        await api.save(date, payload);
      }
      await reload();
      setDirty(false);
      flash('good', `${mdj(date)}の記録を保存しました`);
    } catch (e) { flash('alert', (e as Error).message); }
    setSaving(false);
  };

  const saveProfile = async (p: Partial<CycleProfile>) => {
    try { await api.saveProfile(p); await reload(); flash('good', '保存しました'); } catch (e) { flash('alert', (e as Error).message); }
  };

  const toggleTiming = (on: boolean) => {
    const next = on ? [...timing, date] : timing.filter((d) => d !== date);
    setTiming(next); saveTiming(scope, next);
  };

  if (state === 'loading') return <div className="grid min-h-[60vh] place-items-center text-muted"><Loader2 className="animate-spin" /></div>;
  if (state === 'gone' || state === 'error') {
    return (
      <div className="mx-auto max-w-md space-y-4 px-4 py-10">
        <Notice tone={state === 'gone' ? 'warn' : 'alert'} title={state === 'gone' ? 'このリンクは使えなくなっています' : '読み込めませんでした'}>
          {state === 'gone' ? 'リンクが停止されたか、URLが正しくありません。お手数ですが、ほさか整骨院にお問い合わせください。' : error}
        </Notice>
        {state === 'error' && <Button variant="primary" onClick={() => { setState('loading'); reload(); }}>もう一度読み込む</Button>}
      </div>
    );
  }

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'today', label: '記録', icon: <PenLine size={20} /> },
    { key: 'calendar', label: 'カレンダー', icon: <CalendarDays size={20} /> },
    { key: 'graph', label: '体温', icon: <LineIcon size={20} /> },
    { key: 'support', label: conceive ? '妊活' : 'サポート', icon: <HeartHandshake size={20} /> },
    { key: 'settings', label: '設定', icon: <Settings size={20} /> },
  ];

  return (
    <div className={cx('mx-auto flex max-w-md flex-col bg-beige-50', patientMode ? 'min-h-[100dvh]' : 'h-full min-h-[640px]')}>
      <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-line bg-white/95 px-4 py-3 backdrop-blur" style={patientMode ? { paddingTop: 'calc(env(safe-area-inset-top) + 12px)' } : undefined}>
        <div className="min-w-0">
          <p className="font-serif text-[18px] font-bold leading-tight text-brand">{title}</p>
          <p className="truncate text-[12px] text-muted">{data?.clinic}{data?.label && `　${data.label}`}</p>
        </div>
        {onClose && <Button size="sm" onClick={onClose}>閉じる</Button>}
      </header>

      <main className="flex-1 space-y-4 px-3 py-4" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 96px)' }}>
        {msg && <div className="fixed inset-x-0 top-16 z-30 mx-auto w-fit max-w-[92%]"><Notice tone={msg.tone}>{msg.text}</Notice></div>}

        {tab === 'today' && (
          <>
            <Box>
              {st.current ? <StatusLine st={st} today={today} conceive={conceive} /> : (
                <div>
                  <p className="text-[16px] font-bold text-ink">はじめに</p>
                  <p className="mt-1 text-[14px] text-muted">いちばん最近の生理が始まった日を選んで、「生理の量」を記録してください。そこから周期を計算します。</p>
                </div>
              )}
              {messages.filter((x) => x.tone !== 'good').slice(0, 2).map((x, i) => <Notice key={i} tone={x.tone} title={x.title} className="mt-3">{x.text}</Notice>)}
            </Box>
            <Box>
              <div className="mb-4 flex items-center justify-between">
                <button type="button" aria-label="前の日" onClick={() => setDate(addDays(date, -1))} className="grid h-11 w-11 place-items-center rounded-xl border border-line"><ChevronLeft size={20} /></button>
                <label className="text-center">
                  <span className="block text-[18px] font-bold text-ink">{date === today ? '今日' : mdj(date)}<span className="ml-1 text-[13px] font-normal text-muted">{date.replace(/-/g, '/')}</span></span>
                  <input type="date" value={date} max={today} min={addDays(today, -120)} onChange={(e) => e.target.value && setDate(e.target.value)} className="mt-1 h-9 rounded-lg border border-line px-2 text-[13px]" aria-label="記録する日" />
                </label>
                <button type="button" aria-label="次の日" disabled={date >= today} onClick={() => setDate(addDays(date, 1))} className="grid h-11 w-11 place-items-center rounded-xl border border-line disabled:opacity-30"><ChevronRight size={20} /></button>
              </div>
              <CycleDayForm key={date + (data?.logs.length ?? 0)} date={date} value={draft} onChange={(v) => { setDraft(v); setDirty(true); }} conceive={conceive} lastBbt={lastBbt}
                timing={patientMode ? timing.includes(date) : undefined} onTiming={patientMode ? toggleTiming : undefined} />
            </Box>
          </>
        )}

        {tab === 'calendar' && (
          <>
            <Box><CycleCalendar logs={logs} st={st} today={today} selected={date} timing={patientMode ? timing : []} showFertile onPick={(d) => { setDate(d); setTab('today'); }} /></Box>
            <p className="px-1 text-[12px] text-muted">{PREDICT_NOTE} 日付を押すと、その日の記録を開きます。</p>
          </>
        )}

        {tab === 'graph' && <GraphTab logs={logs} st={st} />}

        {tab === 'support' && (
          <>
            <Box title="からだのサイン">
              <ul className="space-y-2">{messages.map((x, i) => <li key={i}><Notice tone={x.tone} title={x.title}>{x.text}</Notice></li>)}</ul>
              {!messages.length && <p className="text-sm text-muted">生理を2回以上記録すると、周期のまとめが出ます。</p>}
            </Box>
            <Box title="周期の記録"><CycleTable st={st} /></Box>
            {conceive ? (
              <>
                <Box title="妊活チェック（わたし）"><Checklist items={PRECONCEPTION_CHECKS} value={profile?.checks ?? {}} onChange={(v) => saveProfile({ checks: v })} /></Box>
                <Box title="パートナーのチェック"><p className="mb-2 text-[13px] text-muted">妊活は二人のこと。パートナーと一緒に見てください。</p><Checklist items={PARTNER_CHECKS} value={profile?.partner ?? {}} onChange={(v) => saveProfile({ partner: v })} /></Box>
                <Box title="妊活の食事のポイント">
                  <ul className="list-disc space-y-1 pl-5 text-[14px]">{PRECONCEPTION_FOOD_TIPS.map((t) => <li key={t}>{t}</li>)}</ul>
                  <p className="mt-2 text-[12px] text-muted">{FOLATE_SOURCE}</p>
                </Box>
              </>
            ) : (
              <Box title="生理と上手につきあうために">
                <ul className="list-disc space-y-1 pl-5 text-[14px]">
                  <li>生理中は鉄が失われます。赤身の肉・魚・あさり・青菜・大豆製品を意識して</li>
                  <li>体を冷やさない（湯船・温かい汁物）。冷えは生理痛を強く感じさせることがあります</li>
                  <li>睡眠とストレスは周期の乱れに影響します</li>
                  <li>痛みが強い・量が多い・周期が乱れるときは、我慢せず婦人科へ</li>
                </ul>
              </Box>
            )}
            <p className="px-1 text-[12px] text-muted">{NOT_TREATMENT}</p>
          </>
        )}

        {tab === 'settings' && (
          <>
            <Box title="記録の目的">
              <Pick label="記録の目的" cols="grid-cols-2" options={[{ key: 'track', label: '体調管理・生理の記録' }, { key: 'conceive', label: '妊娠を希望している' }]} value={profile?.goal ?? 'track'} onChange={(v) => saveProfile({ goal: (v || 'track') as CycleProfile['goal'] })} />
              {conceive && (
                <label className="mt-3 block">
                  <span className="mb-1 block text-sm text-muted">妊活を始めた時期</span>
                  <input type="month" value={profile?.trying_since ?? ''} max={today.slice(0, 7)} onChange={(e) => saveProfile({ trying_since: e.target.value || null })} className="h-11 rounded-xl border border-sage-200 px-3" />
                </label>
              )}
            </Box>
            <Box title="いつもの周期（記録が少ないあいだの目安）">
              <Pick label="いつもの周期" cols="grid-cols-3" options={['26', '28', '30', '32', '35'].map((n) => ({ key: n, label: `${n}日くらい` }))} value={profile?.cycle_len_hint ? String(profile.cycle_len_hint) : ''} onChange={(v) => saveProfile({ cycle_len_hint: v ? Number(v) : null })} />
              <p className="mt-2 text-[12px] text-muted">生理を2回以上記録すると、記録から計算した周期を使います。</p>
            </Box>
            <Box title={<span className="flex items-center gap-1.5"><ShieldCheck size={18} />記録について</span>}>
              <ul className="list-disc space-y-1 pl-5 text-[13px] text-ink">
                <li>記録は {data?.clinic} の担当者だけが見られます。</li>
                <li>タイミングの記録は、このスマホの中だけに保存され、院には送られません。</li>
                <li>{PREDICT_NOTE}</li>
                <li>{NOT_TREATMENT}</li>
              </ul>
              <p className="mt-3 text-[13px] text-muted">ホーム画面に追加すると、アプリのように開けます（iPhone：共有ボタン →「ホーム画面に追加」）。</p>
              {patientMode && (
                <Button className="mt-3" variant="danger" onClick={() => { if (window.confirm('このスマホから記録用リンクを外しますか？（記録は消えません。もう一度使うには院のリンクが必要です）')) { forgetMeToken(); window.location.hash = ''; window.location.reload(); } }}>このスマホから外す</Button>
              )}
            </Box>
          </>
        )}
      </main>

      {tab === 'today' && dirty && (
        <div className="fixed inset-x-0 z-20 mx-auto max-w-md px-3" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 72px)' }}>
          <Button variant="primary" className="h-12 w-full text-[16px] shadow-lg" disabled={saving} onClick={save}>{saving ? '保存中…' : `${date === today ? '今日' : mdj(date)}の記録を保存`}</Button>
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto grid max-w-md grid-cols-5 border-t border-line bg-white" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }} aria-label="メニュー">
        {tabs.map((t) => (
          <button key={t.key} type="button" onClick={() => setTab(t.key)} aria-current={tab === t.key ? 'page' : undefined}
            className={cx('flex h-16 flex-col items-center justify-center gap-0.5 text-[11px]', tab === t.key ? 'font-bold text-brand' : 'text-muted')}>
            {t.icon}{t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}

function GraphTab({ logs, st }: { logs: CycleLog[]; st: ReturnType<typeof cycleStatus> }) {
  const [idx, setIdx] = useState(st.cycles.length - 1);
  const c = st.cycles[Math.max(0, Math.min(idx, st.cycles.length - 1))];
  if (!c) return <Box><p className="text-sm text-muted">生理の開始日を記録すると、周期ごとの基礎体温グラフが見られます。</p></Box>;
  return (
    <Box title="基礎体温">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" aria-label="前の周期" disabled={idx <= 0} onClick={() => setIdx(idx - 1)} className="grid h-10 w-10 place-items-center rounded-lg border border-line disabled:opacity-30"><ChevronLeft size={18} /></button>
        <p className="text-[14px] font-bold">{mdj(c.start)}〜{c.end ? mdj(c.end) : '今'}<span className="ml-1 font-normal text-muted">{c.length ? `（${c.length}日）` : '（進行中）'}</span></p>
        <button type="button" aria-label="次の周期" disabled={idx >= st.cycles.length - 1} onClick={() => setIdx(idx + 1)} className="grid h-10 w-10 place-items-center rounded-lg border border-line disabled:opacity-30"><ChevronRight size={18} /></button>
      </div>
      <BbtChart logs={logs} cycle={c} />
      <BbtLegend cycle={c} />
    </Box>
  );
}
