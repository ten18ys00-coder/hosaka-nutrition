// 舌チェック：舌の見え方 → 東洋医学の見立て → 生理学（基礎医学）での説明 → 食事・セルフお灸・ツボ押し・生活
// ・「診断」はしない。体の傾向を知り、養生につなげるための目安。
// ・お灸は「ご自宅でのセルフお灸」の案内に限る（院内でお灸をするには、きゅう師の免許が必要）。
// ・中身（見立て）は院長が「中身の編集」から書き換えられる。ここにあるのは最初の案。
import type { NutrientKey, TonguePatternDef } from '../types';

// ───────── 舌の所見 ─────────
export type FindingGroup = '舌の色' | '舌の形' | '苔' | '舌の裏' | '動き・その他';

export interface TongueFinding {
  id: string;
  group: FindingGroup;
  label: string; // 専門の呼び名
  plain: string; // 患者さん向けの言い方
  tcm: string; // 東洋医学での見方
  physio: string; // 生理学での見方
  normal?: boolean;
  single?: 'body_color'; // 同じグループの中で1つだけ選ぶもの
}

export const FINDINGS: TongueFinding[] = [
  // 舌の色（本体の色は1つ選ぶ）
  { id: 'c_normal', group: '舌の色', single: 'body_color', normal: true, label: '淡紅舌', plain: 'うすいピンク（ふつう）', tcm: 'バランスのよい、健康な舌の色。', physio: '血液の量・酸素・血流のバランスがとれている状態の色。' },
  { id: 'c_pale', group: '舌の色', single: 'body_color', label: '淡白舌', plain: '白っぽい', tcm: '気血の不足、または体を温める力（陽気）の不足。', physio: '赤血球（ヘモグロビン）が少ない貧血や、冷えで舌への血流が減ると白っぽく見える。' },
  { id: 'c_red', group: '舌の色', single: 'body_color', label: '紅舌', plain: '赤い', tcm: '体に熱がこもる（実熱）、または潤い不足による熱（陰虚）。', physio: '炎症・発熱・飲酒・辛い物、交感神経の高ぶり、水分不足で血液が濃いと赤みが強くなる。' },
  { id: 'c_crimson', group: '舌の色', single: 'body_color', label: '絳舌', plain: '深い赤', tcm: '熱が深く、潤いの不足も強い。', physio: '強い脱水・発熱・炎症で見られることがある。続くときは体調全体の確認を。' },
  { id: 'c_purple', group: '舌の色', single: 'body_color', label: '紫舌', plain: '紫っぽい・暗い', tcm: '瘀血（血の巡りの滞り）、または強い冷え。', physio: '静脈の血がたまる（うっ血）、または血液の酸素が少ないと青紫っぽくなる。冷えで血管が縮んでも暗く見える。' },
  { id: 'tip_red', group: '舌の色', label: '舌尖紅', plain: '舌の先が赤い', tcm: '心の熱（ストレス・睡眠不足・気疲れ）。', physio: '睡眠不足や緊張で交感神経が高ぶると、舌先の細かい血管や乳頭の赤みが目立つ。' },
  { id: 'side_red', group: '舌の色', label: '舌辺紅', plain: '舌の縁が赤い', tcm: '肝の熱・気の滞り（ストレス）。', physio: '緊張・食いしばりで縁がこすれて刺激される、交感神経の高ぶりで充血する。' },
  { id: 'spots', group: '舌の色', label: '瘀点・瘀斑', plain: '紫や黒っぽい点・しみ', tcm: '瘀血（血の巡りの滞り）。', physio: '細い血管のうっ血。急にできた・広がる・痛む・治らないものは、歯科・口腔外科での確認を。' },
  // 舌の形
  { id: 'teeth', group: '舌の形', label: '歯痕舌', plain: '舌の縁に歯のあと', tcm: '脾虚・水滞（消化の力が弱く、水がたまってむくむ）。', physio: '舌がむくんで大きくなり、歯に押された跡が残る。全身の水のたまりやすさのほか、食いしばり・舌を歯に押し付けるくせ・睡眠時無呼吸・甲状腺の働きの低下でも見られる。' },
  { id: 'swollen', group: '舌の形', label: '胖大舌', plain: 'ぼってり大きい', tcm: '水湿がたまる、体を温める力（陽気）の不足。', physio: '舌の組織に水がたまった状態（むくみ）。たんぱく質不足や甲状腺の働きの低下でも舌が大きくなる。' },
  { id: 'thin', group: '舌の形', label: '痩薄舌', plain: '薄くて小さい', tcm: '気血・潤い（陰）の不足。', physio: 'たんぱく質・鉄などの栄養不足や脱水で、舌の厚みが減る。' },
  { id: 'cracks', group: '舌の形', label: '裂紋', plain: 'ひび割れ・溝', tcm: '陰虚・血虚（潤いと栄養の不足）。', physio: '乾燥や唾液の不足で目立つ。生まれつきの溝（溝状舌）のことも多いので、前回の写真と比べて変化を見る。' },
  { id: 'dots', group: '舌の形', label: '点刺', plain: '赤いぶつぶつ', tcm: '熱がこもる。', physio: '舌の表面の乳頭（つぶつぶ）が充血して目立つ。睡眠不足・刺激物・ストレスで出やすい。' },
  // 苔
  { id: 'coat_normal', group: '苔', normal: true, label: '薄白苔', plain: 'うすい白い苔（ふつう）', tcm: '胃腸の働きがふつうの状態。', physio: '舌の表面の細胞・唾液・細菌がつくる、ふつうのうすい膜。' },
  { id: 'coat_thick', group: '苔', label: '厚苔', plain: '苔が厚い', tcm: '湿・食滞（消化しきれないものがたまる）。', physio: '角化した細胞・細菌・食べかすが積もった状態。口呼吸・口の乾燥、よく噛まない・あまり話さない、胃腸の不調で厚くなる。' },
  { id: 'coat_yellow', group: '苔', label: '黄苔', plain: '苔が黄色い', tcm: '熱がある。', physio: '口の乾燥・細菌の増加・喫煙・コーヒーなどで黄色っぽくなる。発熱時にも出やすい。' },
  { id: 'coat_greasy', group: '苔', label: '膩苔', plain: '苔がべったり・ぬるぬる', tcm: '痰湿・湿熱（余分な水分や脂がたまる）。', physio: '甘い物・脂質・アルコールのとりすぎ、食べすぎ、口の中の細菌のバランスの乱れで出やすい。' },
  { id: 'coat_wet', group: '苔', label: '滑苔', plain: '水っぽく濡れている', tcm: '寒・水滞（冷えて水が巡らない）。', physio: '唾液や水分が多く、水分の代謝が落ちている（冷え）ときに見られる。' },
  { id: 'coat_dry', group: '苔', label: '燥苔', plain: '乾いている', tcm: '熱・潤い（陰）の不足。', physio: '水分不足・口呼吸・唾液の減少（ストレス・薬の副作用・加齢）で乾く。' },
  { id: 'coat_peeled', group: '苔', label: '剥苔（地図状舌）', plain: 'まだらにはげている', tcm: '胃の潤いの不足、気と陰の不足。', physio: '多くは心配のない「地図状舌」。疲れ・ストレス・栄養不足で目立つことがある。' },
  { id: 'coat_none', group: '苔', label: '無苔（鏡面舌）', plain: '苔がなく、つるつる', tcm: '潤い（陰）の不足が強い。', physio: '舌の乳頭が縮んだ状態（萎縮性舌炎）。鉄・ビタミンB12・葉酸の不足や、口の中のカビ（カンジダ）でも起きる。' },
  { id: 'coat_gray', group: '苔', label: '灰黒苔', plain: '灰色・黒っぽい', tcm: '強い冷え、または強い熱。', physio: '抗生物質を飲んだあと、喫煙、色の濃い飲食物、口の中の細菌（黒毛舌）で色がつくことがある。' },
  // 舌の裏
  { id: 'vein_dilated', group: '舌の裏', label: '舌下静脈の怒張', plain: '裏の静脈が太い・長い・くねる', tcm: '瘀血（血の巡りの滞り）。', physio: '舌の裏の静脈は、静脈の血が心臓へ戻る流れの影響を受けやすい。座りっぱなし・運動不足・むくみ・加齢で太く見える。' },
  { id: 'vein_dark', group: '舌の裏', label: '舌下静脈の暗紫色', plain: '裏の静脈が暗い紫', tcm: '瘀血、冷え。', physio: '静脈の血のたまり（うっ血）が強いと色が暗くなる。' },
  // 動き・その他
  { id: 'tremor', group: '動き・その他', label: '顫動舌', plain: '舌が震える', tcm: '気の不足、肝の風。', physio: '疲れ・緊張・カフェインのとりすぎ、甲状腺の働きが高まっているときにも震えやすい。' },
  { id: 'deviated', group: '動き・その他', label: '歪斜舌', plain: '舌が片方に曲がる', tcm: '肝の風（中風）。', physio: '舌を動かす神経の麻痺で、まっすぐ出せなくなる。急に起きた場合は脳卒中の可能性がある。' },
  { id: 'ulcer', group: '動き・その他', label: '潰瘍・しこり', plain: '治らない口内炎・しこり・白や赤の斑点', tcm: '熱・瘀血。', physio: '多くは口内炎だが、2週間以上治らないもの・しこり・白や赤の斑点は、歯科・口腔外科での確認が必要。' },
];
export const FINDING_MAP: Record<string, TongueFinding> = Object.fromEntries(FINDINGS.map((f) => [f.id, f]));
export const FINDING_GROUPS: FindingGroup[] = ['舌の色', '舌の形', '苔', '舌の裏', '動き・その他'];

// ───────── 体の様子（問診） ─────────
export interface TongueSymptom { id: string; group: string; label: string; female?: boolean; hidden?: boolean }
export const SYMPTOMS: TongueSymptom[] = [
  { id: 's_cold_limbs', group: '冷え・むくみ・尿', label: '手足が冷える' },
  { id: 's_cold_belly', group: '冷え・むくみ・尿', label: 'お腹・腰が冷える' },
  { id: 's_edema_legs', group: '冷え・むくみ・尿', label: '夕方に脚がむくむ' },
  { id: 's_edema_face', group: '冷え・むくみ・尿', label: '朝、顔やまぶたがむくむ' },
  { id: 's_nocturia', group: '冷え・むくみ・尿', label: '夜、トイレに起きる' },
  { id: 's_frequency', group: '冷え・むくみ・尿', label: '日中、トイレが近い' },
  { id: 's_lowback', group: '冷え・むくみ・尿', label: '腰がだるい・重い' },
  { id: 's_fatigue', group: '疲れ・胃腸', label: '疲れやすい・だるい' },
  { id: 's_sleepy_meal', group: '疲れ・胃腸', label: '食後に眠くなる' },
  { id: 's_appetite', group: '疲れ・胃腸', label: '食欲がない・胃もたれ' },
  { id: 's_loose', group: '疲れ・胃腸', label: '便がゆるい', hidden: true },
  { id: 's_constipation', group: '疲れ・胃腸', label: '便秘', hidden: true },
  { id: 's_heavy', group: '疲れ・胃腸', label: '体が重だるい' },
  { id: 's_dizzy', group: '血・巡り', label: '立ちくらみ・めまい' },
  { id: 's_pale_face', group: '血・巡り', label: '顔色が悪い・くすみ' },
  { id: 's_nails', group: '血・巡り', label: '爪が割れやすい・髪が抜ける' },
  { id: 's_stiff', group: '血・巡り', label: '肩こり・頭痛が続く' },
  { id: 's_sitting', group: '血・巡り', label: '座っている時間が長い' },
  { id: 's_period_heavy', group: '血・巡り', label: '生理の量が多い・長い', female: true },
  { id: 's_period_clots', group: '血・巡り', label: '生理痛が強い・経血に塊', female: true },
  { id: 's_hot', group: '熱・乾き', label: 'ほてり・のぼせ' },
  { id: 's_night_sweat', group: '熱・乾き', label: '寝汗' },
  { id: 's_dry_mouth', group: '熱・乾き', label: '口やのどが乾く' },
  { id: 's_bad_breath', group: '熱・乾き', label: '口臭・口がねばつく' },
  { id: 's_insomnia', group: 'こころ・睡眠', label: '寝つきが悪い・眠りが浅い' },
  { id: 's_irritable', group: 'こころ・睡眠', label: 'イライラ・ため息が多い' },
  { id: 's_clench', group: 'こころ・睡眠', label: '食いしばり・歯ぎしり' },
  { id: 's_snore', group: 'こころ・睡眠', label: 'いびき・寝ている間に息が止まると言われた' },
  { id: 's_breath', group: '確認', label: '息切れ・息苦しさ' },
  { id: 's_urine_pain', group: '確認', label: '排尿の痛み・血尿・残尿感' },
  { id: 's_thirst_weight', group: '確認', label: '強いのどの渇き・急な体重減少' },
];
export const SYMPTOM_MAP: Record<string, TongueSymptom> = Object.fromEntries(SYMPTOMS.map((s) => [s.id, s]));
export const SYMPTOM_GROUPS = ['冷え・むくみ・尿', '疲れ・胃腸', '血・巡り', '熱・乾き', 'こころ・睡眠', '確認'];

