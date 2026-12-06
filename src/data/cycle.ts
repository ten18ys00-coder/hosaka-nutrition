// 生理周期・妊活サポートの選択肢・目安・出典。
// 診断はしない。受診の目安と、生活・食事で見直せることの提案にとどめる。
import type { Flow, Mucus } from '../types';
import type { Tone } from '../lib/calc';

export const FLOWS: { key: Flow; label: string; short: string; color: string }[] = [
  { key: 'spotting', label: '少しだけ（おりものに混じる程度）', short: '少しだけ', color: '#e9b8b8' },
  { key: 'light', label: '少ない', short: '少ない', color: '#dc8a8a' },
  { key: 'medium', label: 'ふつう', short: 'ふつう', color: '#c45757' },
  { key: 'heavy', label: '多い（昼もナプキンを頻繁に替える）', short: '多い', color: '#9e2f35' },
];
export const PERIOD_FLOWS: Flow[] = ['light', 'medium', 'heavy'];

export const PAIN_LEVELS = ['なし', '軽い', 'つらい（薬を飲んだ）', '薬が効かない・寝込む'];

export const SYMPTOMS = ['下腹部痛', '腰痛', '頭痛', '胸の張り', 'むくみ', '肌荒れ', 'イライラ', '落ち込み', '眠気', 'だるさ', '冷え', '便秘', '下痢', '食欲が増す'];

export const MUCUS: { key: Mucus; label: string; note: string }[] = [
  { key: 'none', label: 'ほとんどない', note: '' },
  { key: 'sticky', label: '少なくて粘る', note: '' },
  { key: 'creamy', label: 'クリーム状', note: '' },
  { key: 'eggwhite', label: '透明でよく伸びる', note: '排卵が近いサインの一つ' },
];

export const MOODS = ['よい', 'ふつう', 'イライラ', '落ち込み', '不安'];
export const LEVEL4 = ['なし', '少し', 'ある', '強い'];

// ---- 目安（出典） ----
export const CYCLE_NORMAL = { min: 24, max: 38, irregularDiff: 7, amenorrheaDays: 90, periodMin: 3, periodMax: 7 };
export const CYCLE_SOURCE = '月経周期の正常範囲24〜38日、23日以下＝頻発月経、39日以上90日未満＝希発月経、90日以上＝続発性無月経、最長と最短の差7日以上＝不整周期（産婦人科診療ガイドライン婦人科外来編2026による改訂。従来は25〜38日）。月経の持続日数は3〜7日が正常範囲（日本産科婦人科学会）';
export const BBT_SOURCE = '基礎体温は低温期と高温期の2相に分かれるのが一般的で、差は0.3〜0.5℃程度。高温期が10日未満は黄体機能不全の判定基準の一つ（ただし診断的意義には議論がある）。高温期が2週間以上続き生理が来ない場合は妊娠の可能性';
export const FERTILITY_SOURCE = '不妊症：妊娠を希望し避妊せずに通常の性交を継続的に行っているにもかかわらず、一定期間（一般に1年）妊娠しない状態。妊娠のために医学的介入が必要な場合は期間を問わない（日本産科婦人科学会、2015年改定）。米国生殖医学会は35歳以上では6か月を目安としている';
export const FOLATE_SOURCE = '妊娠を計画している女性は、妊娠1か月以上前から妊娠3か月まで、食事に加えて栄養補助食品から葉酸（モノグルタミン酸型）400µg/日をとることで、神経管閉鎖障害のリスク低減が期待できる。1日1,000µgを超えない（厚生労働省、2000年の通知／妊娠前からはじめる妊産婦のための食生活指針、2021年）';
export const PREDICT_NOTE = '排卵日・妊娠しやすい時期・次の生理の予測は、過去の周期と基礎体温から計算した「目安」です。体調やストレスで簡単にずれます。避妊の方法としては使えません。';
export const NOT_TREATMENT = 'この記録は、からだの状態を知り、生活と食事を整えるためのものです。病気の診断や不妊治療ではありません。';

