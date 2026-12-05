import { useState } from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  Image as ImageIcon,
  Layers,
  Sparkles,
} from 'lucide-react';
import { PERSONA_LIST } from '../shared/personas.ts';
import type { PersonaId } from '../shared/personas.ts';
import { HERO_BANNER_URL } from '../utils/storage.ts';
import { GeminiAvatar, PersonaIcon } from './PersonaIcon.tsx';

interface LandingPortalProps {
  existingRoomCount: number;
  displayName: string;
  onEnterWorkspace: (personaId?: PersonaId) => void;
  onUpdateDisplayName: (name: string) => void;
}

const FEATURES = [
  {
    title: 'Didukung Gemini AI Terbaru',
    description:
      'Respon streaming cepat dengan 4 mode asisten: Umum, Kreatif, Koding & Mentor.',
    icon: Sparkles,
    accent: 'teal' as const,
  },
  {
    title: 'Multi Kamar Chat Terorganisir',
    description:
      'Pisahkan topik diskusi ke dalam kamar-kamar obrolan khusus milikmu.',
    icon: Layers,
    accent: 'amber' as const,
  },
  {
    title: 'Tanya Jawab Gambar Multimodal',
    description:
      'Lampirkan foto untuk dianalisis oleh Gemini secara detail dan terstruktur.',
    icon: ImageIcon,
    accent: 'teal' as const,
  },
  {
    title: 'Riwayat Chat Tersimpan Rapi',
    description:
      'Sesi percakapan otomatis tersimpan lokal dan siap diekspor kapan saja.',
    icon: BookmarkCheck,
    accent: 'amber' as const,
  },
];

