// 学習の最初の提案（2026-12-07 にネットから集めたもの）。
// 院内版は Supabase の nutri_docs（collection = tongue_learn）に同じ内容が入っている。お試し版はこの内容を画面の中だけで使う。
import type { TongueLearn } from '../types';

const T = '2026-12-07T13:50:00.000Z';
const b = { created_at: T, updated_at: T, created_by: '学習（自動）', status: 'new' as const, found_at: '2026-12-07' };

export const TONGUE_LEARN_SEED: TongueLearn[] = [
  {
    ...b, id: 'tl-20261207-teeth-osa', title: '舌の歯のあとと、睡眠時無呼吸',
    summary: '睡眠の検査を受けた160人を調べたブラジルの研究（2025年）では、約半数に舌の歯のあとがあり、歯のあとがある人は重い睡眠時無呼吸の割合がおよそ3倍だった。首まわり40cm以上と重なると、さらに強く関係していた。軽い無呼吸まで含めた全体では、はっきりした関係は出なかった。',
    kind: '観察研究', evidence: '160人・1施設（ほかにインドの1261人の研究も2025年に報告）',
    sources: [
      { title: '舌の歯のあとは重い睡眠時無呼吸の手がかりになるか（Frontiers in Sleep, 2025）', url: 'https://www.frontiersin.org/articles/10.3389/frsle.2025.1652532/full', year: '2025' },
      { title: '睡眠時無呼吸のサインとしての舌の歯のあと（Lung India, 2025）', url: 'https://pubmed.ncbi.nlm.nih.gov/40569396/', year: '2025' },
    ],
    target: { type: 'finding', id: 'teeth' },
    proposal: { field: 'physio', finding_id: 'teeth', text: '歯のあとがある人は、重い睡眠時無呼吸の割合が高いという研究がある（2025年・160人）。いびき・日中の眠気・首まわりの太さと重なるときは、睡眠の検査をすすめる手がかりにする。' },
    caution: '歯のあとだけで無呼吸とは決められない。むくみや食いしばりでも出る。',
  },
  {
    ...b, id: 'tl-20261207-tongue-clean', title: '舌みがきと口臭',
    summary: '舌の苔は口臭の主な原因の一つで、においの元は細菌がつくる硫黄を含むガス。舌ブラシや舌クリーナーを使うと、歯みがきだけより、このガスが少し減るという研究がまとめられている。ただ効果は短く、研究の数も少ないため、根拠は弱いとされている。',
    kind: '系統的レビュー', evidence: 'コクランのレビュー（2試験・40人）と、5試験をまとめたレビュー（2010年）',
    sources: [
      { title: '口臭に対する舌みがきのコクラン・レビュー（2006年）', url: 'https://pubmed.ncbi.nlm.nih.gov/16625641/', year: '2006' },
      { title: '舌の機械的な清掃と口臭・舌苔の系統的レビュー（Int J Dent Hyg, 2010）', url: 'https://pubmed.ncbi.nlm.nih.gov/20961381/', year: '2010' },
    ],
    target: { type: 'pattern', id: 'damp' },
    proposal: { field: 'lifestyle', pattern_id: 'damp', text: '舌みがきは毎朝やさしく（舌ブラシ・舌クリーナー）。口臭のガスを減らす研究があるが、効果は長続きしにくいので毎日続ける' },
    caution: 'こすりすぎると舌を傷める。',
  },
  {
    ...b, id: 'tl-20261207-geographic-psoriasis', title: '地図状舌・ひび割れ舌と乾癬',
    summary: '11の研究をまとめた分析（2019年）では、乾癬のある人は地図状舌がおよそ3.5倍多かった。一方、中国の漢民族を調べた研究（2024年）では、乾癬と強く関係していたのはひび割れ舌（溝状舌）のほうで、地図状舌とのはっきりした関係は出なかった。地域によって違う可能性がある。',
    kind: 'メタ分析・観察研究', evidence: '11研究のメタ分析と、中国の観察研究',
    sources: [
      { title: '地図状舌と乾癬の系統的レビューとメタ分析（J Oral Pathol Med, 2019）', url: 'https://doi.org/10.1111/jop.12840', year: '2019' },
      { title: '中国南西部の漢民族における乾癬と地図状舌・溝状舌（2024年）', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11551244/', year: '2024' },
    ],
    target: { type: 'finding', id: 'coat_peeled' },
    proposal: { field: 'physio', finding_id: 'coat_peeled', text: '地図状舌やひび割れ舌は、乾癬のある人に多いという研究がある。皮膚にかさかさした赤い発疹が続く人には、皮膚科での相談をすすめる手がかりにする。' },
    caution: '地図状舌の多くは心配のないもの。',
  },
  {
    ...b, id: 'tl-20261207-sublingual-bp', title: '舌の裏の静脈の太さと血圧',
    summary: '歯科の患者431人を調べたスウェーデンの研究（2015年）では、舌の裏の静脈が太く浮き出ている人は高血圧の割合がおよそ2.3倍だった。舌の裏の静脈は年齢・喫煙とも関係し、イタリアの研究（2021年）でも高血圧の程度との関係が確かめられている。',
    kind: '観察研究', evidence: '431人（2015年）ほか',
    sources: [
      { title: '舌の裏の静脈瘤と高血圧（BMC Oral Health, 2015）', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4499223', year: '2015' },
      { title: '高血圧などの危険因子と舌の裏の静脈瘤（BMC Oral Health, 2021）', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8097778/', year: '2021' },
    ],
    target: { type: 'finding', id: 'vein_dilated' },
    proposal: { field: 'physio', finding_id: 'vein_dilated', text: '舌の裏の静脈が太い人は、高血圧の割合が高いという研究がある（431人）。年齢・喫煙とも関係する。太い人には、血圧を測る習慣をすすめる。' },
  },
  {
    ...b, id: 'tl-20261207-nocturia-stockings', title: '夜間頻尿と、日中の着圧ソックス・夕方の脚上げ',
    summary: '夜に尿が増える原因の一つは、昼間に脚にたまった水分が、横になると体に戻ること。日本の小さな研究（2022年）では、日中に着圧ソックスをはいた4週間で夜間頻尿がよくなった。夕方に脚を上げることや着圧ソックスは、脚にたまる水分を減らす方法としてすすめられているが、大きな研究はまだ少ない。',
    kind: '小規模の研究・解説', evidence: '単群の試験（日本・2022年）と解説',
    sources: [
      { title: '夜間頻尿に対する着圧ソックスの単群試験（Cureus, 2022）', url: 'https://assets.cureus.com/uploads/original_article/pdf/111166/20220929-6344-uwmoc2.pdf', year: '2022' },
      { title: '高齢者の夜間頻尿の解説（MDedge）', url: 'https://www.mdedge.com/content/nocturia-elderly-wake-call/page/0/2' },
    ],
    target: { type: 'pattern', id: 'water_cold' },
    proposal: { field: 'lifestyle', pattern_id: 'water_cold', text: '脚がむくむ人は、日中に着圧ソックスをはき、夕方に脚を上げて休む（夜の尿を減らした研究がある）' },
    caution: '足の血流が悪い病気（閉塞性動脈硬化症など）・心臓の病気・皮膚が弱い人は、着圧ソックスの前に医師に相談。',
  },
  {
    ...b, id: 'tl-20261207-color-correction', title: '舌の写真の色をそろえる方法',
    summary: '舌の写真の色は、カメラや照明で大きく変わる。研究では、色見本（カラーチェッカー）を同じ条件で写し、その色のずれから写真全体を補正するのが基本で、最近はAIで補正する方法も出ている。どの方法も「同じ条件で撮る」ことが前提になっている。',
    kind: '総説・技術研究', evidence: '舌診の画像解析の総説（2023年）と技術研究',
    sources: [
      { title: '東洋医学の舌診の画像解析の総説（2023年）', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10388765', year: '2023' },
      { title: '遠隔の舌診と色補正の課題（Dr. Tongue, 2025）', url: 'https://arxiv.org/pdf/2501.03053', year: '2025' },
      { title: 'AIによる舌の画像の色補正（J Imaging, 2025）', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12653713/', year: '2025' },
    ],
    target: { type: 'general' },
    proposal: { field: 'note', text: '色の比較は、同じ場所・同じライト・白いカード（できれば色見本カード）を続けたときだけ意味がある。条件が違う写真どうしは、色ではなく形・苔の厚さ・部位で比べる。' },
  },
  {
    ...b, id: 'tl-20261207-coating-microbiome', title: '苔の種類と、舌にすむ細菌',
    summary: '中国の研究（2012年）では、白くべったりした苔（寒証）と黄色く厚い苔（熱証）で、苔にすむ細菌の種類がはっきり分かれていた。成人158人を調べた研究（2022年）でも、薄い白・薄い黄・白くべったり・黄色くべったりの4種類で細菌の組み合わせが違い、東洋医学での苔の意味と細菌の働きが合っていたと報告されている。',
    kind: '観察研究', evidence: '胃炎の19人と健康な8人（2012年）、成人158人（2022年）',
    sources: [
      { title: '次世代シーケンスと舌診で見た舌苔の細菌（Sci Rep, 2012）', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3515809', year: '2012' },
      { title: '成人の舌苔の種類ごとの細菌の特徴（BMC Microbiology, 2022）', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9461261/', year: '2022' },
    ],
    target: { type: 'pattern', id: 'damp' },
    proposal: { field: 'physio', pattern_id: 'damp', text: '苔の色や厚さが違うと、苔にすむ細菌の種類も違うという研究がある（白くべったりの苔と黄色く厚い苔で細菌が分かれた）。東洋医学の苔の見分けは、口の中の細菌の違いとしても説明できる可能性がある。' },
  },
  {
    ...b, id: 'tl-20261207-shiguan-cold', title: '合谷・太衝・三陰交への鍼と、手足の冷え',
    summary: '手足の冷えに悩む女性72人を3つに分けた韓国の比較試験（2024年）では、合谷・太衝・三陰交・外関への鍼と電気鍼で、冷えのつらさが何もしない群より軽くなった。終わって4週間後も、電気鍼では足の冷えの改善が残っていた。ただし手足の皮膚温の差は、群の間ではっきりしなかった。',
    kind: 'ランダム化比較試験', evidence: '72人・3群',
    sources: [
      { title: '手足の冷えに対する電気鍼と鍼の比較試験（PLOS ONE, 2024）', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11559979/', year: '2024' },
    ],
    target: { type: 'pattern', id: 'stagnant_blood' },
    proposal: { field: 'tcm_links', pattern_id: 'stagnant_blood', label: '研究', text: '合谷・太衝（四関）と三陰交への鍼で、手足の冷えのつらさが軽くなった比較試験がある（2024年・72人）。セルフお灸やツボ押しで同じ効果があるかは、まだ確かめられていない' },
    caution: '鍼の研究で、セルフお灸・ツボ押しの研究ではない。院内で鍼をするには、はり師の免許が必要。',
  },
];
