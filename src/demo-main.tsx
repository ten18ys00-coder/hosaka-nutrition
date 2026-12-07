// 舌チェック お試し版（ログインなし・何も保存しない）
// 院内アプリと同じ画面を、メモリーの中だけで動かす。写真もその端末の中だけで処理する。
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ScanFace, ShieldCheck } from 'lucide-react';
import './index.css';
import type { Patient } from './types';
import { StoreProvider } from './store/store';
import { MemoryBackend } from './store/backend';
import { NavProvider, useNav } from './components/nav';
import { Button, ConfirmProvider, ToastProvider } from './components/ui';
import TonguePage from './pages/Tongue';
import { TONGUE_LEARN_SEED } from './data/tongueLearnSeed';

const T = '2026-12-07T00:00:00.000Z';
const emptyStudent = { sport: '', practice_frequency: '', practice_hours: null, injury: '', growth: '', snacking: '' };
const tryPatient = (id: string, no: string, name: string, sex: 'female' | 'male', birth: string): Patient => ({
  id, patient_no: no, name, name_kana: 'おためし', birth_date: birth, sex, created_at: T, updated_at: T,
  height_cm: null, weight_kg: null, body_fat_pct: null, skeletal_muscle_kg: null, occupation: '', activity_level: 'moderate', exercise_habit: '',
  sleep_hours: null, medical_history: '', medications: '', allergies: '', visit_status: '通院中', purposes: [], purpose_note: '', staff_memo: '',
  menstruation: sex === 'female' ? 'yes' : 'unknown', is_student: false, student: { ...emptyStudent }, guidance_active: false,
});
const TRY_F = tryPatient('pt-try-f', 'お試し-1', 'お試し（女性）', 'female', '1990-04-01');
const TRY_M = tryPatient('pt-try-m', 'お試し-2', 'お試し（男性）', 'male', '1985-04-01');

function TryBar() {
  const { patientId, setPatientId, setSub } = useNav();
  const trying = patientId === TRY_F.id || patientId === TRY_M.id;
  return (
    <div className="mb-5 rounded-2xl border border-sage-200 bg-brand-50 px-4 py-3">
      <p className="text-[14px] text-ink">
        {trying ? 'お試し用の人を選んでいます。「新しく舌チェックをする」から始めてください。'
          : '最初は架空の方の結果（見本）を表示しています。自分や身近な人で試すときは、下のボタンを押してください。'}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button size="sm" variant={patientId === TRY_F.id ? 'primary' : 'secondary'} onClick={() => { setPatientId(TRY_F.id); setSub('record'); }}>お試し（女性）で試す</Button>
        <Button size="sm" variant={patientId === TRY_M.id ? 'primary' : 'secondary'} onClick={() => { setPatientId(TRY_M.id); setSub('record'); }}>お試し（男性）で試す</Button>
        {trying && <Button size="sm" variant="ghost" onClick={() => setPatientId('pt-demo-1')}>見本の結果を見る</Button>}
      </div>
    </div>
  );
}

function DemoShell() {
  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-20 border-b border-line bg-white/95 px-3 backdrop-blur sm:px-6" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="mx-auto flex min-h-14 max-w-[1100px] items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand text-white"><ScanFace size={20} /></span>
          <div className="leading-tight">
            <p className="font-serif text-[16px] font-bold text-brand">舌チェック お試し版</p>
            <p className="text-[11px] text-muted">ほさか整骨院</p>
          </div>
        </div>
      </header>
      <div className="flex items-start gap-2 border-b border-sky-200 bg-sky-50 px-4 py-2 text-[13px] text-sky-900 sm:px-6">
        <ShieldCheck size={15} className="mt-0.5 shrink-0" />
        <span>お試し版です。入力した内容と写真はどこにも保存されず、画面を閉じると消えます。写真はこの端末の中だけで処理し、外に送りません。</span>
      </div>
      <main className="mx-auto max-w-[1100px] px-3 py-5 sm:px-6 sm:py-7" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 28px)' }}>
        <TryBar />
        <TonguePage />
      </main>
    </div>
  );
}

const seed = {
  patients: Object.fromEntries([TRY_F, TRY_M].map((p) => [p.id, p as unknown as Record<string, unknown>])),
  tongue_learn: Object.fromEntries(TONGUE_LEARN_SEED.map((l) => [l.id, l as unknown as Record<string, unknown>])),
};

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <StoreProvider backend={async () => new MemoryBackend(seed)}>
      <NavProvider>
        <ToastProvider>
          <ConfirmProvider>
            <DemoShell />
          </ConfirmProvider>
        </ToastProvider>
      </NavProvider>
    </StoreProvider>
  </React.StrictMode>,
);
