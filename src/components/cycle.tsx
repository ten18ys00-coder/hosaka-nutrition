// 生理周期の共通部品（患者さん用画面と院内画面の両方で使う）
import React, { useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChevronLeft, ChevronRight, Heart, Lock, Minus, Plus } from 'lucide-react';
import type { CycleLog, Flow, Mucus } from '../types';
import { FLOWS, LEVEL4, MOODS, MUCUS, PAIN_LEVELS, SYMPTOMS } from '../data/cycle';
import { addDays, daysBetween } from '../data/condition';
import { dayOfCycle, type Cycle, type CycleStatus } from '../lib/cycle';
import { Button, cx } from './ui';

export const ROSE = '#c45757';
export const FERTILE_BG = '#e2f1e7';
export const OVU = '#2f7a55';
const WEEK = ['日', '月', '火', '水', '木', '金', '土'];
export const mdj = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;

/** 選択ボタン（単一） */
export function Pick<T extends string>({ options, value, onChange, label, cols }: { options: { key: T; label: string }[]; value: T | '' | undefined; onChange: (v: T | '') => void; label: string; cols?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={cx('grid gap-1.5', cols ?? 'grid-cols-2 sm:grid-cols-4')}>
      {options.map((o) => {
        const on = value === o.key;
        return (
          <button key={o.key} type="button" role="radio" aria-checked={on} onClick={() => onChange(on ? '' : o.key)}
            className={cx('min-h-11 rounded-xl border px-2 py-1.5 text-[13px] leading-tight transition', on ? 'border-brand bg-brand-50 font-bold text-brand ring-2 ring-brand-100' : 'border-sage-200 bg-white text-ink')}>{o.label}</button>
        );
      })}
    </div>
  );
}

const opt = (xs: string[]) => xs.map((x, i) => ({ key: String(i), label: x }));

export interface DayValue {
  flow: Flow | ''; pain: number | null; bbt: number | null; symptoms: string[]; mucus: Mucus | ''; lh: 'neg' | 'pos' | '';
  mood: string; sleep_h: number | null; cold: number | null; stress: number | null; supplement: 'yes' | 'no' | ''; pregnancy_test: 'neg' | 'pos' | ''; memo: string;
}
export const emptyDay = (): DayValue => ({ flow: '', pain: null, bbt: null, symptoms: [], mucus: '', lh: '', mood: '', sleep_h: null, cold: null, stress: null, supplement: '', pregnancy_test: '', memo: '' });
export const dayFromLog = (l?: CycleLog): DayValue => ({ ...emptyDay(), ...(l ? {
  flow: l.flow ?? '', pain: l.pain ?? null, bbt: l.bbt ?? null, symptoms: l.symptoms ?? [], mucus: l.mucus ?? '', lh: l.lh ?? '', mood: l.mood ?? '',
  sleep_h: l.sleep_h ?? null, cold: l.cold ?? null, stress: l.stress ?? null, supplement: l.supplement ?? '', pregnancy_test: l.pregnancy_test ?? '', memo: l.memo ?? '',
} : {}) });
export const isEmptyDay = (v: DayValue) => !v.flow && v.pain == null && v.bbt == null && !v.symptoms.length && !v.mucus && !v.lh && !v.mood && v.sleep_h == null && v.cold == null && v.stress == null && !v.supplement && !v.pregnancy_test && !v.memo.trim();

function Section({ title, children, note }: { title: React.ReactNode; children: React.ReactNode; note?: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-[15px] font-bold text-brand">{title}</h3>
      {children}
      {note && <p className="text-[12px] text-muted">{note}</p>}
    </section>
  );
}

