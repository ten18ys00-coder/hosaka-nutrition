// 舌のイラスト（見分け方の見本）・部位の地図・撮り方の見本・便の形のアイコン
// 実在の写真は使わず、色と形の特徴だけを描いた見本。実際の色は照明やカメラで変わる。
import React from 'react';
import { KANNETSU_STEPS, ZONES, ZONE_SIGNS, type ZoneId } from '../data/tongue';

// ───────── 舌のイラスト ─────────
const BODY = { normal: '#e8959b', pale: '#f3cbc7', red: '#dc4c58', crimson: '#a51f37', purple: '#9b6a92', bluepurple: '#b3a0c8', palepink: '#efb4b4', redcrimson: '#c2303f', verypale: '#f8e4e0' };
const COAT = { white: '#ffffff', thick: '#f6f2ea', yellow: '#e8cd6a', gray: '#7a746c' };

interface Spec {
  body: keyof typeof BODY;
  w: number; // 半分の幅
  coat: { color: keyof typeof COAT; op: number; dots?: boolean; greasy?: boolean; peeled?: boolean; dry?: boolean } | null;
  teeth?: boolean; cracks?: boolean; dots?: boolean; spots?: boolean; tipRed?: boolean; sideRed?: boolean; gloss?: boolean; wet?: boolean;
  under?: 'normal' | 'dilated' | 'dark'; rotate?: number; tremor?: boolean; ulcer?: boolean;
}
const BASE: Spec = { body: 'normal', w: 32, coat: { color: 'white', op: 0.45 } };

export const FINDING_ART: Record<string, Partial<Spec>> = {
  c_normal: {}, c_pale: { body: 'pale' }, c_red: { body: 'red', coat: { color: 'white', op: 0.3 } }, c_crimson: { body: 'crimson', coat: null, gloss: true }, c_purple: { body: 'purple' },
  tip_red: { tipRed: true }, side_red: { sideRed: true }, spots: { spots: true },
  teeth: { teeth: true, w: 36 }, swollen: { w: 40, body: 'pale' }, thin: { w: 24 }, cracks: { cracks: true, coat: { color: 'white', op: 0.25 } }, dots: { dots: true, coat: { color: 'white', op: 0.3 } },
  coat_normal: {}, coat_thick: { coat: { color: 'thick', op: 0.92, dots: true } }, coat_yellow: { coat: { color: 'yellow', op: 0.85, dots: true } },
  coat_greasy: { coat: { color: 'thick', op: 0.9, greasy: true }, gloss: true }, coat_wet: { coat: { color: 'white', op: 0.5 }, wet: true, gloss: true },
  coat_dry: { coat: { color: 'thick', op: 0.75, dry: true } }, coat_peeled: { coat: { color: 'thick', op: 0.85, peeled: true } },
  coat_none: { coat: null, gloss: true, body: 'red' }, coat_gray: { coat: { color: 'gray', op: 0.85, dots: true } },
  vein_dilated: { under: 'dilated' }, vein_dark: { under: 'dark' },
  tremor: { tremor: true }, deviated: { rotate: 16 }, ulcer: { ulcer: true },
  // 寒熱のものさし
  kn0: { body: 'verypale', w: 37, coat: { color: 'thick', op: 0.85 }, wet: true },
  kn1: { body: 'pale', w: 35, coat: { color: 'white', op: 0.65 }, wet: true },
  kn2: { body: 'palepink', w: 34, coat: { color: 'white', op: 0.55 } },
  kn3: {},
  kn4: { body: 'red', coat: { color: 'white', op: 0.3 } },
  kn5: { body: 'redcrimson', coat: { color: 'yellow', op: 0.35 } },
  kn6: { body: 'crimson', w: 30, coat: null, gloss: true, cracks: true },
};

function outline(w: number) {
  return `M ${50 - w} 12 C ${50 - w} 4, ${50 + w} 4, ${50 + w} 12 L ${50 + w + 1} 60 C ${50 + w + 1} 92, ${50 + w * 0.55} 108, 50 108 C ${50 - w * 0.55} 108, ${50 - w - 1} 92, ${50 - w - 1} 60 Z`;
}