export function LandingPortal({
  existingRoomCount,
  displayName,
  onEnterWorkspace,
  onUpdateDisplayName,
}: LandingPortalProps) {
  const [heroImgError, setHeroImgError] = useState(false);
  const [nameDraft, setNameDraft] = useState(displayName);

  const handleStartSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameDraft.trim() || 'Pengguna Kangbas';
    onUpdateDisplayName(cleaned);
    onEnterWorkspace();
  };

  return (
    <div className="min-h-screen bg-[#07111F] text-[#EBF2FA] flex flex-col">
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 flex-1 flex flex-col justify-center">
        {/* Hero Banner */}
        <section className="rounded-3xl border border-[#2B4366] bg-[#0D1B2E] overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <GeminiAvatar size="lg" alt="Avatar Gemini AI Kangbas Chat" />
                  <div>
                    <span className="inline-flex items-center px-2.5 py-1 rounded-md border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 text-[#2DD4BF] font-mono text-xs font-medium tracking-tight">
                      kangbas.my.id
                    </span>
                    <p className="text-xs font-mono text-[#94A8C4] mt-1.5">
                      Portal Asisten Percakapan Multimodal
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <h1 className="font-display text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-[#EBF2FA] leading-[1.12] [text-wrap:balance]">
                    Kangbas Chat
                  </h1>
                  <p className="text-base sm:text-lg text-[#94A8C4] max-w-xl leading-relaxed">
                    Ruang Chat Cerdas terintegrasi Gemini AI. Diskusikan ide, bedah
                    kode, dan analisis gambar dalam kamar obrolan yang tertata rapi.
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleStartSubmit}
                className="space-y-4 pt-2 border-t border-[#2B4366]/80"
              >
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="flex-1">
                    <label htmlFor="portal-name-input" className="sr-only">
                      Nama panggilan sesi
                    </label>
                    <input
                      id="portal-name-input"
                      type="text"
                      maxLength={40}
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      placeholder="Nama tampilan Anda..."
                      className="w-full h-12 rounded-xl border border-[#2B4366] bg-[#07111F] px-4 text-sm text-[#EBF2FA] placeholder:text-[#94A8C4]/60 focus:outline-none focus:border-[#2DD4BF] transition-colors"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-12 px-6 rounded-xl bg-[#2DD4BF] text-[#07111F] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#5EEAD4] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>
                      {existingRoomCount > 0
                        ? `Masuk ke Ruang Chat (${existingRoomCount})`
                        : 'Masuk ke Ruang Chat'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-[#94A8C4]">
                  Akses langsung tanpa registrasi rumit — riwayat percakapan
                  tersimpan otomatis di peramban ini.
                </p>
              </form>
            </div>

            <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full bg-[#07111F] border-t lg:border-t-0 lg:border-l border-[#2B4366]">
              {!heroImgError ? (
                <img
                  src={HERO_BANNER_URL}
                  alt="Ilustrasi portal futuristik Kangbas Chat bernuansa teal dan amber"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="w-full h-full object-cover lg:absolute lg:inset-0"
                />
              ) : (
                <div className="w-full h-full min-h-[240px] flex items-center justify-center bg-gradient-to-br from-[#0D1B2E] via-[#07111F] to-[#152742] p-8">
                  <GeminiAvatar size="xl" />
                </div>
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D1B2E]/90 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#0D1B2E]/60 lg:via-transparent lg:to-transparent"
              />
            </div>
          </div>
        </section>

        {/* 4 Feature Cards */}
        <section className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            const isAmber = feat.accent === 'amber';
            return (
              <div
                key={feat.title}
                className="rounded-2xl border border-[#2B4366] bg-[#0D1B2E] p-5 flex flex-col justify-between gap-3"
              >
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center ${
                    isAmber
                      ? 'border-[#FBBF24]/30 bg-[#FBBF24]/10 text-[#FBBF24]'
                      : 'border-[#2DD4BF]/30 bg-[#2DD4BF]/10 text-[#2DD4BF]'
                  }`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-base font-semibold text-[#EBF2FA] mb-1.5">
                    {feat.title}
                  </h2>
                  <p className="text-sm text-[#94A8C4] leading-relaxed">
                    {feat.description}
                  </p>
                </div>
              </div>
            );
          })}
        </section>

        {/* Quick Persona Entry */}
        <section className="mt-6 rounded-2xl border border-[#2B4366] bg-[#0D1B2E] p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-base font-semibold text-[#EBF2FA]">
              Atau Mulai Cepat dengan Persona Pilihan
            </h2>
            <span className="text-xs font-mono text-[#94A8C4]">
              4 Mode Asisten Gemini AI
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {PERSONA_LIST.map((persona) => {
              const isAmber = persona.accentHex === '#FBBF24';
              return (
                <button
                  key={persona.id}
                  type="button"
                  onClick={() => {
                    onUpdateDisplayName(nameDraft.trim() || 'Pengguna Kangbas');
                    onEnterWorkspace(persona.id);
                  }}
                  className="group text-left rounded-xl border border-[#2B4366] bg-[#152742]/50 hover:bg-[#152742] hover:border-[#2DD4BF]/60 p-4 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={`inline-flex items-center gap-2 text-sm font-semibold text-[#EBF2FA] ${
                        isAmber
                          ? 'group-hover:text-[#FBBF24]'
                          : 'group-hover:text-[#2DD4BF]'
                      } transition-colors`}
                    >
                      <PersonaIcon
                        personaId={persona.id}
                        className={`w-4 h-4 ${
                          isAmber ? 'text-[#FBBF24]' : 'text-[#2DD4BF]'
                        }`}
                      />
                      {persona.name}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#94A8C4] group-hover:text-[#EBF2FA] transition-colors" />
                  </div>
                  <p className="text-xs text-[#94A8C4] leading-relaxed">
                    {persona.shortDesc}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        <footer className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#94A8C4] px-1">
          <span className="font-mono">kangbas.my.id · Kangbas Chat</span>
          <span>Ruang Chat Cerdas terintegrasi Gemini AI</span>
        </footer>
      </div>
    </div>
  );
}
