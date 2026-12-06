import React, { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, Droplets, Edit3, Minus, Plus, Printer, Save, Scale, Target, Trash2 } from 'lucide-react';
import type { BodyLog, Patient } from '../types';
import { useDraft, useStore } from '../store/store';
import { PatientPicker, useCurrentPatient, useNav } from '../components/nav';
import { Badge, Button, Card, Chips, EmptyState, Field, Modal, Notice, NumberInput, PageHeader, Select, Stat, Tabs, TextArea, TextInput, cx, useConfirm, useToast } from '../components/ui';
import { PrintPreview } from '../components/PrintPreview';
import {
  BRISTOL, BRISTOL_SOURCE, HYDRATION_NOTE, STOOL_COLORS, URINE_COLORS, URINE_COLOR_SOURCE, URINE_SOURCE, WATER_SOURCE, WATER_TARGET_ML,
  addDays, bristol, conditionAlerts, stoolColor, summarizeWeek, tickDate, urineColor,
} from '../data/condition';
import { GOAL_LABEL, JCHS_SOURCE, MAX_LOSS_PER_WEEK, analyzeWeight, weightSeries } from '../lib/weight';
import { calcAge, calcBmi, fmt, todayStr } from '../lib/calc';
import { PatientSummary } from './Patients';

const AXIS = { fontSize: 11, fill: '#5b6863' };
const md = (d: string) => d.slice(5).replace('-', '/');


// ---------- 入力部品 ----------
function Stepper({ value, onChange, max = 30, unit = '回', label }: { value: number | null; onChange: (v: number | null) => void; max?: number; unit?: string; label: string }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button type="button" aria-label={`${label}を1減らす`} disabled={value === 0} onClick={() => onChange(value == null ? 0 : Math.max(0, value - 1))}
        className="grid h-11 w-11 place-items-center rounded-lg border border-sage-200 bg-white text-brand disabled:opacity-40"><Minus size={18} /></button>
      <div className="num flex h-11 min-w-[68px] items-center justify-center rounded-lg bg-stone-50 px-2 text-[18px] font-bold" aria-live="polite">
        {value == null ? <span className="text-[14px] font-normal text-muted">未入力</span> : <>{value}<span className="ml-0.5 text-[12px] font-normal text-muted">{unit}</span></>}
      </div>
      <button type="button" aria-label={`${label}を1増やす`} disabled={value != null && value >= max} onClick={() => onChange(value == null ? 1 : Math.min(max, value + 1))}
        className="grid h-11 w-11 place-items-center rounded-lg border border-sage-200 bg-white text-brand disabled:opacity-40"><Plus size={18} /></button>
      {value != null && <button type="button" className="px-1 text-[12px] text-muted underline" onClick={() => onChange(null)}>未入力に戻す</button>}
    </div>
  );
}

function Swatches<T extends string>({ options, value, onChange }: { options: { key: T; label: string; swatch: string }[]; value: T | ''; onChange: (v: T | '') => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value === o.key;
        return (
          <button key={o.key} type="button" aria-pressed={on} onClick={() => onChange(on ? '' : o.key)}
            className={cx('flex min-h-11 items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition', on ? 'border-brand bg-brand-50 font-bold text-brand ring-2 ring-brand-100' : 'border-sage-200 bg-white text-ink hover:border-sage')}>
            <span className="h-5 w-5 shrink-0 rounded-full border border-black/15" style={{ background: o.swatch }} />{o.label}
          </button>
        );
      })}
    </div>
  );
}

