import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Priority } from '@prisma/client';
import type { ParsedTask } from './interfaces/parsed-task.interface';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const VALID_PRIORITIES: Priority[] = ['low', 'medium', 'high'];

interface GroqChatResponse {
  choices?: { message?: { content?: string } }[];
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly apiKey: string | undefined;
  private readonly model: string;

  constructor(private readonly config: ConfigService) {
    this.apiKey = this.config.get<string>('GROQ_API_KEY');
    this.model = this.config.get<string>('GROQ_MODEL') ?? 'openai/gpt-oss-120b';
  }

  async parseTask(text: string): Promise<ParsedTask> {
    if (!this.apiKey) {
      throw new BadGatewayException('GROQ_API_KEY belum diset di server');
    }

    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const dayName = now.toLocaleDateString('id-ID', { weekday: 'long', timeZone: 'UTC' });
    const systemPrompt = `Kamu adalah asisten yang mengubah kalimat bebas berbahasa Indonesia menjadi data task terstruktur.
Tanggal hari ini adalah ${dayName}, ${today}. Gunakan ini untuk menghitung tanggal relatif seperti "besok" atau "Jumat depan" dengan tepat.
Balas HANYA dengan JSON, tanpa teks lain, dengan bentuk persis:
{"title": string, "description": string atau null, "dueDate": string ISO 8601 (YYYY-MM-DD) atau null, "priority": "low" | "medium" | "high"}`;

    let response: Response;
    try {
      response = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: text },
          ],
          response_format: { type: 'json_object' },
          temperature: 0,
        }),
      });
    } catch (err) {
      this.logger.error('Gagal menghubungi Groq API', err instanceof Error ? err.stack : err);
      throw new BadGatewayException('Gagal menghubungi layanan AI');
    }

    if (!response.ok) {
      this.logger.error(`Groq API merespons status ${response.status}`);
      throw new BadGatewayException('Layanan AI sedang bermasalah, coba lagi nanti');
    }

    const body = (await response.json()) as GroqChatResponse;
    const rawContent = body.choices?.[0]?.message?.content;
    if (!rawContent) {
      throw new BadGatewayException('Layanan AI tidak mengembalikan hasil');
    }

    return this.normalize(rawContent, text);
  }

  private normalize(rawContent: string, fallbackTitle: string): ParsedTask {
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawContent) as Record<string, unknown>;
    } catch {
      this.logger.warn(`Groq membalas JSON tidak valid: ${rawContent}`);
      throw new BadGatewayException('Layanan AI membalas format yang tidak terduga');
    }

    const title =
      typeof parsed.title === 'string' && parsed.title.trim().length > 0
        ? parsed.title.trim()
        : fallbackTitle.slice(0, 200);

    const description =
      typeof parsed.description === 'string' && parsed.description.trim().length > 0
        ? parsed.description.trim()
        : undefined;

    const dueDate =
      typeof parsed.dueDate === 'string' && !Number.isNaN(Date.parse(parsed.dueDate))
        ? new Date(parsed.dueDate).toISOString()
        : undefined;

    const priority = VALID_PRIORITIES.includes(parsed.priority as Priority)
      ? (parsed.priority as Priority)
      : 'medium';

    return { title, description, dueDate, priority };
  }
}