// ───────── お通じ・お腹のガス（便は形・色・回数まで細かく） ─────────
export interface GutOption { id: string; label: string; sub?: string; swatch?: string; tone?: 'good' | 'warn' | 'alert' }
export const GUT_FREQ: GutOption[] = [
  { id: 'g_f_many', label: '1日3回以上' },
  { id: 'g_f_daily', label: '1日1〜2回' },
  { id: 'g_f_2day', label: '2日に1回くらい' },
  { id: 'g_f_3day', label: '3日以上出ないことがある' },
];
export const GUT_BRISTOL: GutOption[] = [
  { id: 'g_b1', label: 'コロコロ', sub: '硬くてコロコロ（うさぎのふんのよう）', tone: 'warn' },
  { id: 'g_b2', label: '硬い', sub: '短く固まった硬い便', tone: 'warn' },
  { id: 'g_b3', label: 'やや硬い', sub: '表面にひび割れがある', tone: 'good' },
  { id: 'g_b4', label: 'ふつう', sub: 'バナナのようになめらか', tone: 'good' },
  { id: 'g_b5', label: 'やや軟らかい', sub: '半分固まったやわらかい便', tone: 'good' },
  { id: 'g_b6', label: '泥のよう', sub: '形がなく、泥のよう', tone: 'warn' },
  { id: 'g_b7', label: '水のよう', sub: '水のような便', tone: 'warn' },
];
export const GUT_COLORS: GutOption[] = [
  { id: 'g_c_brown', label: '茶色・黄土色', swatch: '#8a5a2b', tone: 'good' },
  { id: 'g_c_yellow', label: '黄色っぽい', swatch: '#c9a227' },
  { id: 'g_c_green', label: '緑っぽい', swatch: '#5f7f3a' },
  { id: 'g_c_black', label: '黒っぽい（タール状）', swatch: '#1f1f1f', tone: 'alert' },
  { id: 'g_c_red', label: '赤い・血が混じる', swatch: '#a3262a', tone: 'alert' },
  { id: 'g_c_white', label: '白っぽい・灰色', swatch: '#d8d4cb', tone: 'alert' },
];
export const GUT_SIGNS: GutOption[] = [
  { id: 'g_strain', label: 'いきまないと出ない' },
  { id: 'g_incomplete', label: '出しきれない（残便感）' },
  { id: 'g_undigested', label: '食べた物の形が残る' },
  { id: 'g_mucus', label: 'ねばねば・粘液が混じる' },
  { id: 'g_sticky', label: '便器にこびりつく' },
  { id: 'g_smell', label: '便のにおいが強い' },
  { id: 'g_alternate', label: '下痢と便秘をくり返す' },
  { id: 'g_morning', label: '朝起きてすぐ下痢をする' },
];
export const GAS_COUNT: GutOption[] = [
  { id: 'g_gas_few', label: 'ほとんど出ない' },
  { id: 'g_gas_normal', label: '1日10回くらいまで' },
  { id: 'g_gas_more', label: '1日10〜30回くらい' },
  { id: 'g_gas_many', label: 'もっと多い・とても気になる' },
];
export const GAS_SIGNS: GutOption[] = [
  { id: 'g_bloat', label: 'お腹がガスで張る（ガスっ腹）' },
  { id: 'g_bloat_meal', label: '食後に張る' },
  { id: 'g_bloat_stress', label: '緊張・ストレスで張る' },
  { id: 'g_bloat_evening', label: '夕方になるほど張る' },
  { id: 'g_gas_smell', label: 'おならのにおいが強い' },
  { id: 'g_burp', label: 'げっぷが多い' },
  { id: 'g_gurgle', label: 'お腹がゴロゴロ鳴る' },
];
/** 1つだけ選ぶグループ（回数・形・色・おならの回数） */
export const GUT_SINGLE: GutOption[][] = [GUT_FREQ, GUT_BRISTOL, GUT_COLORS, GAS_COUNT];
export const GUT_ALL: GutOption[] = [...GUT_FREQ, ...GUT_BRISTOL, ...GUT_COLORS, ...GUT_SIGNS, ...GAS_COUNT, ...GAS_SIGNS];
export const isGut = (id: string) => id.startsWith('g_');
export function gutLabel(id: string): string {
  if (GUT_BRISTOL.some((o) => o.id === id)) return `便の形：${GUT_BRISTOL.find((o) => o.id === id)!.label}（${id.slice(3)}型）`;
  if (GUT_COLORS.some((o) => o.id === id)) return `便の色：${GUT_COLORS.find((o) => o.id === id)!.label}`;
  if (GUT_FREQ.some((o) => o.id === id)) return `お通じ：${GUT_FREQ.find((o) => o.id === id)!.label}`;
  if (GAS_COUNT.some((o) => o.id === id)) return `おなら：${GAS_COUNT.find((o) => o.id === id)!.label}`;
  return GUT_ALL.find((o) => o.id === id)?.label ?? id;
}

/** お腹の様子を、東洋医学と生理学で見ると（当てはまるものだけ表示） */
export const GUT_NOTES: { ids: string[]; title: string; tcm: string; physio: string }[] = [
  { ids: ['g_b1', 'g_b2'], title: '硬い便・コロコロ便', tcm: '腸を潤す力の不足（陰虚・血虚）や、こもった熱で腸が乾くと考える。', physio: '便が腸に長くとどまるほど水分が吸収され、硬くなる。水分・食物繊維の不足、運動不足、腸の動きの低下で起きやすい。' },
  { ids: ['g_b6', 'g_b7'], title: 'ゆるい便・水のような便', tcm: '脾（消化の力）が弱く、水をさばけない「湿」の状態と考える。冷えで悪化する。', physio: '腸を通る時間が短いと、水分が吸収しきれずにゆるくなる。冷たい物・脂っこい物・アルコール・食べすぎ、緊張でも起きやすい。' },
  { ids: ['g_f_3day', 'g_strain', 'g_incomplete'], title: '便秘・いきまないと出ない・出しきれない', tcm: '気の巡りの滞り（気滞）、押し出す力の不足（気虚）、腸の乾き（陰虚・熱）に分けて考える。', physio: '排便には、腸の動きに加えて腹圧と骨盤底筋の働き、トイレでの姿勢がかかわる。足台で膝を上げて少し前かがみになると、直腸と肛門の角度がまっすぐに近づき、出しやすくなる。' },
  { ids: ['g_morning'], title: '朝起きてすぐの下痢', tcm: '「五更泻（ごこうしゃ）」と呼び、腎の温める力（腎陽）の不足と考える。', physio: '起きて動き出すことや朝食で大腸が強く動く反射（胃結腸反射）に、お腹・腰の冷えが重なると起きやすい。' },
  { ids: ['g_undigested'], title: '食べた物の形が残る', tcm: '脾の力が弱く、食べた物を消化しきれないと考える。', physio: '噛む回数が少ない、消化液が少ない、腸を通る時間が短いと、形が残りやすい。' },
  { ids: ['g_mucus', 'g_sticky', 'g_smell'], title: 'ねばねば・こびりつく・においが強い', tcm: '胃腸に「湿」や「湿熱」がたまっていると考える。', physio: '脂質・たんぱく質・アルコールが多い食事や、便が長く腸にとどまると、腸内細菌がつくるにおいの物質（硫化水素など）が増える。脂質の消化が追いつかないと、便がこびりつきやすい。' },
  { ids: ['g_alternate', 'g_bloat_stress'], title: '下痢と便秘のくり返し・ストレスで張る', tcm: 'ストレスで肝の気が滞り、脾（胃腸）の働きを乱す「肝脾不和」と考える。', physio: '腸の動きは自律神経の影響を強く受ける（脳腸相関）。緊張が続くと、動きすぎと止まりすぎをくり返しやすい。' },
  { ids: ['g_bloat', 'g_bloat_meal', 'g_bloat_evening', 'g_gas_more', 'g_gas_many', 'g_gurgle', 'g_burp'], title: 'ガスっ腹・おならが多い・げっぷ', tcm: '気の巡りの滞り（気滞）や、消化の力の不足（脾虚）でガスがたまると考える。', physio: 'お腹のガスは、飲み込んだ空気と、腸内細菌が食物繊維や糖を発酵させてできるガス。早食い・炭酸・ガム・食いしばり・緊張で空気を飲み込みやすい。おならの回数は人によって大きく違うので、回数より「張って苦しい」「急に増えた」を目安にする。' },
  { ids: ['g_gas_smell'], title: 'おならのにおいが強い', tcm: '胃腸の湿熱、食べすぎ（食滞）と考える。', physio: 'においの元は、腸内細菌がたんぱく質を分解してできる硫化水素やインドールなど。肉や脂質に偏った食事、便が長く腸にとどまると強くなる。' },
];

/** お腹のための食事・生活（当てはまるものだけ） */
export const GUT_TIPS: { ids: string[]; tips: string[] }[] = [
  { ids: ['g_b1', 'g_b2', 'g_f_3day', 'g_strain', 'g_incomplete'], tips: ['水分をこまめに（飲み水で1日1.2Lが目安）', '海藻・オクラ・大麦（もち麦）・果物など、水に溶ける食物繊維を', '朝食をとって腸を動かし、毎朝同じ時間にトイレに座る', 'トイレでは足台で膝を上げ、少し前かがみに'] },
  { ids: ['g_b6', 'g_b7', 'g_morning', 'g_undigested'], tips: ['冷たい飲食・脂っこい物・アルコールを控える', '温かい汁物で、よく噛んで食べる', 'お腹と腰を冷やさない（腹巻き・湯船）'] },
  { ids: ['g_bloat', 'g_bloat_meal', 'g_bloat_evening', 'g_gas_more', 'g_gas_many', 'g_burp', 'g_gurgle'], tips: ['早食いをやめ、よく噛む（空気を飲み込まない）', '炭酸・ガム・ストローを控える', '豆・いも・玉ねぎ・キャベツ・乳製品・人工甘味料など、ガスの出やすい食品を一時的に減らし、どれで増えるかを確かめる', '食後に10分ほど歩く・お腹を「の」の字にさする'] },
  { ids: ['g_smell', 'g_gas_smell', 'g_mucus', 'g_sticky'], tips: ['肉・脂っこい物に偏らず、野菜・海藻・きのこ・発酵食品（みそ・納豆・ヨーグルト）を', 'アルコールを控える', '便をためない'] },
  { ids: ['g_alternate', 'g_bloat_stress'], tips: ['ゆっくり吐く呼吸で緊張をゆるめる', '食事と睡眠の時間をなるべく一定に'] },
];

