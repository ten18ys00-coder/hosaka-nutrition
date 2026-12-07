// 架空の初期データ（試作用）。実在の人物・患者とは関係ありません。
import type {
  BodyLog, CycleLog, CycleProfile, ClinicSettings, Distribution, MealDay, MealItem, MealType, NutritionPlan, Patient, Product, ProgressRecord, QuestionnaireRecord, SkinCheck, StoolColor, TongueCheck, UrineColor,
} from '../types';

const T = '2026-11-25T00:00:00.000Z';
const base = { created_at: T, updated_at: T, is_demo: true as const };

const emptyStudent = { sport: '', practice_frequency: '', practice_hours: null, injury: '', growth: '', snacking: '' };

export const DEMO_PATIENTS: Patient[] = [
  {
    ...base, id: 'pt-demo-1', patient_no: 'P-0001', name: '山本 花子（架空）', name_kana: 'やまもと はなこ', birth_date: '1974-06-12', sex: 'female',
    height_cm: 158.0, weight_kg: 57.2, body_fat_pct: 31.5, skeletal_muscle_kg: 19.8, occupation: '事務職（デスクワーク中心）', activity_level: 'low',
    exercise_habit: 'ダイナフィット週1回、ウォーキング週2回（30分）', sleep_hours: 6.0, medical_history: '腰痛で通院中。その他特記なし', medications: 'なし', allergies: 'なし',
    visit_status: '通院中', purposes: ['beauty', 'bone', 'muscle'], purpose_note: '閉経後の骨の健康と筋力の維持。肌・髪のハリも気になる。', menstruation: 'no',
    staff_memo: '朝食はパンとコーヒーだけの日が多い。昼はコンビニのおにぎりが中心。', is_student: false, student: { ...emptyStudent }, guidance_active: true,
    weight_goal: 'lose', target_weight_kg: 55.0, target_date: '2027-03-31',
  },
  {
    ...base, id: 'pt-demo-2', patient_no: 'P-0002', name: '佐藤 翔太（架空）', name_kana: 'さとう しょうた', birth_date: '2011-04-20', sex: 'male',
    height_cm: 168.5, weight_kg: 56.0, body_fat_pct: 12.0, skeletal_muscle_kg: 26.5, occupation: '高校1年生', activity_level: 'high',
    exercise_habit: 'サッカー部（ほぼ毎日）', sleep_hours: 7.0, medical_history: '右足関節捻挫（2026年10月）', medications: 'なし', allergies: 'なし',
    visit_status: '通院中', purposes: ['athlete', 'recovery'], purpose_note: '捻挫からの復帰と、当たり負けしない体づくり。', menstruation: 'unknown',
    staff_memo: '保護者（母）が食事を作っている。指導書は保護者にも渡す。', is_student: true,
    student: { sport: 'サッカー（ミッドフィルダー）', practice_frequency: '週6日', practice_hours: 2.5, injury: '右足関節捻挫（2026年10月受傷、リハビリ中）', growth: 'この1年で身長＋5cm（伸びている途中）', snacking: '練習後はコンビニのおにぎりかパン。夕食まで2時間以上空く。' },
    guidance_active: true, weight_goal: 'gain', target_weight_kg: 58.0, target_date: '2027-04-30',
  },
  {
    ...base, id: 'pt-demo-3', patient_no: 'P-0003', name: '鈴木 一郎（架空）', name_kana: 'すずき いちろう', birth_date: '1946-02-03', sex: 'male',
    height_cm: 162.0, weight_kg: 52.5, body_fat_pct: 18.0, skeletal_muscle_kg: 21.0, occupation: '無職（元会社員）', activity_level: 'low',
    exercise_habit: '散歩 週2〜3回（以前より減った）', sleep_hours: 8.0, medical_history: '高血圧', medications: '降圧薬（内科で処方）', allergies: 'なし',
    visit_status: '経過観察', purposes: ['frailty', 'muscle', 'bone'], purpose_note: '立ち上がりがつらくなってきた。転ばない体づくり。', menstruation: 'unknown',
    staff_memo: '妻と二人暮らし。調理は妻。半年で体重が約2kg減少（内科受診を勧め済み）。', is_student: false, student: { ...emptyStudent }, guidance_active: true,
    weight_goal: 'gain', target_weight_kg: 54.0, target_date: '2027-05-31',
  },
  {
    ...base, id: 'pt-demo-4', patient_no: 'P-0004', name: '高橋 美咲（架空）', name_kana: 'たかはし みさき', birth_date: '1993-05-18', sex: 'female',
    height_cm: 160.0, weight_kg: 50.5, body_fat_pct: 26.0, skeletal_muscle_kg: 19.0, occupation: '保育士', activity_level: 'moderate',
    exercise_habit: 'ほとんどしない（仕事で立ち仕事）', sleep_hours: 6.0, medical_history: '肩こり・腰痛で通院中', medications: 'なし', allergies: 'なし',
    visit_status: '通院中', purposes: ['beauty', 'sleep'], purpose_note: '妊活中。冷えと肩こりが気になる。体づくりから整えたい。', menstruation: 'yes',
    staff_memo: '妊活を始めて9か月。婦人科には未受診。基礎体温は本人のスマホで記録中。', is_student: false, student: { ...emptyStudent }, guidance_active: true,
    weight_goal: 'maintain', target_weight_kg: null, target_date: null,
  },
];