/** 1日分の記録フォーム */
export function CycleDayForm({ date, value, onChange, conceive, lastBbt, timing, onTiming }: {
  date: string; value: DayValue; onChange: (v: DayValue) => void; conceive: boolean; lastBbt: number | null;
  timing?: boolean; onTiming?: (on: boolean) => void;
}) {
  const set = <K extends keyof DayValue>(k: K, v: DayValue[K]) => onChange({ ...value, [k]: v });
  const bump = (d: number) => set('bbt', Math.round(((value.bbt ?? lastBbt ?? 36.4) + d) * 100) / 100);
  const [bbtText, setBbtText] = useState(value.bbt != null ? value.bbt.toFixed(2) : '');
  const [lastSeen, setLastSeen] = useState(value.bbt);
  if (value.bbt !== lastSeen) { setLastSeen(value.bbt); setBbtText(value.bbt != null ? value.bbt.toFixed(2) : ''); }
  return (
    <div className="space-y-5" data-date={date}>
      <Section title="生理（出血）">
        <Pick label="生理の量" cols="grid-cols-2" options={FLOWS.map((f) => ({ key: f.key, label: f.short }))} value={value.flow} onChange={(v) => set('flow', v as Flow | '')} />
        {(value.flow && value.flow !== 'spotting') || value.pain != null ? (
          <div>
            <p className="mb-1.5 text-sm text-muted">生理痛</p>
            <Pick label="生理痛" options={opt(PAIN_LEVELS)} value={value.pain == null ? '' : String(value.pain)} onChange={(v) => set('pain', v === '' ? null : Number(v))} />
          </div>
        ) : null}
      </Section>

      <Section title="基礎体温" note="朝、目が覚めたら体を動かす前に、婦人体温計で舌の下で測ります。">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" aria-label="0.05度下げる" onClick={() => bump(-0.05)} className="grid h-12 w-12 place-items-center rounded-xl border border-sage-200 bg-white text-brand"><Minus size={18} /></button>
          <div className="relative">
            <input inputMode="decimal" aria-label="基礎体温" placeholder={lastBbt != null ? lastBbt.toFixed(2) : '36.40'} value={bbtText}
              onChange={(e) => { const t = e.target.value.replace(/[^0-9.]/g, ''); setBbtText(t); const n = Number(t); const ok = t !== '' && !Number.isNaN(n) && n >= 34 && n <= 42; setLastSeen(ok ? n : null); set('bbt', ok ? n : null); }}
              className="num h-12 w-[132px] rounded-xl border border-sage-200 bg-white px-3 pr-8 text-center text-[22px] font-bold text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-100" />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted">℃</span>
          </div>
          <button type="button" aria-label="0.05度上げる" onClick={() => bump(0.05)} className="grid h-12 w-12 place-items-center rounded-xl border border-sage-200 bg-white text-brand"><Plus size={18} /></button>
          {value.bbt != null && <button type="button" className="text-[13px] text-muted underline" onClick={() => set('bbt', null)}>消す</button>}
        </div>
        {bbtText !== '' && value.bbt == null && <p className="text-[13px] text-rose-700">34〜42℃の範囲で入力してください</p>}
      </Section>

      <Section title="からだの様子">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="症状">
          {SYMPTOMS.map((s) => {
            const on = value.symptoms.includes(s);
            return <button key={s} type="button" aria-pressed={on} onClick={() => set('symptoms', on ? value.symptoms.filter((x) => x !== s) : [...value.symptoms, s])}
              className={cx('min-h-10 rounded-full border px-3 text-[13px]', on ? 'border-brand bg-brand-50 font-bold text-brand' : 'border-sage-200 bg-white text-ink')}>{s}</button>;
          })}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><p className="mb-1.5 text-sm text-muted">気分</p><Pick label="気分" cols="grid-cols-3" options={MOODS.map((m) => ({ key: m, label: m }))} value={value.mood} onChange={(v) => set('mood', v)} /></div>
          <div><p className="mb-1.5 text-sm text-muted">冷え</p><Pick label="冷え" options={opt(LEVEL4)} value={value.cold == null ? '' : String(value.cold)} onChange={(v) => set('cold', v === '' ? null : Number(v))} /></div>
          <div><p className="mb-1.5 text-sm text-muted">ストレス</p><Pick label="ストレス" options={opt(LEVEL4)} value={value.stress == null ? '' : String(value.stress)} onChange={(v) => set('stress', v === '' ? null : Number(v))} /></div>
          <div>
            <p className="mb-1.5 text-sm text-muted">睡眠時間</p>
            <Pick label="睡眠時間" cols="grid-cols-3" options={['5', '6', '7', '8', '9'].map((h) => ({ key: h, label: h === '5' ? '5時間以下' : h === '9' ? '9時間以上' : `${h}時間` }))} value={value.sleep_h == null ? '' : String(value.sleep_h)} onChange={(v) => set('sleep_h', v === '' ? null : Number(v))} />
          </div>
        </div>
      </Section>

      <Section title="おりもの・排卵検査薬">
        <Pick label="おりもの" options={MUCUS.map((m) => ({ key: m.key, label: m.label }))} value={value.mucus} onChange={(v) => set('mucus', v as Mucus | '')} />
        {value.mucus === 'eggwhite' && <p className="text-[13px] text-emerald-800">透明でよく伸びるおりものは、排卵が近いサインの一つです。</p>}
        <Pick label="排卵検査薬" cols="grid-cols-3" options={[{ key: 'neg', label: '検査薬：陰性' }, { key: 'pos', label: '検査薬：陽性' }]} value={value.lh} onChange={(v) => set('lh', v as DayValue['lh'])} />
      </Section>

      {conceive && (
        <Section title="妊活">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><p className="mb-1.5 text-sm text-muted">葉酸サプリ</p><Pick label="葉酸サプリ" cols="grid-cols-2" options={[{ key: 'yes', label: '飲んだ' }, { key: 'no', label: '飲んでいない' }]} value={value.supplement} onChange={(v) => set('supplement', v as DayValue['supplement'])} /></div>
            <div><p className="mb-1.5 text-sm text-muted">妊娠検査薬</p><Pick label="妊娠検査薬" cols="grid-cols-2" options={[{ key: 'neg', label: '陰性' }, { key: 'pos', label: '陽性' }]} value={value.pregnancy_test} onChange={(v) => set('pregnancy_test', v as DayValue['pregnancy_test'])} /></div>
          </div>
          {onTiming && (
            <button type="button" aria-pressed={!!timing} onClick={() => onTiming(!timing)}
              className={cx('flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left', timing ? 'border-rose-300 bg-rose-50' : 'border-sage-200 bg-white')}>
              <Heart size={20} className={timing ? 'fill-rose-400 text-rose-500' : 'text-muted'} />
              <span className="min-w-0 flex-1"><span className="block text-[14px] font-bold text-ink">タイミング{timing ? '（記録済み）' : ''}</span>
                <span className="flex items-center gap-1 text-[12px] text-muted"><Lock size={12} />このスマホの中だけに保存され、院には送られません</span></span>
            </button>
          )}
        </Section>
      )}

      <Section title="メモ">
        <textarea value={value.memo} maxLength={500} onChange={(e) => set('memo', e.target.value)} rows={2} placeholder="例：仕事が忙しかった／薬を飲んだ"
          className="w-full rounded-xl border border-sage-200 bg-white px-3 py-2 text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-100" />
      </Section>
    </div>
  );
}

