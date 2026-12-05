import type { ChatRoom, MessageImage, UserProfile } from '../types/chat.ts';
import { PERSONAS, isValidPersonaId } from '../shared/personas.ts';
import type { PersonaId } from '../shared/personas.ts';

const ROOMS_KEY = 'kangbas_chat_rooms_v1';
const ACTIVE_ROOM_KEY = 'kangbas_chat_active_room_v1';
const PROFILE_KEY = 'kangbas_chat_profile_v1';

export const GEMINI_AVATAR_URL =
  '/src/assets/images/gemini_avatar_emblem_1796488645256.jpg';
export const HERO_BANNER_URL =
  '/src/assets/images/hero_kangbas_portal_1796488644348.jpg';

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createNewRoom(
  personaId: PersonaId = 'general',
  customTitle?: string
): ChatRoom {
  const now = Date.now();
  const persona = PERSONAS[personaId];
  return {
    id: generateId(),
    title: customTitle?.trim() || `${persona.name}`,
    personaId,
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function loadRooms(): ChatRoom[] {
  try {
    const raw = localStorage.getItem(ROOMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((r): r is ChatRoom => Boolean(r && typeof r === 'object' && r.id))
      .map((r) => ({
        id: String(r.id),
        title: typeof r.title === 'string' && r.title.trim() ? r.title : 'Kamar Chat',
        personaId: isValidPersonaId(r.personaId) ? r.personaId : 'general',
        messages: Array.isArray(r.messages) ? r.messages : [],
        createdAt: typeof r.createdAt === 'number' ? r.createdAt : Date.now(),
        updatedAt: typeof r.updatedAt === 'number' ? r.updatedAt : Date.now(),
      }));
  } catch {
    return [];
  }
}

export function saveRooms(rooms: ChatRoom[]): void {
  try {
    localStorage.setItem(ROOMS_KEY, JSON.stringify(rooms));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadActiveRoomId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_ROOM_KEY);
  } catch {
    return null;
  }
}

export function saveActiveRoomId(roomId: string | null): void {
  try {
    if (roomId) {
      localStorage.setItem(ACTIVE_ROOM_KEY, roomId);
    } else {
      localStorage.removeItem(ACTIVE_ROOM_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) {
      return { displayName: 'Pengguna Kangbas', hasEnteredWorkspace: false };
    }
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      displayName:
        typeof parsed.displayName === 'string' && parsed.displayName.trim()
          ? parsed.displayName
          : 'Pengguna Kangbas',
      hasEnteredWorkspace: Boolean(parsed.hasEnteredWorkspace),
    };
  } catch {
    return { displayName: 'Pengguna Kangbas', hasEnteredWorkspace: false };
  }
}

export function saveProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage errors
  }
}

export function formatTime(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(timestamp));
  } catch {
    return '';
  }
}

export function formatRoomDateOrTime(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (sameDay) {
    return formatTime(timestamp);
  }
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
    }).format(date);
  } catch {
    return formatTime(timestamp);
  }
}

export async function processImageFile(file: File): Promise<MessageImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('File yang dipilih harus berupa gambar (PNG, JPG, WebP, atau GIF).');
  }

  const maxDirectSize = 1.8 * 1024 * 1024;
  if (file.size <= maxDirectSize && file.type !== 'image/heic') {
    const dataUrl = await readFileAsDataUrl(file);
    const [header, base64] = dataUrl.split(',');
    const mimeMatch = header.match(/data:([^;]+);base64/);
    const mimeType = mimeMatch ? mimeMatch[1] : file.type || 'image/jpeg';
    return {
      mimeType,
      data: base64,
      previewUrl: dataUrl,
      fileName: file.name,
    };
  }

  // Resize large images cleanly via canvas so they transmit fast to Workers/Express
  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadHtmlImage(dataUrl);
  const maxDimension = 1600;
  let { width, height } = img;

  if (width > maxDimension || height > maxDimension) {
    if (width > height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Gagal memproses pratinjau gambar di peramban.');
  }
  ctx.drawImage(img, 0, 0, width, height);

  const outputMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
  const compressedUrl = canvas.toDataURL(outputMime, 0.85);
  const base64 = compressedUrl.split(',')[1] ?? '';

  return {
    mimeType: outputMime,
    data: base64,
    previewUrl: compressedUrl,
    fileName: file.name,
  };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gambar tidak dapat dimuat.'));
    img.src = src;
  });
}