let seq = 0;
const it = (meal: MealType, food_id: string, amount: number, unit: string, grams: number, memo = ''): MealItem => ({
  id: `mi-demo-${++seq}`, meal, food_id, amount, unit, grams, memo,
});

export const DEMO_MEAL_DAYS: MealDay[] = [
  {
    ...base, id: 'pt-demo-1_2026-11-23', patient_id: 'pt-demo-1', date: '2026-11-23', note: '日曜日', items: [
      it('breakfast', 'f-bread', 1, '枚（6枚切り）', 60), it('breakfast', 'f-butter', 1, '小さじ', 4), it('breakfast', 'f-coffee', 1, '杯', 150),
      it('lunch', 'f-rice', 2, '個（おにぎり）', 200, 'コンビニおにぎり（具は鮭・昆布）'), it('lunch', 'f-greentea', 1, '杯', 120),
      it('snack', 'f-mikan', 1, '個', 80),
      it('dinner', 'f-rice', 1, '杯', 150), it('dinner', 'f-pork-loin', 1, '人前', 100, 'しょうが焼き'), it('dinner', 'f-cabbage', 1, '皿', 50),
      it('dinner', 'f-tofu-kinu', 50, 'g', 50, 'みそ汁'), it('dinner', 'f-wakame', 1, '杯分', 10), it('dinner', 'f-miso', 1, '杯分', 12), it('dinner', 'f-spinach-boiled', 1, '皿', 70),
    ],
  },
  {
    ...base, id: 'pt-demo-1_2026-11-24', patient_id: 'pt-demo-1', date: '2026-11-24', note: '', items: [
      it('breakfast', 'f-bread', 1, '枚（6枚切り）', 60), it('breakfast', 'f-egg-boiled', 1, '個', 50), it('breakfast', 'f-yogurt', 1, '食', 100), it('breakfast', 'f-coffee', 1, '杯', 150),
      it('lunch', 'f-udon', 1, '玉', 230), it('lunch', 'f-egg-raw', 1, '個', 50, '月見うどん'), it('lunch', 'f-greentea', 1, '杯', 120),
      it('snack', 'f-banana', 1, '本', 100),
      it('dinner', 'f-rice', 1, '杯', 150), it('dinner', 'f-salmon-grilled', 1, '切れ', 65), it('dinner', 'f-broccoli-boiled', 1, '皿', 60),
      it('dinner', 'f-tofu-momen', 1, '切れ（1/3丁）', 100, '湯豆腐'), it('dinner', 'f-hakusai', 0.5, '枚', 50), it('dinner', 'f-soysauce', 1, '小さじ', 6),
    ],
  },
  {
    ...base, id: 'pt-demo-2_2026-11-24', patient_id: 'pt-demo-2', date: '2026-11-24', note: '練習日（2.5時間）', items: [
      it('breakfast', 'f-rice', 1, '杯（大盛り）', 250), it('breakfast', 'f-egg-raw', 1, '個', 50), it('breakfast', 'f-natto', 1, 'パック', 45), it('breakfast', 'f-milk', 1, '杯', 206),
      it('lunch', 'f-rice', 1, '杯（大盛り）', 250, '弁当'), it('lunch', 'f-chicken-thigh', 4, '個（から揚げ）', 120, 'から揚げ'), it('lunch', 'f-cabbage', 1, '皿', 50), it('lunch', 'f-tomato', 5, '個（ミニ）', 50),
      it('post_ex', 'f-rice', 1, '個（おにぎり）', 100, 'コンビニおにぎり'), it('post_ex', 'f-orangejuice', 1, '杯', 208),
      it('dinner', 'f-rice', 1, '杯（大盛り）', 250), it('dinner', 'f-pork-loin', 1, '枚（とんかつ）', 120, 'しょうが焼き'), it('dinner', 'f-spinach-boiled', 1, '皿', 70),
      it('dinner', 'f-tofu-kinu', 50, 'g', 50, 'みそ汁'), it('dinner', 'f-miso', 1, '杯分', 12), it('dinner', 'f-mikan', 2, '個', 160),
    ],
  },
  {
    ...base, id: 'pt-demo-3_2026-11-24', patient_id: 'pt-demo-3', date: '2026-11-24', note: '', items: [
      it('breakfast', 'f-rice', 100, 'g', 100), it('breakfast', 'f-tofu-kinu', 50, 'g', 50, 'みそ汁'), it('breakfast', 'f-wakame', 1, '杯分', 10), it('breakfast', 'f-miso', 1, '杯分', 12),
      it('lunch', 'f-udon', 200, 'g', 200), it('lunch', 'f-egg-raw', 1, '個', 50),
      it('dinner', 'f-rice', 120, 'g', 120), it('dinner', 'f-aji', 1, '尾', 70, '焼き魚（生の重量で入力）'), it('dinner', 'f-daikon', 1, '皿', 50), it('dinner', 'f-komatsuna', 1, '皿', 70), it('dinner', 'f-soysauce', 1, '小さじ', 6),
    ],
  },
];

