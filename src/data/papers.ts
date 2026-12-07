// 研究ノート：論文を集めるテーマと、研究デザインの表示
// テーマの検索式は Supabase の Edge Function（supabase/functions/nutri-papers）と同じ内容
import type { NutrientKey, PurposeKey } from '../types';
import type { Tone } from '../lib/calc';

export interface TopicDef {
  id: string;
  label: string;
  query: string; // Europe PMC（PubMed）の検索式（英語）
  nutrients: NutrientKey[];
  purposes: PurposeKey[];
  extra?: string[]; // アプリ内の関係する画面（'women' 'condition' 'skin' など）
}

export const DEFAULT_TOPICS: TopicDef[] = [
  { id: 'sports', label: 'スポーツ栄養', nutrients: ['protein', 'carb', 'energy'], purposes: ['athlete', 'muscle'], query: '"sports nutrition" OR ((athlete* OR "exercise performance") AND (protein OR carbohydrate* OR "energy availability" OR creatine OR hydration))' },
  { id: 'frailty', label: 'サルコペニア・フレイル', nutrients: ['protein', 'vitD'], purposes: ['frailty', 'muscle'], query: '(sarcopenia OR frailty OR "muscle mass") AND (protein OR nutrition OR "vitamin D" OR "leucine" OR diet)' },
  { id: 'bone', label: '骨の健康・骨粗しょう症', nutrients: ['ca', 'vitD', 'vitK', 'protein'], purposes: ['bone'], query: '(osteoporosis OR "bone mineral density" OR "bone health") AND (calcium OR "vitamin D" OR "vitamin K" OR protein OR nutrition OR diet)' },
  { id: 'recovery', label: 'けが・骨折の回復と栄養', nutrients: ['protein', 'vitC', 'vitD', 'zn'], purposes: ['recovery', 'bone'], query: '("fracture healing" OR fracture* OR "muscle injury" OR tendinopathy OR "wound healing" OR "sports injury" OR arthroplasty OR immobili*) AND (nutrition* OR dietary OR protein OR collagen OR "vitamin C" OR "vitamin D" OR creatine)' },
  { id: 'pain', label: '痛み・関節と食事', nutrients: ['vitD'], purposes: ['recovery'], query: '("low back pain" OR "chronic pain" OR osteoarthritis OR "neck pain" OR fibromyalgia) AND (diet* OR nutrition* OR "omega-3" OR "vitamin D" OR supplement* OR curcumin OR "body weight")' },
  { id: 'weight', label: '体重管理', nutrients: ['energy', 'protein', 'fiber'], purposes: ['weight'], extra: ['condition'], query: '("weight loss" OR obesity OR overweight OR "weight management") AND (diet* OR "meal timing" OR protein OR "energy restriction" OR "time-restricted eating")' },
  { id: 'sleep', label: '睡眠と食事', nutrients: ['mg'], purposes: ['sleep'], query: '(sleep OR insomnia) AND (diet* OR nutrition* OR caffeine OR "meal timing" OR magnesium OR "pre-sleep" OR supplement*)' },
  { id: 'skin', label: '肌と栄養', nutrients: ['vitC', 'vitA', 'protein'], purposes: ['beauty'], extra: ['skin'], query: '("skin aging" OR "skin hydration" OR "skin health" OR wrinkle* OR acne OR "skin elasticity") AND (nutrition* OR diet* OR supplement* OR collagen OR "vitamin C" OR probiotic*)' },
  { id: 'gut', label: '腸・便通', nutrients: ['fiber'], purposes: [], extra: ['condition'], query: '(constipation OR "bowel habit*" OR "stool frequency" OR "gut microbiota") AND ("dietary fiber" OR "dietary fibre" OR probiotic* OR prebiotic* OR "fermented food*" OR yogurt OR "water intake")' },
  { id: 'hydration', label: '水分補給', nutrients: ['na', 'k'], purposes: ['athlete'], extra: ['condition'], query: '(hydration OR "water intake" OR dehydration OR "fluid intake") AND (athlete* OR "older adults" OR elderly OR cognition OR "kidney stone*" OR exercise)' },
  { id: 'women', label: '女性の健康・妊活', nutrients: ['folate', 'fe', 'vitD'], purposes: [], extra: ['women'], query: '(fertility OR infertil* OR preconception OR "menstrual cycle" OR premenstrual OR dysmenorrhea OR "polycystic ovary") AND (nutrition* OR diet* OR "folic acid" OR folate OR iron OR "vitamin D" OR supplement* OR inositol)' },
  { id: 'iron', label: '鉄・貧血', nutrients: ['fe', 'vitB12', 'folate'], purposes: ['athlete'], extra: ['women'], query: '("iron deficiency" OR anemia OR anaemia OR ferritin) AND (women OR athlete* OR adolescent* OR diet* OR "iron supplement*" OR "dietary iron")' },
];

export const STUDY_TYPES: Record<string, { label: string; short: string; tone: Tone; note: string }> = {
  meta: { label: 'メタ分析', short: 'メタ分析', tone: 'good', note: '複数の研究の結果を統計的にまとめたもの。信頼度は高めだが、元の研究の質に左右される' },
  sr: { label: '系統的レビュー', short: '系統的レビュー', tone: 'good', note: '決まった方法で研究を集めて評価したまとめ' },
  rct: { label: 'ランダム化比較試験（RCT）', short: 'RCT', tone: 'good', note: '介入の効果を調べる研究の中で信頼度が高い。対象者・期間・量を確認する' },
  trial: { label: '臨床試験', short: '臨床試験', tone: 'info', note: '介入の効果を調べた研究。ランダム化や対照群の有無で信頼度が変わる' },
  cohort: { label: 'コホート研究（観察研究）', short: 'コホート', tone: 'info', note: '関連は分かるが、原因と結果とは言い切れない' },
  cross: { label: '横断研究', short: '横断研究', tone: 'muted', note: 'ある時点の関連を見たもの。因果関係は分からない' },
  review: { label: '総説（レビュー）', short: '総説', tone: 'muted', note: '専門家による解説。考え方の整理に役立つが、新しい証拠ではない' },
  case: { label: '症例報告', short: '症例報告', tone: 'muted', note: '個別の例。一般化はできない' },
  other: { label: 'その他', short: 'その他', tone: 'muted', note: '' },
};

export const RESEARCH_NOTE = '論文は1本で結論を出さず、研究の種類・対象者・量を確かめて参考にします。アプリの栄養計算の基準（日本人の食事摂取基準）は、論文によって自動では変わりません。患者さんへの説明に使うときは、院長が内容を確認してからにしてください。';
export const SOURCE_NOTE = '論文の情報は Europe PMC（PubMed）から毎日自動で集めています。要旨の著作権は各出版社・著者にあります。院内での勉強・参考用として表示しています。';
