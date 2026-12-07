import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown, BookOpenText, Camera, Check, Columns2, Edit3, ExternalLink, EyeOff, Flame, GraduationCap, Hand, ImageDown, Pencil, Pipette, Plus, Printer, RotateCcw, Save, ScanFace, Share2, Trash2, X,
} from 'lucide-react';
import type { NutrientKey, Patient, TongueCheck, TongueContent, TongueLearn, TonguePatternDef, TongueSample } from '../types';
import { uid, useDraft, useStore } from '../store/store';
import { PatientPicker, useCurrentPatient, useNav } from '../components/nav';
import { Badge, Button, Card, EmptyState, Field, Modal, Notice, PageHeader, Tabs, TextArea, TextInput, cx, useConfirm, useToast } from '../components/ui';
import { PrintPreview } from '../components/PrintPreview';
import { PatientSummary } from './Patients';
import { NutrientLink } from './Skin';
import { ALL_VIEWS, PointFigure, PointFigures } from '../components/acupoints';
import { BristolIcon, KanNetsuScale, PhotoGuide, TongueIllust, TongueZoneMap, zoneSummary } from '../components/tongueArt';
import { TongueCamera } from '../components/TongueCamera';
import {
  DEFAULT_PATTERNS, FINDINGS, FINDING_GROUPS, FINDING_MAP, MOXA_GUIDE, PHOTO_TIPS, POINTS, POINT_MAP, PRESS_GUIDE, SAFETY, SAFETY_MAP, STAFF_MOXA_NOTE,
  SYMPTOMS, SYMPTOM_GROUPS, TONGUE_NOTE, VIEW_LABEL, defaultChosen, labelOf, suppBlocked, mergePatterns, safetyEffects, safetyFromText, scorePatterns, tongueAlerts,
  type PatternScore, type SafetyEffect,
  GAS_COUNT, GAS_SIGNS, GUT_BRISTOL, GUT_COLORS, GUT_FREQ, GUT_NOTES, GUT_SIGNS, GUT_TIPS, ZONES, ZONE_MAP, ZONE_SIGNS, expandFindings, isGut, isTongueId, zoneKeys,
  FOOD_TCM, GOGYO, GOGYO_ORGANS, SYMPTOM_TCM, TONGUE_BASICS, avoidTcmFrom, foodTcmFrom, tcmOf, kanNetsu,
  type GutOption, type ZoneId,
} from '../data/tongue';
import { NUTRIENT_MAP } from '../data/nutrients';
import { bodyCandidate, coatCandidate, colorHeat, readColors, rgbCss } from '../lib/tongueColor';
import { deletePhotos, fileToDataUrl, loadPhoto, storePhoto } from '../lib/photos';
import { makeLineImage } from '../lib/tongueImage';
import { todayStr } from '../lib/calc';
import { IS_DEMO } from '../config';

const md = (d: string) => d.slice(5).replace('-', '/');

// ───────── 共通の部品 ─────────
function Toggle({ on, onClick, children, sub, tone = 'brand' }: { on: boolean; onClick: () => void; children: React.ReactNode; sub?: string; tone?: 'brand' | 'warn' }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={cx('min-h-11 rounded-xl border px-3 py-1.5 text-left text-[14px] leading-snug transition',
        on ? (tone === 'warn' ? 'border-amber-500 bg-amber-50 font-bold text-amber-900' : 'border-brand bg-brand text-white') : 'border-sage-200 bg-white text-ink hover:bg-brand-50')}>
      <span>{on ? '✓ ' : ''}{children}</span>
      {sub && <span className={cx('block text-[11px] font-normal', on && tone !== 'warn' ? 'text-white/75' : 'text-muted')}>{sub}</span>}
    </button>
  );
}

function usePhoto(ref: string | null | undefined) {
  const [src, setSrc] = useState<string | null>(ref && ref.startsWith('data:') ? ref : null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let alive = true;
    setErr(false);
    if (!ref) { setSrc(null); return; }
    if (ref.startsWith('data:')) { setSrc(ref); return; }
    loadPhoto(ref).then((d) => alive && setSrc(d)).catch(() => alive && setErr(true));
    return () => { alive = false; };
  }, [ref]);
  return { src, err };
}

function PhotoBox({ refId, label, className }: { refId: string | null | undefined; label: string; className?: string }) {
  const { src, err } = usePhoto(refId);
  if (!refId) return null;
  return (
    <figure className={cx('m-0', className)}>
      {src ? <img src={src} alt={label} className="w-full rounded-xl border border-line object-contain" style={{ maxHeight: 360 }} />
        : <div className="grid h-40 place-items-center rounded-xl border border-dashed border-line text-sm text-muted">{err ? '写真を読み込めませんでした' : '写真を読み込み中…'}</div>}
      <figcaption className="mt-1 text-center text-[12px] text-muted">{label}</figcaption>
    </figure>
  );
}

// ───────── 写真と色の読み取り ─────────
function PhotoInput({ value, onChange, label, under }: { value: string | null; onChange: (v: string | null) => void; label: string; under?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [cam, setCam] = useState(false);
  const toast = useToast();
  const { src } = usePhoto(value);
  return (
    <div className="space-y-2">
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        setBusy(true);
        try { onChange(await fileToDataUrl(f)); } catch (er) { toast((er as Error).message, 'warn'); } finally { setBusy(false); }
      }} />
      <p className="text-[14px] font-bold text-ink">{label}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant={value ? 'secondary' : 'primary'} icon={<Camera size={17} />} onClick={() => setCam(true)}>{value ? 'ガイドつきで撮り直す' : 'ガイドつきで撮る'}</Button>
        <Button icon={<ImageDown size={17} />} onClick={() => ref.current?.click()} disabled={busy}>{busy ? '読み込み中…' : '写真を選ぶ'}</Button>
        {value && <Button variant="ghost" size="sm" icon={<X size={15} />} onClick={() => onChange(null)}>外す</Button>}
      </div>
      <TongueCamera open={cam} under={under} onClose={() => setCam(false)} onShot={(d) => onChange(d)} />
      {src && !value?.startsWith('data:') && <p className="text-[12px] text-muted">保存済みの写真</p>}
    </div>
  );
}

type SampleMode = 'white' | 'body' | 'coat';
const MODE_LABEL: Record<SampleMode, string> = { white: '白の基準', body: '舌の本体', coat: '苔' };
const MODE_COLOR: Record<SampleMode, string> = { white: '#ffffff', body: '#e11d48', coat: '#ca8a04' };
const MODE_MAX: Record<SampleMode, number> = { white: 2, body: 4, coat: 3 };

function ColorReadout({ samples, onApply, current }: { samples: TongueSample[]; onApply?: (id: string) => void; current?: string[] }) {
  const r = readColors(samples);
  if (!r.body && !r.coat) return null;
  const bc = bodyCandidate(r.body);
  const cc = coatCandidate(r.coat);
  return (
    <div className="space-y-2 rounded-xl border border-line bg-beige-50 px-3 py-2.5 text-sm">
      {!r.white && <p className="text-[12px] text-amber-800">白の基準がないため、色の補正をしていません。数値は同じ条件で撮った写真どうしの比較に使ってください。</p>}
      {([['舌の本体', r.body, bc], ['苔', r.coat, cc]] as const).map(([lab, rd, cand]) => rd && (
        <div key={lab} className="flex flex-wrap items-center gap-2">
          <span className="h-7 w-7 shrink-0 rounded-full border border-black/10" style={{ background: rgbCss(rd.rgb) }} aria-hidden />
          <span className="font-bold">{lab}</span>
          <span className="num text-[12px] text-muted">明るさ {rd.L.toFixed(0)}・赤み {rd.a.toFixed(0)}・黄み {rd.b.toFixed(0)}</span>
          {cand && <Badge tone="info">候補：{cand.label}</Badge>}
          {cand && onApply && !current?.includes(cand.id) && <Button size="sm" variant="ghost" onClick={() => onApply(cand.id)}>所見に入れる</Button>}
        </div>
      ))}
      <p className="text-[11px] text-muted">色の候補は目安です。照明やカメラで変わるため、最後は目で見て所見を選んでください。</p>
    </div>
  );
}

function ColorSampler({ src, samples, onChange, readOnly }: { src: string; samples: TongueSample[]; onChange?: (s: TongueSample[]) => void; readOnly?: boolean }) {
  const [mode, setMode] = useState<SampleMode>('white');
  const off = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      c.getContext('2d', { willReadFrequently: true })?.drawImage(img, 0, 0);
      off.current = c;
    };
    img.src = src;
  }, [src]);
  const tap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (readOnly || !onChange || !off.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const fx = (e.clientX - rect.left) / rect.width;
    const fy = (e.clientY - rect.top) / rect.height;
    const c = off.current;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const r = Math.max(3, Math.round(Math.min(c.width, c.height) * 0.008));
    const x0 = Math.max(0, Math.round(fx * c.width) - r), y0 = Math.max(0, Math.round(fy * c.height) - r);
    const d = ctx.getImageData(x0, y0, Math.min(r * 2 + 1, c.width - x0), Math.min(r * 2 + 1, c.height - y0)).data;
    let R = 0, G = 0, B = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { R += d[i]; G += d[i + 1]; B += d[i + 2]; n++; }
    if (!n) return;
    const same = samples.filter((s) => s.kind === mode);
    const keep = same.length >= MODE_MAX[mode] ? samples.filter((s) => s !== same[0]) : samples;
    onChange([...keep, { kind: mode, x: Math.round(fx * 1000) / 1000, y: Math.round(fy * 1000) / 1000, rgb: [Math.round(R / n), Math.round(G / n), Math.round(B / n)] }]);
  };
  return (
    <div className="space-y-2">
      {!readOnly && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="flex items-center gap-1 text-sm text-muted"><Pipette size={15} />タップで色をとる：</span>
          {(Object.keys(MODE_LABEL) as SampleMode[]).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m}
              className={cx('flex h-9 items-center gap-1.5 rounded-full border px-3 text-[13px]', mode === m ? 'border-brand bg-brand text-white' : 'border-sage-200 bg-white text-ink')}>
              <span className="h-3 w-3 rounded-full border border-black/30" style={{ background: MODE_COLOR[m] }} />{MODE_LABEL[m]}
              <span className="num opacity-70">{samples.filter((s) => s.kind === m).length}</span>
            </button>
          ))}
          {samples.length > 0 && <button type="button" className="h-9 px-2 text-[13px] text-muted underline" onClick={() => onChange?.([])}>全部消す</button>}
        </div>
      )}
      <div className={cx('relative mx-auto max-w-[520px] select-none overflow-hidden rounded-xl border border-line', !readOnly && 'cursor-crosshair')} onClick={tap}>
        <img src={src} alt="舌の写真" className="block w-full" draggable={false} />
        {samples.map((s, i) => (
          <span key={i} className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 shadow"
            style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, borderColor: s.kind === 'white' ? '#111' : '#fff', background: MODE_COLOR[s.kind] }} />
        ))}
      </div>
      {!readOnly && <p className="text-[12px] text-muted">「白の基準」で写真の中の白いカードを、「舌の本体」で苔のない舌の縁や先を、「苔」で苔の部分をタップします（それぞれ2〜3か所）。</p>}
    </div>
  );
}