export const DEMO_PLANS: NutritionPlan[] = [
  {
    ...base, id: 'pl-demo-1', patient_id: 'pt-demo-1', date: '2026-11-15', staff: '保坂', bmr_method: 'dri', energy_source: 'individual', energy_manual: null,
    activity_level: 'low', pfc: { p: 17, f: 25, c: 58 }, protein_per_kg: 1.2,
    adjustments: { ca: { value: 700, note: '骨の健康目的。推奨量（650mg）より少し高めの院内目標' } },
    memo: '体重は維持。たんぱく質を朝食で増やす方針。',
  },
];

export const DEMO_QUESTIONNAIRES: QuestionnaireRecord[] = [
  {
    ...base, id: 'q-demo-2', patient_id: 'pt-demo-2', date: '2026-11-20', staff: '保坂', free_text: '練習後から夕食まで時間が空く。菓子パンを食べることが多い。',
    notes: { snack_kinds: '練習後に菓子パン1個' },
    answers: {
      breakfast: '毎日食べる', meals: '4回以上（補食を含む）', regular: 'ほぼ決まっている', staple: '毎食とる', protein: '1日1〜2回', protein_kinds: ['肉', '卵'],
      veg: '1日1〜2回', fruit: '週に数回', dairy: '週に数回', snack: '1日1回', snack_kinds: ['菓子・菓子パン'], eatout: '週1〜3回', water: '1〜1.5L',
      caffeine: 'ほぼ飲まない', caffeine_late: 'いいえ', alcohol: '飲まない', supplement: '使っていない', fatigue: 'ときどきある', sleep: 'よく眠れる',
      bowel: '毎日〜2日に1回', appetite: 'ある', weakness: '感じない', weight_change: '増えた', skin: ['特になし'], exercise: '部活・競技（ほぼ毎日）',
      injury: '回復中（順調）', signs: ['特になし'],
    },
  },
  {
    ...base, id: 'q-demo-3', patient_id: 'pt-demo-3', date: '2026-11-05', staff: '保坂', free_text: '量が食べられなくなってきた。肉は硬くて食べにくい。',
    notes: { weight_change: '半年で約2kg減' },
    answers: {
      breakfast: '毎日食べる', meals: '3回', regular: 'ほぼ決まっている', staple: '毎食とる', protein: '1日1〜2回', protein_kinds: ['魚', '大豆製品'],
      veg: '1日1〜2回', fruit: '週に数回', dairy: 'ほとんどとらない', snack: 'ほぼなし', snack_kinds: [], eatout: '週1回未満', water: '1L未満',
      caffeine: '1日1〜2杯', caffeine_late: 'いいえ', alcohol: '週1〜2日', supplement: '使っていない', fatigue: 'ときどきある', sleep: '寝つきが悪い・途中で目が覚める',
      bowel: '3日以上出ないことがある', appetite: 'やや落ちている', weakness: 'はっきり感じる（立ち上がり・歩行がつらい）', weight_change: '意図せず減った', skin: ['特になし'],
      exercise: '週1〜2回', injury: '怪我はない', signs: ['特になし'],
    },
  },
];