// ───────── 舌の部位（部位ごとの様子と、聞いてみること） ─────────
export type ZoneId = 'tip' | 'side' | 'center' | 'root';
export const ZONE_SIGNS: Record<string, string> = {
  red: '赤い', pale: '白っぽい', purple: '紫や黒っぽい点', dots: '赤いぶつぶつ', thick: '苔が厚い', yellow: '苔が黄色い',
  greasy: '苔がべったり', peeled: '苔がない・はげている', cracks: 'ひび割れ', teeth: '歯のあと', wet: '水っぽく濡れている',
};
export interface TongueZone { id: ZoneId; label: string; short: string; organ: string; tcm: string; physio: string; signs: string[]; ask: string[] }
export const ZONES: TongueZone[] = [
  { id: 'tip', label: '舌の先（舌尖）', short: '舌の先', organ: '心・肺（上焦）', tcm: '心と肺の状態が表れるとされる。赤いときは、気疲れ・睡眠不足・こもった熱を考える。', physio: '舌の先は細い血管が多く、睡眠不足・緊張・炎症で赤みや乳頭のぶつぶつが目立ちやすい。', signs: ['red', 'pale', 'dots', 'purple', 'peeled'], ask: ['s_insomnia', 's_irritable', 's_hot', 's_dry_mouth', 's_breath'] },
  { id: 'side', label: '舌の縁（舌辺）', short: '舌の縁', organ: '肝・胆', tcm: '肝と胆の状態が表れるとされる。赤いときはストレス・気の滞り、紫の点は血の滞りを考える。', physio: '舌の縁は歯に触れるので、むくみ（歯のあと）、食いしばり・舌を歯に押し付けるくせ、こすれによる赤みが表れやすい。', signs: ['red', 'teeth', 'purple', 'dots'], ask: ['s_irritable', 's_stiff', 's_clench', 's_insomnia', 's_period_clots'] },
  { id: 'center', label: '舌の真ん中（舌中）', short: '舌の真ん中', organ: '脾・胃（中焦）', tcm: '脾と胃（消化の力）の状態が表れるとされる。苔の厚さや色で、胃腸の湿や熱を見る。', physio: '食べ物・唾液・口の乾燥の影響を受けやすく、胃腸の調子や食べ方で苔が変わる。ひび割れは乾燥や唾液の不足で目立つ。', signs: ['thick', 'yellow', 'greasy', 'peeled', 'cracks', 'red'], ask: ['s_appetite', 's_sleepy_meal', 'g_bloat', 'g_burp', 's_bad_breath', 's_heavy'] },
  { id: 'root', label: '舌の奥（舌根）', short: '舌の奥', organ: '腎・膀胱・腸（下焦）', tcm: '腎・膀胱・腸の状態が表れるとされる。苔が厚く湿っていれば下焦の湿、黄色ければ湿熱を考える。', physio: '舌の奥は動きでこすれにくく、ふつうでも苔がやや厚い。口呼吸・鼻の奥から垂れる鼻水・腸の調子で、さらに厚くなりやすい。', signs: ['thick', 'yellow', 'greasy', 'wet', 'peeled'], ask: ['s_nocturia', 's_cold_belly', 's_lowback', 's_edema_legs', 'g_gas_smell'] },
];
export const ZONE_MAP: Record<string, TongueZone> = Object.fromEntries(ZONES.map((z) => [z.id, z]));

/** 部位ごとの様子 → 全体の所見に読み替える */
const ZONE_TO_FINDING: Record<string, string> = {
  'tip:red': 'tip_red', 'tip:dots': 'dots', 'tip:pale': 'c_pale', 'tip:purple': 'spots', 'tip:peeled': 'coat_peeled',
  'side:red': 'side_red', 'side:teeth': 'teeth', 'side:purple': 'spots', 'side:dots': 'dots',
  'center:thick': 'coat_thick', 'center:yellow': 'coat_yellow', 'center:greasy': 'coat_greasy', 'center:peeled': 'coat_peeled', 'center:cracks': 'cracks',
  'root:yellow': 'coat_yellow', 'root:greasy': 'coat_greasy', 'root:wet': 'coat_wet', 'root:peeled': 'coat_peeled',
};
export function zoneKeys(zones: Record<string, string[]> | undefined): string[] {
  return Object.entries(zones ?? {}).flatMap(([z, xs]) => xs.map((x) => `${z}:${x}`));
}
/** 見立ての点数に使う「舌の所見」：選んだ所見 + 部位から読み替えた所見 + 部位そのもの */
export function expandFindings(findings: string[], zones: Record<string, string[]> | undefined): string[] {
  const keys = zoneKeys(zones);
  return [...new Set([...findings, ...keys.map((k) => ZONE_TO_FINDING[k]).filter(Boolean), ...keys])];
}
export function zoneLabel(key: string): string {
  const [z, s] = key.split(':');
  return `${ZONE_MAP[z]?.short ?? z}：${ZONE_SIGNS[s] ?? s}`;
}

// ───────── 東洋医学の関連 ─────────
/** 五行の表（舌は「心の苗」：心は舌に開竅する） */
export const GOGYO: { key: string; label: string; values: [string, string, string, string, string] }[] = [
  { key: 'elem', label: '五行', values: ['木', '火', '土', '金', '水'] },
  { key: 'zo', label: '五臓', values: ['肝', '心', '脾', '肺', '腎'] },
  { key: 'fu', label: '五腑', values: ['胆', '小腸', '胃', '大腸', '膀胱'] },
  { key: 'color', label: '五色', values: ['青', '赤', '黄', '白', '黒'] },
  { key: 'taste', label: '五味', values: ['酸', '苦', '甘', '辛', '鹹'] },
  { key: 'season', label: '季節', values: ['春', '夏', '土用（梅雨）', '秋', '冬'] },
  { key: 'emotion', label: '感情', values: ['怒', '喜', '思', '悲・憂', '恐・驚'] },
  { key: 'body', label: '主るもの', values: ['筋', '血脈', '肌肉', '皮毛', '骨'] },
  { key: 'sense', label: '開く穴', values: ['目', '舌', '口', '鼻', '耳'] },
];
export const GOGYO_ORGANS = ['肝', '心', '脾', '肺', '腎'];

export const TONGUE_BASICS = [
  '舌は「心の苗」：心は舌に開く（開竅する）とされ、舌の色・形は体の気血の状態を映すと考える。',
  '舌質（舌そのもの）は臓腑の気血の虚実を、苔は胃の気と、病の深さ・寒熱を映すと考える。',
  '舌の部位は臓腑に対応する：先は心・肺、縁は肝・胆、真ん中は脾・胃、奥は腎・膀胱・腸。',
  '見る順番の基本：舌の色 → 形 → 苔の色 → 苔の厚さと潤い → 舌の裏の静脈。',
];

/** 体の様子・お通じを、東洋医学で見ると（ひとこと） */
export const SYMPTOM_TCM: Record<string, string> = {
  s_cold_limbs: '陽虚（温める力の不足）、または気の巡りの滞り',
  s_cold_belly: '脾陽・腎陽の不足（お腹と腰を温める力）',
  s_edema_legs: '水滞（脾と腎が水をさばけない）',
  s_edema_face: '肺と脾の水のさばきの不足',
  s_nocturia: '腎気不固（腎が尿をとどめる力の不足）',
  s_frequency: '腎気の不足、膀胱の働きの乱れ',
  s_lowback: '「腰は腎の府」。腎の不足',
  s_fatigue: '気虚（気の不足）',
  s_sleepy_meal: '脾虚（食後に気を消化に使い切る）',
  s_appetite: '脾胃の働きの低下、湿',
  s_heavy: '湿（体に余分な水がたまる）',
  s_loose: '脾虚・湿',
  s_constipation: '気滞・熱・陰虚',
  s_dizzy: '血虚・気虚',
  s_pale_face: '血虚・気虚（顔色は心の華）',
  s_nails: '血虚（爪は肝の余り、髪は血の余り）',
  s_stiff: '気滞・瘀血（通じざれば痛む）',
  s_sitting: '「久坐は肉を傷る」（脾）。巡りの滞り',
  s_period_heavy: '気虚で血をとどめられない、血熱',
  s_period_clots: '瘀血・気滞',
  s_hot: '陰虚の虚熱、または実熱',
  s_night_sweat: '陰虚（盗汗）',
  s_dry_mouth: '熱、陰虚（潤いの不足）',
  s_bad_breath: '胃熱・湿熱',
  s_insomnia: '心血虚・心火・陰虚（心は神を蔵する）',
  s_irritable: '肝気うっ結（気滞）',
  s_clench: '肝の緊張（肝は筋を主る）',
  s_snore: '痰湿',
  s_breath: '肺気虚・腎不納気',
  s_urine_pain: '膀胱の湿熱',
  s_thirst_weight: '消渇（しょうかつ）',
  g_f_many: '脾虚・湿',
  g_f_2day: '気滞・気虚・陰虚',
  g_f_3day: '気滞・気虚・陰虚・熱で腸の動きが滞る',
  g_b1: '腸の潤い不足（陰虚・血虚）、熱',
  g_b2: '腸の潤い不足、熱',
  g_b6: '脾虚・湿、冷え',
  g_b7: '脾虚・寒湿',
  g_c_yellow: '湿熱',
  g_strain: '気虚（押し出す力の不足）',
  g_incomplete: '気滞・湿',
  g_undigested: '脾虚（完穀不化）',
  g_mucus: '湿・湿熱',
  g_sticky: '湿',
  g_smell: '湿熱・食滞',
  g_alternate: '肝脾不和',
  g_morning: '五更泻（腎陽虚）',
  g_gas_more: '気滞',
  g_gas_many: '気滞',
  g_bloat: '気滞・脾虚',
  g_bloat_meal: '脾虚・食滞',
  g_bloat_stress: '肝気うっ結（肝脾不和）',
  g_bloat_evening: '気滞・脾虚（夕方は陽気が弱まる）',
  g_gas_smell: '湿熱・食滞',
  g_burp: '胃気上逆（胃の気が上に逆らう）',
  g_gurgle: '脾虚・寒湿（腸鳴）',
};

