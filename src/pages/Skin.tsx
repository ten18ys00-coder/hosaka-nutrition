import React, { useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Edit3, Plus, Save, Sparkles, Trash2 } from 'lucide-react';
import type { NutrientKey, Patient, SkinCheck } from '../types';
import { uid, useDraft, useStore } from '../store/store';
import { PatientPicker, useCurrentPatient, useNav } from '../components/nav';
import { Badge, Button, Card, EmptyState, Field, Notice, NumberInput, PageHeader, TextArea, TextInput, cx, useConfirm, useToast } from '../components/ui';
import { SKIN_AREAS, SKIN_DEVICE_NOTE, SKIN_ITEMS, SKIN_LEVELS, SKIN_NOTE, analyzeSkin } from '../data/skin';
import { NUTRIENT_MAP } from '../data/nutrients';
import { calcAge, driFor, evaluateIntake, fmt, todayStr } from '../lib/calc';
import { averageTotals, dayTotals } from '../lib/meal';
import { PatientSummary } from './Patients';
import { tickDate } from '../data/condition';

const md = (d: string) => d.slice(5).replace('-', '/');

const blank = (p: Patient, staff: string): SkinCheck => ({
  id: uid('sk'), created_at: '', updated_at: '', patient_id: p.id, date: todayStr(), staff, notes: '',
  scores: Object.fromEntries(SKIN_ITEMS.map((i) => [i.key, 0])),
  device: { moisture: null, oil: null, elasticity: null, site: '頬', name: '' },
});

function LevelPicker({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="grid grid-cols-4 gap-1" role="radiogroup" aria-label={label}>
      {SKIN_LEVELS.map((l, i) => {
        const on = value === i;
        return (
          <button key={l} type="button" role="radio" aria-checked={on} onClick={() => onChange(i)}
            className={cx('min-h-10 rounded-lg border px-1 text-[12px] leading-tight transition', on
              ? i === 0 ? 'border-brand bg-brand-50 font-bold text-brand' : i === 3 ? 'border-amber-500 bg-amber-50 font-bold text-amber-900' : 'border-amber-300 bg-amber-50/60 font-bold text-amber-900'
              : 'border-sage-200 bg-white text-muted hover:border-sage')}>{l}</button>
        );
      })}
    </div>
  );
}