export const DEMO_PROGRESS: ProgressRecord[] = [
  { ...base, id: 'pr-demo-1a', patient_id: 'pt-demo-1', date: '2026-09-15', weight_kg: 58.6, body_fat_pct: 33.0, skeletal_muscle_kg: 19.2, sleep_hours: 5.5, fatigue: 4, meal_summary: '朝食はコーヒーのみの日が多い', intake_summary: '', habit_improvement: '初回', guidance_content: '初回問診・姿勢診断。朝食にたんぱく質を1品足すことから。', next_goal: '朝食にヨーグルトか卵', next_check: '朝食の記録', staff: '保坂' },
  { ...base, id: 'pr-demo-1b', patient_id: 'pt-demo-1', date: '2026-10-15', weight_kg: 57.9, body_fat_pct: 32.2, skeletal_muscle_kg: 19.5, sleep_hours: 6.0, fatigue: 3, meal_summary: '週4日は朝食に卵かヨーグルト', intake_summary: '', habit_improvement: '朝食のたんぱく質が増えた', guidance_content: 'カルシウム源（乳製品）を毎日に。', next_goal: '乳製品を1日1回', next_check: '乳製品の頻度', staff: '保坂' },
  { ...base, id: 'pr-demo-1c', patient_id: 'pt-demo-1', date: '2026-11-15', weight_kg: 57.2, body_fat_pct: 31.5, skeletal_muscle_kg: 19.8, sleep_hours: 6.0, fatigue: 3, meal_summary: '朝食はほぼ毎日。昼はおにぎり中心', intake_summary: '', habit_improvement: '乳製品がほぼ毎日に', guidance_content: '昼食にたんぱく質のおかずを。魚を週3回。', next_goal: '昼食にサラダチキンかゆで卵を追加', next_check: '昼食の内容、魚の回数', staff: '保坂' },
  { ...base, id: 'pr-demo-2a', patient_id: 'pt-demo-2', date: '2026-10-20', weight_kg: 55.0, body_fat_pct: 12.5, skeletal_muscle_kg: 26.0, sleep_hours: 7.0, fatigue: 3, meal_summary: '練習後は菓子パン', intake_summary: '', habit_improvement: '初回', guidance_content: '捻挫後の回復と補食の考え方', next_goal: '練習後はおにぎり＋牛乳', next_check: '補食の内容', staff: '保坂' },
  { ...base, id: 'pr-demo-2b', patient_id: 'pt-demo-2', date: '2026-11-20', weight_kg: 56.0, body_fat_pct: 12.0, skeletal_muscle_kg: 26.5, sleep_hours: 7.0, fatigue: 2, meal_summary: '補食がおにぎりになった日が増えた', intake_summary: '', habit_improvement: '補食の内容が改善', guidance_content: '乳製品を1日2回に', next_goal: '牛乳・ヨーグルトを1日2回', next_check: '乳製品と果物の頻度', staff: '保坂' },
  { ...base, id: 'pr-demo-3a', patient_id: 'pt-demo-3', date: '2026-10-01', weight_kg: 53.4, body_fat_pct: 18.5, skeletal_muscle_kg: 21.2, sleep_hours: 8.0, fatigue: 3, meal_summary: '1日3食だが量が少ない', intake_summary: '', habit_improvement: '初回', guidance_content: '低栄養予防の説明。卵・豆腐・魚の缶詰を常備。', next_goal: '毎食たんぱく質のおかず', next_check: '体重、食事量', staff: '保坂' },
  { ...base, id: 'pr-demo-3b', patient_id: 'pt-demo-3', date: '2026-11-05', weight_kg: 52.5, body_fat_pct: 18.0, skeletal_muscle_kg: 21.0, sleep_hours: 8.0, fatigue: 3, meal_summary: '朝食にみそ汁を追加', intake_summary: '', habit_improvement: '汁物に具を増やした', guidance_content: '体重減少が続くため内科受診を勧めた。間食に乳製品。', next_goal: '間食にヨーグルトかチーズ', next_check: '体重、間食、受診結果', staff: '保坂' },
];