/** 薬膳での食材の性質（性・味・帰経）。本によって違いがあるため目安 */
export interface FoodTcm { key: string; name: string; nature: string; taste: string; organs: string }
export const FOOD_TCM: FoodTcm[] = [
  { key: '白きくらげ', name: '白きくらげ', nature: '平', taste: '甘・淡', organs: '肺・胃・腎' },
  { key: 'きくらげ', name: 'きくらげ', nature: '平', taste: '甘', organs: '胃・大腸' },
  { key: '黒豆', name: '黒豆', nature: '平', taste: '甘', organs: '脾・腎' },
  { key: 'ひじき', name: 'ひじき', nature: '寒', taste: '鹹', organs: '肝・腎' },
  { key: '黒ごま', name: '黒ごま', nature: '平', taste: '甘', organs: '肝・腎' },
  { key: '白ごま', name: '白ごま', nature: '平', taste: '甘', organs: '肺・脾・大腸' },
  { key: '海苔', name: '海苔', nature: '寒', taste: '甘・鹹', organs: '肺' },
  { key: '海藻', name: '海藻', nature: '寒', taste: '鹹', organs: '肝・腎' },
  { key: '黒米', name: '黒米', nature: '温', taste: '甘', organs: '脾・胃' },
  { key: '玄米', name: '玄米', nature: '平', taste: '甘', organs: '脾・胃' },
  { key: 'おかゆ', name: '米（おかゆ）', nature: '平', taste: '甘', organs: '脾・胃' },
  { key: 'しょうが', name: 'しょうが', nature: '温', taste: '辛', organs: '肺・脾・胃' },
  { key: 'ゆず', name: 'ゆず', nature: '寒（皮は温）', taste: '甘・酸', organs: '肺・胃' },
  { key: '豚肉', name: '豚肉', nature: '平', taste: '甘・鹹', organs: '脾・胃・腎' },
  { key: '大豆', name: '大豆', nature: '平', taste: '甘', organs: '脾・大腸' },
  { key: '豆腐', name: '豆腐', nature: '涼', taste: '甘', organs: '脾・胃・大腸' },
  { key: '豆乳', name: '豆乳', nature: '平', taste: '甘', organs: '肺・大腸' },
  { key: '小豆', name: '小豆', nature: '平', taste: '甘・酸', organs: '心・小腸' },
  { key: '枝豆', name: '枝豆', nature: '平', taste: '甘', organs: '脾・大腸' },
  { key: 'すいか', name: 'すいか', nature: '寒', taste: '甘', organs: '心・胃・膀胱' },
  { key: 'きゅうり', name: 'きゅうり', nature: '涼', taste: '甘', organs: '脾・胃・大腸' },
  { key: 'メロン', name: 'メロン', nature: '寒', taste: '甘', organs: '心・胃' },
  { key: 'トマト', name: 'トマト', nature: '微寒', taste: '甘・酸', organs: '肝・胃' },
  { key: '緑茶', name: '緑茶', nature: '涼', taste: '苦・甘', organs: '心・肺・胃' },
  { key: 'あさり', name: 'あさり', nature: '寒', taste: '甘・鹹', organs: '肝・腎' },
  { key: 'しじみ', name: 'しじみ', nature: '寒', taste: '甘・鹹', organs: '肝・腎' },
  { key: 'ほうれん草', name: 'ほうれん草', nature: '涼', taste: '甘', organs: '肝・胃・大腸' },
  { key: 'ブロッコリー', name: 'ブロッコリー', nature: '平', taste: '甘', organs: '脾・胃・腎' },
  { key: '玉ねぎ', name: '玉ねぎ', nature: '温', taste: '辛・甘', organs: '肺・胃' },
  { key: 'にら', name: 'にら', nature: '温', taste: '辛', organs: '肝・腎' },
  { key: 'ねぎ', name: 'ねぎ', nature: '温', taste: '辛', organs: '肺・胃' },
  { key: '山いも', name: '山いも', nature: '平', taste: '甘', organs: '脾・肺・腎' },
  { key: 'れんこん', name: 'れんこん', nature: '生は寒・加熱で温', taste: '甘', organs: '心・脾・胃' },
  { key: '梨', name: '梨', nature: '涼', taste: '甘・微酸', organs: '肺・胃' },
  { key: 'はと麦', name: 'はと麦', nature: '涼', taste: '甘・淡', organs: '脾・胃・肺' },
  { key: 'とうもろこしのひげ', name: 'とうもろこしのひげ', nature: '平', taste: '甘', organs: '膀胱・肝・胆' },
  { key: '大麦', name: '大麦', nature: '涼', taste: '甘・鹹', organs: '脾・胃' },
  { key: 'しそ', name: 'しそ', nature: '温', taste: '辛', organs: '肺・脾' },
  { key: 'セロリ', name: 'セロリ', nature: '涼', taste: '甘・苦', organs: '肝・胃' },
  { key: '柑橘の皮', name: '柑橘の皮（陳皮）', nature: '温', taste: '辛・苦', organs: '脾・肺' },
  { key: 'みそ', name: 'みそ', nature: '温', taste: '甘・鹹', organs: '脾・胃・腎' },
  { key: 'ヨーグルト', name: 'ヨーグルト', nature: '涼', taste: '甘・酸', organs: '肺・胃・大腸' },
  { key: 'きのこ', name: 'きのこ', nature: '平', taste: '甘', organs: '脾・胃' },
  { key: '青魚', name: '青魚（さば・いわし）', nature: '温〜平', taste: '甘', organs: '脾・胃' },
];
/** 控えたい物の、東洋医学での見方 */
export const AVOID_TCM: { key: string; text: string }[] = [
  { key: '冷たい', text: '冷たい飲食は脾（胃腸）の陽気を冷やすとされる' },
  { key: 'アイス', text: '冷たい飲食は脾（胃腸）の陽気を冷やすとされる' },
  { key: '辛い物', text: '辛い物は熱を生み、潤いを消耗するとされる' },
  { key: 'アルコール', text: 'お酒は湿と熱（湿熱）を生むとされる' },
  { key: '甘い物', text: '甘い物のとりすぎは湿を生むとされる（甘は脾に入る）' },
  { key: '脂っこい', text: '脂っこい物は湿と痰を生むとされる' },
  { key: '揚げ物', text: '揚げ物は熱と湿を生むとされる' },
];

/** 食事の文から、薬膳での性質を拾う（長い名前から順に、重ならないように） */
export function foodTcmFrom(lines: string[]): FoodTcm[] {
  let text = lines.join('\n');
  const out: FoodTcm[] = [];
  for (const f of [...FOOD_TCM].sort((a, b) => b.key.length - a.key.length)) {
    if (text.includes(f.key)) { out.push(f); text = text.split(f.key).join('　'); }
  }
  return out;
}
export function avoidTcmFrom(lines: string[]): string[] {
  const text = lines.join('\n');
  return [...new Set(AVOID_TCM.filter((a) => text.includes(a.key)).map((a) => a.text))];
}

/** 見えたこと1つずつの、東洋医学での意味 */
export function tcmOf(id: string): string {
  if (id.includes(':')) {
    const [z, sg] = id.split(':');
    const zone = ZONE_MAP[z];
    const f = ZONE_TO_FINDING[id] ? FINDING_MAP[ZONE_TO_FINDING[id]] : null;
    const where = zone ? `${zone.short}は${zone.organ}` : '';
    const what = sg === 'thick' && z === 'root' ? '下焦の湿' : f ? f.tcm.replace(/。$/, '') : '';
    return [where, what].filter(Boolean).join('。');
  }
  return FINDING_MAP[id]?.tcm.replace(/。$/, '') ?? SYMPTOM_TCM[id] ?? '';
}

// ───────── 寒熱のものさし（寒＝体の冷え ⇔ 正常 ⇔ 熱） ─────────
export const KANNETSU_STEPS: { pos: number; art: string; label: string; sub: string }[] = [
  { pos: -3, art: 'kn0', label: '淡白（強）', sub: '強い冷え' },
  { pos: -2, art: 'kn1', label: '淡白', sub: '冷え' },
  { pos: -1, art: 'kn2', label: '淡白（弱）', sub: 'やや冷え' },
  { pos: 0, art: 'kn3', label: '淡紅', sub: '正常' },
  { pos: 1, art: 'kn4', label: '紅', sub: 'やや熱' },
  { pos: 2, art: 'kn5', label: '紅絳', sub: '熱' },
  { pos: 3, art: 'kn6', label: '絳', sub: '強い熱' },
];
/** 舌の色（本体）の位置。ものさしの土台にする */
const BODY_POS: Record<string, number> = { c_pale: -2, c_normal: 0, c_red: 1.2, c_crimson: 3 };
/** 舌の色以外の、寒（−）・熱（＋）の重み */
export const KANNETSU_WEIGHTS: Record<string, number> = {
  coat_wet: -2, swollen: -1, teeth: -0.5, s_cold_limbs: -1, s_cold_belly: -1.5, g_morning: -1, g_b6: -0.5, g_b7: -1, s_nocturia: -0.5, s_lowback: -0.5, 'root:wet': -1, 'tip:pale': -1,
  tip_red: 1, dots: 1, coat_yellow: 2, coat_dry: 1.5, coat_none: 2, cracks: 1, thin: 0.5, s_hot: 1, s_night_sweat: 1.5, s_dry_mouth: 1, s_bad_breath: 0.5, g_b1: 1, g_b2: 0.5, g_smell: 0.5, g_gas_smell: 0.5, 'tip:red': 1, 'center:yellow': 1, 'root:yellow': 1,
};
export interface KanNetsu { score: number; pos: number; label: string; detail: string; hits: { id: string; w: number }[] }
/** 寒熱の位置（−3 寒 〜 ＋3 熱）。舌の色を土台に、苔・体の様子で少し動かす */
export function kanNetsu(findings: string[], symptoms: string[], zones?: Record<string, string[]>): KanNetsu {
  const ids = [...new Set([...expandFindings(findings, zones), ...symptoms])];
  const hits = ids.filter((i) => KANNETSU_WEIGHTS[i]).map((i) => ({ id: i, w: KANNETSU_WEIGHTS[i] }));
  const score = hits.reduce((a, h) => a + h.w, 0);
  const has = (x: string) => ids.includes(x);
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  let base: number | null = null;
  for (const k of ['c_crimson', 'c_red', 'c_pale', 'c_normal']) if (base == null && has(k)) base = BODY_POS[k];
  if (base == null && has('c_purple')) base = score <= -1 ? -3 : score >= 1 ? 3 : -2; // 青紫は冷え側、絳紫は熱側
  const pos = base == null ? clamp(score / 3, -2.5, 2.5) : clamp(base + clamp(score / 6, -1, 1), -3, 3);
  let label = '正常に近い';
  let detail = '寒と熱の偏りは目立たない。';
  if (pos <= -0.6) {
    label = pos <= -2.2 ? '寒（強い冷え）' : '寒（冷え）';
    detail = has('c_purple') ? '冷えで血の巡りも滞る傾向（青紫）。' : has('coat_thick') || has('coat_greasy') ? '冷えに、余分な水（寒湿）が重なる傾向。' : '体を温める力（陽気）が足りない傾向。';
  } else if (pos >= 0.6) {
    const yin = has('coat_none') || has('coat_peeled') || has('cracks') || has('s_night_sweat') || has('thin');
    const excess = has('coat_yellow') || has('coat_thick') || has('coat_greasy');
    label = pos >= 2.2 ? '熱（強い）' : '熱';
    detail = yin && excess ? 'こもった熱（実熱）と、潤い不足（陰液不足）による熱が混じる傾向。'
      : yin ? '体の潤い（陰液）が足りず、相対的に熱がこもる傾向（虚熱）。'
      : excess ? '余分な熱がこもる傾向（実熱）。苔が黄色く厚い。'
      : '熱に傾いている。';
  }
  return { score, pos, label, detail, hits };
}

