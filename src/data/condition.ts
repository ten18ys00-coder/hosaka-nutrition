// 体調記録（排便・排尿・水分）の目安と判定。診断ではなく、受診や生活改善を考えるきっかけとして表示する。
import type { BodyLog, StoolColor, UrineColor } from '../types';
import type { Tone } from '../lib/calc';

export const BRISTOL_SOURCE = 'ブリストル便形状スケール（Lewis SJ, Heaton KW. Scand J Gastroenterol. 1997;32:920-924）';
export const WATER_SOURCE = '「健康のため水を飲もう」推進運動（厚生労働省ほか）：1日に失われる水分は約2.5L（尿・便1.6L、呼吸や汗0.9L）。食事から約1.0L、体内で約0.3L作られるため、飲み水として約1.2Lが目安';
export const URINE_SOURCE = '頻尿の目安：昼間8回以上、就寝中に排尿のため1回以上起きる場合を夜間頻尿と呼ぶ（回数より本人が困っているかを重視）。参考：夜間頻尿診療ガイドライン第2版（日本排尿機能学会・日本泌尿器科学会、2020）';
export const URINE_COLOR_SOURCE = '尿の色による水分状態の目安：Armstrong LE, et al. Urinary indices of hydration status. Int J Sport Nutr. 1994;4:265-279';

export const WATER_TARGET_ML = 1200;

export const BRISTOL: { type: number; label: string; desc: string; tone: Tone }[] = [
  { type: 1, label: 'コロコロ便', desc: '硬くてコロコロした便', tone: 'warn' },
  { type: 2, label: '硬い便', desc: '短く固まった硬い便', tone: 'warn' },
  { type: 3, label: 'やや硬い便', desc: '水分が少なく、表面にひび割れがある', tone: 'good' },
  { type: 4, label: '普通便', desc: '表面がなめらかで、適度なやわらかさ', tone: 'good' },
  { type: 5, label: 'やや軟らかい便', desc: 'やわらかい半固形の便', tone: 'good' },
  { type: 6, label: '泥状便', desc: '形のない泥のような便', tone: 'warn' },
  { type: 7, label: '水様便', desc: '水のような便', tone: 'warn' },
];

export const STOOL_COLORS: { key: StoolColor; label: string; swatch: string; tone: Tone; note: string }[] = [
  { key: 'brown', label: '茶色・黄土色', swatch: '#8a5a2b', tone: 'good', note: '一般的な便の色です。' },
  { key: 'yellow', label: '黄色っぽい', swatch: '#c9a227', tone: 'info', note: '乳製品や脂質の多い食事のあと、便がゆるいときに見られることがあります。' },
  { key: 'green', label: '緑っぽい', swatch: '#5f7f3a', tone: 'info', note: '葉物野菜を多く食べたときや、便がゆるく腸を早く通過したときに見られることがあります。' },
  { key: 'black', label: '黒っぽい（タール状）', swatch: '#1f1f1f', tone: 'alert', note: '胃や十二指腸などからの出血のおそれがあります。鉄剤を飲んでいると黒くなることもありますが、心当たりがなければ早めに医療機関へ。' },
  { key: 'red', label: '赤い・血が混じる', swatch: '#a3262a', tone: 'alert', note: '腸や肛門からの出血のおそれがあります。医療機関への相談を勧めてください。' },
  { key: 'white', label: '白っぽい・灰色', swatch: '#d8d4cb', tone: 'alert', note: '胆汁の流れの異常などのおそれがあります。医療機関への相談を勧めてください。' },
];

export const URINE_COLORS: { key: UrineColor; label: string; swatch: string; tone: Tone; note: string }[] = [
  { key: 'clear', label: '透明に近い', swatch: '#f3f1d8', tone: 'info', note: '水分を多めにとっている状態です。' },
  { key: 'pale', label: '淡い黄色', swatch: '#f1e58a', tone: 'good', note: '水分が足りている目安です。' },
  { key: 'yellow', label: '黄色', swatch: '#e8c93a', tone: 'info', note: 'こまめな水分補給を意識しましょう。' },
  { key: 'dark', label: '濃い黄色', swatch: '#c98e17', tone: 'warn', note: '水分不足の可能性があります。ビタミン剤（B2）で濃い黄色になることもあります。' },
  { key: 'brown_red', label: '茶色・赤っぽい', swatch: '#7a3b1e', tone: 'alert', note: '血尿や病気が隠れていることがあります。医療機関への相談を勧めてください。' },
];

export const stoolColor = (k: string) => STOOL_COLORS.find((c) => c.key === k);
export const urineColor = (k: string) => URINE_COLORS.find((c) => c.key === k);
export const bristol = (t: number | null | undefined) => BRISTOL.find((b) => b.type === t);

export interface ConditionAlert {
  date: string;
  tone: Tone;
  title: string;
  message: string;
}