/** 月のカレンダー */
export function CycleCalendar({ logs, st, today, selected, onPick, timing = [], showFertile = true }: {
  logs: CycleLog[]; st: CycleStatus; today: string; selected?: string; onPick?: (d: string) => void; timing?: string[]; showFertile?: boolean;
}) {
  const [ym, setYm] = useState(() => (selected ?? today).slice(0, 7));
  const map = useMemo(() => new Map(logs.map((l) => [l.date, l])), [logs]);
  const first = `${ym}-01`;
  const startDow = new Date(first + 'T00:00:00Z').getUTCDay();
  const nDays = new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(startDow).fill(null), ...Array.from({ length: nDays }, (_, i) => addDays(first, i))];
  while (cells.length % 7) cells.push(null);
  const shift = (n: number) => { const d = new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1 + n, 1)); setYm(d.toISOString().slice(0, 7)); };

  const predictedPeriod = (d: string) => {
    const len = Math.max(3, Math.round(st.avgPeriod ?? 5));
    // 予定日を過ぎている（遅れている）予測は出さない
    const starts = ([st.nextPeriod, ...st.future.map((f) => f.period)].filter(Boolean) as string[]).filter((x) => x >= today);
    return d > today && starts.some((s) => d >= s && daysBetween(s, d) < len);
  };
  const fertile = (d: string) => showFertile && [st.fertile, ...st.future.map((f) => f.fertile)].some((r) => r && d >= r[0] && d <= r[1]);
  const ovu = (d: string) => showFertile && (d === st.ovulation || st.future.some((f) => f.ovulation === d));

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <button type="button" onClick={() => shift(-1)} aria-label="前の月" className="grid h-10 w-10 place-items-center rounded-lg hover:bg-brand-50"><ChevronLeft size={20} /></button>
        <p className="text-[16px] font-bold text-ink">{Number(ym.slice(0, 4))}年{Number(ym.slice(5, 7))}月</p>
        <button type="button" onClick={() => shift(1)} aria-label="次の月" className="grid h-10 w-10 place-items-center rounded-lg hover:bg-brand-50"><ChevronRight size={20} /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[12px] text-muted">{WEEK.map((w, i) => <div key={w} className={i === 0 ? 'text-rose-600' : i === 6 ? 'text-sky-700' : ''}>{w}</div>)}</div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const l = map.get(d);
          const per = l?.flow && l.flow !== 'spotting';
          const flowColor = l?.flow ? FLOWS.find((f) => f.key === l.flow)?.color : undefined;
          const pred = !per && predictedPeriod(d);
          const fer = !per && fertile(d);
          return (
            <button key={d} type="button" onClick={() => onPick?.(d)} disabled={!onPick || d > today}
              aria-label={`${mdj(d)}${per ? ' 生理' : ''}${pred ? ' 生理予定' : ''}${fer ? ' 妊娠しやすい時期' : ''}`}
              className={cx('relative flex aspect-square min-h-11 flex-col items-center justify-start rounded-lg border pt-1 text-[13px] transition disabled:cursor-default',
                selected === d ? 'border-brand ring-2 ring-brand-100' : 'border-transparent',
                d === today && 'font-bold')}
              style={{ background: per ? flowColor : fer ? FERTILE_BG : undefined, color: per ? '#fff' : undefined, borderStyle: pred ? 'dashed' : undefined, borderColor: pred ? ROSE : undefined }}>
              <span className={cx(d === today && !per && 'rounded-full bg-brand px-1.5 text-white')}>{Number(d.slice(8))}</span>
              <span className="mt-auto flex h-3 items-center gap-0.5 pb-1">
                {l?.flow === 'spotting' && <span className="h-1.5 w-1.5 rounded-full" style={{ background: ROSE }} />}
                {l?.bbt != null && <span className={cx('h-1.5 w-1.5 rounded-full', per ? 'bg-white' : 'bg-brand')} />}
                {ovu(d) && <span className="h-2 w-2 rounded-full border-2" style={{ borderColor: OVU }} />}
                {l?.lh === 'pos' && <span className="text-[8px] font-bold leading-none" style={{ color: per ? '#fff' : OVU }}>LH</span>}
                {timing.includes(d) && <Heart size={9} className="fill-rose-400 text-rose-500" />}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-[12px] text-muted">
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded" style={{ background: FLOWS[2].color }} />生理</span>
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded border border-dashed" style={{ borderColor: ROSE }} />生理の予定</span>
        {showFertile && <span className="flex items-center gap-1"><span className="h-3 w-3 rounded" style={{ background: FERTILE_BG }} />妊娠しやすい時期（目安）</span>}
        {showFertile && <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full border-2" style={{ borderColor: OVU }} />排卵日の目安</span>}
        <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-brand" />基礎体温あり</span>
      </div>
    </div>
  );
}