// ───────── 持病・飲んでいる薬・状態（提案を安全に絞るため） ─────────
export interface SafetyItem { id: string; group: '持病・体の状態' | '飲んでいる薬'; label: string; keywords: string[] }
export const SAFETY: SafetyItem[] = [
  { id: 'h_htn', group: '持病・体の状態', label: '高血圧', keywords: ['高血圧'] },
  { id: 'h_kidney', group: '持病・体の状態', label: '腎臓の病気', keywords: ['腎'] },
  { id: 'h_heart', group: '持病・体の状態', label: '心臓の病気（心不全など）', keywords: ['心不全', '心臓', '狭心症', '不整脈'] },
  { id: 'h_dm', group: '持病・体の状態', label: '糖尿病', keywords: ['糖尿'] },
  { id: 'h_thyroid', group: '持病・体の状態', label: '甲状腺の病気', keywords: ['甲状腺', '橋本', 'バセドウ'] },
  { id: 'h_numb', group: '持病・体の状態', label: '手足のしびれ・感覚が鈍い', keywords: ['しびれ', '神経障害'] },
  { id: 'h_skin', group: '持病・体の状態', label: '皮膚が弱い・湿疹がある', keywords: ['アトピー', '湿疹', '皮膚炎'] },
  { id: 'h_pregnant', group: '持病・体の状態', label: '妊娠中・妊娠の可能性', keywords: ['妊娠'] },
  { id: 'm_salt', group: '持病・体の状態', label: '医師から塩分・カリウムの制限あり', keywords: ['塩分制限', 'カリウム制限', '減塩指導'] },
  { id: 'm_bp', group: '飲んでいる薬', label: '血圧の薬', keywords: ['降圧', '血圧の薬', 'アムロジピン', 'ARB', 'ACE'] },
  { id: 'm_diuretic', group: '飲んでいる薬', label: '利尿薬', keywords: ['利尿', 'フロセミド', 'ラシックス'] },
  { id: 'm_nitrate', group: '飲んでいる薬', label: '狭心症の薬（ニトロなど）', keywords: ['ニトロ', '硝酸', 'ニトログリセリン'] },
  { id: 'm_ed', group: '飲んでいる薬', label: 'ED治療薬', keywords: ['ED', 'バイアグラ', 'シアリス', 'レビトラ', 'シルデナフィル', 'タダラフィル'] },
  { id: 'm_anticoag', group: '飲んでいる薬', label: '血液をさらさらにする薬', keywords: ['ワルファリン', 'ワーファリン', '抗凝固', '抗血小板', 'バイアスピリン', 'エリキュース', 'イグザレルト', 'リクシアナ', 'プラザキサ', 'プラビックス', 'クロピドグレル', 'さらさら'] },
  { id: 'm_warfarin', group: '飲んでいる薬', label: 'ワルファリン（ワーファリン）', keywords: ['ワルファリン', 'ワーファリン'] },
];
export const SAFETY_MAP: Record<string, SafetyItem> = Object.fromEntries(SAFETY.map((s) => [s.id, s]));

/** 患者情報（既往歴・服薬）の文字から、当てはまりそうなものを拾う */
export function safetyFromText(text: string): string[] {
  const t = text || '';
  if (!t.trim() || /^(なし|特になし|特記なし|ない)$/.test(t.trim())) return [];
  return SAFETY.filter((s) => s.keywords.some((k) => t.includes(k))).map((s) => s.id);
}

// ───────── ツボ ─────────
export type PointView = 'leg_in' | 'leg_front' | 'leg_back' | 'sole' | 'foot_top' | 'hand' | 'arm_in' | 'belly';
export const VIEW_LABEL: Record<PointView, string> = {
  leg_in: '足の内側', leg_front: 'すねの外側', leg_back: 'ふくらはぎ（後ろ）', sole: '足の裏', foot_top: '足の甲', hand: '手の甲', arm_in: '腕の内側', belly: 'お腹',
};

export interface Acupoint {
  id: string;
  name: string;
  kana: string;
  code: string; // WHO の経穴コード
  meridian: string;
  view: PointView;
  x: number; // イラスト上の位置
  y: number;
  find: string; // 探し方
  effect: string; // よく使われる目的（東洋医学）
  tcm?: string; // 経絡の中での位置づけ
  moxa: boolean; // セルフお灸に向く
  avoidPregnancy?: boolean;
}

export const POINTS: Acupoint[] = [
  { id: 'taikei', name: '太渓', kana: 'たいけい', code: 'KI3', meridian: '腎経', view: 'leg_in', x: 111, y: 212, find: '内くるぶしの一番高いところと、アキレス腱の間のくぼみ。', effect: '腎を補う。冷え・むくみ・夜のトイレ・足腰のだるさに。', tcm: '腎経の原穴（腎の元気が集まるところ）', moxa: true },
  { id: 'shokai', name: '照海', kana: 'しょうかい', code: 'KI6', meridian: '腎経', view: 'leg_in', x: 100, y: 227, find: '内くるぶしの一番高いところから、まっすぐ下のくぼみ（指1本分）。', effect: '潤いを補う。のどの乾き・寝つきの悪さに。', tcm: '腎経。陰蹻脈と通じる八脈交会穴', moxa: true },
  { id: 'fukuryu', name: '復溜', kana: 'ふくりゅう', code: 'KI7', meridian: '腎経', view: 'leg_in', x: 113, y: 190, find: '太渓から指3本分上、アキレス腱の前のきわ。', effect: '水の巡りを整える。むくみ・寝汗・冷えに。', tcm: '腎経の経穴（金穴）。金は水を生むので、腎を補う「母穴」', moxa: true },
  { id: 'chikuhin', name: '築賓', kana: 'ちくひん', code: 'KI9', meridian: '腎経', view: 'leg_in', x: 117, y: 158, find: '太渓から指7本分ほど上。ふくらはぎの内側、筋肉のふくらみが終わるきわ。', effect: 'ふくらはぎの巡りを助ける。脚の冷え・むくみに。', tcm: '腎経。陰維脈の郄穴', moxa: true },
  { id: 'sanyinko', name: '三陰交', kana: 'さんいんこう', code: 'SP6', meridian: '脾経', view: 'leg_in', x: 96, y: 180, find: '内くるぶしの一番高いところから指4本分上、すねの骨の後ろのきわ。', effect: '脾・肝・腎の3つの経絡が交わる。冷え・むくみ・生理の不調・胃腸に。', tcm: '脾経。脾・肝・腎の3つの陰の経絡が交わるところ', moxa: true, avoidPregnancy: true },
  { id: 'inryosen', name: '陰陵泉', kana: 'いんりょうせん', code: 'SP9', meridian: '脾経', view: 'leg_in', x: 84, y: 82, find: 'すねの骨の内側を下からなで上げ、ひざの下で指が止まるくぼみ。', effect: '余分な水を出す。むくみ・体の重だるさ・軟便に。', tcm: '脾経の合穴（水穴）。水をさばく要穴', moxa: true },
  { id: 'kekkai', name: '血海', kana: 'けっかい', code: 'SP10', meridian: '脾経', view: 'leg_in', x: 78, y: 16, find: 'ひざのお皿の内側の上の角から指3本分上、太ももの内側のふくらみ。', effect: '血の巡りを整える。生理の不調・肌荒れ・巡りの滞りに。', tcm: '脾経。名前の通り「血の海」で、血の要穴', moxa: true },
  { id: 'ashisanri', name: '足三里', kana: 'あしさんり', code: 'ST36', meridian: '胃経', view: 'leg_front', x: 112, y: 100, find: 'ひざのお皿の下の外側のくぼみから指4本分下、すねの骨から指1本分外側。', effect: '胃腸を整え、元気をつける。疲れ・胃もたれ・食欲不振に。', tcm: '胃経の合穴で、胃の下合穴。四総穴の一つ（お腹のことは足三里）', moxa: true },
  { id: 'horyu', name: '豊隆', kana: 'ほうりゅう', code: 'ST40', meridian: '胃経', view: 'leg_front', x: 122, y: 144, find: 'ひざの外側のくぼみと外くるぶしを結ぶ線の真ん中、すねの骨から指2本分外側。', effect: '痰湿（余分な水と脂）をさばく。体の重さ・胃のつかえに。', tcm: '胃経の絡穴（脾経とつながる）。痰を除く要穴', moxa: true },
  { id: 'shozan', name: '承山', kana: 'しょうざん', code: 'BL57', meridian: '膀胱経', view: 'leg_back', x: 100, y: 142, find: 'つま先立ちをしたとき、ふくらはぎの筋肉のふくらみのすぐ下にできるくぼみ。', effect: 'ふくらはぎのこわばりをゆるめる。脚のだるさ・こむら返り・むくみに。', tcm: '膀胱経（腎と表裏の関係にある経絡）', moxa: true },
  { id: 'yusen', name: '湧泉', kana: 'ゆうせん', code: 'KI1', meridian: '腎経', view: 'sole', x: 102, y: 92, find: '足の指を曲げたとき、足の裏で一番くぼむところ（足の裏の前から約3分の1）。', effect: '腎の元気を補う。足の冷え・疲れ・ほてりに。', tcm: '腎経の井穴（腎経の始まり）', moxa: true },
  { id: 'taisho', name: '太衝', kana: 'たいしょう', code: 'LR3', meridian: '肝経', view: 'foot_top', x: 86, y: 126, find: '足の甲、親指と人差し指の骨の間を足首に向かってなで上げ、指が止まるところ。', effect: '気の巡りを整える。イライラ・頭痛・目の疲れに。', tcm: '肝経の原穴。合谷と組んで「四関」と呼ばれ、巡りを通す', moxa: true },
  { id: 'gokoku', name: '合谷', kana: 'ごうこく', code: 'LI4', meridian: '大腸経', view: 'hand', x: 70, y: 158, find: '手の甲、親指と人差し指の骨が合わさるところから、人差し指側に少し寄ったくぼみ。', effect: '気の巡りを整える。肩こり・頭痛・顔まわりの不調に。', tcm: '大腸経の原穴。四総穴の一つ（顔・口のことは合谷）', moxa: true, avoidPregnancy: true },
  { id: 'naikan', name: '内関', kana: 'ないかん', code: 'PC6', meridian: '心包経', view: 'arm_in', x: 115, y: 206, find: '手首の内側のしわから指3本分ひじ寄り、2本の筋（すじ）の間。', effect: '気持ちと胃を落ち着かせる。不安・吐き気・胸のつかえに。', tcm: '心包経の絡穴。陰維脈と通じる八脈交会穴', moxa: true },
  { id: 'shinmon', name: '神門', kana: 'しんもん', code: 'HT7', meridian: '心経', view: 'arm_in', x: 132, y: 230, find: '手首の内側のしわの小指側、筋（すじ）の親指側のくぼみ。', effect: '心を落ち着かせる。寝つきの悪さ・緊張に。', tcm: '心経の原穴（心は神＝こころを蔵する）', moxa: false },
  { id: 'kyokuchi', name: '曲池', kana: 'きょくち', code: 'LI11', meridian: '大腸経', view: 'arm_in', x: 68, y: 36, find: 'ひじを曲げたときにできるしわの、親指側の端。', effect: 'こもった熱をさます。ほてり・肌荒れ・腕のだるさに。', tcm: '大腸経の合穴。熱をさます要穴', moxa: true },
  { id: 'chukan', name: '中脘', kana: 'ちゅうかん', code: 'CV12', meridian: '任脈', view: 'belly', x: 120, y: 83, find: 'おへそと、みぞおち（肋骨が合わさるところ）の真ん中。', effect: '胃を整える。胃もたれ・食欲不振・食後の眠気に。', tcm: '任脈。胃の募穴で、六腑の気が集まる「腑会」', moxa: true },
  { id: 'kangen', name: '関元', kana: 'かんげん', code: 'CV4', meridian: '任脈', view: 'belly', x: 120, y: 195, find: 'おへそから指4本分下。', effect: '下腹部を温める。冷え・夜のトイレ・生理の不調に。', tcm: '任脈。小腸の募穴。元気が集まる「丹田」のあたり', moxa: true },
];
export const POINT_MAP: Record<string, Acupoint> = Object.fromEntries(POINTS.map((p) => [p.id, p]));

export const MOXA_GUIDE = [
  '市販の台座つきのお灸を使います（はじめての人は、温かさがやさしいタイプから）。',
  '1か所に1日1回、1〜3個まで。「熱い」と感じたら、がまんせずすぐ外します。',
  '入浴の前後30分、お酒を飲んだあと、食後すぐ、熱があるときはしません。',
  '感覚が鈍いところ・傷・湿疹・日焼けの上にはしません。',
  '赤みが残る・水ぶくれができたときは中止して、院に相談してください。',
  '火を使うタイプは、燃えやすい物の近くで使わず、終わるまでその場を離れません。',
];
export const PRESS_GUIDE = [
  '親指の腹で、息を吐きながら3〜5秒押し、吸いながらゆるめます。5〜10回。',
  '「痛気持ちいい」くらいの強さで。あざができるほど強く押しません。',
];
export const STAFF_MOXA_NOTE = '院内で患者さんにお灸をするには、きゅう師の免許が必要です。この画面のお灸は「ご自宅でのセルフお灸」の案内用です。';

