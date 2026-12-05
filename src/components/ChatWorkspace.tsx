import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  ImagePlus,
  Send,
  Settings2,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { GEMINI_MODEL_LABEL, PERSONAS } from '../shared/personas.ts';
import type { ChatRoom, MessageImage } from '../types/chat.ts';
import { formatTime, processImageFile } from '../utils/storage.ts';
import { MarkdownRenderer } from './MarkdownRenderer.tsx';
import { GeminiAvatar, PersonaIcon } from './PersonaIcon.tsx';

interface ChatWorkspaceProps {
  room: ChatRoom | null;
  displayName: string;
  isStreaming: boolean;
  streamingMessageId: string | null;
  errorMessage: string | null;
  onBackToRooms: () => void;
  onEditRoom: (room: ChatRoom) => void;
  onDeleteRoom: (room: ChatRoom) => void;
  onSendMessage: (text: string, image?: MessageImage) => void;
  onStopStreaming: () => void;
  onDismissError: () => void;
  onCreateDefaultRoom: () => void;
}

export function ChatWorkspace({
  room,
  displayName,
  isStreaming,
  streamingMessageId,
  errorMessage,
  onBackToRooms,
  onEditRoom,
  onDeleteRoom,
  onSendMessage,
  onStopStreaming,
  onDismissError,
  onCreateDefaultRoom,
}: ChatWorkspaceProps) {
  const [inputText, setInputText] = useState('');
  const [attachedImage, setAttachedImage] = useState<MessageImage | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [room?.id, room?.messages.length, isStreaming]);

  // Keep scrolling smoothly during token streaming
  const lastMsgText = room?.messages[room.messages.length - 1]?.text ?? '';
  useEffect(() => {
    if (isStreaming) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
    }
  }, [lastMsgText, isStreaming]);

  useEffect(() => {
    setImageError(null);
    setAttachedImage(null);
    setInputText('');
  }, [room?.id]);

  const adjustTextareaHeight = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };

  useEffect(() => {
    adjustTextareaHeight();
  }, [inputText]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageError(null);
    try {
      const processed = await processImageFile(file);
      setAttachedImage(processed);
    } catch (err) {
      setImageError(
        err instanceof Error ? err.message : 'Gagal memuat gambar.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleCopyText = async (messageId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(messageId);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === messageId ? null : prev));
      }, 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!room || isStreaming) return;
    const trimmed = inputText.trim();
    if (!trimmed && !attachedImage) return;

    onSendMessage(trimmed, attachedImage ?? undefined);
    setInputText('');
    setAttachedImage(null);
    setImageError(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  if (!room) {
    return (
      <main className="flex-1 min-w-0 h-full flex flex-col items-center justify-center bg-[#07111F] p-6 text-center">
        <GeminiAvatar size="xl" className="mb-5" />
        <h2 className="font-display text-xl font-semibold text-[#EBF2FA] mb-2">
          Belum Ada Kamar Aktif
        </h2>
        <p className="text-sm text-[#94A8C4] max-w-md mb-6 leading-relaxed">
          Pilih kamar chat dari panel kiri atau buat kamar baru untuk mulai
          berdiskusi dengan Gemini AI.
        </p>
        <button
          type="button"
          onClick={onCreateDefaultRoom}
          className="px-5 py-2.5 rounded-xl bg-[#2DD4BF] text-[#07111F] text-sm font-semibold hover:bg-[#5EEAD4] transition-colors cursor-pointer"
        >
          Buat Kamar Asisten Umum
        </button>
      </main>
    );
  }

  const persona = PERSONAS[room.personaId] ?? PERSONAS.general;
  const isAmber = persona.accentHex === '#FBBF24';

  return (
    <main className="flex-1 min-w-0 h-full flex flex-col bg-[#07111F]">
      {/* Room Header */}
      <header className="px-4 sm:px-6 py-3.5 border-b border-[#2B4366] bg-[#0D1B2E] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToRooms}
            aria-label="Kembali ke daftar kamar"
            className="md:hidden h-10 px-3 rounded-xl border border-[#2B4366] bg-[#152742]/70 text-xs font-medium text-[#EBF2FA] inline-flex items-center gap-1.5 hover:bg-[#152742] transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>

          <div
            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
              isAmber
                ? 'border-[#FBBF24]/35 bg-[#FBBF24]/10 text-[#FBBF24]'
                : 'border-[#2DD4BF]/35 bg-[#2DD4BF]/10 text-[#2DD4BF]'
            }`}
          >
            <PersonaIcon personaId={room.personaId} className="w-5 h-5" />
          </div>

          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#EBF2FA] truncate">
              {room.title}
            </h2>
            <p className="text-xs text-[#94A8C4] truncate">
              {persona.name} • {GEMINI_MODEL_LABEL}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onEditRoom(room)}
            title="Atur kamar"
            aria-label="Atur kamar"
            className="h-10 px-3 rounded-xl border border-[#2B4366] bg-[#152742]/60 hover:bg-[#152742] text-xs font-medium text-[#EBF2FA] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Settings2 className="w-4 h-4 text-[#2DD4BF]" />
            <span className="hidden sm:inline">Atur</span>
          </button>

          <button
            type="button"
            onClick={() => onDeleteRoom(room)}
            title="Hapus kamar"
            aria-label="Hapus kamar"
            className="h-10 px-3 rounded-xl border border-[#2B4366] bg-[#152742]/60 hover:bg-[#FCA5A5]/10 hover:border-[#FCA5A5]/40 text-xs font-medium text-[#94A8C4] hover:text-[#FCA5A5] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden sm:inline">Hapus</span>
          </button>
        </div>
      </header>

      {/* Conversation Area */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        {room.messages.length === 0 ? (
          <div className="h-full max-w-2xl mx-auto flex flex-col items-center justify-center text-center py-8">
            <GeminiAvatar size="xl" className="mb-5" />
            <span
              className={`font-mono text-xs px-2.5 py-1 rounded-md border mb-3 ${
                isAmber
                  ? 'border-[#FBBF24]/35 bg-[#FBBF24]/10 text-[#FBBF24]'
                  : 'border-[#2DD4BF]/35 bg-[#2DD4BF]/10 text-[#2DD4BF]'
              }`}
            >
              {persona.name}
            </span>
            <h3 className="font-display text-2xl font-bold text-[#EBF2FA] mb-2">
              Mulai Percakapan Baru
            </h3>
            <p className="text-sm text-[#94A8C4] max-w-lg leading-relaxed mb-7">
              {persona.fullDesc}
            </p>

            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
              {persona.starterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onSendMessage(prompt)}
                  className="rounded-xl border border-[#2B4366] bg-[#0D1B2E] hover:bg-[#152742] hover:border-[#2DD4BF]/60 p-3.5 text-sm text-[#EBF2FA] leading-snug transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-5">
            {room.messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isCurrentlyStreaming =
                isStreaming && msg.id === streamingMessageId;
              const isThinking = isCurrentlyStreaming && !msg.text;

              if (isUser) {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[88%] sm:max-w-[78%] rounded-2xl rounded-tr-sm border border-[#2DD4BF]/35 bg-[#0F3942] px-4 py-3.5 text-[#EBF2FA]">
                      {msg.image && (
                        <div className="mb-2.5 space-y-1.5">
                          <span className="inline-block font-mono text-[11px] text-[#2DD4BF]">
                            Lampiran Gambar
                            {msg.image.fileName ? ` · ${msg.image.fileName}` : ''}
                          </span>
                          <div className="rounded-xl overflow-hidden border border-[#2DD4BF]/30 bg-[#07111F]">
                            <img
                              src={msg.image.previewUrl}
                              alt={msg.image.fileName || 'Gambar yang dilampirkan'}
                              referrerPolicy="no-referrer"
                              className="max-h-64 w-auto object-contain mx-auto"
                            />
                          </div>
                        </div>
                      )}

                      {msg.text && (
                        <p className="text-[15px] leading-relaxed whitespace-pre-wrap break-words">
                          {msg.text}
                        </p>
                      )}

                      <div className="mt-2 flex items-center justify-end gap-2 text-[11px] font-mono tabular-nums text-[#94A8C4]">
                        <span>{displayName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatTime(msg.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div key={msg.id} className="flex items-start gap-3">
                  <GeminiAvatar size="sm" className="mt-0.5" />
                  <div
                    className={`flex-1 min-w-0 max-w-[90%] sm:max-w-[85%] rounded-2xl rounded-tl-sm border px-4 py-3.5 ${
                      msg.isError
                        ? 'border-[#FCA5A5]/45 bg-[#FCA5A5]/10'
                        : 'border-[#2B4366] bg-[#0D1B2E]'
                    }`}
                  >
                    {isThinking ? (
                      <div className="flex items-center gap-2.5 py-1 text-sm text-[#94A8C4]">
                        <span className="inline-flex items-center gap-1" aria-hidden="true">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#2DD4BF] thinking-dot" />
                          <span className="w-1.5 h-1.5 rounded-full bg-[#2DD4BF] thinking-dot thinking-dot-2" />
                          <span className="w-1.5 h-1.5 rounded-full bg-[#FBBF24] thinking-dot thinking-dot-3" />
                        </span>
                        <span>Gemini sedang berpikir…</span>
                      </div>
                    ) : msg.isError ? (
                      <div className="flex items-start gap-2.5 text-sm text-[#FCA5A5]">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <p className="leading-relaxed">{msg.text}</p>
                      </div>
                    ) : (
                      <MarkdownRenderer content={msg.text} />
                    )}

                    {!isThinking && (
                      <div className="mt-3 pt-2.5 border-t border-[#2B4366]/60 flex items-center justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-[#94A8C4]">
                          <span className="text-[#2DD4BF]">
                            {msg.modelLabel || GEMINI_MODEL_LABEL}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatTime(msg.createdAt)}</span>
                        </div>

                        {msg.text && !msg.isError && (
                          <button
                            type="button"
                            onClick={() => handleCopyText(msg.id, msg.text)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A8C4] hover:text-[#2DD4BF] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#2DD4BF]" />
                                <span className="text-[#2DD4BF]">Teks disalin</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Salin teks</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Error Banner */}
      {(errorMessage || imageError) && (
        <div className="px-4 sm:px-6 pb-2">
          <div className="max-w-3xl mx-auto rounded-xl border border-[#FCA5A5]/45 bg-[#FCA5A5]/10 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-[#FCA5A5]">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="truncate">{errorMessage || imageError}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                onDismissError();
                setImageError(null);
              }}
              aria-label="Tutup pesan error"
              className="p-1 hover:bg-[#FCA5A5]/15 rounded-md cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Composer */}
      <footer className="px-4 sm:px-6 py-3.5 border-t border-[#2B4366] bg-[#0D1B2E] shrink-0">
        <form onSubmit={handleSubmit} className="max-w-3xl mx-auto space-y-2.5">
          {attachedImage && (
            <div className="inline-flex items-center gap-3 rounded-xl border border-[#2B4366] bg-[#152742] p-2 pr-3">
              <img
                src={attachedImage.previewUrl}
                alt={attachedImage.fileName || 'Pratinjau lampiran'}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-lg object-cover border border-[#2B4366]"
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#EBF2FA] truncate max-w-[180px]">
                  {attachedImage.fileName || 'Gambar siap dikirim'}
                </p>
                <p className="text-[11px] font-mono text-[#2DD4BF]">
                  Analisis Multimodal
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAttachedImage(null)}
                aria-label="Hapus lampiran gambar"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[#94A8C4] hover:text-[#FCA5A5] hover:bg-[#0D1B2E] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex items-end gap-2.5 rounded-2xl border border-[#2B4366] bg-[#07111F] p-2 focus-within:border-[#2DD4BF] transition-colors">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isStreaming}
              title="Lampirkan gambar untuk dianalisis Gemini"
              aria-label="Lampirkan gambar"
              className="w-10 h-10 rounded-xl flex items-center justify-center text-[#94A8C4] hover:text-[#2DD4BF] hover:bg-[#152742] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
            >
              <ImagePlus className="w-5 h-5" />
            </button>

            <textarea
              ref={textareaRef}
              rows={1}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isStreaming}
              placeholder="Tulis pesan untuk Gemini…"
              className="flex-1 bg-transparent resize-none py-2 px-1 text-sm text-[#EBF2FA] placeholder:text-[#94A8C4]/65 focus:outline-none max-h-40 leading-relaxed"
            />

            {isStreaming ? (
              <button
                type="button"
                onClick={onStopStreaming}
                className="h-10 px-4 rounded-xl bg-[#FBBF24] text-[#07111F] text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-[#FCD34D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Hentikan</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!inputText.trim() && !attachedImage}
                className="h-10 px-4 rounded-xl bg-[#2DD4BF] text-[#07111F] text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-[#5EEAD4] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Send className="w-4 h-4" />
                <span>Kirim</span>
              </button>
            )}
          </div>
        </form>
      </footer>
    </main>
  );
}