/** 基礎体温のグラフ（1周期分） */
export function BbtChart({ logs, cycle, height = 240 }: { logs: CycleLog[]; cycle: Cycle; height?: number }) {
  const end = cycle.end ?? logs.reduce((m, l) => (l.date > m ? l.date : m), cycle.start);
  const pts = logs.filter((l) => l.bbt != null && l.date >= cycle.start && l.date <= end).sort((a, b) => a.date.localeCompare(b.date)).map((l) => ({ day: dayOfCycle(cycle, l.date), bbt: l.bbt as number, date: l.date }));
  if (!pts.length) return <p className="py-8 text-center text-sm text-muted">この周期の基礎体温の記録はまだありません。</p>;
  const vals = pts.map((p) => p.bbt);
  const lo = Math.floor((Math.min(...vals) - 0.15) * 10) / 10;
  const hi = Math.ceil((Math.max(...vals) + 0.15) * 10) / 10;
  const lastDay = Math.max(dayOfCycle(cycle, end), pts[pts.length - 1].day, 28);
  const shiftDay = cycle.bbt.shiftDate ? dayOfCycle(cycle, cycle.bbt.shiftDate) : null;
  const lhDay = cycle.lhDate ? dayOfCycle(cycle, cycle.lhDate) : null;
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={pts} margin={{ top: 14, right: 12, bottom: 4, left: -6 }}>
          <CartesianGrid stroke="#eef1ef" />
          <ReferenceArea x1={1} x2={cycle.period.days} fill="#f6dede" fillOpacity={0.7} ifOverflow="hidden" />
          <XAxis dataKey="day" type="number" domain={[1, lastDay]} ticks={Array.from({ length: Math.floor(lastDay / 7) + 1 }, (_, i) => i * 7 + 1).filter((x) => x <= lastDay)} tick={{ fontSize: 11, fill: '#5b6863' }} axisLine={false} tickLine={false} tickFormatter={(d: number) => `${d}日目`} />
          <YAxis domain={[lo, hi]} tickCount={Math.round((hi - lo) / 0.1) + 1 > 12 ? 7 : Math.round((hi - lo) / 0.1) + 1} tickFormatter={(x: number) => x.toFixed(1)} tick={{ fontSize: 11, fill: '#5b6863' }} axisLine={false} tickLine={false} width={42} allowDecimals />
          {cycle.bbt.coverline != null && <ReferenceLine y={cycle.bbt.coverline} stroke="#7f9f8c" strokeDasharray="4 3" />}
          {shiftDay != null && <ReferenceLine x={shiftDay} stroke={OVU} strokeDasharray="3 3" label={{ value: '高温期へ', position: 'insideTopLeft', fontSize: 11, fill: OVU }} />}
          {lhDay != null && <ReferenceLine x={lhDay} stroke="#b7791f" strokeDasharray="2 3" label={{ value: 'LH陽性', position: 'insideBottomLeft', fontSize: 10, fill: '#8a5a12' }} />}
          <Tooltip formatter={(v) => [`${Number(v).toFixed(2)}℃`, '基礎体温']} labelFormatter={(d, items) => { const p = items?.[0]?.payload as { date?: string } | undefined; return `${d}日目${p?.date ? `（${mdj(p.date)}）` : ''}`; }} />
          <Line type="linear" dataKey="bbt" stroke="#214d3d" strokeWidth={2} dot={{ r: 3.5, fill: '#214d3d', stroke: '#fff', strokeWidth: 1.5 }} activeDot={{ r: 6 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BbtLegend({ cycle }: { cycle: Cycle }) {
  const b = cycle.bbt;
  return (
    <p className="text-[12px] text-muted">
      ピンクの帯＝生理{b.coverline != null && '／点線（横）＝低温期の上限の目安'}{b.shiftDate && '／緑の点線＝高温期に入ったとみられる日'}
      {b.lowAvg != null && b.highAvg != null && `。低温期平均 ${b.lowAvg.toFixed(2)}℃・高温期平均 ${b.highAvg.toFixed(2)}℃（差 ${(b.highAvg - b.lowAvg).toFixed(2)}℃）`}
      {b.highDays != null && `・高温期 ${b.highDays}日${cycle.end ? '' : '目'}`}
    </p>
  );
}

/** 今日の状態（周期何日目・次の生理など） */
export function StatusLine({ st, today, conceive }: { st: CycleStatus; today: string; conceive: boolean }) {
  if (!st.current) return null;
  const left = st.nextPeriod ? daysBetween(today, st.nextPeriod) : null;
  const inFertile = st.fertile && today >= st.fertile[0] && today <= st.fertile[1];
  return (
    <div className="space-y-1">
      <p className="text-[22px] font-bold leading-tight text-ink">{st.inPeriod ? `生理 ${daysBetween(st.current.start, today) + 1}日目` : `周期 ${st.cycleDay}日目`}</p>
      {st.nextPeriod && <p className="text-[14px] text-ink">次の生理の予定 <b className="num">{mdj(st.nextPeriod)}</b>{left != null && (left >= 0 ? `（あと${left}日）` : `（予定より${-left}日遅れ）`)}</p>}
      {st.ovulation && <p className="text-[13px] text-muted">排卵日の目安 {mdj(st.ovulation)}（{st.ovulationBasis}）</p>}
      {conceive && inFertile && <p className="inline-flex rounded-full px-2.5 py-0.5 text-[13px] font-bold" style={{ background: FERTILE_BG, color: OVU }}>妊娠しやすい時期（目安）</p>}
    </div>
  );
}

export function CycleTable({ st }: { st: CycleStatus }) {
  const rows = [...st.cycles].reverse().slice(0, 8);
  if (!rows.length) return <p className="text-sm text-muted">生理の記録がまだありません。</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] text-sm">
        <thead><tr className="border-b border-line text-left text-[12px] text-muted"><th className="py-1.5 font-medium">開始日</th><th className="py-1.5 font-medium">周期</th><th className="py-1.5 font-medium">生理の日数</th><th className="py-1.5 font-medium">高温期</th></tr></thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.start} className="border-b border-line">
              <td className="num py-1.5">{c.start}</td>
              <td className={cx('num py-1.5', c.length != null && (c.length < 24 || c.length > 38) && 'font-bold text-amber-800')}>{c.length != null ? `${c.length}日` : '進行中'}</td>
              <td className={cx('num py-1.5', c.period.days >= 8 && 'font-bold text-amber-800')}>{c.period.days}日</td>
              <td className="num py-1.5">{c.bbt.highDays != null ? `${c.bbt.highDays}日${c.end ? '' : '目'}` : c.bbt.readings ? 'はっきりしない' : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SmallButton(props: React.ComponentProps<typeof Button>) { return <Button size="sm" {...props} />; }
