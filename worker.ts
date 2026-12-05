import { GoogleGenAI } from '@google/genai';
import type { Content, Part } from '@google/genai';
import {
  GEMINI_MODEL_ID,
  PERSONAS,
  isValidPersonaId,
} from './src/shared/personas.ts';
import type { PersonaId } from './src/shared/personas.ts';

export interface Env {
  GEMINI_API_KEY?: string;
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
}

interface IncomingImagePayload {
  mimeType: string;
  data: string;
}

interface IncomingMessage {
  role: 'user' | 'model';
  text: string;
  image?: IncomingImagePayload;
}

interface ChatRequestBody {
  personaId?: unknown;
  messages?: unknown;
}

const MAX_IMAGE_BASE64_LENGTH = 10 * 1024 * 1024;

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

function formatGeminiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return 'Kunci API Gemini tidak valid atau belum memiliki izin. Periksa secret GEMINI_API_KEY pada Cloudflare Workers.';
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return 'Batas kuota permintaan Gemini API tercapai sementara. Silakan coba lagi beberapa saat.';
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return `Model ${GEMINI_MODEL_ID} tidak ditemukan atau tidak tersedia untuk kunci API saat ini.`;
  }
  return raw || 'Terjadi gangguan saat menghubungi layanan Gemini AI.';
}

function buildGeminiContents(rawMessages: IncomingMessage[]): Content[] {
  const contents: Content[] = [];
  for (const msg of rawMessages) {
    const parts: Part[] = [];
    if (
      msg.image &&
      typeof msg.image.mimeType === 'string' &&
      msg.image.mimeType.startsWith('image/') &&
      typeof msg.image.data === 'string' &&
      msg.image.data.length > 0 &&
      msg.image.data.length <= MAX_IMAGE_BASE64_LENGTH
    ) {
      parts.push({
        inlineData: {
          mimeType: msg.image.mimeType,
          data: msg.image.data,
        },
      });
    }

    const trimmedText = typeof msg.text === 'string' ? msg.text.trim() : '';
    if (trimmedText) {
      parts.push({ text: trimmedText });
    } else if (parts.length > 0 && msg.role === 'user') {
      parts.push({
        text: 'Tolong analisis gambar yang saya lampirkan secara jelas dan terstruktur dalam Bahasa Indonesia.',
      });
    }

    if (parts.length > 0) {
      contents.push({
        role: msg.role === 'model' ? 'model' : 'user',
        parts,
      });
    }
  }
  return contents;
}

async function handleChatRequest(request: Request, env: Env): Promise<Response> {
  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return jsonResponse(
      {
        error:
          'GEMINI_API_KEY belum dikonfigurasi di Cloudflare Workers. Jalankan: npx wrangler secret put GEMINI_API_KEY.',
      },
      500
    );
  }

  let body: ChatRequestBody;
  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return jsonResponse({ error: 'Payload JSON tidak valid.' }, 400);
  }

  const personaId: PersonaId = isValidPersonaId(body.personaId)
    ? body.personaId
    : 'general';
  const persona = PERSONAS[personaId];

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return jsonResponse({ error: 'Riwayat pesan tidak boleh kosong.' }, 400);
  }

  const sanitizedMessages: IncomingMessage[] = body.messages
    .filter(
      (item): item is IncomingMessage =>
        Boolean(item) &&
        typeof item === 'object' &&
        ((item as IncomingMessage).role === 'user' ||
          (item as IncomingMessage).role === 'model')
    )
    .slice(-24);

  const contents = buildGeminiContents(sanitizedMessages);
  if (contents.length === 0) {
    return jsonResponse({ error: 'Format pesan atau gambar tidak valid.' }, 400);
  }

  const encoder = new TextEncoder();

  const readable = new ReadableStream({
    async start(controller) {
      const send = (payload: Record<string, unknown>) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
      };

      try {
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });

        const stream = await ai.models.generateContentStream({
          model: GEMINI_MODEL_ID,
          contents,
          config: {
            systemInstruction: persona.systemInstruction,
          },
        });

        for await (const chunk of stream) {
          const text = chunk.text;
          if (text) {
            send({ type: 'chunk', text });
          }
        }

        send({ type: 'done', model: GEMINI_MODEL_ID });
      } catch (err) {
        send({ type: 'error', error: formatGeminiError(err) });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(readable, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/health' && request.method === 'GET') {
      return jsonResponse({
        ok: true,
        service: 'kangbas-chat',
        model: GEMINI_MODEL_ID,
      });
    }

    if (url.pathname === '/api/chat' && request.method === 'POST') {
      return handleChatRequest(request, env);
    }

    if (url.pathname.startsWith('/api/')) {
      return jsonResponse({ error: 'Endpoint API tidak ditemukan.' }, 404);
    }

    return env.ASSETS.fetch(request);
  },
};