// ───────── 見立て（最初の案。院長が書き換えられる） ─────────
const P = (x: Omit<TonguePatternDef, 'custom'>): TonguePatternDef => x;

export const DEFAULT_PATTERNS: TonguePatternDef[] = [
  P({
    id: 'water_cold', name: '冷えとむくみタイプ', tcm_name: '水滞・腎陽虚', summary: '体を温める力が足りず、水が巡らずにたまりやすい',
    tcm: '舌の歯のあと・ぼってりした舌は「水（すい）」がたまっているサイン。腎は体を温める力と水の出し入れを受け持つと考え、腎の温める力（腎陽）が弱ると、冷え・むくみ・夜のトイレが増える。黒い色の食べ物は腎を養うとされる。',
    physio: [
      '舌の歯のあと：舌が少しむくんで大きくなり、歯に押された跡。全身の水がたまりやすい状態を映すことがある。',
      '冷えると手足の血管が縮み、血液が体の中心に集まる。心臓（心房）が引き伸ばされて心房性ナトリウム利尿ペプチド（ANP）が出て、尿が増える（寒冷利尿）。',
      '夕方に脚にたまった水分は、横になると心臓に戻る。するとANPが出て、夜の尿が増える（夜間多尿）。',
      'ふくらはぎは「第2の心臓」。歩く・かかとを上げる・温めると、静脈とリンパの戻りがよくなり、日中のうちに水を戻せる。',
      'カリウムは余分なナトリウムを尿に出すのを助け、マグネシウムは血管や筋肉の働きにかかわる。',
      'アルギニンは、血管を広げる一酸化窒素（NO）の材料。手足の血流を保つと、血液が体の中心に集まりにくくなる。',
    ],
    foods: [
      '黒い食べ物：黒豆・ひじき・黒ごま・海苔・きくらげ・黒米（カリウム・マグネシウム・鉄）',
      '温かい汁物・根菜・しょうがで、体を冷やさない',
      'ゆず：皮ごと料理に（皮のヘスペリジンは手足の血流の研究がある）。市販のゆず茶は砂糖が多いので少量に',
      '塩分は減らしすぎも、とりすぎも避けて「適量」。漬物・加工食品より、だしや香りで味をつける',
      'アルギニンの多い食品：肉・魚・大豆・ナッツ。体の中でアルギニンになるシトルリンは、すいか・きゅうり・メロン',
      '水分は日中にしっかり、寝る2時間前からは控えめに。冷たい飲み物・アイスは控える',
    ],
    lifestyle: [
      'かかと上げ：20回×3セット（台所や歯みがきのついでに）',
      '夕方〜夜の早い時間に15〜20分、脚を心臓より少し高くして休む',
      '湯船に10〜15分（38〜40℃）',
      '足首・ふくらはぎを冷やさない（レッグウォーマー）',
      '夕方以降のカフェイン・アルコールを控える（尿を増やすため）',
    ],
    moxa: ['chikuhin', 'fukuryu', 'taikei', 'sanyinko', 'yusen'],
    press: ['shozan', 'taikei', 'yusen'],
    supplements: [{ name: 'アルギニン（またはシトルリン）', why: '血管を広げる一酸化窒素（NO）の材料。手足の血流を保つ。', caution: '血圧の薬・狭心症の薬（ニトロ）・ED治療薬を飲んでいる人は、血圧が下がりすぎることがあるため、使う前に医師・薬剤師に確認。' }],
    nutrients: ['k', 'mg', 'fe', 'protein'],
    organs: ['腎', '脾'],
    tcm_links: [
      { label: '臓腑', text: '腎（水の出し入れと体を温める力）・脾（水をさばく）・膀胱' },
      { label: '気・血・水', text: '水（津液）の停滞' },
      { label: '寒熱・虚実', text: '寒・虚（陽虚）に、水のたまり（実）が重なる' },
      { label: '五行', text: '腎＝水。色は黒、味は鹹（しおからい）、季節は冬、感情は恐れ。鹹味は腎に入り、適量は腎を助け、とりすぎると腎を傷めるとされる' },
      { label: '経絡とツボ', text: '腎経（太渓・復溜・築賓・湧泉）と、脾・肝・腎が交わる三陰交' },
      { label: '治し方の方針', text: '温陽利水（温めて、水を巡らせて出す）' },
    ],
    triggers: { teeth: 3, swollen: 3, c_pale: 2, coat_wet: 2, vein_dilated: 1, 'root:wet': 2, 'root:thick': 1, s_cold_limbs: 2, s_cold_belly: 2, s_edema_legs: 3, s_edema_face: 2, s_nocturia: 3, s_frequency: 1, s_heavy: 1, s_lowback: 2, g_morning: 3, g_b6: 1, g_b7: 1 },
  }),
  P({
    id: 'qi_def', name: '疲れやすい・胃腸が弱いタイプ', tcm_name: '気虚・脾虚', summary: '食べた物からエネルギーをつくる力が弱い',
    tcm: '脾（ひ）は食べた物から「気（エネルギー）」をつくり、水を巡らせると考える。脾が弱ると、疲れ・食後の眠気・軟便が出て、舌はぼってりして歯のあとがつきやすい。',
    physio: [
      '食後の眠気・だるさ：糖質に偏った食事で血糖が大きく上下すると起きやすい。',
      'たんぱく質が足りないと、血液中のアルブミンが減って水を血管に保てず、むくみやすくなる（舌のむくみにもつながる）。',
      'エネルギーをつくるには、ビタミンB1・B2・鉄が必要。不足するとだるさが出る。',
      '冷たい飲食が続くと、胃腸の動きが落ちやすい。',
    ],
    foods: [
      'たんぱく質を毎食（肉・魚・卵・大豆製品）',
      '豚肉・玄米・豆類でビタミンB1を',
      '温かく消化のよいもの（煮物・汁物・おかゆ）を、よく噛んで（1口20〜30回）',
      '菓子パンや甘い物だけの食事を避け、主食・主菜・副菜をそろえる',
      '冷たい飲み物を控える',
    ],
    lifestyle: ['腹八分目', '食後すぐに横にならず、10分ほど歩く', '睡眠時間を確保する（7時間が目安）'],
    moxa: ['ashisanri', 'chukan', 'sanyinko'],
    press: ['ashisanri', 'inryosen'],
    supplements: [{ name: 'プロテイン（食事でたんぱく質が足りない場合）', why: '筋肉・血液・むくみにくい体の材料。', caution: '腎臓の病気がある人は、たんぱく質の量を医師に確認。' }],
    nutrients: ['protein', 'vitB1', 'vitB2', 'fe'],
    organs: ['脾', '肺'],
    tcm_links: [
      { label: '臓腑', text: '脾・胃（食べた物から気をつくる「後天の本」）・肺' },
      { label: '気・血・水', text: '気の不足（気虚）と、水のさばきの不足' },
      { label: '寒熱・虚実', text: '虚証（冷えに傾きやすい）' },
      { label: '五行', text: '脾＝土。色は黄、味は甘、季節は土用（梅雨）、感情は思い悩み。考えすぎは脾を傷めるとされる' },
      { label: '経絡とツボ', text: '胃経の足三里、胃の募穴の中脘、脾経の三陰交・陰陵泉' },
      { label: '治し方の方針', text: '健脾益気（胃腸を元気にして、気を補う）' },
    ],
    triggers: { teeth: 2, swollen: 2, c_pale: 2, tremor: 1, s_fatigue: 3, s_sleepy_meal: 3, s_appetite: 2, s_loose: 2, s_heavy: 1, g_b6: 2, g_b7: 2, g_undigested: 3, g_strain: 2, g_bloat_meal: 2, g_gurgle: 1, g_f_many: 1 },
  }),
  P({
    id: 'blood_def', name: '血が足りないタイプ（貧血ぎみ）', tcm_name: '血虚', summary: '体に栄養と潤いを運ぶ「血」が不足しやすい',
    tcm: '血（けつ）は体に栄養と潤いを運ぶ。不足すると舌は白っぽく薄くなり、立ちくらみ・顔色の悪さ・爪や髪のトラブルが出る。生理のある女性は不足しやすい。',
    physio: [
      '舌の色は血液の色。ヘモグロビン（鉄）が少ない貧血では、舌は白っぽくなる。',
      '鉄・ビタミンB12・葉酸が足りないと、舌の表面のつぶつぶ（乳頭）が縮んで、つるつるの舌になることがある。',
      '生理の出血で鉄は失われやすい（月経のある女性は、鉄の推奨量が高く決められている）。',
      '鉄が足りないと、だるさ・息切れ・爪の変形（スプーン状）が出やすい。',
    ],
    foods: [
      '赤身の肉・魚（かつお・まぐろ）・あさり・しじみ・卵・小松菜などの青菜で鉄を',
      'ビタミンCの多い野菜・果物と一緒に（鉄の吸収を助ける）',
      '食事中・食後すぐのお茶・コーヒーは控える（タンニンが鉄の吸収をじゃまする）',
      '葉酸はブロッコリー・枝豆・ほうれん草、ビタミンB12は魚介・卵・乳製品から',
      'たんぱく質も不足しないように（血液の材料）',
    ],
    lifestyle: ['極端な食事制限をしない', '睡眠時間を確保する', '急に立ち上がらない'],
    moxa: ['sanyinko', 'kekkai', 'ashisanri'],
    press: ['sanyinko', 'kekkai'],
    supplements: [{ name: '鉄（ヘム鉄など）', why: '赤血球（ヘモグロビン）の材料。', caution: '血液検査で不足を確かめてからが安心。とりすぎると胃腸の不調や鉄の過剰につながる。' }],
    nutrients: ['fe', 'vitB12', 'folate', 'protein', 'vitC'],
    organs: ['肝', '心', '脾'],
    tcm_links: [
      { label: '臓腑', text: '肝（血を蔵する）・心（血を巡らせる）・脾（血をつくる）' },
      { label: '気・血・水', text: '血の不足（血虚）' },
      { label: '寒熱・虚実', text: '虚証' },
      { label: '五行', text: '肝＝木（青・酸・春・怒り）、心＝火（赤・苦・夏・喜び）。爪は肝の余り、髪は血の余りとされる' },
      { label: '経絡とツボ', text: '三陰交（肝・脾・腎）、脾経の血海、胃経の足三里' },
      { label: '治し方の方針', text: '補血・健脾（血を補い、血をつくる胃腸を助ける）' },
    ],
    triggers: { c_pale: 3, thin: 3, coat_none: 2, cracks: 1, coat_peeled: 1, 'tip:pale': 1, s_dizzy: 3, s_pale_face: 2, s_nails: 2, s_period_heavy: 3, s_fatigue: 1, s_insomnia: 1, g_b1: 1 },
  }),
  P({
    id: 'stagnant_blood', name: '巡りが滞るタイプ（うっ血）', tcm_name: '瘀血', summary: '血の流れがよどみやすい',
    tcm: '血の流れがよどむと、舌は暗く紫っぽくなり、舌の裏の静脈が太くなる。決まった場所の痛み・こり・強い生理痛・塊のある経血が出やすい。',
    physio: [
      '舌の裏の静脈は、静脈の血が心臓へ戻る流れの影響を受けやすく、うっ血すると太く暗く見える。',
      '座りっぱなし・運動不足では、ふくらはぎやおしりの筋肉のポンプが働かず、下半身に血液がたまりやすい。',
      '冷えで血管が縮むと、指先や舌の色が暗くなる。',
      '血流が悪いと、筋肉に疲労物質や痛みの物質がたまりやすく、こり・痛みにつながる。',
    ],
    foods: [
      '青魚（さば・いわし・さんま）を週2〜3回（EPA・DHA）',
      '玉ねぎ・ねぎ・にら・しょうがなどの香味野菜',
      '体を冷やす飲食を控える',
      '水分を不足させない',
    ],
    lifestyle: ['30分に1回は立ち上がる', 'おしり・ふくらはぎのストレッチ、かかと上げ', '湯船につかって温める'],
    moxa: ['kekkai', 'sanyinko'],
    press: ['gokoku', 'taisho', 'shozan'],
    supplements: [{ name: 'EPA・DHA（魚の油）', why: '血液の流れやすさにかかわる。', caution: '血液をさらさらにする薬を飲んでいる人は、出血しやすくなることがあるため、医師・薬剤師に確認。' }],
    nutrients: ['vitE'],
    organs: ['肝', '心'],
    tcm_links: [
      { label: '臓腑', text: '肝（気と血の巡り）・心（血脈）' },
      { label: '気・血・水', text: '血の滞り（瘀血）。気の滞りが続くと血も滞る（気滞血瘀）' },
      { label: '寒熱・虚実', text: '実証。冷えで血が滞ることもある（寒凝血瘀）' },
      { label: '五行', text: '肝＝木・心＝火。「通じざれば則ち痛む」と考え、滞りを痛みの元とみる' },
      { label: '経絡とツボ', text: '脾経の血海・三陰交、合谷（大腸経）と太衝（肝経）の「四関」' },
      { label: '治し方の方針', text: '活血化瘀（血の巡りをよくして、滞りを流す）' },
    ],
    triggers: { c_purple: 3, spots: 3, vein_dilated: 3, vein_dark: 3, 'side:purple': 1, s_stiff: 2, s_period_clots: 3, s_sitting: 2, s_cold_limbs: 1 },
  }),
  P({
    id: 'heat', name: '熱がこもるタイプ', tcm_name: '実熱・胃熱', summary: '体に余分な熱がこもりやすい',
    tcm: '体に熱がこもると、舌は赤くなり、苔は黄色く乾きやすい。のどの渇き・便秘・口臭・イライラが出やすい。',
    physio: [
      '炎症・発熱・飲酒・辛い物で血流が増えると、舌は赤くなる。',
      '口が乾く（口呼吸・水分不足）と細菌が増え、苔が黄色く厚くなり、口臭も出やすい。喫煙・コーヒーでも色がつく。',
      '睡眠不足・ストレスで交感神経が高ぶると、体温調節や腸の動きにも影響する。',
      '便秘で便が腸に長くとどまると、口臭や肌荒れの一因になることがある。',
    ],
    foods: [
      '水をこまめに（1回コップ半分〜1杯）',
      '野菜・海藻・きのこで食物繊維を',
      'きゅうり・トマト・豆腐・緑茶など、熱をとるとされる食材',
      '辛い物・揚げ物・アルコール・甘い物を控える',
      '夜遅い食事を避ける',
    ],
    lifestyle: ['舌の掃除は、やわらかいブラシでやさしく（こすりすぎない）', '睡眠時間を確保する', '口呼吸になっていないか見直す'],
    moxa: [],
    moxa_note: '熱がこもるタイプは、お灸よりツボ押しを中心にします。',
    press: ['gokoku', 'kyokuchi', 'taisho'],
    supplements: [],
    nutrients: ['fiber', 'vitC'],
    organs: ['脾', '肺', '心'],
    tcm_links: [
      { label: '臓腑', text: '胃・大腸（便秘・口臭）、心（舌の先）' },
      { label: '気・血・水', text: 'こもった熱が潤い（津液）を消耗する' },
      { label: '寒熱・虚実', text: '熱・実証' },
      { label: '五行', text: '胃＝土（脾と表裏）、大腸＝金（肺と表裏）。苦味は熱をさますとされる' },
      { label: '経絡とツボ', text: '大腸経の合谷・曲池（熱をさます）、肝経の太衝' },
      { label: '治し方の方針', text: '清熱（熱をさます）・通便（便を通す）' },
    ],
    triggers: { c_red: 3, c_crimson: 2, coat_yellow: 3, dots: 2, tip_red: 1, coat_dry: 1, 'center:yellow': 1, s_hot: 2, s_constipation: 2, s_dry_mouth: 1, s_bad_breath: 2, s_irritable: 1, g_b1: 2, g_b2: 2, g_f_3day: 2, g_smell: 2, g_gas_smell: 2 },
  }),
  P({
    id: 'yin_def', name: '潤いが足りないタイプ（乾き）', tcm_name: '陰虚', summary: '体を潤し、冷ます力が足りない',
    tcm: '体の潤い（陰）が減ると、相対的に熱がこもる。舌は赤く、ひび割れ、苔が少なくなる。寝汗・ほてり・口の乾き・眠りの浅さが出やすい。',
    physio: [
      '唾液は舌の表面を守っている。ストレス・加齢・口呼吸・薬の副作用で唾液が減ると、舌が乾き、ひび割れや痛みが出やすい。',
      '水分が足りないと血液が濃くなり、舌は赤く見える。',
      '睡眠不足が続くと、自律神経のバランスが乱れ、ほてり・寝汗につながる。',
      '舌のひび割れは生まれつき（溝状舌）のことも多いので、前回の写真と比べて変化を見る。',
    ],
    foods: [
      '水分をこまめに（常温〜温かいもの）',
      '豆腐・豆乳・山いも・れんこん・白ごま・梨・白きくらげなど、潤いを補うとされる食材',
      '良質な油（青魚・ナッツ・オリーブオイル）',
      '辛い物・アルコール・カフェインを控える',
    ],
    lifestyle: ['寝る前のスマホを控え、睡眠時間を確保する', '口呼吸になっていないか見直す', '部屋を乾燥させない'],
    moxa: [],
    moxa_note: '潤いが足りないタイプは、お灸は控えめに。ツボ押しを中心にします。',
    press: ['taikei', 'shokai', 'sanyinko'],
    supplements: [],
    nutrients: [],
    organs: ['腎', '肺'],
    tcm_links: [
      { label: '臓腑', text: '腎（体の陰の根本）・肺と胃（潤い）・心（眠り）' },
      { label: '気・血・水', text: '陰液（体を潤し冷ます水分）の不足' },
      { label: '寒熱・虚実', text: '虚熱（潤いが足りず、相対的に熱が目立つ）' },
      { label: '五行', text: '腎＝水（黒・鹹・冬）、肺＝金（白・辛・秋・悲しみ）。白い食材は肺を潤すとされる' },
      { label: '経絡とツボ', text: '腎経の太渓・照海、三陰交' },
      { label: '治し方の方針', text: '滋陰清熱（潤いを補い、こもった熱をさます）' },
    ],
    triggers: { c_red: 2, c_crimson: 2, cracks: 3, coat_none: 3, coat_peeled: 2, coat_dry: 3, thin: 2, 'center:cracks': 1, s_night_sweat: 3, s_hot: 2, s_dry_mouth: 3, s_insomnia: 2, g_b1: 2, g_b2: 1 },
  }),
  P({
    id: 'damp', name: '胃腸に湿がたまるタイプ（べたつき）', tcm_name: '痰湿・湿熱', summary: '余分な水分や脂が胃腸にたまりやすい',
    tcm: '消化しきれない「湿」がたまると、苔が厚くべったりする。黄色ければ熱を帯びた「湿熱」。体が重い・胃もたれ・軟便が出やすい。',
    physio: [
      '苔は、舌の表面の角化した細胞・細菌・食べかすが積もったもの。甘い物・脂っこい物・アルコール・食べすぎで増えやすい。',
      'よく噛まない・あまり話さない・口が乾くと、舌の表面がこすれず苔が厚くなる。',
      '夜遅い食事や食べすぎは、胃に食べ物が長く残り、胃もたれ・口臭につながる。',
      '腸内環境の乱れは、便の状態（軟便・便秘）にも表れる。',
    ],
    foods: [
      '腹八分目。夜は寝る3時間前までに食べ終える',
      '甘い物・脂っこい物・アルコールのとりすぎを見直す',
      '食物繊維（野菜・海藻・きのこ）と発酵食品（みそ・ぬか漬け・ヨーグルト）',
      'はと麦・小豆・とうもろこしのひげ茶など、水はけを助けるとされる食材',
      'よく噛んで食べる',
    ],
    lifestyle: ['朝、やわらかいブラシで舌を奥から手前へ数回なでる', '食後に軽く歩く'],
    moxa: ['ashisanri', 'chukan', 'inryosen'],
    press: ['inryosen', 'horyu'],
    supplements: [],
    nutrients: ['fiber'],
    organs: ['脾'],
    tcm_links: [
      { label: '臓腑', text: '脾・胃（湿を嫌う）・大腸・膀胱' },
      { label: '気・血・水', text: '水の停滞（湿・痰）' },
      { label: '寒熱・虚実', text: '実証。苔が黄色ければ湿熱、白ければ寒湿' },
      { label: '五行', text: '脾＝土（黄・甘・梅雨）。甘い物や脂っこい物のとりすぎは湿を生むとされる' },
      { label: '経絡とツボ', text: '脾経の陰陵泉（水をさばく）、胃経の豊隆（痰を除く）・足三里、中脘' },
      { label: '治し方の方針', text: '健脾利湿・化痰（胃腸を助けて、余分な水と痰を出す）' },
    ],
    triggers: { coat_thick: 3, coat_greasy: 3, coat_yellow: 1, swollen: 1, 'root:thick': 2, 'root:greasy': 2, 'root:yellow': 2, s_heavy: 2, s_appetite: 2, s_loose: 2, s_bad_breath: 2, s_sleepy_meal: 1, g_mucus: 3, g_sticky: 3, g_incomplete: 2, g_smell: 1, g_gas_smell: 1, g_b6: 2, g_bloat: 1, g_gas_many: 1 },
  }),
  P({
    id: 'qi_stag', name: 'ストレスで張るタイプ', tcm_name: '気滞・肝気うっ結', summary: '気の巡りが滞り、張りや緊張が出やすい',
    tcm: '肝（かん）は気の巡りを受け持ち、ストレスの影響を受けやすい。気が滞ると、舌の縁が赤くなり、イライラ・ため息・張るような痛み・生理前の不調が出やすい。',
    physio: [
      'ストレスで交感神経が高ぶると、筋肉の緊張・浅い呼吸・食いしばりが起きやすい。',
      '食いしばりや、舌を歯に押し付けるくせがあると、舌の縁に歯のあとが残ることがある（むくみ以外の歯痕の原因）。',
      '首・肩・あごの緊張は、頭痛や肩こりにつながる。',
      '眠りが浅いと、自律神経の回復が追いつかない。',
    ],
    foods: [
      '香りのよい食材（しそ・みつば・セロリ・柑橘の皮・ハーブティー）',
      '食事の時間をなるべく一定に',
      'カフェイン・アルコールに頼りすぎない',
      'マグネシウム（海藻・大豆・ナッツ）',
    ],
    lifestyle: ['ゆっくり吐く呼吸（4秒吸って6〜8秒吐く）を1日数回', 'あごの力を抜く（上下の歯は離れているのがふつう）', '軽い運動・散歩', '寝る前の画面を控える'],
    moxa: ['taisho'],
    press: ['naikan', 'shinmon', 'gokoku', 'taisho'],
    supplements: [],
    nutrients: ['mg'],
    organs: ['肝', '脾'],
    tcm_links: [
      { label: '臓腑', text: '肝（気の巡りを整える「疏泄」）。肝が滞ると脾（胃腸）を乱す「肝脾不和」' },
      { label: '気・血・水', text: '気の滞り（気滞）' },
      { label: '寒熱・虚実', text: '実証。長引くと熱を帯びる（肝火）' },
      { label: '五行', text: '肝＝木（青・酸・春・怒り）。木が強すぎると土（脾）を抑える（木乗土）' },
      { label: '経絡とツボ', text: '肝経の太衝、心包経の内関、心経の神門、太衝と組む合谷（四関）' },
      { label: '治し方の方針', text: '疏肝理気（肝の巡りをよくして、気を通す）' },
    ],
    triggers: { side_red: 3, tip_red: 2, teeth: 1, c_red: 1, s_irritable: 3, s_stiff: 2, s_insomnia: 2, s_clench: 3, s_period_clots: 1, g_alternate: 3, g_bloat: 2, g_bloat_stress: 3, g_bloat_evening: 2, g_burp: 2, g_gas_more: 1, g_gas_many: 2, g_incomplete: 1 },
  }),
];