function ScoreRing({ score }: { score: number }) {
  const r = 34; const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 84 84" className="h-24 w-24 shrink-0" role="img" aria-label={`肌スコア ${score}点`}>
      <circle cx="42" cy="42" r={r} fill="none" stroke="#e6eee9" strokeWidth="8" />
      <circle cx="42" cy="42" r={r} fill="none" stroke="#214d3d" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(score / 100) * c} ${c}`} transform="rotate(-90 42 42)" />
      <text x="42" y="46" textAnchor="middle" className="num" fontSize="22" fontWeight="700" fill="#1d2925">{score}</text>
      <text x="42" y="60" textAnchor="middle" fontSize="9" fill="#5b6863">/100</text>
    </svg>
  );
}

/** 肌の悩みに関係する栄養素と、食事記録（直近7日）の摂取状況 */
export function NutrientLink({ p, keys }: { p: Patient; keys: NutrientKey[] }) {
  const { mealDays, foodMap } = useStore();
  const { go } = useNav();
  const days = mealDays.filter((d) => d.patient_id === p.id).slice(0, 7);
  const t = days.length ? averageTotals(days.map((d) => dayTotals(d, foodMap))) : null;
  const age = calcAge(p.birth_date) ?? 30;
  return (
    <div>
      <p className="mb-2 text-sm text-muted">{t ? `食事記録 直近${days.length}日の平均と比べています。` : '食事記録がないため、摂取状況はまだ判定できません。'}</p>
      <ul className="divide-y divide-line rounded-xl border border-line">
        {keys.map((k) => {
          const def = NUTRIENT_MAP[k];
          let status: React.ReactNode = <Badge tone="muted">食事記録なし</Badge>;
          if (t) {
            if (k === 'fat' || k === 'carb' || k === 'energy') status = <Badge tone="muted">栄養計算のPFCで確認</Badge>;
            else if ((t.missing[k] ?? 0) > 0) status = <Badge tone="muted">判定保留（未確認の値あり）</Badge>;
            else {
              const ev = evaluateIntake(k, t.values[k], driFor(k, p.sex, age, p.menstruation));
              status = <Badge tone={ev.tone}>{ev.label}{ev.pct != null && `（${ev.pct}%）`}</Badge>;
            }
          }
          return (
            <li key={k} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
              <span className="font-medium text-ink">{def?.name ?? k}{t && k !== 'fat' && k !== 'carb' && <span className="num ml-2 text-[13px] text-muted">{fmt(t.values[k], def?.digits ?? 0)}{def?.unit}/日</span>}</span>
              {status}
            </li>
          );
        })}
      </ul>
      {!t && <Button size="sm" variant="ghost" className="mt-2" onClick={() => go('meals')}>食事分析で記録する</Button>}
    </div>
  );
}

function ResultView({ p, check, prev }: { p: Patient; check: SkinCheck; prev?: SkinCheck }) {
  const r = analyzeSkin(check.scores);
  const pr = prev ? analyzeSkin(prev.scores) : null;
  const top = r.nutrients.slice(0, 6).map((n) => n.key);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <ScoreRing score={r.score} />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-muted">肌スコア（悩みが少ないほど高い）</p>
          {pr && <p className="text-sm">前回（{md(prev!.date)}）{pr.score}点 → <b className={r.score >= pr.score ? 'text-emerald-700' : 'text-amber-700'}>{r.score - pr.score >= 0 ? '+' : ''}{r.score - pr.score}点</b></p>}
          <div className="mt-2 space-y-1.5">
            {r.areas.map((a) => {
              const pa = pr?.areas.find((x) => x.area === a.area);
              return (
                <div key={a.area} className="grid grid-cols-[64px_1fr_64px] items-center gap-2 text-[13px]">
                  <span className="text-ink">{a.area}</span>
                  <div className="h-2 overflow-hidden rounded-full bg-sage-100"><div className="h-full rounded-full bg-brand" style={{ width: `${a.score}%` }} /></div>
                  <span className="num text-right">{a.score}{pa && pa.score !== a.score && <span className={cx('ml-1 text-[11px]', a.score > pa.score ? 'text-emerald-700' : 'text-amber-700')}>{a.score > pa.score ? '↑' : '↓'}</span>}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {(check.device.moisture != null || check.device.oil != null || check.device.elasticity != null) && (
        <div className="grid grid-cols-3 gap-2 text-center">
          {([['水分', check.device.moisture, prev?.device.moisture, '%'], ['油分', check.device.oil, prev?.device.oil, '%'], ['弾力', check.device.elasticity, prev?.device.elasticity, '']] as [string, number | null, number | null | undefined, string][]).map(([l, v, pv, u]) => (
            <div key={l} className="rounded-xl border border-line px-2 py-2">
              <p className="text-[12px] text-muted">{l}（{check.device.site || '測定部位'}）</p>
              <p className="num text-[20px] font-bold">{v ?? '—'}<span className="text-[12px] font-normal text-muted">{v != null && u}</span></p>
              {v != null && pv != null && <p className="num text-[11px] text-muted">前回比 {v - pv >= 0 ? '+' : ''}{fmt(v - pv, 1)}</p>}
            </div>
          ))}
        </div>
      )}
      {r.top.length === 0 ? <Notice tone="good">「気になる」以上の項目はありません。今の食事・生活を続けましょう。</Notice> : (
        <div>
          <h4 className="mb-2 text-[15px] font-bold text-brand">気になる項目と、食事で見直せること</h4>
          <ul className="space-y-2">
            {r.top.map((it) => (
              <li key={it.key} className="rounded-xl border border-line px-3 py-2">
                <p className="font-bold text-ink">{it.label}<span className="ml-2 text-[12px] font-normal text-muted">{SKIN_LEVELS[check.scores[it.key] ?? 0]}</span></p>
                <ul className="mt-1 list-disc pl-5 text-sm">{it.tips.map((t) => <li key={t}>{t}</li>)}</ul>
              </li>
            ))}
          </ul>
        </div>
      )}
      {top.length > 0 && (
        <div>
          <h4 className="mb-2 text-[15px] font-bold text-brand">関係する栄養素の摂取状況</h4>
          <NutrientLink p={p} keys={top} />
        </div>
      )}
      <Notice tone="info">{SKIN_NOTE}</Notice>
    </div>
  );
}

function SkinForm({ p, onSaved }: { p: Patient; onSaved: (id: string) => void }) {
  const { save, staff } = useStore();
  const toast = useToast();
  const [c, setC, clear] = useDraft<SkinCheck>(`skin:${p.id}`, () => blank(p, staff));
  const [touched, setTouched] = useState(false);
  const errs: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.date) || c.date > todayStr()) errs.push('日付を確認してください');
  if (c.device.moisture != null && (c.device.moisture < 0 || c.device.moisture > 100)) errs.push('水分は0〜100%');
  if (c.device.oil != null && (c.device.oil < 0 || c.device.oil > 100)) errs.push('油分は0〜100%');
  const setScore = (k: string, v: number) => setC((x) => ({ ...x, scores: { ...x.scores, [k]: v } }));
  const setDev = <K extends keyof SkinCheck['device']>(k: K, v: SkinCheck['device'][K]) => setC((x) => ({ ...x, device: { ...x.device, [k]: v } }));
  const submit = async () => {
    setTouched(true);
    if (errs.length) return;
    await save('skin_checks', c, '肌分析を保存');
    toast('肌分析を保存しました');
    onSaved(c.id);
    clear();
  };
  return (
    <Card title="肌チェック" subtitle="本人に聞きながら、各項目を4段階で選びます" icon={<Edit3 size={18} />}>
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="実施日" required><TextInput type="date" value={c.date} max={todayStr()} onChange={(e) => setC((x) => ({ ...x, date: e.target.value }))} /></Field>
          <Field label="担当"><TextInput value={c.staff} onChange={(e) => setC((x) => ({ ...x, staff: e.target.value }))} /></Field>
        </div>
        {SKIN_AREAS.map((area) => (
          <fieldset key={area}>
            <legend className="mb-1.5 text-[15px] font-bold text-brand">{area}</legend>
            <div className="space-y-2.5">
              {SKIN_ITEMS.filter((i) => i.area === area).map((it) => (
                <div key={it.key} className="grid gap-1.5 sm:grid-cols-[170px_1fr] sm:items-center">
                  <span className="text-sm font-medium text-ink">{it.label}</span>
                  <LevelPicker label={it.label} value={c.scores[it.key] ?? 0} onChange={(v) => setScore(it.key, v)} />
                </div>
              ))}
            </div>
          </fieldset>
        ))}
        <details className="rounded-xl border border-line px-3 py-2" open={c.device.moisture != null || c.device.oil != null}>
          <summary className="cursor-pointer text-[15px] font-bold text-brand">肌測定器の値（任意）</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="水分"><NumberInput value={c.device.moisture} onChange={(v) => setDev('moisture', v)} unit="%" /></Field>
            <Field label="油分"><NumberInput value={c.device.oil} onChange={(v) => setDev('oil', v)} unit="%" /></Field>
            <Field label="弾力（機器の表示値）"><NumberInput value={c.device.elasticity} onChange={(v) => setDev('elasticity', v)} /></Field>
            <Field label="測った場所"><TextInput value={c.device.site} onChange={(e) => setDev('site', e.target.value)} placeholder="頬・額・手の甲など" /></Field>
            <Field label="機器名" className="sm:col-span-2"><TextInput value={c.device.name} onChange={(e) => setDev('name', e.target.value)} placeholder="例：院内の肌水分計" /></Field>
          </div>
          <p className="mt-2 text-[12px] text-muted">{SKIN_DEVICE_NOTE}</p>
        </details>
        <Field label="メモ（本人の話・スキンケア・季節など）"><TextArea value={c.notes} onChange={(e) => setC((x) => ({ ...x, notes: e.target.value }))} /></Field>
        {touched && errs.length > 0 && <Notice tone="alert">{errs.join('／')}</Notice>}
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" icon={<Save size={17} />} onClick={submit}>保存する</Button>
          <Button variant="ghost" onClick={() => { clear(); setTouched(false); }}>入力をクリア</Button>
        </div>
      </div>
    </Card>
  );
}

function SkinBody({ p }: { p: Patient }) {
  const { skinChecks, remove } = useStore();
  const confirm = useConfirm();
  const toast = useToast();
  const checks = useMemo(() => skinChecks.filter((s) => s.patient_id === p.id), [skinChecks, p.id]);
  const [selId, setSelId] = useState<string | null>(null);
  const [adding, setAdding] = useDraft<boolean>(`skin-open:${p.id}`, () => false);
  const sel = checks.find((c) => c.id === selId) ?? checks[0];
  const prev = sel ? checks[checks.indexOf(sel) + 1] : undefined;
  const trend = [...checks].reverse().map((c) => ({ t: Date.parse(c.date + 'T00:00:00Z'), score: analyzeSkin(c.scores).score, moisture: c.device.moisture }));

  return (
    <div className="space-y-5">
      {!adding && <Button variant="primary" icon={<Plus size={17} />} onClick={() => setAdding(true)}>新しく肌チェックをする</Button>}
      <div className={cx('grid gap-5', adding && 'xl:grid-cols-2')}>
        {adding && <SkinForm p={p} onSaved={(id) => { setSelId(id); setAdding(false); }} />}
        {!sel ? <EmptyState icon={<Sparkles size={32} />} title="肌チェックの記録はまだありません">本人に聞きながら10項目を選ぶと、肌スコアと「食事で見直せること」、関係する栄養素の摂取状況が表示されます。</EmptyState> : (
          <Card title={`結果（${sel.date}）`} subtitle={sel.notes || undefined}
            actions={<Button size="sm" variant="ghost" icon={<Trash2 size={15} />} onClick={async () => {
              if (!(await confirm({ title: '肌チェックを削除しますか？', message: `${sel.date} の記録を削除します。`, ok: '削除する', danger: true }))) return;
              await remove('skin_checks', sel.id, '肌分析を削除'); setSelId(null); toast('削除しました');
            }}>削除</Button>}>
            <ResultView p={p} check={sel} prev={prev} />
          </Card>
        )}
      </div>
      {checks.length > 1 && (
        <Card title="肌スコアの推移">
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend} margin={{ top: 10, right: 16, bottom: 0, left: -12 }}>
                <CartesianGrid vertical={false} stroke="#eef1ef" />
                <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} padding={{ left: 16, right: 16 }} tickFormatter={(t: number) => tickDate(t)} tick={{ fontSize: 11, fill: '#5b6863' }} axisLine={false} tickLine={false} minTickGap={28} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#5b6863' }} axisLine={false} tickLine={false} width={40} />
                <Tooltip formatter={(v) => [`${v}点`, '肌スコア']} labelFormatter={(l) => tickDate(Number(l), true)} />
                <Line type="monotone" dataKey="score" stroke="#214d3d" strokeWidth={2} dot={{ r: 4, fill: '#214d3d', stroke: '#fff', strokeWidth: 2 }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}
      {checks.length > 0 && (
        <Card title="記録の一覧">
          <ul className="divide-y divide-line">
            {checks.map((c) => {
              const r = analyzeSkin(c.scores);
              return (
                <li key={c.id}>
                  <button type="button" onClick={() => setSelId(c.id)} className={cx('flex w-full flex-wrap items-center justify-between gap-2 px-2 py-2.5 text-left hover:bg-brand-50', sel?.id === c.id && 'bg-brand-50')}>
                    <span><span className="num font-bold">{c.date}</span><span className="ml-2 text-sm text-muted">{c.staff}</span></span>
                    <span className="num text-sm">スコア <b>{r.score}</b>{c.device.moisture != null && `・水分 ${c.device.moisture}%`}{r.top.length > 0 && <span className="ml-2 text-muted">気になる：{r.top.slice(0, 3).map((t) => t.label).join('、')}</span>}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
      <Notice tone="muted">写真による肌の比較（撮影・保存）は、患者さんの同意と保存方法の取り決めが必要なため、この版では入れていません。</Notice>
    </div>
  );
}

export default function SkinPage() {
  const p = useCurrentPatient();
  const { go } = useNav();
  return (
    <div>
      <PageHeader title="肌分析" icon={<Sparkles size={26} />} subtitle="肌・髪・爪の悩みを4段階で確認し、食事で見直せることと関係する栄養素の摂取状況を表示" actions={<PatientPicker />} />
      {!p ? <EmptyState title="患者を選択してください" action={<Button onClick={() => go('patients')}>患者管理へ</Button>} /> : (
        <div className="space-y-5">
          <div className="rounded-xl border border-line bg-beige-50 px-4 py-3"><PatientSummary p={p} /></div>
          <SkinBody key={p.id} p={p} />
        </div>
      )}
    </div>
  );
}
