// 肌分析（問診形式のチェック＋任意の測定値）
// 肌の状態は栄養以外（紫外線・睡眠・スキンケア・ホルモン・皮膚の病気など）の影響も大きいため、
// 結果は「食事で見直せること」の提案にとどめ、診断はしない。
import type { NutrientKey } from '../types';

export interface SkinItem {
  key: string;
  label: string;
  area: '潤い' | 'ハリ' | '明るさ' | 'トラブル' | '髪・爪';
  nutrients: NutrientKey[];
  tips: string[];
}

export const SKIN_ITEMS: SkinItem[] = [
  { key: 'dry', label: '乾燥・かさつき', area: '潤い', nutrients: ['vitA', 'vitE', 'fat'], tips: ['水分をこまめにとる（飲み水で1日約1.2Lが目安）', '脂質を減らしすぎない（青魚・ナッツ・植物油を適量）', '緑黄色野菜を油と一緒に'] },
  { key: 'rough', label: 'ごわつき・キメの乱れ', area: '潤い', nutrients: ['vitA', 'vitB2', 'protein'], tips: ['たんぱく質を毎食', '卵・乳製品・納豆でビタミンB2を'] },
  { key: 'sag', label: 'ハリ・弾力の低下', area: 'ハリ', nutrients: ['protein', 'vitC'], tips: ['肉・魚・卵・大豆製品を毎食', '果物・野菜でビタミンCを（コラーゲンづくりに必要）'] },
  { key: 'wrinkle', label: '小じわが気になる', area: 'ハリ', nutrients: ['protein', 'vitC', 'vitE'], tips: ['紫外線対策（栄養より影響が大きい）', 'ビタミンC・Eを多く含む野菜・果物・ナッツ'] },
  { key: 'dull', label: 'くすみ・顔色の悪さ', area: '明るさ', nutrients: ['fe', 'vitB12', 'folate'], tips: ['赤身の肉・魚・あさり・青菜で鉄を', '睡眠時間の確保'] },
  { key: 'spot', label: 'シミ・日焼けあと', area: '明るさ', nutrients: ['vitC', 'vitE'], tips: ['日焼け止め・帽子などの紫外線対策', 'ビタミンCの多い果物・野菜を毎日'] },
  { key: 'acne', label: '肌荒れ・ニキビ', area: 'トラブル', nutrients: ['vitB2', 'vitB6', 'zn'], tips: ['菓子・甘い飲み物・揚げ物のとりすぎを見直す', '睡眠と便通を整える'] },
  { key: 'mouth', label: '口内炎・口角炎', area: 'トラブル', nutrients: ['vitB2', 'vitB6', 'fe'], tips: ['卵・乳製品・納豆・魚でビタミンB群を', '続く場合は医療機関・歯科へ'] },
  { key: 'hair', label: '髪のパサつき・抜け毛', area: '髪・爪', nutrients: ['protein', 'zn', 'fe'], tips: ['極端な食事制限をしない', 'たんぱく質・亜鉛・鉄を食事から'] },
  { key: 'nail', label: '爪が割れやすい・変形', area: '髪・爪', nutrients: ['protein', 'fe', 'zn'], tips: ['たんぱく質と鉄を意識', '爪の形の変化（スプーン状など）が続く場合は医療機関へ'] },
];

export const SKIN_AREAS: SkinItem['area'][] = ['潤い', 'ハリ', '明るさ', 'トラブル', '髪・爪'];
export const SKIN_LEVELS = ['気にならない', '少し気になる', '気になる', 'とても気になる'];

export interface SkinResult {
  score: number; // 100点満点（高いほど悩みが少ない）
  areas: { area: SkinItem['area']; score: number }[];
  top: SkinItem[]; // 気になる上位
  nutrients: { key: NutrientKey; weight: number }[];
}

export function analyzeSkin(scores: Record<string, number>): SkinResult {
  const total = SKIN_ITEMS.reduce((s, it) => s + (scores[it.key] ?? 0), 0);
  const max = SKIN_ITEMS.length * 3;
  const areas = SKIN_AREAS.map((a) => {
    const its = SKIN_ITEMS.filter((i) => i.area === a);
    const v = its.reduce((s, i) => s + (scores[i.key] ?? 0), 0);
    return { area: a, score: Math.round((1 - v / (its.length * 3)) * 100) };
  });
  const top = SKIN_ITEMS.filter((i) => (scores[i.key] ?? 0) >= 2).sort((a, b) => (scores[b.key] ?? 0) - (scores[a.key] ?? 0));
  const w = new Map<NutrientKey, number>();
  for (const it of SKIN_ITEMS) {
    const v = scores[it.key] ?? 0;
    if (v >= 1) it.nutrients.forEach((n, i) => w.set(n, (w.get(n) ?? 0) + v * (i === 0 ? 1.5 : 1)));
  }
  const nutrients = [...w.entries()].map(([key, weight]) => ({ key, weight })).sort((a, b) => b.weight - a.weight);
  return { score: Math.round((1 - total / max) * 100), areas, top, nutrients };
}

export const SKIN_NOTE = '肌の状態は、栄養だけでなく紫外線・睡眠・ストレス・スキンケア・ホルモンの変化・皮膚の病気などの影響を大きく受けます。この結果は「食事で見直せること」の目安で、診断ではありません。かゆみ・赤み・湿疹などが続く場合は皮膚科への相談を勧めてください。';
export const SKIN_DEVICE_NOTE = '肌測定器の値は機種・測る場所・時間帯・室温や湿度で大きく変わります。同じ機器・同じ場所・同じ時間帯で測り、数値は前回との比較に使ってください。';
