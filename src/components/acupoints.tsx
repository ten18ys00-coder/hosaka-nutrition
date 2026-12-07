// ツボの位置のイラスト（簡略図）。位置の目安で、実際は「探し方」の文と指で確かめる。
import React from 'react';
import { POINTS, POINT_MAP, VIEW_LABEL, type Acupoint, type PointView } from '../data/tongue';

const SKIN = '#f3e6d8';
const EDGE = '#b39a82';
const GUIDE = '#cdb9a5';

function Base({ view }: { view: PointView }) {
  const body = { fill: SKIN, stroke: EDGE, strokeWidth: 1.6, strokeLinejoin: 'round' as const };
  const guide = { fill: 'none', stroke: GUIDE, strokeWidth: 1.2 };
  const txt = { fontSize: 9, fill: '#8a7764' };
  switch (view) {
    case 'leg_in':
      return (
        <g>
          <path {...body} d="M60 0 C58 20 56 34 56 44 C54 56 60 66 68 74 C74 120 82 170 88 205 C70 214 44 222 22 230 C12 234 10 246 20 250 L118 251 C130 250 136 240 130 228 C124 220 120 212 119 200 C118 186 116 176 120 160 C132 136 142 112 138 92 C136 80 132 72 132 62 C134 40 138 20 140 0 Z" />
          <ellipse cx="62" cy="46" rx="8" ry="12" fill="#ead8c5" stroke={GUIDE} />
          <path {...guide} strokeDasharray="3 3" d="M76 80 L92 200" />
          <circle cx="100" cy="212" r="7" fill="#ead8c5" stroke={EDGE} />
          <text x="40" y="140" {...txt}>すねの骨</text>
          <text x="80" y="246" {...txt}>内くるぶし</text>
        </g>
      );
    case 'leg_front':
      return (
        <g>
          <path {...body} d="M70 0 C68 30 66 45 70 60 C66 90 72 150 82 210 C80 225 76 236 78 246 L132 250 C134 238 130 224 128 210 C134 160 142 100 136 64 C140 44 140 20 138 0 Z" />
          <ellipse cx="102" cy="44" rx="14" ry="16" fill="#ead8c5" stroke={GUIDE} />
          <path {...guide} strokeDasharray="3 3" d="M100 70 L100 212" />
          <circle cx="126" cy="214" r="6" fill="#ead8c5" stroke={EDGE} />
          <text x="40" y="150" {...txt}>すね</text>
          <text x="136" y="236" {...txt}>外くるぶし</text>
        </g>
      );
    case 'leg_back':
      return (
        <g>
          <path {...body} d="M66 0 C64 20 62 30 64 40 C56 70 54 100 70 130 C78 150 86 180 88 210 C86 228 84 240 90 252 L112 252 C118 240 116 228 114 210 C116 180 122 150 130 130 C146 100 144 70 136 40 C138 30 136 20 134 0 Z" />
          <path {...guide} d="M64 40 L136 40" />
          <path {...guide} d="M70 60 C76 100 90 130 100 138 C110 130 124 100 130 60" />
          <text x="22" y="44" {...txt}>ひざ裏</text>
          <text x="20" y="246" {...txt}>かかと</text>
        </g>
      );
    case 'sole':
      return (
        <g>
          {[[88, 20, 11], [108, 14, 7.5], [122, 17, 6.5], [134, 24, 5.5], [143, 34, 4.5]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} {...body} />)}
          <path {...body} d="M76 34 C68 64 66 102 72 140 C78 180 74 220 86 244 C96 258 120 258 128 242 C138 220 134 190 136 150 C140 112 146 66 136 38 C128 26 86 24 76 34 Z" />
          <text x="40" y="252" {...txt}>かかと</text>
        </g>
      );
    case 'foot_top':
      return (
        <g>
          <path {...body} d="M80 0 C78 30 70 70 68 110 C64 160 60 200 64 234 L142 236 C146 200 142 150 138 110 C134 70 128 30 126 0 Z" />
          <rect x="64" y="228" width="24" height="28" rx="10" {...body} />
          {[[92, 14], [108, 12], [122, 11], [134, 10]].map(([x, w]) => <rect key={x} x={x} y={232} width={w} height={22} rx={6} {...body} />)}
          <path {...guide} d="M80 122 L76 228 M94 120 L99 230" />
          <text x="20" y="250" {...txt}>親指</text>
          <text x="20" y="14" {...txt}>足首</text>
        </g>
      );
    case 'hand':
      return (
        <g>
          <path {...body} d="M78 200 C60 180 40 150 30 128 C26 118 36 110 44 116 C58 132 70 150 86 160 Z" />
          {[[78, 40, 20], [100, 26, 20], [122, 36, 18], [142, 60, 15]].map(([x, top, w]) => <rect key={x} x={x} y={top} width={w} height={150 - top} rx={9} {...body} />)}
          <path {...body} d="M80 234 C74 200 72 170 74 132 L156 124 C160 160 158 200 152 234 Z" />
          <rect x="82" y="232" width="68" height="28" {...body} />
          <path {...guide} d="M86 132 L80 190" />
          <text x="20" y="150" {...txt}>親指</text>
          <text x="96" y="252" {...txt}>手首</text>
        </g>
      );
    case 'arm_in':
      return (
        <g>
          <path {...body} d="M60 0 C62 20 64 30 66 40 C70 100 82 180 88 236 L140 236 C142 180 150 100 156 40 C160 28 160 14 158 0 Z" />
          <path {...body} d="M88 236 C84 248 84 256 86 260 L142 260 C144 254 144 246 140 236 Z" />
          <path {...guide} d="M66 36 C96 44 128 44 156 36" />
          <path {...guide} d="M88 234 C104 238 124 238 140 234" />
          <path {...guide} d="M108 150 L110 232 M122 150 L120 232" />
          <text x="62" y="254" {...txt}>親指側</text>
          <text x="146" y="254" {...txt}>小指側</text>
          <text x="20" y="20" {...txt}>ひじ</text>
        </g>
      );
    case 'belly':
      return (
        <g>
          <path {...body} d="M50 0 C46 60 44 120 52 180 C56 220 60 250 62 260 L178 260 C180 250 184 220 188 180 C196 120 194 60 190 0 Z" />
          <path {...guide} d="M60 10 C90 40 110 46 120 46 C130 46 150 40 180 10" />
          <circle cx="120" cy="120" r="4" fill="#ead8c5" stroke={EDGE} />
          <text x="132" y="124" {...txt}>おへそ</text>
          <text x="124" y="40" {...txt}>みぞおち</text>
        </g>
      );
  }
}

