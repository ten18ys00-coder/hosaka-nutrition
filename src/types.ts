// ドメイン型定義
// フィールド名は将来 Supabase(PostgreSQL) のカラム名にそのまま使えるよう snake_case で統一しています。

export type Sex = 'male' | 'female';
export type ActivityLevel = 'low' | 'moderate' | 'high'; // 低い / ふつう / 高い
export type Menstruation = 'yes' | 'no' | 'unknown';

export type PurposeKey =
  | 'athlete'
  | 'muscle'
  | 'frailty'
  | 'bone'
  | 'beauty'
  | 'weight'
  | 'sleep'
  | 'recovery';

export type NutrientKey =
  | 'energy'
  | 'protein'
  | 'fat'
  | 'carb'
  | 'fiber'
  | 'vitA'
  | 'vitD'
  | 'vitE'
  | 'vitK'
  | 'vitB1'
  | 'vitB2'
  | 'niacin'
  | 'vitB6'
  | 'vitB12'
  | 'folate'
  | 'pantothenic'
  | 'biotin'
  | 'vitC'
  | 'na'
  | 'salt'
  | 'k'
  | 'ca'
  | 'mg'
  | 'p'
  | 'fe'
  | 'zn';

/** 栄養素量。null / undefined は「未確認（未収載）」で、0 とは区別する */
export type NutrientValues = Partial<Record<NutrientKey, number | null>>;

export interface BaseEntity {
  id: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
  is_demo?: boolean;
}

export interface StudentInfo {
  sport: string;
  practice_frequency: string;
  practice_hours: number | null;
  injury: string;
  growth: string;
  snacking: string;
}

export interface Patient extends BaseEntity {
  patient_no: string;
  name: string;
  name_kana: string;
  birth_date: string; // YYYY-MM-DD
  sex: Sex;
  height_cm: number | null;
  weight_kg: number | null;
  body_fat_pct: number | null;
  skeletal_muscle_kg: number | null;
  occupation: string;
  activity_level: ActivityLevel;
  exercise_habit: string;
  sleep_hours: number | null;
  medical_history: string;
  medications: string;
  allergies: string;
  visit_status: '通院中' | '経過観察' | '休止' | '終了';
  purposes: PurposeKey[];
  purpose_note: string;
  staff_memo: string;
  menstruation: Menstruation;
  is_student: boolean;
  student: StudentInfo;
  guidance_active: boolean; // 栄養指導中
  // 体重管理（任意）
  weight_goal?: 'lose' | 'maintain' | 'gain' | 'none';
  target_weight_kg?: number | null;
  target_date?: string | null;
}

export type AnswerValue = string | string[];

export interface QuestionnaireRecord extends BaseEntity {
  patient_id: string;
  date: string;
  answers: Record<string, AnswerValue>;
  notes: Record<string, string>; // 設問ごとの自由記述
  free_text: string;
  staff: string;
}

export interface NutrientAdjustment {
  value: number | null;
  note: string;
}

