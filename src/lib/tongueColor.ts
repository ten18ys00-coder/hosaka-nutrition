// 舌の写真の色を数値にする（白の基準で補正 → L*a*b*）。
// 照明・カメラで色は大きく変わるため、数値は「同じ条件で撮った前回との比較」と「候補の目安」に使う。
import type { TongueSample } from '../types';

export type RGB = [number, number, number];

/** 白の基準（白いカード）を 242 に合わせるように、色ごとに補正する */
export function correct(rgb: RGB, white: RGB | null): RGB {
  if (!white) return rgb;
  const target = 242;
  return rgb.map((v, i) => Math.max(0, Math.min(255, (v * target) / Math.max(20, white[i])))) as RGB;
}

function lin(c: number) {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

/** sRGB（D65）→ CIE L*a*b* */
export function toLab([r, g, b]: RGB): [number, number, number] {
  const R = lin(r), G = lin(g), B = lin(b);
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047;
  const Y = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  const Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(X), fy = f(Y), fz = f(Z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export interface ColorReading {
  kind: 'body' | 'coat';
  rgb: RGB; // 補正後
  L: number; a: number; b: number; C: number; h: number;
}

export function avg(xs: RGB[]): RGB | null {
  if (!xs.length) return null;
  const s = xs.reduce((p, c) => [p[0] + c[0], p[1] + c[1], p[2] + c[2]] as RGB, [0, 0, 0] as RGB);
  return [s[0] / xs.length, s[1] / xs.length, s[2] / xs.length];
}

export function readColors(samples: TongueSample[]): { white: RGB | null; body: ColorReading | null; coat: ColorReading | null } {
  const white = avg(samples.filter((s) => s.kind === 'white').map((s) => s.rgb));
  const mk = (kind: 'body' | 'coat'): ColorReading | null => {
    const raw = avg(samples.filter((s) => s.kind === kind).map((s) => s.rgb));
    if (!raw) return null;
    const rgb = correct(raw, white);
    const [L, a, b] = toLab(rgb);
    const C = Math.hypot(a, b);
    let h = (Math.atan2(b, a) * 180) / Math.PI;
    if (h < 0) h += 360;
    return { kind, rgb, L, a, b, C, h };
  };
  return { white, body: mk('body'), coat: mk('coat') };
}

/** 舌の本体の色の候補（目安）。最終的な判断は目で見て選ぶ。
 *  しきい値は、寒熱の順に並べた舌の見本表（院長提供、2026-12-07）を白で補正して測った値で合わせた：
 *  淡白＝赤み6〜18・明るさ83〜87／淡紅〜紅＝赤み約35・明るさ71〜75／絳＝明るさ約62・黄み約19（色合いが橙寄り）。
 *  見本表では淡紅と紅の色の差が小さいため、紅は赤みがかなり強いときだけ候補にする。 */
export function bodyCandidate(r: ColorReading | null): { id: string; label: string } | null {
  if (!r) return null;
  if (r.L < 66 && r.b >= 12) return { id: 'c_crimson', label: '深い赤（絳）' };
  if ((r.h >= 330 || r.h < 2) && r.L < 66) return { id: 'c_purple', label: '紫っぽい・暗い' };
  if (r.a < 22 && r.L >= 70) return { id: 'c_pale', label: '白っぽい' };
  if (r.a >= 40) return { id: 'c_red', label: '赤い' };
  return { id: 'c_normal', label: 'うすいピンク' };
}

/** 写真の色から見た寒熱の位置（-3 寒 〜 +3 熱）。目安 */
export function colorHeat(r: ColorReading | null): number | null {
  if (!r) return null;
  if (r.L < 66 && r.b >= 12) return 3;
  if ((r.h >= 330 || r.h < 2) && r.L < 66) return -3;
  if (r.a < 12) return -2.5;
  if (r.a < 22) return -1.5;
  if (r.a < 28) return -0.5;
  if (r.a < 40) return 0;
  return 1.5;
}

/** 苔の色の候補（目安） */
export function coatCandidate(r: ColorReading | null): { id: string; label: string } | null {
  if (!r) return null;
  if (r.L < 42 && r.C < 16) return { id: 'coat_gray', label: '灰色・黒っぽい' };
  if (r.b > 16 && r.h > 55 && r.h < 110) return { id: 'coat_yellow', label: '黄色い' };
  return { id: 'coat_normal', label: '白い' };
}

export const rgbCss = (c: RGB) => `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
