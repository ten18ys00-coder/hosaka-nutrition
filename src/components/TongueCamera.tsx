// ガイド枠つきのカメラ：舌の位置と白いカードの位置を毎回そろえて撮る
import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, RotateCcw, Check } from 'lucide-react';
import { Button, Modal, Notice } from './ui';

type Facing = 'environment' | 'user';

export function TongueCamera({ open, under, onClose, onShot }: { open: boolean; under?: boolean; onClose: () => void; onShot: (dataUrl: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<Facing>('environment');
  const [err, setErr] = useState<string | null>(null);
  const [shot, setShot] = useState<string | null>(null);

  const stop = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }, []);

  useEffect(() => {
    if (!open || shot) return;
    let alive = true;
    setErr(null);
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false });
        if (!alive) { s.getTracks().forEach((t) => t.stop()); return; }
        stop();
        stream.current = s;
        if (video.current) { video.current.srcObject = s; await video.current.play().catch(() => undefined); }
      } catch (e) {
        const name = (e as { name?: string }).name;
        setErr(name === 'NotAllowedError' ? 'カメラの使用が許可されていません。ブラウザの設定でカメラを許可するか、「写真を選ぶ」から撮影してください。'
          : 'この端末ではガイドつきのカメラを使えません。「写真を選ぶ」から撮影してください。');
      }
    })();
    return () => { alive = false; };
  }, [open, facing, shot, stop]);

  useEffect(() => { if (!open) { stop(); setShot(null); } }, [open, stop]);

  const take = () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const s = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(v.videoWidth * s); c.height = Math.round(v.videoHeight * s);
    c.getContext('2d')?.drawImage(v, 0, 0, c.width, c.height);
    setShot(c.toDataURL('image/jpeg', 0.88));
    stop();
  };

  const mirror = facing === 'user';
  return (
    <Modal open={open} onClose={onClose} title={under ? 'ガイドつきで撮る（舌の裏）' : 'ガイドつきで撮る（舌の表）'} wide
      footer={shot ? (
        <>
          <Button icon={<RotateCcw size={16} />} onClick={() => setShot(null)}>撮り直す</Button>
          <Button variant="primary" icon={<Check size={16} />} onClick={() => { onShot(shot); onClose(); }}>この写真を使う</Button>
        </>
      ) : (
        <>
          <Button icon={<RefreshCw size={16} />} onClick={() => setFacing((f) => (f === 'user' ? 'environment' : 'user'))}>カメラを切り替え</Button>
          <Button variant="primary" icon={<Camera size={16} />} onClick={take} disabled={!!err}>撮る</Button>
        </>
      )}>
      {err ? <Notice tone="warn">{err}</Notice> : (
        <div className="relative mx-auto w-full max-w-[480px] overflow-hidden rounded-xl bg-black" style={{ aspectRatio: '3 / 4' }}>
          {shot ? <img src={shot} alt="撮った写真" className="h-full w-full object-cover" />
            : <video ref={video} playsInline muted autoPlay className="h-full w-full object-cover" style={{ transform: mirror ? 'scaleX(-1)' : undefined }} />}
          {!shot && (
            <svg viewBox="0 0 300 400" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
              {/* 舌の位置 */}
              {under
                ? <path d="M95 175 Q 150 140 205 175 L 198 255 Q 150 285 102 255 Z" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="10 7" />
                : <path d="M105 150 C 105 132, 195 132, 195 150 L 197 250 C 197 300, 168 330, 150 330 C 132 330, 103 300, 103 250 Z" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="10 7" />}
              {/* 白いカードの位置 */}
              <rect x="208" y="250" width="84" height="52" rx="6" fill="none" stroke="#ffe27a" strokeWidth="3" strokeDasharray="8 6" />
              <text x="250" y="273" textAnchor="middle" fontSize="12" fill="#ffe27a" fontWeight="700">白いカード</text>
              <text x="250" y="290" textAnchor="middle" fontSize="11" fill="#ffe27a">をここに</text>
              <rect x="0" y="0" width="300" height="44" fill="#000" opacity="0.45" />
              <text x="150" y="28" textAnchor="middle" fontSize="15" fill="#fff" fontWeight="700">{under ? '舌先を上あごにつけて、枠に合わせる' : '舌の力を抜いて、点線の枠に合わせる'}</text>
            </svg>
          )}
        </div>
      )}
      {!shot && !err && <p className="mt-2 text-[12px] text-muted">口の高さから正面に。フラッシュは使いません。舌を出すのは数秒だけにしてください。</p>}
    </Modal>
  );
}
