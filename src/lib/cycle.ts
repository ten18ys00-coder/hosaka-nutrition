// 生理周期・基礎体温の計算（予測はすべて目安）
import type { CycleLog, CycleProfile } from '../types';
import { CYCLE_NORMAL, PERIOD_FLOWS, type CycleMessage } from '../data/cycle';
import { addDays, daysBetween } from '../data/condition';

export interface Period { start: string; end: string; days: number; heavyDays: number; maxPain: number }
export interface Cycle {
  start: string;
  end: string | null; // 次の生理の前日（進行中は null）
  length: number | null; // 完了した周期の日数
  period: Period;
  bbt: BbtAnalysis;
  lhDate: string | null;
}
export interface BbtAnalysis {
  readings: number; // この周期の測定日数
  shiftDate: string | null; // 高温期に入ったとみられる日
  coverline: number | null;
  lowAvg: number | null;
  highAvg: number | null;
  highDays: number | null; // 高温期の日数（完了した周期）／続いている日数（進行中）
}

const isPeriod = (l: CycleLog) => !!l.flow && PERIOD_FLOWS.includes(l.flow as never);

/** 出血のある日をまとめて「生理」にする（2日以内の空きはつなげる） */
export function findPeriods(logs: CycleLog[]): Period[] {
  const days = logs.filter(isPeriod).map((l) => l).sort((a, b) => a.date.localeCompare(b.date));
  const out: Period[] = [];
  for (const l of days) {
    const cur = out[out.length - 1];
    if (cur && daysBetween(cur.end, l.date) <= 3) {
      cur.end = l.date;
      cur.days = daysBetween(cur.start, cur.end) + 1;
      if (l.flow === 'heavy') cur.heavyDays++;
      cur.maxPain = Math.max(cur.maxPain, l.pain ?? 0);
    } else out.push({ start: l.date, end: l.date, days: 1, heavyDays: l.flow === 'heavy' ? 1 : 0, maxPain: l.pain ?? 0 });
  }
  // 生理中の痛みは、出血の前後1日も含めて見る
  for (const p of out) {
    for (const l of logs) if (l.date >= addDays(p.start, -1) && l.date <= addDays(p.end, 1)) p.maxPain = Math.max(p.maxPain, l.pain ?? 0);
  }
  return out;
}

/** 基礎体温：3日続けて前の6回の最高値を上回り、3日目が0.2℃以上高ければ高温期に入ったとみなす */
export function analyzeBbt(logs: CycleLog[], from: string, to: string | null): BbtAnalysis {
  const xs = logs.filter((l) => l.bbt != null && l.date >= from && (!to || l.date <= to)).sort((a, b) => a.date.localeCompare(b.date)) as (CycleLog & { bbt: number })[];
  const res: BbtAnalysis = { readings: xs.length, shiftDate: null, coverline: null, lowAvg: null, highAvg: null, highDays: null };
  for (let i = 6; i + 2 < xs.length; i++) {
    const prev = xs.slice(i - 6, i).map((x) => x.bbt);
    const cl = Math.max(...prev);
    if (xs[i].bbt > cl && xs[i + 1].bbt > cl && xs[i + 2].bbt > cl && xs[i + 2].bbt >= cl + 0.2) {
      res.shiftDate = xs[i].date;
      res.coverline = Math.round(cl * 100) / 100;
      const low = xs.slice(0, i).map((x) => x.bbt);
      const high = xs.slice(i).map((x) => x.bbt);
      res.lowAvg = Math.round((low.reduce((a, b) => a + b, 0) / low.length) * 100) / 100;
      res.highAvg = Math.round((high.reduce((a, b) => a + b, 0) / high.length) * 100) / 100;
      const end = to ?? xs[xs.length - 1].date;
      res.highDays = daysBetween(res.shiftDate, end) + 1;
      break;
    }
  }
  return res;
}

export function buildCycles(logs: CycleLog[]): Cycle[] {
  const periods = findPeriods(logs);
  return periods.map((p, i) => {
    const next = periods[i + 1];
    const end = next ? addDays(next.start, -1) : null;
    const lh = logs.filter((l) => l.lh === 'pos' && l.date >= p.start && (!end || l.date <= end)).sort((a, b) => a.date.localeCompare(b.date))[0];
    return { start: p.start, end, length: next ? daysBetween(p.start, next.start) : null, period: p, bbt: analyzeBbt(logs, p.start, end), lhDate: lh?.date ?? null };
  });
}

