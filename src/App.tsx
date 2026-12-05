import { useEffect, useRef, useState } from 'react';
import { ChatWorkspace } from './components/ChatWorkspace.tsx';
import { LandingPortal } from './components/LandingPortal.tsx';
import {
  ConfirmDeleteModal,
  ProfileSettingsModal,
  RoomFormModal,
} from './components/Modals.tsx';
import { RoomSidebar } from './components/RoomSidebar.tsx';
import { GEMINI_MODEL_LABEL, PERSONAS } from './shared/personas.ts';
import type { PersonaId } from './shared/personas.ts';
import type {
  ChatMessage,
  ChatRoom,
  MessageImage,
  UserProfile,
} from './types/chat.ts';
import {
  createNewRoom,
  generateId,
  loadActiveRoomId,
  loadProfile,
  loadRooms,
  saveActiveRoomId,
  saveProfile,
  saveRooms,
} from './utils/storage.ts';

type RoomModalState =
  | { open: false }
  | { open: true; mode: 'create' }
  | { open: true; mode: 'edit'; room: ChatRoom };

type DeleteModalState =
  | { open: false }
  | { open: true; kind: 'room'; room: ChatRoom }
  | { open: true; kind: 'all' };

export default function App() {
  const [rooms, setRooms] = useState<ChatRoom[]>(() => loadRooms());
  const [activeRoomId, setActiveRoomId] = useState<string | null>(() => {
    const savedId = loadActiveRoomId();
    const initialRooms = loadRooms();
    if (savedId && initialRooms.some((r) => r.id === savedId)) {
      return savedId;
    }
    return initialRooms[0]?.id ?? null;
  });
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [showPortal, setShowPortal] = useState<boolean>(
    () => !loadProfile().hasEnteredWorkspace
  );
  const [mobileView, setMobileView] = useState<'rooms' | 'chat'>('rooms');

  const [roomModal, setRoomModal] = useState<RoomModalState>({ open: false });
  const [deleteModal, setDeleteModal] = useState<DeleteModalState>({ open: false });
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    saveRooms(rooms);
  }, [rooms]);

  useEffect(() => {
    saveActiveRoomId(activeRoomId);
  }, [activeRoomId]);

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  const activeRoom = rooms.find((r) => r.id === activeRoomId) ?? null;

  const handleUpdateDisplayName = (displayName: string) => {
    setProfile((prev) => ({ ...prev, displayName }));
  };

  const handleEnterWorkspace = (personaId?: PersonaId) => {
    setProfile((prev) => ({ ...prev, hasEnteredWorkspace: true }));
    setShowPortal(false);

    if (personaId) {
      const created = createNewRoom(personaId);
      setRooms((prev) => [created, ...prev]);
      setActiveRoomId(created.id);
      setMobileView('chat');
      return;
    }

    if (rooms.length === 0) {
      const firstRoom = createNewRoom('general', 'Diskusi Umum');
      setRooms([firstRoom]);
      setActiveRoomId(firstRoom.id);
      setMobileView('chat');
    } else if (!activeRoomId || !rooms.some((r) => r.id === activeRoomId)) {
      setActiveRoomId(rooms[0].id);
      setMobileView('rooms');
    }
  };

  const handleQuickCreatePersona = (personaId: PersonaId) => {
    if (isStreaming) return;
    const persona = PERSONAS[personaId];
    const samePersonaCount = rooms.filter((r) => r.personaId === personaId).length;
    const title =
      samePersonaCount > 0
        ? `${persona.name} #${samePersonaCount + 1}`
        : persona.name;
    const newRoom = createNewRoom(personaId, title);
    setRooms((prev) => [newRoom, ...prev]);
    setActiveRoomId(newRoom.id);
    setMobileView('chat');
    setErrorMessage(null);
  };

  const handleSelectRoom = (roomId: string) => {
    if (isStreaming && roomId !== activeRoomId) {
      abortControllerRef.current?.abort();
      setIsStreaming(false);
      setStreamingMessageId(null);
    }
    setActiveRoomId(roomId);
    setMobileView('chat');
    setErrorMessage(null);
  };

  const handleRoomModalSubmit = (title: string, personaId: PersonaId) => {
    if (roomModal.open && roomModal.mode === 'edit') {
      const targetId = roomModal.room.id;
      setRooms((prev) =>
        prev.map((r) =>
          r.id === targetId
            ? { ...r, title, personaId, updatedAt: Date.now() }
            : r
        )
      );
      setRoomModal({ open: false });
      return;
    }

    const newRoom = createNewRoom(personaId, title);
    setRooms((prev) => [newRoom, ...prev]);
    setActiveRoomId(newRoom.id);
    setMobileView('chat');
    setRoomModal({ open: false });
    setErrorMessage(null);
  };

  const handleConfirmDelete = () => {
    if (!deleteModal.open) return;

    if (deleteModal.kind === 'all') {
      abortControllerRef.current?.abort();
      setIsStreaming(false);
      setStreamingMessageId(null);
      setRooms([]);
      setActiveRoomId(null);
      setMobileView('rooms');
      setDeleteModal({ open: false });
      return;
    }

    const targetId = deleteModal.room.id;
    if (isStreaming && targetId === activeRoomId) {
      abortControllerRef.current?.abort();
      setIsStreaming(false);
      setStreamingMessageId(null);
    }

    setRooms((prev) => {
      const remaining = prev.filter((r) => r.id !== targetId);
      if (activeRoomId === targetId) {
        setActiveRoomId(remaining[0]?.id ?? null);
        if (remaining.length === 0) {
          setMobileView('rooms');
        }
      }
      return remaining;
    });
    setDeleteModal({ open: false });
  };

  const handleImportRooms = (imported: ChatRoom[]) => {
    const valid = imported.filter(
      (r) => r && typeof r.id === 'string' && typeof r.title === 'string'
    );
    if (valid.length === 0) return;

    setRooms((prev) => {
      const mergedMap = new Map<string, ChatRoom>();
      for (const item of valid) {
        mergedMap.set(item.id, item);
      }
      for (const existing of prev) {
        if (!mergedMap.has(existing.id)) {
          mergedMap.set(existing.id, existing);
        }
      }
      const next = Array.from(mergedMap.values()).sort(
        (a, b) => b.updatedAt - a.updatedAt
      );
      setActiveRoomId(next[0]?.id ?? null);
      return next;
    });
  };

  const handleStopStreaming = () => {
    abortControllerRef.current?.abort();
    setIsStreaming(false);
    setStreamingMessageId(null);
  };

  const handleSendMessage = async (text: string, image?: MessageImage) => {
    if (!activeRoom || isStreaming) return;

    const targetRoomId = activeRoom.id;
    const now = Date.now();

    const userMsg: ChatMessage = {
      id: generateId(),
      role: 'user',
      text,
      image,
      createdAt: now,
    };

    const assistantMsgId = generateId();
    const assistantPlaceholder: ChatMessage = {
      id: assistantMsgId,
      role: 'model',
      text: '',
      createdAt: now + 1,
      modelLabel: GEMINI_MODEL_LABEL,
    };

    const historyForRequest = [...activeRoom.messages, userMsg]
      .filter((m) => !m.isError)
      .map((m) => ({
        role: m.role,
        text: m.text,
        image: m.image
          ? {
              mimeType: m.image.mimeType,
              data: m.image.data,
            }
          : undefined,
      }));

    // Auto-name room from first prompt if still using default persona name
    const defaultPersonaName = PERSONAS[activeRoom.personaId]?.name;
    const shouldAutoRename =
      activeRoom.messages.length === 0 &&
      activeRoom.title.startsWith(defaultPersonaName) &&
      text.trim().length > 0;
    const nextRoomTitle = shouldAutoRename
      ? text.trim().slice(0, 42) + (text.trim().length > 42 ? '…' : '')
      : activeRoom.title;

    setRooms((prev) =>
      prev.map((r) =>
        r.id === targetRoomId
          ? {
              ...r,
              title: nextRoomTitle,
              messages: [...r.messages, userMsg, assistantPlaceholder],
              updatedAt: now,
            }
          : r
      )
    );

    setErrorMessage(null);
    setIsStreaming(true);
    setStreamingMessageId(assistantMsgId);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let accumulatedText = '';

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          personaId: activeRoom.personaId,
          messages: historyForRequest,
        }),
        signal: controller.signal,
      });

      const contentType = response.headers.get('content-type') || '';
      if (!response.ok || !contentType.includes('text/event-stream')) {
        let errText = `Gagal menghubungi server (${response.status}).`;
        try {
          const errJson = (await response.json()) as { error?: string };
          if (errJson?.error) errText = errJson.error;
        } catch {
          // fallback to status message
        }
        throw new Error(errText);
      }

      if (!response.body) {
        throw new Error('Stream respons dari server tidak tersedia.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const rawEvent of events) {
          const line = rawEvent
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!line) continue;

          const jsonStr = line.slice(6).trim();
          if (!jsonStr) continue;

          let parsed: { type?: string; text?: string; error?: string };
          try {
            parsed = JSON.parse(jsonStr);
          } catch {
            continue;
          }

          if (parsed.type === 'chunk' && typeof parsed.text === 'string') {
            accumulatedText += parsed.text;
            const snapshot = accumulatedText;
            setRooms((prev) =>
              prev.map((r) =>
                r.id === targetRoomId
                  ? {
                      ...r,
                      updatedAt: Date.now(),
                      messages: r.messages.map((m) =>
                        m.id === assistantMsgId ? { ...m, text: snapshot } : m
                      ),
                    }
                  : r
              )
            );
          } else if (parsed.type === 'error') {
            throw new Error(
              parsed.error || 'Terjadi kesalahan saat memproses jawaban Gemini.'
            );
          }
        }
      }

      if (!accumulatedText.trim()) {
        throw new Error('Gemini tidak mengembalikan teks jawaban.');
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        if (!accumulatedText.trim()) {
          setRooms((prev) =>
            prev.map((r) =>
              r.id === targetRoomId
                ? {
                    ...r,
                    messages: r.messages.filter((m) => m.id !== assistantMsgId),
                  }
                : r
            )
          );
        }
      } else {
        const msg =
          err instanceof Error
            ? err.message
            : 'Terjadi gangguan koneksi ke layanan Gemini AI.';
        setErrorMessage(msg);
        setRooms((prev) =>
          prev.map((r) =>
            r.id === targetRoomId
              ? {
                  ...r,
                  messages: r.messages.map((m) =>
                    m.id === assistantMsgId
                      ? { ...m, text: msg, isError: true }
                      : m
                  ),
                }
              : r
          )
        );
      }
    } finally {
      setIsStreaming(false);
      setStreamingMessageId(null);
      abortControllerRef.current = null;
    }
  };

  if (showPortal) {
    return (
      <LandingPortal
        existingRoomCount={rooms.length}
        displayName={profile.displayName}
        onEnterWorkspace={handleEnterWorkspace}
        onUpdateDisplayName={handleUpdateDisplayName}
      />
    );
  }

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-[#07111F] text-[#EBF2FA] flex">
      {/* Left Panel: visible on desktop OR mobile when mobileView === 'rooms' */}
      <div
        className={`${
          mobileView === 'rooms' ? 'flex w-full' : 'hidden'
        } md:flex md:w-[340px] h-full shrink-0`}
      >
        <RoomSidebar
          rooms={rooms}
          activeRoomId={activeRoomId}
          displayName={profile.displayName}
          onSelectRoom={handleSelectRoom}
          onQuickCreatePersona={handleQuickCreatePersona}
          onOpenNewRoomModal={() => setRoomModal({ open: true, mode: 'create' })}
          onOpenEditRoomModal={(room) =>
            setRoomModal({ open: true, mode: 'edit', room })
          }
          onRequestDeleteRoom={(room) =>
            setDeleteModal({ open: true, kind: 'room', room })
          }
          onOpenProfileModal={() => setProfileModalOpen(true)}
        />
      </div>

      {/* Right Panel: visible on desktop OR mobile when mobileView === 'chat' */}
      <div
        className={`${
          mobileView === 'chat' ? 'flex w-full' : 'hidden'
        } md:flex flex-1 min-w-0 h-full`}
      >
        <ChatWorkspace
          room={activeRoom}
          displayName={profile.displayName}
          isStreaming={isStreaming}
          streamingMessageId={streamingMessageId}
          errorMessage={errorMessage}
          onBackToRooms={() => setMobileView('rooms')}
          onEditRoom={(room) => setRoomModal({ open: true, mode: 'edit', room })}
          onDeleteRoom={(room) =>
            setDeleteModal({ open: true, kind: 'room', room })
          }
          onSendMessage={handleSendMessage}
          onStopStreaming={handleStopStreaming}
          onDismissError={() => setErrorMessage(null)}
          onCreateDefaultRoom={() => handleQuickCreatePersona('general')}
        />
      </div>

      {/* Modals */}
      <RoomFormModal
        isOpen={roomModal.open}
        mode={roomModal.open ? roomModal.mode : 'create'}
        initialTitle={
          roomModal.open && roomModal.mode === 'edit' ? roomModal.room.title : ''
        }
        initialPersonaId={
          roomModal.open && roomModal.mode === 'edit'
            ? roomModal.room.personaId
            : 'general'
        }
        onClose={() => setRoomModal({ open: false })}
        onSubmit={handleRoomModalSubmit}
      />

      <ConfirmDeleteModal
        isOpen={deleteModal.open}
        title={
          deleteModal.open && deleteModal.kind === 'all'
            ? 'Hapus Semua Riwayat Chat?'
            : 'Hapus Kamar Chat?'
        }
        description={
          deleteModal.open && deleteModal.kind === 'all'
            ? 'Seluruh kamar obrolan dan riwayat pesan di peramban ini akan dihapus permanen. Pastikan Anda sudah mengekspor cadangan jika diperlukan.'
            : deleteModal.open && deleteModal.kind === 'room'
              ? `Kamar "${deleteModal.room.title}" beserta seluruh percakapan di dalamnya akan dihapus permanen.`
              : ''
        }
        confirmLabel={
          deleteModal.open && deleteModal.kind === 'all'
            ? 'Hapus Semua'
            : 'Hapus Kamar'
        }
        onCancel={() => setDeleteModal({ open: false })}
        onConfirm={handleConfirmDelete}
      />

      <ProfileSettingsModal
        isOpen={profileModalOpen}
        profile={profile}
        rooms={rooms}
        onClose={() => setProfileModalOpen(false)}
        onSaveProfile={handleUpdateDisplayName}
        onGoToPortal={() => setShowPortal(true)}
        onImportRooms={handleImportRooms}
        onRequestClearAll={() => setDeleteModal({ open: true, kind: 'all' })}
      />
    </div>
  );
}