export const DEMO_DISTRIBUTIONS: Distribution[] = [
  { ...base, id: 'd-demo-1', kind: 'material', ref_id: 'm-bone', patient_id: 'pt-demo-1', date: '2026-11-15', staff: '保坂', note: '' },
  { ...base, id: 'd-demo-2', kind: 'material', ref_id: 'm-athlete-snack', patient_id: 'pt-demo-2', date: '2026-11-20', staff: '保坂', note: '保護者にも説明' },
  { ...base, id: 'd-demo-3', kind: 'material', ref_id: 'm-elderly', patient_id: 'pt-demo-3', date: '2026-11-05', staff: '保坂', note: '奥様に渡した' },
];

export const DEMO_PRODUCTS: Product[] = [
  {
    ...base, id: 'p-demo-whey', name: 'サンプル ホエイプロテイン（架空の見本）', maker: '架空の見本メーカー', ingredients: '乳清たんぱく（乳成分を含む）、ココアパウダー、甘味料（スクラロース）、乳化剤（大豆由来）',
    serving_label: '1食（付属スプーン2杯）', serving_grams: 30, nutrients: { energy: 115, protein: 21.0, fat: 1.8, carb: 3.5, salt: 0.2 }, allergens: '乳成分・大豆',
    intake_guide: '1日1回、運動後に水または牛乳200mlに溶かして', price: 4980, cautions: '食事の代わりにはなりません。腎臓の病気がある方は主治医に確認してください。',
    description: '試作用の架空商品です。実際の取扱商品に置き換えてください。', active: true,
  },
  {
    ...base, id: 'p-demo-jelly', name: 'サンプル エネルギーゼリー（架空の見本）', maker: '架空の見本メーカー', ingredients: '糖類（ぶどう糖、果糖）、果汁、ゲル化剤（増粘多糖類）、酸味料',
    serving_label: '1袋', serving_grams: 180, nutrients: { energy: 180, protein: 0, fat: 0, carb: 45.0, salt: 0.1 }, allergens: 'なし',
    intake_guide: '練習の30分〜1時間前の補食に', price: 220, cautions: '食事の代わりにはなりません。',
    description: '試作用の架空商品です。', active: true,
  },
];

export const DEFAULT_SETTINGS: ClinicSettings = {
  id: 'main', created_at: T, updated_at: T, clinic_name: 'ほさか整骨院', clinic_address: '栃木県宇都宮市上戸祭町702-4', staff_list: ['保坂'], show_demo: true,
};