export interface CycleStatus {
  cycles: Cycle[];
  completed: Cycle[];
  avgLength: number; // 予測に使う周期日数
  lengthSource: '記録' | '設定' | '一般的な目安';
  minLength: number | null;
  maxLength: number | null;
  avgPeriod: number | null;
  current: Cycle | null;
  cycleDay: number | null; // 今日は周期の何日目か
  inPeriod: boolean;
  nextPeriod: string | null;
  ovulation: string | null; // 今の周期の排卵日の目安
  ovulationBasis: '基礎体温' | '排卵検査薬' | '周期からの予測' | null;
  fertile: [string, string] | null;
  future: { period: string; ovulation: string; fertile: [string, string] }[]; // 先の予測（カレンダー用）
}

export function cycleStatus(logs: CycleLog[], profile: CycleProfile | null, today: string): CycleStatus {
  const cycles = buildCycles(logs);
  const completed = cycles.filter((c) => c.length != null && c.length < 90);
  const recent = completed.slice(-6).map((c) => c.length!) ;
  let avgLength = 28;
  let lengthSource: CycleStatus['lengthSource'] = '一般的な目安';
  if (recent.length) { avgLength = Math.round(recent.reduce((a, b) => a + b, 0) / recent.length); lengthSource = '記録'; }
  else if (profile?.cycle_len_hint) { avgLength = profile.cycle_len_hint; lengthSource = '設定'; }
  const periodLens = cycles.slice(-6).filter((c) => c.end || c.period.end < today).map((c) => c.period.days);
  const current = cycles.length ? cycles[cycles.length - 1] : null;
  const cycleDay = current && current.start <= today ? daysBetween(current.start, today) + 1 : null;
  const inPeriod = !!current && today >= current.period.start && today <= current.period.end;

  let nextPeriod: string | null = null;
  let ovulation: string | null = null;
  let ovulationBasis: CycleStatus['ovulationBasis'] = null;
  let fertile: [string, string] | null = null;
  const future: CycleStatus['future'] = [];
  if (current) {
    nextPeriod = addDays(current.start, avgLength);
    // 予測日を過ぎていたら、今日の翌日以降にずらさず「遅れ」として扱う
    if (current.bbt.shiftDate) {
      ovulation = addDays(current.bbt.shiftDate, -1);
      ovulationBasis = '基礎体温';
      nextPeriod = addDays(ovulation, 15);
    } else if (current.lhDate) {
      ovulation = addDays(current.lhDate, 1);
      ovulationBasis = '排卵検査薬';
    } else {
      ovulation = addDays(nextPeriod, -14);
      ovulationBasis = '周期からの予測';
    }
    fertile = [addDays(ovulation, -5), addDays(ovulation, 1)];
    let s = nextPeriod;
    for (let i = 0; i < 3; i++) {
      const ov = addDays(s, avgLength - 14);
      future.push({ period: s, ovulation: ov, fertile: [addDays(ov, -5), addDays(ov, 1)] });
      s = addDays(s, avgLength);
    }
  }
  return {
    cycles, completed, avgLength, lengthSource,
    minLength: recent.length ? Math.min(...recent) : null, maxLength: recent.length ? Math.max(...recent) : null,
    avgPeriod: periodLens.length ? Math.round((periodLens.reduce((a, b) => a + b, 0) / periodLens.length) * 10) / 10 : null,
    current, cycleDay, inPeriod, nextPeriod, ovulation, ovulationBasis, fertile, future,
  };
}