export function TongueIllust({ id, size = 64, title }: { id: string; size?: number; title?: string }) {
  const s: Spec = { ...BASE, ...(FINDING_ART[id] ?? {}) };
  const uid = React.useId().replace(/:/g, '');
  const w = s.w;
  const body = BODY[s.body];
  const clip = `cl${uid}`;
  return (
    <svg viewBox="0 0 100 114" width={size} height={size * 1.14} role="img" aria-label={title ?? '舌の見本'} style={{ display: 'block', flexShrink: 0 }}>
      <defs>
        <clipPath id={clip}><path d={outline(w)} /></clipPath>
        <radialGradient id={`tip${uid}`} cx="50%" cy="100%" r="45%"><stop offset="0%" stopColor="#c81e3a" stopOpacity="0.85" /><stop offset="100%" stopColor="#c81e3a" stopOpacity="0" /></radialGradient>
      </defs>
      <g transform={s.rotate ? `rotate(${s.rotate} 50 12)` : undefined}>
        {s.under ? (
          <g>
            <path d={outline(w)} fill="#e7a0b0" stroke="#b46a78" strokeWidth="1.2" />
            <path d="M50 30 L50 104" stroke="#c57b8c" strokeWidth="1.5" />
            {s.under === 'normal' && <><path d="M42 40 L41 78" stroke="#8d7fb3" strokeWidth="1.6" fill="none" /><path d="M58 40 L59 78" stroke="#8d7fb3" strokeWidth="1.6" fill="none" /></>}
            {s.under !== 'normal' && (
              <>
                <path d="M41 22 C 36 34, 46 44, 39 56 S 44 80, 38 98" stroke={s.under === 'dark' ? '#3e1745' : '#5b2a6a'} strokeWidth={s.under === 'dark' ? 4.5 : 4} fill="none" strokeLinecap="round" />
                <path d="M59 22 C 64 34, 54 44, 61 56 S 56 80, 62 98" stroke={s.under === 'dark' ? '#3e1745' : '#5b2a6a'} strokeWidth={s.under === 'dark' ? 4.5 : 4} fill="none" strokeLinecap="round" />
              </>
            )}
          </g>
        ) : (
          <g>
            <path d={outline(w)} fill={body} stroke="#b05f66" strokeWidth="1.2" />
            <g clipPath={`url(#${clip})`}>
              {s.sideRed && <><rect x={50 - w - 2} y="25" width="9" height="70" fill="#cc2b40" opacity="0.7" /><rect x={50 + w - 7} y="25" width="9" height="70" fill="#cc2b40" opacity="0.7" /></>}
              {s.tipRed && <ellipse cx="50" cy="106" rx={w} ry="22" fill={`url(#tip${uid})`} />}
              {s.coat && (
                <g opacity={s.coat.op}>
                  <ellipse cx="50" cy="46" rx={w * 0.66} ry="36" fill={COAT[s.coat.color]} />
                  {s.coat.dots && Array.from({ length: 70 }, (_, i) => {
                    const a = (i * 137.5 * Math.PI) / 180; const r = Math.sqrt(i / 70);
                    return <circle key={i} cx={50 + Math.cos(a) * r * w * 0.6} cy={46 + Math.sin(a) * r * 33} r="1.3" fill={s.coat!.color === 'gray' ? '#4b4640' : s.coat!.color === 'yellow' ? '#c9a83c' : '#e7e0d3'} />;
                  })}
                  {s.coat.dry && Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${36 + i * 3.5} ${24 + (i % 3) * 14} l2 6 l-3 5`} stroke="#c9bfae" strokeWidth="0.9" fill="none" />)}
                </g>
              )}
              {s.coat?.peeled && (
                <g>
                  <path d={`M ${50 - w * 0.5} 36 c 8 -6 16 2 12 10 c -4 8 -16 6 -14 -2 z`} fill={body} stroke="#fff" strokeWidth="1.2" />
                  <path d={`M ${54} 52 c 10 -4 14 8 6 13 c -7 4 -14 -2 -10 -9 z`} fill={body} stroke="#fff" strokeWidth="1.2" />
                  <path d={`M ${42} 62 c 5 -3 9 3 5 7 c -4 3 -8 -1 -5 -7 z`} fill={body} stroke="#fff" strokeWidth="1.2" />
                </g>
              )}
              {s.coat?.greasy && <><path d={`M${50 - w * 0.4} 30 q 10 -6 20 0`} stroke="#fff" strokeWidth="2.4" fill="none" opacity="0.9" /><path d={`M${50 - w * 0.3} 52 q 8 -4 16 0`} stroke="#fff" strokeWidth="2" fill="none" opacity="0.8" /></>}
              {s.cracks && <path d="M50 24 L50 80 M50 38 L41 46 M50 50 L60 58 M50 62 L43 70 M50 34 L57 40" stroke="#8c2f3a" strokeWidth="1.6" fill="none" strokeLinecap="round" />}
              {s.dots && Array.from({ length: 22 }, (_, i) => {
                const a = (i * 137.5 * Math.PI) / 180; const r = Math.sqrt((i + 0.5) / 22);
                return <circle key={i} cx={50 + Math.cos(a) * r * w * 0.75} cy={88 + Math.sin(a) * r * 14} r="1.7" fill="#8e0b22" />;
              })}
              {s.spots && [[50 - w + 7, 48], [50 - w + 6, 66], [50 + w - 7, 56], [50 + w - 8, 76]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.6" fill="#4d2147" />)}
              {s.gloss && <path d={`M${50 - w * 0.5} 70 q 8 -14 16 -22`} stroke="#fff" strokeWidth="3" fill="none" opacity="0.75" strokeLinecap="round" />}
              {s.wet && [[60, 30], [40, 74], [62, 80]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="2.4" ry="1.6" fill="#fff" opacity="0.9" />)}
              {s.ulcer && <><circle cx={50 + w - 12} cy="70" r="5" fill="#fff8e6" stroke="#d23a4a" strokeWidth="2" /></>}
            </g>
            <path d="M50 22 L50 72" stroke="#00000022" strokeWidth="1.2" />
            {s.teeth && (
              <g clipPath={`url(#${clip})`}>
                {Array.from({ length: 6 }, (_, i) => (
                  <React.Fragment key={i}>
                    <circle cx={50 - w - 1.5} cy={34 + i * 9.5} r="5.2" fill="#fff" stroke="#b05f66" strokeWidth="1.1" />
                    <circle cx={50 + w + 1.5} cy={34 + i * 9.5} r="5.2" fill="#fff" stroke="#b05f66" strokeWidth="1.1" />
                  </React.Fragment>
                ))}
              </g>
            )}
          </g>
        )}
        {s.tremor && <><path d="M8 40 q -4 8 0 16 M8 62 q -4 8 0 16" stroke="#7f9f8c" strokeWidth="2" fill="none" /><path d="M92 40 q 4 8 0 16 M92 62 q 4 8 0 16" stroke="#7f9f8c" strokeWidth="2" fill="none" /></>}
      </g>
    </svg>
  );
}

// ───────── 舌の部位の地図 ─────────
const MAP_W = 40;
function zonePath(z: ZoneId): string {
  if (z === 'root') return `M0 0 H100 V34 H0 Z`;
  if (z === 'tip') return `M0 80 H100 V114 H0 Z`;
  if (z === 'side') return `M0 34 H${50 - MAP_W * 0.5} V80 H0 Z M${50 + MAP_W * 0.5} 34 H100 V80 H${50 + MAP_W * 0.5} Z`;
  return `M${50 - MAP_W * 0.5} 34 H${50 + MAP_W * 0.5} V80 H${50 - MAP_W * 0.5} Z`; // center
}

export function TongueZoneMap({ zones, active, onSelect, size = 220 }: { zones: Record<string, string[]>; active?: ZoneId | null; onSelect?: (z: ZoneId) => void; size?: number }) {
  const uid = React.useId().replace(/:/g, '');
  const pos: Record<ZoneId, [number, number]> = { root: [50, 22], center: [50, 58], tip: [50, 96], side: [50 - MAP_W + 8, 58] };
  return (
    <svg viewBox="0 0 100 114" width={size} height={size * 1.14} role="group" aria-label="舌の部位" style={{ display: 'block', margin: '0 auto', maxWidth: '100%', height: 'auto' }}>
      <defs><clipPath id={`zm${uid}`}><path d={outline(MAP_W)} /></clipPath></defs>
      <path d={outline(MAP_W)} fill={BODY.normal} />
      <g clipPath={`url(#zm${uid})`}>
        {ZONES.map((z) => {
          const n = zones[z.id]?.length ?? 0;
          const on = active === z.id;
          return (
            <path key={z.id} d={zonePath(z.id)} role={onSelect ? 'button' : undefined} aria-label={`${z.label}${n ? `（${n}つ選択）` : ''}`}
              tabIndex={onSelect ? 0 : undefined} onClick={() => onSelect?.(z.id)} onKeyDown={(e) => { if (onSelect && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onSelect(z.id); } }}
              fill={on ? '#214d3d' : n ? '#f0b44c' : '#ffffff'} fillOpacity={on ? 0.78 : n ? 0.55 : 0.08}
              stroke="#ffffff" strokeWidth="1" style={{ cursor: onSelect ? 'pointer' : 'default' }} />
          );
        })}
      </g>
      <path d={outline(MAP_W)} fill="none" stroke="#b05f66" strokeWidth="1.2" />
      {ZONES.map((z) => {
        const [x, y] = pos[z.id];
        const n = zones[z.id]?.length ?? 0;
        return (
          <g key={z.id} pointerEvents="none">
            <text x={x} y={y} textAnchor="middle" fontSize="6.4" fontWeight="700" fill={active === z.id ? '#fff' : '#3b2226'}>{z.short.replace('舌の', '')}</text>
            {n > 0 && <text x={x} y={y + 7.5} textAnchor="middle" fontSize="5.4" fill={active === z.id ? '#fff' : '#7a3b10'}>{n}つ</text>}
          </g>
        );
      })}
      {/* 反対側の縁にもラベル */}
      <text x={50 + MAP_W - 8} y={58} textAnchor="middle" fontSize="6.4" fontWeight="700" fill={active === 'side' ? '#fff' : '#3b2226'} pointerEvents="none">縁</text>
    </svg>
  );
}

export function zoneSummary(zones: Record<string, string[]> | undefined): { zone: (typeof ZONES)[number]; signs: string[] }[] {
  return ZONES.filter((z) => (zones?.[z.id]?.length ?? 0) > 0).map((z) => ({ zone: z, signs: (zones![z.id] ?? []).map((s) => ZONE_SIGNS[s] ?? s) }));
}

// ───────── 撮り方の見本 ─────────
function Face({ children, bad }: { children?: React.ReactNode; bad?: boolean }) {
  return (
    <g>
      <ellipse cx="60" cy="54" rx="34" ry="40" fill="#f3e0cf" stroke="#c9ad93" />
      <path d="M26 44 C 26 16, 94 16, 94 44 C 90 26, 30 26, 26 44 Z" fill="#4a3b31" />
      <circle cx="47" cy="48" r="2.6" fill="#3b2f2a" /><circle cx="73" cy="48" r="2.6" fill="#3b2f2a" />
      <path d="M44 70 Q 60 64 76 70 Q 74 80 60 81 Q 46 80 44 70 Z" fill="#7b2f36" />
      {children}
      {bad !== undefined && (bad
        ? <g><circle cx="104" cy="14" r="11" fill="#fff" stroke="#c0392b" strokeWidth="2" /><path d="M98 8 L110 20 M110 8 L98 20" stroke="#c0392b" strokeWidth="3" strokeLinecap="round" /></g>
        : <g><circle cx="104" cy="14" r="11" fill="#fff" stroke="#1f7a4d" strokeWidth="2" /><circle cx="104" cy="14" r="6" fill="none" stroke="#1f7a4d" strokeWidth="3" /></g>)}
    </g>
  );
}
const TONGUE_OUT = <path d="M50 72 C 50 70, 70 70, 70 72 L 71 92 C 71 102, 49 102, 49 92 Z" fill="#e8959b" stroke="#b05f66" />;

const GUIDES: { ok: boolean; title: string; text: string; art: React.ReactNode }[] = [
  { ok: true, title: '正面から、明るい場所で', text: 'スマホを口の高さに。毎回同じ場所・同じライトで。', art: <><Face bad={false}>{TONGUE_OUT}</Face><g transform="translate(2 4)"><circle cx="10" cy="10" r="6" fill="#f5c542" />{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <line key={a} x1={10 + Math.cos(a * Math.PI / 180) * 8} y1={10 + Math.sin(a * Math.PI / 180) * 8} x2={10 + Math.cos(a * Math.PI / 180) * 11} y2={10 + Math.sin(a * Math.PI / 180) * 11} stroke="#f5c542" strokeWidth="1.6" />)}</g></> },
  { ok: true, title: '白いカードを口の横に', text: '白い紙やカードを一緒に写すと、色の補正ができます。', art: <><Face bad={false}>{TONGUE_OUT}</Face><rect x="78" y="76" width="26" height="18" rx="2" fill="#fff" stroke="#9aa5a0" /><text x="91" y="88" fontSize="7" textAnchor="middle" fill="#5b6863">白</text></> },
  { ok: true, title: '力を抜いて、まっすぐ前に', text: '舌は平らに出し、出すのは数秒だけ（長く出すと色が変わる）。', art: <Face bad={false}>{TONGUE_OUT}</Face> },
  { ok: true, title: '舌の裏は、舌先を上あごに', text: '口を大きく開け、舌先を上の前歯の裏につけて、裏の静脈を写します。', art: <Face bad={false}><path d="M46 70 Q 60 62 74 70 L 72 84 Q 60 90 48 84 Z" fill="#e7a0b0" stroke="#b46a78" /><path d="M55 72 L55 84 M65 72 L65 84" stroke="#6a4b8a" strokeWidth="1.6" /></Face> },
  { ok: false, title: '舌に力が入って細くとがる', text: '形と色が変わり、むくみや歯のあとが分かりにくくなります。', art: <Face bad={true}><path d="M56 72 L64 72 L60 100 Z" fill="#d8707a" stroke="#b05f66" /></Face> },
  { ok: false, title: '暗い・ななめ・近すぎ・ブレ', text: '色が正しく写りません。フラッシュも白っぽく写るので使いません。', art: <g opacity="0.55"><Face bad={true}>{TONGUE_OUT}</Face><rect x="0" y="0" width="120" height="110" fill="#1d2925" opacity="0.35" /></g> },
  { ok: false, title: '食後すぐ・歯みがきの直後', text: 'コーヒー・カレー・飴などのあとは色がつきます。舌みがきの直後は苔が取れています。', art: <><Face bad={true}><path d="M50 72 C 50 70, 70 70, 70 72 L 71 92 C 71 102, 49 102, 49 92 Z" fill="#c48a5a" stroke="#8a5a2b" /></Face><g transform="translate(4 70)"><path d="M0 8 H18 V26 Q 18 32 9 32 Q 0 32 0 26 Z" fill="#fff" stroke="#8a5a2b" /><path d="M18 12 q 7 2 0 10" stroke="#8a5a2b" fill="none" /><rect x="2" y="10" width="14" height="5" fill="#6b3f1f" /></g></> },
];

export function PhotoGuide({ compact }: { compact?: boolean }) {
  return (
    <div className={compact ? 'grid grid-cols-2 gap-2 sm:grid-cols-4' : 'grid grid-cols-2 gap-3 sm:grid-cols-4'}>
      {GUIDES.map((g) => (
        <figure key={g.title} className={`m-0 rounded-xl border px-2 py-2 ${g.ok ? 'border-emerald-200 bg-emerald-50/40' : 'border-rose-200 bg-rose-50/40'}`}>
          <svg viewBox="0 0 120 110" style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label={`${g.ok ? 'よい例' : 'よくない例'}：${g.title}`}>{g.art}</svg>
          <figcaption className="mt-1 text-[12px] leading-snug">
            <b className={g.ok ? 'text-emerald-800' : 'text-rose-800'}>{g.ok ? '○ ' : '× '}{g.title}</b>
            {!compact && <span className="mt-0.5 block text-muted">{g.text}</span>}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

// ───────── 便の形のアイコン（ブリストル便形状スケール） ─────────
export function BristolIcon({ type, size = 44 }: { type: number; size?: number }) {
  const c = '#8a5a2b', d = '#6b4320';
  const art: Record<number, React.ReactNode> = {
    1: <>{[[14, 18], [26, 14], [38, 20], [50, 15], [22, 26], [44, 27]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill={c} stroke={d} />)}</>,
    2: <path d="M8 20 C 8 10, 16 10, 20 13 C 24 8, 32 8, 36 13 C 40 8, 50 9, 52 16 C 56 24, 48 29, 40 26 C 34 30, 26 30, 20 26 C 12 30, 6 26, 8 20 Z" fill={c} stroke={d} />,
    3: <><path d="M6 20 C 6 12, 14 11, 30 11 C 46 11, 56 12, 56 20 C 56 28, 46 29, 30 29 C 14 29, 6 28, 6 20 Z" fill={c} stroke={d} /><path d="M16 12 l2 6 M28 12 l-2 5 M40 12 l2 6 M22 28 l2 -5 M36 28 l-1 -5 M48 27 l2 -5" stroke={d} strokeWidth="1.2" /></>,
    4: <path d="M6 22 C 10 12, 22 12, 30 18 C 38 24, 50 24, 56 14 C 58 22, 50 30, 40 29 C 30 28, 24 22, 16 24 C 10 26, 8 28, 6 22 Z" fill={c} stroke={d} />,
    5: <>{[[14, 20, 8, 6], [32, 18, 9, 7], [49, 21, 7, 6]].map(([x, y, rx, ry], i) => <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill={c} stroke={d} />)}</>,
    6: <path d="M6 24 C 8 16, 14 20, 18 15 C 22 10, 28 18, 32 13 C 36 9, 42 17, 46 13 C 52 10, 58 18, 56 24 C 52 30, 10 31, 6 24 Z" fill={c} stroke={d} strokeDasharray="2 1.5" />,
    7: <path d="M4 24 C 10 18, 20 22, 30 19 C 40 16, 50 22, 58 20 C 60 26, 50 30, 30 30 C 12 30, 2 29, 4 24 Z" fill="#a8763f" stroke={d} opacity="0.85" />,
  };
  return <svg viewBox="0 0 62 36" width={size} height={size * 0.58} role="img" aria-label={`${type}型`} style={{ display: 'block' }}>{art[type]}</svg>;
}

// ───────── 寒熱のものさし ─────────
export function KanNetsuScale({ pos, colorPos, label, detail, compact }: { pos: number | null; colorPos?: number | null; label?: string; detail?: string; compact?: boolean }) {
  const pct = (p: number) => ((p + 3) / 6) * 100;
  return (
    <div>
      <div className="grid grid-cols-7 items-start gap-0.5">
        {KANNETSU_STEPS.map((s) => (
          <div key={s.pos} className="flex flex-col items-center text-center">
            <TongueIllust id={s.art} size={compact ? 30 : 40} title={`${s.label}の見本`} />
            <span className="mt-0.5 text-[10.5px] font-bold leading-tight text-ink">{s.label}</span>
            {!compact && <span className="text-[9.5px] leading-tight text-muted">{s.sub}</span>}
          </div>
        ))}
      </div>
      <div className="relative mt-3 h-3 rounded-full" style={{ background: 'linear-gradient(90deg,#2f63d6 0%,#9cb7f0 30%,#ffffff 50%,#f5a58f 70%,#e0442b 100%)' }}>
        {pos != null && (
          <span className="absolute -top-2.5 -translate-x-1/2" style={{ left: `${pct(pos)}%` }} aria-label="所見から見た位置">
            <svg width="18" height="16" viewBox="0 0 18 16"><path d="M9 16 L1 2 H17 Z" fill="#1d2925" stroke="#fff" strokeWidth="1.5" /></svg>
          </span>
        )}
        {colorPos != null && (
          <span className="absolute top-2.5 -translate-x-1/2" style={{ left: `${pct(colorPos)}%` }} aria-label="写真の色から見た位置">
            <svg width="16" height="14" viewBox="0 0 16 14"><path d="M8 0 L15 13 H1 Z" fill="#fff" stroke="#7a4a10" strokeWidth="1.5" /></svg>
          </span>
        )}
      </div>
      <div className="mt-3 flex justify-between text-[11.5px] font-bold">
        <span className="text-[#2f63d6]">← 寒（体の冷え）</span><span className="text-muted">正常</span><span className="text-[#c4381f]">熱（こもる熱・潤い不足）→</span>
      </div>
      {(label || detail) && (
        <p className="mt-1.5 text-[13.5px]"><b>▼ {label}</b>{detail && <span className="ml-1">{detail}</span>}{colorPos != null && <span className="ml-1 text-[12px] text-muted">（△は写真の色からの目安）</span>}</p>
      )}
    </div>
  );
}