export interface NutritionPlan extends BaseEntity {
  patient_id: string;
  date: string;
  staff: string;
  bmr_method: 'dri' | 'nihn';
  energy_source: 'individual' | 'reference' | 'manual';
  energy_manual: number | null;
  activity_level: ActivityLevel;
  pfc: { p: number; f: number; c: number }; // % エネルギー
  protein_per_kg: number | null; // 院内目標 g/kg（任意）
  adjustments: Partial<Record<NutrientKey, NutrientAdjustment>>; // 院内独自目標
  memo: string;
  // 保存時点の計算結果スナップショット（指導書・経過管理で参照）
  snapshot?: {
    age: number;
    weight_kg: number | null;
    height_cm: number | null;
    bmr: number | null;
    energy: number | null;
    targets: Partial<Record<NutrientKey, number | null>>;
  };
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'pre_ex' | 'post_ex';

export interface MealItem {
  id: string;
  meal: MealType;
  food_id: string;
  amount: number;
  unit: string;
  grams: number;
  memo: string;
}

export interface MealDay extends BaseEntity {
  patient_id: string;
  date: string;
  items: MealItem[];
  note: string;
}

export interface FoodUnit {
  unit: string;
  grams: number;
  basis: string; // 換算根拠
}

export interface Food extends BaseEntity {
  name: string;
  kana: string;
  category: string;
  state: string; // 生・ゆで・焼き など
  source: 'mext8' | 'manual' | 'product';
  verified: boolean; // 公式値と照合済みか
  per100: NutrientValues; // 可食部100gあたり
  units: FoodUnit[];
  serving: { label: string; grams: number };
  note: string;
  product_id?: string;
}

export interface MaterialDoc extends BaseEntity {
  category: string;
  title: string;
  audience: '患者向け' | 'スタッフ向け';
  summary: string;
  body: string; // 簡易マークアップ
  tags: string[];
  month?: number | null;
}

export interface Distribution extends BaseEntity {
  kind: 'material' | 'guidance' | 'product';
  ref_id: string;
  patient_id: string;
  date: string;
  staff: string;
  note: string;
}

export interface GuidanceDoc extends BaseEntity {
  patient_id: string;
  date: string;
  staff: string;
  purposes: PurposeKey[];
  plan_id: string | null;
  targets_text: string;
  current_tendency: string;
  priorities: string;
  foods: { food_id: string; grams: number; note: string }[];
  menu: string;
  next_goals: string;
  closing: string;
  status: 'draft' | 'confirmed';
}

export interface ProgressRecord extends BaseEntity {
  patient_id: string;
  date: string;
  weight_kg: number | null;
  body_fat_pct: number | null;
  skeletal_muscle_kg: number | null;
  sleep_hours: number | null;
  body_water_pct?: number | null; // 体水分率（体組成計）
  fatigue: number | null; // 1(少ない)〜5(強い)
  meal_summary: string;
  intake_summary: string;
  habit_improvement: string;
  guidance_content: string;
  next_goal: string;
  next_check: string;
  staff: string;
}

export type StoolColor = 'brown' | 'yellow' | 'green' | 'black' | 'red' | 'white';
export type UrineColor = 'clear' | 'pale' | 'yellow' | 'dark' | 'brown_red';

/** 毎日の体調記録（1患者1日1件。体重・排便・排尿・水分） */
export interface BodyLog extends BaseEntity {
  patient_id: string;
  date: string;
  weight_kg: number | null;
  body_fat_pct: number | null;
  bowel_count: number | null; // 排便回数（回/日）
  stool_form: number | null; // ブリストル便形状スケール 1〜7
  stool_color: StoolColor | '';
  urine_day: number | null; // 起きている間の排尿回数
  urine_night: number | null; // 就寝中に排尿で起きた回数
  urine_color: UrineColor | '';
  water_ml: number | null; // 飲み物でとった水分（mL）
  memo: string;
  staff: string;
}

/** 肌分析（チェック＋測定値） */
export interface SkinCheck extends BaseEntity {
  patient_id: string;
  date: string;
  scores: Record<string, number>; // 項目ごと 0（気にならない）〜3（とても気になる）
  device: { moisture: number | null; oil: number | null; elasticity: number | null; site: string; name: string };
  notes: string;
  staff: string;
}

// ---- 女性の健康（生理周期・妊活サポート） ----
export type Flow = 'spotting' | 'light' | 'medium' | 'heavy';
export type Mucus = 'none' | 'sticky' | 'creamy' | 'eggwhite';

/** 1日分の周期記録（患者さん本人のスマホ、または院で入力） */
export interface CycleLog extends BaseEntity {
  patient_id: string;
  date: string;
  flow?: Flow | '';
  pain?: number | null; // 生理痛 0なし〜3薬が効かない
  bbt?: number | null; // 基礎体温（℃）
  symptoms?: string[];
  mucus?: Mucus | '';
  lh?: 'neg' | 'pos' | '';
  mood?: string;
  sleep_h?: number | null;
  cold?: number | null; // 冷え 0〜3
  stress?: number | null; // ストレス 0〜3
  supplement?: 'yes' | 'no' | ''; // 葉酸サプリ
  pregnancy_test?: 'neg' | 'pos' | '';
  memo?: string;
  source?: 'patient' | 'staff';
}

export interface PartnerChecks { [key: string]: boolean }

/** 周期の設定・妊活チェック（患者さん本人も編集できる） */
export interface CycleProfile extends BaseEntity {
  patient_id: string;
  goal?: 'track' | 'conceive';
  cycle_len_hint?: number | null;
  period_len_hint?: number | null;
  trying_since?: string | null; // 妊活を始めた月（YYYY-MM）
  checks?: Record<string, boolean>;
  partner?: PartnerChecks;
}

/** 患者さん用の記録リンク（idはトークンのSHA-256。トークン自体は保存しない） */
export interface PatientLink extends BaseEntity {
  patient_id: string;
  label: string;
  kind: 'cycle';
  revoked: boolean;
  hint: string; // トークンの末尾4文字（見分け用）
  birth_date?: string; // 年齢の目安の計算用（妊活の受診目安）
}

// ---- 舌チェック（東洋医学の見立て → 生理学の説明 → 養生） ----
/** 写真の上でタップした色の見本。x・yは写真の幅・高さに対する割合（0〜1）、rgbは補正前の値 */
export interface TongueSample {
  kind: 'white' | 'body' | 'coat';
  x: number;
  y: number;
  rgb: [number, number, number];
}

export interface TongueCheck extends BaseEntity {
  patient_id: string;
  date: string;
  staff: string;
  photo: string | null; // 'sb:<保存先>'（Supabase の非公開保存場所）または data URL
  photo_under: string | null; // 舌の裏
  photo_consent: boolean; // 写真の撮影・保存に本人の同意あり
  light: string; // 撮影の条件（場所・ライト・時間帯）
  samples: TongueSample[];
  findings: string[]; // 舌の所見
  zones?: Record<string, string[]>; // 部位ごとの様子（tip・side・center・root → 赤い・苔が厚い など）
  symptoms: string[]; // 体の様子（お通じ・おならは g_ で始まる）
  safety: string[]; // 持病・飲んでいる薬・妊娠など
  patterns_override: string[] | null; // 患者さんに出す見立て（null は自動で上位）
  comment: string; // 院長からのひとこと（患者さん用シートに載る）
  notes: string; // スタッフ用メモ
}

/** 見立て（東洋医学の証）ごとの中身。院長が書き換えられる */
export interface TonguePatternDef {
  id: string;
  name: string; // 患者さん向けの呼び名
  tcm_name: string; // 東洋医学での呼び名
  summary: string; // ひとことで
  tcm: string; // 東洋医学での見方
  physio: string[]; // 生理学での説明
  foods: string[];
  lifestyle: string[];
  moxa: string[]; // セルフお灸のツボ
  press: string[]; // ツボ押し
  moxa_note?: string;
  supplements: { name: string; why: string; caution: string }[];
  nutrients: NutrientKey[];
  triggers: Record<string, number>; // 所見・体の様子のid → 関係の強さ 1〜3
  tcm_links?: { label: string; text: string }[]; // 東洋医学の関連（臓腑・気血水・寒熱虚実・五行・経絡・治し方の方針）
  organs?: string[]; // 関係する五臓（肝・心・脾・肺・腎）
  custom?: boolean;
}

export interface TongueContent extends BaseEntity {
  patterns: Record<string, TonguePatternDef>; // 書き換えた見立て・追加した見立て
  hidden: string[]; // 使わない見立て
  finding_notes?: Record<string, { physio: string[]; tcm: string[] }>; // 学習で足した、所見ごとの説明
  learned_notes?: string[]; // 学習で足した、全体の気づき
}

/** 学習：ネットから集めた研究・解説を、院長が採用するまでの提案 */
export interface TongueLearn extends BaseEntity {
  status: 'new' | 'adopted' | 'skipped';
  found_at: string; // 集めた日
  title: string;
  summary: string; // 自分の言葉でまとめたもの
  kind: string; // 研究の種類（ランダム化比較試験・観察研究・系統的レビュー・解説 など）
  evidence: string; // 人数・研究数など
  sources: { title: string; url: string; year?: string }[];
  target: { type: 'finding' | 'pattern' | 'general'; id?: string };
  proposal: { field: 'physio' | 'tcm' | 'foods' | 'lifestyle' | 'tcm_links' | 'note'; pattern_id?: string; finding_id?: string; label?: string; text: string };
  caution?: string;
  decided_at?: string;
  decided_by?: string;
  applied_text?: string; // 採用したときの文（書き換えた場合はその文）
}

// ---- 研究ノート（論文の自動収集） ----
export interface Paper extends BaseEntity {
  source: 'PubMed' | 'J-STAGE';
  pmid?: string | null;
  pmcid?: string | null;
  doi?: string | null;
  title: string;
  title_en?: string | null;
  journal: string;
  pub_date: string;
  year?: number | null;
  authors?: string;
  abstract?: string;
  pub_types?: string[];
  study_type: string;
  rank?: number;
  open_access?: boolean;
  url: string;
  topics: string[];
  status: 'new' | 'titled' | 'summarized';
  title_ja?: string;
  summary_ja?: string[];
  clinical_ja?: string;
  caution_ja?: string;
  featured?: boolean;
  summarized_at?: string;
  // 院内での扱い
  read?: boolean;
  starred?: boolean;
  hidden?: boolean;
  note?: string;
}

export interface PaperTopic extends BaseEntity {
  label: string;
  query: string;
  /** J-STAGE（日本の論文）用の日本語の検索語。1つが「語 語」（スペースはAND） */
  ja?: string[];
  enabled?: boolean;
  evidence?: 'high' | 'all';
  nutrients?: NutrientKey[];
  purposes?: PurposeKey[];
}

export interface PaperMeta extends BaseEntity {
  source?: 'pubmed' | 'jstage';
  last_run?: string;
  by?: string;
  added?: number;
  topics?: { topic: string; found: number; added: number; error?: string }[];
}

export interface Product extends BaseEntity {
  name: string;
  maker: string;
  ingredients: string;
  serving_label: string;
  serving_grams: number | null;
  nutrients: NutrientValues; // 1回摂取目安量あたり
  allergens: string;
  intake_guide: string;
  price: number | null;
  cautions: string;
  description: string;
  active: boolean;
}

export interface ClinicSettings extends BaseEntity {
  clinic_name: string;
  clinic_address: string;
  staff_list: string[];
  show_demo: boolean;
}

export interface AuditDay {
  id: string; // YYYY-MM-DD
  entries: { at: string; staff: string; action: string; target: string }[];
}

export type Tombstone = { id: string; _deleted: true; updated_at: string };

export type CollectionName =
  | 'patients'
  | 'questionnaires'
  | 'plans'
  | 'meal_days'
  | 'foods'
  | 'materials'
  | 'distributions'
  | 'guidance_docs'
  | 'progress'
  | 'products'
  | 'settings'
  | 'audit_logs'
  | 'body_logs'
  | 'skin_checks'
  | 'patient_links'
  | 'cycle_logs'
  | 'cycle_profiles'
  | 'tongue_checks'
  | 'tongue_content'
  | 'tongue_learn'
  | 'papers'
  | 'paper_topics'
  | 'paper_meta';

export interface CollectionMap {
  patients: Patient;
  questionnaires: QuestionnaireRecord;
  plans: NutritionPlan;
  meal_days: MealDay;
  foods: Food;
  materials: MaterialDoc;
  distributions: Distribution;
  guidance_docs: GuidanceDoc;
  progress: ProgressRecord;
  products: Product;
  settings: ClinicSettings;
  audit_logs: AuditDay;
  body_logs: BodyLog;
  skin_checks: SkinCheck;
  patient_links: PatientLink;
  cycle_logs: CycleLog;
  cycle_profiles: CycleProfile;
  tongue_checks: TongueCheck;
  tongue_content: TongueContent;
  tongue_learn: TongueLearn;
  papers: Paper;
  paper_topics: PaperTopic;
  paper_meta: PaperMeta;
}
