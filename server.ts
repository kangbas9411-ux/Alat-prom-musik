import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import type { Content, Part } from '@google/genai';
import {
  GEMINI_MODEL_ID,
  PERSONAS,
  isValidPersonaId,
} from './src/shared/personas.ts';
import type { PersonaId } from './src/shared/personas.ts';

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
const ALLOWED_MIME_PREFIX = 'image/';

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message:
        'Kunci API Gemini tidak valid atau belum memiliki izin. Periksa pengaturan GEMINI_API_KEY di panel Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'Batas kuota permintaan Gemini API tercapai sementara. Silakan coba lagi beberapa saat atau periksa kuota di Secrets.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      message: `Model ${GEMINI_MODEL_ID} tidak ditemukan atau tidak tersedia untuk kunci API saat ini.`,
    };
  }
  return {
    status: 500,
    message: raw || 'Terjadi gangguan saat menghubungi layanan Gemini AI.',
  };
}

function buildGeminiContents(rawMessages: IncomingMessage[]): Content[] {
  const contents: Content[] = [];
  for (const msg of rawMessages) {
    const parts: Part[] = [];
    if (
      msg.image &&
      typeof msg.image.mimeType === 'string' &&
      msg.image.mimeType.startsWith(ALLOWED_MIME_PREFIX) &&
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

async function handleChatStream(req: Request, res: Response): Promise<void> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    res.status(500).json({
      error:
        'GEMINI_API_KEY belum dikonfigurasi di server. Tambahkan rahasia GEMINI_API_KEY pada pengaturan environment.',
    });
    return;
  }

  const body = (req.body ?? {}) as ChatRequestBody;
  const personaId: PersonaId = isValidPersonaId(body.personaId)
    ? body.personaId
    : 'general';
  const persona = PERSONAS[personaId];

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    res.status(400).json({ error: 'Riwayat pesan tidak boleh kosong.' });
    return;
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
    res.status(400).json({ error: 'Format pesan atau gambar tidak valid.' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const sendEvent = (payload: Record<string, unknown>) => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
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
        sendEvent({ type: 'chunk', text });
      }
    }

    sendEvent({ type: 'done', model: GEMINI_MODEL_ID });
    res.end();
  } catch (err) {
    const formatted = formatGeminiError(err);
    sendEvent({ type: 'error', error: formatted.message, status: formatted.status });
    res.end();
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'kangbas-chat',
      model: GEMINI_MODEL_ID,
    });
  });

  app.post('/api/chat', handleChatStream);

  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Kangbas Chat server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