// 毎日の体調記録（架空）：2026-11-22〜2026-12-05
function days(from: string, n: number): string[] {
  const out: string[] = [];
  const d = new Date(from + 'T00:00:00Z');
  for (let i = 0; i < n; i++) { out.push(d.toISOString().slice(0, 10)); d.setUTCDate(d.getUTCDate() + 1); }
  return out;
}
const log = (pid: string, date: string, v: Partial<BodyLog>): BodyLog => ({
  ...base, id: `${pid}_${date}`, patient_id: pid, date, weight_kg: null, body_fat_pct: null, bowel_count: null, stool_form: null,
  stool_color: '' as StoolColor | '', urine_day: null, urine_night: null, urine_color: '' as UrineColor | '', water_ml: null, memo: '', staff: '本人申告', ...v,
});
const D = days('2026-11-22', 14);
const hW = [57.4, 57.3, 57.4, 57.2, 57.2, 57.1, 57.2, 57.0, 57.1, 57.0, 56.9, 57.0, 56.9, 56.8];
const hB = [1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 2, 1, 1, 1];
const hF = [4, 4, null, 3, 4, 4, 4, null, 3, 4, 5, 4, 4, 4];
const hWater = [900, 1000, 800, 1100, 1200, 1000, 900, 1100, 1200, 1300, 1200, 1100, 1300, 1200];
const iW = [52.3, 52.4, 52.2, 52.3, 52.2, 52.1, 52.2, 52.1, 52.0, 52.1, 52.0, 51.9, 52.0, 51.9];
const iB = [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0];
export const DEMO_BODY_LOGS: BodyLog[] = [
  ...D.map((d, i) => log('pt-demo-1', d, {
    weight_kg: hW[i], bowel_count: hB[i], stool_form: hF[i], stool_color: hB[i] ? 'brown' : '', urine_day: [5, 6, 5, 6, 6, 5, 6][i % 7], urine_night: 0,
    urine_color: i % 4 === 0 ? 'yellow' : 'pale', water_ml: hWater[i],
  })),
  ...D.map((d, i) => log('pt-demo-3', d, {
    weight_kg: iW[i], bowel_count: iB[i], stool_form: iB[i] ? (i % 2 ? 1 : 2) : null, stool_color: iB[i] ? 'brown' : '', urine_day: [4, 5, 4, 4, 5, 4, 4][i % 7], urine_night: 2,
    urine_color: i % 3 === 0 ? 'dark' : 'yellow', water_ml: [600, 700, 650, 800, 600, 700, 750][i % 7], memo: i === 6 ? '夜にトイレで2回起きる' : '', staff: '奥様が記録',
  })),
];

export const DEMO_SKIN_CHECKS: SkinCheck[] = [
  { ...base, id: 'sk-demo-1a', patient_id: 'pt-demo-1', date: '2026-11-15', staff: '保坂', notes: '冬になり乾燥が気になる。髪のパサつきも。',
    scores: { dry: 3, rough: 2, sag: 2, wrinkle: 1, dull: 2, spot: 1, acne: 0, mouth: 1, hair: 2, nail: 1 },
    device: { moisture: 34, oil: 11, elasticity: null, site: '頬', name: '（院内の肌測定器）' } },
  { ...base, id: 'sk-demo-1b', patient_id: 'pt-demo-1', date: '2026-12-05', staff: '保坂', notes: '水分を意識して飲むようになった。',
    scores: { dry: 2, rough: 1, sag: 2, wrinkle: 1, dull: 1, spot: 1, acne: 0, mouth: 0, hair: 2, nail: 1 },
    device: { moisture: 39, oil: 12, elasticity: null, site: '頬', name: '（院内の肌測定器）' } },
];