// ---- 妊活チェック（本人） ----
export interface CheckItem { key: string; label: string; note?: string; group: '栄養' | '生活' | '準備' }
export const PRECONCEPTION_CHECKS: CheckItem[] = [
  { key: 'folate', group: '栄養', label: '葉酸サプリ（400µg）を毎日飲んでいる', note: '食事の葉酸に加えて。1日1,000µgを超えないように' },
  { key: 'meals3', group: '栄養', label: '主食・主菜・副菜をそろえて1日3食', note: '' },
  { key: 'protein', group: '栄養', label: '肉・魚・卵・大豆製品を毎食とっている', note: '' },
  { key: 'iron', group: '栄養', label: '鉄をとる工夫をしている（赤身・青菜・大豆など）', note: '' },
  { key: 'vitA', group: '栄養', label: 'ビタミンA（レバー・サプリ）をとりすぎていない', note: '妊娠初期のとりすぎに注意' },
  { key: 'weight', group: '栄養', label: '極端な食事制限をしていない（やせすぎ・太りすぎに注意）', note: '' },
  { key: 'smoke', group: '生活', label: 'たばこを吸わない（受動喫煙も避ける）', note: '' },
  { key: 'alcohol', group: '生活', label: 'お酒を控えている（妊娠がわかったら飲まない）', note: '' },
  { key: 'caffeine', group: '生活', label: 'コーヒー・エナジードリンクは控えめ', note: '' },
  { key: 'sleep', group: '生活', label: '睡眠を6〜7時間以上とれている', note: '' },
  { key: 'warm', group: '生活', label: '冷え対策（湯船・薄着をしない・冷たい飲み物を控える）', note: '' },
  { key: 'move', group: '生活', label: '適度に体を動かしている', note: '' },
  { key: 'rubella', group: '準備', label: '風しんの抗体（予防接種歴）を確認した', note: '自治体の無料検査がある場合も' },
  { key: 'checkup', group: '準備', label: '婦人科の検診（子宮頸がん検診など）を受けている', note: '' },
];

export const PARTNER_CHECKS: CheckItem[] = [
  { key: 'smoke', group: '生活', label: 'たばこを吸わない', note: '' },
  { key: 'alcohol', group: '生活', label: 'お酒は控えめ', note: '' },
  { key: 'weight', group: '生活', label: '体重が適正（太りすぎ・やせすぎでない）', note: '' },
  { key: 'sleep', group: '生活', label: '睡眠をしっかりとれている', note: '' },
  { key: 'heat', group: '生活', label: '長風呂・サウナ・膝の上のパソコンなど、高温を避けている', note: '' },
  { key: 'food', group: '栄養', label: '野菜・果物・魚・肉をバランスよく食べている', note: '' },
  { key: 'move', group: '生活', label: '適度に運動している', note: '' },
  { key: 'rubella', group: '準備', label: '風しんの抗体（予防接種歴）を確認した', note: '' },
  { key: 'test', group: '準備', label: '必要なら一緒に検査を受けるつもりでいる', note: '不妊の原因は男性側にあることも少なくありません' },
];

export const PRECONCEPTION_FOOD_TIPS = [
  '葉酸：ブロッコリー・ほうれん草・枝豆・納豆・いちご（食事）＋サプリ400µg',
  '鉄：赤身の肉・かつお・あさり・小松菜・納豆。ビタミンC（果物・野菜）と一緒に',
  'たんぱく質：毎食、手のひら1枚分の肉・魚・卵・大豆製品',
  'カルシウム・ビタミンD：牛乳・ヨーグルト・小魚、鮭・さば、きのこ',
  '体を冷やさない：温かい汁物、根菜、しょうが',
];

export interface CycleMessage { tone: Tone; title: string; text: string }
