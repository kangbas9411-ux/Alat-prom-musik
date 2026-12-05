import type { PersonaId } from '../shared/personas.ts';

export interface MessageImage {
  mimeType: string;
  data: string; // base64 without data URL prefix
  previewUrl: string; // data:<mimeType>;base64,<data>
  fileName?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  image?: MessageImage;
  createdAt: number;
  modelLabel?: string;
  isError?: boolean;
}

export interface ChatRoom {
  id: string;
  title: string;
  personaId: PersonaId;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

export interface UserProfile {
  displayName: string;
  hasEnteredWorkspace: boolean;
}