// 周期の記録（架空）：高橋 美咲さん。2026-09-02から4周期目の途中まで
function cycleDemo(): CycleLog[] {
  const pid = 'pt-demo-4';
  const starts = ['2026-09-02', '2026-10-02', '2026-10-31', '2026-12-01'];
  const lens = [30, 29, 31, 0];
  const out: CycleLog[] = [];
  const add = (d: string, n: number) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const noise = (i: number) => Math.round(Math.sin(i * 12.9898) * 43758.5453 % 1 * 100) / 100;
  let k = 0;
  starts.forEach((st, ci) => {
    const len = lens[ci] || 6; // 最後の周期は 12/06 の前日まで
    const ovuDay = lens[ci] ? lens[ci] - 14 : 99;
    for (let day = 1; day <= len; day++) {
      const date = add(st, day - 1);
      if (date > '2026-12-05') break;
      k++;
      const skip = (k % 9 === 4) || (ci === 1 && day > 25 && day < 28);
      const high = day > ovuDay;
      const bbt = skip ? null : Math.round(((high ? 36.72 : 36.32) + noise(k) * 0.09) * 100) / 100;
      const flow = day === 1 ? 'medium' : day === 2 ? 'heavy' : day === 3 ? 'medium' : day <= 5 ? 'light' : '';
      out.push({
        ...base, id: `${pid}_${date}`, patient_id: pid, date, source: 'patient',
        flow: flow as CycleLog['flow'], pain: day === 1 ? 2 : day === 2 ? 1 : null, bbt,
        symptoms: day <= 2 ? ['下腹部痛', '腰痛', '冷え'] : day >= len - 3 && lens[ci] ? ['胸の張り', 'イライラ'] : [],
        mucus: Math.abs(day - ovuDay) <= 1 ? 'eggwhite' : day > 6 && day < ovuDay - 1 ? 'creamy' : '',
        lh: ci === 2 && day === ovuDay - 1 ? 'pos' : ci === 2 && day === ovuDay - 3 ? 'neg' : '',
        mood: day >= len - 2 && lens[ci] ? 'イライラ' : '', sleep_h: [6, 6, 7, 5, 6, 7, 6][k % 7], cold: day <= 3 ? 2 : 1, stress: k % 5 === 0 ? 2 : 1,
        supplement: k % 6 === 0 ? 'no' : 'yes', pregnancy_test: lens[ci] && day === len ? 'neg' : '', memo: ci === 2 && day === 1 ? '生理痛で鎮痛薬を1回' : '',
      });
    }
  });
  return out;
}
export const DEMO_CYCLE_LOGS: CycleLog[] = cycleDemo();
export const DEMO_CYCLE_PROFILES: CycleProfile[] = [
  { ...base, id: 'pt-demo-4', patient_id: 'pt-demo-4', goal: 'conceive', cycle_len_hint: 30, trying_since: '2026-03',
    checks: { folate: true, meals3: true, protein: false, iron: false, smoke: true, alcohol: true, sleep: false, warm: false, rubella: true },
    partner: { smoke: false, alcohol: true, sleep: true, food: false } },
];

// 舌チェック（架空）：写真なし。見立て・注意の出方の見本
const tongueBase = { photo: null, photo_under: null, photo_consent: false, light: '', samples: [], patterns_override: null, comment: '', notes: '' };
export const DEMO_TONGUE_CHECKS: TongueCheck[] = [
  { ...base, ...tongueBase, id: 'tc-demo-1a', patient_id: 'pt-demo-1', date: '2026-11-20', staff: '保坂',
    findings: ['c_pale', 'teeth', 'swollen', 'coat_wet'], zones: { side: ['teeth'], root: ['wet', 'thick'] },
    symptoms: ['s_cold_limbs', 's_edema_legs', 's_nocturia', 's_fatigue', 's_lowback', 'g_f_daily', 'g_b5', 'g_c_brown', 'g_gas_normal', 'g_bloat_evening'], safety: [],
    comment: '冷えとむくみの流れを、ふくらはぎから変えていきましょう。', notes: '夜間に2回トイレ。夕方の脚のむくみを自覚。' },
  { ...base, ...tongueBase, id: 'tc-demo-3a', patient_id: 'pt-demo-3', date: '2026-12-01', staff: '保坂',
    findings: ['c_purple', 'teeth', 'vein_dilated', 'coat_normal'], symptoms: ['s_cold_limbs', 's_edema_legs', 's_nocturia', 's_sitting'], safety: ['h_htn', 'm_bp'],
    notes: '降圧薬あり。サプリの提案はしない。' },
];
