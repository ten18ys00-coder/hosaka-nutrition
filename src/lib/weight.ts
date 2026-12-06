// 体重管理の計算（経過記録と毎日の体調記録の体重をまとめて評価する）
import type { BodyLog, Patient, ProgressRecord } from '../types';
import { TARGET_BMI } from '../data/dri2025';
import { addDays, daysBetween } from '../data/condition';
import { calcAge, round, todayStr, type Tone } from './calc';

export const JCHS_SOURCE = '改定日本版フレイル基準（J-CHS基準）：6か月で2kg以上の（意図しない）体重減少（Satake S, Arai H. Geriatr Gerontol Int. 2020;20:992-993）';
/** 院内目安：減量ペースの上限（1か月に1〜2kg程度 ≒ 週0.5kg） */
export const MAX_LOSS_PER_WEEK = 0.5;

export interface WeightPoint { date: string; weight: number; source: '経過記録' | '体調記録' }

export function weightSeries(p: Patient, progress: ProgressRecord[], logs: BodyLog[]): WeightPoint[] {
  const map = new Map<string, WeightPoint>();
  for (const r of progress) if (r.patient_id === p.id && r.weight_kg != null) map.set(r.date, { date: r.date, weight: r.weight_kg, source: '経過記録' });
  for (const l of logs) if (l.patient_id === p.id && l.weight_kg != null) map.set(l.date, { date: l.date, weight: l.weight_kg, source: '体調記録' });
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** 最小二乗法で kg/週 を求める（直近 days 日、2点以上・7日以上の幅があるとき） */
export function trendPerWeek(points: WeightPoint[], until: string, days = 28): number | null {
  const from = addDays(until, -days);
  const xs = points.filter((p) => p.date >= from && p.date <= until);
  if (xs.length < 2) return null;
  const t = xs.map((p) => daysBetween(xs[0].date, p.date));
  if (t[t.length - 1] < 7) return null;
  const n = xs.length;
  const mt = t.reduce((a, b) => a + b, 0) / n;
  const mw = xs.reduce((a, b) => a + b.weight, 0) / n;
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) { num += (t[i] - mt) * (xs[i].weight - mw); den += (t[i] - mt) ** 2; }
  if (den === 0) return null;
  return round((num / den) * 7, 2);
}

export interface WeightAnalysis {
  latest: WeightPoint | null;
  trend: number | null; // kg/週（直近4週）
  change6m: { from: WeightPoint; diff: number } | null;
  bmiRange: { min: number; max: number; minKg: number; maxKg: number } | null;
  target: { kg: number; diff: number; date: string | null; weeksLeft: number | null; neededPerWeek: number | null; bmi: number | null } | null;
  messages: { tone: Tone; text: string }[];
}

export function analyzeWeight(p: Patient, points: WeightPoint[], today = todayStr()): WeightAnalysis {
  const age = calcAge(p.birth_date) ?? 30;
  const latest = points[points.length - 1] ?? null;
  const trend = trendPerWeek(points, latest?.date ?? today);
  const msgs: WeightAnalysis['messages'] = [];
  const goal = p.weight_goal ?? 'none';
  const h = p.height_cm ? p.height_cm / 100 : null;

  // 6か月の変化（約180日前に最も近い、それ以前の記録と比べる）
  let change6m: WeightAnalysis['change6m'] = null;
  if (latest) {
    const ref = addDays(latest.date, -183);
    const older = points.filter((x) => x.date <= addDays(latest.date, -90));
    const base = older.filter((x) => x.date >= ref)[0] ?? older[older.length - 1];
    if (base) change6m = { from: base, diff: round(latest.weight - base.weight, 1) };
  }

  let bmiRange: WeightAnalysis['bmiRange'] = null;
  if (h && age >= 18) {
    const t = TARGET_BMI.find((r) => age >= r.from && age <= r.to);
    if (t) bmiRange = { min: t.min, max: t.max, minKg: round(t.min * h * h, 1), maxKg: round(t.max * h * h, 1) };
  }

  let target: WeightAnalysis['target'] = null;
  if (p.target_weight_kg && latest) {
    const diff = round(p.target_weight_kg - latest.weight, 1);
    const weeksLeft = p.target_date ? round(daysBetween(latest.date, p.target_date) / 7, 1) : null;
    const needed = weeksLeft && weeksLeft > 0 ? round(diff / weeksLeft, 2) : null;
    target = { kg: p.target_weight_kg, diff, date: p.target_date ?? null, weeksLeft, neededPerWeek: needed, bmi: h ? round(p.target_weight_kg / (h * h), 1) : null };
  }

  // 判定メッセージ
  if (age < 18 && goal === 'lose') msgs.push({ tone: 'warn', text: '18歳未満は成長期のため、体重を減らす目標は原則として設定しません。成長曲線で評価し、必要なら医療機関に相談してください。' });
  if (target?.bmi != null && bmiRange && target.bmi < bmiRange.min) {
    if (goal === 'gain') msgs.push({ tone: 'info', text: `目標体重（BMI ${target.bmi}）は、目標とするBMIの範囲（${bmiRange.minKg}〜${bmiRange.maxKg}kg）より下です。段階的な目標として、達成したら次の目標を検討しましょう。` });
    else msgs.push({ tone: 'warn', text: `目標体重のBMI（${target.bmi}）が、目標とするBMIの下限（${bmiRange.min}）を下回っています。目標を見直してください。` });
  }
  if (goal === 'lose' && target?.neededPerWeek != null && target.neededPerWeek < -MAX_LOSS_PER_WEEK) msgs.push({ tone: 'warn', text: `目標日までに達成するには週${Math.abs(target.neededPerWeek)}kgの減量が必要で、院内目安（月1〜2kg程度）より急なペースです。目標日を延ばすことを検討してください。` });
  if (trend != null && trend < -MAX_LOSS_PER_WEEK) msgs.push({ tone: 'warn', text: `直近4週の体重は週${Math.abs(trend)}kgのペースで減っています。院内目安（月1〜2kg程度）より速いため、食事量やたんぱく質が足りているか確認してください。` });
  if (change6m && change6m.diff <= -2 && goal !== 'lose') {
    msgs.push({ tone: age >= 65 ? 'alert' : 'warn', text: `${change6m.from.date}から${Math.abs(change6m.diff)}kg減っています（減量の目標なし）。${age >= 65 ? '高齢者の「6か月で2kg以上の意図しない体重減少」はフレイルの評価項目の一つです。食事量の確認と、' : ''}原因の確認のため医療機関への相談を検討してください。` });
  }
  if (goal === 'gain' && trend != null && trend < 0) msgs.push({ tone: 'info', text: '増量が目標ですが、体重は減る傾向です。食事量・補食・たんぱく質を確認しましょう。' });
  if (latest && bmiRange && goal === 'none') {
    if (latest.weight < bmiRange.minKg) msgs.push({ tone: 'info', text: `目標とするBMIの範囲（${bmiRange.minKg}〜${bmiRange.maxKg}kg）を下回っています。` });
    if (latest.weight > bmiRange.maxKg) msgs.push({ tone: 'info', text: `目標とするBMIの範囲（${bmiRange.minKg}〜${bmiRange.maxKg}kg）を上回っています。` });
  }
  if (!msgs.length && latest) msgs.push({ tone: 'good', text: '体重の変化に、気をつけるべき点は見られません。' });
  return { latest, trend, change6m, bmiRange, target, messages: msgs };
}

export const GOAL_LABEL: Record<NonNullable<Patient['weight_goal']>, string> = { lose: '減量', maintain: '維持', gain: '増量', none: '設定しない' };