function BristolPicker({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {BRISTOL.map((b) => {
        const on = value === b.type;
        return (
          <button key={b.type} type="button" aria-pressed={on} onClick={() => onChange(on ? null : b.type)}
            className={cx('rounded-xl border px-2.5 py-2 text-left transition', on ? 'border-brand bg-brand-50 ring-2 ring-brand-100' : 'border-sage-200 bg-white hover:border-sage')}>
            <span className="flex items-center gap-1.5">
              <span className={cx('num grid h-6 w-6 place-items-center rounded-full text-[12px] font-bold', b.tone === 'good' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800')}>{b.type}</span>
              <span className={cx('text-[13px] font-bold', on ? 'text-brand' : 'text-ink')}>{b.label}</span>
            </span>
            <span className="mt-0.5 block text-[11px] leading-snug text-muted">{b.desc}</span>
          </button>
        );
      })}
    </div>
  );
}

// ---------- 毎日の記録 ----------
const blankLog = (p: Patient, date: string, staff: string): BodyLog => ({
  id: `${p.id}_${date}`, created_at: '', updated_at: '', patient_id: p.id, date, weight_kg: null, body_fat_pct: null, bowel_count: null, stool_form: null,
  stool_color: '', urine_day: null, urine_night: null, urine_color: '', water_ml: null, memo: '', staff,
});

function DailyForm({ p, logs }: { p: Patient; logs: BodyLog[] }) {
  const { save, staff, progress } = useStore();
  const toast = useToast();
  const today = todayStr();
  const find = (date: string) => logs.find((l) => l.date === date);
  const [d, setD] = useDraft<BodyLog>(`bodylog:${p.id}`, () => (find(today) ? { ...find(today)! } : blankLog(p, today, staff)));
  const [touched, setTouched] = useState(false);
  const [updatePatient, setUpdatePatient] = useState(true);
  const set = <K extends keyof BodyLog>(k: K, v: BodyLog[K]) => setD((x) => ({ ...x, [k]: v }));
  const exists = !!find(d.date);

  const errs: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date)) errs.push('日付を入力してください');
  if (d.date > today) errs.push('未来の日付は記録できません');
  if (d.weight_kg != null && (d.weight_kg < 15 || d.weight_kg > 250)) errs.push('体重は15〜250kg');
  if (d.body_fat_pct != null && (d.body_fat_pct < 2 || d.body_fat_pct > 70)) errs.push('体脂肪率は2〜70%');
  if (d.water_ml != null && (d.water_ml < 0 || d.water_ml > 6000)) errs.push('水分は0〜6000mL');
  const empty = [d.weight_kg, d.body_fat_pct, d.bowel_count, d.stool_form, d.urine_day, d.urine_night, d.water_ml].every((v) => v == null) && !d.stool_color && !d.urine_color && !d.memo.trim();
  if (empty) errs.push('記録する項目を1つ以上入力してください');

  const changeDate = (date: string) => {
    const ex = find(date);
    setD(ex ? { ...ex } : blankLog(p, date, d.staff || staff));
    setTouched(false);
  };

  const submit = async () => {
    setTouched(true);
    if (errs.length) return;
    const rec = { ...d, id: `${p.id}_${d.date}` };
    await save('body_logs', rec, '体調記録を保存');
    if (updatePatient && (rec.weight_kg != null || rec.body_fat_pct != null)) {
      const latest = [...progress.filter((r) => r.patient_id === p.id && r.weight_kg != null).map((r) => r.date), ...logs.filter((l) => l.id !== rec.id && l.weight_kg != null).map((l) => l.date)].reduce((m, x) => (x > m ? x : m), '');
      if (rec.date >= latest) await save('patients', { ...p, weight_kg: rec.weight_kg ?? p.weight_kg, body_fat_pct: rec.body_fat_pct ?? p.body_fat_pct });
    }
    setD(rec);
    setTouched(false);
    toast(`${md(rec.date)} の体調記録を保存しました`);
  };

  const sc = stoolColor(d.stool_color);
  const uc = urineColor(d.urine_color);
  const waterPct = d.water_ml != null ? Math.min(100, Math.round((d.water_ml / WATER_TARGET_ML) * 100)) : 0;

  return (
    <Card title="体調を記録する" subtitle="1日1件。同じ日をもう一度保存すると上書きされます" icon={<Edit3 size={18} />}>
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-[200px_200px_1fr] sm:items-end">
          <Field label="記録日" required><TextInput type="date" value={d.date} max={today} onChange={(e) => changeDate(e.target.value)} /></Field>
          <Field label="記録した人"><Select value={d.staff} onChange={(e) => set('staff', e.target.value)}>
            {[...new Set([d.staff, staff, '本人申告', 'ご家族が記録'].filter(Boolean))].map((s) => <option key={s} value={s}>{s}</option>)}
          </Select></Field>
          <div className="pb-2">{exists ? <Badge tone="info">この日の記録があります（編集中）</Badge> : <Badge tone="muted">新しい記録</Badge>}</div>
        </div>

        <section>
          <h3 className="mb-2 flex items-center gap-1.5 text-[15px] font-bold text-brand"><Scale size={17} />体重</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="体重"><NumberInput value={d.weight_kg} onChange={(v) => set('weight_kg', v)} unit="kg" /></Field>
            <Field label="体脂肪率（任意）"><NumberInput value={d.body_fat_pct} onChange={(v) => set('body_fat_pct', v)} unit="%" /></Field>
            <Field label="BMI（自動）"><div className="num flex h-11 items-center rounded-lg bg-stone-50 px-3">{fmt(calcBmi(p.height_cm, d.weight_kg), 1)}</div></Field>
          </div>
        </section>

        <section>
          <h3 className="mb-2 text-[15px] font-bold text-brand">排便</h3>
          <div className="space-y-3">
            <Field group label="排便回数（この日）"><Stepper label="排便回数" value={d.bowel_count} onChange={(v) => set('bowel_count', v)} max={15} /></Field>
            <Field group label="便の形（ブリストル便形状スケール）" hint="3〜5が目安。いちばん多かった形を選びます"><BristolPicker value={d.stool_form} onChange={(v) => set('stool_form', v)} /></Field>
            <Field group label="便の色"><Swatches options={STOOL_COLORS} value={d.stool_color} onChange={(v) => set('stool_color', v)} /></Field>
            {sc && sc.tone !== 'good' && <Notice tone={sc.tone} title={`便の色：${sc.label}`}>{sc.note}</Notice>}
          </div>
        </section>

        <section>
          <h3 className="mb-2 text-[15px] font-bold text-brand">排尿</h3>
          <div className="space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
              <Field group label="起きている間の回数"><Stepper label="昼の排尿回数" value={d.urine_day} onChange={(v) => set('urine_day', v)} max={40} /></Field>
              <Field group label="寝ている間に、トイレで起きた回数"><Stepper label="夜の排尿回数" value={d.urine_night} onChange={(v) => set('urine_night', v)} max={15} /></Field>
            </div>
            <Field group label="尿の色（朝いちばん以外で多かった色）"><Swatches options={URINE_COLORS} value={d.urine_color} onChange={(v) => set('urine_color', v)} /></Field>
            {uc && uc.tone !== 'good' && <Notice tone={uc.tone} title={`尿の色：${uc.label}`}>{uc.note}</Notice>}
          </div>
        </section>

        <section>
          <h3 className="mb-2 flex items-center gap-1.5 text-[15px] font-bold text-brand"><Droplets size={17} />水分（飲み物でとった量）</h3>
          <div className="space-y-3">
            <Field label="合計" className="max-w-[240px]"><NumberInput value={d.water_ml} onChange={(v) => set('water_ml', v)} unit="mL" step={50} /></Field>
            <div>
              <p className="mb-1.5 text-sm font-medium text-muted">ボタンで足す</p>
              <div className="flex flex-wrap gap-2">
                {([[150, '湯のみ1杯'], [200, 'コップ1杯'], [350, '缶1本'], [500, 'ペットボトル1本']] as [number, string][]).map(([ml, l]) => (
                  <Button key={ml} size="sm" onClick={() => set('water_ml', (d.water_ml ?? 0) + ml)}>＋{ml}mL<span className="text-[11px] font-normal text-muted">（{l}）</span></Button>
                ))}
                {d.water_ml != null && <Button size="sm" variant="ghost" onClick={() => set('water_ml', null)}>クリア</Button>}
              </div>
            </div>
          </div>
          <div className="mt-3">
            <div className="flex justify-between text-[13px]"><span className="text-muted">飲み水の目安 1.2L（{WATER_TARGET_ML}mL）に対して</span><span className="num font-bold">{d.water_ml == null ? '未入力' : `${waterPct}%`}</span></div>
            <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-sage-100" role="progressbar" aria-valuenow={waterPct} aria-valuemin={0} aria-valuemax={100} aria-label="水分の目安に対する割合">
              <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${waterPct}%` }} />
            </div>
            <p className="mt-1 text-[12px] text-muted">{HYDRATION_NOTE}</p>
          </div>
        </section>

        <Field label="メモ（体調・食事・薬など）"><TextArea value={d.memo} onChange={(e) => set('memo', e.target.value)} placeholder="例：鉄剤を飲み始めた／夜にコーヒーを飲んだ" /></Field>
        {(d.weight_kg != null || d.body_fat_pct != null) && (
          <Chips multi size="sm" options={['最新の記録なら、患者情報の体重・体脂肪率も更新する']} value={updatePatient ? ['最新の記録なら、患者情報の体重・体脂肪率も更新する'] : []} onChange={(v) => setUpdatePatient((v as string[]).length > 0)} />
        )}
        {touched && errs.length > 0 && <Notice tone="alert">{errs.join('／')}</Notice>}
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" icon={<Save size={17} />} onClick={submit}>{exists ? '上書き保存' : '保存する'}</Button>
          <Button variant="ghost" onClick={() => changeDate(d.date)}>入力をやり直す</Button>
        </div>
      </div>
    </Card>
  );
}

function fill14(logs: BodyLog[], until: string) {
  const out: { date: string; water: number | null; bowel: number | null }[] = [];
  for (let i = 13; i >= 0; i--) {
    const date = addDays(until, -i);
    const l = logs.find((x) => x.date === date);
    out.push({ date, water: l?.water_ml ?? null, bowel: l?.bowel_count ?? null });
  }
  return out;
}

function MiniBars({ title, data, unit, refY, refLabel }: { title: string; data: { date: string; v: number | null }[]; unit: string; refY?: number; refLabel?: string }) {
  const vals = data.map((x) => x.v).filter((v): v is number => v != null);
  if (!vals.length) return null;
  const m = Math.max(...vals, refY ?? 0, 1);
  let step = m > 1000 ? 500 : m > 200 ? 100 : m > 10 ? 5 : 1;
  while (Math.ceil((m * 1.05) / step) > 6) step *= 2;
  const top = Math.ceil((m * 1.05) / step) * step;
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);
  return (
    <div className="rounded-xl border border-line p-3">
      <p className="text-sm font-bold text-ink">{title}</p>
      <div className="mt-2 h-[160px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 8, bottom: 0, left: -4 }} barCategoryGap="28%">
            <CartesianGrid vertical={false} stroke="#eef1ef" />
            <XAxis dataKey="date" tickFormatter={md} tick={AXIS} axisLine={false} tickLine={false} interval="preserveStartEnd" />
            <YAxis tick={AXIS} axisLine={false} tickLine={false} width={44} allowDecimals={false} domain={[0, top]} ticks={ticks} />
            {refY != null && <ReferenceLine y={refY} stroke="#b7791f" strokeDasharray="4 3" />}
            <Tooltip cursor={{ fill: '#eef4f1' }} formatter={(v) => [v == null ? '未入力' : `${v}${unit}`, title]} labelFormatter={(l) => String(l)} />
            <Bar dataKey="v" fill="#214d3d" radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="text-[11px] text-muted">空白の日＝未入力{refLabel ? `／点線＝${refLabel}` : ''}</p>
    </div>
  );
}

function DailyBody({ p }: { p: Patient }) {
  const { bodyLogs, remove } = useStore();
  const confirm = useConfirm();
  const toast = useToast();
  const [showAll, setShowAll] = useState(false);
  const [sheet, setSheet] = useState(false);
  const logs = useMemo(() => bodyLogs.filter((l) => l.patient_id === p.id), [bodyLogs, p.id]);
  const until = logs[0]?.date ?? todayStr();
  const week = summarizeWeek(logs, until);
  const chart = fill14(logs, until);
  const alerts = conditionAlerts(logs.filter((l) => l.date >= addDays(todayStr(), -30)));
  const list = showAll ? logs : logs.slice(0, 14);

  return (
    <div className="space-y-5">
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((a, i) => <Notice key={i} tone={a.tone} title={`${md(a.date)} ${a.title}`}>{a.message}</Notice>)}
        </div>
      )}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <DailyForm key={p.id} p={p} logs={logs} />
        <div className="space-y-5">
          <Card title="直近7日のまとめ" subtitle={week.days ? `${md(week.from)}〜${md(week.to)}・記録${week.days}日` : '記録がまだありません'}
            actions={<Button size="sm" icon={<Printer size={15} />} onClick={() => setSheet(true)}>自宅用の記録シート</Button>}>
            {week.days === 0 ? <p className="text-sm text-muted">左の入力欄から記録すると、ここに1週間のまとめが出ます。自宅で書いてもらう場合は「自宅用の記録シート」を印刷してお渡しください。</p> : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <Stat label="排便（週あたり）" value={week.bowelPerWeek == null ? '—' : fmt(week.bowelPerWeek, 1)} unit="回" tone={week.bowelPerWeek != null && week.bowelPerWeek < 3 ? 'warn' : undefined} sub={week.formAvg != null ? `便の形 平均${fmt(week.formAvg, 1)}（${bristol(Math.round(week.formAvg))?.label}）` : '便の形 未入力'} />
                  <Stat label="水分（1日平均）" value={week.waterAvg == null ? '—' : fmt(week.waterAvg, 0)} unit="mL" tone={week.waterAvg != null && week.waterAvg < WATER_TARGET_ML ? 'warn' : undefined} sub={week.waterAvg != null ? `目安1.2Lの${Math.round((week.waterAvg / WATER_TARGET_ML) * 100)}%` : '未入力'} />
                  <Stat label="排尿（昼・平均）" value={week.urineDayAvg == null ? '—' : fmt(week.urineDayAvg, 1)} unit="回" sub="目安：8回以上で頻尿" />
                  <Stat label="排尿（夜・平均）" value={week.urineNightAvg == null ? '—' : fmt(week.urineNightAvg, 1)} unit="回" sub="目安：1回以上で夜間頻尿" />
                </div>
                <ul className="space-y-1.5">{week.messages.map((m, i) => <li key={i}><Notice tone={m.tone}>{m.text}</Notice></li>)}</ul>
              </div>
            )}
          </Card>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
            <MiniBars title="水分（直近14日）" unit="mL" data={chart.map((x) => ({ date: x.date, v: x.water }))} refY={WATER_TARGET_ML} refLabel="目安1.2L" />
            <MiniBars title="排便回数（直近14日）" unit="回" data={chart.map((x) => ({ date: x.date, v: x.bowel }))} />
          </div>
        </div>
      </div>

      {logs.length > 0 && (
        <Card title="記録の一覧" subtitle={`${logs.length}日分`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead><tr className="border-b border-line text-left text-[13px] text-muted">
                {['日付', '体重', '排便', '便の形', '便の色', '排尿 昼／夜', '尿の色', '水分', 'メモ', ''].map((h) => <th key={h} className="py-2 pr-2 font-medium">{h}</th>)}
              </tr></thead>
              <tbody>
                {list.map((l) => {
                  const s = stoolColor(l.stool_color); const u = urineColor(l.urine_color); const b = bristol(l.stool_form);
                  return (
                    <tr key={l.id} className="border-b border-line align-middle">
                      <td className="num py-2 pr-2 font-bold">{md(l.date)}</td>
                      <td className="num py-2 pr-2">{fmt(l.weight_kg, 1)}{l.weight_kg != null && 'kg'}</td>
                      <td className="num py-2 pr-2">{l.bowel_count ?? '—'}{l.bowel_count != null && '回'}</td>
                      <td className="py-2 pr-2">{b ? <span className={b.tone === 'good' ? '' : 'font-bold text-amber-800'}>{b.type} {b.label}</span> : '—'}</td>
                      <td className="py-2 pr-2">{s ? <span className="inline-flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded-full border border-black/15" style={{ background: s.swatch }} /><span className={s.tone === 'alert' ? 'font-bold text-red-700' : ''}>{s.label}</span></span> : '—'}</td>
                      <td className="num py-2 pr-2">{l.urine_day ?? '—'}／{l.urine_night ?? '—'}</td>
                      <td className="py-2 pr-2">{u ? <span className="inline-flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded-full border border-black/15" style={{ background: u.swatch }} /><span className={u.tone === 'alert' ? 'font-bold text-red-700' : u.tone === 'warn' ? 'text-amber-800' : ''}>{u.label}</span></span> : '—'}</td>
                      <td className={cx('num py-2 pr-2', l.water_ml != null && l.water_ml < WATER_TARGET_ML && 'text-amber-800')}>{l.water_ml != null ? `${l.water_ml}mL` : '—'}</td>
                      <td className="max-w-[200px] py-2 pr-2 text-[13px] text-muted">{l.memo}<span className="block text-[11px]">{l.staff}</span></td>
                      <td className="py-2 text-right">
                        <Button size="sm" variant="ghost" icon={<Trash2 size={15} />} aria-label={`${l.date}の記録を削除`} onClick={async () => {
                          if (!(await confirm({ title: '体調記録を削除しますか？', message: `${l.date} の記録を削除します。`, ok: '削除する', danger: true }))) return;
                          await remove('body_logs', l.id, '体調記録を削除'); toast('削除しました');
                        }}>削除</Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[12px] text-muted">記録を直すときは、上の入力欄で日付を選ぶと、その日の記録が読み込まれます。</p>
          {logs.length > 14 && <Button size="sm" variant="ghost" className="mt-2" onClick={() => setShowAll((v) => !v)}>{showAll ? '直近14日だけ表示' : `すべて表示（${logs.length}日）`}</Button>}
        </Card>
      )}
      <Sources items={[WATER_SOURCE, URINE_SOURCE, BRISTOL_SOURCE, URINE_COLOR_SOURCE, '週3回未満の排便は便秘の目安の一つ（Rome IV 機能性便秘の診断基準の項目）。判定は診断ではなく、受診や生活改善を考えるきっかけとして表示しています。']} />
      {sheet && <HomeSheet p={p} onClose={() => setSheet(false)} />}
    </div>
  );
}

function Sources({ items }: { items: string[] }) {
  return (
    <details className="rounded-xl border border-line bg-beige-50 px-4 py-3 text-[13px] text-muted">
      <summary className="cursor-pointer font-medium text-ink">判定の目安と出典</summary>
      <ul className="mt-2 list-disc space-y-1 pl-5">{items.map((s) => <li key={s}>{s}</li>)}</ul>
    </details>
  );
}

// ---------- 自宅用の記録シート（A4） ----------
function HomeSheet({ p, onClose }: { p: Patient; onClose: () => void }) {
  const { settings } = useStore();
  const exact = { WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' } as React.CSSProperties;
  const dot = (c: string) => <span style={{ ...exact, display: 'inline-block', width: '3.2mm', height: '3.2mm', borderRadius: '50%', background: c, border: '1px solid #999', verticalAlign: '-0.5mm', marginRight: '1mm' }} />;
  return (
    <PrintPreview open onClose={onClose} title={`体調記録シート_${p.name}`}>
      <h1>体調記録シート（1週間）</h1>
      <div className="meta"><span>{p.name} 様</span><span>記入開始日：　　　年　　月　　日</span><span>{settings.clinic_name}</span></div>
      <p style={{ margin: '0 0 2mm', fontSize: '9.5pt' }}>毎日、わかる範囲で書いてください。空欄があっても大丈夫です。次回の来院時にお持ちください。</p>
      <table>
        <thead><tr>
          <th style={{ width: '13mm' }}>日付</th><th style={{ width: '15mm' }}>体重<br />(kg)</th><th style={{ width: '13mm' }}>排便<br />(回)</th><th style={{ width: '15mm' }}>便の形<br />(1〜7)</th><th style={{ width: '17mm' }}>便の色</th>
          <th style={{ width: '13mm' }}>排尿<br />昼(回)</th><th style={{ width: '13mm' }}>排尿<br />夜(回)</th><th style={{ width: '17mm' }}>尿の色<br />(A〜E)</th><th style={{ width: '17mm' }}>飲み物<br />(杯)</th><th>メモ</th>
        </tr></thead>
        <tbody>{Array.from({ length: 7 }).map((_, i) => <tr key={i} style={{ height: '12mm' }}><td>　/　</td><td /><td /><td /><td /><td /><td /><td /><td /><td /></tr>)}</tbody>
      </table>
      <p style={{ fontSize: '8.5pt', margin: '0 0 2mm' }}>※飲み物はコップ1杯（約200mL）を1杯として数えてください。1日6杯（約1.2L）が目安です。心臓・腎臓の病気で水分を控えるよう言われている方は、主治医の指示を優先してください。</p>
      <h2>便の形（ブリストル便形状スケール）</h2>
      <table><tbody><tr>{BRISTOL.map((b) => <td key={b.type} style={{ textAlign: 'center', fontSize: '8.5pt', ...(b.tone === 'good' ? { ...exact, background: '#eef4f1' } : {}) }}><b>{b.type}</b><br />{b.label}<br /><span style={{ color: '#5b6863' }}>{b.desc}</span></td>)}</tr></tbody></table>
      <p style={{ fontSize: '8.5pt', margin: '0 0 2mm' }}>3〜5がよい状態の目安です。</p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5mm' }}>
        <div>
          <h2>便の色</h2>
          <ul style={{ fontSize: '9pt' }}>{STOOL_COLORS.map((c) => <li key={c.key}>{dot(c.swatch)}{c.label}{c.tone === 'alert' && <b>　→ 早めに受診を</b>}</li>)}</ul>
        </div>
        <div>
          <h2>尿の色</h2>
          <ul style={{ fontSize: '9pt' }}>{URINE_COLORS.map((c, i) => <li key={c.key}><b>{'ABCDE'[i]}</b> {dot(c.swatch)}{c.label}{c.key === 'pale' && '（よい状態）'}{c.key === 'dark' && '（水分不足かも）'}{c.tone === 'alert' && <b>　→ 受診を</b>}</li>)}</ul>
        </div>
      </div>
      <div className="note">黒い便・赤い便（血が混じる）・白っぽい便、赤や茶色の尿が出たときは、次の来院を待たずに医療機関に相談してください。</div>
      <div className="foot"><span>{settings.clinic_name}　{settings.clinic_address}</span><span>この記録は診断のためのものではありません</span></div>
    </PrintPreview>
  );
}

// ---------- 体重管理 ----------
function GoalModal({ p, onClose }: { p: Patient; onClose: () => void }) {
  const { save } = useStore();
  const toast = useToast();
  const [goal, setGoal] = useState<NonNullable<Patient['weight_goal']>>(p.weight_goal ?? 'none');
  const [kg, setKg] = useState<number | null>(p.target_weight_kg ?? null);
  const [date, setDate] = useState(p.target_date ?? '');
  const [touched, setTouched] = useState(false);
  const age = calcAge(p.birth_date) ?? 30;
  const errs: string[] = [];
  if (goal !== 'none' && goal !== 'maintain' && kg == null) errs.push('目標体重を入力してください');
  if (kg != null && (kg < 15 || kg > 250)) errs.push('目標体重は15〜250kg');
  if (date && date <= todayStr()) errs.push('目標日は明日以降にしてください');
  if (goal === 'lose' && p.weight_kg != null && kg != null && kg >= p.weight_kg) errs.push('減量の目標体重が現在の体重以上です');
  if (goal === 'gain' && p.weight_kg != null && kg != null && kg <= p.weight_kg) errs.push('増量の目標体重が現在の体重以下です');
  const h = p.height_cm ? p.height_cm / 100 : null;
  const submit = async () => {
    setTouched(true);
    if (errs.length) return;
    await save('patients', { ...p, weight_goal: goal, target_weight_kg: goal === 'none' ? null : kg, target_date: goal === 'none' ? null : date || null }, '体重の目標を設定');
    toast('体重の目標を保存しました');
    onClose();
  };
  return (
    <Modal open onClose={onClose} title="体重の目標" footer={<><Button onClick={onClose}>キャンセル</Button><Button variant="primary" onClick={submit}>保存する</Button></>}>
      <div className="space-y-4">
        <Field group label="目標"><Chips options={Object.values(GOAL_LABEL)} value={GOAL_LABEL[goal]} onChange={(v) => setGoal((Object.keys(GOAL_LABEL) as (keyof typeof GOAL_LABEL)[]).find((k) => GOAL_LABEL[k] === v) ?? 'none')} /></Field>
        {age < 18 && goal === 'lose' && <Notice tone="warn">18歳未満は成長期のため、体重を減らす目標は原則として設定しません。</Notice>}
        {goal !== 'none' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="目標体重" hint={kg != null && h ? `BMI ${fmt(kg / (h * h), 1)}` : undefined}><NumberInput value={kg} onChange={setKg} unit="kg" /></Field>
            <Field label="目標日（任意）"><TextInput type="date" value={date} min={todayStr()} onChange={(e) => setDate(e.target.value)} /></Field>
          </div>
        )}
        <Notice tone="info">減量は1か月に1〜2kg程度（週{MAX_LOSS_PER_WEEK}kgまで）を院内の目安にしています。絶食や極端な食事制限は勧めません。</Notice>
        {touched && errs.length > 0 && <Notice tone="alert">{errs.join('／')}</Notice>}
      </div>
    </Modal>
  );
}

function WeightBody({ p, onRecord }: { p: Patient; onRecord: () => void }) {
  const { progress, bodyLogs } = useStore();
  const [goalOpen, setGoalOpen] = useState(false);
  const points = useMemo(() => weightSeries(p, progress, bodyLogs), [p, progress, bodyLogs]);
  const a = analyzeWeight(p, points);
  const goal = p.weight_goal ?? 'none';
  const vals = points.map((x) => x.weight);
  if (a.target) vals.push(a.target.kg);
  let lo = vals.length ? Math.floor(Math.min(...vals) - 1) : 0;
  let hi = vals.length ? Math.ceil(Math.max(...vals) + 1) : 1;
  // 目標BMIの帯が近ければ（6kg以内）グラフに入れる
  if (a.bmiRange && a.bmiRange.minKg > hi && a.bmiRange.minKg - hi <= 6) hi = Math.ceil(a.bmiRange.minKg + 1);
  if (a.bmiRange && a.bmiRange.maxKg < lo && lo - a.bmiRange.maxKg <= 6) lo = Math.floor(a.bmiRange.maxKg - 1);
  const bandVisible = !!a.bmiRange && a.bmiRange.maxKg >= lo && a.bmiRange.minKg <= hi;
  const data = points.map((x) => ({ ...x, t: Date.parse(x.date + 'T00:00:00Z') }));

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="現在の体重" value={a.latest ? fmt(a.latest.weight, 1) : '—'} unit="kg" sub={a.latest ? `${a.latest.date}（${a.latest.source}）・BMI ${fmt(calcBmi(p.height_cm, a.latest.weight), 1)}` : '記録がありません'} />
        <Stat label="直近4週の傾向" value={a.trend == null ? '—' : `${a.trend > 0 ? '+' : ''}${fmt(a.trend, 2)}`} unit="kg/週" tone={a.trend != null && a.trend < -MAX_LOSS_PER_WEEK ? 'warn' : undefined} sub={a.trend == null ? '7日以上・2回以上の記録で計算' : '記録から最小二乗法で計算'} />
        <Stat label={`目標（${GOAL_LABEL[goal]}）`} value={a.target ? fmt(a.target.kg, 1) : '—'} unit={a.target ? 'kg' : ''} sub={a.target ? `あと ${a.target.diff > 0 ? '+' : ''}${fmt(a.target.diff, 1)}kg${a.target.bmi != null ? `・BMI ${a.target.bmi}` : ''}` : goal === 'maintain' ? '今の体重を維持' : '目標体重は未設定'} />
        <Stat label="目標日までに必要なペース" value={a.target?.neededPerWeek == null ? '—' : `${a.target.neededPerWeek > 0 ? '+' : ''}${fmt(a.target.neededPerWeek, 2)}`} unit={a.target?.neededPerWeek == null ? '' : 'kg/週'} tone={goal === 'lose' && a.target?.neededPerWeek != null && a.target.neededPerWeek < -MAX_LOSS_PER_WEEK ? 'warn' : undefined} sub={a.target?.date ? `${a.target.date}まで あと${fmt(a.target.weeksLeft, 1)}週` : '目標日は未設定'} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" icon={<Target size={17} />} onClick={() => setGoalOpen(true)}>目標を設定</Button>
        <Button icon={<Plus size={17} />} onClick={onRecord}>今日の体重を記録</Button>
      </div>
      <div className="space-y-2">{a.messages.map((m, i) => <Notice key={i} tone={m.tone}>{m.text}</Notice>)}</div>
      {points.length === 0 ? <EmptyState icon={<Scale size={32} />} title="体重の記録がありません" action={<Button variant="primary" onClick={onRecord}>体重を記録する</Button>}>「毎日の記録」や「経過管理」で体重を入れると、ここにグラフが出ます。</EmptyState> : (
        <Card title="体重の推移" subtitle="経過管理と毎日の体調記録の体重をまとめて表示（同じ日は体調記録を優先）">
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 12, right: 16, bottom: 0, left: -8 }}>
                <CartesianGrid vertical={false} stroke="#eef1ef" />
                {a.bmiRange && <ReferenceArea y1={a.bmiRange.minKg} y2={a.bmiRange.maxKg} fill="#e6eee9" fillOpacity={0.6} ifOverflow="hidden" />}
                <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} padding={{ left: 12, right: 12 }} tickFormatter={(t: number) => tickDate(t)} tick={AXIS} axisLine={false} tickLine={false} minTickGap={28} />
                <YAxis domain={[lo, hi]} tick={AXIS} tickFormatter={(x: number) => fmt(x, 0)} axisLine={false} tickLine={false} width={44} allowDecimals={false} />
                {a.target && <ReferenceLine y={a.target.kg} stroke="#b7791f" strokeDasharray="5 4" label={{ value: `目標 ${fmt(a.target.kg, 1)}kg`, position: 'insideTopRight', fontSize: 11, fill: '#8a5a12' }} />}
                <Tooltip formatter={(v, _n, item) => [`${fmt(Number(v), 1)} kg（${(item.payload as { source: string }).source}）`, '体重']} labelFormatter={(l) => tickDate(Number(l), true)} />
                <Line type="monotone" dataKey="weight" stroke="#214d3d" strokeWidth={2} dot={points.length <= 40 ? { r: 3.5, fill: '#214d3d', stroke: '#fff', strokeWidth: 2 } : false} activeDot={{ r: 6 }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 text-[12px] text-muted">
            {a.bmiRange ? `${bandVisible ? '薄い帯＝' : ''}目標とするBMI ${a.bmiRange.min}〜${a.bmiRange.max}（${a.bmiRange.minKg}〜${a.bmiRange.maxKg}kg、日本人の食事摂取基準2025年版）${bandVisible ? '' : '：グラフの範囲外'}` : '18歳未満は成長期のため、BMIの帯は表示しません'}
            {a.target && '／点線＝目標体重'}
          </p>
          {a.change6m && <p className="mt-1 text-[13px]">約6か月前（{a.change6m.from.date}）からの変化：<b className="num">{a.change6m.diff > 0 ? '+' : ''}{fmt(a.change6m.diff, 1)}kg</b></p>}
        </Card>
      )}
      <Sources items={['目標とするBMIの範囲：日本人の食事摂取基準（2025年版）', JCHS_SOURCE, `減量ペース：院内の目安として1か月に1〜2kg程度（週${MAX_LOSS_PER_WEEK}kgまで）。急な減量は筋肉量の低下につながりやすいため。`]} />
      {goalOpen && <GoalModal p={p} onClose={() => setGoalOpen(false)} />}
    </div>
  );
}

// ---------- ページ ----------
type Tab = 'daily' | 'weight';

export default function ConditionPage() {
  const p = useCurrentPatient();
  const { go, sub, setSub } = useNav();
  const { bodyLogs } = useStore();
  const tab: Tab = sub === 'weight' ? 'weight' : 'daily';
  const count = p ? bodyLogs.filter((l) => l.patient_id === p.id).length : 0;
  return (
    <div>
      <PageHeader title="体調記録" icon={<Activity size={26} />} subtitle="体重・排便（回数・形・色）・排尿・水分を1日ごとに記録し、変化と受診の目安を確認" actions={<PatientPicker />} />
      {!p ? <EmptyState title="患者を選択してください" action={<Button onClick={() => go('patients')}>患者管理へ</Button>} /> : (
        <div className="space-y-5">
          <div className="rounded-xl border border-line bg-beige-50 px-4 py-3"><PatientSummary p={p} /></div>
          <Tabs<Tab> tabs={[{ key: 'daily', label: '毎日の記録（排便・排尿・水分）', count }, { key: 'weight', label: '体重管理' }]} value={tab} onChange={(t) => setSub(t)} />
          {tab === 'daily' ? <DailyBody key={p.id} p={p} /> : <WeightBody key={p.id} p={p} onRecord={() => setSub('daily')} />}
        </div>
      )}
    </div>
  );
}