/** 院長の書き換え・追加を反映した見立ての一覧 */
export function mergePatterns(content: { patterns?: Record<string, TonguePatternDef>; hidden?: string[] } | null | undefined): TonguePatternDef[] {
  const over = content?.patterns ?? {};
  const hidden = new Set(content?.hidden ?? []);
  // 書き換えた見立てでも、あとから増えた項目（東洋医学の関連など）は最初の案で補う
  const base = DEFAULT_PATTERNS.map((p) => (over[p.id] ? { ...p, ...over[p.id] } : p));
  const added = Object.values(over).filter((p) => !DEFAULT_PATTERNS.some((d) => d.id === p.id));
  return [...base, ...added].filter((p) => !hidden.has(p.id));
}

// ───────── 見立ての点数 ─────────
export interface PatternScore { pattern: TonguePatternDef; score: number; max: number; pct: number; hits: string[]; tongueHits: number }

export function scorePatterns(patterns: TonguePatternDef[], findings: string[], symptoms: string[]): PatternScore[] {
  const on = new Set([...findings, ...symptoms]);
  return patterns
    .map((p) => {
      const entries = Object.entries(p.triggers);
      const max = entries.reduce((s, [, w]) => s + w, 0) || 1;
      const hitsE = entries.filter(([k]) => on.has(k));
      const score = hitsE.reduce((s, [, w]) => s + w, 0);
      return { pattern: p, score, max, pct: Math.round((score / max) * 100), hits: hitsE.sort((a, b) => b[1] - a[1]).map(([k]) => k), tongueHits: hitsE.filter(([k]) => FINDING_MAP[k] || k.includes(':')).length };
    })
    .filter((s) => s.score >= 3)
    .sort((a, b) => b.score - a.score || b.pct - a.pct);
}