/** 1つの図にツボを表示。ids を省略するとその図のツボをすべて表示 */
export function PointFigure({ view, ids, className, compact }: { view: PointView; ids?: string[]; className?: string; compact?: boolean }) {
  const pts: Acupoint[] = (ids ? ids.map((i) => POINT_MAP[i]).filter(Boolean) : POINTS).filter((p) => p.view === view);
  // ラベルは右側に縦に並べる（重ならないよう少なくとも16ずつ空ける）
  const sorted = [...pts].sort((a, b) => a.y - b.y);
  let last = -100;
  const labels = sorted.map((p) => {
    const ly = Math.max(p.y, last + 19);
    last = ly;
    return { p, ly: Math.min(ly, 254) };
  });
  return (
    <figure className={className} style={{ margin: 0 }}>
      <svg viewBox="0 0 264 262" role="img" aria-label={`${VIEW_LABEL[view]}のツボ：${pts.map((p) => p.name).join('、')}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        <Base view={view} />
        {labels.map(({ p, ly }) => (
          <g key={p.id}>
            <line x1={p.x} y1={p.y} x2={200} y2={ly} stroke="#9b2c2c" strokeWidth="0.8" opacity="0.55" />
            <circle cx={p.x} cy={p.y} r="6" fill="#c0392b" stroke="#fff" strokeWidth="1.5" />
            <text x={203} y={ly + 5} fontSize="16" fontWeight="700" fill="#7f1d1d">{p.name}</text>
          </g>
        ))}
      </svg>
      {!compact && <figcaption style={{ textAlign: 'center', fontSize: 12, color: '#5b6863' }}>{VIEW_LABEL[view]}</figcaption>}
    </figure>
  );
}

/** ツボのリストを図ごとにまとめて表示 */
export function PointFigures({ ids, className, cols = 'grid-cols-2 sm:grid-cols-3' }: { ids: string[]; className?: string; cols?: string }) {
  const views = [...new Set(ids.map((i) => POINT_MAP[i]?.view).filter(Boolean))] as PointView[];
  if (!views.length) return null;
  return (
    <div className={`grid gap-3 ${cols} ${className ?? ''}`}>
      {views.map((v) => <PointFigure key={v} view={v} ids={ids} className="rounded-xl border border-line bg-white p-1.5" />)}
    </div>
  );
}

export function PointName({ id }: { id: string }) {
  const p = POINT_MAP[id];
  if (!p) return <>{id}</>;
  return <><b>{p.name}</b><span className="text-muted">（{p.kana}）</span></>;
}

export const ALL_VIEWS: PointView[] = ['leg_in', 'leg_front', 'leg_back', 'sole', 'foot_top', 'hand', 'arm_in', 'belly'];

export default React.memo(PointFigure);
