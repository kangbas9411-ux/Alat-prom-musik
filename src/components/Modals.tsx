import { useEffect, useRef, useState } from 'react';
import { Download, Home, Trash2, Upload, X } from 'lucide-react';
import { PERSONA_LIST } from '../shared/personas.ts';
import type { PersonaId } from '../shared/personas.ts';
import type { ChatRoom, UserProfile } from '../types/chat.ts';
import { PersonaIcon } from './PersonaIcon.tsx';

interface RoomFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialTitle?: string;
  initialPersonaId?: PersonaId;
  onClose: () => void;
  onSubmit: (title: string, personaId: PersonaId) => void;
}

export function RoomFormModal({
  isOpen,
  mode,
  initialTitle = '',
  initialPersonaId = 'general',
  onClose,
  onSubmit,
}: RoomFormModalProps) {
  const [title, setTitle] = useState(initialTitle);
  const [personaId, setPersonaId] = useState<PersonaId>(initialPersonaId);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle(initialTitle);
      setPersonaId(initialPersonaId);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen, initialTitle, initialPersonaId]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenPersona = PERSONA_LIST.find((p) => p.id === personaId);
    const finalTitle = title.trim() || chosenPersona?.name || 'Kamar Baru';
    onSubmit(finalTitle, personaId);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07111F]/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#2B4366] bg-[#0D1B2E] p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2
            id="room-modal-title"
            className="text-lg font-semibold text-[#EBF2FA] font-display"
          >
            {mode === 'create' ? 'Buat Kamar Chat Baru' : 'Ubah Pengaturan Kamar'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#94A8C4] hover:text-[#EBF2FA] hover:bg-[#152742] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="room-title-input"
              className="block text-sm font-medium text-[#EBF2FA] mb-2"
            >
              Nama Kamar
            </label>
            <input
              ref={inputRef}
              id="room-title-input"
              type="text"
              maxLength={64}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Ide Konten Mingguan atau Review Kode API"
              className="w-full rounded-xl border border-[#2B4366] bg-[#07111F] px-3.5 py-2.5 text-sm text-[#EBF2FA] placeholder:text-[#94A8C4]/60 focus:outline-none focus:border-[#2DD4BF] transition-colors"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-[#EBF2FA] mb-2">
              Pilih Persona Gemini AI
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PERSONA_LIST.map((persona) => {
                const selected = personaId === persona.id;
                const isAmber = persona.accentHex === '#FBBF24';
                return (
                  <button
                    key={persona.id}
                    type="button"
                    onClick={() => setPersonaId(persona.id)}
                    className={`text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                      selected
                        ? isAmber
                          ? 'border-[#FBBF24] bg-[#152742]'
                          : 'border-[#2DD4BF] bg-[#152742]'
                        : 'border-[#2B4366] bg-[#07111F]/60 hover:bg-[#152742]/60'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={
                          isAmber ? 'text-[#FBBF24]' : 'text-[#2DD4BF]'
                        }
                      >
                        <PersonaIcon personaId={persona.id} className="w-4 h-4" />
                      </span>
                      <span className="text-sm font-semibold text-[#EBF2FA]">
                        {persona.name}
                      </span>
                    </div>
                    <p className="text-xs text-[#94A8C4] leading-relaxed">
                      {persona.shortDesc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-[#2B4366] text-sm font-medium text-[#94A8C4] hover:text-[#EBF2FA] hover:bg-[#152742] transition-colors cursor-pointer whitespace-nowrap"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#2DD4BF] text-[#07111F] text-sm font-semibold hover:bg-[#5EEAD4] transition-colors cursor-pointer whitespace-nowrap"
            >
              {mode === 'create' ? 'Buat Kamar' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDeleteModal({
  isOpen,
  title,
  description,
  confirmLabel = 'Ya, Hapus',
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07111F]/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#2B4366] bg-[#0D1B2E] p-6 shadow-2xl">
        <h2
          id="confirm-delete-title"
          className="text-lg font-semibold text-[#EBF2FA] font-display mb-2"
        >
          {title}
        </h2>
        <p className="text-sm text-[#94A8C4] leading-relaxed mb-6">
          {description}
        </p>
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl border border-[#2B4366] text-sm font-medium text-[#94A8C4] hover:text-[#EBF2FA] hover:bg-[#152742] transition-colors cursor-pointer whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2.5 rounded-xl bg-[#FCA5A5]/15 border border-[#FCA5A5]/50 text-[#FCA5A5] text-sm font-semibold hover:bg-[#FCA5A5]/25 transition-colors cursor-pointer whitespace-nowrap"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

interface ProfileSettingsModalProps {
  isOpen: boolean;
  profile: UserProfile;
  rooms: ChatRoom[];
  onClose: () => void;
  onSaveProfile: (displayName: string) => void;
  onGoToPortal: () => void;
  onImportRooms: (rooms: ChatRoom[]) => void;
  onRequestClearAll: () => void;
}

export function ProfileSettingsModal({
  isOpen,
  profile,
  rooms,
  onClose,
  onSaveProfile,
  onGoToPortal,
  onImportRooms,
  onRequestClearAll,
}: ProfileSettingsModalProps) {
  const [nameInput, setNameInput] = useState(profile.displayName);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setNameInput(profile.displayName);
      setFeedback(null);
    }
  }, [isOpen, profile.displayName]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim() || 'Pengguna Kangbas';
    onSaveProfile(cleaned);
    setFeedback({ type: 'ok', text: 'Profil sesi berhasil disimpan.' });
  };

  const handleExport = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            app: 'kangbas-chat',
            portal: 'kangbas.my.id',
            exportedAt: new Date().toISOString(),
            rooms,
          },
          null,
          2
        ),
      ],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kangbas-chat-riwayat-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ type: 'ok', text: 'Berkas riwayat JSON berhasil diunduh.' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const importedList = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.rooms)
          ? parsed.rooms
          : null;
      if (!importedList) {
        throw new Error('Struktur berkas cadangan tidak dikenali.');
      }
      onImportRooms(importedList);
      setFeedback({
        type: 'ok',
        text: `Berhasil memulihkan ${importedList.length} kamar chat.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal membaca berkas JSON.',
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07111F]/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#2B4366] bg-[#0D1B2E] p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2
              id="profile-modal-title"
              className="text-lg font-semibold text-[#EBF2FA] font-display"
            >
              Profil & Pengaturan Sesi
            </h2>
            <p className="text-xs font-mono text-[#94A8C4] mt-0.5">
              kangbas.my.id · Penyimpanan Lokal
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#94A8C4] hover:text-[#EBF2FA] hover:bg-[#152742] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 pb-5 border-b border-[#2B4366]">
          <div>
            <label
              htmlFor="display-name-input"
              className="block text-sm font-medium text-[#EBF2FA] mb-1.5"
            >
              Nama Tampilan Anda
            </label>
            <div className="flex gap-2">
              <input
                id="display-name-input"
                type="text"
                maxLength={40}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="flex-1 rounded-xl border border-[#2B4366] bg-[#07111F] px-3.5 py-2 text-sm text-[#EBF2FA] focus:outline-none focus:border-[#2DD4BF]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#2DD4BF] text-[#07111F] text-sm font-semibold hover:bg-[#5EEAD4] transition-colors cursor-pointer whitespace-nowrap"
              >
                Simpan
              </button>
            </div>
          </div>
        </form>

        <div className="py-5 space-y-3 border-b border-[#2B4366]">
          <p className="text-xs font-medium text-[#94A8C4]">
            Cadangkan atau Pulihkan Riwayat ({rooms.length} kamar)
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-[#2B4366] bg-[#152742]/70 text-xs font-medium text-[#EBF2FA] hover:border-[#2DD4BF]/60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#2DD4BF]" />
              <span>Ekspor JSON</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-[#2B4366] bg-[#152742]/70 text-xs font-medium text-[#EBF2FA] hover:border-[#FBBF24]/60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-[#FBBF24]" />
              <span>Impor JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>
        </div>

        {feedback && (
          <p
            className={`mt-4 text-xs px-3 py-2 rounded-lg border ${
              feedback.type === 'ok'
                ? 'border-[#2DD4BF]/40 bg-[#2DD4BF]/10 text-[#2DD4BF]'
                : 'border-[#FCA5A5]/40 bg-[#FCA5A5]/10 text-[#FCA5A5]'
            }`}
          >
            {feedback.text}
          </p>
        )}

        <div className="pt-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onGoToPortal();
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#2B4366] text-xs font-medium text-[#EBF2FA] hover:bg-[#152742] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Home className="w-3.5 h-3.5 text-[#2DD4BF]" />
            <span>Halaman Portal</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onRequestClearAll();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#FCA5A5]/30 text-xs font-medium text-[#FCA5A5] hover:bg-[#FCA5A5]/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Hapus Semua Riwayat</span>
          </button>
        </div>
      </div>
    </div>
  );
}