/** 受診や見直しの目安（診断ではない） */
export function cycleMessages(st: CycleStatus, logs: CycleLog[], profile: CycleProfile | null, today: string, age: number | null): CycleMessage[] {
  const m: CycleMessage[] = [];
  const recent = st.completed.slice(-6);
  const positive = logs.filter((l) => l.pregnancy_test === 'pos' && l.date >= addDays(today, -60)).sort((a, b) => b.date.localeCompare(a.date))[0];
  if (positive) m.push({ tone: 'info', title: '妊娠検査薬が陽性', text: `${positive.date}に陽性の記録があります。産婦人科を受診してください。妊娠中の体のケアや食事は、産婦人科の指示を優先します。` });

  if (st.current && st.cycleDay != null && st.cycleDay >= CYCLE_NORMAL.amenorrheaDays && !positive)
    m.push({ tone: 'alert', title: '3か月以上生理が来ていません', text: `前回の生理開始（${st.current.start}）から${st.cycleDay - 1}日たっています。記録漏れでなければ、婦人科で相談してください。` });
  else if (st.current && st.cycleDay != null && st.cycleDay > st.avgLength + 7 && !positive)
    m.push({ tone: 'info', title: '生理が予定より遅れています', text: `周期${st.cycleDay}日目です（いつもは${st.avgLength}日前後）。妊娠の可能性がある場合は妊娠検査薬を。記録漏れがないかも確認してください。` });

  const short = recent.filter((c) => c.length! <= CYCLE_NORMAL.min - 1);
  const long = recent.filter((c) => c.length! > CYCLE_NORMAL.max);
  if (short.length >= 2) m.push({ tone: 'warn', title: '周期が短い（23日以下）', text: `直近${recent.length}周期のうち${short.length}回が23日以下です。頻発月経の目安にあたります。続く場合は婦人科で相談を。` });
  if (long.length >= 2) m.push({ tone: 'warn', title: '周期が長い（39日以上）', text: `直近${recent.length}周期のうち${long.length}回が39日以上です。希発月経の目安にあたります。排卵が起きにくい状態のこともあるため、婦人科で相談を。` });
  if (recent.length >= 3 && st.minLength != null && st.maxLength != null && st.maxLength - st.minLength >= CYCLE_NORMAL.irregularDiff)
    m.push({ tone: 'info', title: '周期のばらつき', text: `最短${st.minLength}日・最長${st.maxLength}日で、差が${st.maxLength - st.minLength}日あります（7日以上で不整周期の目安）。睡眠・ストレス・体重の急な変化も影響します。` });

  const lastP = st.cycles.slice(-3).map((c) => c.period);
  if (lastP.some((p) => p.days >= 8 && p.end < today)) m.push({ tone: 'warn', title: '生理が8日以上続いた', text: '持続日数の正常範囲は3〜7日です。長く続く・量が多い場合は、貧血や子宮の病気が隠れていることもあるため婦人科で相談を。' });
  if (lastP.some((p) => p.heavyDays >= 3)) m.push({ tone: 'info', title: '量が多い日が続く', text: '経血が多い日が3日以上ありました。立ちくらみ・息切れがあれば貧血の可能性も。鉄をとる食事を意識し、続く場合は婦人科で相談を。' });
  if (lastP.some((p) => p.maxPain >= 3)) m.push({ tone: 'warn', title: '強い生理痛', text: '薬が効かない・寝込むほどの生理痛は、子宮内膜症などが隠れていることがあります。我慢せず婦人科で相談してください。' });

  const withBbt = st.completed.slice(-3).filter((c) => c.bbt.readings >= Math.max(10, (c.length ?? 28) * 0.6));
  const noShift = withBbt.filter((c) => !c.bbt.shiftDate);
  if (noShift.length >= 2) m.push({ tone: 'info', title: '基礎体温が2相に分かれていない周期', text: `測定できた直近${withBbt.length}周期のうち${noShift.length}周期で、高温期がはっきりしません。測り方（毎朝同じ時間・起きてすぐ・婦人体温計）も確認し、続く場合は婦人科で相談を。` });
  const shortHigh = withBbt.filter((c) => c.bbt.highDays != null && c.bbt.highDays < 10);
  if (shortHigh.length >= 2) m.push({ tone: 'info', title: '高温期が短い（10日未満）', text: '高温期が10日未満の周期が続いています。婦人科で相談するときは、この基礎体温のグラフを見せてください。' });
  if (st.current?.bbt.shiftDate && !st.current.end && (st.current.bbt.highDays ?? 0) >= 16 && !positive)
    m.push({ tone: 'info', title: '高温期が16日以上続いています', text: '高温期が2週間以上続き、生理が来ていません。妊娠の可能性もあるため、妊娠検査薬を使うか婦人科で相談してください。' });

  if (profile?.goal === 'conceive' && profile.trying_since) {
    const months = Math.floor(daysBetween(profile.trying_since.length === 7 ? profile.trying_since + '-01' : profile.trying_since, today) / 30.4);
    const limit = age != null && age >= 35 ? 6 : 12;
    if (months >= limit) m.push({ tone: 'warn', title: '婦人科・不妊治療の専門施設での相談をおすすめします', text: `妊活を始めて約${months}か月です。${limit === 6 ? '35歳以上では6か月' : '一般に1年'}が受診の目安とされています。パートナーも一緒に検査を受けると原因がわかりやすくなります。` });
    else if (short.length + long.length > 0 || noShift.length >= 2 || lastP.some((p) => p.maxPain >= 3))
      m.push({ tone: 'info', title: '期間を待たずに相談してよいサイン', text: '周期の乱れ・排卵がはっきりしない・強い生理痛がある場合は、妊活の期間に関係なく早めに婦人科で相談してください。' });
  }
  if (!m.length && st.completed.length) m.push({ tone: 'good', title: '周期は安定しています', text: `直近の周期は平均${st.avgLength}日です。この調子で記録を続けましょう。` });
  return m;
}

/** 周期の何日目か（カレンダー・グラフ用） */
export function dayOfCycle(c: Cycle, date: string) { return daysBetween(c.start, date) + 1; }