// ───────── 五行 ─────────
function GogyoTable({ organs }: { organs?: string[] }) {
  const hi = (i: number) => !!organs?.includes(GOGYO_ORGANS[i]);
  return (
    <div className="scroll-x">
      <table className="w-full min-w-[340px] table-fixed border-collapse text-center text-[13px]">
        <colgroup><col style={{ width: 70 }} /><col /><col /><col /><col /><col /></colgroup>
        <tbody>
          {GOGYO.map((r) => (
            <tr key={r.key}>
              <th className="border border-line bg-beige-50 px-1.5 py-1 text-left text-[12px] font-bold text-muted">{r.label}</th>
              {r.values.map((v, i) => <td key={i} className={cx('border border-line px-1.5 py-1', hi(i) && 'bg-amber-50 font-bold text-amber-900', r.key === 'zo' && 'text-[14px] font-bold')}>{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GogyoMini({ organs }: { organs?: string[] }) {
  if (!organs?.length) return null;
  const el = GOGYO[0].values, color = GOGYO[3].values, taste = GOGYO[4].values;
  return (
    <div className="mt-2 flex flex-wrap gap-1.5" aria-label="五行で関係する臓">
      {GOGYO_ORGANS.map((o, i) => {
        const on = organs.includes(o);
        return (
          <span key={o} className={cx('rounded-lg border px-2 py-1 text-center text-[12px] leading-tight', on ? 'border-amber-400 bg-amber-50 text-amber-900' : 'border-line bg-white text-stone-400')}>
            <b className="block text-[14px]">{o}</b>{el[i]}・{color[i]}・{taste[i]}
          </span>
        );
      })}
    </div>
  );
}

// ───────── 所見のカード（見本の絵つき） ─────────
function FindingCard({ id, on, onClick }: { id: string; on: boolean; onClick: () => void }) {
  const f = FINDING_MAP[id];
  const warn = id === 'deviated' || id === 'ulcer';
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={cx('flex flex-col items-center gap-1 rounded-xl border px-1.5 pb-2 pt-1.5 text-center transition',
        on ? (warn ? 'border-amber-500 bg-amber-50 ring-2 ring-amber-200' : 'border-brand bg-brand-50 ring-2 ring-brand-100') : 'border-sage-200 bg-white hover:border-sage')}>
      <TongueIllust id={id} size={50} title={`${f.plain}の見本`} />
      <span className={cx('text-[12.5px] font-bold leading-tight', on ? (warn ? 'text-amber-900' : 'text-brand') : 'text-ink')}>{on ? '✓ ' : ''}{f.plain}</span>
      <span className="text-[10.5px] leading-none text-muted">{f.label}</span>
    </button>
  );
}

// ───────── 部位ごとの様子 ─────────
function ZonePicker({ zones, symptoms, onZones, onSymptom }: { zones: Record<string, string[]>; symptoms: string[]; onZones: (z: Record<string, string[]>) => void; onSymptom: (id: string) => void }) {
  const [active, setActive] = useState<ZoneId>('tip');
  const z = ZONE_MAP[active];
  const cur = zones[active] ?? [];
  const toggleSign = (sg: string) => {
    const next = cur.includes(sg) ? cur.filter((x) => x !== sg) : [...cur, sg];
    const all = { ...zones, [active]: next };
    if (!next.length) delete all[active];
    onZones(all);
  };
  return (
    <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
      <div>
        <TongueZoneMap zones={zones} active={active} onSelect={setActive} size={200} />
        <p className="mt-1 text-center text-[11px] text-muted">上が舌の奥、下が舌の先</p>
      </div>
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {ZONES.map((x) => (
            <button key={x.id} type="button" onClick={() => setActive(x.id)} aria-pressed={active === x.id}
              className={cx('h-9 rounded-full border px-3 text-[13px]', active === x.id ? 'border-brand bg-brand text-white' : 'border-sage-200 bg-white text-ink')}>
              {x.short}{(zones[x.id]?.length ?? 0) > 0 && <span className="num ml-1 opacity-80">{zones[x.id].length}</span>}
            </button>
          ))}
        </div>
        <div className="rounded-xl border border-line bg-beige-50 px-3 py-2.5 text-[13.5px] leading-relaxed">
          <p className="font-bold text-brand">{z.label}<span className="ml-2 text-[12px] font-normal text-muted">東洋医学では {z.organ}</span></p>
          <p className="mt-0.5"><span className="mr-1 rounded bg-beige px-1.5 py-0.5 text-[11px] font-bold">東洋医学</span>{z.tcm}</p>
          <p className="mt-0.5"><span className="mr-1 rounded bg-brand-50 px-1.5 py-0.5 text-[11px] font-bold text-brand">生理学</span>{z.physio}</p>
        </div>
        <div>
          <p className="mb-1 text-[13px] font-bold text-ink">この部位に見えること</p>
          <div className="flex flex-wrap gap-2">{z.signs.map((sg) => { const t = tcmOf(`${active}:${sg}`).split('。').slice(1).join('。'); return <Toggle key={sg} on={cur.includes(sg)} onClick={() => toggleSign(sg)} sub={t ? `東洋医学：${t}` : undefined}>{ZONE_SIGNS[sg]}</Toggle>; })}</div>
        </div>
        <div>
          <p className="mb-1 text-[13px] font-bold text-ink">聞いてみること</p>
          <div className="flex flex-wrap gap-2">{z.ask.map((id) => <Toggle key={id} on={symptoms.includes(id)} onClick={() => onSymptom(id)} sub={SYMPTOM_TCM[id] ? `東洋医学：${SYMPTOM_TCM[id]}` : undefined}>{labelOf(id).replace(/^(お通じ|おなら|便の形|便の色)：/, '')}</Toggle>)}</div>
        </div>
      </div>
    </div>
  );
}

function ZoneResult({ zones }: { zones?: Record<string, string[]> }) {
  const zs = zoneSummary(zones);
  if (!zs.length) return null;
  return (
    <div>
      <h4 className="mb-1.5 text-[15px] font-bold text-brand">部位ごとの様子</h4>
      <div className="grid gap-3 sm:grid-cols-[150px_1fr]">
        <TongueZoneMap zones={zones ?? {}} size={150} />
        <ul className="space-y-2">
          {zs.map(({ zone, signs }) => (
            <li key={zone.id} className="text-[14px]">
              <p><b>{zone.short}</b>：{signs.join('・')}<span className="ml-1.5 text-[12px] text-muted">東洋医学では {zone.organ}</span></p>
              <p className="text-[13px] text-muted">{zone.physio}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ───────── お通じ・お腹のガス ─────────
function GutPicker({ p, symptoms, setSymptoms }: { p: Patient; symptoms: string[]; setSymptoms: (f: (prev: string[]) => string[]) => void }) {
  const { bodyLogs } = useStore();
  const single = (group: GutOption[], id: string) => setSymptoms((prev) => {
    const on = prev.includes(id);
    const rest = prev.filter((x) => !group.some((o) => o.id === x));
    return on ? rest : [...rest, id];
  });
  const multi = (id: string) => setSymptoms((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  // 体調記録（直近14日）から
  const fromLog = useMemo(() => {
    const since = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
    const logs = bodyLogs.filter((l) => l.patient_id === p.id && l.date >= since);
    if (!logs.length) return null;
    const counts = logs.map((l) => l.bowel_count).filter((x): x is number => x != null);
    const avg = counts.length ? counts.reduce((a, b) => a + b, 0) / counts.length : null;
    const form = logs.find((l) => l.stool_form != null)?.stool_form ?? null;
    const color = logs.find((l) => l.stool_color)?.stool_color ?? '';
    const ids: string[] = [];
    if (avg != null) ids.push(avg >= 3 ? 'g_f_many' : avg >= 0.85 ? 'g_f_daily' : avg >= 0.4 ? 'g_f_2day' : 'g_f_3day');
    if (form) ids.push(`g_b${form}`);
    if (color) ids.push(`g_c_${color}`);
    return { ids, n: logs.length };
  }, [bodyLogs, p.id]);
  const applyLog = () => fromLog && setSymptoms((prev) => {
    let next = [...prev];
    for (const id of fromLog.ids) {
      const g = [GUT_FREQ, GUT_BRISTOL, GUT_COLORS].find((gr) => gr.some((o) => o.id === id));
      if (g) next = next.filter((x) => !g.some((o) => o.id === x));
      next.push(id);
    }
    return next;
  });
  const sub = (t: string) => <p className="mb-1.5 mt-3 text-[14px] font-bold text-ink">{t}</p>;
  return (
    <div>
      {fromLog && fromLog.ids.length > 0 && (
        <Notice tone="info" className="mb-2">体調記録（直近14日・{fromLog.n}日分）があります。<button type="button" className="ml-1 underline" onClick={applyLog}>回数・形・色を入れる</button></Notice>
      )}
      {sub('お通じの回数')}
      <div className="flex flex-wrap gap-2">{GUT_FREQ.map((o) => <Toggle key={o.id} on={symptoms.includes(o.id)} onClick={() => single(GUT_FREQ, o.id)} sub={SYMPTOM_TCM[o.id] ? `東洋医学：${SYMPTOM_TCM[o.id]}` : undefined}>{o.label}</Toggle>)}</div>
      {sub('便の形（いちばん多いもの）')}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {GUT_BRISTOL.map((o, i) => {
          const on = symptoms.includes(o.id);
          return (
            <button key={o.id} type="button" aria-pressed={on} onClick={() => single(GUT_BRISTOL, o.id)}
              className={cx('flex items-center gap-2 rounded-xl border px-2 py-1.5 text-left transition', on ? 'border-brand bg-brand-50 ring-2 ring-brand-100' : 'border-sage-200 bg-white hover:border-sage')}>
              <BristolIcon type={i + 1} size={46} />
              <span className="min-w-0">
                <span className="flex items-center gap-1"><span className={cx('num grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold', o.tone === 'good' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800')}>{i + 1}</span><b className={cx('text-[13px]', on ? 'text-brand' : 'text-ink')}>{o.label}</b></span>
                <span className="block text-[11px] leading-snug text-muted">{o.sub}</span>
                {SYMPTOM_TCM[o.id] && <span className="block text-[10.5px] leading-snug text-amber-800">東洋医学：{SYMPTOM_TCM[o.id]}</span>}
              </span>
            </button>
          );
        })}
      </div>
      {sub('便の色')}
      <div className="flex flex-wrap gap-2">
        {GUT_COLORS.map((o) => {
          const on = symptoms.includes(o.id);
          return (
            <button key={o.id} type="button" aria-pressed={on} onClick={() => single(GUT_COLORS, o.id)}
              className={cx('flex min-h-11 items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition', on ? (o.tone === 'alert' ? 'border-amber-500 bg-amber-50 font-bold text-amber-900' : 'border-brand bg-brand-50 font-bold text-brand ring-2 ring-brand-100') : 'border-sage-200 bg-white text-ink')}>
              <span className="h-5 w-5 shrink-0 rounded-full border border-black/15" style={{ background: o.swatch }} />{o.label}
            </button>
          );
        })}
      </div>
      {sub('便のこと（当てはまるものすべて）')}
      <div className="flex flex-wrap gap-2">{GUT_SIGNS.map((o) => <Toggle key={o.id} on={symptoms.includes(o.id)} onClick={() => multi(o.id)} sub={SYMPTOM_TCM[o.id] ? `東洋医学：${SYMPTOM_TCM[o.id]}` : undefined}>{o.label}</Toggle>)}</div>
      {sub('おならの回数（だいたい）')}
      <div className="flex flex-wrap gap-2">{GAS_COUNT.map((o) => <Toggle key={o.id} on={symptoms.includes(o.id)} onClick={() => single(GAS_COUNT, o.id)}>{o.label}</Toggle>)}</div>
      {sub('お腹のガス・おなら（当てはまるものすべて）')}
      <div className="flex flex-wrap gap-2">{GAS_SIGNS.map((o) => <Toggle key={o.id} on={symptoms.includes(o.id)} onClick={() => multi(o.id)} sub={SYMPTOM_TCM[o.id] ? `東洋医学：${SYMPTOM_TCM[o.id]}` : undefined}>{o.label}</Toggle>)}</div>
    </div>
  );
}

function GutResult({ symptoms }: { symptoms: string[] }) {
  const sel = symptoms.filter(isGut);
  if (!sel.length) return null;
  const notes = GUT_NOTES.filter((n) => n.ids.some((i) => sel.includes(i)));
  const tips = [...new Set(GUT_TIPS.filter((t) => t.ids.some((i) => sel.includes(i))).flatMap((t) => t.tips))];
  const b = GUT_BRISTOL.findIndex((o) => sel.includes(o.id));
  return (
    <div>
      <h4 className="mb-1.5 text-[15px] font-bold text-brand">お通じ・お腹のガス</h4>
      <div className="flex flex-wrap items-center gap-2">
        {b >= 0 && <BristolIcon type={b + 1} size={52} />}
        {sel.map((i) => <span key={i} className="rounded-full border border-sage-200 bg-white px-2.5 py-1 text-[13px]">{labelOf(i)}</span>)}
      </div>
      {notes.length > 0 && (
        <ul className="mt-2 space-y-2">
          {notes.map((n) => (
            <li key={n.title} className="rounded-xl border border-line px-3 py-2 text-[14px]">
              <p className="font-bold">{n.title}</p>
              <p><span className="mr-1 rounded bg-beige px-1.5 py-0.5 text-[11px] font-bold">東洋医学</span>{n.tcm}</p>
              <p className="mt-0.5"><span className="mr-1 rounded bg-brand-50 px-1.5 py-0.5 text-[11px] font-bold text-brand">生理学</span>{n.physio}</p>
            </li>
          ))}
        </ul>
      )}
      {tips.length > 0 && (
        <div className="mt-2 rounded-xl border border-sage-200 bg-beige-50 px-3 py-2 text-[14px]">
          <p className="font-bold text-brand">お腹のための食事・生活</p>
          <ul className="list-disc pl-5">{tips.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
      )}
    </div>
  );
}

// ───────── 入力フォーム ─────────
const blank = (p: Patient, staff: string): TongueCheck => ({
  id: uid('tc'), created_at: '', updated_at: '', patient_id: p.id, date: todayStr(), staff,
  photo: null, photo_under: null, photo_consent: false, light: '', samples: [],
  findings: [], zones: {}, symptoms: [], safety: safetyFromText(`${p.medical_history}\n${p.medications}`),
  patterns_override: null, comment: '', notes: '',
});

function TongueForm({ p, initial, patterns, onSaved, onCancel }: { p: Patient; initial?: TongueCheck; patterns: TonguePatternDef[]; onSaved: (id: string) => void; onCancel: () => void }) {
  const { save, staff, bodyLogs } = useStore();
  const toast = useToast();
  const [c, setC, clear] = useDraft<TongueCheck>(initial ? `tongue-edit:${initial.id}` : `tongue:${p.id}`, () => initial ?? blank(p, staff));
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const { src: mainSrc } = usePhoto(c.photo);
  const fromText = safetyFromText(`${p.medical_history}\n${p.medications}`);

  const errs: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.date) || c.date > todayStr()) errs.push('日付を確認してください');
  if ((c.photo || c.photo_under) && !c.photo_consent) errs.push('写真を保存するには「本人の同意あり」にチェックしてください（同意がない場合は写真を外してください）');
  if (!c.findings.length && !c.symptoms.length && !zoneKeys(c.zones).length) errs.push('舌の所見か体の様子を、1つ以上選んでください');

  const toggle = (key: 'findings' | 'symptoms' | 'safety', id: string) => setC((x) => {
    const on = x[key].includes(id);
    let next = on ? x[key].filter((i) => i !== id) : [...x[key], id];
    if (key === 'findings' && !on && FINDING_MAP[id]?.single) next = next.filter((i) => i === id || FINDING_MAP[i]?.single !== FINDING_MAP[id].single);
    return { ...x, [key]: next };
  });

  // 体調記録からの夜間の排尿（直近14日）
  const night = useMemo(() => {
    const since = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
    const xs = bodyLogs.filter((l) => l.patient_id === p.id && l.date >= since && l.urine_night != null).map((l) => l.urine_night as number);
    return xs.length ? { avg: xs.reduce((a, b) => a + b, 0) / xs.length, n: xs.length } : null;
  }, [bodyLogs, p.id]);

  const live = scorePatterns(patterns, expandFindings(c.findings, c.zones), c.symptoms).slice(0, 3);

  const submit = async () => {
    setTouched(true);
    if (errs.length) return;
    setSaving(true);
    try {
      const photo = await storePhoto(c.photo, `tongue/${p.id}/${c.id}-main.jpg`);
      const photo_under = await storePhoto(c.photo_under, `tongue/${p.id}/${c.id}-under.jpg`);
      if (initial) {
        const gone = [initial.photo, initial.photo_under].filter((r) => r && r !== photo && r !== photo_under);
        if (gone.length) await deletePhotos(gone).catch(() => undefined);
      }
      const doc = { ...c, photo, photo_under };
      await save('tongue_checks', doc, initial ? '舌チェックを修正' : '舌チェックを保存');
      toast('舌チェックを保存しました');
      clear();
      onSaved(c.id);
    } catch (e) {
      toast((e as Error).message, 'warn');
    } finally {
      setSaving(false);
    }
  };

  const section = (n: number, title: string, sub?: string) => (
    <div className="mb-2 mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5"><span className="grid h-6 w-6 shrink-0 place-items-center self-center rounded-full bg-brand text-[12px] font-bold text-white">{n}</span><h4 className="whitespace-nowrap text-[16px] font-bold text-brand">{title}</h4>{sub && <span className="basis-full pl-8 text-[12px] text-muted sm:basis-auto sm:pl-0">{sub}</span>}</div>
  );

  return (
    <Card title={initial ? `舌チェックを修正（${initial.date}）` : '舌チェック'} subtitle="写真 → 舌の所見 → 部位 → 体の様子 → お通じ・ガス → 持病・薬 の順に入力します" icon={<Edit3 size={18} />}>
      <div className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="実施日" required><TextInput type="date" value={c.date} max={todayStr()} onChange={(e) => setC((x) => ({ ...x, date: e.target.value }))} /></Field>
          <Field label="担当"><TextInput value={c.staff} onChange={(e) => setC((x) => ({ ...x, staff: e.target.value }))} /></Field>
        </div>

        <section>
          {section(1, '写真', '任意。色の補正と前回比較に使います')}
          <details className="mb-3 rounded-xl border border-line bg-beige-50 px-3 py-2 text-sm" open={!c.photo && !c.photo_under}>
            <summary className="cursor-pointer font-bold text-brand">撮り方の見本（○と×）</summary>
            <div className="mt-2"><PhotoGuide compact /></div>
            <ul className="mt-2 list-disc pl-5 text-[13px]">{PHOTO_TIPS.map((t) => <li key={t}>{t}</li>)}</ul>
          </details>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <PhotoInput label="舌の表" value={c.photo} onChange={(v) => setC((x) => ({ ...x, photo: v, samples: v === x.photo ? x.samples : [] }))} />
              {mainSrc && <ColorSampler src={mainSrc} samples={c.samples} onChange={(s) => setC((x) => ({ ...x, samples: s }))} />}
              <ColorReadout samples={c.samples} current={c.findings} onApply={(id) => { if (!c.findings.includes(id)) toggle('findings', id); }} />
            </div>
            <div className="space-y-2">
              <PhotoInput label="舌の裏" under value={c.photo_under} onChange={(v) => setC((x) => ({ ...x, photo_under: v }))} />
              <PhotoBox refId={c.photo_under} label="舌の裏（静脈を見る）" />
            </div>
          </div>
          {(c.photo || c.photo_under) && (
            <div className="mt-3 space-y-2">
              <label className="flex min-h-11 items-start gap-2 rounded-xl border border-line px-3 py-2 text-sm">
                <input type="checkbox" className="mt-1 h-5 w-5 accent-[#214d3d]" checked={c.photo_consent} onChange={(e) => setC((x) => ({ ...x, photo_consent: e.target.checked }))} />
                <span><b>本人の同意あり</b>：舌の写真を院内の記録として撮影・保存し、前回との比較に使うことに同意をもらった{IS_DEMO && <span className="block text-[12px] text-muted">お試し版では、写真はこの端末の中だけで使い、どこにも保存しません。</span>}</span>
              </label>
              <Field label="撮影の条件（次回も同じにするため）"><TextInput value={c.light} onChange={(e) => setC((x) => ({ ...x, light: e.target.value }))} placeholder="例：施術室の窓側・院のライト・午前" /></Field>
            </div>
          )}
        </section>

        <section>
          {section(2, '舌の所見', '見本の絵と見比べて選びます（舌の色は1つ）')}
          <div className="space-y-3">
            {FINDING_GROUPS.map((g) => (
              <fieldset key={g}>
                <legend className="mb-1.5 text-[14px] font-bold text-ink">{g}</legend>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                  {FINDINGS.filter((f) => f.group === g).map((f) => (
                    <FindingCard key={f.id} id={f.id} on={c.findings.includes(f.id)} onClick={() => toggle('findings', f.id)} />
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        </section>

        <section>
          {section(3, '部位ごとの様子', '舌の場所を押して、見えたことと関係する質問を選びます')}
          <ZonePicker zones={c.zones ?? {}} symptoms={c.symptoms} onZones={(z) => setC((x) => ({ ...x, zones: z }))} onSymptom={(id) => toggle('symptoms', id)} />
        </section>

        <section>
          {section(4, '体の様子', '本人に聞きながら選びます')}
          {night && <Notice tone="info" className="mb-2">体調記録（直近14日・{night.n}日分）：夜に排尿で起きた回数の平均 <b className="num">{night.avg.toFixed(1)}回</b>{night.avg >= 1 && !c.symptoms.includes('s_nocturia') && <button type="button" className="ml-2 underline" onClick={() => toggle('symptoms', 's_nocturia')}>「夜、トイレに起きる」を入れる</button>}</Notice>}
          <div className="space-y-3">
            {SYMPTOM_GROUPS.map((g) => {
              const items = SYMPTOMS.filter((s) => s.group === g && !s.hidden && (!s.female || p.sex === 'female'));
              return (
                <fieldset key={g}>
                  <legend className="mb-1.5 text-[14px] font-bold text-ink">{g}{g === '確認' && <span className="ml-2 text-[12px] font-normal text-muted">当てはまると受診の目安が出ます</span>}</legend>
                  <div className="flex flex-wrap gap-2">{items.map((s) => <Toggle key={s.id} on={c.symptoms.includes(s.id)} onClick={() => toggle('symptoms', s.id)} tone={g === '確認' ? 'warn' : 'brand'} sub={SYMPTOM_TCM[s.id] ? `東洋医学：${SYMPTOM_TCM[s.id]}` : undefined}>{s.label}</Toggle>)}</div>
                </fieldset>
              );
            })}
          </div>
        </section>

        <section>
          {section(5, 'お通じ・お腹のガス', '便の回数・形・色と、おなら・ガスの様子')}
          <GutPicker p={p} symptoms={c.symptoms} setSymptoms={(f) => setC((x) => ({ ...x, symptoms: f(x.symptoms) }))} />
        </section>

        <section>
          {section(6, '持病・飲んでいる薬', '食事・お灸・サプリの提案を安全に絞ります')}
          {(p.medical_history || p.medications) && (
            <p className="mb-2 rounded-lg bg-stone-50 px-3 py-2 text-[13px] text-muted">患者情報：既往歴「{p.medical_history || '—'}」／服薬「{p.medications || '—'}」{fromText.length > 0 && !initial && <>（ここから {fromText.map((i) => SAFETY_MAP[i].label).join('・')} を入れました）</>}</p>
          )}
          {(['持病・体の状態', '飲んでいる薬'] as const).map((g) => (
            <fieldset key={g} className="mb-3">
              <legend className="mb-1.5 text-[14px] font-bold text-ink">{g}</legend>
              <div className="flex flex-wrap gap-2">{SAFETY.filter((s) => s.group === g && (s.id !== 'h_pregnant' || p.sex === 'female')).map((s) => <Toggle key={s.id} on={c.safety.includes(s.id)} onClick={() => toggle('safety', s.id)} tone="warn">{s.label}</Toggle>)}</div>
            </fieldset>
          ))}
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          <Field label="院長からひとこと（患者さん用のシート・画像に載ります）"><TextArea value={c.comment} onChange={(e) => setC((x) => ({ ...x, comment: e.target.value }))} placeholder="例：まずはふくらはぎから、冷えとむくみの流れを変えていきましょう。" /></Field>
          <Field label="スタッフ用メモ（患者さんには出ません）"><TextArea value={c.notes} onChange={(e) => setC((x) => ({ ...x, notes: e.target.value }))} /></Field>
        </section>

        {(live.length > 0 || c.findings.length > 0) && (
          <div className="rounded-xl border border-sage-200 bg-brand-50 px-3 py-2.5 text-sm">
            <p className="mb-1 font-bold text-brand">今の入力での見立て</p>
            {live.map((s) => <p key={s.pattern.id}>{s.pattern.name}（{s.pattern.tcm_name}）<span className="num ml-1 text-muted">{s.score}点</span></p>)}
            <div className="mt-2 rounded-lg bg-white px-2 py-2">
              {(() => { const kn = kanNetsu(c.findings, c.symptoms, c.zones); return <KanNetsuScale compact pos={kn.pos} colorPos={colorHeat(readColors(c.samples).body)} label={kn.label} />; })()}
            </div>
          </div>
        )}

        {touched && errs.length > 0 && <Notice tone="alert">{errs.join('／')}</Notice>}
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" icon={<Save size={17} />} onClick={submit} disabled={saving}>{saving ? '保存中…' : '保存する'}</Button>
          <Button variant="ghost" onClick={() => { clear(); onCancel(); }}>{initial ? '修正をやめる' : '入力をやめる'}</Button>
        </div>
      </div>
    </Card>
  );
}

// ───────── 結果：東洋医学 → 生理学 → 養生 の流れ ─────────
function plan(pat: TonguePatternDef, eff: SafetyEffect) {
  const ok = (id: string) => !!POINT_MAP[id] && !eff.avoidPoints.has(id);
  const moxa = eff.noMoxa ? [] : pat.moxa.filter(ok);
  const press = [...pat.press.filter(ok), ...(eff.noMoxa ? pat.moxa.filter((i) => ok(i) && !pat.press.includes(i)) : [])];
  return { moxa, press };
}

function Step({ title, icon, children, last }: { title: string; icon?: React.ReactNode; children: React.ReactNode; last?: boolean }) {
  return (
    <div>
      <div className="rounded-xl border border-line bg-white px-3.5 py-3">
        <p className="mb-1 flex items-center gap-1.5 text-[14px] font-bold text-brand">{icon}{title}</p>
        <div className="text-[14px] leading-relaxed text-ink">{children}</div>
      </div>
      {!last && <div className="flex justify-center py-1 text-sage"><ArrowDown size={18} /></div>}
    </div>
  );
}

function FoodTcmList({ lines, compact }: { lines: string[]; compact?: boolean }) {
  const foods = foodTcmFrom(lines);
  const avoid = avoidTcmFrom(lines);
  if (!foods.length && !avoid.length) return null;
  return (
    <div className="mt-2 rounded-lg bg-beige-50 px-3 py-2 text-[13px]">
      <p className="mb-1 font-bold text-amber-900">東洋医学（薬膳）で見ると</p>
      {foods.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {foods.map((f) => <span key={f.key} className="rounded-full border border-amber-200 bg-white px-2 py-0.5">{f.name}<span className="ml-1 text-muted">{f.nature}・{f.taste}／{f.organs}</span></span>)}
        </div>
      )}
      {avoid.length > 0 && <ul className="mt-1 list-disc pl-5">{avoid.map((a) => <li key={a}>{a}</li>)}</ul>}
      {!compact && <p className="mt-1 text-[11px] text-muted">性（温める・冷ます）・味・入る臓（帰経）。本によって違いがあります。</p>}
    </div>
  );
}

function PatternFlow({ s, eff }: { s: PatternScore; eff: SafetyEffect }) {
  const pat = s.pattern;
  const { moxa, press } = plan(pat, eff);
  const hitF = s.hits.filter((h) => isTongueId(h));
  const hitS = s.hits.filter((h) => !isTongueId(h));
  const ul = (xs: string[]) => <ul className="list-disc space-y-0.5 pl-5">{xs.map((x) => <li key={x}>{x}</li>)}</ul>;
  return (
    <div className="rounded-2xl border border-sage-200 bg-beige-50 p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h4 className="text-[18px] font-bold text-brand">{pat.name}</h4>
        <span className="text-sm text-muted">{pat.tcm_name}</span>
        <Badge tone="muted" icon={false}>{s.score}点</Badge>
      </div>
      <Step title="見えたこと（東洋医学では）">
        <ul className="space-y-1">
          {[...hitF, ...hitS].map((h) => (
            <li key={h}><span className="mr-1 text-[11px] text-muted">{isTongueId(h) ? '舌' : '体'}</span>{labelOf(h)}{tcmOf(h) && <span className="text-amber-800"> → {tcmOf(h)}</span>}</li>
          ))}
        </ul>
      </Step>
      <Step title="東洋医学の見立て">
        <p>{pat.tcm}</p>
        {pat.tcm_links && pat.tcm_links.length > 0 && (
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-lg bg-beige-50 px-3 py-2 text-[13px]">
            {pat.tcm_links.map((l) => <React.Fragment key={l.label}><dt className="whitespace-nowrap font-bold text-muted">{l.label}</dt><dd className="m-0">{l.text}</dd></React.Fragment>)}
          </dl>
        )}
        <GogyoMini organs={pat.organs} />
      </Step>
      <Step title="生理学（基礎医学）で見ると">{ul(pat.physio)}</Step>
      <Step title="食事">
        {ul(pat.foods)}
        <FoodTcmList lines={pat.foods} />
      </Step>
      {(moxa.length > 0 || pat.moxa_note) && (
        <Step title="ご自宅でのセルフお灸" icon={<Flame size={16} />}>
          {moxa.length > 0 && <ul className="space-y-1">{moxa.map((i) => <li key={i}><b>{POINT_MAP[i].name}</b>（{POINT_MAP[i].kana}）{POINT_MAP[i].tcm && <span className="block text-[12.5px] text-amber-800">東洋医学：{POINT_MAP[i].tcm}</span>}</li>)}</ul>}
          {pat.moxa_note && <p className="text-[13px] text-muted">{pat.moxa_note}</p>}
          {moxa.length > 0 && <PointFigures ids={moxa} className="mt-2" />}
        </Step>
      )}
      {press.length > 0 && (
        <Step title="ツボ押し" icon={<Hand size={16} />}>
          <ul className="space-y-1">{press.map((i) => <li key={i}><b>{POINT_MAP[i].name}</b>：{POINT_MAP[i].find}{POINT_MAP[i].tcm && <span className="block text-[12.5px] text-amber-800">東洋医学：{POINT_MAP[i].tcm}</span>}</li>)}</ul>
          <PointFigures ids={press} className="mt-2" />
        </Step>
      )}
      <Step title="生活" last={!pat.supplements.length}>{ul(pat.lifestyle)}</Step>
      {pat.supplements.length > 0 && (
        <Step title="サプリを使うなら" last>
          <ul className="space-y-1.5">{pat.supplements.map((x) => {
            const blocked = suppBlocked(x.name, eff);
            return (
              <li key={x.name} className={blocked ? 'text-muted' : ''}><b className={blocked ? 'line-through' : ''}>{x.name}</b>：{x.why}
                {blocked ? <span className="block text-[13px] text-amber-800">この方には出しません（{blocked}）。患者さん用のシートにも載りません。</span> : x.caution && <span className="block text-[13px] text-amber-800">注意：{x.caution}</span>}
              </li>
            );
          })}</ul>
        </Step>
      )}
    </div>
  );
}

function ResultView({ p, check, prev, patterns }: { p: Patient; check: TongueCheck; prev?: TongueCheck; patterns: TonguePatternDef[] }) {
  const { save } = useStore();
  const toast = useToast();
  const ef = useMemo(() => expandFindings(check.findings, check.zones), [check.findings, check.zones]);
  const scores = useMemo(() => scorePatterns(patterns, ef, check.symptoms), [patterns, ef, check.symptoms]);
  const chosenIds = check.patterns_override ?? defaultChosen(scores);
  const chosen = scores.filter((s) => chosenIds.includes(s.pattern.id));
  const eff = safetyEffects(check.safety);
  const alerts = tongueAlerts(ef, check.symptoms, check.safety);
  const { src } = usePhoto(check.photo);
  const [compare, setCompare] = useState(false);
  const nutrients = [...new Set(chosen.flatMap((s) => s.pattern.nutrients))] as NutrientKey[];

  const setChosen = async (ids: string[]) => {
    await save('tongue_checks', { ...check, patterns_override: ids }, '舌チェックの見立てを選択');
    toast('患者さんに出す見立てを変えました');
  };

  const cur = [...check.findings, ...zoneKeys(check.zones)];
  const old = prev ? [...prev.findings, ...zoneKeys(prev.zones)] : [];
  const added = prev ? cur.filter((f) => !old.includes(f)) : [];
  const removed = prev ? old.filter((f) => !cur.includes(f)) : [];

  return (
    <div className="space-y-5">
      {alerts.filter((a) => a.tone === 'alert').map((a) => <Notice key={a.text} tone="alert" title="すぐに確認">{a.text}</Notice>)}

      {(check.photo || check.photo_under) ? (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            {src ? (check.samples.length ? <ColorSampler src={src} samples={check.samples} readOnly /> : <PhotoBox refId={check.photo} label="舌の表" />) : <PhotoBox refId={check.photo} label="舌の表" />}
            <PhotoBox refId={check.photo_under} label="舌の裏" />
          </div>
          <ColorReadout samples={check.samples} />
          {check.light && <p className="text-[12px] text-muted">撮影の条件：{check.light}</p>}
        </div>
      ) : <p className="text-sm text-muted">写真なし{check.is_demo ? '（架空データ）' : ''}</p>}

      {prev && (
        <div className="rounded-xl border border-line px-3 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm"><b>前回（{md(prev.date)}）との違い</b>
              {added.length === 0 && removed.length === 0 ? '：舌の所見は同じ' : ''}</p>
            {(prev.photo || check.photo) && <Button size="sm" variant="ghost" icon={<Columns2 size={15} />} onClick={() => setCompare((v) => !v)}>{compare ? '写真の比較を閉じる' : '写真を並べて比べる'}</Button>}
          </div>
          {added.length > 0 && <p className="text-sm">新しく見られる：{added.map(labelOf).join('・')}</p>}
          {removed.length > 0 && <p className="text-sm text-emerald-800">見られなくなった：{removed.map(labelOf).join('・')}</p>}
          {compare && <div className="mt-2 grid grid-cols-2 gap-2"><PhotoBox refId={prev.photo} label={`前回 ${prev.date}`} /><PhotoBox refId={check.photo} label={`今回 ${check.date}`} /></div>}
        </div>
      )}

      <div>
        <h4 className="mb-1.5 text-[15px] font-bold text-brand">舌の所見</h4>
        <div className="flex flex-wrap gap-1.5">
          {check.findings.length ? check.findings.map((f) => <span key={f} className="rounded-full border border-sage-200 bg-white px-2.5 py-1 text-[13px]">{labelOf(f)}<span className="ml-1 text-[11px] text-muted">{FINDING_MAP[f]?.label}</span></span>) : <span className="text-sm text-muted">選択なし</span>}
        </div>
        {check.symptoms.filter((x) => !isGut(x)).length > 0 && <p className="mt-2 text-sm text-muted">体の様子：{check.symptoms.filter((x) => !isGut(x)).map(labelOf).join('・')}</p>}
        {check.safety.length > 0 && <p className="mt-1 text-sm text-amber-800">持病・薬：{check.safety.map((i) => SAFETY_MAP[i]?.label ?? i).join('・')}</p>}
      </div>

      <div className="rounded-xl border border-line px-3 py-3">
        <h4 className="mb-2 text-[15px] font-bold text-brand">寒熱のものさし</h4>
        {(() => { const kn = kanNetsu(check.findings, check.symptoms, check.zones); return <KanNetsuScale pos={kn.pos} colorPos={colorHeat(readColors(check.samples).body)} label={kn.label} detail={kn.detail} />; })()}
      </div>
      <LearnedNotes findings={ef} />
      <ZoneResult zones={check.zones} />
      <GutResult symptoms={check.symptoms} />

      <div>
        <h4 className="mb-1.5 text-[15px] font-bold text-brand">見立ての候補</h4>
        {scores.length === 0 ? <Notice tone="good">大きな偏りを示す組み合わせは見られません。</Notice> : (
          <ul className="space-y-1.5">
            {scores.map((s) => {
              const on = chosenIds.includes(s.pattern.id);
              return (
                <li key={s.pattern.id} className="grid grid-cols-[auto_1fr_auto] items-center gap-2">
                  <input type="checkbox" className="h-5 w-5 accent-[#214d3d]" checked={on} aria-label={`${s.pattern.name}を患者さんに出す`}
                    onChange={() => setChosen(on ? chosenIds.filter((i) => i !== s.pattern.id) : [...chosenIds, s.pattern.id])} />
                  <div className="min-w-0">
                    <p className="text-[14px]"><b>{s.pattern.name}</b><span className="ml-1.5 text-[12px] text-muted">{s.pattern.tcm_name}</span></p>
                    <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-sage-100"><div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, s.pct)}%` }} /></div>
                  </div>
                  <span className="num text-[13px] text-muted">{s.score}点</span>
                </li>
              );
            })}
          </ul>
        )}
        {scores.length > 0 && <p className="mt-1 text-[12px] text-muted">チェックを入れた見立てが、下の説明と患者さん用のシート・画像に出ます（最初は点数の高いもの）。</p>}
      </div>

      {chosen.map((s) => <PatternFlow key={s.pattern.id} s={s} eff={eff} />)}

      {eff.notes.length > 0 && (
        <Notice tone="warn" title="持病・薬に合わせた注意">
          <ul className="list-disc pl-5">{eff.notes.map((n) => <li key={n.text}><b>{n.area}</b>：{n.text}</li>)}</ul>
        </Notice>
      )}
      {alerts.filter((a) => a.tone !== 'alert').length > 0 && (
        <Notice tone="info" title="受診の目安">
          <ul className="list-disc pl-5">{alerts.filter((a) => a.tone !== 'alert').map((a) => <li key={a.text}>{a.text}</li>)}</ul>
        </Notice>
      )}

      {nutrients.length > 0 && !IS_DEMO && (
        <div>
          <h4 className="mb-2 text-[15px] font-bold text-brand">関係する栄養素の摂取状況</h4>
          <NutrientLink p={p} keys={nutrients} />
        </div>
      )}
      {check.comment && <div className="rounded-xl border border-beige-200 bg-white px-3 py-2.5 text-sm"><b className="text-brand">院長からひとこと</b><p className="mt-0.5">{check.comment}</p></div>}
      {check.notes && <p className="text-sm text-muted">スタッフ用メモ：{check.notes}</p>}
      <p className="text-[12px] text-muted">{TONGUE_NOTE}</p>
    </div>
  );
}

// ───────── 患者さん用シート（A4） ─────────
function SheetBody({ p, check, patterns, clinic, photo, under }: { p: Patient; check: TongueCheck; patterns: TonguePatternDef[]; clinic: string; photo: string | null; under: string | null }) {
  const ef = expandFindings(check.findings, check.zones);
  const scores = scorePatterns(patterns, ef, check.symptoms);
  const ids = check.patterns_override ?? defaultChosen(scores);
  const chosen = scores.filter((s) => ids.includes(s.pattern.id));
  const eff = safetyEffects(check.safety);
  const alerts = tongueAlerts(ef, check.symptoms, check.safety);
  const zs = zoneSummary(check.zones);
  const gutNotes = GUT_NOTES.filter((n) => n.ids.some((i) => check.symptoms.includes(i)));
  const gutTips = [...new Set(GUT_TIPS.filter((t) => t.ids.some((i) => check.symptoms.includes(i))).flatMap((t) => t.tips))];
  const gutSel = check.symptoms.filter(isGut);
  const allMoxa = [...new Set(chosen.flatMap((s) => plan(s.pattern, eff).moxa))];
  const allPress = [...new Set(chosen.flatMap((s) => plan(s.pattern, eff).press))].filter((i) => !allMoxa.includes(i));
  const pts = [...allMoxa, ...allPress];
  const views = [...new Set(pts.map((i) => POINT_MAP[i].view))];
  const supps = chosen.flatMap((s) => s.pattern.supplements).filter((x) => !suppBlocked(x.name, eff));
  return (
    <div>
      <h1>舌チェックの結果</h1>
      <div className="meta"><span>{p.name} 様</span><span>実施日：{check.date}</span><span>担当：{check.staff}</span></div>
      {(photo || under) && (
        <div style={{ display: 'flex', gap: '4mm', margin: '2mm 0 3mm' }}>
          {photo && <img src={photo} alt="舌の表" style={{ height: '48mm', maxWidth: '80mm', objectFit: 'contain', borderRadius: '2mm', border: '1px solid #d5ddd8' }} />}
          {under && <img src={under} alt="舌の裏" style={{ height: '48mm', maxWidth: '80mm', objectFit: 'contain', borderRadius: '2mm', border: '1px solid #d5ddd8' }} />}
        </div>
      )}
      <h2>今回の舌の様子</h2>
      <p>{check.findings.length ? check.findings.map(labelOf).join('、') : zs.length ? '' : '—'}</p>
      {zs.length > 0 && <p>{zs.map((z) => `${z.zone.short}（${z.zone.organ}）：${z.signs.join('・')}`).join('　')}</p>}
      {(() => { const kn = kanNetsu(check.findings, check.symptoms, check.zones); return <div style={{ margin: '2mm 0 1mm', maxWidth: '130mm' }}><KanNetsuScale compact pos={kn.pos} label={kn.label} detail={kn.detail} /></div>; })()}
      {gutSel.length > 0 && (
        <>
          <h2>お通じ・お腹のガス</h2>
          <p>{gutSel.map(labelOf).join('、')}</p>
          {gutNotes.slice(0, 3).map((n) => <p key={n.title} style={{ margin: '0.8mm 0' }}><b>{n.title}：</b>{n.physio}</p>)}
          {gutTips.length > 0 && <ul>{gutTips.slice(0, 6).map((t) => <li key={t}>{t}</li>)}</ul>}
        </>
      )}
      <h2>いまの体の傾向</h2>
      {chosen.length === 0 ? <p>大きな偏りは見られません。今の生活を続けましょう。</p> : chosen.map((s) => (
        <div key={s.pattern.id} style={{ marginBottom: '3mm' }}>
          <p style={{ fontWeight: 700, color: '#214d3d', margin: '1mm 0' }}>{s.pattern.name}（{s.pattern.tcm_name}）：{s.pattern.summary}</p>
          <p style={{ margin: '0.5mm 0' }}><b>東洋医学では：</b>{s.pattern.tcm}</p>
          {(s.pattern.tcm_links ?? []).filter((l) => ['臓腑', '気・血・水', '治し方の方針'].includes(l.label)).map((l) => <p key={l.label} style={{ margin: '0.3mm 0 0.3mm 3mm', fontSize: '9.5pt' }}>・{l.label}：{l.text}</p>)}
          <p style={{ margin: '0.5mm 0' }}><b>体のしくみで見ると：</b></p>
          <ul>{s.pattern.physio.slice(0, 4).map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      ))}
      {chosen.length > 0 && (
        <>
          <h2>おすすめの養生</h2>
          <table>
            <tbody>
              <tr><th style={{ width: '24mm' }}>食事</th><td><ul style={{ margin: 0 }}>{[...new Set(chosen.flatMap((s) => s.pattern.foods))].slice(0, 8).map((x) => <li key={x}>{x}</li>)}</ul>
                {foodTcmFrom([...new Set(chosen.flatMap((s) => s.pattern.foods))].slice(0, 8)).length > 0 && <p style={{ margin: '1mm 0 0', fontSize: '9pt', color: '#7a4a10' }}>薬膳では：{foodTcmFrom([...new Set(chosen.flatMap((s) => s.pattern.foods))].slice(0, 8)).map((f) => `${f.name}（${f.nature}・${f.organs}）`).join('、')}</p>}</td></tr>
              {allMoxa.length > 0 && <tr><th>ご自宅での<br />セルフお灸</th><td><ul style={{ margin: 0 }}>{allMoxa.map((i) => <li key={i}><b>{POINT_MAP[i].name}</b>（{POINT_MAP[i].kana}）：{POINT_MAP[i].find}{POINT_MAP[i].tcm && <span style={{ color: '#7a4a10' }}>（{POINT_MAP[i].tcm}）</span>}</li>)}</ul></td></tr>}
              {allPress.length > 0 && <tr><th>ツボ押し</th><td><ul style={{ margin: 0 }}>{allPress.map((i) => <li key={i}><b>{POINT_MAP[i].name}</b>（{POINT_MAP[i].kana}）：{POINT_MAP[i].find}</li>)}</ul></td></tr>}
              <tr><th>生活</th><td><ul style={{ margin: 0 }}>{[...new Set(chosen.flatMap((s) => s.pattern.lifestyle))].slice(0, 6).map((x) => <li key={x}>{x}</li>)}</ul></td></tr>
              {supps.length > 0 && <tr><th>サプリ</th><td><ul style={{ margin: 0 }}>{supps.map((x) => <li key={x.name}><b>{x.name}</b>：{x.why}{x.caution && <> 注意：{x.caution}</>}</li>)}</ul></td></tr>}
            </tbody>
          </table>
          {views.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3mm', breakInside: 'avoid' }}>
              {views.map((v) => <div key={v} style={{ width: '38mm', border: '1px solid #e3e7e4', borderRadius: '2mm', padding: '1mm' }}><PointFigure view={v} ids={pts} /></div>)}
            </div>
          )}
          {allMoxa.length > 0 && (
            <div className="note"><b>セルフお灸の注意</b><ul style={{ margin: '1mm 0 0' }}>{MOXA_GUIDE.slice(1, 5).map((x) => <li key={x}>{x}</li>)}</ul></div>
          )}
        </>
      )}
      {(eff.notes.length > 0 || alerts.length > 0) && (
        <div className="note">
          {eff.notes.map((n) => <p key={n.text} style={{ margin: '0.5mm 0' }}>・{n.text}</p>)}
          {alerts.map((a) => <p key={a.text} style={{ margin: '0.5mm 0' }}>・{a.text}</p>)}
        </div>
      )}
      {check.comment && <><h2>院長からひとこと</h2><p>{check.comment}</p></>}
      <div className="foot"><span>{TONGUE_NOTE}</span><span>{clinic}</span></div>
    </div>
  );
}

function SheetButton({ p, check, patterns }: { p: Patient; check: TongueCheck; patterns: TonguePatternDef[] }) {
  const { settings } = useStore();
  const [open, setOpen] = useState(false);
  const { src: photo } = usePhoto(open ? check.photo : null);
  const { src: under } = usePhoto(open ? check.photo_under : null);
  return (
    <>
      <Button size="sm" icon={<Printer size={15} />} onClick={() => setOpen(true)}>患者さん用シート（A4）</Button>
      <PrintPreview open={open} onClose={() => setOpen(false)} title={`舌チェック_${p.name}_${check.date}`}>
        <SheetBody p={p} check={check} patterns={patterns} clinic={settings.clinic_name || 'ほさか整骨院'} photo={photo} under={under} />
      </PrintPreview>
    </>
  );
}

function LineImageButton({ p, check, patterns }: { p: Patient; check: TongueCheck; patterns: TonguePatternDef[] }) {
  const { settings } = useStore();
  const toast = useToast();
  const [img, setImg] = useState<{ url: string; blob: Blob } | null>(null);
  const [busy, setBusy] = useState(false);
  const make = async () => {
    setBusy(true);
    try {
      const scores = scorePatterns(patterns, expandFindings(check.findings, check.zones), check.symptoms);
      const ids = check.patterns_override ?? defaultChosen(scores);
      const chosen = scores.filter((s) => ids.includes(s.pattern.id));
      const eff = safetyEffects(check.safety);
      const moxa = [...new Set(chosen.flatMap((s) => plan(s.pattern, eff).moxa))];
      const press = [...new Set(chosen.flatMap((s) => plan(s.pattern, eff).press))].filter((i) => !moxa.includes(i));
      const photo = check.photo ? await loadPhoto(check.photo).catch(() => null) : null;
      const blob = await makeLineImage({
        clinic: settings.clinic_name || 'ほさか整骨院',
        name: p.name.replace(/（架空）/, ''),
        date: check.date,
        photo,
        types: chosen.map((s) => ({ name: s.pattern.name, summary: s.pattern.summary, tcm: (() => { const l = s.pattern.tcm_links?.find((x) => x.label === '治し方の方針'); return l ? `東洋医学：${s.pattern.tcm_name}／${l.text}` : `東洋医学：${s.pattern.tcm_name}`; })() })),
        foods: [...new Set(chosen.flatMap((s) => s.pattern.foods))].slice(0, 4),
        moxa: moxa.map((i) => `${POINT_MAP[i].name}（${POINT_MAP[i].kana}）：${POINT_MAP[i].find}`).slice(0, 3),
        press: press.map((i) => `${POINT_MAP[i].name}（${POINT_MAP[i].kana}）：${POINT_MAP[i].find}`).slice(0, 2),
        life: [...new Set(chosen.flatMap((s) => s.pattern.lifestyle))].slice(0, 3),
        gut: [...new Set(GUT_TIPS.filter((t) => t.ids.some((i) => check.symptoms.includes(i))).flatMap((t) => t.tips))].slice(0, 3),
        comment: check.comment,
        note: TONGUE_NOTE + (moxa.length ? '　お灸は「熱い」と感じたらすぐ外してください。' : ''),
      });
      setImg({ url: URL.createObjectURL(blob), blob });
    } catch (e) {
      toast((e as Error).message || '画像をつくれませんでした', 'warn');
    } finally { setBusy(false); }
  };
  const name = `舌チェック_${check.date}.png`;
  const share = async () => {
    if (!img) return;
    const file = new File([img.blob], name, { type: 'image/png' });
    const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
    if (nav.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: '舌チェックの結果' }); return; } catch { return; }
    }
    const a = document.createElement('a'); a.href = img.url; a.download = name; a.click();
  };
  return (
    <>
      <Button size="sm" icon={<ImageDown size={15} />} onClick={make} disabled={busy}>{busy ? '作成中…' : 'LINE用の画像'}</Button>
      <Modal open={!!img} onClose={() => { if (img) URL.revokeObjectURL(img.url); setImg(null); }} title="LINE用の画像" wide
        footer={<Button variant="primary" icon={<Share2 size={16} />} onClick={share}>共有・保存</Button>}>
        {img && <img src={img.url} alt="舌チェックの結果の画像" className="mx-auto w-full max-w-[420px] rounded-lg border border-line" />}
        <p className="mt-2 text-[12px] text-muted">「共有・保存」からLINEを選ぶと、そのまま送れます（パソコンでは画像として保存されます）。</p>
      </Modal>
    </>
  );
}

// ───────── 記録タブ ─────────
function TongueBody({ p, patterns }: { p: Patient; patterns: TonguePatternDef[] }) {
  const { tongueChecks, remove } = useStore();
  const confirm = useConfirm();
  const toast = useToast();
  const checks = useMemo(() => tongueChecks.filter((s) => s.patient_id === p.id), [tongueChecks, p.id]);
  const [selId, setSelId] = useState<string | null>(null);
  const [mode, setMode] = useDraft<'none' | 'new' | string>(`tongue-open:${p.id}`, () => 'none');
  const sel = checks.find((c) => c.id === selId) ?? checks[0];
  const prev = sel ? checks[checks.indexOf(sel) + 1] : undefined;
  const editing = mode !== 'none' && mode !== 'new' ? checks.find((c) => c.id === mode) : undefined;

  return (
    <div className="space-y-5">
      {mode === 'none' && <Button variant="primary" icon={<Plus size={17} />} onClick={() => setMode('new')}>新しく舌チェックをする</Button>}
      {(mode === 'new' || editing) && (
        <TongueForm key={editing?.id ?? 'new'} p={p} initial={editing} patterns={patterns} onSaved={(id) => { setSelId(id); setMode('none'); }} onCancel={() => setMode('none')} />
      )}
      {!sel ? (mode === 'none' && <EmptyState icon={<ScanFace size={32} />} title="舌チェックの記録はまだありません">舌の写真と所見、体の様子を入れると、東洋医学の見立てと生理学での説明、食事・セルフお灸・ツボ押し・生活の提案が出ます。</EmptyState>) : (
        <Card title={`結果（${sel.date}）`} subtitle={`担当：${sel.staff}`}
          actions={<>
            <SheetButton p={p} check={sel} patterns={patterns} />
            <LineImageButton p={p} check={sel} patterns={patterns} />
            {!sel.is_demo && <Button size="sm" variant="ghost" icon={<Pencil size={15} />} onClick={() => setMode(sel.id)}>修正</Button>}
            <Button size="sm" variant="ghost" icon={<Trash2 size={15} />} onClick={async () => {
              if (!(await confirm({ title: '舌チェックを削除しますか？', message: `${sel.date} の記録${sel.photo || sel.photo_under ? 'と写真' : ''}を削除します。元に戻せません。`, ok: '削除する', danger: true }))) return;
              await deletePhotos([sel.photo, sel.photo_under]).catch(() => undefined);
              await remove('tongue_checks', sel.id, '舌チェックを削除'); setSelId(null); toast('削除しました');
            }}>削除</Button>
          </>}>
          <ResultView p={p} check={sel} prev={prev} patterns={patterns} />
        </Card>
      )}
      {checks.length > 0 && (
        <Card title="記録の一覧">
          <ul className="divide-y divide-line">
            {checks.map((c) => {
              const top = scorePatterns(patterns, expandFindings(c.findings, c.zones), c.symptoms)[0];
              return (
                <li key={c.id}>
                  <button type="button" onClick={() => setSelId(c.id)} className={cx('flex w-full flex-wrap items-center justify-between gap-2 px-2 py-2.5 text-left hover:bg-brand-50', sel?.id === c.id && 'bg-brand-50')}>
                    <span><span className="num font-bold">{c.date}</span><span className="ml-2 text-sm text-muted">{c.staff}</span>{(c.photo || c.photo_under) && <Camera size={14} className="ml-2 inline text-sage" aria-label="写真あり" />}</span>
                    <span className="text-sm">{top ? top.pattern.name : '偏りなし'}<span className="ml-2 text-muted">{c.findings.slice(0, 3).map(labelOf).join('・')}</span></span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}

// ───────── 舌の見方（辞典） ─────────
function GuideTab({ patterns }: { patterns: TonguePatternDef[] }) {
  return (
    <div className="space-y-5">
      <Notice tone="info">舌の見え方を、東洋医学の見方と生理学（基礎医学）の見方で並べています。絵は見分けるための見本で、実際の色は照明やカメラで変わります。</Notice>
      <Card title="撮り方の見本"><PhotoGuide /></Card>
      <Card title="東洋医学の基本（舌診と五行）">
        <ul className="mb-3 list-disc space-y-1 pl-5 text-[14px]">{TONGUE_BASICS.map((t) => <li key={t}>{t}</li>)}</ul>
        <GogyoTable />
        <p className="mt-2 text-[12px] text-muted">見立ての説明では、関係する臓をこの表で色づけしています。</p>
      </Card>
      <Card title="寒熱のものさし">
        <KanNetsuScale pos={null} />
        <ul className="mt-3 list-disc space-y-1 pl-5 text-[14px]">
          <li>左ほど冷え（寒）：舌は白っぽく、苔は白く湿りやすい。体を温める力（陽気）の不足。さらに左の青紫は、強い冷えで血の巡りも滞る状態。</li>
          <li>真ん中が正常：うすいピンク（淡紅）に、うすい白い苔。</li>
          <li>右ほど熱：舌は赤く、深い赤（絳）になるほど熱が強い。苔が黄色く厚ければこもった熱（実熱）、苔が少なくひび割れがあれば潤い不足による熱（虚熱・陰液不足）。さらに右の絳紫は、熱で血の巡りも滞る状態。</li>
          <li>▼の位置は、舌の色を土台にして、苔や体の様子で少し動かしています。</li>
          <li>結果の▼は所見と体の様子から、△は写真の色から出した目安。写真の色の目安は、寒熱の順に並んだ舌の見本表の色を測って合わせています。</li>
        </ul>
      </Card>
      <Card title="舌の部位">
        <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
          <TongueZoneMap zones={{}} size={180} />
          <ul className="divide-y divide-line">
            {ZONES.map((z) => (
              <li key={z.id} className="py-2 text-[14px]">
                <p className="font-bold">{z.label}<span className="ml-2 text-[12px] font-normal text-muted">東洋医学では {z.organ}</span></p>
                <p><span className="mr-1 rounded bg-beige px-1.5 py-0.5 text-[11px] font-bold">東洋医学</span>{z.tcm}</p>
                <p className="mt-0.5"><span className="mr-1 rounded bg-brand-50 px-1.5 py-0.5 text-[11px] font-bold text-brand">生理学</span>{z.physio}</p>
              </li>
            ))}
          </ul>
        </div>
      </Card>
      {FINDING_GROUPS.map((g) => (
        <Card key={g} title={g}>
          <ul className="divide-y divide-line">
            {FINDINGS.filter((f) => f.group === g).map((f) => {
              const rel = patterns.filter((p) => p.triggers[f.id]);
              return (
                <li key={f.id} className="flex gap-3 py-2.5">
                  <TongueIllust id={f.id} size={60} title={`${f.plain}の見本`} />
                  <div className="min-w-0 flex-1">
                  <p className="font-bold text-ink">{f.plain}<span className="ml-2 text-[13px] font-normal text-muted">{f.label}</span></p>
                  <div className="mt-1 grid gap-1.5 text-[14px] sm:grid-cols-2">
                    <p><span className="mr-1 rounded bg-beige px-1.5 py-0.5 text-[11px] font-bold text-ink">東洋医学</span>{f.tcm}</p>
                    <p><span className="mr-1 rounded bg-brand-50 px-1.5 py-0.5 text-[11px] font-bold text-brand">生理学</span>{f.physio}</p>
                  </div>
                  {rel.length > 0 && <p className="mt-1 text-[12px] text-muted">関係する見立て：{rel.map((p) => p.name).join('・')}</p>}
                  <LearnedFor id={f.id} />
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      ))}
      <Card title="便の形（ブリストル便形状スケール）とお腹のガス">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {GUT_BRISTOL.map((o, i) => (
            <div key={o.id} className="flex items-center gap-2 rounded-xl border border-line px-2 py-1.5">
              <BristolIcon type={i + 1} size={46} />
              <span className="text-[13px]"><b>{i + 1} {o.label}</b><span className="block text-[11px] text-muted">{o.sub}</span></span>
            </div>
          ))}
        </div>
        <ul className="mt-3 divide-y divide-line">
          {GUT_NOTES.map((n) => (
            <li key={n.title} className="py-2 text-[14px]">
              <p className="font-bold">{n.title}</p>
              <p><span className="mr-1 rounded bg-beige px-1.5 py-0.5 text-[11px] font-bold">東洋医学</span>{n.tcm}</p>
              <p className="mt-0.5"><span className="mr-1 rounded bg-brand-50 px-1.5 py-0.5 text-[11px] font-bold text-brand">生理学</span>{n.physio}</p>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="食材の性質（薬膳）">
        <p className="mb-2 text-[13px] text-muted">性（温める・冷ます）・味・入る臓（帰経）。本によって違いがあるため目安です。</p>
        <div className="scroll-x">
          <table className="w-full min-w-[420px] border-collapse text-[13px]">
            <thead><tr>{['食材', '性', '味', '入る臓'].map((h) => <th key={h} className="border border-line bg-beige-50 px-2 py-1 text-left">{h}</th>)}</tr></thead>
            <tbody>{FOOD_TCM.map((f) => <tr key={f.key}><td className="border border-line px-2 py-1">{f.name}</td><td className="border border-line px-2 py-1">{f.nature}</td><td className="border border-line px-2 py-1">{f.taste}</td><td className="border border-line px-2 py-1">{f.organs}</td></tr>)}</tbody>
          </table>
        </div>
      </Card>
      <Card title="見立ての一覧">
        <ul className="divide-y divide-line">
          {patterns.map((p) => (
            <li key={p.id} className="py-2.5">
              <p className="font-bold text-brand">{p.name}<span className="ml-2 text-[13px] font-normal text-muted">{p.tcm_name}</span></p>
              <p className="text-[14px]">{p.summary}</p>
              {(p.tcm_links ?? []).filter((l) => l.label === '治し方の方針' || l.label === '臓腑').map((l) => <p key={l.label} className="text-[13px] text-muted">{l.label}：{l.text}</p>)}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

// ───────── ツボとセルフお灸 ─────────
function PointsTab() {
  return (
    <div className="space-y-5">
      <Notice tone="warn">{STAFF_MOXA_NOTE}</Notice>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="セルフお灸の基本" icon={<Flame size={18} />}><ul className="list-disc space-y-1 pl-5 text-[14px]">{MOXA_GUIDE.map((x) => <li key={x}>{x}</li>)}</ul></Card>
        <Card title="ツボ押しの基本" icon={<Hand size={18} />}><ul className="list-disc space-y-1 pl-5 text-[14px]">{PRESS_GUIDE.map((x) => <li key={x}>{x}</li>)}</ul></Card>
      </div>
      {ALL_VIEWS.map((v) => (
        <Card key={v} title={VIEW_LABEL[v]}>
          <div className="grid gap-4 sm:grid-cols-[220px_1fr]">
            <PointFigure view={v} className="mx-auto w-full max-w-[240px]" compact />
            <ul className="space-y-2">
              {POINTS.filter((p) => p.view === v).map((p) => (
                <li key={p.id} className="text-[14px]">
                  <p><b className="text-[15px]">{p.name}</b><span className="ml-1 text-muted">（{p.kana}・{p.meridian} {p.code}）</span>{!p.moxa && <Badge tone="muted" className="ml-1">ツボ押し向き</Badge>}{p.avoidPregnancy && <Badge tone="warn" className="ml-1">妊娠中は避ける</Badge>}</p>
                  <p>探し方：{p.find}</p>
                  <p className="text-muted">{p.effect}</p>
                  {p.tcm && <p className="text-[13px] text-amber-800">東洋医学：{p.tcm}</p>}
                </li>
              ))}
            </ul>
          </div>
        </Card>
      ))}
      <p className="text-[12px] text-muted">図は位置の目安です。実際は「探し方」の文を読みながら、指でくぼみや骨の位置を確かめてください。</p>
    </div>
  );
}

// ───────── 中身の編集（院長用） ─────────
const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
const EDIT_NUTRIENTS: NutrientKey[] = ['protein', 'k', 'mg', 'ca', 'fe', 'zn', 'vitA', 'vitD', 'vitE', 'vitB1', 'vitB2', 'vitB6', 'vitB12', 'folate', 'vitC', 'fiber'];

function PatternEditor({ open, value, onClose, onSave }: { open: boolean; value: TonguePatternDef | null; onClose: () => void; onSave: (p: TonguePatternDef) => void }) {
  const [d, setD] = useState<TonguePatternDef | null>(value);
  const [txt, setTxt] = useState({ physio: '', foods: '', lifestyle: '', supps: '', links: '' });
  useEffect(() => {
    setD(value);
    if (value) setTxt({ physio: value.physio.join('\n'), foods: value.foods.join('\n'), lifestyle: value.lifestyle.join('\n'), supps: value.supplements.map((s) => [s.name, s.why, s.caution].join('｜')).join('\n'), links: (value.tcm_links ?? []).map((l) => `${l.label}｜${l.text}`).join('\n') });
  }, [value]);
  if (!d) return null;
  const set = <K extends keyof TonguePatternDef>(k: K, v: TonguePatternDef[K]) => setD((x) => (x ? { ...x, [k]: v } : x));
  const cycle = (id: string) => {
    const w = d.triggers[id] ?? 0;
    const next = { ...d.triggers };
    if (w >= 3) delete next[id]; else next[id] = w + 1;
    set('triggers', next);
  };
  const tog = (k: 'moxa' | 'press', id: string) => set(k, d[k].includes(id) ? d[k].filter((i) => i !== id) : [...d[k], id]);
  const done = () => {
    onSave({
      ...d,
      physio: lines(txt.physio), foods: lines(txt.foods), lifestyle: lines(txt.lifestyle),
      supplements: lines(txt.supps).map((l) => { const [name, why = '', caution = ''] = l.split(/[｜|]/).map((x) => x.trim()); return { name, why, caution }; }).filter((s) => s.name),
      tcm_links: lines(txt.links).map((l) => { const [label, ...rest] = l.split(/[｜|]/); return { label: label.trim(), text: rest.join('｜').trim() }; }).filter((l) => l.label && l.text),
    });
  };
  const trig = (id: string, label: string) => {
    const w = d.triggers[id] ?? 0;
    return (
      <button key={id} type="button" onClick={() => cycle(id)}
        className={cx('min-h-9 rounded-full border px-3 text-[13px]', w === 0 ? 'border-sage-200 bg-white text-muted' : w === 1 ? 'border-sage bg-sage-100 text-ink' : w === 2 ? 'border-brand-600 bg-brand-100 text-ink' : 'border-brand bg-brand text-white')}>
        {label}{w > 0 && <b className="num ml-1">{w}</b>}
      </button>
    );
  };
  return (
    <Modal open={open} onClose={onClose} title={`見立てを編集：${d.name || '新しい見立て'}`} wide="xl"
      footer={<><Button onClick={onClose}>キャンセル</Button><Button variant="primary" icon={<Save size={16} />} onClick={done} disabled={!d.name.trim()}>保存する</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="患者さん向けの呼び名" required><TextInput value={d.name} onChange={(e) => set('name', e.target.value)} /></Field>
          <Field label="東洋医学での呼び名"><TextInput value={d.tcm_name} onChange={(e) => set('tcm_name', e.target.value)} /></Field>
          <Field label="ひとことで"><TextInput value={d.summary} onChange={(e) => set('summary', e.target.value)} /></Field>
        </div>
        <Field label="東洋医学での見方"><TextArea value={d.tcm} onChange={(e) => set('tcm', e.target.value)} /></Field>
        <Field label="東洋医学の関連" hint="1行に1つ。「見出し｜内容」の形（例：治し方の方針｜温陽利水）"><TextArea value={txt.links} onChange={(e) => setTxt((x) => ({ ...x, links: e.target.value }))} className="min-h-[140px]" /></Field>
        <Field group label="関係する五臓（五行の表で色づけ）"><div className="flex flex-wrap gap-1.5">{GOGYO_ORGANS.map((o) => <Toggle key={o} on={(d.organs ?? []).includes(o)} onClick={() => set('organs', (d.organs ?? []).includes(o) ? (d.organs ?? []).filter((x) => x !== o) : [...(d.organs ?? []), o])}>{o}</Toggle>)}</div></Field>
        <Field label="生理学（基礎医学）での説明" hint="1行に1つ"><TextArea value={txt.physio} onChange={(e) => setTxt((x) => ({ ...x, physio: e.target.value }))} className="min-h-[140px]" /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="食事" hint="1行に1つ"><TextArea value={txt.foods} onChange={(e) => setTxt((x) => ({ ...x, foods: e.target.value }))} className="min-h-[140px]" /></Field>
          <Field label="生活" hint="1行に1つ"><TextArea value={txt.lifestyle} onChange={(e) => setTxt((x) => ({ ...x, lifestyle: e.target.value }))} className="min-h-[140px]" /></Field>
        </div>
        <Field label="サプリ" hint="1行に1つ。「名前｜理由｜注意」の形で書きます"><TextArea value={txt.supps} onChange={(e) => setTxt((x) => ({ ...x, supps: e.target.value }))} /></Field>
        <Field group label="セルフお灸のツボ"><div className="flex flex-wrap gap-1.5">{POINTS.map((p) => <Toggle key={p.id} on={d.moxa.includes(p.id)} onClick={() => tog('moxa', p.id)}>{p.name}</Toggle>)}</div></Field>
        <Field label="お灸についてのひとこと（任意）"><TextInput value={d.moxa_note ?? ''} onChange={(e) => set('moxa_note', e.target.value)} placeholder="例：熱がこもるタイプは、お灸よりツボ押しを中心に" /></Field>
        <Field group label="ツボ押しのツボ"><div className="flex flex-wrap gap-1.5">{POINTS.map((p) => <Toggle key={p.id} on={d.press.includes(p.id)} onClick={() => tog('press', p.id)}>{p.name}</Toggle>)}</div></Field>
        <Field group label="関係する栄養素（摂取状況を表示）"><div className="flex flex-wrap gap-1.5">{EDIT_NUTRIENTS.map((k) => <Toggle key={k} on={d.nutrients.includes(k)} onClick={() => set('nutrients', d.nutrients.includes(k) ? d.nutrients.filter((x) => x !== k) : [...d.nutrients, k])}>{NUTRIENT_MAP[k]?.name ?? k}</Toggle>)}</div></Field>
        <div>
          <p className="mb-1 text-sm font-medium text-ink">この見立てにつながる所見・体の様子</p>
          <p className="mb-2 text-[12px] text-muted">押すたびに 1 → 2 → 3 → 外す と変わります（数字が大きいほど強く関係）。</p>
          {FINDING_GROUPS.map((g) => <div key={g} className="mb-2"><p className="mb-1 text-[12px] font-bold text-muted">{g}</p><div className="flex flex-wrap gap-1.5">{FINDINGS.filter((f) => f.group === g && !f.normal).map((f) => trig(f.id, f.plain))}</div></div>)}
          {ZONES.map((z) => <div key={z.id} className="mb-2"><p className="mb-1 text-[12px] font-bold text-muted">部位：{z.short}</p><div className="flex flex-wrap gap-1.5">{z.signs.map((sg) => trig(`${z.id}:${sg}`, ZONE_SIGNS[sg]))}</div></div>)}
          {SYMPTOM_GROUPS.filter((g) => g !== '確認').map((g) => <div key={g} className="mb-2"><p className="mb-1 text-[12px] font-bold text-muted">{g}</p><div className="flex flex-wrap gap-1.5">{SYMPTOMS.filter((s) => s.group === g && !s.hidden).map((s) => trig(s.id, s.label))}</div></div>)}
          {([['お通じ', [...GUT_FREQ, ...GUT_BRISTOL, ...GUT_SIGNS]], ['おなら・ガス', [...GAS_COUNT, ...GAS_SIGNS]]] as const).map(([g, xs]) => <div key={g} className="mb-2"><p className="mb-1 text-[12px] font-bold text-muted">{g}</p><div className="flex flex-wrap gap-1.5">{xs.map((o) => trig(o.id, labelOf(o.id)))}</div></div>)}
        </div>
      </div>
    </Modal>
  );
}

function EditTab() {
  const { tongueContent, save } = useStore();
  const toast = useToast();
  const confirm = useConfirm();
  const content: TongueContent = tongueContent ?? { id: 'main', created_at: '', updated_at: '', patterns: {}, hidden: [] };
  const [editing, setEditing] = useState<TonguePatternDef | null>(null);
  const all = [...DEFAULT_PATTERNS.map((p) => content.patterns[p.id] ?? p), ...Object.values(content.patterns).filter((p) => !DEFAULT_PATTERNS.some((d) => d.id === p.id))];
  const write = async (next: TongueContent, msg: string) => { await save('tongue_content', next, '舌チェックの中身を編集'); toast(msg); };

  return (
    <div className="space-y-4">
      <Notice tone="info">見立てごとの説明・食事・ツボ・生活・サプリ、つながる所見を書き換えられます。{IS_DEMO ? 'お試し版では、書き換えた内容は画面を閉じると元に戻ります。' : '書き換えた内容は、院のすべての端末とこれまでの記録の表示に反映されます。'}</Notice>
      <Button variant="primary" icon={<Plus size={17} />} onClick={() => setEditing({ id: uid('tp'), name: '', tcm_name: '', summary: '', tcm: '', physio: [], foods: [], lifestyle: [], moxa: [], press: [], supplements: [], nutrients: [], triggers: {}, custom: true })}>新しい見立てを追加</Button>
      <ul className="space-y-2">
        {all.map((p) => {
          const hidden = content.hidden.includes(p.id);
          const changed = !!content.patterns[p.id] && !p.custom;
          return (
            <li key={p.id} className={cx('flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5', hidden ? 'border-dashed border-line bg-stone-50 text-muted' : 'border-line bg-white')}>
              <div className="min-w-0">
                <p className="font-bold">{p.name}<span className="ml-2 text-[13px] font-normal text-muted">{p.tcm_name}</span>
                  {changed && <Badge tone="info" className="ml-2">書き換え済み</Badge>}{p.custom && <Badge tone="good" className="ml-2">追加</Badge>}{hidden && <Badge tone="muted" className="ml-2">使わない</Badge>}</p>
                <p className="text-[13px] text-muted">{p.summary}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" icon={<Pencil size={15} />} onClick={() => setEditing(p)}>編集</Button>
                <Button size="sm" variant="ghost" icon={<EyeOff size={15} />} onClick={() => write({ ...content, hidden: hidden ? content.hidden.filter((i) => i !== p.id) : [...content.hidden, p.id] }, hidden ? '使うようにしました' : '使わないようにしました')}>{hidden ? '使う' : '使わない'}</Button>
                {changed && <Button size="sm" variant="ghost" icon={<RotateCcw size={15} />} onClick={async () => {
                  if (!(await confirm({ title: '最初の内容に戻しますか？', message: `「${p.name}」の書き換えを取り消します。` }))) return;
                  const next = { ...content.patterns }; delete next[p.id];
                  await write({ ...content, patterns: next }, '最初の内容に戻しました');
                }}>最初に戻す</Button>}
                {p.custom && <Button size="sm" variant="ghost" icon={<Trash2 size={15} />} onClick={async () => {
                  if (!(await confirm({ title: '見立てを削除しますか？', message: `「${p.name}」を削除します。`, danger: true, ok: '削除する' }))) return;
                  const next = { ...content.patterns }; delete next[p.id];
                  await write({ ...content, patterns: next, hidden: content.hidden.filter((i) => i !== p.id) }, '削除しました');
                }}>削除</Button>}
              </div>
            </li>
          );
        })}
      </ul>
      <PatternEditor open={!!editing} value={editing} onClose={() => setEditing(null)} onSave={async (p) => {
        await write({ ...content, patterns: { ...content.patterns, [p.id]: p } }, '見立てを保存しました');
        setEditing(null);
      }} />
    </div>
  );
}

// ───────── 学習 ─────────
function useFindingNotes() {
  const { tongueContent } = useStore();
  return tongueContent?.finding_notes ?? {};
}
function LearnedFor({ id }: { id: string }) {
  const notes = useFindingNotes()[id];
  if (!notes || (!notes.physio.length && !notes.tcm.length)) return null;
  return (
    <ul className="mt-1 space-y-0.5 text-[13px]">
      {notes.physio.map((t) => <li key={t}><span className="mr-1 rounded bg-sky-50 px-1.5 py-0.5 text-[10.5px] font-bold text-sky-800">学習・生理学</span>{t}</li>)}
      {notes.tcm.map((t) => <li key={t}><span className="mr-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10.5px] font-bold text-amber-800">学習・東洋医学</span>{t}</li>)}
    </ul>
  );
}
function LearnedNotes({ findings }: { findings: string[] }) {
  const notes = useFindingNotes();
  const rows = findings.filter((f) => notes[f] && (notes[f].physio.length || notes[f].tcm.length));
  if (!rows.length) return null;
  return (
    <div className="rounded-xl border border-sky-200 bg-sky-50/50 px-3 py-2.5">
      <p className="mb-1 flex items-center gap-1.5 text-[14px] font-bold text-sky-900"><GraduationCap size={16} />研究から分かっていること（学習で採用）</p>
      {rows.map((f) => <div key={f} className="text-[13.5px]"><b>{labelOf(f)}</b><LearnedFor id={f} /></div>)}
    </div>
  );
}

const FIELD_LABEL: Record<string, string> = { physio: '生理学の説明', tcm: '東洋医学での見方', foods: '食事', lifestyle: '生活', tcm_links: '東洋医学の関連', note: '院の気づき' };

function whereText(l: TongueLearn, patterns: TonguePatternDef[]): string {
  const f = l.proposal.field;
  if (l.proposal.finding_id) return `所見「${labelOf(l.proposal.finding_id)}」› ${FIELD_LABEL[f] ?? f}`;
  if (l.proposal.pattern_id) return `見立て「${patterns.find((p) => p.id === l.proposal.pattern_id)?.name ?? l.proposal.pattern_id}」› ${FIELD_LABEL[f] ?? f}`;
  return '学習の記録（全体の気づき）';
}

/** 採用：中身（tongue_content）に文を足す。取り消し：足した文を外す */
function applyLearn(content: TongueContent, l: TongueLearn, text: string, undo = false): TongueContent {
  const next: TongueContent = { ...content, patterns: { ...content.patterns }, finding_notes: { ...(content.finding_notes ?? {}) }, learned_notes: [...(content.learned_notes ?? [])] };
  const pr = l.proposal;
  const addTo = (xs: string[]) => (undo ? xs.filter((x) => x !== text) : xs.includes(text) ? xs : [...xs, text]);
  if (pr.finding_id) {
    const cur = next.finding_notes![pr.finding_id] ?? { physio: [], tcm: [] };
    next.finding_notes![pr.finding_id] = pr.field === 'tcm' ? { ...cur, tcm: addTo(cur.tcm) } : { ...cur, physio: addTo(cur.physio) };
  } else if (pr.pattern_id) {
    const base = next.patterns[pr.pattern_id] ?? DEFAULT_PATTERNS.find((p) => p.id === pr.pattern_id);
    if (!base) return content;
    const p = { ...base };
    if (pr.field === 'physio') p.physio = addTo(p.physio);
    else if (pr.field === 'foods') p.foods = addTo(p.foods);
    else if (pr.field === 'lifestyle') p.lifestyle = addTo(p.lifestyle);
    else if (pr.field === 'tcm') p.tcm = undo ? p.tcm.replace(` ${text}`, '').replace(text, '') : p.tcm.includes(text) ? p.tcm : `${p.tcm} ${text}`;
    else if (pr.field === 'tcm_links') {
      const links = p.tcm_links ?? [];
      p.tcm_links = undo ? links.filter((x) => x.text !== text) : links.some((x) => x.text === text) ? links : [...links, { label: pr.label || '学習', text }];
    }
    next.patterns[pr.pattern_id] = p;
  } else {
    next.learned_notes = addTo(next.learned_notes!);
  }
  return next;
}

function LearnCard({ l, patterns, onAdopt, onSkip, onUndo }: { l: TongueLearn; patterns: TonguePatternDef[]; onAdopt: (text: string) => void; onSkip: () => void; onUndo: () => void }) {
  const [edit, setEdit] = useState(false);
  const [text, setText] = useState(l.applied_text ?? l.proposal.text);
  return (
    <li className={cx('rounded-2xl border px-3.5 py-3', l.status === 'new' ? 'border-sky-200 bg-white' : l.status === 'adopted' ? 'border-emerald-200 bg-emerald-50/40' : 'border-line bg-stone-50')}>
      <div className="flex flex-wrap items-center gap-1.5">
        {l.status === 'new' && <Badge tone="info" icon={false}>新着</Badge>}
        {l.status === 'adopted' && <Badge tone="good">採用済み</Badge>}
        {l.status === 'skipped' && <Badge tone="muted" icon={false}>見送り</Badge>}
        <Badge tone="muted" icon={false}>{l.kind}</Badge>
        <span className="text-[12px] text-muted">{l.found_at.replace(/-/g, '/')} に収集</span>
      </div>
      <h4 className="mt-1.5 text-[16px] font-bold text-ink">{l.title}</h4>
      <p className="mt-1 text-[14px] leading-relaxed">{l.summary}</p>
      <p className="mt-1 text-[12px] text-muted">研究の規模：{l.evidence}</p>
      <div className="mt-2 rounded-xl bg-beige-50 px-3 py-2 text-[14px]">
        <p className="text-[12px] font-bold text-muted">入れる場所：{whereText(l, patterns)}</p>
        {edit && l.status === 'new' ? <TextArea value={text} onChange={(e) => setText(e.target.value)} className="mt-1" /> : <p className="mt-0.5">{l.applied_text ?? l.proposal.text}</p>}
      </div>
      {l.caution && <p className="mt-1.5 text-[13px] text-amber-800">注意：{l.caution}</p>}
      <ul className="mt-2 space-y-0.5 text-[12.5px]">
        {l.sources.map((src) => (
          <li key={src.url}><a href={src.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-brand underline"><ExternalLink size={12} />{src.title}</a></li>
        ))}
      </ul>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {l.status === 'new' && <>
          <Button size="sm" variant="primary" icon={<Check size={15} />} onClick={() => onAdopt(edit ? text.trim() : l.proposal.text)} disabled={edit && !text.trim()}>{edit ? 'この文で採用' : '採用する'}</Button>
          {!edit && <Button size="sm" icon={<Pencil size={15} />} onClick={() => setEdit(true)}>書き換えて採用</Button>}
          <Button size="sm" variant="ghost" onClick={onSkip}>見送る</Button>
        </>}
        {l.status !== 'new' && <Button size="sm" variant="ghost" icon={<RotateCcw size={15} />} onClick={onUndo}>{l.status === 'adopted' ? '採用を取り消す' : '新着に戻す'}</Button>}
      </div>
    </li>
  );
}

function LearnTab({ patterns }: { patterns: TonguePatternDef[] }) {
  const { tongueLearn, tongueContent, save, staff } = useStore();
  const toast = useToast();
  const [view, setView] = useState<'new' | 'adopted' | 'skipped'>('new');
  const content: TongueContent = tongueContent ?? { id: 'main', created_at: '', updated_at: '', patterns: {}, hidden: [] };
  const list = tongueLearn.filter((l) => l.status === view);
  const count = (st: TongueLearn['status']) => tongueLearn.filter((l) => l.status === st).length;
  const decide = async (l: TongueLearn, status: TongueLearn['status'], text?: string) => {
    if (status === 'adopted' && text) await save('tongue_content', applyLearn(content, l, text), '学習を採用');
    if (l.status === 'adopted' && status !== 'adopted') await save('tongue_content', applyLearn(content, l, l.applied_text ?? l.proposal.text, true), '学習の採用を取り消し');
    await save('tongue_learn', { ...l, status, decided_at: new Date().toISOString(), decided_by: staff, applied_text: status === 'adopted' ? text : undefined }, status === 'adopted' ? '学習を採用' : status === 'skipped' ? '学習を見送り' : '学習を新着に戻す');
    toast(status === 'adopted' ? '採用しました。説明に入りました' : status === 'skipped' ? '見送りました' : '戻しました');
  };
  return (
    <div className="space-y-4">
      <Notice tone="info" title="学習のしくみ">
        毎週日曜の夜に、Claudeがネットから舌診・生理学・東洋医学・お灸やツボの新しい研究や解説を集めて、ここに提案として届けます。出典を読んで「採用」したものだけが、見立てや所見の説明に入ります（勝手には変わりません）。
        {IS_DEMO ? ' お試し版では、採用しても画面を閉じると元に戻ります。' : ' 今すぐ集めたいときは、Claudeに「舌チェックの学習を今すぐやって」と送ってください。'}
      </Notice>
      <Tabs<'new' | 'adopted' | 'skipped'> value={view} onChange={setView} tabs={[
        { key: 'new', label: '新着', count: count('new') }, { key: 'adopted', label: '採用済み', count: count('adopted') }, { key: 'skipped', label: '見送り', count: count('skipped') },
      ]} />
      {list.length === 0 ? <EmptyState icon={<GraduationCap size={30} />} title={view === 'new' ? '新しい提案はありません' : view === 'adopted' ? '採用したものはまだありません' : '見送ったものはありません'}>{view === 'new' ? '次の学習で集まった提案が、ここに届きます。' : undefined}</EmptyState> : (
        <ul className="space-y-3">
          {list.map((l) => <LearnCard key={l.id} l={l} patterns={patterns} onAdopt={(t) => decide(l, 'adopted', t)} onSkip={() => decide(l, 'skipped')} onUndo={() => decide(l, 'new')} />)}
        </ul>
      )}
      {(content.learned_notes?.length ?? 0) > 0 && (
        <Card title="院の気づき（学習で採用）">
          <ul className="list-disc space-y-1 pl-5 text-[14px]">{content.learned_notes!.map((t) => <li key={t}>{t}</li>)}</ul>
        </Card>
      )}
    </div>
  );
}

// ───────── ページ ─────────
type TabKey = 'record' | 'guide' | 'points' | 'learn' | 'edit';

export default function TonguePage() {
  const p = useCurrentPatient();
  const { go, sub, setSub } = useNav();
  const { tongueContent, tongueChecks, tongueLearn } = useStore();
  const tab = (['record', 'guide', 'points', 'learn', 'edit'].includes(sub ?? '') ? sub : 'record') as TabKey;
  const patterns = useMemo(() => mergePatterns(tongueContent), [tongueContent]);
  return (
    <div>
      <PageHeader title="舌チェック" icon={<ScanFace size={26} />} subtitle="舌の見え方を、東洋医学の見立てと生理学の言葉で説明し、食事・セルフお灸・ツボ押し・生活につなげます" actions={tab === 'record' ? <PatientPicker /> : undefined} />
      <Tabs<TabKey> value={tab} onChange={(t) => setSub(t)} tabs={[
        { key: 'record', label: '記録', count: p ? tongueChecks.filter((c) => c.patient_id === p.id).length : undefined },
        { key: 'guide', label: '舌の見方' },
        { key: 'points', label: 'ツボとセルフお灸' },
        { key: 'learn', label: '学習', count: tongueLearn.filter((l) => l.status === 'new').length || undefined },
        { key: 'edit', label: '中身の編集' },
      ]} />
      {tab === 'record' && (!p ? <EmptyState title="患者を選択してください" action={IS_DEMO ? undefined : <Button onClick={() => go('patients')}>患者管理へ</Button>} /> : (
        <div className="space-y-5">
          <div className="rounded-xl border border-line bg-beige-50 px-4 py-3"><PatientSummary p={p} /></div>
          <TongueBody key={p.id} p={p} patterns={patterns} />
        </div>
      ))}
      {tab === 'guide' && <GuideTab patterns={patterns} />}
      {tab === 'points' && <PointsTab />}
      {tab === 'learn' && <LearnTab patterns={patterns} />}
      {tab === 'edit' && <EditTab />}
      <p className="mt-6 flex items-center gap-1.5 text-[12px] text-muted"><BookOpenText size={14} />{TONGUE_NOTE}</p>
    </div>
  );
}
