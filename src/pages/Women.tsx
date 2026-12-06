// 女性の健康：生理周期・基礎体温・妊活サポート（院内スタッフ用）
import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Ban, Check, Copy, Flower2, Link2, Printer, Smartphone, X } from 'lucide-react';
import type { CycleLog, CycleProfile, NutrientKey, Patient, PatientLink } from '../types';
import { useStore } from '../store/store';
import { PatientPicker, useCurrentPatient, useNav } from '../components/nav';
import { Badge, Button, Card, EmptyState, Modal, Notice, PageHeader, Stat, Tabs, cx, useConfirm, useToast } from '../components/ui';
import { PrintPreview } from '../components/PrintPreview';
import { BbtChart, BbtLegend, CycleCalendar, CycleTable, StatusLine, mdj, Pick } from '../components/cycle';
import { MeApp } from './MeApp';
import { PatientSummary } from './Patients';
import {
  BBT_SOURCE, CYCLE_SOURCE, FERTILITY_SOURCE, FLOWS, FOLATE_SOURCE, NOT_TREATMENT, PAIN_LEVELS, PARTNER_CHECKS, PRECONCEPTION_CHECKS, PRECONCEPTION_FOOD_TIPS, PREDICT_NOTE, type CheckItem,
} from '../data/cycle';
import { addDays, daysBetween } from '../data/condition';
import { NUTRIENT_MAP } from '../data/nutrients';
import { cycleMessages, cycleStatus } from '../lib/cycle';
import { calcAge, calcBmi, driFor, evaluateBmi, evaluateIntake, fmt, todayStr } from '../lib/calc';
import { averageTotals, dayTotals } from '../lib/meal';
import { meLinkUrl, newLinkToken, type MeApi, type MeData } from '../store/me';
import { IS_WEB } from '../config';

type Tab = 'cycle' | 'support' | 'link';

/** 院内で代理入力・見本表示するときの窓口（院のデータに直接保存） */
function useStaffMeApi(p: Patient): MeApi {
  const { cycleLogs, cycleProfiles, settings, save, remove } = useStore();
  const logs = useMemo(() => cycleLogs.filter((l) => l.patient_id === p.id), [cycleLogs, p.id]);
  const profile = cycleProfiles.find((x) => x.patient_id === p.id) ?? null;
  return useMemo<MeApi>(() => ({
    mode: 'staff',
    async load(): Promise<MeData> {
      return { label: p.name, logs, profile, clinic: settings.clinic_name, today: todayStr(), age: calcAge(p.birth_date) };
    },
    async save(date, data) {
      const id = `${p.id}_${date}`;
      const old = logs.find((l) => l.id === id);
      await save('cycle_logs', { ...(data as CycleLog), id, patient_id: p.id, date, source: 'staff', created_at: old?.created_at ?? '', updated_at: '' }, '周期の記録を院で入力');
    },
    async clear(date) { await remove('cycle_logs', `${p.id}_${date}`, '周期の記録を削除'); },
    async saveProfile(x) {
      await save('cycle_profiles', { ...(profile ?? { id: p.id, patient_id: p.id, created_at: '', updated_at: '' }), ...x, id: p.id, patient_id: p.id } as CycleProfile, '周期の設定を保存');
    },
  }), [p, logs, profile, settings.clinic_name, save, remove]);
}

function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[420px] overflow-hidden rounded-[28px] border-[6px] border-stone-800 bg-beige-50 shadow-xl" style={{ transform: 'translateZ(0)', height: 'min(760px, 78vh)' }}>
      <div className="h-full overflow-y-auto">{children}</div>
    </div>
  );
}

