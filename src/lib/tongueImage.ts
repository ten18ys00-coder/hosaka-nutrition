// LINEで送れる「舌チェックの結果」画像（1080px幅のPNG）をつくる
export interface LineImageInput {
  clinic: string;
  name: string;
  date: string;
  photo: string | null;
  types: { name: string; summary: string; tcm?: string }[];
  foods: string[];
  moxa: string[];
  press: string[];
  life: string[];
  gut?: string[];
  comment: string;
  note: string;
}

const W = 1080;
const PAD = 64;
const GREEN = '#214d3d';
const INK = '#1d2925';
const MUTED = '#5b6863';
const FONT = '"Zen Kaku Gothic New","Hiragino Kaku Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif';

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const ch of text) {
    if (ch === '\n') { lines.push(cur); cur = ''; continue; }
    if (!cur && lines.length && /[、。，．）」』！？・ー]/.test(ch)) { lines[lines.length - 1] += ch; continue; }
    const next = cur + ch;
    if (ctx.measureText(next).width > maxW && cur) {
      // 句読点・閉じかっこは行頭に来ないように前の行へ
      if (/[、。，．）」』！？・ー]/.test(ch)) { lines.push(next); cur = ''; continue; }
      lines.push(cur); cur = ch;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = src; });
}

export async function makeLineImage(d: LineImageInput): Promise<Blob> {
  try { await Promise.all([document.fonts.load(`700 40px ${FONT}`), document.fonts.load(`400 30px ${FONT}`)]); } catch { /* 読めなければ端末の字体 */ }
  const photo = d.photo ? await loadImg(d.photo).catch(() => null) : null;

  // 1回目：高さを測る、2回目：描く
  const draw = (ctx: CanvasRenderingContext2D, paint: boolean): number => {
    let y = 0;
    if (paint) { ctx.fillStyle = '#fbf8f3'; ctx.fillRect(0, 0, W, ctx.canvas.height); ctx.fillStyle = GREEN; ctx.fillRect(0, 0, W, 190); }
    ctx.textBaseline = 'alphabetic';
    if (paint) {
      ctx.fillStyle = '#ffffff'; ctx.font = `700 54px ${FONT}`; ctx.fillText('舌チェックの結果', PAD, 100);
      ctx.font = `400 30px ${FONT}`; ctx.fillStyle = '#cfdcd4'; ctx.fillText(`${d.name}さん　${d.date.replace(/-/g, '/')}`, PAD, 152);
    }
    y = 190 + 48;
    const textX = photo ? PAD + 420 + 40 : PAD;
    const textW = W - PAD - textX;
    const top = y;
    if (photo) {
      const bw = 420, bh = 420;
      if (paint) {
        const s = Math.max(bw / photo.naturalWidth, bh / photo.naturalHeight);
        const sw = bw / s, sh = bh / s;
        ctx.save();
        ctx.beginPath(); ctx.roundRect(PAD, y, bw, bh, 28); ctx.clip();
        ctx.drawImage(photo, (photo.naturalWidth - sw) / 2, (photo.naturalHeight - sh) / 2, sw, sh, PAD, y, bw, bh);
        ctx.restore();
      }
    }
    // 体の傾向
    ctx.font = `700 30px ${FONT}`;
    if (paint) { ctx.fillStyle = MUTED; ctx.fillText('いまの体の傾向', textX, y + 30); }
    let ty = y + 82;
    for (const t of d.types.slice(0, 2)) {
      ctx.font = `700 40px ${FONT}`;
      for (const ln of wrap(ctx, t.name, textW)) { if (paint) { ctx.fillStyle = GREEN; ctx.fillText(ln, textX, ty); } ty += 52; }
      ctx.font = `400 28px ${FONT}`;
      for (const ln of wrap(ctx, t.summary, textW)) { if (paint) { ctx.fillStyle = INK; ctx.fillText(ln, textX, ty); } ty += 40; }
      if (t.tcm) {
        ctx.font = `400 25px ${FONT}`;
        for (const ln of wrap(ctx, t.tcm, textW)) { if (paint) { ctx.fillStyle = '#8a5a10'; ctx.fillText(ln, textX, ty); } ty += 36; }
      }
      ty += 18;
    }
    if (!d.types.length) { ctx.font = `400 30px ${FONT}`; if (paint) { ctx.fillStyle = INK; ctx.fillText('大きな偏りは見られません', textX, ty); } ty += 44; }
    y = Math.max(ty, photo ? top + 420 : ty) + 36;

    const section = (title: string, items: string[]) => {
      if (!items.length) return;
      if (paint) { ctx.fillStyle = GREEN; ctx.fillRect(PAD, y, 8, 40); }
      ctx.font = `700 36px ${FONT}`;
      if (paint) { ctx.fillStyle = GREEN; ctx.fillText(title, PAD + 24, y + 32); }
      y += 70;
      ctx.font = `400 30px ${FONT}`;
      for (const it of items) {
        const lines = wrap(ctx, it, W - PAD * 2 - 40);
        lines.forEach((ln, i) => {
          if (paint) {
            ctx.fillStyle = INK;
            if (i === 0) { ctx.beginPath(); ctx.arc(PAD + 12, y - 10, 6, 0, Math.PI * 2); ctx.fillStyle = '#7f9f8c'; ctx.fill(); ctx.fillStyle = INK; }
            ctx.fillText(ln, PAD + 40, y);
          }
          y += 44;
        });
        y += 8;
      }
      y += 24;
    };
    section('食事', d.foods);
    section('ご自宅でのセルフお灸', d.moxa);
    section('ツボ押し', d.press);
    section('生活', d.life);
    section('お腹のために', d.gut ?? []);
    if (d.comment.trim()) {
      ctx.font = `400 30px ${FONT}`;
      const lines = wrap(ctx, d.comment.trim(), W - PAD * 2 - 60);
      const h = 80 + lines.length * 44;
      if (paint) {
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#e9e0cf'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(PAD, y, W - PAD * 2, h, 24); ctx.fill(); ctx.stroke();
        ctx.font = `700 28px ${FONT}`; ctx.fillStyle = GREEN; ctx.fillText('院長からひとこと', PAD + 30, y + 46);
        ctx.font = `400 30px ${FONT}`; ctx.fillStyle = INK;
        lines.forEach((ln, i) => ctx.fillText(ln, PAD + 30, y + 92 + i * 44));
      }
      y += h + 36;
    }
    ctx.font = `400 22px ${FONT}`;
    const nl = wrap(ctx, d.note, W - PAD * 2);
    nl.forEach((ln) => { if (paint) { ctx.fillStyle = MUTED; ctx.fillText(ln, PAD, y + 22); } y += 32; });
    y += 30;
    if (paint) {
      ctx.fillStyle = GREEN; ctx.fillRect(0, y, W, 96);
      ctx.font = `700 32px ${FONT}`; ctx.fillStyle = '#ffffff'; ctx.fillText(d.clinic, PAD, y + 60);
    }
    return y + 96;
  };

  const probe = document.createElement('canvas').getContext('2d');
  if (!probe) throw new Error('この端末では画像をつくれません');
  probe.canvas.width = W; probe.canvas.height = 10;
  const H = Math.ceil(draw(probe, false));
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('この端末では画像をつくれません');
  draw(ctx, true);
  return await new Promise<Blob>((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('画像をつくれませんでした'))), 'image/png'));
}