/** 記録の中から、医療機関への相談を勧めるサインを拾う */
export function conditionAlerts(logs: BodyLog[]): ConditionAlert[] {
  const out: ConditionAlert[] = [];
  for (const l of logs) {
    const sc = stoolColor(l.stool_color);
    if (sc && sc.tone === 'alert') out.push({ date: l.date, tone: 'alert', title: `便の色：${sc.label}`, message: sc.note });
    const uc = urineColor(l.urine_color);
    if (uc && uc.tone === 'alert') out.push({ date: l.date, tone: 'alert', title: `尿の色：${uc.label}`, message: uc.note });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

export interface WeekSummary {
  days: number; // 記録した日数
  from: string;
  to: string;
  bowelTotal: number | null; // 記録日の排便回数の合計
  bowelPerWeek: number | null; // 7日あたりに換算
  formAvg: number | null;
  hardDays: number; // ブリストル1〜2
  looseDays: number; // ブリストル6〜7
  urineDayAvg: number | null;
  urineNightAvg: number | null;
  waterAvg: number | null;
  darkUrineDays: number;
  messages: { tone: Tone; text: string }[];
}

/** 日付文字列（YYYY-MM-DD）に日数を足す（タイムゾーンの影響を受けない） */
export function addDays(date: string, n: number): string {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** グラフの時間軸の目盛り（UTCの日付で表示） */
export function tickDate(t: number, full = false): string {
  const d = new Date(t).toISOString().slice(0, 10);
  return full ? d : d.slice(5).replace('-', '/');
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** 直近7日分（記録のある日）のまとめ */
export function summarizeWeek(logsDesc: BodyLog[], until: string): WeekSummary {
  const s = addDays(until, -6);
  const xs = logsDesc.filter((l) => l.date >= s && l.date <= until);
  const bowel = xs.map((l) => l.bowel_count).filter((v): v is number => v != null);
  const forms = xs.map((l) => l.stool_form).filter((v): v is number => v != null);
  const uDay = xs.map((l) => l.urine_day).filter((v): v is number => v != null);
  const uNight = xs.map((l) => l.urine_night).filter((v): v is number => v != null);
  const water = xs.map((l) => l.water_ml).filter((v): v is number => v != null);
  const bowelTotal = bowel.length ? bowel.reduce((a, b) => a + b, 0) : null;
  const bowelPerWeek = bowel.length ? Math.round((bowelTotal! / bowel.length) * 7 * 10) / 10 : null;
  const sum: WeekSummary = {
    days: xs.length, from: s, to: until, bowelTotal, bowelPerWeek, formAvg: avg(forms),
    hardDays: forms.filter((f) => f <= 2).length, looseDays: forms.filter((f) => f >= 6).length,
    urineDayAvg: avg(uDay), urineNightAvg: avg(uNight), waterAvg: avg(water),
    darkUrineDays: xs.filter((l) => l.urine_color === 'dark').length, messages: [],
  };
  const m = sum.messages;
  if (!xs.length) return sum;
  if (bowel.length && bowel.length < 4) m.push({ tone: 'muted', text: `排便の記録が${bowel.length}日分のため、回数は参考値です。` });
  if (bowelPerWeek != null && bowelPerWeek < 3) m.push({ tone: 'warn', text: `排便が週${bowelPerWeek}回の換算です。週3回未満は便秘の目安の一つです。食物繊維・水分・食事量を確認しましょう。` });
  if (sum.hardDays >= 2) m.push({ tone: 'warn', text: `硬い便（コロコロ便・硬い便）が${sum.hardDays}日あります。水分と食物繊維、朝食をとれているか確認しましょう。` });
  if (sum.looseDays >= 3) m.push({ tone: 'warn', text: `泥状〜水様の便が${sum.looseDays}日あります。続く場合や、発熱・腹痛・体重減少を伴う場合は医療機関への相談を勧めてください。` });
  if (sum.urineDayAvg != null && sum.urineDayAvg >= 8) m.push({ tone: 'info', text: `昼間の排尿が平均${sum.urineDayAvg.toFixed(1)}回です。8回以上は頻尿の目安です。水分・カフェイン・アルコールのとり方を確認し、困っている場合は泌尿器科への相談を。` });
  if (sum.urineNightAvg != null && sum.urineNightAvg >= 1) m.push({ tone: sum.urineNightAvg >= 2 ? 'warn' : 'info', text: `就寝中に平均${sum.urineNightAvg.toFixed(1)}回、排尿で起きています（夜間頻尿の目安は1回以上）。寝る前の水分・カフェイン・アルコールを見直し、睡眠に影響しているなら泌尿器科への相談を。` });
  if (sum.urineDayAvg != null && sum.urineDayAvg <= 3 && (sum.waterAvg ?? 9999) < WATER_TARGET_ML) m.push({ tone: 'warn', text: '排尿回数が少なく、水分も少なめです。水分不足の可能性があります。' });
  if (sum.waterAvg != null && sum.waterAvg < WATER_TARGET_ML) m.push({ tone: 'warn', text: `飲み物の水分が1日平均${Math.round(sum.waterAvg)}mLです。飲み水の目安は約1.2L（コップ6杯程度）です。` });
  if (sum.darkUrineDays >= 2) m.push({ tone: 'warn', text: `濃い黄色の尿が${sum.darkUrineDays}日あります。こまめな水分補給を。` });
  if (!m.length) m.push({ tone: 'good', text: '記録の範囲では、排便・排尿・水分に大きな問題は見られません。' });
  return sum;
}

export const HYDRATION_NOTE = '心臓や腎臓の病気で水分制限を受けている方は、主治医の指示を優先してください。運動や暑さで汗をかく日は、さらに多くの水分（と塩分）が必要です。アルコールは水分補給になりません。';