function CycleTab({ p, onOpenPhone }: { p: Patient; onOpenPhone: () => void }) {
  const { cycleLogs, cycleProfiles } = useStore();
  const today = todayStr();
  const logs = useMemo(() => cycleLogs.filter((l) => l.patient_id === p.id), [cycleLogs, p.id]);
  const profile = cycleProfiles.find((x) => x.patient_id === p.id) ?? null;
  const st = useMemo(() => cycleStatus(logs, profile, today), [logs, profile, today]);
  const msgs = cycleMessages(st, logs, profile, today, calcAge(p.birth_date));
  const [idx, setIdx] = useState<number | null>(null);
  const ci = idx ?? st.cycles.length - 1;
  const c = st.cycles[ci];
  const recent = [...logs].reverse().slice(0, 14);

  if (!logs.length) return (
    <EmptyState icon={<Flower2 size={32} />} title="周期の記録はまだありません" action={<div className="flex flex-wrap justify-center gap-2"><Button variant="primary" icon={<Smartphone size={17} />} onClick={onOpenPhone}>院で記録を入力する</Button></div>}>
      「記録用リンク」から患者さん専用のリンク（QRコード）を発行すると、ご本人のスマホで毎日記録できます。
    </EmptyState>
  );
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-line bg-white px-4 py-3"><StatusLine st={st} today={today} conceive={profile?.goal === 'conceive'} /></div>
        <Stat label={`平均の周期（${st.lengthSource}）`} value={st.avgLength} unit="日" sub={st.minLength != null ? `最短${st.minLength}日・最長${st.maxLength}日（直近${Math.min(6, st.completed.length)}周期）` : '生理を2回以上記録すると計算'} />
        <Stat label="生理の日数（平均）" value={st.avgPeriod != null ? fmt(st.avgPeriod, 1) : '—'} unit="日" sub="正常範囲 3〜7日" />
        <Stat label="直近の記録" value={logs.length ? mdj(logs[logs.length - 1].date) : '—'} sub={`${logs.filter((l) => l.date >= addDays(today, -30)).length}日分（30日間）・本人 ${logs.filter((l) => l.source !== 'staff').length}件`} />
      </div>
      <div className="space-y-2">{msgs.map((m, i) => <Notice key={i} tone={m.tone} title={m.title}>{m.text}</Notice>)}</div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="カレンダー"><CycleCalendar logs={logs} st={st} today={today} showFertile={profile?.goal === 'conceive'} /></Card>
        <Card title="基礎体温" actions={c && (
          <div className="flex items-center gap-1">
            <Button size="sm" variant="ghost" disabled={ci <= 0} onClick={() => setIdx(ci - 1)}>前の周期</Button>
            <Button size="sm" variant="ghost" disabled={ci >= st.cycles.length - 1} onClick={() => setIdx(ci + 1)}>次の周期</Button>
          </div>)}>
          {c ? <>
            <p className="mb-1 text-sm font-bold">{c.start}〜{c.end ?? '進行中'}{c.length ? `（${c.length}日）` : ''}</p>
            <BbtChart logs={logs} cycle={c} />
            <BbtLegend cycle={c} />
          </> : <p className="text-sm text-muted">生理の記録がありません。</p>}
        </Card>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="周期の一覧"><CycleTable st={st} /></Card>
        <Card title="最近の記録" actions={<Button size="sm" icon={<Smartphone size={15} />} onClick={onOpenPhone}>院で記録を入力</Button>}>
          <ul className="divide-y divide-line">
            {recent.map((l) => (
              <li key={l.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-2 text-sm">
                <span className="num w-12 font-bold">{mdj(l.date)}</span>
                {l.flow && <span className="rounded px-1.5 text-[12px] text-white" style={{ background: FLOWS.find((f) => f.key === l.flow)?.color }}>{FLOWS.find((f) => f.key === l.flow)?.short}</span>}
                {l.bbt != null && <span className="num">{l.bbt.toFixed(2)}℃</span>}
                {l.pain != null && l.pain > 0 && <span className="text-amber-800">痛み：{PAIN_LEVELS[l.pain]}</span>}
                {l.lh === 'pos' && <Badge tone="good" icon={false}>LH陽性</Badge>}
                {l.pregnancy_test && <Badge tone={l.pregnancy_test === 'pos' ? 'info' : 'muted'} icon={false}>妊娠検査薬 {l.pregnancy_test === 'pos' ? '陽性' : '陰性'}</Badge>}
                {!!l.symptoms?.length && <span className="text-muted">{l.symptoms.join('・')}</span>}
                {l.memo && <span className="text-muted">「{l.memo}」</span>}
                <span className="ml-auto text-[11px] text-muted">{l.source === 'staff' ? '院で入力' : '本人'}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <details className="rounded-xl border border-line bg-beige-50 px-4 py-3 text-[13px] text-muted">
        <summary className="cursor-pointer font-medium text-ink">判定の目安と出典</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5"><li>{CYCLE_SOURCE}</li><li>{BBT_SOURCE}</li><li>{PREDICT_NOTE}</li><li>{NOT_TREATMENT}</li></ul>
      </details>
    </div>
  );
}

function CheckList({ items, value, onToggle }: { items: CheckItem[]; value: Record<string, boolean>; onToggle: (k: string) => void }) {
  return (
    <ul className="grid gap-1.5 sm:grid-cols-2">
      {items.map((it) => {
        const on = !!value[it.key];
        return (
          <li key={it.key}>
            <button type="button" onClick={() => onToggle(it.key)} aria-pressed={on} className={cx('flex w-full items-start gap-2 rounded-lg border px-2.5 py-2 text-left text-[13px]', on ? 'border-emerald-200 bg-emerald-50' : 'border-line bg-white')}>
              <span className={cx('mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full', on ? 'bg-emerald-600 text-white' : 'border border-stone-300 text-transparent')}>{on ? <Check size={13} /> : <X size={12} />}</span>
              <span>{it.label}{it.note && <span className="block text-[11px] text-muted">{it.note}</span>}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

const FERTILITY_NUTRIENTS: NutrientKey[] = ['folate', 'fe', 'protein', 'ca', 'vitD', 'zn', 'vitA'];

function SupportTab({ p }: { p: Patient }) {
  const { cycleLogs, cycleProfiles, mealDays, foodMap, save } = useStore();
  const { go } = useNav();
  const toast = useToast();
  const today = todayStr();
  const age = calcAge(p.birth_date);
  const logs = cycleLogs.filter((l) => l.patient_id === p.id);
  const profile = cycleProfiles.find((x) => x.patient_id === p.id) ?? null;
  const st = cycleStatus(logs, profile, today);
  const msgs = cycleMessages(st, logs, profile, today, age).filter((m) => m.tone !== 'good');
  const saveProfile = async (x: Partial<CycleProfile>) => {
    await save('cycle_profiles', { ...(profile ?? { id: p.id, patient_id: p.id, created_at: '', updated_at: '' }), ...x, id: p.id, patient_id: p.id } as CycleProfile, '妊活サポートの設定を保存');
    toast('保存しました');
  };
  const months = profile?.trying_since ? Math.floor(daysBetween(profile.trying_since + '-01', today) / 30.4) : null;
  const sup = logs.filter((l) => l.date >= addDays(today, -14) && l.supplement);
  const supYes = sup.filter((l) => l.supplement === 'yes').length;
  const days = mealDays.filter((d) => d.patient_id === p.id).slice(0, 7);
  const t = days.length ? averageTotals(days.map((d) => dayTotals(d, foodMap))) : null;
  const bmi = evaluateBmi(calcBmi(p.height_cm, p.weight_kg), age);
  const checks = profile?.checks ?? {};
  const partner = profile?.partner ?? {};

  return (
    <div className="space-y-5">
      <Notice tone="info">{NOT_TREATMENT}医療機関での検査・治療が必要なサインがあれば、受診を勧めることを優先します。</Notice>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="妊活の状況">
          <div className="space-y-3">
            <Pick label="記録の目的" cols="grid-cols-2" options={[{ key: 'track', label: '体調管理・生理の記録' }, { key: 'conceive', label: '妊娠を希望している' }]} value={profile?.goal ?? 'track'} onChange={(v) => saveProfile({ goal: (v || 'track') as CycleProfile['goal'] })} />
            {profile?.goal === 'conceive' && (
              <label className="block text-sm">
                <span className="mb-1 block text-muted">妊活を始めた時期</span>
                <input type="month" value={profile?.trying_since ?? ''} max={today.slice(0, 7)} onChange={(e) => saveProfile({ trying_since: e.target.value || null })} className="h-11 rounded-lg border border-sage-200 px-3" />
                {months != null && <span className="ml-2">約{months}か月{age != null && `（${age}歳：受診の目安は${age >= 35 ? '6か月' : '1年'}）`}</span>}
              </label>
            )}
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-lg bg-stone-50 px-3 py-2"><dt className="text-muted">BMI</dt><dd><b className="num">{fmt(calcBmi(p.height_cm, p.weight_kg), 1)}</b> <Badge tone={bmi.tone}>{bmi.label}</Badge></dd></div>
              <div className="rounded-lg bg-stone-50 px-3 py-2"><dt className="text-muted">葉酸サプリ（直近14日）</dt><dd>{sup.length ? <><b className="num">{supYes}</b>/{sup.length}日 飲んだ</> : '記録なし'}</dd></div>
            </dl>
            {bmi.tone !== 'good' && bmi.tone !== 'muted' && <p className="text-[13px] text-muted">やせすぎ・太りすぎは排卵や月経の乱れにつながることがあります。極端な食事制限はせず、主食・主菜・副菜をそろえる食事で整えます。</p>}
          </div>
        </Card>
        <Card title="受診・相談の目安">
          {msgs.length ? <ul className="space-y-2">{msgs.map((m, i) => <li key={i}><Notice tone={m.tone} title={m.title}>{m.text}</Notice></li>)}</ul> : <p className="text-sm text-muted">いまのところ、記録から受診を急ぐサインは見られません。</p>}
          <p className="mt-3 text-[12px] text-muted">{FERTILITY_SOURCE}</p>
        </Card>
      </div>
      <Card title="妊活チェック（本人）" subtitle={`${Object.values(checks).filter(Boolean).length}/${PRECONCEPTION_CHECKS.length} 項目。患者さんのスマホでも更新されます`}>
        <CheckList items={PRECONCEPTION_CHECKS} value={checks} onToggle={(k) => saveProfile({ checks: { ...checks, [k]: !checks[k] } })} />
      </Card>
      <Card title="パートナーのチェック" subtitle={`${Object.values(partner).filter(Boolean).length}/${PARTNER_CHECKS.length} 項目`}>
        <CheckList items={PARTNER_CHECKS} value={partner} onToggle={(k) => saveProfile({ partner: { ...partner, [k]: !partner[k] } })} />
      </Card>
      <Card title="妊活に関わる栄養素の摂取状況" subtitle={t ? `食事記録 直近${days.length}日の平均` : '食事記録がありません'} actions={<Button size="sm" variant="ghost" onClick={() => go('meals')}>食事分析へ</Button>}>
        <ul className="divide-y divide-line rounded-xl border border-line">
          {FERTILITY_NUTRIENTS.map((k) => {
            const def = NUTRIENT_MAP[k];
            let status: React.ReactNode = <Badge tone="muted">食事記録なし</Badge>;
            if (t) {
              if ((t.missing[k] ?? 0) > 0) status = <Badge tone="muted">判定保留（未確認の値あり）</Badge>;
              else { const ev = evaluateIntake(k, t.values[k], driFor(k, p.sex, age ?? 30, p.menstruation)); status = <Badge tone={ev.tone}>{ev.label}{ev.pct != null && `（${ev.pct}%）`}</Badge>; }
            }
            return (
              <li key={k} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                <span><b>{def.name}</b>{t && <span className="num ml-2 text-muted">{fmt(t.values[k], def.digits)}{def.unit}/日</span>}
                  {k === 'folate' && <span className="block text-[12px] text-muted">食事の葉酸とは別に、サプリ（モノグルタミン酸型）400µg/日が勧められています</span>}
                  {k === 'vitA' && <span className="block text-[12px] text-muted">妊娠を希望する時期・妊娠初期は、レバーやサプリでのとりすぎに注意</span>}
                </span>
                {status}
              </li>
            );
          })}
        </ul>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{PRECONCEPTION_FOOD_TIPS.map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="mt-2 text-[12px] text-muted">{FOLATE_SOURCE}</p>
      </Card>
    </div>
  );
}

function LinkTab({ p }: { p: Patient }) {
  const { patientLinks, save, settings } = useStore();
  const toast = useToast();
  const confirm = useConfirm();
  const links = patientLinks.filter((l) => l.patient_id === p.id);
  const [issued, setIssued] = useState<{ url: string; qr: string } | null>(null);
  const [printing, setPrinting] = useState(false);
  const [busy, setBusy] = useState(false);
  const canIssue = IS_WEB && !!window.crypto?.subtle;

  const issue = async () => {
    setBusy(true);
    try {
      const { token, hash } = await newLinkToken();
      const family = p.name.replace(/（.*?）/g, '').trim().split(/\s+/)[0] || p.name;
      const link: PatientLink = { id: hash, created_at: '', updated_at: '', patient_id: p.id, label: `${family}様`, kind: 'cycle', revoked: false, hint: token.slice(-4), birth_date: p.birth_date };
      await save('patient_links', link, '記録用リンクを発行');
      const url = meLinkUrl(token);
      const qr = await QRCode.toDataURL(url, { margin: 1, width: 360, color: { dark: '#1d2925', light: '#ffffff' } });
      setIssued({ url, qr });
    } catch { toast('リンクを発行できませんでした', 'alert'); }
    setBusy(false);
  };

  return (
    <div className="space-y-5">
      <Card title="患者さん用の記録リンク" icon={<Link2 size={18} />}>
        <div className="space-y-3 text-sm">
          <p>患者さんご本人のスマホで「周期ノート」を開くための専用リンクです。リンク（QRコード）を知っている人は、この患者さんの周期の記録を見たり書いたりできます。<b>ご本人にだけ</b>お渡しください。</p>
          <ul className="list-disc space-y-1 pl-5 text-muted">
            <li>リンクは発行した画面でだけ表示されます（院のデータには、見分け用の末尾4文字しか残りません）。なくした場合は、古いリンクを止めて新しく発行してください。</li>
            <li>タイミングの記録は、患者さんのスマホの中だけに保存され、院には届きません。</li>
            <li>院のスマホでリンクを開かないでください（開いた場合は、周期ノートの「設定」→「このスマホから外す」）。</li>
          </ul>
          {canIssue ? <Button variant="primary" icon={<Link2 size={17} />} disabled={busy} onClick={issue}>新しいリンクを発行する</Button>
            : <Notice tone="info">リンクの発行は、院のスマホで使っているWeb版（GitHub Pagesのアプリ）から行えます。この画面は見本版のため発行できません。</Notice>}
        </div>
      </Card>
      <Card title="発行済みのリンク">
        {links.length === 0 ? <p className="text-sm text-muted">まだ発行していません。</p> : (
          <ul className="divide-y divide-line">
            {links.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <span><b>…{l.hint}</b><span className="ml-2 text-muted">{l.created_at.slice(0, 10)} 発行・{l.created_by ?? ''}</span></span>
                {l.revoked ? <Badge tone="muted">停止済み</Badge> : (
                  <span className="flex items-center gap-2"><Badge tone="good">使用中</Badge>
                    <Button size="sm" variant="danger" icon={<Ban size={15} />} onClick={async () => {
                      if (!(await confirm({ title: 'このリンクを止めますか？', message: `末尾「${l.hint}」のリンクを止めます。患者さんのスマホでは開けなくなります（記録は残ります）。`, ok: '止める', danger: true }))) return;
                      await save('patient_links', { ...l, revoked: true }, '記録用リンクを停止'); toast('リンクを止めました');
                    }}>止める</Button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
      {issued && (
        <Modal open onClose={() => setIssued(null)} title="記録用リンクを発行しました" footer={<>
          <Button icon={<Copy size={16} />} onClick={async () => { try { await navigator.clipboard.writeText(issued.url); toast('リンクをコピーしました'); } catch { toast('コピーできませんでした', 'warn'); } }}>リンクをコピー</Button>
          <Button icon={<Printer size={16} />} onClick={() => setPrinting(true)}>案内を印刷</Button>
          <Button variant="primary" onClick={() => setIssued(null)}>閉じる</Button>
        </>}>
          <div className="space-y-3 text-center">
            <p className="text-sm">患者さんのスマホのカメラで読み取ってもらってください。</p>
            <img src={issued.qr} alt="記録用リンクのQRコード" className="mx-auto h-60 w-60" />
            <p className="break-all rounded-lg bg-stone-50 px-3 py-2 text-left text-[12px] text-muted">{issued.url}</p>
            <Notice tone="warn">この画面を閉じると、同じリンクはもう表示できません。</Notice>
          </div>
        </Modal>
      )}
      {printing && issued && (
        <PrintPreview open onClose={() => setPrinting(false)} title={`周期ノートのご案内_${p.name}`}>
          <h1>周期ノートのご案内</h1>
          <div className="meta"><span>{p.name} 様</span><span>{todayStr().replace(/-/g, '/')}</span><span>{settings.clinic_name}</span></div>
          <div style={{ display: 'grid', gridTemplateColumns: '60mm 1fr', gap: '8mm', alignItems: 'start', marginTop: '4mm' }}>
            <img src={issued.qr} alt="" style={{ width: '60mm', height: '60mm' }} />
            <div>
              <h2 style={{ marginTop: 0 }}>はじめかた</h2>
              <ol style={{ paddingLeft: '5mm', margin: 0 }}>
                <li>スマホのカメラで左のQRコードを読み取ります。</li>
                <li>開いたページを「ホーム画面に追加」すると、アプリのように使えます（iPhone：共有ボタン →「ホーム画面に追加」）。</li>
                <li>いちばん最近の生理が始まった日を記録します。</li>
                <li>毎朝、目が覚めたら体を動かす前に基礎体温を測って記録します。</li>
              </ol>
            </div>
          </div>
          <h2>大切なこと</h2>
          <ul>
            <li>このQRコード（リンク）は、{p.name.replace(/（.*?）/g, '')}様専用です。ほかの人に見せたり送ったりしないでください。</li>
            <li>記録は {settings.clinic_name} の担当者だけが見られます。タイミングの記録は、スマホの中だけに保存され院には届きません。</li>
            <li>{PREDICT_NOTE}</li>
            <li>強い生理痛・3か月以上生理が来ない・妊娠検査薬が陽性などのときは、婦人科・産婦人科を受診してください。</li>
          </ul>
          <div className="note">{NOT_TREATMENT}</div>
          <div className="foot"><span>{settings.clinic_name}　{settings.clinic_address}</span><span>リンクをなくしたときは院にお声がけください</span></div>
        </PrintPreview>
      )}
    </div>
  );
}

export default function WomenPage() {
  const p = useCurrentPatient();
  const { go, sub, setSub } = useNav();
  const [phone, setPhone] = useState(false);
  const tab: Tab = sub === 'support' ? 'support' : sub === 'link' ? 'link' : 'cycle';
  return (
    <div>
      <PageHeader title="女性の健康" icon={<Flower2 size={26} />} subtitle="生理周期・基礎体温の記録と、妊活サポート（栄養・生活・受診の目安）" actions={<PatientPicker />} />
      {!p ? <EmptyState title="患者を選択してください" action={<Button onClick={() => go('patients')}>患者管理へ</Button>} /> : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-beige-50 px-4 py-3">
            <PatientSummary p={p} />
            {p.sex === 'female' && <Button icon={<Smartphone size={17} />} onClick={() => setPhone(true)}>患者さんの画面（院で入力）</Button>}
          </div>
          {p.sex !== 'female' ? <Notice tone="info" title="女性の患者さん向けの機能です">妊活中のご夫婦の場合、パートナー（男性）のチェックは、女性の患者さんの「妊活サポート」にあります。</Notice> : (
            <>
              <Tabs<Tab> tabs={[{ key: 'cycle', label: '周期・基礎体温' }, { key: 'support', label: '妊活サポート' }, { key: 'link', label: '記録用リンク' }]} value={tab} onChange={(t) => setSub(t)} />
              {tab === 'cycle' && <CycleTab key={p.id} p={p} onOpenPhone={() => setPhone(true)} />}
              {tab === 'support' && <SupportTab key={p.id} p={p} />}
              {tab === 'link' && <LinkTab key={p.id} p={p} />}
              {phone && <PhoneModal p={p} onClose={() => setPhone(false)} />}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function PhoneModal({ p, onClose }: { p: Patient; onClose: () => void }) {
  const api = useStaffMeApi(p);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return (
    <Modal open onClose={onClose} title={`患者さんの画面：${p.name}`} wide>
      <div ref={ref} tabIndex={-1} className="space-y-2 outline-none">
        <p className="text-sm text-muted">患者さんのスマホと同じ画面です。ここで入力した内容は「院で入力」として保存されます（タイミングの記録は院の画面では使えません）。</p>
        <PhoneFrame><MeApp api={api} /></PhoneFrame>
      </div>
    </Modal>
  );
}