/** 最初に患者さんへ出す見立て：1位と、1位の半分以上（6点以上）の点数のもの。最大3つ */
export function defaultChosen(scores: PatternScore[]): string[] {
  if (!scores.length) return [];
  const top = scores[0].score;
  return scores.filter((s, i) => i === 0 || s.score >= Math.max(6, top * 0.5)).slice(0, 3).map((s) => s.pattern.id);
}

export function labelOf(id: string): string {
  if (id.includes(':')) return zoneLabel(id);
  if (isGut(id)) return gutLabel(id);
  return FINDING_MAP[id]?.plain ?? SYMPTOM_MAP[id]?.label ?? id;
}
export const isTongueId = (id: string) => !!FINDING_MAP[id] || id.includes(':');

// ───────── 受診の目安（当てはまるときだけ出す） ─────────
export interface TongueAlert { tone: 'alert' | 'warn' | 'info'; text: string }

export function tongueAlerts(findings: string[], symptoms: string[], safety: string[]): TongueAlert[] {
  const f = new Set(findings); const s = new Set(symptoms); const h = new Set(safety);
  const out: TongueAlert[] = [];
  if (f.has('deviated')) out.push({ tone: 'alert', text: '舌が急に片方へ曲がった・ろれつが回らない・顔の片側が下がる・片方の手足に力が入らない場合は、脳卒中の可能性があるため、すぐに119番。' });
  if (f.has('c_purple') && s.has('s_breath')) out.push({ tone: 'alert', text: '唇や舌が急に紫色になり、息苦しさがある場合は、すぐに救急へ。' });
  if (f.has('ulcer')) out.push({ tone: 'warn', text: '2週間以上治らない口内炎・しこり・白や赤の斑点は、歯科・口腔外科で確認を。' });
  if (f.has('coat_none')) out.push({ tone: 'warn', text: 'つるつるの舌が続く場合は、鉄・ビタミンB12・葉酸の不足やカビ（カンジダ）がないか、内科の血液検査や歯科で確認を。' });
  if (s.has('s_urine_pain')) out.push({ tone: 'warn', text: '排尿の痛み・血尿・残尿感がある場合は、泌尿器科・内科で確認を。' });
  if (s.has('s_thirst_weight')) out.push({ tone: 'warn', text: '強いのどの渇き・尿の増加・急な体重減少は、血糖の確認のため内科へ。' });
  if ((s.has('s_edema_legs') || s.has('s_edema_face')) && (s.has('s_breath') || h.has('h_heart'))) out.push({ tone: 'warn', text: 'むくみに息切れや急な体重増加が重なる場合は、心臓・腎臓の確認のため内科へ。' });
  if (s.has('g_c_black')) out.push({ tone: 'warn', text: '黒いタールのような便は、胃や十二指腸からの出血のことがある。鉄剤など心当たりがなければ、早めに内科・消化器内科へ。' });
  if (s.has('g_c_red')) out.push({ tone: 'warn', text: '便に血が混じる・赤い場合は、痔のほか大腸からの出血のこともあるため、消化器内科・肛門科で確認を。' });
  if (s.has('g_c_white')) out.push({ tone: 'warn', text: '白っぽい・灰色の便は、胆汁の流れの異常のことがあるため、早めに内科へ。' });
  if (s.has('g_alternate') || (s.has('g_mucus') && s.has('g_c_red'))) out.push({ tone: 'info', text: '下痢と便秘のくり返しが新しく始まった・血や粘液が混じる・体重が減っている場合は、大腸の検査を消化器内科で相談。' });
  if (s.has('s_snore')) out.push({ tone: 'info', text: 'いびき・睡眠中の無呼吸は、夜間頻尿や舌の歯のあととも関係する。睡眠時無呼吸症候群の確認は、睡眠外来・耳鼻科・内科で。' });
  if ((f.has('swollen') || f.has('teeth')) && s.has('s_cold_limbs') && s.has('s_fatigue') && !h.has('h_thyroid')) out.push({ tone: 'info', text: '寒がり・だるさ・むくみ・体重増加が続く場合は、甲状腺の働きを内科で確認することも考える。' });
  return out;
}

// ───────── 持病・薬による注意（提案を絞る） ─────────
export interface SafetyEffect {
  noMoxa: boolean; // セルフお灸を出さない
  avoidPoints: Set<string>;
  blockSupp: { re: RegExp; why: string }[]; // 患者さんには出さないサプリ
  notes: { area: 'お灸・ツボ' | '食事' | 'サプリ'; text: string }[];
}

export function safetyEffects(safety: string[]): SafetyEffect {
  const h = new Set(safety);
  const notes: SafetyEffect['notes'] = [];
  const avoidPoints = new Set<string>();
  const blockSupp: SafetyEffect['blockSupp'] = [];
  let noMoxa = false;
  if (h.has('m_bp') || h.has('m_nitrate') || h.has('m_ed')) blockSupp.push({ re: /アルギニン|シトルリン/, why: '血圧の薬・狭心症の薬・ED治療薬との併用' });
  if (h.has('m_anticoag') || h.has('m_warfarin')) blockSupp.push({ re: /EPA|DHA|魚の油|ビタミンE|ナットウキナーゼ/, why: '血液をさらさらにする薬との併用' });
  if (h.has('h_kidney')) blockSupp.push({ re: /プロテイン|アルギニン|カリウム|マグネシウム/, why: '腎臓の病気' });
  if (h.has('h_pregnant')) blockSupp.push({ re: /./, why: '妊娠中' });
  if (h.has('h_numb') || h.has('h_dm')) {
    noMoxa = true;
    notes.push({ area: 'お灸・ツボ', text: '感覚が鈍いところはやけどに気づきにくいため、セルフお灸はしません。ツボ押しと、服の上からの温めにします。' });
  }
  if (h.has('h_pregnant')) {
    noMoxa = true;
    POINTS.filter((p) => p.avoidPregnancy).forEach((p) => avoidPoints.add(p.id));
    notes.push({ area: 'お灸・ツボ', text: '妊娠中は、お灸は主治医に相談してから。三陰交・合谷など妊娠中に避けるとされるツボは使いません。' });
    notes.push({ area: 'サプリ', text: '妊娠中のサプリは、主治医に相談してから。' });
  }
  if (h.has('h_skin')) notes.push({ area: 'お灸・ツボ', text: '湿疹・傷のある場所にはお灸をしません。' });
  if (h.has('h_kidney') || h.has('m_salt')) notes.push({ area: '食事', text: '腎臓の病気や医師の制限がある場合、カリウムの多い食品（黒豆・ひじき・海藻・果物）や塩分は、主治医の指示を優先します。' });
  if (h.has('h_htn') || h.has('h_heart') || h.has('m_diuretic')) notes.push({ area: '食事', text: '高血圧・心臓の病気・利尿薬がある場合、塩分を増やすことはしません。むくみ対策は塩分を控えめにし、温め・ふくらはぎの運動を中心にします。' });
  if (h.has('m_diuretic')) notes.push({ area: '食事', text: '利尿薬の種類によっては、カリウムを控えるよう言われていることがあります。主治医・薬剤師に確認します。' });
  if (h.has('m_bp') || h.has('m_nitrate') || h.has('m_ed')) notes.push({ area: 'サプリ', text: '血圧の薬・狭心症の薬（ニトロ）・ED治療薬を飲んでいる場合、アルギニン・シトルリンなど血管を広げるサプリは血圧が下がりすぎることがあるため、使う前に医師・薬剤師に確認します。' });
  if (h.has('m_anticoag')) notes.push({ area: 'サプリ', text: '血液をさらさらにする薬を飲んでいる場合、EPA・DHA、ビタミンE、ナットウキナーゼなどのサプリは出血しやすくなることがあるため、医師・薬剤師に確認します。' });
  if (h.has('m_warfarin')) notes.push({ area: '食事', text: 'ワルファリンを飲んでいる場合、納豆・青汁・クロレラは薬が効きにくくなるため控えます。' });
  if (h.has('h_dm')) notes.push({ area: '食事', text: '糖尿病がある場合、ゆず茶など砂糖の多い飲み物は控えます。' });
  if (h.has('h_thyroid')) notes.push({ area: '食事', text: '甲状腺の病気がある場合、ひじき・昆布など海藻（ヨウ素）のとりすぎに気をつけ、主治医の指示を優先します。' });
  return { noMoxa, avoidPoints, blockSupp, notes };
}

/** 患者さんに出さないサプリなら、その理由を返す */
export function suppBlocked(name: string, eff: SafetyEffect): string | null {
  return eff.blockSupp.find((b) => b.re.test(name))?.why ?? null;
}

export const PHOTO_TIPS = [
  '毎回、同じ場所・同じライト・同じ時間帯（できれば朝）で撮る。',
  '白いカード（色見本）を舌の横に入れて撮り、「白の基準」をタップすると色の補正ができる。',
  '舌は力を入れずに、まっすぐ前に出す。出している時間は数秒で（長く出すと色が変わる）。',
  '食後すぐ・歯みがきや舌みがきの直後・色の濃い飲食（コーヒー・カレー・飴）のあとは避ける。',
];

export const TONGUE_NOTE = 'この結果は、舌の見え方と体の様子から体の傾向を知り、養生につなげるための目安です。病気の診断ではありません。';

export type { NutrientKey };
