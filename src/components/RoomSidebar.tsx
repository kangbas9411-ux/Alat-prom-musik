import { Pencil, Plus, Settings, Trash2 } from 'lucide-react';
import { PERSONAS, PERSONA_LIST } from '../shared/personas.ts';
import type { PersonaId } from '../shared/personas.ts';
import type { ChatRoom } from '../types/chat.ts';
import { formatRoomDateOrTime } from '../utils/storage.ts';
import { GeminiAvatar, PersonaIcon } from './PersonaIcon.tsx';

interface RoomSidebarProps {
  rooms: ChatRoom[];
  activeRoomId: string | null;
  displayName: string;
  onSelectRoom: (roomId: string) => void;
  onQuickCreatePersona: (personaId: PersonaId) => void;
  onOpenNewRoomModal: () => void;
  onOpenEditRoomModal: (room: ChatRoom) => void;
  onRequestDeleteRoom: (room: ChatRoom) => void;
  onOpenProfileModal: () => void;
}

export function RoomSidebar({
  rooms,
  activeRoomId,
  displayName,
  onSelectRoom,
  onQuickCreatePersona,
  onOpenNewRoomModal,
  onOpenEditRoomModal,
  onRequestDeleteRoom,
  onOpenProfileModal,
}: RoomSidebarProps) {
  return (
    <aside className="w-full md:w-[340px] shrink-0 h-full flex flex-col border-r border-[#2B4366] bg-[#0D1B2E]">
      {/* Sidebar Header */}
      <div className="p-4 border-b border-[#2B4366] space-y-3.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <GeminiAvatar size="sm" alt="Avatar Gemini Kangbas Chat" />
            <div className="min-w-0">
              <h1 className="font-display text-base font-bold text-[#EBF2FA] truncate">
                Kangbas Chat
              </h1>
              <span className="inline-block font-mono text-[11px] text-[#2DD4BF]">
                kangbas.my.id
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenProfileModal}
            title={`Profil & Pengaturan (${displayName})`}
            aria-label="Profil dan Pengaturan"
            className="w-10 h-10 rounded-xl border border-[#2B4366] bg-[#152742]/70 hover:bg-[#152742] hover:border-[#2DD4BF]/60 flex items-center justify-center text-[#94A8C4] hover:text-[#EBF2FA] transition-colors cursor-pointer shrink-0"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenNewRoomModal}
          className="w-full h-11 rounded-xl bg-[#2DD4BF] text-[#07111F] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#5EEAD4] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Kamar Baru</span>
        </button>
      </div>

      {/* Scrollable Body: Quick Start + Room List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Quick Start with Gemini */}
        <section aria-labelledby="quick-start-heading">
          <h2
            id="quick-start-heading"
            className="text-xs font-semibold text-[#94A8C4] mb-2.5 px-1"
          >
            Mulai Cepat dengan Gemini
          </h2>
          <div className="grid grid-cols-1 gap-2">
            {PERSONA_LIST.map((persona) => {
              const isAmber = persona.accentHex === '#FBBF24';
              return (
                <button
                  key={persona.id}
                  type="button"
                  onClick={() => onQuickCreatePersona(persona.id)}
                  className="w-full text-left rounded-xl border border-[#2B4366] bg-[#07111F]/65 hover:bg-[#152742] hover:border-[#2DD4BF]/50 px-3.5 py-2.5 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        isAmber
                          ? 'bg-[#FBBF24]/15 text-[#FBBF24]'
                          : 'bg-[#2DD4BF]/15 text-[#2DD4BF]'
                      }`}
                    >
                      <PersonaIcon personaId={persona.id} className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-semibold text-[#EBF2FA] group-hover:text-[#2DD4BF] transition-colors truncate">
                        {persona.name}
                      </div>
                      <div className="text-[11px] text-[#94A8C4] truncate">
                        {persona.shortDesc}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Room List */}
        <section aria-labelledby="rooms-list-heading">
          <div className="flex items-center justify-between px-1 mb-2.5">
            <h2
              id="rooms-list-heading"
              className="text-xs font-semibold text-[#94A8C4]"
            >
              Kamar Chat (<span className="font-mono tabular-nums">{rooms.length}</span>)
            </h2>
          </div>

          {rooms.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#2B4366] bg-[#07111F]/40 p-4 text-center">
              <p className="text-xs text-[#94A8C4] leading-relaxed">
                Belum ada kamar chat. Klik{' '}
                <strong className="text-[#EBF2FA]">+ Kamar Baru</strong> atau
                pilih salah satu persona di atas.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {rooms.map((room) => {
                const persona = PERSONAS[room.personaId] ?? PERSONAS.general;
                const isActive = room.id === activeRoomId;
                const isAmber = persona.accentHex === '#FBBF24';
                const lastMessage = room.messages[room.messages.length - 1];
                const previewText = lastMessage
                  ? lastMessage.text.trim() ||
                    (lastMessage.image ? 'Lampiran gambar' : 'Pesan baru')
                  : 'Belum ada percakapan';

                return (
                  <div
                    key={room.id}
                    className={`rounded-xl border transition-colors ${
                      isActive
                        ? 'border-[#2DD4BF] bg-[#152742]'
                        : 'border-[#2B4366] bg-[#07111F]/55 hover:bg-[#152742]/70'
                    }`}
                  >
                    <div className="p-3">
                      <div className="flex items-start gap-2.5">
                        <button
                          type="button"
                          onClick={() => onSelectRoom(room.id)}
                          className="flex-1 min-w-0 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <span
                              className={`shrink-0 ${
                                isAmber ? 'text-[#FBBF24]' : 'text-[#2DD4BF]'
                              }`}
                            >
                              <PersonaIcon
                                personaId={room.personaId}
                                className="w-4 h-4"
                              />
                            </span>
                            <span className="text-sm font-semibold text-[#EBF2FA] truncate">
                              {room.title}
                            </span>
                          </div>

                          <p className="text-xs text-[#94A8C4] truncate mb-2">
                            {previewText}
                          </p>

                          <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-[#94A8C4]">
                            <span
                              className={`px-1.5 py-0.5 rounded border ${
                                isAmber
                                  ? 'border-[#FBBF24]/30 bg-[#FBBF24]/10 text-[#FBBF24]'
                                  : 'border-[#2DD4BF]/30 bg-[#2DD4BF]/10 text-[#2DD4BF]'
                              }`}
                            >
                              {persona.name}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{room.messages.length} pesan</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatRoomDateOrTime(room.updatedAt)}</span>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onOpenEditRoomModal(room)}
                            title="Edit kamar"
                            aria-label={`Edit kamar ${room.title}`}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#94A8C4] hover:text-[#EBF2FA] hover:bg-[#0D1B2E] transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDeleteRoom(room)}
                            title="Hapus kamar"
                            aria-label={`Hapus kamar ${room.title}`}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#94A8C4] hover:text-[#FCA5A5] hover:bg-[#FCA5A5]/10 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </aside>
  );
}
